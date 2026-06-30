// hooks/useItems.js
import { useState, useCallback } from 'react';
import { checkItemBoxCollision, getRandomItem, getSlowShellTarget } from '../engine/items';

export const useItems = (playerId, roomId, socket, allPlayersRef, setLocalKartTimer) => {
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
    if (hitBoxId) {
      // Temporarily set it false locally to avoid duplicate triggers
      setActiveItemBoxes(prev => ({ ...prev, [hitBoxId]: false }));

      if (socket) {
        // Emit collection to server
        socket.emit('collectItem', {
          roomId,
          playerId,
          itemBoxId: hitBoxId
        });
      } else {
        // Offline local fallback: respawn item box after 8 seconds
        setTimeout(() => {
          setActiveItemBoxes(prev => ({ ...prev, [hitBoxId]: true }));
        }, 8000);
      }

      // Award a random item to ourselves immediately for responsive gameplay
      const reward = getRandomItem();
      setCurrentItem(reward);
    }
  }, [currentItem, activeItemBoxes, socket, roomId, playerId]);

  // Activate the currently held item
  const useCurrentItem = useCallback(() => {
    if (!currentItem) return;

    if (socket) {
      if (currentItem === 'boost') {
        // Boost applies to self
        socket.emit('useItem', {
          roomId,
          fromPlayerId: playerId,
          targetPlayerId: playerId,
          item: 'boost'
        });
      } else if (currentItem === 'slow') {
        // Slow targets someone else (ahead, or behind if in 1st)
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
      }
    } else {
      // Offline fallback: apply effect directly to self
      if (currentItem === 'boost' && setLocalKartTimer) {
        setLocalKartTimer('boost', 3000);
      } else if (currentItem === 'slow' && setLocalKartTimer) {
        // In offline mode, slow shell targets self as obstacle practice
        setLocalKartTimer('slow', 4000);
      }
    }
    setCurrentItem(null);
  }, [currentItem, socket, roomId, playerId, allPlayersRef, setLocalKartTimer]);

  return {
    currentItem,
    setCurrentItem,
    activeItemBoxes,
    setActiveItemBoxes,
    handleItemBoxCollision,
    useCurrentItem
  };
};
