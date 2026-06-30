// hooks/useItems.js
import { useState, useCallback } from 'react';
import { checkItemBoxCollision, getRandomItem, getSlowShellTarget } from '../engine/items';

export const useItems = (playerId, roomId, socket, allPlayersRef) => {
  const [currentItem, setCurrentItem] = useState(null);
  
  // Track active state of each item box
  const [activeItemBoxes, setActiveItemBoxes] = useState({
    box_1: true,
    box_2: true,
    box_3: true
  });

  // Local check for item box collision. Called inside the game loop.
  const handleItemBoxCollision = useCallback((kartX, kartY) => {
    // If the player already has an item, don't collect another one
    if (currentItem) return;

    const hitBoxId = checkItemBoxCollision(kartX, kartY, activeItemBoxes);
    if (hitBoxId && socket) {
      // Temporarily set it false locally to avoid duplicate emits,
      // but the server is the source of truth
      setActiveItemBoxes(prev => ({ ...prev, [hitBoxId]: false }));

      // Emit collection to server
      socket.emit('collectItem', {
        roomId,
        playerId,
        itemBoxId: hitBoxId
      });

      // Award a random item to ourselves immediately for responsive gameplay
      const reward = getRandomItem();
      setCurrentItem(reward);
    }
  }, [currentItem, activeItemBoxes, socket, roomId, playerId]);

  // Activate the currently held item
  const useCurrentItem = useCallback(() => {
    if (!currentItem || !socket) return;

    if (currentItem === 'boost') {
      // Boost applies to self
      socket.emit('useItem', {
        roomId,
        fromPlayerId: playerId,
        targetPlayerId: playerId,
        item: 'boost'
      });
      setCurrentItem(null);

    } else if (currentItem === 'slow') {
      // Slow targets someone else (ahead, or behind if in 1st)
      // Read latest players from ref to avoid hook dependency re-creation
      const playersObj = allPlayersRef.current || {};
      const targetId = getSlowShellTarget(playerId, playersObj);
      
      if (targetId) {
        socket.emit('useItem', {
          roomId,
          fromPlayerId: playerId,
          targetPlayerId: targetId,
          item: 'slow'
        });
      }
      setCurrentItem(null);
    }
  }, [currentItem, socket, roomId, playerId, allPlayersRef]);

  return {
    currentItem,
    setCurrentItem,
    activeItemBoxes,
    setActiveItemBoxes,
    handleItemBoxCollision,
    useCurrentItem
  };
};
