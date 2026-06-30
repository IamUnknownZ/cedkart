// components/Kart.jsx
import React from 'react';
import { 
  Group, 
  Rect, 
  Circle, 
  Path, 
  Skia, 
  BlurMask 
} from '@shopify/react-native-skia';
import { projectPoint, projectToScreen } from '../engine/projection';

export default function Kart({ 
  x, 
  y, 
  angle, 
  camX, 
  camY, 
  camAngle,
  color, 
  isLocal, 
  isBoosted, 
  isSlowed,
  steeringInput = 0 // Optional: lean/sway offset when steering
}) {
  let screenX = 400;
  let screenY = 320;
  let drawScale = 1.35;
  let drawAngle = 0; // Relative rotation facing forward

  if (isLocal) {
    // Local player kart is locked to bottom-center of the screen
    // Lean slightly left/right based on steering input to simulate high-speed turn sway
    drawAngle = steeringInput * 0.15; // in radians
  } else {
    // Project opponent's world position to camera frame
    const rel = projectPoint(x, y, camX, camY, camAngle);
    
    // Only render if in front of the camera (Z > 3) and not too far away
    if (rel.rz <= 3 || rel.rz > 250) {
      return null;
    }

    // Project to 2D screen coordinates
    const screenPos = projectToScreen(rel.rx, rel.rz);
    screenX = screenPos.x;
    screenY = screenPos.y;
    
    // Scale kart size based on depth (Z)
    drawScale = screenPos.scale * 1.0; 
    
    // Opponent kart heading relative to camera heading
    drawAngle = angle - camAngle;
  }

  // Base dimensions of the kart (will be scaled by drawScale)
  const baseW = 16;
  const baseH = 10;

  // Flame trail path (drawn behind the kart - pointing backwards in relative coordinates)
  const flamePath = Skia.Path.Make();
  flamePath.moveTo(-baseW / 2 - 2, -3);
  flamePath.lineTo(-baseW / 2 - 12, 0); 
  flamePath.lineTo(-baseW / 2 - 3, 3);
  flamePath.close();

  // Ice particle offsets
  const iceOffsets = [
    { dx: -5, dy: -6, r: 2.5 },
    { dx: 5, dy: 6, r: 1.8 },
    { dx: -8, dy: 4, r: 3 },
    { dx: 8, dy: -5, r: 2.2 }
  ];

  // Local indicator arrow (pointing down at kart)
  const arrowPath = Skia.Path.Make();
  arrowPath.moveTo(0, -15);
  arrowPath.lineTo(-4, -21);
  arrowPath.lineTo(4, -21);
  arrowPath.close();

  return (
    // Translate to projected position, scale, and rotate according to heading
    <Group transform={[
      { translateX: screenX }, 
      { translateY: screenY }, 
      { scale: drawScale },
      { rotate: drawAngle }
    ]}>
      
      {/* 1. Boost Flame Trail (Yellow/Orange pulsing) */}
      {isBoosted && (
        <Group>
          {/* Outer glow flame */}
          <Path 
            path={flamePath} 
            color="#FF8800" 
            style="fill"
          >
            <BlurMask blur={3} style="normal" />
          </Path>
          {/* Inner hot flame */}
          <Path 
            path={flamePath} 
            color="#FFD700" 
            style="fill"
            transform={[{ scaleX: 0.7 }, { scaleY: 0.7 }]}
          />
        </Group>
      )}

      {/* 2. Slow Ice Particles (Blue/Cyan particles floating around kart) */}
      {isSlowed && (
        <Group>
          {iceOffsets.map((ice, i) => (
            <Circle
              key={i}
              cx={ice.dx}
              cy={ice.dy}
              r={ice.r}
              color="#00D2FF"
            >
              <BlurMask blur={1} style="normal" />
            </Circle>
          ))}
          {/* Cyan freeze tint around kart */}
          <Rect
            x={-baseW / 2 - 2}
            y={-baseH / 2 - 2}
            width={baseW + 4}
            height={baseH + 4}
            color="rgba(0, 210, 255, 0.15)"
            rx={2}
            ry={2}
          />
        </Group>
      )}

      {/* 3. Kart Wheels (4 black wheels) */}
      {/* Front Left */}
      <Rect x={baseW / 4} y={-baseH / 2 - 1.5} width={4} height={2} color="#000000" rx={0.5} ry={0.5} />
      {/* Front Right */}
      <Rect x={baseW / 4} y={baseH / 2 - 0.5} width={4} height={2} color="#000000" rx={0.5} ry={0.5} />
      {/* Rear Left */}
      <Rect x={-baseW / 2} y={-baseH / 2 - 1.5} width={5} height={2} color="#000000" rx={0.5} ry={0.5} />
      {/* Rear Right */}
      <Rect x={-baseW / 2} y={baseH / 2 - 0.5} width={5} height={2} color="#000000" rx={0.5} ry={0.5} />

      {/* 4. Kart Rear Exhaust */}
      <Rect x={-baseW / 2 - 1} y={-2} width={1.5} height={4} color="#333333" />

      {/* 5. Kart Body (Colored main body) */}
      <Rect
        x={-baseW / 2}
        y={-baseH / 2}
        width={baseW}
        height={baseH}
        color={color}
        rx={2}
        ry={2}
      />

      {/* 6. Front Nose Cone (Aerodynamic tip) */}
      <Rect
        x={baseW / 2 - 1.5}
        y={-baseH / 2 + 1.5}
        width={3}
        height={baseH - 3}
        color={color}
        rx={0.5}
        ry={0.5}
      />

      {/* 7. Engine Block (Silver box behind driver) */}
      <Rect x={-baseW / 4} y={-2} width={3.5} height={4} color="#B0B0B0" rx={0.5} ry={0.5} />

      {/* 8. Driver Helmet (White circle with dark visor) */}
      <Circle cx={1.5} cy={0} r={3} color="#FFFFFF" />
      {/* Visor pointing forward along positive X */}
      <Rect x={2.2} y={-1.5} width={1.5} height={3} color="#111111" rx={0.3} ry={0.3} />

      {/* 9. Local Player Indicator Arrow (Hovering straight down) */}
      {isLocal && (
        <Group>
          {/* Arrow outline/glow - rotate opposite to drawAngle to keep it upright on screen */}
          <Path 
            path={arrowPath} 
            color="#00FF66" 
            style="fill"
            transform={[{ rotate: -drawAngle }]}
          >
            <BlurMask blur={2} style="normal" />
          </Path>
          <Path 
            path={arrowPath} 
            color="#FFFFFF" 
            style="fill"
            transform={[{ rotate: -drawAngle }]}
          />
        </Group>
      )}
    </Group>
  );
}
