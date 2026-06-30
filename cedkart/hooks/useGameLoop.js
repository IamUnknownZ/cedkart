// hooks/useGameLoop.js
import { useEffect, useRef, useState } from 'react';
import { updateKartPhysics } from '../engine/physics';
import { useInterpolation } from './useInterpolation';
import { BOOST_PAD_CONFIGS } from '../constants/track';

export const useGameLoop = ({
  initialKart,
  steeringInput,
  opponentTargets,
  activeItemBoxes,
  handleItemBoxCollision,
  emitPosition,
  emitFinishRace,
  raceStatus
}) => {
  const [localKart, setLocalKart] = useState(initialKart);
  const [visualOpponents, setVisualOpponents] = useState({});
  const [hasFinished, setHasFinished] = useState(false);

  const localKartRef = useRef(initialKart);
  const opponentTargetsRef = useRef(opponentTargets);
  const activeItemBoxesRef = useRef(activeItemBoxes);

  const { interpolateOpponents } = useInterpolation();

  // Keep refs up to date to avoid restarting loop on dependency change
  useEffect(() => {
    opponentTargetsRef.current = opponentTargets;
  }, [opponentTargets]);

  useEffect(() => {
    activeItemBoxesRef.current = activeItemBoxes;
  }, [activeItemBoxes]);

  // Keep track of socket update interval (50ms)
  const lastSocketUpdateTimeRef = useRef(0);

  useEffect(() => {
    let animationFrameId = null;
    let lastTime = performance.now();

    // Reset finished status if race is restarted
    if (raceStatus === 'waiting' || raceStatus === 'countdown') {
      localKartRef.current = initialKart;
      setLocalKart(initialKart);
      setVisualOpponents({});
      setHasFinished(false);
    }

    const loop = (currentTime) => {
      const elapsedMs = currentTime - lastTime;
      lastTime = currentTime;
      
      // Calculate delta relative to 60fps (16.67ms per frame)
      const dt = elapsedMs / 16.67;

      if (raceStatus === 'racing') {
        // 1. Update local physics
        const prevWpIndex = localKartRef.current.waypointIndex;
        const nextLocalKart = updateKartPhysics(localKartRef.current, steeringInput, dt);
        
        // Trigger speed boost when driving over a boost pad zipper
        const isOnBoostPad = BOOST_PAD_CONFIGS.includes(nextLocalKart.waypointIndex);
        if (isOnBoostPad && prevWpIndex !== nextLocalKart.waypointIndex) {
          nextLocalKart.boostTimer = 1200; // 1.2s speed boost!
        }

        localKartRef.current = nextLocalKart;
        setLocalKart(nextLocalKart);

        // 2. Check item box collisions
        handleItemBoxCollision(nextLocalKart.x, nextLocalKart.y);

        // 3. Check for lap finish (3 laps completed)
        // If they complete lap 3 (lap becomes 4), they finish
        if (nextLocalKart.lap > 3 && !hasFinished) {
          setHasFinished(true);
          emitFinishRace();
        }

        // 4. Interpolate opponent positions
        const interpolated = interpolateOpponents(
          visualOpponents,
          opponentTargetsRef.current,
          0.2 // interpolation factor
        );
        setVisualOpponents(interpolated);

        // 5. Emit position to server throttled to every 50ms
        if (currentTime - lastSocketUpdateTimeRef.current >= 50) {
          emitPosition(nextLocalKart);
          lastSocketUpdateTimeRef.current = currentTime;
        }
      } else if (raceStatus === 'countdown') {
        // Lock kart position during countdown but align with track direction
        setLocalKart(initialKart);
        // Draw initial opponents
        const baseOpponents = {};
        Object.keys(opponentTargetsRef.current).forEach(id => {
          baseOpponents[id] = { ...opponentTargetsRef.current[id] };
        });
        setVisualOpponents(baseOpponents);
      }

      animationFrameId = requestAnimationFrame(loop);
    };

    // Only start loop if racing or counting down
    if (raceStatus === 'racing' || raceStatus === 'countdown') {
      animationFrameId = requestAnimationFrame(loop);
    }

    return () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [raceStatus, steeringInput, initialKart, hasFinished]);

  const setLocalKartTimer = (type, duration) => {
    if (type === 'boost') {
      localKartRef.current.boostTimer = duration;
    } else if (type === 'slow') {
      localKartRef.current.slowTimer = duration;
    }
    // Force state update so HUD responds immediately
    setLocalKart({ ...localKartRef.current });
  };

  return {
    localKart,
    visualOpponents,
    hasFinished,
    setLocalKartTimer
  };
};
