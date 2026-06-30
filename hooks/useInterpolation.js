// hooks/useInterpolation.js
import { useCallback } from 'react';

/**
 * Interpolate between current angle and target angle along the shortest path
 */
export const lerpAngle = (current, target, factor) => {
  let diff = target - current;
  // Normalize difference to -PI to PI to find shortest direction
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  return current + diff * factor;
};

/**
 * Interpolate a single value
 */
export const lerp = (current, target, factor) => {
  return current + (target - current) * factor;
};

export const useInterpolation = () => {
  /**
   * Interpolate multiple opponent states from current visual positions to target network positions.
   * @param {Object} currentOpponents - Current client-rendered opponent states: { [id]: { x, y, angle, ... } }
   * @param {Object} targetOpponents - Target opponent states from socket.io: { [id]: { x, y, angle, ... } }
   * @param {number} factor - Interpolation step speed (e.g. 0.25)
   * @returns {Object} - New client-rendered opponent states
   */
  const interpolateOpponents = useCallback((currentOpponents, targetOpponents, factor = 0.2) => {
    const updated = {};

    Object.keys(targetOpponents).forEach(id => {
      const target = targetOpponents[id];
      const current = currentOpponents[id];

      if (!current) {
        // First time seeing this opponent, copy directly
        updated[id] = { ...target };
      } else {
        // Smoothly interpolate position and angle
        updated[id] = {
          ...target, // Keep metadata like lap, progress, name, color, boostTimer, etc.
          x: lerp(current.x, target.x, factor),
          y: lerp(current.y, target.y, factor),
          angle: lerpAngle(current.angle, target.angle, factor),
          // We can also interpolate speed if we render smoke/sparks based on speed
          speed: lerp(current.speed || 0, target.speed || 0, factor)
        };
      }
    });

    return updated;
  }, []);

  return {
    interpolateOpponents,
    lerpAngle,
    lerp
  };
};
