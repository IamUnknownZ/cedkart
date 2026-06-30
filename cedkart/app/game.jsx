// app/game.jsx
import React, { useEffect, useState, useRef, useMemo } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TouchableOpacity, 
  ActivityIndicator,
  Dimensions,
  Platform 
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Canvas, Group, Path, Circle } from '@shopify/react-native-skia';
import { ref, get } from 'firebase/database';
import { db } from '../firebase/config';
import { projectPoint, projectToScreen } from '../engine/projection';

// Converts world coordinates into mini-map 2D canvas coordinates (120x80 bounding box)
const getMiniMapCoords = (x, y) => {
  return {
    x: 60 + (x - 400) * 0.16,
    y: 40 + (y - 200) * 0.16
  };
};

import Track from '../components/Track';
import Kart from '../components/Kart';
import ItemBox from '../components/ItemBox';
import ItemButton from '../components/ItemButton';
import Countdown from '../components/Countdown';

import { useSteering } from '../hooks/useSteering';
import { useSocketSync } from '../hooks/useSocketSync';
import { useItems } from '../hooks/useItems';
import { useGameLoop } from '../hooks/useGameLoop';
import { getStartingPosition } from '../engine/track';
import { ITEM_BOX_CONFIGS, TRACK_WAYPOINTS, FINISH_LINE } from '../constants/track';

export default function Game() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { roomId, playerId, playerName, kartColor, isHost } = params;

  // Screen/Canvas dimensions
  const [dimensions, setDimensions] = useState({ width: 800, height: 400 });
  const [scale, setScale] = useState(1);
  const [offsets, setOffsets] = useState({ x: 0, y: 0 });

  // Game initialization states
  const [playersList, setPlayersList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [initialKart, setInitialKart] = useState(null);

  // Measure and compute proper canvas scaling and centering (fixed 2:1 aspect ratio)
  // Pre-calculate the scaled 2D track mini-map path
  const miniMapPath = useMemo(() => {
    const path = Skia.Path.Make();
    TRACK_WAYPOINTS.forEach((wp, idx) => {
      const coords = getMiniMapCoords(wp.x, wp.y);
      if (idx === 0) path.moveTo(coords.x, coords.y);
      else path.lineTo(coords.x, coords.y);
    });
    path.close();
    return path;
  }, []);

  const handleLayout = (event) => {
    const { width: w, height: h } = event.nativeEvent.layout;
    const targetRatio = 800 / 400; // aspect ratio 2:1
    let canvasW, canvasH, s;
    let offsetX = 0;
    let offsetY = 0;

    if (w / h > targetRatio) {
      canvasH = h;
      canvasW = h * targetRatio;
      s = h / 400;
      offsetX = (w - canvasW) / 2;
    } else {
      canvasW = w;
      canvasH = w / targetRatio;
      s = w / 800;
      offsetY = (h - canvasH) / 2;
    }

    setDimensions({ width: canvasW, height: canvasH });
    setScale(s);
    setOffsets({ x: offsetX, y: offsetY });
  };

  // 1. Fetch Room players from Firebase to setup starting grid
  useEffect(() => {
    async function initGrid() {
      if (roomId === 'DEVROOM') {
        const testDriverName = playerName || 'DEV_DRIVER';
        const testColor = kartColor || '#FF4444';
        
        setPlayersList([{ id: playerId, name: testDriverName, color: testColor }]);
        const startingPos = getStartingPosition(0);
        
        setInitialKart({
          x: startingPos.x,
          y: startingPos.y,
          angle: startingPos.angle,
          speed: 0,
          progress: 0,
          lap: 1,
          waypointIndex: 0,
          boostTimer: 0,
          slowTimer: 0,
        });
        setLoading(false);
        return;
      }

      try {
        const roomRef = ref(db, `rooms/${roomId}`);
        const snapshot = await get(roomRef);
        if (!snapshot.exists()) {
          router.replace('/');
          return;
        }

        const room = snapshot.val();
        const playersObj = room.players || {};
        const sortedIds = Object.keys(playersObj).sort();
        const myGridIndex = sortedIds.indexOf(playerId);
        
        // Setup players list for static meta info (names/colors)
        const list = sortedIds.map(id => ({
          id,
          name: playersObj[id].name,
          color: playersObj[id].kartColor,
        }));
        setPlayersList(list);

        // Compute local starting position
        const startingPos = getStartingPosition(myGridIndex);
        setInitialKart({
          x: startingPos.x,
          y: startingPos.y,
          angle: startingPos.angle,
          speed: 0,
          progress: 0,
          lap: 1,
          waypointIndex: 0,
          boostTimer: 0,
          slowTimer: 0,
        });
        setLoading(false);
      } catch (error) {
        console.error('Error initializing grid:', error);
        router.replace('/');
      }
    }
    initGrid();
  }, [roomId, playerId]);

  // 2. Setup Steering input (uses Accelerometer, fallbacks to manual Steer)
  const { steeringInput, setManualSteer } = useSteering(true);

  // 3. Connect Socket.io and synchronize
  const {
    socket,
    connected,
    raceStatus,
    countdown,
    setCountdown,
    winner,
    rankings,
    opponentTargets,
    opponentTargetsRef,
    playerEffects,
    emitPosition,
    emitFinishRace,
    onCountdownStartRef,
    onRaceStartedRef,
    onItemUsedRef,
    onItemBoxCollectedRef,
    onItemBoxRespawnedRef,
    onPlayerFinishedRef
  } = useSocketSync(roomId, playerId, playerName, kartColor);

  // Ref containing all players for the item target selection algorithm
  const allPlayersRef = useRef({});

  // 4. Setup Items system
  const {
    currentItem,
    activeItemBoxes,
    setActiveItemBoxes,
    handleItemBoxCollision,
    useCurrentItem
  } = useItems(playerId, roomId, socket, allPlayersRef, setLocalKartTimer);

  // 5. Connect game loop hook
  const { localKart, visualOpponents, hasFinished, setLocalKartTimer } = useGameLoop({
    initialKart,
    steeringInput,
    opponentTargets,
    activeItemBoxes,
    handleItemBoxCollision,
    emitPosition,
    emitFinishRace,
    raceStatus
  });

  // Track socket event listeners linking to items state
  useEffect(() => {
    onCountdownStartRef.current = () => {
      setCountdown(3);
      // Sequence countdown timers (3 -> 2 -> 1 -> GO)
      const t2 = setTimeout(() => setCountdown(2), 1000);
      const t1 = setTimeout(() => setCountdown(1), 2000);
      const t0 = setTimeout(() => setCountdown('GO!'), 3000);
      return () => {
        clearTimeout(t2);
        clearTimeout(t1);
        clearTimeout(t0);
      };
    };

    onItemBoxCollectedRef.current = (boxId) => {
      setActiveItemBoxes(prev => ({ ...prev, [boxId]: false }));
    };

    onItemBoxRespawnedRef.current = (boxId) => {
      setActiveItemBoxes(prev => ({ ...prev, [boxId]: true }));
    };

    onItemUsedRef.current = (targetId, item, duration) => {
      if (targetId === playerId) {
        setLocalKartTimer(item, duration);
      }
    };
  }, [setCountdown, setActiveItemBoxes]);

  // Keep a merged state of all players to sort ranks and identify target karts
  const allPlayersMerged = useMemo(() => {
    const list = {};
    if (!localKart) return list;

    // Add local player
    list[playerId] = {
      id: playerId,
      name: playerName,
      color: kartColor,
      progress: localKart.progress,
      lap: localKart.lap
    };
    // Add opponents
    Object.keys(visualOpponents).forEach(id => {
      const opp = visualOpponents[id];
      list[id] = {
        id,
        name: opp.name,
        color: opp.kartColor,
        progress: opp.progress,
        lap: opp.lap
      };
    });
    allPlayersRef.current = list;
    return list;
  }, [localKart, visualOpponents, playerId, playerName, kartColor]);

  // Compute standings rank (1st, 2nd, 3rd, 4th)
  const currentRank = useMemo(() => {
    const sorted = Object.values(allPlayersMerged)
      .sort((a, b) => b.progress - a.progress);
    const myIndex = sorted.findIndex(p => p.id === playerId);
    
    const suffixes = ['ST', 'ND', 'RD', 'TH'];
    return myIndex !== -1 ? `${myIndex + 1}${suffixes[myIndex]}` : '1ST';
  }, [allPlayersMerged, playerId]);

  // Handle navigating to results screen when race is over (Online)
  useEffect(() => {
    if (raceStatus === 'finished' && rankings.length > 0) {
      router.replace({
        pathname: '/results',
        params: {
          roomId,
          playerId,
          playerName,
          kartColor,
          isHost,
          winner,
          rankingsJson: JSON.stringify(rankings)
        }
      });
    }
  }, [raceStatus, rankings, winner]);

  // Handle navigating to results screen when race is finished (Offline DEVROOM)
  useEffect(() => {
    if (hasFinished && roomId === 'DEVROOM') {
      const finishTimer = setTimeout(() => {
        router.replace({
          pathname: '/results',
          params: {
            roomId,
            playerId,
            playerName,
            kartColor,
            isHost,
            winner: playerName,
            rankingsJson: JSON.stringify([
              {
                playerId,
                name: playerName,
                kartColor,
                rank: 1
              }
            ])
          }
        });
      }, 1500); // 1.5 second celebration delay after crossing the line
      return () => clearTimeout(finishTimer);
    }
  }, [hasFinished, roomId]);

  if (loading || !initialKart || !localKart) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#FF4444" />
        <Text style={styles.loadingText}>INITIALIZING GRID...</Text>
      </View>
    );
  }

  // Compute follow-camera coordinates positioned behind the local player
  const camAngle = localKart ? localKart.angle : 0;
  const camX = localKart ? localKart.x - Math.cos(camAngle) * 45 : 0;
  const camY = localKart ? localKart.y - Math.sin(camAngle) * 45 : 0;

  return (
    <View style={styles.container} onLayout={handleLayout}>
      
      {/* 3-2-1-GO Countdown overlay */}
      <Countdown count={countdown} />

      {/* Main Canvas Area */}
      <View style={[
        styles.canvasWrapper, 
        { 
          width: dimensions.width, 
          height: dimensions.height,
          left: offsets.x,
          top: offsets.y
        }
      ]}>
        <Canvas style={styles.canvas}>
          {/* Scale all coordinates from 800x400 space to fit actual size */}
          <Group transform={[{ scale }]}>
            
            {/* Render track */}
            <Track 
              camX={camX} 
              camY={camY} 
              camAngle={camAngle}
              canvasWidth={800} 
              canvasHeight={400} 
            />

            {/* Render Item Boxes */}
            {ITEM_BOX_CONFIGS.map(box => {
              const wp = TRACK_WAYPOINTS[box.waypointIndex];
              return (
                <ItemBox
                  key={box.id}
                  x={wp.x}
                  y={wp.y}
                  active={activeItemBoxes[box.id]}
                  camX={camX}
                  camY={camY}
                  camAngle={camAngle}
                />
              );
            })}

            {/* Render Opponent Karts */}
            {Object.keys(visualOpponents).map(id => {
              const opp = visualOpponents[id];
              // Determine if opponent is currently boosted or slowed based on network timers
              const effect = playerEffects[id];
              const now = Date.now();
              const isOppBoosted = effect && effect.item === 'boost' && effect.expiry > now;
              const isOppSlowed = effect && effect.item === 'slow' && effect.expiry > now;

              return (
                <Kart
                  key={id}
                  x={opp.x}
                  y={opp.y}
                  angle={opp.angle}
                  camX={camX}
                  camY={camY}
                  camAngle={camAngle}
                  color={opp.kartColor}
                  isLocal={false}
                  isBoosted={isOppBoosted}
                  isSlowed={isOppSlowed}
                />
              );
            })}

            {/* Render Local Kart */}
            <Kart
              x={localKart.x}
              y={localKart.y}
              angle={localKart.angle}
              camX={camX}
              camY={camY}
              camAngle={camAngle}
              color={kartColor}
              isLocal={true}
              isBoosted={localKart.boostTimer > 0}
              isSlowed={localKart.slowTimer > 0}
              steeringInput={steeringInput}
            />
          </Group>
        </Canvas>

        {/* Absolute Name Overlay above Opponents (Projected in perspective) */}
        {Object.keys(visualOpponents).map(id => {
          const opp = visualOpponents[id];
          
          // Project name tag relative to camera
          const rel = projectPoint(opp.x, opp.y, camX, camY, camAngle);
          
          // Render name tag only if the opponent is in front of the camera (Z > 3)
          if (rel.rz <= 3 || rel.rz > 250) return null;

          const screenPos = projectToScreen(rel.rx, rel.rz);
          
          // Position overlay centered above the projected kart
          const overlayX = screenPos.x * scale;
          // Offset Y upwards relative to distance scale so name tag stays above the kart
          const overlayY = (screenPos.y - 12 * screenPos.scale) * scale;

          return (
            <View 
              key={`name-${id}`} 
              style={[
                styles.nameLabelContainer, 
                { left: overlayX - 45, top: overlayY - 26 }
              ]}
            >
              <Text style={styles.nameLabelText} numberOfLines={1}>
                {opp.name}
              </Text>
            </View>
          );
        })}

        {/* HUD top-left: Laps */}
        <View style={styles.hudLap}>
          <Text style={styles.hudLabel}>LAP</Text>
          <Text style={styles.hudValue}>
            {Math.min(localKart.lap, 3)}/3
          </Text>
        </View>

        {/* HUD top-right: Standings position */}
        <View style={styles.hudPos}>
          <Text style={styles.hudLabel}>POSITION</Text>
          <Text style={styles.hudValue}>{currentRank}</Text>
        </View>

        {/* 2D Mini-map HUD (Bottom-Right, above controls) */}
        <View style={styles.miniMapContainer}>
          <Canvas style={styles.miniMapCanvas}>
            {/* Draw track trace line */}
            <Path
              path={miniMapPath}
              color="rgba(0, 210, 255, 0.35)"
              strokeWidth={2.5}
              style="stroke"
            />
            {/* Finish Line Indicator Dot (White) */}
            {(() => {
              const finPos = getMiniMapCoords(TRACK_WAYPOINTS[FINISH_LINE.waypointIndex].x, TRACK_WAYPOINTS[FINISH_LINE.waypointIndex].y);
              return <Circle cx={finPos.x} cy={finPos.y} r={2.5} color="#FFFFFF" />;
            })()}
            {/* Opponent dots */}
            {Object.keys(visualOpponents).map(id => {
              const opp = visualOpponents[id];
              const pos = getMiniMapCoords(opp.x, opp.y);
              return (
                <Circle
                  key={`dot-${id}`}
                  cx={pos.x}
                  cy={pos.y}
                  r={3.2}
                  color={opp.kartColor}
                />
              );
            })}
            {/* Local player dot (Green) */}
            {(() => {
              const localPos = getMiniMapCoords(localKart.x, localKart.y);
              return <Circle cx={localPos.x} cy={localPos.y} r={3.8} color="#00FF66" />;
            })()}
          </Canvas>
        </View>

        {/* Touch fallback controls for Web / Simulator */}
        <View style={styles.steeringControls} pointerEvents="box-none">
          {/* Steer Left Area */}
          <TouchableOpacity
            style={styles.steerLeftZone}
            activeOpacity={0.1}
            onPressIn={() => setManualSteer(-1)}
            onPressOut={() => setManualSteer(0)}
          >
            <View style={styles.manualArrow}>
              <Text style={styles.arrowText}>◀</Text>
            </View>
          </TouchableOpacity>

          {/* Steer Right Area */}
          <TouchableOpacity
            style={styles.steerRightZone}
            activeOpacity={0.1}
            onPressIn={() => setManualSteer(1)}
            onPressOut={() => setManualSteer(0)}
          >
            <View style={styles.manualArrow}>
              <Text style={styles.arrowText}>▶</Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>

      {/* Item Activation HUD Overlay (Bottom-Center) */}
      <ItemButton 
        item={currentItem} 
        onPress={useCurrentItem} 
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0f',
  },
  miniMapContainer: {
    position: 'absolute',
    bottom: 80,
    right: 15,
    width: 120,
    height: 80,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    overflow: 'hidden',
    zIndex: 6,
  },
  miniMapCanvas: {
    flex: 1,
  },
  loadingText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
    letterSpacing: 2,
    marginTop: 15,
    textAlign: 'center',
  },
  canvasWrapper: {
    position: 'absolute',
    overflow: 'hidden',
    backgroundColor: '#1a3a1a', // Green grass fallback
  },
  canvas: {
    flex: 1,
  },
  hudLap: {
    position: 'absolute',
    top: 15,
    left: 15,
    backgroundColor: 'rgba(0,0,0,0.75)',
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
  },
  hudPos: {
    position: 'absolute',
    top: 15,
    right: 15,
    backgroundColor: 'rgba(0,0,0,0.75)',
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
  },
  hudLabel: {
    color: '#8888aa',
    fontSize: 8,
    fontWeight: 'bold',
    letterSpacing: 1.5,
  },
  hudValue: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '900',
    fontStyle: 'italic',
  },
  nameLabelContainer: {
    position: 'absolute',
    width: 90,
    backgroundColor: 'rgba(0,0,0,0.75)',
    paddingVertical: 2,
    paddingHorizontal: 4,
    borderRadius: 4,
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
  },
  nameLabelText: {
    color: '#ffffff',
    fontSize: 8,
    fontWeight: 'bold',
  },
  steeringControls: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 5,
  },
  steerLeftZone: {
    width: '35%',
    height: '100%',
    justifyContent: 'center',
    paddingLeft: 20,
  },
  steerRightZone: {
    width: '35%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingRight: 20,
  },
  manualArrow: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 18,
  },
});
