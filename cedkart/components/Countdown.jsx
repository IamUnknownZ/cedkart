// components/Countdown.jsx
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

export default function Countdown({ count }) {
  const [visible, setVisible] = useState(false);
  const [displayText, setDisplayText] = useState('');

  useEffect(() => {
    if (count === 3 || count === 2 || count === 1) {
      setDisplayText(count.toString());
      setVisible(true);
    } else if (count === 0 || count === 'GO!') {
      setDisplayText('GO!');
      setVisible(true);
      // Automatically hide the "GO!" overlay after 1 second
      const timer = setTimeout(() => {
        setVisible(false);
      }, 1000);
      return () => clearTimeout(timer);
    } else {
      setVisible(false);
    }
  }, [count]);

  if (!visible) return null;

  // Change color based on the number / text
  let glowColor = '#FF4444';
  if (displayText === '2') glowColor = '#FFD700';
  if (displayText === '1') glowColor = '#FF8800';
  if (displayText === 'GO!') glowColor = '#00FF66';

  return (
    <View style={styles.overlay}>
      <View style={[styles.container, { borderColor: glowColor, shadowColor: glowColor }]}>
        <Text style={[styles.text, { color: glowColor, textShadowColor: glowColor }]}>
          {displayText}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },
  container: {
    backgroundColor: 'rgba(10, 10, 15, 0.85)',
    borderWidth: 3,
    paddingHorizontal: 50,
    paddingVertical: 20,
    borderRadius: 20,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 20,
    elevation: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontSize: 72,
    fontWeight: '900',
    fontStyle: 'italic',
    letterSpacing: 2,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 15,
  },
});
