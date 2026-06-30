// server/rooms.js

// In-memory data store for active rooms
// Structure:
// {
//   [roomId]: {
//     id: string,
//     status: 'waiting' | 'countdown' | 'racing' | 'finished',
//     players: {
//       [playerId]: { id, name, color, x, y, angle, speed, progress, lap, ready, socketId }
//     },
//     finishedPlayers: [], // array of playerIds in order of completion
//     activeItemBoxes: { box_1: true, box_2: true, box_3: true },
//     timers: [] // store timeouts/intervals for cleanup
//   }
// }
const rooms = {};

const createRoom = (roomId) => {
  if (!rooms[roomId]) {
    rooms[roomId] = {
      id: roomId,
      status: 'waiting',
      players: {},
      finishedPlayers: [],
      activeItemBoxes: {
        box_1: true,
        box_2: true,
        box_3: true
      },
      timers: []
    };
  }
  return rooms[roomId];
};

const getRoom = (roomId) => {
  return rooms[roomId];
};

const addPlayer = (roomId, playerId, playerName, kartColor, socketId) => {
  const room = createRoom(roomId);
  room.players[playerId] = {
    id: playerId,
    name: playerName,
    color: kartColor,
    socketId: socketId,
    ready: false,
    x: 0,
    y: 0,
    angle: 0,
    speed: 0,
    progress: 0,
    lap: 1
  };
  return room;
};

const removePlayer = (roomId, playerId) => {
  const room = rooms[roomId];
  if (!room) return null;

  delete room.players[playerId];

  // Clean up finished list if they left
  room.finishedPlayers = room.finishedPlayers.filter(id => id !== playerId);

  // If no players are left, clear timers and delete room
  if (Object.keys(room.players).length === 0) {
    room.timers.forEach(t => clearTimeout(t));
    delete rooms[roomId];
    return null;
  }

  return room;
};

const setPlayerReady = (roomId, playerId, ready) => {
  const room = rooms[roomId];
  if (room && room.players[playerId]) {
    room.players[playerId].ready = ready;
  }
  return room;
};

const updatePlayerPosition = (roomId, playerId, positionData) => {
  const room = rooms[roomId];
  if (room && room.players[playerId]) {
    const p = room.players[playerId];
    p.x = positionData.x;
    p.y = positionData.y;
    p.angle = positionData.angle;
    p.speed = positionData.speed;
    p.progress = positionData.progress;
    p.lap = positionData.lap;
  }
  return room;
};

const collectItemBox = (roomId, itemBoxId, respawnCallback) => {
  const room = rooms[roomId];
  if (!room) return false;

  // Verify if it is indeed active before allowing collection
  if (room.activeItemBoxes[itemBoxId]) {
    room.activeItemBoxes[itemBoxId] = false;

    // Trigger respawn after 8 seconds (8000ms)
    const timeout = setTimeout(() => {
      if (rooms[roomId]) {
        rooms[roomId].activeItemBoxes[itemBoxId] = true;
        respawnCallback();
      }
    }, 8000);

    room.timers.push(timeout);
    return true;
  }

  return false;
};

const recordFinishedPlayer = (roomId, playerId) => {
  const room = rooms[roomId];
  if (!room) return null;

  if (!room.finishedPlayers.includes(playerId)) {
    room.finishedPlayers.push(playerId);
  }

  return room.finishedPlayers.length; // return finish position (1, 2, 3, etc.)
};

const getRankings = (roomId) => {
  const room = rooms[roomId];
  if (!room) return [];

  // Map finished players first in order
  const rankings = room.finishedPlayers.map((id, index) => {
    const p = room.players[id];
    return {
      playerId: id,
      name: p ? p.name : 'Unknown',
      kartColor: p ? p.color : '#FFFFFF',
      rank: index + 1
    };
  });

  // Append players who haven't finished yet, sorted by their progress
  const unfinishedPlayers = Object.keys(room.players)
    .filter(id => !room.finishedPlayers.includes(id))
    .map(id => room.players[id])
    .sort((a, b) => b.progress - a.progress);

  unfinishedPlayers.forEach((p, index) => {
    rankings.push({
      playerId: p.id,
      name: p.name,
      kartColor: p.color,
      rank: rankings.length + 1
    });
  });

  return rankings;
};

module.exports = {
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
};
