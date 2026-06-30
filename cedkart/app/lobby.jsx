// app/lobby.jsx
import React, { useEffect, useState } from 'react';
import { 
  StyleSheet, 
  Text, 
  TouchableOpacity, 
  View, 
  ScrollView, 
  ActivityIndicator,
  Alert 
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { listenToRoom, toggleReady, updateRoomStatus, leaveRoom } from '../firebase/rooms';

export default function Lobby() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { roomId, playerId, playerName, kartColor, isHost } = params;

  const [roomData, setRoomData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Subscribe to Firebase RTDB Room updates
  useEffect(() => {
    if (!roomId) return;

    const unsubscribe = listenToRoom(roomId, (data) => {
      setLoading(false);
      if (!data) {
        Alert.alert('Room Closed', 'This room has been closed or does not exist.');
        router.replace('/');
        return;
      }

      setRoomData(data);

      // If the room status changes to countdown, transition to the game screen
      if (data.status === 'countdown' || data.status === 'racing') {
        router.replace({
          pathname: '/game',
          params: {
            roomId,
            playerId,
            playerName,
            kartColor,
            isHost
          }
        });
      }
    });

    return () => {
      unsubscribe();
    };
  }, [roomId]);

  // Clean up when leaving page
  const handleLeaveRoom = async () => {
    try {
      await leaveRoom(roomId, playerId);
      router.replace('/');
    } catch (error) {
      console.error('Error leaving room:', error);
      router.replace('/');
    }
  };

  const handleToggleReady = async () => {
    if (!roomData || !roomData.players || !roomData.players[playerId]) return;
    const currentReady = roomData.players[playerId].ready;
    try {
      await toggleReady(roomId, playerId, currentReady);
    } catch (error) {
      Alert.alert('Error', 'Failed to toggle ready status.');
    }
  };

  const handleStartRace = async () => {
    if (!roomData) return;
    const playersList = Object.values(roomData.players || {});
    
    // Check if at least 2 players are in the room
    if (playersList.length < 2) {
      Alert.alert('Cannot Start', 'Need at least 2 players to start the race.');
      return;
    }

    // Check if all players are ready
    const allReady = playersList.every(player => player.ready || player.host); 
    // Usually, host doesn't need to press ready, or we can require all players to be ready.
    // Let's require all players to have ready: true, EXCEPT the host (who triggers the start).
    const nonHostPlayers = Object.keys(roomData.players).filter(id => id !== roomData.hostId);
    const nonHostsReady = nonHostPlayers.every(id => roomData.players[id].ready);

    if (!nonHostsReady) {
      Alert.alert('Cannot Start', 'Wait for all other players to be READY.');
      return;
    }

    try {
      // Set status to countdown. This will trigger the useEffect to push all clients to /game.
      await updateRoomStatus(roomId, 'countdown');
    } catch (error) {
      Alert.alert('Error', 'Failed to start race.');
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#FF4444" />
        <Text style={styles.loadingText}>LOADING ROOM...</Text>
      </View>
    );
  }

  const players = roomData?.players || {};
  const playerIds = Object.keys(players);
  const playerItem = players[playerId];
  const hostId = roomData?.hostId;
  const amIHost = isHost === 'true' || hostId === playerId;

  // Check if start is enabled
  const nonHostIds = playerIds.filter(id => id !== hostId);
  const everyoneElseReady = nonHostIds.length > 0 && nonHostIds.every(id => players[id].ready);
  const startEnabled = playerIds.length >= 2 && everyoneElseReady;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.leaveButton} onPress={handleLeaveRoom}>
          <Text style={styles.leaveText}>✕ LEAVE</Text>
        </TouchableOpacity>
        
        <View style={styles.roomCodeContainer}>
          <Text style={styles.roomLabel}>ROOM CODE</Text>
          <Text style={styles.roomCode}>{roomId}</Text>
        </View>

        <View style={styles.playerCountContainer}>
          <Text style={styles.playerCountLabel}>DRIVERS</Text>
          <Text style={styles.playerCount}>{playerIds.length}/4</Text>
        </View>
      </View>

      {/* Players List Grid (Landscape 2x2 grid or flat list) */}
      <ScrollView contentContainerStyle={styles.listContainer} horizontal={true}>
        {playerIds.map((id, index) => {
          const p = players[id];
          const isMe = id === playerId;
          const isPlayerHost = id === hostId;
          
          return (
            <View key={id} style={[styles.playerCard, isMe && styles.myCard]}>
              <View style={[styles.kartIndicator, { backgroundColor: p.kartColor }]} />
              <Text style={styles.playerName} numberOfLines={1}>
                {p.name} {isMe && '(YOU)'}
              </Text>
              
              <View style={styles.badgeContainer}>
                {isPlayerHost && (
                  <View style={[styles.badge, styles.hostBadge]}>
                    <Text style={styles.badgeText}>HOST</Text>
                  </View>
                )}
                
                <View style={[
                  styles.badge, 
                  p.ready ? styles.readyBadge : styles.notReadyBadge
                ]}>
                  <Text style={styles.badgeText}>
                    {p.ready ? 'READY' : 'NOT READY'}
                  </Text>
                </View>
              </View>
            </View>
          );
        })}
        {/* Placeholder cards for empty slots */}
        {Array.from({ length: 4 - playerIds.length }).map((_, i) => (
          <View key={`empty-${i}`} style={[styles.playerCard, styles.emptyCard]}>
            <Text style={styles.emptyText}>WAITING FOR PLAYER...</Text>
          </View>
        ))}
      </ScrollView>

      {/* Footer Controls */}
      <View style={styles.footer}>
        <TouchableOpacity 
          style={[
            styles.actionButton, 
            playerItem?.ready ? styles.readyActiveButton : styles.readyInactiveButton
          ]} 
          onPress={handleToggleReady}
        >
          <Text style={styles.actionButtonText}>
            {playerItem?.ready ? 'UNREADY' : 'PRESS READY'}
          </Text>
        </TouchableOpacity>

        {amIHost && (
          <TouchableOpacity 
            style={[
              styles.actionButton, 
              styles.startButton,
              !startEnabled && styles.startDisabledButton
            ]} 
            onPress={handleStartRace}
            disabled={!startEnabled}
          >
            <Text style={styles.actionButtonText}>START RACE</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0f',
    padding: 20,
    justifyContent: 'space-between',
  },
  loadingText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
    letterSpacing: 2,
    marginTop: 15,
    textAlign: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    paddingBottom: 10,
  },
  leaveButton: {
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 68, 68, 0.1)',
    borderWidth: 1,
    borderColor: '#FF4444',
  },
  leaveText: {
    color: '#FF4444',
    fontWeight: 'bold',
    fontSize: 12,
    letterSpacing: 1,
  },
  roomCodeContainer: {
    alignItems: 'center',
  },
  roomLabel: {
    color: '#8888aa',
    fontSize: 9,
    fontWeight: 'bold',
    letterSpacing: 2,
  },
  roomCode: {
    color: '#00D2FF',
    fontSize: 28,
    fontWeight: '950',
    letterSpacing: 2,
    textShadowColor: '#00D2FF',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
  playerCountContainer: {
    alignItems: 'center',
  },
  playerCountLabel: {
    color: '#8888aa',
    fontSize: 9,
    fontWeight: 'bold',
    letterSpacing: 2,
  },
  playerCount: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  listContainer: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  playerCard: {
    width: 160,
    height: 120,
    backgroundColor: 'rgba(20, 20, 30, 0.7)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    padding: 12,
    marginRight: 15,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  myCard: {
    borderColor: '#00D2FF',
    backgroundColor: 'rgba(0, 210, 255, 0.05)',
  },
  emptyCard: {
    borderColor: 'rgba(255,255,255,0.02)',
    backgroundColor: 'rgba(10, 10, 15, 0.3)',
    justifyContent: 'center',
    borderStyle: 'dashed',
  },
  emptyText: {
    color: '#444455',
    fontSize: 10,
    fontWeight: 'bold',
    textAlign: 'center',
    letterSpacing: 1,
  },
  kartIndicator: {
    width: 36,
    height: 22,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#ffffff',
  },
  playerName: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 6,
  },
  badgeContainer: {
    flexDirection: 'row',
    marginTop: 6,
    gap: 4,
  },
  badge: {
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 4,
  },
  hostBadge: {
    backgroundColor: '#FFD700',
  },
  readyBadge: {
    backgroundColor: '#00FF66',
  },
  notReadyBadge: {
    backgroundColor: '#555566',
  },
  badgeText: {
    color: '#000000',
    fontSize: 8,
    fontWeight: '900',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
  },
  actionButton: {
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 25,
    minWidth: 160,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  actionButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
    letterSpacing: 1.5,
  },
  readyInactiveButton: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderColor: '#ffffff',
  },
  readyActiveButton: {
    backgroundColor: '#00FF66',
    borderColor: '#00FF66',
    shadowColor: '#00FF66',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
  },
  startButton: {
    backgroundColor: '#FF4444',
    borderColor: '#FF4444',
    shadowColor: '#FF4444',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
  },
  startDisabledButton: {
    backgroundColor: 'rgba(20, 20, 30, 0.4)',
    borderColor: '#444455',
    opacity: 0.5,
  },
});
