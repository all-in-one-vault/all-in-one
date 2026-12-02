# Setup: Expo Mobile App

This starter holds only the files written out in [[Template - Expo Mobile App]]. The rest of the project comes from the scaffold tool.

Run the scaffold commands below. Then copy every file from this starter except `package.json` over the generated project, and copy only `main` and `scripts` from this starter's `package.json` into the generated one (its `SET_BY_EXPO_INSTALL` values are placeholders, not versions). The note's install lines already include `@expo/vector-icons` and `eslint eslint-config-expo` since 2026-12-02.

## Create the project
Not run — check before use.
```powershell
npx create-expo-app@latest my-expo-app
cd my-expo-app
npm run reset-project            # moves the example app aside; delete app-example/ afterwards

npx expo install expo-secure-store expo-notifications expo-device expo-constants `
  @tanstack/react-query @react-native-community/netinfo expo-dev-client @expo/vector-icons
npm install zod
npx expo install -- --save-dev jest-expo jest @types/jest @testing-library/react-native eslint eslint-config-expo

npm install --global eas-cli
eas login
eas init                         # creates the EAS project and prints the projectId
```

Then create/replace every file below and run `npx expo install --fix` to align versions with SDK 58.

## Commands
### Run (daily)

Not run — check before use.
```powershell
# One-time: build the dev client for your phone (Android APK installs from the link EAS gives you)
eas build --profile development --platform android
# iOS device: register it first
eas device:create
eas build --profile development --platform ios

# Daily: start Metro for the dev client
npm start
# Quick UI-only work without native modules like push: npm run start:go (Expo Go)
```

### Test

Not run — check before use.
```powershell
npm run typecheck
npm run lint
npm test
npx expo-doctor
```

### Push smoke test

Not run — check before use.
```bash
# Paste the token shown on the Settings tab. Tap the notification: the app opens post 3.
curl -X POST https://exp.host/--/api/v2/push/send \
  -H "Content-Type: application/json" \
  -d '{"to":"ExponentPushToken[REPLACE_ME]","title":"New post","body":"Tap to open","data":{"url":"/post/3"}}'
```

Credentials: iOS needs an APNs key (`eas credentials` can create and upload it with your Apple Developer account); Android needs `google-services.json` in the app and the **FCM V1 service account key** uploaded under `eas credentials` → Android → Push Notifications.

### Ship

Not run — check before use.
```powershell
eas build --profile production --platform all
eas submit --profile production --platform ios       # to TestFlight
eas submit --profile production --platform android   # to the Play internal track
# JS-only fixes after release (same runtimeVersion):
eas update --channel production --message "Fix typo on settings"
```

Google Play needs the **first** upload done by hand in the Play Console before `eas submit` can use the API. Store review, privacy labels and screenshots: [[Shipping to the App Stores]].
