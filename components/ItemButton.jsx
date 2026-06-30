// components/ItemButton.jsx
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function ItemButton({ item, onPress }) {
  const hasItem = !!item;

  // Determine styles and labels based on the item
  let label = 'NO ITEM';
  let icon = '❌';
  let buttonStyle = styles.disabledButton;
  let textStyle = styles.disabledText;

  if (item === 'boost') {
    label = 'BOOST!';
    icon = '⚡';
    buttonStyle = styles.boostButton;
    textStyle = styles.boostText;
  } else if (item === 'slow') {
    label = 'SLOW SHELL';
    icon = '🐢';
    buttonStyle = styles.slowButton;
    textStyle = styles.slowText;
  }

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[styles.button, buttonStyle]}
        onPress={onPress}
        disabled={!hasItem}
        activeOpacity={0.7}
      >
        <Text style={styles.iconText}>{icon}</Text>
        <Text style={[styles.labelText, textStyle]}>{label}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 20,
    alignSelf: 'center',
    zIndex: 10,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 22,
    borderRadius: 30,
    borderWidth: 2,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
    minWidth: 160,
  },
  disabledButton: {
    backgroundColor: 'rgba(20, 20, 30, 0.7)',
    borderColor: '#444455',
  },
  boostButton: {
    backgroundColor: 'rgba(255, 136, 0, 0.25)',
    borderColor: '#FF8800',
    shadowColor: '#FF8800',
  },
  slowButton: {
    backgroundColor: 'rgba(0, 210, 255, 0.25)',
    borderColor: '#00D2FF',
    shadowColor: '#00D2FF',
  },
  iconText: {
    fontSize: 22,
    marginRight: 8,
  },
  labelText: {
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  disabledText: {
    color: '#888899',
  },
  boostText: {
    color: '#FFD700',
    textShadowColor: 'rgba(255, 215, 0, 0.6)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 6,
  },
  slowText: {
    color: '#00D2FF',
    textShadowColor: 'rgba(0, 210, 255, 0.6)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 6,
  },
});
