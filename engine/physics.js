// engine/physics.js
import { KART_PHYSICS, KART_COLORS } from '../constants/karts';
import { TRACK_WIDTH, KART_RADIUS, TRACK_WAYPOINTS } from '../constants/track';
import { getClosestWaypoint, getWaypointTangent } from './track';

/**
 * Updates a kart's position and physics state.
 * @param {Object} kart - The current kart state: { x, y, angle, speed, progress, lap, boostTimer, slowTimer }
 * @param {number} steeringInput - The clamped steering input [-1, 1]
 * @param {number} deltaTime - Time step multiplier (typically 1 for 60fps)
 */
export const updateKartPhysics = (kart, steeringInput, deltaTime = 1) => {
  let { x, y, angle, speed, lap, progress, boostTimer = 0, slowTimer = 0 } = kart;

  // Decrease item timers
  if (boostTimer > 0) boostTimer = Math.max(0, boostTimer - 16.6 * deltaTime);
  if (slowTimer > 0) slowTimer = Math.max(0, slowTimer - 16.6 * deltaTime);

  // Determine current maximum speed based on powerups/hazards
  let maxSpeed = KART_PHYSICS.BASE_MAX_SPEED;
  if (boostTimer > 0) {
    maxSpeed *= KART_PHYSICS.BOOST_MULTIPLIER;
  } else if (slowTimer > 0) {
    maxSpeed *= KART_PHYSICS.SLOW_MULTIPLIER;
  }

  // Auto-accelerate towards max speed
  speed += (maxSpeed - speed) * KART_PHYSICS.ACCELERATION * deltaTime;

  // Steering: steeringInput is clamped between -1 and 1
  // We scale the turn rate by the steering sensitivity constant
  const turnRate = steeringInput * KART_PHYSICS.STEERING_SENSITIVITY * 0.032 * deltaTime;
  angle += turnRate;

  // Normalize angle to keep it between -PI and PI
  angle = Math.atan2(Math.sin(angle), Math.cos(angle));

  // Compute next positions
  let nextX = x + Math.cos(angle) * speed * deltaTime;
  let nextY = y + Math.sin(angle) * speed * deltaTime;

  // Collision with track walls
  const closest = getClosestWaypoint(nextX, nextY);
  const maxAllowedDistance = TRACK_WIDTH / 2 - KART_RADIUS;

  let collided = false;
  if (closest.distance > maxAllowedDistance) {
    collided = true;
    
    // Wall vector from waypoint to kart
    const dx = nextX - closest.waypoint.x;
    const dy = nextY - closest.waypoint.y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    
    // Normal vector pointing outwards
    const ux = dx / dist;
    const uy = dy / dist;

    // Push the kart back inside the track boundary
    nextX = closest.waypoint.x + ux * maxAllowedDistance;
    nextY = closest.waypoint.y + uy * maxAllowedDistance;

    // Bounce response:
    // Drop speed significantly
    speed *= KART_PHYSICS.BOUNCE_DECAY;

    // Help the player align with the track direction so they don't get stuck
    const tangent = getWaypointTangent(closest.index);
    const tangentAngle = Math.atan2(tangent.y, tangent.x);
    
    // Interpolate kart angle towards the track tangent
    let diff = tangentAngle - angle;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    angle += diff * 0.3; // Align 30% towards track direction
  }

  // Lap / Progress Tracking
  const numWaypoints = TRACK_WAYPOINTS.length;
  const currentWaypointIndex = closest.index;
  const previousWaypointIndex = kart.waypointIndex !== undefined ? kart.waypointIndex : currentWaypointIndex;

  let newLap = lap;
  
  // Track lap crossings
  // If moving from high index (near end of track) to low index (near start of track)
  const crossedForward = (previousWaypointIndex > numWaypoints - 20 && currentWaypointIndex < 20);
  const crossedBackward = (previousWaypointIndex < 20 && currentWaypointIndex > numWaypoints - 20);

  if (crossedForward) {
    newLap += 1;
  } else if (crossedBackward) {
    newLap = Math.max(1, newLap - 1);
  }

  // Progress is lap * 1000 + current waypoint index.
  // This provides a linear ordering of who is ahead.
  const newProgress = newLap * 1000 + currentWaypointIndex;

  return {
    x: nextX,
    y: nextY,
    angle,
    speed,
    lap: newLap,
    progress: newProgress,
    waypointIndex: currentWaypointIndex,
    boostTimer,
    slowTimer,
    collided
  };
};
