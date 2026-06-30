// components/Track.jsx
import React, { useMemo } from 'react';
import { 
  Path, 
  Skia, 
  Rect, 
  Group, 
  Line, 
  DashPathEffect,
  BlurMask
} from '@shopify/react-native-skia';
import { TRACK_WAYPOINTS, TRACK_WIDTH, FINISH_LINE } from '../constants/track';

export default function Track({ canvasWidth = 800, canvasHeight = 400 }) {
  // Memoize the track center-line path
  const trackPath = useMemo(() => {
    const path = Skia.Path.Make();
    if (TRACK_WAYPOINTS.length > 0) {
      path.moveTo(TRACK_WAYPOINTS[0].x, TRACK_WAYPOINTS[0].y);
      for (let i = 1; i < TRACK_WAYPOINTS.length; i++) {
        path.lineTo(TRACK_WAYPOINTS[i].x, TRACK_WAYPOINTS[i].y);
      }
      path.close();
    }
    return path;
  }, []);

  return (
    <Group>
      {/* 1. Grass Background */}
      <Rect 
        x={0} 
        y={0} 
        width={canvasWidth} 
        height={canvasHeight} 
        color="#1a3a1a" // Dark green grass
      />

      {/* 2. Glowing White Outer Border (Underneath) */}
      <Path
        path={trackPath}
        style="stroke"
        strokeWidth={TRACK_WIDTH + 6}
        color="#ffffff"
        strokeCap="round"
        strokeJoin="round"
      >
        <BlurMask blur={3} style="outer" />
      </Path>

      {/* Solid White Base Border */}
      <Path
        path={trackPath}
        style="stroke"
        strokeWidth={TRACK_WIDTH + 6}
        color="#ffffff"
        strokeCap="round"
        strokeJoin="round"
      />

      {/* 3. Track Asphalt Surface */}
      <Path
        path={trackPath}
        style="stroke"
        strokeWidth={TRACK_WIDTH}
        color="#2a2a3a" // Dark grey asphalt
        strokeCap="round"
        strokeJoin="round"
      />

      {/* 4. Checkered Finish Line */}
      {/* Row 1: White dashes */}
      <Line
        p1={{ x: FINISH_LINE.x1, y: FINISH_LINE.y1 }}
        p2={{ x: FINISH_LINE.x2, y: FINISH_LINE.y2 }}
        color="#ffffff"
        strokeWidth={10}
        style="stroke"
      >
        <DashPathEffect intervals={[6, 6]} phase={0} />
      </Line>

      {/* Row 1: Black dashes (offset by phase 6) */}
      <Line
        p1={{ x: FINISH_LINE.x1, y: FINISH_LINE.y1 }}
        p2={{ x: FINISH_LINE.x2, y: FINISH_LINE.y2 }}
        color="#000000"
        strokeWidth={10}
        style="stroke"
      >
        <DashPathEffect intervals={[6, 6]} phase={6} />
      </Line>

      {/* Row 2: Black/White offset next to Row 1 to make it double-row checkered */}
      {/* We shift the coordinates slightly forward along the racing direction */}
      <Line
        p1={{ x: FINISH_LINE.x1 + 10, y: FINISH_LINE.y1 }}
        p2={{ x: FINISH_LINE.x2 + 10, y: FINISH_LINE.y2 }}
        color="#000000"
        strokeWidth={10}
        style="stroke"
      >
        <DashPathEffect intervals={[6, 6]} phase={0} />
      </Line>
      
      <Line
        p1={{ x: FINISH_LINE.x1 + 10, y: FINISH_LINE.y1 }}
        p2={{ x: FINISH_LINE.x2 + 10, y: FINISH_LINE.y2 }}
        color="#ffffff"
        strokeWidth={10}
        style="stroke"
      >
        <DashPathEffect intervals={[6, 6]} phase={6} />
      </Line>
    </Group>
  );
}
