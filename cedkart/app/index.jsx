// app/index.jsx
import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  View, 
  Alert,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { useRouter } from 'expo-router';
import { createRoom, joinRoom } from '../firebase/rooms';
import { COLOR_ARRAY } from '../constants/karts';

export default function Home() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [selectedColor, setSelectedColor] = useState(COLOR_ARRAY[0]);
  const [playerId, setPlayerId] = useState('');

  useEffect(() => {
    // Generate a unique player ID once when the app opens
    const uniqueId = 'p_' + Math.random().toString(36).substring(2, 11).toUpperCase();
    setPlayerId(uniqueId);
  }, []);

  const handleCreateRoom = async () => {
    if (!name.trim()) {
      Alert.alert('Required', 'Please enter your driver name.');
      return;
    }
    
    try {
      const code = await createRoom(playerId, name.trim(), selectedColor);
      router.push({
        pathname: '/lobby',
        params: {
          roomId: code,
          playerId,
          playerName: name.trim(),
          kartColor: selectedColor,
          isHost: 'true'
        }
      });
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to create room');
    }
  };

  const handleJoinRoom = async () => {
    if (!name.trim()) {
      Alert.alert('Required', 'Please enter your driver name.');
      return;
    }
    if (!roomCode.trim() || roomCode.trim().length !== 6) {
      Alert.alert('Required', 'Please enter a valid 6-character room code.');
      return;
    }

    const code = roomCode.toUpperCase().trim();
    try {
      await joinRoom(code, playerId, name.trim(), selectedColor);
      router.push({
        pathname: '/lobby',
        params: {
          roomId: code,
          playerId,
          playerName: name.trim(),
          kartColor: selectedColor,
          isHost: 'false'
        }
      });
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to join room');
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      {/* Decorative Grid Lines / Background Effect */}
      <View style={styles.gridLines} pointerEvents="none" />

      <View style={styles.contentContainer}>
        {/* Left Column: Game branding & Identity */}
        <View style={styles.leftColumn}>
          <Text style={styles.title}>TILT KART</Text>
          <Text style={styles.subtitle}>HIGH-SPEED MULTIPLAYER TILT RACING</Text>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>DRIVER NAME</Text>
            <TextInput
              style={styles.textInput}
              placeholder="ENTER NAME..."
              placeholderTextColor="#555566"
              value={name}
              onChangeText={setName}
              maxLength={12}
              autoCapitalize="characters"
            />
          </View>

          <TouchableOpacity 
            style={[styles.button, styles.soloButton]}
            onPress={() => {
              const driverName = name.trim() || 'DEV_DRIVER';
              router.push({
                pathname: '/game',
                params: {
                  roomId: 'DEVROOM',
                  playerId: playerId || 'p_dev',
                  playerName: driverName,
                  kartColor: selectedColor,
                  isHost: 'true'
                }
              });
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.buttonText}>DEV: SOLO DRIVE 🏎️</Text>
          </TouchableOpacity>
        </View>

        {/* Right Column: Actions (Lobby settings and join/create) */}
        <View style={styles.rightColumn}>
          {/* Color Selector */}
          <Text style={styles.sectionLabel}>CHOOSE KART COLOR</Text>
          <View style={styles.colorSelector}>
            {COLOR_ARRAY.map((color, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.colorButton,
                  { backgroundColor: color },
                  selectedColor === color && styles.selectedColorButton
                ]}
                onPress={() => setSelectedColor(color)}
              />
            ))}
          </View>

          {/* Create Button */}
          <TouchableOpacity 
            style={[styles.button, styles.createButton]}
            onPress={handleCreateRoom}
            activeOpacity={0.8}
          >
            <Text style={styles.buttonText}>CREATE ROOM</Text>
          </TouchableOpacity>

          <View style={styles.dividerContainer}>
            <View style={styles.divider} />
            <Text style={styles.dividerText}>OR</Text>
            <View style={styles.divider} />
          </View>

          {/* Join Section */}
          <View style={styles.joinContainer}>
            <TextInput
              style={[styles.textInput, styles.codeInput]}
              placeholder="ROOM CODE..."
              placeholderTextColor="#555566"
              value={roomCode}
              onChangeText={setRoomCode}
              maxLength={6}
              autoCapitalize="characters"
            />
            <TouchableOpacity 
              style={[styles.button, styles.joinButton]}
              onPress={handleJoinRoom}
              activeOpacity={0.8}
            >
              <Text style={styles.buttonText}>JOIN</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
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
    borderColor: 'rgba(255,255,255,0.02)',
    opacity: 0.5,
  },
  contentContainer: {
    flexDirection: 'row',
    width: '90%',
    height: '80%',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  leftColumn: {
    flex: 1.1,
    marginRight: 20,
    justifyContent: 'center',
  },
  rightColumn: {
    flex: 0.9,
    marginLeft: 20,
    backgroundColor: 'rgba(20, 20, 30, 0.75)',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    justifyContent: 'center',
  },
  title: {
    fontSize: 54,
    fontWeight: '900',
    fontStyle: 'italic',
    color: '#ffffff',
    letterSpacing: 3,
    textShadowColor: '#FF4444',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 15,
  },
  subtitle: {
    fontSize: 11,
    color: '#8888aa',
    fontWeight: 'bold',
    letterSpacing: 2,
    marginTop: 5,
    marginBottom: 35,
  },
  inputContainer: {
    width: '100%',
  },
  inputLabel: {
    fontSize: 12,
    color: '#00D2FF',
    fontWeight: 'bold',
    letterSpacing: 1,
    marginBottom: 8,
  },
  sectionLabel: {
    fontSize: 11,
    color: '#8888aa',
    fontWeight: 'bold',
    letterSpacing: 1,
    marginBottom: 10,
    textAlign: 'center',
  },
  textInput: {
    backgroundColor: '#12121e',
    color: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#333344',
    borderRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 10,
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 1.5,
  },
  colorSelector: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
  },
  colorButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selectedColorButton: {
    borderColor: '#ffffff',
    transform: [{ scale: 1.15 }],
    shadowColor: '#ffffff',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 5,
  },
  button: {
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  createButton: {
    backgroundColor: '#FF4444',
    shadowColor: '#FF4444',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 10,
  },
  soloButton: {
    backgroundColor: '#00FF66',
    shadowColor: '#00FF66',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 10,
    marginTop: 20,
    width: '100%',
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 1.5,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 15,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: '#333344',
  },
  dividerText: {
    color: '#666677',
    paddingHorizontal: 10,
    fontSize: 12,
    fontWeight: 'bold',
  },
  joinContainer: {
    flexDirection: 'row',
  },
  codeInput: {
    flex: 1.3,
    marginRight: 10,
    textAlign: 'center',
    borderColor: '#00D2FF',
  },
  joinButton: {
    flex: 0.7,
    backgroundColor: '#00D2FF',
    shadowColor: '#00D2FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 10,
  },
});
