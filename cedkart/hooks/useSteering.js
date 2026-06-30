// hooks/useSteering.js
import { useState, useEffect } from 'react';
import { Accelerometer } from 'expo-sensors';
import { Platform } from 'react-native';

export const useSteering = (useAccelerometer = true) => {
  const [steeringInput, setSteeringInput] = useState(0);
  const [manualSteer, setManualSteer] = useState(0); // -1 (left), 1 (right), 0 (none)

  useEffect(() => {
    let subscription = null;

    if (useAccelerometer) {
      // Set accelerometer update interval to 16ms (approx 60fps)
      Accelerometer.setUpdateInterval(16);

      subscription = Accelerometer.addListener(data => {
        // In landscape mode, the device's physical Y axis is horizontal.
        // Tilting left/right tilts the long axis (Y).
        // Let's multiply by sensitivity multiplier (1.5) as requested.
        let steer = 0;
        
        // We use data.y for landscape orientation.
        // If data is unavailable (e.g. on emulator/web), it will be 0.
        if (data && typeof data.y === 'number') {
          steer = -data.y * 1.5;
        }

        // Clamp between -1 and 1
        steer = Math.max(-1, Math.min(1, steer));

        // If manual steer is being pressed, manual steering takes priority (web fallback/buttons)
        if (manualSteer !== 0) {
          setSteeringInput(manualSteer);
        } else {
          // Add deadzone of 0.05 to avoid micro-jittering when holding still
          if (Math.abs(steer) < 0.05) {
            setSteeringInput(0);
          } else {
            setSteeringInput(steer);
          }
        }
      });
    }

    return () => {
      if (subscription) {
        subscription.remove();
      }
    };
  }, [useAccelerometer, manualSteer]);

  // Handle manual steering updates directly (for button controls)
  useEffect(() => {
    if (manualSteer !== 0) {
      setSteeringInput(manualSteer);
    } else if (!useAccelerometer) {
      setSteeringInput(0);
    }
  }, [manualSteer, useAccelerometer]);

  return {
    steeringInput,
    manualSteer,
    setManualSteer
  };
};
