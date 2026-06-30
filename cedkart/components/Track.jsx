// components/Track.jsx
import React, { useMemo } from 'react';
import { 
  Group, 
  Rect, 
  Path, 
  Skia, 
  Line, 
  DashPathEffect,
  BlurMask,
  Circle
} from '@shopify/react-native-skia';
import { 
  TRACK_WAYPOINTS, 
  TRACK_WIDTH, 
  FINISH_LINE,
  BOOST_PAD_CONFIGS,
  DECORATION_CONFIGS 
} from '../constants/track';
import { getWaypointNormal, getWaypointTangent } from '../engine/track';
import { 
  projectPoint, 
  projectToScreen, 
  HORIZON_Y 
} from '../engine/projection';

export default function Track({ camX, camY, camAngle, canvasWidth = 800, canvasHeight = 400 }) {
  
  // Star positions for the sky (glowing retro look)
  const stars = useMemo(() => {
    return Array.from({ length: 30 }).map((_, i) => ({
      cx: Math.random() * 800,
      cy: Math.random() * HORIZON_Y,
      r: Math.random() * 1.5 + 0.5
    }));
  }, []);

  // Compute and depth-sort all drawables (segments, boost pads, trees, signs) 
  // from furthest to closest (Painter's Algorithm)
  const drawables = useMemo(() => {
    const list = [];
    const len = TRACK_WAYPOINTS.length;
    const halfW = TRACK_WIDTH / 2;

    // 1. Calculate screen projections for all waypoint left/right boundaries
    const projectedWaypoints = TRACK_WAYPOINTS.map((wp, i) => {
      const normal = getWaypointNormal(i);
      const tangent = getWaypointTangent(i);
      
      const leftX = wp.x - normal.x * halfW;
      const leftY = wp.y - normal.y * halfW;
      const rightX = wp.x + normal.x * halfW;
      const rightY = wp.y + normal.y * halfW;

      // Project points to camera space
      const lProj = projectPoint(leftX, leftY, camX, camY, camAngle);
      const rProj = projectPoint(rightX, rightY, camX, camY, camAngle);

      return {
        lProj,
        rProj,
        tangent,
        normal,
        lScreen: projectToScreen(lProj.rx, lProj.rz),
        rScreen: projectToScreen(rProj.rx, rProj.rz)
      };
    });

    // 2. Add Track Segments (and embedded boost pads)
    for (let i = 0; i < len; i++) {
      const nextIdx = (i + 1) % len;
      const p1 = projectedWaypoints[i];
      const p2 = projectedWaypoints[nextIdx];
      const avgZ = (p1.lProj.rz + p2.lProj.rz) / 2;

      // Draw only if segment is in front of the camera (Z > 2) and within visible limit (Z < 250)
      if (p1.lProj.rz > 2 && p2.lProj.rz > 2 && p1.lProj.rz < 250) {
        list.push({
          type: 'segment',
          z: avgZ,
          index: i,
          p1,
          p2
        });
      }
    }

    // 3. Add Roadside Decorations (Trees, Signboards)
    DECORATION_CONFIGS.forEach(deco => {
      const wp = TRACK_WAYPOINTS[deco.waypointIndex];
      const normal = getWaypointNormal(deco.waypointIndex);
      
      // Compute 3D coordinates based on track normal and lateral offset
      const decX = wp.x + normal.x * deco.lateralOffset;
      const decY = wp.y + normal.y * deco.lateralOffset;

      const rel = projectPoint(decX, decY, camX, camY, camAngle);

      if (rel.rz > 2.5 && rel.rz < 250) {
        list.push({
          type: 'decoration',
          z: rel.rz,
          decoType: deco.type,
          id: deco.id,
          screenPos: projectToScreen(rel.rx, rel.rz)
        });
      }
    });

    // 4. Sort descending by depth Z (furthest drawn first, closest on top)
    return list.sort((a, b) => b.z - a.z);
  }, [camX, camY, camAngle]);

  return (
    <Group>
      {/* 1. Space Sky */}
      <Rect 
        x={0} 
        y={0} 
        width={canvasWidth} 
        height={HORIZON_Y} 
        color="#080810"
      />
      {stars.map((star, i) => (
        <Circle 
          key={i} 
          cx={star.cx} 
          cy={star.cy} 
          r={star.r} 
          color="#ffffff" 
          opacity={0.7}
        />
      ))}

      {/* Horizon glow line */}
      <Line
        p1={{ x: 0, y: HORIZON_Y }}
        p2={{ x: canvasWidth, y: HORIZON_Y }}
        color="#00D2FF"
        strokeWidth={1.5}
      >
        <BlurMask blur={2} style="normal" />
      </Line>

      {/* 2. Grass Ground */}
      <Rect 
        x={0} 
        y={HORIZON_Y} 
        width={canvasWidth} 
        height={canvasHeight - HORIZON_Y} 
        color="#152815"
      />

      {/* 3. Render Projected Drawables (Painter's Algorithm) */}
      {drawables.map((drawable, dIdx) => {
        if (drawable.type === 'segment') {
          const { p1, p2, index } = drawable.data;
          
          // Build asphalt path polygon
          const path = Skia.Path.Make();
          path.moveTo(p1.lScreen.x, p1.lScreen.y);
          path.lineTo(p1.rScreen.x, p1.rScreen.y);
          path.lineTo(p2.rScreen.x, p2.rScreen.y);
          path.lineTo(p2.lScreen.x, p2.lScreen.y);
          path.close();

          // Alternating red/white curbs
          const curbColor = index % 2 === 0 ? '#FF3333' : '#FFFFFF';

          // Draw left curb
          const leftCurbPath = Skia.Path.Make();
          const leftWidth1 = 5 * p1.lScreen.scale;
          const leftWidth2 = 5 * p2.lScreen.scale;
          leftCurbPath.moveTo(p1.lScreen.x - leftWidth1, p1.lScreen.y);
          leftCurbPath.lineTo(p1.lScreen.x, p1.lScreen.y);
          leftCurbPath.lineTo(p2.lScreen.x, p2.lScreen.y);
          leftCurbPath.lineTo(p2.lScreen.x - leftWidth2, p2.lScreen.y);
          leftCurbPath.close();

          // Draw right curb
          const rightCurbPath = Skia.Path.Make();
          const rightWidth1 = 5 * p1.rScreen.scale;
          const rightWidth2 = 5 * p2.rScreen.scale;
          rightCurbPath.moveTo(p1.rScreen.x, p1.rScreen.y);
          rightCurbPath.lineTo(p1.rScreen.x + rightWidth1, p1.rScreen.y);
          rightCurbPath.lineTo(p2.rScreen.x + rightWidth2, p2.rScreen.y);
          rightCurbPath.lineTo(p2.rScreen.x, p2.rScreen.y);
          rightCurbPath.close();

          const isFinishLine = index === FINISH_LINE.waypointIndex;
          const isBoostPad = BOOST_PAD_CONFIGS.includes(index);

          // Build projected boost pad arrow if present
          let boostPadPath = null;
          if (isBoostPad) {
            const wp = TRACK_WAYPOINTS[index];
            const t = p1.tangent;
            const n = p1.normal;

            // Define points of a chevron arrow in world space
            const pTip = projectPoint(wp.x + t.x * 12, wp.y + t.y * 12, camX, camY, camAngle);
            const pL = projectPoint(wp.x - t.x * 10 - n.x * 18, wp.y - t.y * 10 - n.y * 18, camX, camY, camAngle);
            const pR = projectPoint(wp.x - t.x * 10 + n.x * 18, wp.y - t.y * 10 + n.y * 18, camX, camY, camAngle);

            const screenTip = projectToScreen(pTip.rx, pTip.rz);
            const screenL = projectToScreen(pL.rx, pL.rz);
            const screenR = projectToScreen(pR.rx, pR.rz);

            boostPadPath = Skia.Path.Make();
            boostPadPath.moveTo(screenTip.x, screenTip.y);
            boostPadPath.lineTo(screenR.x, screenR.y);
            boostPadPath.lineTo(screenL.x, screenL.y);
            boostPadPath.close();
          }

          return (
            <Group key={`seg-${index}`}>
              {/* Asphalt segment */}
              <Path 
                path={path} 
                color="#20202e"
                style="fill" 
              />

              {/* Left Curb */}
              <Path
                path={leftCurbPath}
                color={curbColor}
                style="fill"
              />

              {/* Right Curb */}
              <Path
                path={rightCurbPath}
                color={curbColor}
                style="fill"
              />

              {/* Neon Speed Boost Pad overlay */}
              {isBoostPad && boostPadPath && (
                <Group>
                  <Path
                    path={boostPadPath}
                    color="#FFFF00" // Glowing neon yellow
                    style="fill"
                  >
                    <BlurMask blur={2} style="normal" />
                  </Path>
                  <Path
                    path={boostPadPath}
                    color="#FFFFFF" // Core highlights
                    style="fill"
                    transform={[{ scale: 0.65 }]}
                  />
                </Group>
              )}

              {/* Checkered Finish Line */}
              {isFinishLine && (
                <Group>
                  <Line
                    p1={{ x: p1.lScreen.x, y: p1.lScreen.y }}
                    p2={{ x: p1.rScreen.x, y: p1.rScreen.y }}
                    color="#ffffff"
                    strokeWidth={6 * p1.lScreen.scale}
                  >
                    <DashPathEffect intervals={[8 * p1.lScreen.scale, 8 * p1.lScreen.scale]} phase={0} />
                  </Line>
                  <Line
                    p1={{ x: p1.lScreen.x, y: p1.lScreen.y }}
                    p2={{ x: p1.rScreen.x, y: p1.rScreen.y }}
                    color="#000000"
                    strokeWidth={6 * p1.lScreen.scale}
                  >
                    <DashPathEffect intervals={[8 * p1.lScreen.scale, 8 * p1.lScreen.scale]} phase={8 * p1.lScreen.scale} />
                  </Line>
                </Group>
              )}
            </Group>
          );
        } else if (drawable.type === 'decoration') {
          const { id, decoType, screenPos } = drawable.data;
          const { x: sx, y: sy, scale: s } = screenPos;

          if (decoType === 'tree') {
            // Draw a cartoonish 3-tiered pine tree in 3D perspective
            const bottomFoliage = Skia.Path.Make();
            bottomFoliage.moveTo(sx, sy - 24 * s);
            bottomFoliage.lineTo(sx - 14 * s, sy - 6 * s);
            bottomFoliage.lineTo(sx + 14 * s, sy - 6 * s);
            bottomFoliage.close();

            const midFoliage = Skia.Path.Make();
            midFoliage.moveTo(sx, sy - 30 * s);
            midFoliage.lineTo(sx - 10 * s, sy - 14 * s);
            midFoliage.lineTo(sx + 10 * s, sy - 14 * s);
            midFoliage.close();

            const topFoliage = Skia.Path.Make();
            topFoliage.moveTo(sx, sy - 36 * s);
            topFoliage.lineTo(sx - 7 * s, sy - 22 * s);
            topFoliage.lineTo(sx + 7 * s, sy - 22 * s);
            topFoliage.close();

            return (
              <Group key={`deco-${id}`}>
                {/* Brown Trunk */}
                <Rect 
                  x={sx - 2.5 * s} 
                  y={sy - 6 * s} 
                  width={5 * s} 
                  height={6 * s} 
                  color="#6b3e1b" 
                />
                {/* 3 Green layers */}
                <Path path={bottomFoliage} color="#1b4522" style="fill" />
                <Path path={midFoliage} color="#275c2f" style="fill" />
                <Path path={topFoliage} color="#357841" style="fill" />
              </Group>
            );
          } else if (decoType === 'sign_left' || decoType === 'sign_right') {
            // Draw a yellow retro warning sign board on a post
            const arrowBoard = Skia.Path.Make();
            const signH = 10 * s;
            const signW = 16 * s;

            // Arrow shape
            const arrow = Skia.Path.Make();
            if (decoType === 'sign_left') {
              arrow.moveTo(sx + 4 * s, sy - 20 * s);
              arrow.lineTo(sx - 4 * s, sy - 20 * s);
              arrow.lineTo(sx - 1 * s, sy - 23 * s);
              arrow.moveTo(sx - 4 * s, sy - 20 * s);
              arrow.lineTo(sx - 1 * s, sy - 17 * s);
            } else {
              arrow.moveTo(sx - 4 * s, sy - 20 * s);
              arrow.lineTo(sx + 4 * s, sy - 20 * s);
              arrow.lineTo(sx + 1 * s, sy - 23 * s);
              arrow.moveTo(sx + 4 * s, sy - 20 * s);
              arrow.lineTo(sx + 1 * s, sy - 17 * s);
            }

            return (
              <Group key={`deco-${id}`}>
                {/* Steel post */}
                <Rect 
                  x={sx - 0.75 * s} 
                  y={sy - 15 * s} 
                  width={1.5 * s} 
                  height={15 * s} 
                  color="#7f8c8d" 
                />
                {/* Neon yellow warning board */}
                <Rect
                  x={sx - signW / 2}
                  y={sy - 25 * s}
                  width={signW}
                  height={signH}
                  color="#FFFF00"
                  rx={1 * s}
                  ry={1 * s}
                />
                {/* Black outline */}
                <Rect
                  x={sx - signW / 2 + 0.5 * s}
                  y={sy - 25 * s + 0.5 * s}
                  width={signW - 1 * s}
                  height={signH - 1 * s}
                  color="transparent"
                  strokeWidth={0.75 * s}
                  style="stroke"
                  borderColor="#000000"
                  rx={0.5 * s}
                  ry={0.5 * s}
                />
                {/* Arrow drawing */}
                <Path
                  path={arrow}
                  color="#000000"
                  style="stroke"
                  strokeWidth={1.5 * s}
                  strokeCap="round"
                  strokeJoin="round"
                />
              </Group>
            );
          }
        }
        return null;
      })}
    </Group>
  );
}
