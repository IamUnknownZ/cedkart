// components/ItemBox.jsx
import React from 'react';
import { 
  Group, 
  Rect, 
  Path, 
  Skia, 
  BlurMask 
} from '@shopify/react-native-skia';
import { projectPoint, projectToScreen } from '../engine/projection';

export default function ItemBox({ x, y, active, camX, camY, camAngle }) {
  if (!active) return null;

  // Project item box position to camera frame
  const rel = projectPoint(x, y, camX, camY, camAngle);

  // Render only if in front of the camera (Z > 3) and within view range
  if (rel.rz <= 3 || rel.rz > 250) {
    return null;
  }

  // Project to 2D screen coordinates
  const screenPos = projectToScreen(rel.rx, rel.rz);
  const screenX = screenPos.x;
  const screenY = screenPos.y;
  
  // Scale box size based on depth (Z)
  const drawScale = screenPos.scale * 1.0; 

  // Animate rotation and scale pulse using the system clock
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
  qPath.moveTo(-2.5, -4);
  qPath.lineTo(-2.5, -5.5);
  qPath.lineTo(2.5, -5.5);
  qPath.lineTo(2.5, -2.5);
  qPath.lineTo(0, -1);
  qPath.lineTo(0, 1.5);
  qPath.moveTo(0, 4);
  qPath.lineTo(0, 5); 
  
  return (
    // Translate to projected position, apply distance scale and pulse scale
    <Group transform={[
      { translateX: screenX }, 
      { translateY: screenY }, 
      { scale: drawScale * pulse }
    ]}>
      {/* Glow effect (drawn behind) */}
      <Group transform={[{ rotate: rotation }]}>
        <Rect
          x={-10}
          y={-10}
          width={20}
          height={20}
          color={rgbColor}
          rx={3}
          ry={3}
        >
          <BlurMask blur={6} style="normal" />
        </Rect>
      </Group>

      {/* Main item box diamond (rotated square) */}
      <Group transform={[{ rotate: rotation }]}>
        <Rect
          x={-8}
          y={-8}
          width={16}
          height={16}
          color={rgbColor}
          rx={2}
          ry={2}
        />
        {/* Inner white outline to make it pop */}
        <Rect
          x={-6}
          y={-6}
          width={12}
          height={12}
          color="transparent"
          strokeWidth={1}
          style="stroke"
          borderColor="#FFFFFF"
          rx={1.5}
          ry={1.5}
        />
      </Group>

      {/* Question Mark in the center (stays upright relative to the screen) */}
      <Path
        path={qPath}
        color="#FFFFFF"
        style="stroke"
        strokeWidth={2}
        strokeCap="round"
      />
    </Group>
  );
}
