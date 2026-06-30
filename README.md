# Tilt Kart 🏎️💨

Tilt Kart is a fully functional full-stack multiplayer mobile kart racing game built using Expo (React Native), React Native Skia, Expo Sensors, and Socket.io.

## Prerequisites
- Node.js 18+
- Expo CLI: `npm install -g expo-cli`
- Expo Go app on your iOS/Android phone
- Firebase account (Realtime Database)

## Local Development

### 1. Terminal 1 — Socket.io Server:
```bash
cd server
npm install
cp .env.example .env
npm start
```

### 2. Terminal 2 — Expo Client:
```bash
npm install
cp .env.example .env
npx expo start
```
Scan the QR code with your Expo Go app (make sure your phone is on the same local network, or use Expo's tunnel feature).

## Firebase Setup
1. Create a project at [Firebase Console](https://console.firebase.google.com).
2. Enable **Realtime Database**.
3. Create your web app in Firebase settings to get your Firebase configuration keys.
4. Copy the keys to the client `.env` file (e.g. `EXPO_PUBLIC_FIREBASE_API_KEY`, etc.).

## Deploy Server — Render.com
1. Push this project to GitHub.
2. Connect your repository on Render.com.
3. Use the root directory `server`.
4. Set standard environment variables (e.g., `PORT=3000`).
5. Render will deploy using the `render.yaml` configuration.

## Deploy Web — Firebase Hosting
```bash
npx expo export --platform web
firebase deploy
```

## How To Play
1. Open the Tilt Kart app on your phone.
2. Enter your Name.
3. Tap **CREATE ROOM** to host a match, which generates a 6-digit room code.
4. Share the code with your friends to let them join.
5. All players tap **READY**.
6. The host taps **START RACE**.
7. Tilt your phone left/right to steer (uses the accelerometer).
8. Drive over glowing boxes on the track to collect items.
9. Tap the **USE ITEM** button at the bottom center of the screen to activate items.
10. The first player to complete 3 laps wins!
