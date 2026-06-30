// components/ItemBox.jsx
import React from 'react';
import { 
  Group, 
  Rect, 
  Path, 
  Skia, 
  BlurMask 
} from '@shopify/react-native-skia';

export default function ItemBox({ x, y, active }) {
  if (!active) return null;

  // Animate using the system clock directly in the render function
  const time = Date.now();
  const pulse = 1.0 + 0.15 * Math.sin(time * 0.005);
  const rotation = (time * 0.05) % 360;

  // Rainbow color shifting using sine waves
  const freq = 0.002;
  const r = Math.floor(Math.sin(freq * time + 0) * 127 + 128);
  const g = Math.floor(Math.sin(freq * time + 2) * 127 + 128);
  const b = Math.floor(Math.sin(freq * time + 4) * 127 + 128);
  const rgbColor = `rgb(${r},${g},${b})`;

  // Path for the question mark "?" in the center
  const qPath = Skia.Path.Make();
  // Drawing a simple blocky question mark:
  // Hook at top:
  qPath.moveTo(-3, -5);
  qPath.lineTo(-3, -7);
  qPath.lineTo(3, -7);
  qPath.lineTo(3, -3);
  qPath.lineTo(0, -1);
  qPath.lineTo(0, 2);
  // Dot at bottom:
  qPath.moveTo(0, 5);
  qPath.lineTo(0, 6); // short line or dot representation
  
  return (
    <Group transform={[{ translateX: x }, { translateY: y }, { scale: pulse }]}>
      {/* Glow effect (drawn behind) */}
      <Group transform={[{ rotate: rotation }]}>
        <Rect
          x={-12}
          y={-12}
          width={24}
          height={24}
          color={rgbColor}
          rx={4}
          ry={4}
        >
          <BlurMask blur={8} style="normal" />
        </Rect>
      </Group>

      {/* Main item box diamond (rotated square) */}
      <Group transform={[{ rotate: rotation }]}>
        <Rect
          x={-10}
          y={-10}
          width={20}
          height={20}
          color={rgbColor}
          rx={3}
          ry={3}
        />
        {/* Inner white outline to make it pop */}
        <Rect
          x={-8}
          y={-8}
          width={16}
          height={16}
          color="transparent"
          strokeWidth={1.5}
          style="stroke"
          borderColor="#FFFFFF"
          rx={2}
          ry={2}
        />
      </Group>

      {/* Question Mark in the center (un-rotated so it stays upright) */}
      <Path
        path={qPath}
        color="#FFFFFF"
        style="stroke"
        strokeWidth={2.5}
        strokeCap="round"
      />
    </Group>
  );
}
