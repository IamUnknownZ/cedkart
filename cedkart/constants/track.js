// constants/track.js

export const TRACK_WIDTH = 90;
export const KART_RADIUS = 10; // Collision radius for karts

// Generate a smooth track loop.
// We can use a deformed ellipse to make a fun racing circuit with a straight and a chicane.
export const generateTrackWaypoints = () => {
  const points = [];
  const numPoints = 120;
  const centerX = 400;
  const centerY = 200;
  
  for (let i = 0; i < numPoints; i++) {
    const angle = (i / numPoints) * Math.PI * 2;
    // Add a bit of deformation to make a chicane on the bottom-right
    let rX = 280;
    let rY = 120;
    
    // Deform the ellipse to create a more dynamic circuit
    // A chicane at around angle = 0.5 to 1.5 radians
    let deformation = 0;
    if (angle > 0.3 && angle < 1.8) {
      deformation = -30 * Math.sin((angle - 0.3) * (Math.PI / 1.5));
    }
    
    const x = centerX + (rX + deformation) * Math.cos(angle);
    const y = centerY + (rY + deformation) * Math.sin(angle);
    points.push({ x, y });
  }
  return points;
};

export const TRACK_WAYPOINTS = generateTrackWaypoints();

// 3 item boxes placed evenly along the track (approximate indices in the waypoints array)
export const ITEM_BOX_CONFIGS = [
  { id: 'box_1', waypointIndex: 20 },  // Right-ish section
  { id: 'box_2', waypointIndex: 60 },  // Bottom-left section
  { id: 'box_3', waypointIndex: 100 }  // Top-left section
];

// Speed Boost Pads (Zippers) placed on the road surface
export const BOOST_PAD_CONFIGS = [35, 75, 110];

// Roadside static decorations (Pine trees & warning signboards)
export const DECORATION_CONFIGS = [
  // Left and right side pine trees
  { id: 'tree_1', waypointIndex: 5, lateralOffset: -65, type: 'tree' },
  { id: 'tree_2', waypointIndex: 12, lateralOffset: 65, type: 'tree' },
  { id: 'tree_3', waypointIndex: 25, lateralOffset: -70, type: 'tree' },
  { id: 'tree_4', waypointIndex: 30, lateralOffset: 75, type: 'tree' },
  { id: 'tree_5', waypointIndex: 45, lateralOffset: -65, type: 'tree' },
  { id: 'tree_6', waypointIndex: 50, lateralOffset: 65, type: 'tree' },
  { id: 'tree_7', waypointIndex: 68, lateralOffset: -75, type: 'tree' },
  { id: 'tree_8', waypointIndex: 72, lateralOffset: 70, type: 'tree' },
  { id: 'tree_9', waypointIndex: 85, lateralOffset: -65, type: 'tree' },
  { id: 'tree_10', waypointIndex: 95, lateralOffset: 65, type: 'tree' },
  { id: 'tree_11', waypointIndex: 105, lateralOffset: -70, type: 'tree' },
  { id: 'tree_12', waypointIndex: 115, lateralOffset: 75, type: 'tree' },
  
  // Neon directional warning signs at major chicanes/corners
  { id: 'sign_1', waypointIndex: 15, lateralOffset: 70, type: 'sign_left' },
  { id: 'sign_2', waypointIndex: 55, lateralOffset: -70, type: 'sign_right' },
  { id: 'sign_3', waypointIndex: 92, lateralOffset: 70, type: 'sign_left' },
];

// Checkered finish line configuration
export const FINISH_LINE = {
  waypointIndex: 90,
  x1: TRACK_WAYPOINTS[90].x,
  y1: TRACK_WAYPOINTS[90].y - TRACK_WIDTH / 2,
  x2: TRACK_WAYPOINTS[90].x,
  y2: TRACK_WAYPOINTS[90].y + TRACK_WIDTH / 2,
  // Normal vector pointing in direction of racing (forward along the track)
  normalX: 1, 
  normalY: 0
};
