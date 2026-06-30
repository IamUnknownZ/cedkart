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

export default function Kart({ 
  x, 
  y, 
  angle, 
  color, 
  isLocal, 
  isBoosted, 
  isSlowed 
}) {
  // Dimension constants
  const width = 20;
  const height = 12;

  // Flame trail path (drawn behind the kart)
  const flamePath = Skia.Path.Make();
  flamePath.moveTo(-width / 2 - 2, -4);
  flamePath.lineTo(-width / 2 - 15, 0); // pointing backwards
  flamePath.lineTo(-width / 2 - 2, 4);
  flamePath.close();

  // Ice particle offsets
  const iceOffsets = [
    { dx: -6, dy: -8, r: 3 },
    { dx: 6, dy: 8, r: 2 },
    { dx: -10, dy: 6, r: 4 },
    { dx: 10, dy: -6, r: 3 }
  ];

  // Local indicator arrow (pointing down at kart)
  const arrowPath = Skia.Path.Make();
  arrowPath.moveTo(0, -18);
  arrowPath.lineTo(-6, -26);
  arrowPath.lineTo(6, -26);
  arrowPath.close();

  return (
    // Translate to kart position and rotate
    <Group transform={[{ translateX: x }, { translateY: y }, { rotate: angle }]}>
      
      {/* 1. Boost Flame Trail (Yellow/Orange pulsing) */}
      {isBoosted && (
        <Group>
          {/* Outer glow flame */}
          <Path 
            path={flamePath} 
            color="#FF8800" 
            style="fill"
          >
            <BlurMask blur={4} style="normal" />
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
            x={-width / 2 - 2}
            y={-height / 2 - 2}
            width={width + 4}
            height={height + 4}
            color="rgba(0, 210, 255, 0.2)"
            rx={3}
            ry={3}
          />
        </Group>
      )}

      {/* 3. Kart Wheels (4 black wheels) */}
      {/* Front Left */}
      <Rect x={width / 4} y={-height / 2 - 2} width={5} height={3} color="#000000" rx={1} ry={1} />
      {/* Front Right */}
      <Rect x={width / 4} y={height / 2 - 1} width={5} height={3} color="#000000" rx={1} ry={1} />
      {/* Rear Left */}
      <Rect x={-width / 2} y={-height / 2 - 2} width={6} height={3} color="#000000" rx={1} ry={1} />
      {/* Rear Right */}
      <Rect x={-width / 2} y={height / 2 - 1} width={6} height={3} color="#000000" rx={1} ry={1} />

      {/* 4. Kart Rear Axle / Exhaust */}
      <Rect x={-width / 2 - 1} y={-3} width={2} height={6} color="#444444" />

      {/* 5. Kart Body (Colored main body) */}
      <Rect
        x={-width / 2}
        y={-height / 2}
        width={width}
        height={height}
        color={color}
        rx={3}
        ry={3}
      />

      {/* 6. Front Nose Cone (Aerodynamic tip) */}
      <Rect
        x={width / 2 - 2}
        y={-height / 2 + 2}
        width={4}
        height={height - 4}
        color={color}
        rx={1}
        ry={1}
      />

      {/* 7. Engine Block / Intake (Silver box behind driver) */}
      <Rect x={-width / 4} y={-3} width={5} height={6} color="#CCCCCC" rx={1} ry={1} />

      {/* 8. Driver Helmet (White circle with dark visor) */}
      <Circle cx={2} cy={0} r={4} color="#FFFFFF" />
      {/* Visor (pointing forward - positive X) */}
      <Rect x={3} y={-2} width={2} height={4} color="#111111" rx={0.5} ry={0.5} />

      {/* 9. Local Player Indicator (Downward-pointing white arrow above the kart) */}
      {isLocal && (
        <Group>
          {/* Arrow outline/glow */}
          <Path 
            path={arrowPath} 
            color="#00FF00" 
            style="fill"
            // Rotate the arrow back so it always points straight down relative to the screen, 
            // not rotated with the kart.
            // Since the parent group is rotated by `angle`, we rotate by `-angle` to keep it upright.
            transform={[{ rotate: -angle }]}
          >
            <BlurMask blur={3} style="normal" />
          </Path>
          <Path 
            path={arrowPath} 
            color="#FFFFFF" 
            style="fill"
            transform={[{ rotate: -angle }]}
          />
        </Group>
      )}
    </Group>
  );
}
