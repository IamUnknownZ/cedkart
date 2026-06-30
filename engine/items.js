// engine/items.js
import { ITEM_BOX_CONFIGS, TRACK_WAYPOINTS } from '../constants/track';

export const ITEM_TYPES = {
  BOOST: 'boost',
  SLOW: 'slow'
};

export const ITEM_BOX_RADIUS = 25; // Hitbox radius for collecting items

// Returns the item box ID if a collision occurred, otherwise null
export const checkItemBoxCollision = (kartX, kartY, activeBoxes) => {
  for (const boxConfig of ITEM_BOX_CONFIGS) {
    // Only check collision if the box is currently active (not in respawn state)
    if (activeBoxes[boxConfig.id]) {
      const wp = TRACK_WAYPOINTS[boxConfig.waypointIndex];
      const dx = kartX - wp.x;
      const dy = kartY - wp.y;
      const distSq = dx * dx + dy * dy;

      if (distSq < ITEM_BOX_RADIUS * ITEM_BOX_RADIUS) {
        return boxConfig.id;
      }
    }
  }
  return null;
};

// Returns a random item type
export const getRandomItem = () => {
  const items = [ITEM_TYPES.BOOST, ITEM_TYPES.SLOW];
  const randomIndex = Math.floor(Math.random() * items.length);
  return items[randomIndex];
};

/**
 * Finds the correct target player for the slow shell.
 * - Targets player ahead.
 * - If the player is in 1st place, targets the player behind them.
 * @param {string} playerId - The ID of the player using the item.
 * @param {Object} players - Map of all players: { [id]: { progress, ... } }
 * @returns {string|null} - The target player's ID, or null.
 */
export const getSlowShellTarget = (playerId, players) => {
  const playerIds = Object.keys(players);
  if (playerIds.length <= 1) return null;

  // Sort players by progress descending (highest progress is 1st place)
  const sortedPlayers = playerIds
    .map(id => ({ id, progress: players[id].progress || 0 }))
    .sort((a, b) => b.progress - a.progress);

  const myIndex = sortedPlayers.findIndex(p => p.id === playerId);
  if (myIndex === -1) return null;

  if (myIndex === 0) {
    // 1st place: targets player behind them
    return sortedPlayers[1].id;
  } else {
    // Other places: targets player ahead of them
    return sortedPlayers[myIndex - 1].id;
  }
};
