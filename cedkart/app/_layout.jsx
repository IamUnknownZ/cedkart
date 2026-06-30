// app/_layout.jsx
import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import * as ScreenOrientation from 'expo-screen-orientation';
import { StatusBar } from 'expo-status-bar';
import { View, StyleSheet } from 'react-native';

import * as SplashScreen from 'expo-splash-screen';

// Keep the splash screen visible while we fetch resources or initialize
SplashScreen.preventAutoHideAsync();

export default function Layout() {
  useEffect(() => {
    async function prepareApp() {
      try {
        // Lock orientation to Landscape
        await ScreenOrientation.lockAsync(
          ScreenOrientation.OrientationLock.LANDSCAPE
        );
      } catch (error) {
        console.warn('ScreenOrientation locking failed:', error);
      } finally {
        // Hide the splash screen
        await SplashScreen.hideAsync();
      }
    }
    prepareApp();
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar hidden={true} />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'fade',
          contentStyle: { backgroundColor: '#0a0a0f' }
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0f',
  },
});
