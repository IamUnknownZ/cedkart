// firebase/rooms.js
import { db } from './config';
import { 
  ref, 
  set, 
  get, 
  update, 
  remove, 
  onValue, 
  off, 
  runTransaction 
} from 'firebase/database';

// Generate a random 6-character uppercase alphanumeric code
export const generateRoomCode = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

// Create a new room in Firebase RTDB
export const createRoom = async (hostId, hostName, hostColor) => {
  if (!db) {
    throw new Error('Firebase database is not configured. Please enter your database settings in the .env file.');
  }

  const roomId = generateRoomCode();
  const roomRef = ref(db, `rooms/${roomId}`);

  const newRoom = {
    status: 'waiting', // waiting | countdown | racing | finished
    hostId: hostId,
    createdAt: Date.now(),
    trackId: 'circuit_01',
    players: {
      [hostId]: {
        name: hostName,
        kartColor: hostColor,
        ready: false,
        connected: true
      }
    },
    winner: null,
    rankings: []
  };

  await set(roomRef, newRoom);
  return roomId;
};

// Join an existing room
export const joinRoom = async (roomId, playerId, playerName, kartColor) => {
  if (!db) {
    throw new Error('Firebase database is not configured. Please enter your database settings in the .env file.');
  }

  const formattedRoomId = roomId.toUpperCase().trim();
  const roomRef = ref(db, `rooms/${formattedRoomId}`);
  
  const snapshot = await get(roomRef);
  if (!snapshot.exists()) {
    throw new Error('Room not found');
  }

  const room = snapshot.val();
  if (room.status !== 'waiting') {
    throw new Error('Race already started or finished');
  }

  const players = room.players || {};
  if (Object.keys(players).length >= 4) {
    throw new Error('Room is full (max 4 players)');
  }

  // Check if player color is already taken, if so, we can assign a free color, 
  // but let's let the user join. We'll verify colors or just write the color.
  const playerRef = ref(db, `rooms/${formattedRoomId}/players/${playerId}`);
  await set(playerRef, {
    name: playerName,
    kartColor: kartColor,
    ready: false,
    connected: true
  });

  return formattedRoomId;
};

// Toggle a player's ready status
export const toggleReady = async (roomId, playerId, currentReadyState) => {
  if (!db) return;
  const readyRef = ref(db, `rooms/${roomId}/players/${playerId}/ready`);
  await set(readyRef, !currentReadyState);
};

// Update status of the room (e.g. countdown, racing, finished)
export const updateRoomStatus = async (roomId, status) => {
  if (!db) return;
  const statusRef = ref(db, `rooms/${roomId}/status`);
  await set(statusRef, status);
};

// Set the final race results and winner
export const setRoomWinner = async (roomId, winnerId, rankings) => {
  if (!db) return;
  const roomRef = ref(db, `rooms/${roomId}`);
  await update(roomRef, {
    status: 'finished',
    winner: winnerId,
    rankings: rankings
  });
};

// Leave a room and handle host re-assignment / room deletion
export const leaveRoom = async (roomId, playerId) => {
  if (!db) return;
  const roomRef = ref(db, `rooms/${roomId}`);
  
  await runTransaction(roomRef, (room) => {
    if (!room) return null; // Room doesn't exist
    
    if (room.players) {
      delete room.players[playerId];
    }
    
    const remainingPlayerIds = room.players ? Object.keys(room.players) : [];
    
    if (remainingPlayerIds.length === 0) {
      // No players left, delete the room
      return null;
    } else if (room.hostId === playerId) {
      // Host left, assign a new host
      room.hostId = remainingPlayerIds[0];
    }
    
    return room;
  });
};

// Listen to room updates in real-time
export const listenToRoom = (roomId, callback) => {
  if (!db) {
    return () => {}; // Return empty unsubscribe function
  }

  const roomRef = ref(db, `rooms/${roomId}`);
  onValue(roomRef, (snapshot) => {
    if (snapshot.exists()) {
      callback(snapshot.val());
    } else {
      callback(null);
    }
  });

  return () => off(roomRef);
};
