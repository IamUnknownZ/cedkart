// hooks/useSocketSync.js
import { useState, useEffect, useRef } from 'react';
import io from 'socket.io-client';

const SOCKET_URL = process.env.EXPO_PUBLIC_SOCKET_URL || 'http://localhost:3000';

export const useSocketSync = (roomId, playerId, playerName, kartColor) => {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [raceStatus, setRaceStatus] = useState('waiting'); // waiting, countdown, racing, finished
  const [countdown, setCountdown] = useState(null); // 3, 2, 1, 'GO!'
  const [winner, setWinner] = useState(null);
  const [rankings, setRankings] = useState([]);
  
  // Opponent positions from server (targets to interpolate towards)
  const [opponentTargets, setOpponentTargets] = useState({});
  const opponentTargetsRef = useRef({});

  // Active timers/effects for players (for rendering visual trails like flames or ice)
  const [playerEffects, setPlayerEffects] = useState({});
  const playerEffectsRef = useRef({});

  // Callback triggers for UI actions
  const onCountdownStartRef = useRef(null);
  const onRaceStartedRef = useRef(null);
  const onItemUsedRef = useRef(null); // (targetPlayerId, item, duration)
  const onItemBoxCollectedRef = useRef(null); // (itemBoxId)
  const onItemBoxRespawnedRef = useRef(null); // (itemBoxId)
  const onPlayerFinishedRef = useRef(null);

  useEffect(() => {
    if (roomId === 'DEVROOM') {
      setConnected(true);
      
      // Trigger the local countdown sequence
      const countdownTimer = setTimeout(() => {
        setRaceStatus('countdown');
        if (onCountdownStartRef.current) onCountdownStartRef.current();
      }, 500);

      // Start the local race after 3 seconds of countdown
      const startTimer = setTimeout(() => {
        setRaceStatus('racing');
        if (onRaceStartedRef.current) onRaceStartedRef.current();
      }, 3500);

      return () => {
        clearTimeout(countdownTimer);
        clearTimeout(startTimer);
      };
    }

    // Connect to Socket.io server
    const socketInstance = io(SOCKET_URL, {
      transports: ['websocket'],
      forceNew: true
    });

    setSocket(socketInstance);

    socketInstance.on('connect', () => {
      setConnected(true);
      
      // Auto-join room once connected
      socketInstance.emit('joinRoom', {
        roomId,
        playerId,
        playerName,
        kartColor
      });
    });

    socketInstance.on('disconnect', () => {
      setConnected(false);
    });

    // Handle real-time player moves
    socketInstance.on('playerMoved', (data) => {
      // Don't save our own moves here; we move instantly locally
      if (data.playerId === playerId) return;

      const newTargets = {
        ...opponentTargetsRef.current,
        [data.playerId]: {
          id: data.playerId,
          x: data.x,
          y: data.y,
          angle: data.angle,
          speed: data.speed,
          progress: data.progress,
          lap: data.lap,
          name: data.playerName,
          kartColor: data.kartColor
        }
      };

      opponentTargetsRef.current = newTargets;
      setOpponentTargets(newTargets);
    });

    // Countdown starting
    socketInstance.on('countdownStart', () => {
      setRaceStatus('countdown');
      if (onCountdownStartRef.current) onCountdownStartRef.current();
    });

    // Race starting
    socketInstance.on('raceStarted', () => {
      setRaceStatus('racing');
      if (onRaceStartedRef.current) onRaceStartedRef.current();
    });

    // Item box collected
    socketInstance.on('itemBoxCollected', ({ itemBoxId }) => {
      if (onItemBoxCollectedRef.current) onItemBoxCollectedRef.current(itemBoxId);
    });

    // Item box respawned
    socketInstance.on('itemBoxRespawned', ({ itemBoxId }) => {
      if (onItemBoxRespawnedRef.current) onItemBoxRespawnedRef.current(itemBoxId);
    });

    // Item used by a player
    socketInstance.on('itemUsed', ({ fromPlayerId, targetPlayerId, item, duration }) => {
      // Store effect timer locally
      const now = Date.now();
      const expiry = now + duration;

      const newEffects = {
        ...playerEffectsRef.current,
        [targetPlayerId]: {
          item,
          expiry,
          duration
        }
      };

      playerEffectsRef.current = newEffects;
      setPlayerEffects(newEffects);

      if (onItemUsedRef.current) {
        onItemUsedRef.current(targetPlayerId, item, duration);
      }
    });

    // Player finished the race
    socketInstance.on('playerFinished', ({ playerId: finishedPlayerId, finishPosition }) => {
      if (onPlayerFinishedRef.current) {
        onPlayerFinishedRef.current(finishedPlayerId, finishPosition);
      }
    });

    // Race is over, displaying results
    socketInstance.on('raceOver', ({ winner: raceWinner, rankings: finalRankings }) => {
      setRaceStatus('finished');
      setWinner(raceWinner);
      setRankings(finalRankings);
    });

    // Player left
    socketInstance.on('playerLeft', ({ playerId: leftPlayerId }) => {
      // Remove player from targets
      const newTargets = { ...opponentTargetsRef.current };
      delete newTargets[leftPlayerId];
      opponentTargetsRef.current = newTargets;
      setOpponentTargets(newTargets);
    });

    return () => {
      socketInstance.disconnect();
    };
  }, [roomId, playerId, playerName, kartColor]);

  // Emit position updates (called from local loop every 50ms)
  const emitPosition = (positionData) => {
    if (socket && connected) {
      socket.emit('updatePosition', {
        roomId,
        playerId,
        x: positionData.x,
        y: positionData.y,
        angle: positionData.angle,
        speed: positionData.speed,
        progress: positionData.progress,
        lap: positionData.lap
      });
    }
  };

  // Emit finish race
  const emitFinishRace = () => {
    if (socket && connected) {
      socket.emit('finishRace', { roomId, playerId });
    }
  };

  return {
    socket,
    connected,
    raceStatus,
    setRaceStatus,
    countdown,
    setCountdown,
    winner,
    rankings,
    opponentTargets,
    opponentTargetsRef,
    playerEffects,
    playerEffectsRef,
    emitPosition,
    emitFinishRace,
    // Refs for binding callbacks in other hooks or screens
    onCountdownStartRef,
    onRaceStartedRef,
    onItemUsedRef,
    onItemBoxCollectedRef,
    onItemBoxRespawnedRef,
    onPlayerFinishedRef
  };
};
