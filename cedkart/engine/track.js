// engine/track.js
import { TRACK_WAYPOINTS, TRACK_WIDTH } from '../constants/track';
import { STARTING_GRID_OFFSETS } from '../constants/karts';

// Find the closest waypoint to a given point (x, y)
export const getClosestWaypoint = (x, y) => {
  let minDistanceSq = Infinity;
  let closestIndex = 0;

  for (let i = 0; i < TRACK_WAYPOINTS.length; i++) {
    const wp = TRACK_WAYPOINTS[i];
    const dx = x - wp.x;
    const dy = y - wp.y;
    const distSq = dx * dx + dy * dy;
    if (distSq < minDistanceSq) {
      minDistanceSq = distSq;
      closestIndex = i;
    }
  }

  const distance = Math.sqrt(minDistanceSq);
  return {
    index: closestIndex,
    distance,
    waypoint: TRACK_WAYPOINTS[closestIndex]
  };
};

// Get the tangent vector (direction of track) at a waypoint index
export const getWaypointTangent = (index) => {
  const len = TRACK_WAYPOINTS.length;
  const nextIndex = (index + 1) % len;
  const prevIndex = (index - 1 + len) % len;
  const nextWp = TRACK_WAYPOINTS[nextIndex];
  const prevWp = TRACK_WAYPOINTS[prevIndex];

  const dx = nextWp.x - prevWp.x;
  const dy = nextWp.y - prevWp.y;
  const magnitude = Math.sqrt(dx * dx + dy * dy) || 1;

  return { x: dx / magnitude, y: dy / magnitude };
};

// Get the normal vector (perpendicular to track direction) at a waypoint index
export const getWaypointNormal = (index) => {
  const tangent = getWaypointTangent(index);
  // Perpendicular vector (-y, x)
  return { x: -tangent.y, y: tangent.x };
};

// Compute starting positions for karts based on the grid index
export const getStartingPosition = (gridIndex) => {
  // Let's place it around waypoint 80-88 (just before finish line at index 90)
  const finishIndex = 90;
  const len = TRACK_WAYPOINTS.length;
  
  // Choose starting grid configuration
  const gridOffset = STARTING_GRID_OFFSETS[gridIndex % 4];
  
  // Longitudinal offset corresponds to waypoints behind finishIndex
  // Each index is roughly 15-20 pixels. Let's step back by waypoint count.
  const wpIndex = (finishIndex + Math.floor(gridOffset.longitudinal / 10) + len) % len;
  
  const baseWp = TRACK_WAYPOINTS[wpIndex];
  const tangent = getWaypointTangent(wpIndex);
  const normal = getWaypointNormal(wpIndex);
  
  // Calculate final starting position
  // Move along the normal (lateral) and along the tangent (longitudinal)
  // Let's calculate the longitudinal remainder to be precise
  const longRem = gridOffset.longitudinal % 10;
  
  const x = baseWp.x + normal.x * gridOffset.lateral + tangent.x * longRem;
  const y = baseWp.y + normal.y * gridOffset.lateral + tangent.y * longRem;
  
  // Angle points in the direction of the tangent
  const angle = Math.atan2(tangent.y, tangent.x);
  
  return { x, y, angle };
};
