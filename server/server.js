// server/server.js
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
require('dotenv').config();

const {
  rooms,
  createRoom,
  getRoom,
  addPlayer,
  removePlayer,
  setPlayerReady,
  updatePlayerPosition,
  collectItemBox,
  recordFinishedPlayer,
  getRankings
} = require('./rooms');

const app = express();
app.use(cors());

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).send('Tilt Kart Server is healthy!');
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || '*',
    methods: ['GET', 'POST']
  }
});

io.on('connection', (socket) => {
  let currentRoomId = null;
  let currentPlayerId = null;

  // 1. Join Room
  socket.on('joinRoom', ({ roomId, playerId, playerName, kartColor }) => {
    currentRoomId = roomId;
    currentPlayerId = playerId;

    socket.join(roomId);
    
    const room = addPlayer(roomId, playerId, playerName, kartColor, socket.id);
    
    // Broadcast updated player list to all room members
    io.to(roomId).emit('roomUpdated', {
      players: room.players,
      status: room.status
    });

    console.log(`Player ${playerName} (${playerId}) joined room ${roomId}`);
  });

  // 2. Player Ready Toggle
  socket.on('playerReady', ({ roomId, playerId }) => {
    const room = getRoom(roomId);
    if (!room || !room.players[playerId]) return;

    const newReadyState = !room.players[playerId].ready;
    setPlayerReady(roomId, playerId, newReadyState);

    io.to(roomId).emit('roomUpdated', {
      players: room.players,
      status: room.status
    });
  });

  // 3. Start Race (Host only)
  socket.on('startRace', ({ roomId }) => {
    const room = getRoom(roomId);
    if (!room) return;

    room.status = 'countdown';
    room.finishedPlayers = [];

    // Broadcast countdown start to everyone in the room
    io.to(roomId).emit('countdownStart');

    // Wait 3000ms for 3-2-1 countdown, then start race
    const startTimeout = setTimeout(() => {
      const activeRoom = getRoom(roomId);
      if (activeRoom) {
        activeRoom.status = 'racing';
        io.to(roomId).emit('raceStarted');
        console.log(`Race started in room ${roomId}`);
      }
    }, 3000);

    room.timers.push(startTimeout);
  });

  // 4. Update Position (emitted every 50ms)
  socket.on('updatePosition', ({ roomId, playerId, x, y, angle, speed, progress, lap }) => {
    const room = getRoom(roomId);
    if (!room || room.status !== 'racing') return;

    updatePlayerPosition(roomId, playerId, { x, y, angle, speed, progress, lap });

    const player = room.players[playerId];

    // Broadcast position updates to other players in the room
    socket.to(roomId).emit('playerMoved', {
      playerId,
      playerName: player ? player.name : 'Opponent',
      kartColor: player ? player.color : '#FFFFFF',
      x,
      y,
      angle,
      speed,
      progress,
      lap
    });
  });

  // 5. Collect Item Box
  socket.on('collectItem', ({ roomId, playerId, itemBoxId }) => {
    const success = collectItemBox(roomId, itemBoxId, () => {
      // Callback triggered when item box respawns after 8000ms
      io.to(roomId).emit('itemBoxRespawned', { itemBoxId });
    });

    if (success) {
      // Broadcast that this item box was collected so it disappears for all players
      io.to(roomId).emit('itemBoxCollected', { itemBoxId });
    }
  });

  // 6. Use Item
  socket.on('useItem', ({ roomId, fromPlayerId, targetPlayerId, item }) => {
    const room = getRoom(roomId);
    if (!room) return;

    // Durations: boost = 3000ms, slow = 4000ms
    const duration = item === 'boost' ? 3000 : 4000;

    // Broadcast item execution to everyone in the room
    io.to(roomId).emit('itemUsed', {
      fromPlayerId,
      targetPlayerId,
      item,
      duration
    });

    console.log(`Player ${fromPlayerId} used ${item} targeting ${targetPlayerId} in room ${roomId}`);
  });

  // 7. Finish Race
  socket.on('finishRace', ({ roomId, playerId }) => {
    const room = getRoom(roomId);
    if (!room || room.status !== 'racing') return;

    const finishPosition = recordFinishedPlayer(roomId, playerId);
    
    // Broadcast player finish event
    io.to(roomId).emit('playerFinished', {
      playerId,
      finishPosition
    });

    console.log(`Player ${playerId} finished at place #${finishPosition} in room ${roomId}`);

    const totalPlayersCount = Object.keys(room.players).length;

    // If everyone in the room has finished the race, declare it over
    if (room.finishedPlayers.length === totalPlayersCount) {
      const rankings = getRankings(roomId);
      room.status = 'finished';
      
      const winnerId = room.finishedPlayers[0];
      const winnerName = room.players[winnerId] ? room.players[winnerId].name : 'Unknown';

      // Broadcast rankings and race over to everyone
      io.to(roomId).emit('raceOver', {
        winner: winnerName,
        rankings
      });

      console.log(`Race over in room ${roomId}. Winner: ${winnerName}`);
    }
  });

  // 8. Leave Room
  socket.on('leaveRoom', ({ roomId, playerId }) => {
    handleUserLeaving(roomId, playerId);
  });

  // 9. Client disconnects
  socket.on('disconnect', () => {
    if (currentRoomId && currentPlayerId) {
      handleUserLeaving(currentRoomId, currentPlayerId);
    }
  });

  // Helper to handle client leaves / disconnects cleanly
  function handleUserLeaving(roomId, playerId) {
    socket.leave(roomId);
    const room = removePlayer(roomId, playerId);

    if (room) {
      // Notify other players
      io.to(roomId).emit('playerLeft', { playerId });
      io.to(roomId).emit('roomUpdated', {
        players: room.players,
        status: room.status
      });
      console.log(`Player ${playerId} left room ${roomId}`);
    } else {
      console.log(`Player ${playerId} left, room ${roomId} deleted (empty)`);
    }
  }
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Tilt Kart server running on port ${PORT}`);
});
