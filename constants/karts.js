// constants/karts.js

export const KART_COLORS = {
  player1: '#FF4444',
  player2: '#4444FF',
  player3: '#44FF44',
  player4: '#FFD700'
};

export const COLOR_ARRAY = [
  '#FF4444', // Player 1 Red
  '#4444FF', // Player 2 Blue
  '#44FF44', // Player 3 Green
  '#FFD700'  // Player 4 Gold
];

export const KART_PHYSICS = {
  BASE_MAX_SPEED: 3.5,
  BOOST_MULTIPLIER: 1.8,
  SLOW_MULTIPLIER: 0.4,
  ACCELERATION: 0.1,
  DECELERATION: 0.98, // friction
  BOUNCE_DECAY: 0.6, // speed multiplier after bouncing off walls
  STEERING_SENSITIVITY: 1.5
};

// Return the grid offsets (dx, dy) for starting positions
// Placed in a 2x2 grid behind the finish line
export const STARTING_GRID_OFFSETS = [
  { lateral: -15, longitudinal: -15 }, // Row 1, Left
  { lateral: 15, longitudinal: -15 },  // Row 1, Right
  { lateral: -15, longitudinal: -35 }, // Row 2, Left
  { lateral: 15, longitudinal: -35 }   // Row 2, Right
];
