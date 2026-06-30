// engine/projection.js

// 3D Perspective Projection Constants
export const FOCAL_LENGTH = 280;      // Controls Field of View (FOV)
export const CAMERA_HEIGHT = 16;      // Height of camera above the track
export const FOLLOW_DISTANCE = 45;    // Distance of camera behind the player's kart
export const HORIZON_Y = 120;         // Y-coordinate of the horizon on the 800x400 canvas
export const SCREEN_CENTER_X = 400;   // Center X of the canvas

/**
 * Projects a 3D world coordinate relative to the camera heading.
 * @param {number} x - World X
 * @param {number} y - World Y
 * @param {number} camX - Camera X
 * @param {number} camY - Camera Y
 * @param {number} camAngle - Camera heading angle (radians)
 * @returns {Object} - Rotated relative coordinates: { rx, rz }
 */
export const projectPoint = (x, y, camX, camY, camAngle) => {
  const dx = x - camX;
  const dy = y - camY;

  // Rotate world coordinates around camera heading
  // Z (rz) is depth (forward from camera), X (rx) is horizontal offset (left/right)
  const cos = Math.cos(camAngle);
  const sin = Math.sin(camAngle);

  const rz = dx * cos + dy * sin;
  const rx = -dx * sin + dy * cos;

  return { rx, rz };
};

/**
 * Projects relative rx/rz coordinates onto the 2D screen.
 * @param {number} rx - Relative lateral offset
 * @param {number} rz - Relative depth (Z)
 * @returns {Object} - 2D screen coordinates: { x, y, scale }
 */
export const projectToScreen = (rx, rz) => {
  const scale = FOCAL_LENGTH / Math.max(0.1, rz);
  const screenX = SCREEN_CENTER_X + rx * scale;
  const screenY = HORIZON_Y + CAMERA_HEIGHT * scale;
  
  return { x: screenX, y: screenY, scale };
};
