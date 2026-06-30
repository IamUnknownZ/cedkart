// app/results.jsx
import React, { useEffect, useState, useRef } from 'react';
import { 
  StyleSheet, 
  Text, 
  TouchableOpacity, 
  View, 
  ScrollView,
  Dimensions 
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { listenToRoom, updateRoomStatus, leaveRoom, setRoomWinner } from '../firebase/rooms';
import { COLOR_ARRAY } from '../constants/karts';

export default function Results() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { roomId, playerId, playerName, kartColor, isHost, winner, rankingsJson } = params;

  const [rankings, setRankings] = useState([]);
  const [confetti, setConfetti] = useState([]);
  const screenDimensions = Dimensions.get('window');

  // Parse rankings
  useEffect(() => {
    if (rankingsJson) {
      try {
        setRankings(JSON.parse(rankingsJson));
      } catch (e) {
        console.error('Error parsing rankings:', e);
      }
    }
  }, [rankingsJson]);

  // Subscribe to room updates
  // If the host presses "PLAY AGAIN" and resets status to 'waiting',
  // clients will immediately transition back to /lobby.
  useEffect(() => {
    if (!roomId) return;

    const unsubscribe = listenToRoom(roomId, (room) => {
      if (room && room.status === 'waiting') {
        router.replace({
          pathname: '/lobby',
          params: { roomId, playerId, playerName, kartColor, isHost }
        });
      }
    });

    return () => unsubscribe();
  }, [roomId]);

  // Confetti Particle System
  useEffect(() => {
    // Generate 40 initial confetti particles
    const initialConfetti = Array.from({ length: 45 }).map((_, i) => ({
      id: i,
      x: Math.random() * screenDimensions.width,
      y: -20 - Math.random() * 100,
      size: Math.random() * 8 + 6,
      color: COLOR_ARRAY[Math.floor(Math.random() * COLOR_ARRAY.length)],
      speedY: Math.random() * 3 + 2,
      speedX: Math.sin(Math.random() * Math.PI) * 1.5,
      rotation: Math.random() * 360,
      rotSpeed: Math.random() * 5 - 2.5
    }));

    setConfetti(initialConfetti);

    let frameId;
    const updateConfetti = () => {
      setConfetti(prev => 
        prev.map(p => {
          let nextY = p.y + p.speedY;
          let nextX = p.x + p.speedX;
          let nextRot = p.rotation + p.rotSpeed;

          // Loop back to top
          if (nextY > screenDimensions.height) {
            nextY = -20;
            nextX = Math.random() * screenDimensions.width;
          }

          return {
            ...p,
            y: nextY,
            x: nextX,
            rotation: nextRot
          };
        })
      );
      frameId = requestAnimationFrame(updateConfetti);
    };

    frameId = requestAnimationFrame(updateConfetti);
    return () => cancelAnimationFrame(frameId);
  }, []);

  const handlePlayAgain = async () => {
    if (roomId === 'DEVROOM') {
      router.replace('/');
      return;
    }
    if (isHost === 'true') {
      try {
        // Reset room details in Firebase (status -> waiting, clear winner and rankings)
        await setRoomWinner(roomId, null, []);
        await updateRoomStatus(roomId, 'waiting');
      } catch (error) {
        console.error('Error restarting room:', error);
      }
    }
  };

  const handleGoHome = async () => {
    try {
      await leaveRoom(roomId, playerId);
      router.replace('/');
    } catch (error) {
      console.error('Error leaving room:', error);
      router.replace('/');
    }
  };

  const amIHost = isHost === 'true';

  return (
    <View style={styles.container}>
      {/* Render Confetti Particles */}
      {confetti.map(p => (
        <View
          key={p.id}
          style={[
            styles.confettiPiece,
            {
              left: p.x,
              top: p.y,
              width: p.size,
              height: p.size,
              backgroundColor: p.color,
              transform: [{ rotate: `${p.rotation}deg` }]
            }
          ]}
        />
      ))}

      {/* Grid Lines */}
      <View style={styles.gridLines} pointerEvents="none" />

      <View style={styles.content}>
        {/* Title */}
        <Text style={styles.resultsTitle}>RACE RESULTS</Text>
        
        {/* Winner Highlight */}
        <View style={styles.winnerSection}>
          <Text style={styles.winnerLabel}>👑 CHAMPION 👑</Text>
          <Text style={styles.winnerName}>{winner || 'UNKNOWN'}</Text>
        </View>

        {/* Standings Table */}
        <View style={styles.standingsContainer}>
          <ScrollView contentContainerStyle={styles.scrollContent}>
            {rankings.map((rankItem, index) => {
              const placeText = index === 0 ? '1st' : index === 1 ? '2nd' : index === 2 ? '3rd' : '4th';
              const placeStyle = index === 0 ? styles.firstPlace : index === 1 ? styles.secondPlace : index === 2 ? styles.thirdPlace : styles.fourthPlace;

              return (
                <View key={rankItem.playerId} style={styles.rankRow}>
                  <Text style={[styles.placeText, placeStyle]}>{placeText}</Text>
                  <View style={[styles.colorIndicator, { backgroundColor: rankItem.kartColor }]} />
                  <Text style={styles.playerName} numberOfLines={1}>
                    {rankItem.name} {rankItem.playerId === playerId && '(YOU)'}
                  </Text>
                </View>
              );
            })}
          </ScrollView>
        </View>

        {/* Buttons Controls */}
        <View style={styles.controls}>
          {amIHost ? (
            <TouchableOpacity 
              style={[styles.button, styles.restartButton]} 
              onPress={handlePlayAgain}
            >
              <Text style={styles.buttonText}>PLAY AGAIN</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.waitingContainer}>
              <Text style={styles.waitingText}>WAITING FOR HOST TO RESTART...</Text>
            </View>
          )}

          <TouchableOpacity 
            style={[styles.button, styles.homeButton]} 
            onPress={handleGoHome}
          >
            <Text style={styles.buttonText}>EXIT TO HOME</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0f',
    justifyContent: 'center',
    alignItems: 'center',
  },
  gridLines: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.01)',
  },
  confettiPiece: {
    position: 'absolute',
    borderRadius: 2,
    zIndex: 1,
    opacity: 0.8,
  },
  content: {
    width: '90%',
    height: '90%',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 10,
  },
  resultsTitle: {
    fontSize: 24,
    fontWeight: '950',
    fontStyle: 'italic',
    color: '#00D2FF',
    letterSpacing: 4,
    textShadowColor: '#00D2FF',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 6,
  },
  winnerSection: {
    alignItems: 'center',
    backgroundColor: 'rgba(255, 215, 0, 0.08)',
    borderColor: '#FFD700',
    borderWidth: 1.5,
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 40,
    minWidth: 260,
    shadowColor: '#FFD700',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  winnerLabel: {
    color: '#FFD700',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 2,
  },
  winnerName: {
    color: '#ffffff',
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 1,
    marginTop: 4,
    textShadowColor: '#ffffff',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 4,
  },
  standingsContainer: {
    width: '60%',
    maxHeight: '40%',
    backgroundColor: 'rgba(20, 20, 30, 0.75)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    padding: 10,
  },
  scrollContent: {
    alignItems: 'stretch',
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255,255,255,0.04)',
  },
  placeText: {
    width: 50,
    fontSize: 14,
    fontWeight: '900',
    fontStyle: 'italic',
    textAlign: 'center',
  },
  firstPlace: { color: '#FFD700' },
  secondPlace: { color: '#C0C0C0' },
  thirdPlace: { color: '#CD7F32' },
  fourthPlace: { color: '#8888aa' },
  colorIndicator: {
    width: 20,
    height: 12,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: '#ffffff',
    marginHorizontal: 15,
  },
  playerName: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
    width: '100%',
  },
  button: {
    paddingVertical: 10,
    paddingHorizontal: 25,
    borderRadius: 20,
    minWidth: 140,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  restartButton: {
    backgroundColor: '#00FF66',
    borderColor: '#00FF66',
    shadowColor: '#00FF66',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  homeButton: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderColor: '#ffffff',
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 'bold',
    letterSpacing: 1.5,
  },
  waitingContainer: {
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  waitingText: {
    color: '#8888aa',
    fontSize: 11,
    fontWeight: 'bold',
    fontStyle: 'italic',
  },
});
