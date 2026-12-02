# Expo Mobile App starter

Expo SDK 58 / React Native app with Expo Router, TanStack Query, secure token storage, push notifications, EAS builds and Jest tests.

- **Template note:** [[Template - Expo Mobile App]] (source of truth; the files here are its code blocks extracted as-is)
- **Stack:** expo, react-native, typescript, expo-router, tanstack-query, zod, expo-secure-store, expo-notifications, eas, jest
- **Check status:** Build-checked (2026-12-02)
- **Index:** [[Starters Index]]

## Prerequisites

- Node 22.13+ or 24.3+ (odd Node versions unsupported)
- Expo account + `eas-cli` for builds
- Android Studio and/or Xcode for development builds

## Start here

This folder is not a complete project on its own. Follow **SETUP.md** first: it runs the scaffold command and then copies these files over the generated project.

## Setup, run and test (from the note)

Copied from the template note. Where the note says to scaffold a project and paste files, this folder already holds those files.

### Create the project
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

### Commands
#### Run (daily)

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

#### Test

Not run — check before use.
```powershell
npm run typecheck
npm run lint
npm test
npx expo-doctor
```

#### Push smoke test

Not run — check before use.
```bash
# Paste the token shown on the Settings tab. Tap the notification: the app opens post 3.
curl -X POST https://exp.host/--/api/v2/push/send \
  -H "Content-Type: application/json" \
  -d '{"to":"ExponentPushToken[REPLACE_ME]","title":"New post","body":"Tap to open","data":{"url":"/post/3"}}'
```

Credentials: iOS needs an APNs key (`eas credentials` can create and upload it with your Apple Developer account); Android needs `google-services.json` in the app and the **FCM V1 service account key** uploaded under `eas credentials` → Android → Push Notifications.

#### Ship

Not run — check before use.
```powershell
eas build --profile production --platform all
eas submit --profile production --platform ios       # to TestFlight
eas submit --profile production --platform android   # to the Play internal track
# JS-only fixes after release (same runtimeVersion):
eas update --channel production --message "Fix typo on settings"
```

Google Play needs the **first** upload done by hand in the Play Console before `eas submit` can use the API. Store review, privacy labels and screenshots: [[Shipping to the App Stores]].

## Build status

**This folder:** Build-checked 2026-12-02 after fixes: in a fresh `create-expo-app@latest` SDK 58 project (note's install lines, these files copied in, `main` + `scripts` merged into the generated `package.json`), `npm run typecheck` 0 errors, `npm run test:ci` 2 suites / 6 tests passed, `npm run lint` 0 problems. The first run failed (type errors, 2 failing tests, 4 lint errors); the 7 fixes are listed below and were made in the template note too. `npm install` straight in this folder still fails by design: `package.json` holds `SET_BY_EXPO_INSTALL` placeholders. Not run on a device; EAS, notifications and CI not run.

**The note's own check:** Not built by the note until 2026-12-02 (every block was "Not run"); the note now has a Build check (2026-12-02) section with the same result as this folder.

Details of the note's build check (dates, versions, what changed) are in [[Template - Expo Mobile App]]; read its "Unverified / changes fast" section before relying on versions.

## Added or changed when making this folder

- `SETUP.md`: the scaffold commands from the note and how to copy these files over the generated project.
- Fixed on 2026-12-02, here and in [[Template - Expo Mobile App]]: install list adds `@expo/vector-icons` and `eslint eslint-config-expo`; `tsconfig.json` gets `"types": ["jest", "node"]` (TypeScript 6); `placeholderData` in `src/api/posts.ts` is a value, not a function (TanStack Query 5 type inference); `color={color as string}` for the tab icons (@expo/vector-icons 15); `PostRow.test.tsx` awaits `render` and `fireEvent.press` (@testing-library/react-native 14); `AndroidImportance` imported by name (lint `import/namespace`); `doesn&apos;t` in two screens (`react/no-unescaped-entities`).

## Not included

- Everything `create-expo-app` generates (`app.json` assets, `assets/` images), see SETUP.md

## Files

```text
.env.example
.github/workflows/ci.yml
.gitignore
README.md
SETUP.md
app.config.ts
app/(tabs)/_layout.tsx
app/(tabs)/index.tsx
app/(tabs)/settings.tsx
app/+not-found.tsx
app/_layout.tsx
app/post/[id].tsx
app/sign-in.tsx
eas.json
eslint.config.js
jest.config.js
package.json
src/api/client.test.ts
src/api/client.ts
src/api/posts.ts
src/auth/session.tsx
src/components/PostRow.test.tsx
src/components/PostRow.tsx
src/config/env.ts
src/lib/notifications.ts
src/lib/query-client.ts
src/lib/secure-storage.ts
tsconfig.json
```
