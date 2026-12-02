---
created: 2026-11-28
updated: 2026-12-02
verified: 2026-12-02
tags: [expo, react-native, typescript, template, buildkit, mobile]
source: claude-chat
cssclasses: [sec-buildkit]
type: template
summary: "A complete file-by-file Expo SDK 58 app skeleton: Expo Router with protected routes and typed routes, strict TypeScript, TanStack Query with zod-validated fetches and an optimistic mutation, a token kept in expo-secure-store, expo-notifications push setup with tap-to-open deep links, dev/prod variants in app.config.ts, eas.json build and submit profiles, Jest tests and GitHub Actions CI."
use-when: ["starting a new Expo app and wanting the exact files", "asking an AI to scaffold an Expo Router app file by file", "wiring TanStack Query, secure token storage and push notifications the standard way", "setting up EAS Build and Submit profiles for both stores", "adding typecheck, lint and Jest to an Expo repo"]
stack: [expo, react-native, typescript, expo-router, tanstack-query, zod, expo-secure-store, expo-notifications, eas, jest]
level: intermediate
---

# Template - Expo Mobile App

> [!summary] TL;DR
> - **Build check (2026-12-02):** type-check, 6 Jest tests and `expo lint` pass in a fresh SDK 58 project after 7 small fixes (see Build check); not run on a device.
> - **Expo SDK 58** (released 2026-10-15, React Native 0.88; Node **22.13+** or **24.3+**, odd Node versions unsupported). Start from `npx create-expo-app@latest`, then replace the example files with these.
> - **Expo Router**: `app/_layout.tsx` holds providers and uses `Stack.Protected` to switch between `sign-in` and the `(tabs)` group. Typed routes on.
> - **Data**: one `apiFetch` (timeout, bearer token, zod-validated response, `ApiError`) + TanStack Query hooks with a query-key factory, pull-to-refresh, AppState focus and NetInfo online handling, and an optimistic create.
> - **Secrets on device**: the auth token lives in **expo-secure-store** (Keychain/Keystore), never AsyncStorage.
> - **Push**: expo-notifications needs a **development build** (not Expo Go), an EAS `projectId`, APNs key (iOS) and FCM v1 credentials (Android). Taps open `data.url` with the router.
> - **Ship**: `eas build --profile production` + `eas submit`, with `appVersionSource: remote` and `autoIncrement`. CI runs `tsc`, `expo lint`, Jest and `expo-doctor`; tags trigger EAS builds.

## Use this note when

- You're creating a new Expo app and want a known-good skeleton before features.
- An AI needs exact files to recreate an Expo Router + TanStack Query app.
- Read instead: [[Mobile App Build Walkthrough with Expo]] for the whole paid-app journey (SQLite, Supabase, RevenueCat, store release); [[Push Notifications and Deep Links]] for push and universal link depth; [[Shipping to the App Stores]] for store listings and review; [[Mobile Testing in Depth]] for Maestro/E2E; [[Mobile Accessibility and Localisation for Expo and Flutter]] for a11y and i18n; [[Template - Flutter App]] for the Dart equivalent.

## Decision guide

| If… | Then… |
|---|---|
| Server data (lists, details, mutations) | TanStack Query (this template) |
| Local UI state shared across screens | Add Zustand; don't put server data in it |
| App must work offline with lots of data | Add `expo-sqlite` + sync ([[Offline-first and Sync]]) |
| Real auth | Supabase/Clerk/your API; keep storing the session token via `secureStorage` ([[Backend Services and Auth]]) |
| Need web too | Router works on web; `secureStorage` falls back to memory there, so use cookies for web auth |
| Payments | RevenueCat ([[In-app Purchases and Subscriptions]]) |

## File tree

Not run — check before use.
```text
my-expo-app/
├─ .github/
│  └─ workflows/
│     └─ ci.yml
├─ app/
│  ├─ (tabs)/
│  │  ├─ _layout.tsx
│  │  ├─ index.tsx              (sample feature: posts list)
│  │  └─ settings.tsx           (push + sign out)
│  ├─ post/
│  │  └─ [id].tsx               (sample feature: detail)
│  ├─ +not-found.tsx
│  ├─ _layout.tsx
│  └─ sign-in.tsx
├─ assets/
│  └─ images/                   (icon.png, adaptive-icon.png, splash-icon.png, notification-icon.png)
├─ src/
│  ├─ api/
│  │  ├─ client.test.ts
│  │  ├─ client.ts
│  │  └─ posts.ts
│  ├─ auth/
│  │  └─ session.tsx
│  ├─ components/
│  │  ├─ PostRow.test.tsx
│  │  └─ PostRow.tsx
│  ├─ config/
│  │  └─ env.ts
│  └─ lib/
│     ├─ notifications.ts
│     ├─ query-client.ts
│     └─ secure-storage.ts
├─ .env.example
├─ .gitignore
├─ app.config.ts
├─ eas.json
├─ eslint.config.js
├─ jest.config.js
├─ package.json
└─ tsconfig.json

Generated, git-ignored: node_modules/, .expo/, ios/, android/ (Continuous Native Generation), dist/, .env
```

`ios/` and `android/` are **not committed**: EAS and `npx expo prebuild` generate them from `app.config.ts` and config plugins (Continuous Native Generation). Change native settings through config, not by editing generated folders.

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

## Config files

### `package.json`

Not run — check before use.
```json
{
  "name": "my-expo-app",
  "main": "expo-router/entry",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "start": "expo start --dev-client",
    "start:go": "expo start",
    "android": "expo run:android",
    "ios": "expo run:ios",
    "lint": "expo lint",
    "typecheck": "tsc --noEmit",
    "test": "jest",
    "test:ci": "jest --ci",
    "doctor": "npx expo-doctor"
  },
  "dependencies": {
    "@react-native-community/netinfo": "SET_BY_EXPO_INSTALL",
    "@tanstack/react-query": "^5.0.0",
    "expo": "~58.0.0",
    "expo-constants": "SET_BY_EXPO_INSTALL",
    "expo-dev-client": "SET_BY_EXPO_INSTALL",
    "expo-device": "SET_BY_EXPO_INSTALL",
    "expo-notifications": "SET_BY_EXPO_INSTALL",
    "expo-router": "SET_BY_EXPO_INSTALL",
    "expo-secure-store": "SET_BY_EXPO_INSTALL",
    "expo-splash-screen": "SET_BY_EXPO_INSTALL",
    "expo-status-bar": "SET_BY_EXPO_INSTALL",
    "react": "SET_BY_EXPO_INSTALL",
    "react-native": "SET_BY_EXPO_INSTALL",
    "react-native-safe-area-context": "SET_BY_EXPO_INSTALL",
    "react-native-screens": "SET_BY_EXPO_INSTALL",
    "zod": "^4.0.0"
  },
  "devDependencies": {
    "@testing-library/react-native": "SET_BY_EXPO_INSTALL",
    "@types/jest": "SET_BY_EXPO_INSTALL",
    "@types/react": "SET_BY_EXPO_INSTALL",
    "eslint": "SET_BY_EXPO_INSTALL",
    "eslint-config-expo": "SET_BY_EXPO_INSTALL",
    "jest": "SET_BY_EXPO_INSTALL",
    "jest-expo": "SET_BY_EXPO_INSTALL",
    "typescript": "SET_BY_EXPO_INSTALL"
  }
}
```

Don't replace the `typescript` placeholder with `latest`: `eslint-config-expo` lints through typescript-eslint, and typescript-eslint 8.74.0 accepts only `typescript <6.1.0`, while npm `latest` was TypeScript 7.0.2 on 2026-12-01. Let `npx expo install` choose, or pin `typescript@6`.

`SET_BY_EXPO_INSTALL` is a placeholder, not a real version: the install commands above write the SDK-58-compatible versions. An AI recreating this file should run the commands rather than invent versions. Commit `package-lock.json`.

### `tsconfig.json`

Build-checked on 2026-12-02 (type-check, Jest and `expo lint` clean in a fresh create-expo-app SDK 58 project; not run on a device).
```json
{
  "extends": "expo/tsconfig.base",
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "types": ["jest", "node"],
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["**/*.ts", "**/*.tsx", ".expo/types/**/*.ts", "expo-env.d.ts"]
}
```

### `app.config.ts`

Not run — check before use.
```ts
import type { ConfigContext, ExpoConfig } from 'expo/config';

// APP_VARIANT=development gives a separate app (own bundle ID) that installs beside production.
const IS_DEV = process.env.APP_VARIANT === 'development';
const PROJECT_ID = process.env.EAS_PROJECT_ID ?? 'YOUR_EAS_PROJECT_ID'; // from `eas init`

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: IS_DEV ? 'My App (Dev)' : 'My App',
  slug: 'my-expo-app',
  scheme: IS_DEV ? 'myapp-dev' : 'myapp',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  userInterfaceStyle: 'automatic',
  ios: {
    bundleIdentifier: IS_DEV ? 'com.yourname.myapp.dev' : 'com.yourname.myapp',
    supportsTablet: true,
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: IS_DEV ? 'com.yourname.myapp.dev' : 'com.yourname.myapp',
    adaptiveIcon: {
      foregroundImage: './assets/images/adaptive-icon.png',
      backgroundColor: '#111827',
    },
    // FCM config for Android push. In EAS, upload it as a file env var named GOOGLE_SERVICES_JSON.
    googleServicesFile: process.env.GOOGLE_SERVICES_JSON ?? './google-services.json',
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    [
      'expo-splash-screen',
      {
        image: './assets/images/splash-icon.png',
        imageWidth: 200,
        resizeMode: 'contain',
        backgroundColor: '#111827',
      },
    ],
    [
      'expo-notifications',
      {
        icon: './assets/images/notification-icon.png',
        color: '#4F46E5',
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  runtimeVersion: {
    policy: 'appVersion',
  },
  updates: {
    url: `https://u.expo.dev/${PROJECT_ID}`,
  },
  extra: {
    eas: {
      projectId: PROJECT_ID,
    },
  },
});
```

Bundle IDs are permanent on both stores: pick them before the first upload.

### `eas.json`

Not run — check before use.
```json
{
  "cli": {
    "version": ">= 16.0.0",
    "appVersionSource": "remote"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "channel": "development",
      "env": {
        "APP_VARIANT": "development"
      }
    },
    "preview": {
      "distribution": "internal",
      "channel": "preview",
      "android": {
        "buildType": "apk"
      }
    },
    "production": {
      "autoIncrement": true,
      "channel": "production"
    }
  },
  "submit": {
    "production": {
      "ios": {
        "ascAppId": "YOUR_APP_STORE_CONNECT_APP_ID"
      },
      "android": {
        "serviceAccountKeyPath": "./secrets/play-service-account.json",
        "track": "internal"
      }
    }
  }
}
```

`secrets/` is git-ignored. In CI, store the Play service account JSON as an EAS file env var or GitHub secret and write it to that path at build time.

### `eslint.config.js`

Build-checked on 2026-12-02 (type-check, Jest and `expo lint` clean in a fresh create-expo-app SDK 58 project; not run on a device).
```js
// Expo's flat config (SDK 53+). `npx expo lint` uses this file.
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', '.expo/*', 'android/*', 'ios/*'],
  },
]);
```

### `jest.config.js`

Build-checked on 2026-12-02 (type-check, Jest and `expo lint` clean in a fresh create-expo-app SDK 58 project; not run on a device).
```js
/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  testPathIgnorePatterns: ['/node_modules/', '/.expo/', '/android/', '/ios/'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@tanstack/.*)',
  ],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
};
```

### `.env.example`

Not run — check before use.
```bash
# Copy to .env (git-ignored). EXPO_PUBLIC_* values are bundled into the app: never put secrets here.
EXPO_PUBLIC_API_URL=https://jsonplaceholder.typicode.com
EAS_PROJECT_ID=YOUR_EAS_PROJECT_ID
```

### `.gitignore`

Not run — check before use.
```gitignore
node_modules/
.expo/
dist/
web-build/
expo-env.d.ts

# Continuous Native Generation: regenerated by prebuild / EAS
/ios
/android

# Env and secrets
.env
.env*.local
secrets/
*.jks
*.keystore
*.p8
*.p12
*.key
*.mobileprovision

# Debug
npm-debug.*
*.log
.DS_Store
coverage/
```

## Source: config and lib

### `src/config/env.ts`

Build-checked on 2026-12-02 (type-check, Jest and `expo lint` clean in a fresh create-expo-app SDK 58 project; not run on a device).
```ts
import Constants from 'expo-constants';

const rawApiUrl = process.env.EXPO_PUBLIC_API_URL ?? 'https://jsonplaceholder.typicode.com';

export const env = {
  apiUrl: rawApiUrl.replace(/\/+$/, ''),
  easProjectId:
    (Constants.expoConfig?.extra?.eas?.projectId as string | undefined) ?? Constants.easConfig?.projectId,
} as const;
```

### `src/lib/secure-storage.ts`

Build-checked on 2026-12-02 (type-check, Jest and `expo lint` clean in a fresh create-expo-app SDK 58 project; not run on a device).
```ts
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

// Keys: letters, digits, ".", "-" and "_" only.
export const KEYS = {
  authToken: 'auth.token',
} as const;

const options: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK,
};

// SecureStore has no web implementation. Memory fallback keeps web dev working;
// use HttpOnly cookies for real web auth.
const webMemory = new Map<string, string>();

export const secureStorage = {
  async get(key: string): Promise<string | null> {
    if (Platform.OS === 'web') return webMemory.get(key) ?? null;
    return SecureStore.getItemAsync(key, options);
  },
  async set(key: string, value: string): Promise<void> {
    if (Platform.OS === 'web') {
      webMemory.set(key, value);
      return;
    }
    await SecureStore.setItemAsync(key, value, options);
  },
  async remove(key: string): Promise<void> {
    if (Platform.OS === 'web') {
      webMemory.delete(key);
      return;
    }
    await SecureStore.deleteItemAsync(key, options);
  },
};
```

### `src/lib/query-client.ts`

Build-checked on 2026-12-02 (type-check, Jest and `expo lint` clean in a fresh create-expo-app SDK 58 project; not run on a device).
```ts
import NetInfo from '@react-native-community/netinfo';
import { focusManager, onlineManager, QueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState, Platform, type AppStateStatus } from 'react-native';

import { ApiError } from '@/api/client';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 5 * 60_000,
      // Don't retry client errors (bad request, auth, not found); retry network/5xx twice.
      retry: (failureCount, error) => {
        if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false;
        return failureCount < 2;
      },
    },
    mutations: {
      retry: 0,
    },
  },
});

// Pause queries while offline, refetch when back online.
onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((state) => {
    setOnline(state.isConnected !== false);
  }),
);

// Refetch stale queries when the app returns to the foreground.
export function useAppStateFocus(): void {
  useEffect(() => {
    if (Platform.OS === 'web') return; // the browser's own focus events already work
    const subscription = AppState.addEventListener('change', (status: AppStateStatus) => {
      focusManager.setFocused(status === 'active');
    });
    return () => subscription.remove();
  }, []);
}
```

### `src/lib/notifications.ts`

Build-checked on 2026-12-02 (type-check, Jest and `expo lint` clean in a fresh create-expo-app SDK 58 project; not run on a device).
```ts
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { router, type Href } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { env } from '@/config/env';

// How notifications look while the app is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export type PushRegistration =
  | { status: 'granted'; token: string }
  | { status: 'denied' | 'unsupported' | 'error'; reason: string };

export async function registerForPushNotifications(): Promise<PushRegistration> {
  if (Platform.OS === 'web') return { status: 'unsupported', reason: 'Push is not set up for web.' };
  if (!Device.isDevice) return { status: 'unsupported', reason: 'Push needs a physical device.' };

  if (Platform.OS === 'android') {
    // Android 8+: a channel must exist before the permission prompt shows.
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Default',
      importance: AndroidImportance.DEFAULT,
    });
  }

  const current = await Notifications.getPermissionsAsync();
  let granted = current.granted;
  if (!granted && current.canAskAgain) {
    const asked = await Notifications.requestPermissionsAsync();
    granted = asked.granted;
  }
  if (!granted) return { status: 'denied', reason: 'Notifications are turned off for this app.' };

  if (!env.easProjectId) return { status: 'error', reason: 'Missing EAS projectId. Run `eas init`.' };

  try {
    const result = await Notifications.getExpoPushTokenAsync({ projectId: env.easProjectId });
    // Send result.data to YOUR server here, tied to the signed-in user.
    return { status: 'granted', token: result.data };
  } catch (error) {
    return { status: 'error', reason: error instanceof Error ? error.message : String(error) };
  }
}

// When a notification is tapped, open data.url (e.g. { "url": "/post/3" }).
export function useNotificationObserver(): void {
  useEffect(() => {
    let isMounted = true;

    function redirect(notification: Notifications.Notification): void {
      const url: unknown = notification.request.content.data?.url;
      if (typeof url === 'string' && url.startsWith('/')) {
        router.push(url as Href);
      }
    }

    void Notifications.getLastNotificationResponseAsync().then((response) => {
      if (isMounted && response?.notification) redirect(response.notification);
    });

    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      redirect(response.notification);
    });

    return () => {
      isMounted = false;
      subscription.remove();
    };
  }, []);
}
```

## Source: API and auth

### `src/api/client.ts`

Build-checked on 2026-12-02 (type-check, Jest and `expo lint` clean in a fresh create-expo-app SDK 58 project; not run on a device).
```ts
import type { z } from 'zod';

import { env } from '@/config/env';
import { KEYS, secureStorage } from '@/lib/secure-storage';

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status; // 0 = network, timeout or bad response shape
  }
}

// Token cached in memory after the first secure-store read. SessionProvider keeps it in sync.
let cachedToken: string | null | undefined;

export function setCachedToken(token: string | null): void {
  cachedToken = token;
}

async function getToken(): Promise<string | null> {
  if (cachedToken === undefined) {
    cachedToken = await secureStorage.get(KEYS.authToken);
  }
  return cachedToken;
}

export type ApiInit = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  timeoutMs?: number;
};

export async function apiFetch<T>(path: string, schema: z.ZodType<T>, init: ApiInit = {}): Promise<T> {
  const { method = 'GET', body, headers = {}, signal, timeoutMs = 15_000 } = init;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  signal?.addEventListener('abort', () => controller.abort()); // TanStack Query cancellation

  const token = await getToken();
  const finalHeaders: Record<string, string> = { Accept: 'application/json', ...headers };
  if (body !== undefined) finalHeaders['Content-Type'] = 'application/json';
  if (token) finalHeaders.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${env.apiUrl}${path}`, {
      method,
      headers: finalHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (error) {
    clearTimeout(timer);
    const aborted = error instanceof Error && error.name === 'AbortError';
    throw new ApiError(0, aborted ? `Request timed out or was cancelled: ${path}` : `Network error: ${path}`);
  }
  clearTimeout(timer);

  if (!response.ok) {
    throw new ApiError(response.status, `HTTP ${response.status} for ${path}`);
  }

  const json: unknown = response.status === 204 ? null : await response.json();
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    throw new ApiError(0, `Unexpected response shape for ${path}`);
  }
  return parsed.data;
}
```

### `src/api/posts.ts` (the sample feature's data layer)

Build-checked on 2026-12-02 (type-check, Jest and `expo lint` clean in a fresh create-expo-app SDK 58 project; not run on a device).
```ts
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';

import { apiFetch } from './client';

export const PostSchema = z.object({
  id: z.number().int(),
  userId: z.number().int(),
  title: z.string(),
  body: z.string(),
});
export type Post = z.infer<typeof PostSchema>;

const PostListSchema = z.array(PostSchema);

export type NewPost = { title: string; body: string };

// One key factory per resource keeps invalidation predictable.
export const postKeys = {
  all: ['posts'] as const,
  list: () => [...postKeys.all, 'list'] as const,
  detail: (id: number) => [...postKeys.all, 'detail', id] as const,
};

export function fetchPosts(signal?: AbortSignal): Promise<Post[]> {
  return apiFetch('/posts?_limit=20', PostListSchema, { signal });
}

export function fetchPost(id: number, signal?: AbortSignal): Promise<Post> {
  return apiFetch(`/posts/${id}`, PostSchema, { signal });
}

export function createPost(input: NewPost): Promise<Post> {
  return apiFetch('/posts', PostSchema, { method: 'POST', body: { ...input, userId: 1 } });
}

export function usePosts() {
  return useQuery({
    queryKey: postKeys.list(),
    queryFn: ({ signal }) => fetchPosts(signal),
  });
}

export function usePost(id: number) {
  const queryClient = useQueryClient();
  // Show the list's copy instantly while the detail loads. Passed as a value: with a function here,
  // TanStack Query 5 infers the function itself as the data type (TS2769).
  const fromList = queryClient.getQueryData<Post[]>(postKeys.list())?.find((p) => p.id === id);
  return useQuery({
    queryKey: postKeys.detail(id),
    queryFn: ({ signal }) => fetchPost(id, signal),
    enabled: Number.isInteger(id) && id > 0,
    placeholderData: fromList,
  });
}

export function useCreatePost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createPost,
    onMutate: async (input: NewPost) => {
      await queryClient.cancelQueries({ queryKey: postKeys.list() });
      const previous = queryClient.getQueryData<Post[]>(postKeys.list());
      const optimistic: Post = { id: -Date.now(), userId: 1, ...input }; // negative id = not saved yet
      queryClient.setQueryData<Post[]>(postKeys.list(), (old) => [optimistic, ...(old ?? [])]);
      return { previous, optimisticId: optimistic.id };
    },
    onError: (_error, _input, context) => {
      if (context?.previous) queryClient.setQueryData(postKeys.list(), context.previous);
    },
    onSuccess: (created, _input, context) => {
      queryClient.setQueryData<Post[]>(postKeys.list(), (old) =>
        (old ?? []).map((p) => (p.id === context?.optimisticId ? created : p)),
      );
      // With a real API, also: void queryClient.invalidateQueries({ queryKey: postKeys.list() });
      // (JSONPlaceholder fakes writes, so a refetch would drop the new post.)
    },
  });
}
```

### `src/auth/session.tsx`

Build-checked on 2026-12-02 (type-check, Jest and `expo lint` clean in a fresh create-expo-app SDK 58 project; not run on a device).
```tsx
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';

import { setCachedToken } from '@/api/client';
import { queryClient } from '@/lib/query-client';
import { KEYS, secureStorage } from '@/lib/secure-storage';

type Session = {
  token: string | null;
  isLoading: boolean;
  signIn: (token: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: PropsWithChildren) {
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    secureStorage
      .get(KEYS.authToken)
      .then((stored) => {
        if (!alive) return;
        setCachedToken(stored);
        setToken(stored);
      })
      .catch(() => {
        // Keychain unavailable (rare): treat as signed out.
      })
      .finally(() => {
        if (alive) setIsLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const signIn = useCallback(async (newToken: string) => {
    await secureStorage.set(KEYS.authToken, newToken);
    setCachedToken(newToken);
    setToken(newToken);
  }, []);

  const signOut = useCallback(async () => {
    await secureStorage.remove(KEYS.authToken);
    setCachedToken(null);
    setToken(null);
    queryClient.clear(); // drop the previous user's cached data
  }, []);

  const value = useMemo<Session>(() => ({ token, isLoading, signIn, signOut }), [token, isLoading, signIn, signOut]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error('useSession must be used inside <SessionProvider>');
  return session;
}
```

## Source: components

### `src/components/PostRow.tsx`

Build-checked on 2026-12-02 (type-check, Jest and `expo lint` clean in a fresh create-expo-app SDK 58 project; not run on a device).
```tsx
import { memo } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import type { Post } from '@/api/posts';

type Props = {
  post: Post;
  onPress: (id: number) => void;
};

function PostRowBase({ post, onPress }: Props) {
  const pending = post.id < 0;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={post.title}
      accessibilityState={{ disabled: pending }}
      disabled={pending}
      onPress={() => onPress(post.id)}
      style={({ pressed }) => [styles.row, pressed && styles.pressed, pending && styles.pending]}
    >
      <Text style={styles.title} numberOfLines={1}>
        {post.title}
      </Text>
      <Text style={styles.body} numberOfLines={2}>
        {pending ? 'Saving…' : post.body}
      </Text>
    </Pressable>
  );
}

export const PostRow = memo(PostRowBase);

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 64, // comfortable touch target
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#d1d5db',
    backgroundColor: '#ffffff',
  },
  pressed: { backgroundColor: '#f3f4f6' },
  pending: { opacity: 0.5 },
  title: { fontSize: 16, fontWeight: '600', color: '#111827' },
  body: { marginTop: 4, fontSize: 14, color: '#4b5563' },
});
```

## Routes

### `app/_layout.tsx`

Build-checked on 2026-12-02 (type-check, Jest and `expo lint` clean in a fresh create-expo-app SDK 58 project; not run on a device).
```tsx
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { SessionProvider, useSession } from '@/auth/session';
import { useNotificationObserver } from '@/lib/notifications';
import { queryClient, useAppStateFocus } from '@/lib/query-client';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useAppStateFocus();
  return (
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <RootNavigator />
      </SessionProvider>
      <StatusBar style="auto" />
    </QueryClientProvider>
  );
}

function RootNavigator() {
  const { token, isLoading } = useSession();
  useNotificationObserver();

  useEffect(() => {
    if (!isLoading) void SplashScreen.hideAsync();
  }, [isLoading]);

  if (isLoading) return null; // splash stays up while the token loads

  const signedIn = token !== null;
  return (
    <Stack>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="post/[id]" options={{ title: 'Post' }} />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="sign-in" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Screen name="+not-found" options={{ title: 'Not found' }} />
    </Stack>
  );
}
```

### `app/sign-in.tsx`

Build-checked on 2026-12-02 (type-check, Jest and `expo lint` clean in a fresh create-expo-app SDK 58 project; not run on a device).
```tsx
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSession } from '@/auth/session';

export default function SignInScreen() {
  const { signIn } = useSession();
  const [busy, setBusy] = useState(false);

  async function handleDemoSignIn() {
    setBusy(true);
    try {
      // Replace with your auth provider. Store only the token/session it returns.
      await signIn('demo-token');
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.center}>
        <Text style={styles.title} accessibilityRole="header">
          My App
        </Text>
        <Text style={styles.subtitle}>Sign in to see your posts.</Text>
        <Pressable
          accessibilityRole="button"
          onPress={handleDemoSignIn}
          disabled={busy}
          style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
        >
          {busy ? <ActivityIndicator color="#ffffff" /> : <Text style={styles.buttonText}>Continue (demo)</Text>}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#111827' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  title: { fontSize: 32, fontWeight: '700', color: '#ffffff' },
  subtitle: { fontSize: 16, color: '#d1d5db' },
  button: {
    marginTop: 16,
    minWidth: 220,
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: '#4F46E5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPressed: { opacity: 0.85 },
  buttonText: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
});
```

### `app/(tabs)/_layout.tsx`

Build-checked on 2026-12-02 (type-check, Jest and `expo lint` clean in a fresh create-expo-app SDK 58 project; not run on a device).
```tsx
import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';

// React Navigation passes a ColorValue; @expo/vector-icons 15 types `color` as string. Tab colours here are strings.

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: '#4F46E5' }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Posts',
          tabBarIcon: ({ color, size }) => <Ionicons name="list" color={color as string} size={size} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ color, size }) => <Ionicons name="settings-outline" color={color as string} size={size} />,
        }}
      />
    </Tabs>
  );
}
```

### `app/(tabs)/index.tsx` (sample feature: list)

Build-checked on 2026-12-02 (type-check, Jest and `expo lint` clean in a fresh create-expo-app SDK 58 project; not run on a device).
```tsx
import { useRouter } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { useCreatePost, usePosts, type Post } from '@/api/posts';
import { PostRow } from '@/components/PostRow';

export default function PostsScreen() {
  const router = useRouter();
  const posts = usePosts();
  const createPost = useCreatePost();

  const openPost = useCallback(
    (id: number) => router.push({ pathname: '/post/[id]', params: { id: String(id) } }),
    [router],
  );

  const renderItem = useCallback(({ item }: { item: Post }) => <PostRow post={item} onPress={openPost} />, [openPost]);

  if (posts.isPending) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (posts.isError) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>Could not load posts.</Text>
        <Pressable accessibilityRole="button" onPress={() => void posts.refetch()} style={styles.button}>
          <Text style={styles.buttonText}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <FlatList
      data={posts.data}
      keyExtractor={(post) => String(post.id)}
      renderItem={renderItem}
      refreshControl={<RefreshControl refreshing={posts.isRefetching} onRefresh={() => void posts.refetch()} />}
      ListHeaderComponent={
        <Pressable
          accessibilityRole="button"
          disabled={createPost.isPending}
          onPress={() =>
            createPost.mutate({
              title: 'Hello from Expo',
              body: `Created at ${new Date().toLocaleTimeString()}`,
            })
          }
          style={[styles.button, styles.headerButton]}
        >
          <Text style={styles.buttonText}>{createPost.isPending ? 'Saving…' : 'New post'}</Text>
        </Pressable>
      }
      ListEmptyComponent={<Text style={styles.empty}>No posts yet.</Text>}
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  error: { fontSize: 16, color: '#b91c1c' },
  empty: { padding: 24, textAlign: 'center', color: '#6b7280' },
  button: {
    minHeight: 44,
    paddingHorizontal: 20,
    borderRadius: 10,
    backgroundColor: '#4F46E5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerButton: { margin: 16 },
  buttonText: { color: '#ffffff', fontWeight: '600' },
});
```

### `app/post/[id].tsx` (sample feature: detail)

Build-checked on 2026-12-02 (type-check, Jest and `expo lint` clean in a fresh create-expo-app SDK 58 project; not run on a device).
```tsx
import { Stack, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { usePost } from '@/api/posts';

export default function PostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const postId = Number(id);
  const post = usePost(postId);

  if (!Number.isInteger(postId) || postId <= 0) {
    return (
      <View style={styles.center}>
        <Text>That post doesn&apos;t exist.</Text>
      </View>
    );
  }

  if (post.isPending) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (post.isError) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>Could not load this post.</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: post.data.title }} />
      <Text style={styles.title} accessibilityRole="header">
        {post.data.title}
      </Text>
      <Text style={styles.body}>{post.data.body}</Text>
      {post.isPlaceholderData ? <Text style={styles.hint}>Updating…</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  content: { padding: 20, gap: 12 },
  title: { fontSize: 22, fontWeight: '700', color: '#111827' },
  body: { fontSize: 16, lineHeight: 24, color: '#374151' },
  hint: { fontSize: 12, color: '#6b7280' },
  error: { color: '#b91c1c' },
});
```

### `app/(tabs)/settings.tsx`

Build-checked on 2026-12-02 (type-check, Jest and `expo lint` clean in a fresh create-expo-app SDK 58 project; not run on a device).
```tsx
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { useSession } from '@/auth/session';
import { registerForPushNotifications, type PushRegistration } from '@/lib/notifications';

export default function SettingsScreen() {
  const { signOut } = useSession();
  const [push, setPush] = useState<PushRegistration | null>(null);
  const [busy, setBusy] = useState(false);

  async function enablePush() {
    setBusy(true);
    try {
      setPush(await registerForPushNotifications());
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.heading}>Notifications</Text>
      <Pressable accessibilityRole="button" disabled={busy} onPress={enablePush} style={styles.button}>
        <Text style={styles.buttonText}>{busy ? 'Asking…' : 'Enable notifications'}</Text>
      </Pressable>
      {push?.status === 'granted' ? (
        <Text selectable style={styles.mono}>
          {push.token}
        </Text>
      ) : push ? (
        <Text style={styles.note}>{push.reason}</Text>
      ) : null}

      <Text style={styles.heading}>Account</Text>
      <Pressable accessibilityRole="button" onPress={() => void signOut()} style={[styles.button, styles.danger]}>
        <Text style={styles.buttonText}>Sign out</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 12 },
  heading: { marginTop: 12, fontSize: 18, fontWeight: '700', color: '#111827' },
  button: {
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: '#4F46E5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  danger: { backgroundColor: '#b91c1c' },
  buttonText: { color: '#ffffff', fontWeight: '600', fontSize: 16 },
  mono: { fontFamily: 'monospace', fontSize: 12, color: '#374151' },
  note: { color: '#6b7280' },
});
```

### `app/+not-found.tsx`

Build-checked on 2026-12-02 (type-check, Jest and `expo lint` clean in a fresh create-expo-app SDK 58 project; not run on a device).
```tsx
import { Link } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

export default function NotFoundScreen() {
  return (
    <View style={styles.center}>
      <Text style={styles.title}>This screen doesn&apos;t exist.</Text>
      <Link href="/" style={styles.link}>
        Go home
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  title: { fontSize: 18, fontWeight: '600' },
  link: { color: '#4F46E5', fontSize: 16 },
});
```

## Tests

### `src/api/client.test.ts`

Build-checked on 2026-12-02 (type-check, Jest and `expo lint` clean in a fresh create-expo-app SDK 58 project; not run on a device).
```ts
import { ApiError, setCachedToken } from './client';
import { fetchPosts } from './posts';

jest.mock('@/lib/secure-storage', () => ({
  KEYS: { authToken: 'auth.token' },
  secureStorage: { get: jest.fn(async () => null), set: jest.fn(), remove: jest.fn() },
}));

function jsonResponse(body: unknown, status = 200): Response {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as unknown as Response;
}

const fetchMock = jest.fn();

beforeEach(() => {
  setCachedToken(null);
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
});

test('parses a valid post list', async () => {
  fetchMock.mockResolvedValue(jsonResponse([{ id: 1, userId: 1, title: 'Hi', body: 'There' }]));
  await expect(fetchPosts()).resolves.toEqual([{ id: 1, userId: 1, title: 'Hi', body: 'There' }]);
});

test('rejects a response with the wrong shape', async () => {
  fetchMock.mockResolvedValue(jsonResponse([{ id: 'one' }]));
  await expect(fetchPosts()).rejects.toBeInstanceOf(ApiError);
});

test('maps HTTP errors to ApiError with the status', async () => {
  fetchMock.mockResolvedValue(jsonResponse({}, 404));
  await expect(fetchPosts()).rejects.toMatchObject({ status: 404 });
});

test('sends the bearer token when signed in', async () => {
  setCachedToken('abc123');
  fetchMock.mockResolvedValue(jsonResponse([]));
  await fetchPosts();
  const init = fetchMock.mock.calls[0][1] as RequestInit;
  expect((init.headers as Record<string, string>).Authorization).toBe('Bearer abc123');
});
```

### `src/components/PostRow.test.tsx`

Build-checked on 2026-12-02 (type-check, Jest and `expo lint` clean in a fresh create-expo-app SDK 58 project; not run on a device).
```tsx
import { fireEvent, render, screen } from '@testing-library/react-native';

import { PostRow } from './PostRow';

const post = { id: 7, userId: 1, title: 'Seven', body: 'Body text' };

test('shows the title and calls onPress with the id', async () => {
  const onPress = jest.fn();
  await render(<PostRow post={post} onPress={onPress} />);

  await fireEvent.press(screen.getByText('Seven'));

  expect(onPress).toHaveBeenCalledWith(7);
});

test('an optimistic (unsaved) post is disabled', async () => {
  const onPress = jest.fn();
  await render(<PostRow post={{ ...post, id: -1 }} onPress={onPress} />);

  await fireEvent.press(screen.getByText('Seven'));

  expect(onPress).not.toHaveBeenCalled();
  screen.getByText('Saving…'); // throws if missing
});
```

## CI

### `.github/workflows/ci.yml`

Not run — check before use.
```yaml
name: CI

on:
  push:
    branches: [main]
    tags: ['v*']
  pull_request:

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run typecheck
      - run: npm run lint
      - run: npm run test:ci
      - run: npx expo-doctor

  eas-build:
    if: startsWith(github.ref, 'refs/tags/v')
    needs: check
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - uses: expo/expo-github-action@v8
        with:
          eas-version: latest
          token: ${{ secrets.EXPO_TOKEN }}
      - run: eas build --platform all --profile production --non-interactive --no-wait --auto-submit
```

`EXPO_TOKEN` is a robot/access token from expo.dev → Account settings → Access tokens, stored as a GitHub secret. Builds run on EAS servers, so the Actions job finishes fast with `--no-wait`.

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

## Build check (2026-12-02)

- **Setup:** Windows 11, Node 26.13.1, npm 11.20. `npx create-expo-app@latest` (SDK 58: expo 58.1.1, React Native 0.88.1, React 19.3.0), `npm run reset-project`, then the install lines above (expo-router 58.0.34, @tanstack/react-query 5.108.4, @expo/vector-icons 15.0.2, jest 30.5.2, jest-expo 58.0.16, @testing-library/react-native 14.1.1, TypeScript 6.0.3, eslint 9.39.5, eslint-config-expo 58.0.4). Every file in this note copied in; only `main` and `scripts` taken from the `package.json` block (its versions are placeholders).
- **Result after the fixes below:** `npm run typecheck` 0 errors, `npm run test:ci` 2 suites / 6 tests passed, `npm run lint` 0 problems.
- **What changed and why (first run: many type errors, 2 failing tests, 4 lint errors):**
  - Install list: added `@expo/vector-icons` (the SDK 58 template no longer brings it; `app/(tabs)/_layout.tsx` imports it) and `eslint eslint-config-expo` (listed in `package.json` but never installed).
  - `tsconfig.json`: `"types": ["jest", "node"]`. TypeScript 6 no longer loads every `@types/*` package, so `test`, `expect`, `jest` and `global` were unknown in the tests.
  - `src/api/posts.ts`: `placeholderData` is now a value read before `useQuery`. As a function (with or without a typed parameter), TanStack Query 5.108 inferred the function itself as the data type (TS2769), which broke `post.title` in `app/post/[id].tsx`.
  - `app/(tabs)/_layout.tsx`: `color={color as string}`; React Navigation passes a `ColorValue`, @expo/vector-icons 15 wants a string.
  - `PostRow.test.tsx`: tests are `async` and `await` both `render` and `fireEvent.press`. In @testing-library/react-native 14 they return promises; without `await`, `screen` is not set yet ("not implemented").
  - `src/lib/notifications.ts`: `AndroidImportance` imported by name. `Notifications.AndroidImportance` works at run time but `import/namespace` in eslint-config-expo cannot see it through the `export *` of a `.d.ts`.
  - `app/+not-found.tsx`, `app/post/[id].tsx`: `doesn't` → `doesn&apos;t` (`react/no-unescaped-entities`).
- **Still unverified:** running on a device or simulator, `expo prebuild`/EAS builds, push notifications, sign-in against a real API, `app.config.ts`, `eas.json` and the CI workflow.

## How to extend

**New screen** — add a file under `app/` (`app/(tabs)/profile.tsx` becomes a tab after adding a `Tabs.Screen`; `app/thing/[id].tsx` becomes a stack route — add it inside the signed-in `Stack.Protected`). Typed routes update when `expo start` runs.

**New API resource** — copy `posts.ts`: zod schema → fetch functions → key factory → `useX` hooks. Always pass `signal` through. Invalidate by key prefix after mutations.

**Real auth** — replace `signIn('demo-token')` with your provider's flow; store only its session/refresh token with `secureStorage`; on 401 from `apiFetch`, refresh or call `signOut()`.

**Send push tokens to your server** — after `registerForPushNotifications()` returns `granted`, POST the token with `apiFetch` to your backend tied to the user; delete it on sign-out.

**Native setting** (permissions text, entitlements) — use the module's config plugin options in `app.config.ts`, then make a new dev build. Never hand-edit `ios/`/`android/`.

**Environment** — add `EXPO_PUBLIC_*` vars for non-secret config; secret keys belong on your server. For per-profile values, set `env` in `eas.json` or EAS environment variables.

## Worked example

**Extend this template with a real feature: a "Profiles" tab for a desktop companion app, with an offline cache.** Picture an example desktop gaming utility that keeps per-game display profiles; this tab lets a signed-in user see them on their phone, change a game's brightness with a slider (saved optimistically, synced to the PC by the backend), and still see the last-known list in airplane mode after the app restarts. Business side of companion apps: [[Mobile Companion App Selling Tied to a Desktop Licence]]; the profile data model: [[Per-Game Profile Data Model and UI]].

Files touched:

| File | Change |
|---|---|
| `src/api/profiles.ts` | new: schema, fetch, key factory, hooks (copy of `posts.ts` shape) |
| `src/lib/query-client.ts` | add an AsyncStorage persister (new block below) |
| `app/_layout.tsx` | swap `QueryClientProvider` for `PersistQueryClientProvider` |
| `app/(tabs)/profiles.tsx`, `app/(tabs)/_layout.tsx` | new tab |
| `src/auth/session.tsx` | clear the persisted cache on sign-out |
| `src/api/profiles.test.ts` | new |

**Step 1 — install.**

Not run — check before use.
```powershell
npx expo install @react-native-async-storage/async-storage @react-native-community/slider
npm install @tanstack/react-query-persist-client @tanstack/query-async-storage-persister
```
Both Expo packages are native, so make a new dev build afterwards (`eas build --profile development` or `npx expo run:android`). AsyncStorage is fine **here** because profiles aren't secret; the token stays in secure-store.

**Step 2 — the data layer.**

Not run — check before use.
```ts
// src/api/profiles.ts
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';

import { apiFetch } from './client';

export const ProfileSchema = z.object({
  id: z.string(),
  gameName: z.string(),
  exeName: z.string(),
  brightness: z.number().int().min(0).max(100),
  enabled: z.boolean(),
  updatedAt: z.string(),
});
export type Profile = z.infer<typeof ProfileSchema>;
const ProfileListSchema = z.array(ProfileSchema);

export const profileKeys = {
  all: ['profiles'] as const,
  list: () => [...profileKeys.all, 'list'] as const,
};

export function fetchProfiles(signal?: AbortSignal): Promise<Profile[]> {
  return apiFetch('/v1/me/profiles', ProfileListSchema, { signal });
}

export function updateProfile(id: string, patch: Partial<Pick<Profile, 'brightness' | 'enabled'>>): Promise<Profile> {
  return apiFetch(`/v1/me/profiles/${encodeURIComponent(id)}`, ProfileSchema, { method: 'PATCH', body: patch });
}

export function useProfiles() {
  return useQuery({
    queryKey: profileKeys.list(),
    queryFn: ({ signal }) => fetchProfiles(signal),
    staleTime: 30_000,
    gcTime: 24 * 60 * 60_000,   // keep a day so the persisted copy isn't dropped (persister maxAge must be ≤ gcTime)
  });
}

/** Pure helper so the optimistic update can be unit-tested. */
export function applyPatch(list: Profile[] | undefined, id: string, patch: Partial<Profile>): Profile[] | undefined {
  return list?.map((p) => (p.id === id ? { ...p, ...patch } : p));
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<Pick<Profile, 'brightness' | 'enabled'>> }) =>
      updateProfile(id, patch),
    onMutate: async ({ id, patch }) => {
      await qc.cancelQueries({ queryKey: profileKeys.list() });
      const previous = qc.getQueryData<Profile[]>(profileKeys.list());
      qc.setQueryData<Profile[]>(profileKeys.list(), (old) => applyPatch(old, id, patch));
      return { previous };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.previous) qc.setQueryData(profileKeys.list(), ctx.previous);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: profileKeys.list() }),
  });
}
```

**Step 3 — persist the cache across restarts.**

Not run — check before use.
```ts
// src/lib/query-client.ts — add
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';

export const persister = createAsyncStoragePersister({ storage: AsyncStorage, key: 'rq-cache-v1', throttleTime: 1000 });

export const persistOptions = {
  persister,
  maxAge: 24 * 60 * 60_000,
  buster: '1',   // bump when a schema changes so old caches are thrown away
  dehydrateOptions: {
    // Only persist what's useful offline; never anything sensitive.
    shouldDehydrateQuery: (q: { queryKey: readonly unknown[]; state: { status: string } }) =>
      q.queryKey[0] === 'profiles' && q.state.status === 'success',
  },
};
```

Not run — check before use.
```tsx
// app/_layout.tsx — replace <QueryClientProvider client={queryClient}> … </QueryClientProvider> with:
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { persistOptions, queryClient } from '@/lib/query-client';

<PersistQueryClientProvider
  client={queryClient}
  persistOptions={persistOptions}
  onSuccess={() => void queryClient.resumePausedMutations()}   // send edits made offline once restored
>
  {/* existing children unchanged */}
</PersistQueryClientProvider>
```
In `src/auth/session.tsx`'s sign-out, next to the existing cache clear, add `await persister.removeClient();` — otherwise the next person to sign in on that phone sees the old user's games for a moment.

**Step 4 — the screen.** Shows a "Showing saved data" banner when offline, and saves the slider only on release.

Not run — check before use.
```tsx
// app/(tabs)/profiles.tsx
import Slider from '@react-native-community/slider';
import { onlineManager } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Switch, Text, View } from 'react-native';

import { type Profile, useProfiles, useUpdateProfile } from '@/api/profiles';

function useIsOnline() {
  const [online, setOnline] = useState(onlineManager.isOnline());
  useEffect(() => onlineManager.subscribe(setOnline), []);
  return online;
}

function ProfileRow({ profile }: { profile: Profile }) {
  const update = useUpdateProfile();
  const [draft, setDraft] = useState(profile.brightness);
  useEffect(() => setDraft(profile.brightness), [profile.brightness]);

  return (
    <View style={styles.row}>
      <View style={styles.rowHeader}>
        <Text style={styles.title}>{profile.gameName}</Text>
        <Switch
          accessibilityLabel={`Use profile for ${profile.gameName}`}
          value={profile.enabled}
          onValueChange={(enabled) => update.mutate({ id: profile.id, patch: { enabled } })}
        />
      </View>
      <Text style={styles.meta}>{profile.exeName} · brightness {draft}%</Text>
      <Slider
        accessibilityLabel={`Brightness for ${profile.gameName}`}
        minimumValue={0}
        maximumValue={100}
        step={1}
        value={draft}
        onValueChange={setDraft}
        onSlidingComplete={(v) => update.mutate({ id: profile.id, patch: { brightness: Math.round(v) } })}
        minimumTrackTintColor="#4F46E5"
      />
    </View>
  );
}

export default function ProfilesScreen() {
  const profiles = useProfiles();
  const online = useIsOnline();

  if (profiles.isPending) return <ActivityIndicator style={{ marginTop: 48 }} size="large" />;
  if (profiles.isError && !profiles.data) return <Text style={styles.empty}>Couldn't load your profiles.</Text>;

  return (
    <FlatList
      data={profiles.data}
      keyExtractor={(p) => p.id}
      renderItem={({ item }) => <ProfileRow profile={item} />}
      refreshControl={<RefreshControl refreshing={profiles.isRefetching} onRefresh={() => void profiles.refetch()} />}
      ListHeaderComponent={
        !online ? <Text style={styles.offline}>Offline — showing saved data. Changes send when you're back online.</Text> : null
      }
      ListEmptyComponent={<Text style={styles.empty}>No game profiles yet. Add one in the desktop app.</Text>}
    />
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#e5e7eb' },
  rowHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  title: { fontSize: 16, fontWeight: '600' },
  meta: { color: '#6b7280', marginBottom: 4 },
  offline: { backgroundColor: '#fef3c7', color: '#92400e', padding: 12 },
  empty: { padding: 24, textAlign: 'center', color: '#6b7280' },
});
```
Add the tab in `app/(tabs)/_layout.tsx`: `<Tabs.Screen name="profiles" options={{ title: 'Profiles', tabBarIcon: ({ color, size }) => <Ionicons name="game-controller-outline" color={color} size={size} /> }} />`.

**Step 5 — tests.**

Not run — check before use.
```ts
// src/api/profiles.test.ts
import { applyPatch, ProfileSchema, type Profile } from './profiles';

const p = (id: string, brightness: number): Profile =>
  ({ id, gameName: id, exeName: `${id}.exe`, brightness, enabled: true, updatedAt: '2026-11-28T00:00:00Z' });

describe('profiles', () => {
  it('patches only the matching profile', () => {
    const out = applyPatch([p('cs2', 50), p('valorant', 60)], 'cs2', { brightness: 80 });
    expect(out?.map((x) => x.brightness)).toEqual([80, 60]);
  });

  it('keeps undefined when there is no cached list', () => {
    expect(applyPatch(undefined, 'cs2', { brightness: 80 })).toBeUndefined();
  });

  it('rejects out-of-range brightness from the server', () => {
    expect(ProfileSchema.safeParse({ ...p('x', 0), brightness: 140 }).success).toBe(false);
  });
});
```
By hand on a device: load the tab, turn on airplane mode, kill and reopen the app → the list shows with the offline banner; move a slider → it updates; turn networking back on → the PATCH is sent (watch your API logs).

**Watch for:** paused mutations only survive a restart if their `mutationFn` can be found again — for full offline-write support register defaults with `queryClient.setMutationDefaults(['updateProfile'], { mutationFn })` and give the mutation a `mutationKey` **(see TanStack's persistQueryClient docs; unverified for v5 minor changes)**; and last-write-wins between phone and PC — send `updatedAt` and let the server reject stale edits with 409 ([[Offline-first and Sync]]).

## What great looks like
Added 2026-12-01.

- [ ] `npx expo-doctor` clean, `tsc --noEmit`, lint and Jest pass in CI; EAS builds succeed for both platforms from CI.
- [ ] Protected routes cannot be reached by deep link when signed out; sign-out clears the query cache and secure store.
- [ ] Every list has loading skeleton, empty, error-with-retry and pull-to-refresh; mutations are optimistic with rollback.
- [ ] Tokens only in `expo-secure-store`; nothing secret in `app.config.ts` `extra`.
- [ ] Push notifications: permission asked in context (not on first launch), tap opens the right screen, tested on a real device.
- [ ] Safe areas, keyboard avoidance and 200% font scale checked on small iPhone and small Android.
- [ ] Dev and prod variants have different bundle ids, names and icons so both install side by side.
- [ ] Store listing assets, privacy labels/Data safety form match what the app actually collects ([[Shipping to the App Stores]]).
- [ ] OTA updates via EAS Update limited to JS-only changes with a runtime version policy.
- [ ] Polish pass done ([[Premium UI Polish Pass - Checklist per Platform]], mobile section).

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| React Navigation stacks inside an Expo Router app | Two routers, broken deep links | File-based routes in `app/` |
| `AsyncStorage` for tokens | Unencrypted | `expo-secure-store` |
| `npm install` for native packages | Mismatched versions for the SDK | `npx expo install <pkg>` |
| Bare React Native instructions (`pod install`, editing `ios/`) in a managed app | Changes lost on prebuild | Config plugins and `app.config.ts` |
| Asking for notification permission at launch | Denials users never revisit | Ask after showing the value |
| Fetches without zod parsing | Crashes on unexpected API shapes | Validate responses at the boundary |
| `typescript@latest` while `eslint-config-expo` is used | typescript-eslint rejects TS 7 | Let `expo install` pick or pin `typescript@6` |
| Testing only in Expo Go | Native modules and push behave differently | Development builds on real devices |

## Pitfalls

- **Testing push in Expo Go** → fails on Android (removed from Expo Go in SDK 53) and is limited on iOS. Use the dev build.
- **Missing `projectId`** → `getExpoPushTokenAsync` throws. Run `eas init`; keep `extra.eas.projectId` set.
- **Secrets in `EXPO_PUBLIC_*`** → they ship inside the JS bundle. Server-only.
- **Token in AsyncStorage** → plain text on disk. Use `expo-secure-store`.
- **Not clearing the query cache on sign-out** → the next user sees the last user's data.
- **Committing `ios/` and `android/`** while using CNG → config changes silently don't apply. Pick one approach.
- **Changing native code but shipping with `eas update`** → crashes; `runtimeVersion` exists to block this. Native change = new store build.
- **SDK 58 changes** — Expo CLI now sets `NODE_ENV` per command (affects which `.env` loads); R8 is on by default for Android release builds (test release builds for reflection issues); web no longer gets safe-area insets from `react-native-safe-area-context`.
- **Odd Node versions** (23, 25) → unsupported by SDK 58. Use 22 LTS or 24 LTS.

## Common errors and fixes

| Error / symptom | Cause | Fix |
|---|---|---|
| `Cannot find native module 'ExpoSecureStore'` / `ExpoPushTokenManager` | Running in Expo Go or an old dev build | Rebuild the dev client after adding native modules |
| `No "projectId" found` | `eas init` not run | Run it; set `EAS_PROJECT_ID` |
| `Unable to resolve module @/...` in Jest | Alias missing in Jest | `moduleNameMapper` in `jest.config.js` |
| `SyntaxError: Cannot use import statement` in Jest | Package not transformed | Add it to `transformIgnorePatterns` |
| Typed route error on `router.push` | `.expo/types` stale | Run `npx expo start` once; CI can skip typed routes types |
| `Invariant Violation: "main" has not been registered` | Wrong `main` in `package.json` | `"main": "expo-router/entry"` |
| Android push: token OK but nothing arrives | FCM V1 key not uploaded / no `google-services.json` | `eas credentials` → Android → FCM V1; check the file path |
| iOS build: "Provisioning profile doesn't include aps-environment" | Push capability not synced | Let EAS manage credentials, rebuild |
| `expo-doctor` version warnings | Packages drifted from SDK 58 | `npx expo install --fix` |

## Checklist

- [ ] Node 22.13+/24.3+; `expo-doctor` clean.
- [ ] Bundle IDs final; dev variant installs beside production.
- [ ] `tsc`, `expo lint`, Jest green locally and in CI.
- [ ] Token only in secure-store; no secrets in `EXPO_PUBLIC_*` or the repo.
- [ ] Query cache cleared on sign-out; 4xx not retried.
- [ ] Push works on a real Android and iOS device from the dev build; tap opens the right screen.
- [ ] `eas build --profile production` succeeds for both platforms; first Play upload done manually.
- [ ] Accessibility labels on buttons; touch targets at least 44–48 pt ([[Mobile Accessibility and Localisation for Expo and Flutter]]).
- [ ] Security pass ([[App Security Basics]], [[Secure Coding Quick Checks by Stack]]).

## FAQ

**Expo or bare React Native?**
Expo for nearly every new app: config plugins, EAS builds and updates, and Continuous Native Generation replace most native fiddling. You can still add any native module through a dev build. See [[Mobile Frameworks]].

**Expo or Flutter?**
Expo if you already write TypeScript/React (for example, a team that already ships a React website); Flutter if you want one rendering engine with pixel-identical UI and don't mind Dart. Equivalent skeleton: [[Template - Flutter App]].

**Can I test in Expo Go?**
For screens that only use modules bundled in Expo Go, yes. Push notifications, secure-store edge cases and any extra native module need the development build (`expo-dev-client`), which is why `npm start` uses `--dev-client`.

**Do I need a Mac for iOS?**
Not to build: EAS builds iOS in the cloud and `eas submit` uploads to App Store Connect. You need an Apple Developer account and a real iPhone (or a Mac with the Simulator) to test.

**What can `eas update` change without a store release?**
JS, styles and images only. Any native change (new native module, permissions, config plugin) needs a new store build; `runtimeVersion` stops incompatible updates reaching old builds.

**How do I keep data when offline?**
For read caches, persist TanStack Query as in the [[#Worked example]]. For real offline-first data you edit a lot, use `expo-sqlite` and a sync layer ([[Offline-first and Sync]]).

**Where do secrets go?**
Tokens in `expo-secure-store`; API secrets only on your server. Anything in `EXPO_PUBLIC_*` or the JS bundle can be read by anyone with the app.

**How do I take payments?**
Digital goods inside iOS/Android apps must use the stores' in-app purchase (RevenueCat makes this simpler), with exceptions that vary by region **(check current rules)**. See [[In-app Purchases and Subscriptions]].

## Unverified / changes fast

- Exact SDK 58 package versions (React, Expo Router, jest-expo, RNTL, eslint-config-expo): let `npx expo install` choose. Whether TanStack Query is still v5 and zod v4 in 2026-11: from memory.
- `Stack.Protected` (protected routes) has existed since SDK 53 per memory; SDK 58's reworked navigation core may change details for custom navigators.
- `getLastNotificationResponseAsync` may be deprecated in favour of a sync API in recent expo-notifications; check the docs if TypeScript flags it.
- The `eas.json` `cli.version` floor, `expo/expo-github-action@v8` and `create-expo-app` default template contents (`reset-project` script, asset file names) are from memory.
- `AFTER_FIRST_UNLOCK` keychain option name and the notification handler fields (`shouldShowBanner`/`shouldShowList`) are from memory of SDK 53+ docs.

## Real-world references

- [[Reference Repos - Mobile Apps]] — open-source Expo and React Native apps to compare routing, data and auth with.
- [[Architecture Case Studies - Web, Backend and SaaS]] — how companion apps share a backend with web and desktop clients.
- [[Platform Policies and Guidelines Directory]] — App Store Review Guidelines and Google Play policy links.
- [[Screen Blueprints - Common App and Web Screens]] — list, detail, settings and offline-state layouts.
- [[UI Component Behaviour Specs - Inputs and Selection]] — sliders, switches and touch-target rules.
- https://docs.expo.dev/ — Expo docs (Router, EAS Build/Submit/Update, config plugins).
- https://tanstack.com/query/latest/docs/framework/react/plugins/persistQueryClient — the persister used in the worked example.
- https://github.com/expo/examples — official Expo example projects.

## Sources

- https://expo.dev/changelog/sdk-58 — SDK 58 released 2026-10-15, RN 0.88, Node 22.13+/24.3+/26+, Router data loaders and native tabs stable, navigation core rework, `NODE_ENV` per command, R8 default, foreground notifications shown by default, iOS scene lifecycle (checked 2026-11).
- https://expo.dev/changelog/sdk-57.md and https://expo.dev/changelog/sdk-56 — SDK 57 (2026-06-30) and SDK 56 (2026-05-21) context (checked 2026-11).
- [[Mobile App Build Walkthrough with Expo]] and [[Push Notifications and Deep Links]] — EAS profiles, push credential flow, store submission (vault, verified 2026-11-27).

## Related

- [[Mobile App Build Walkthrough with Expo]] · [[Push Notifications and Deep Links]] · [[Shipping to the App Stores]]
- [[Mobile Frameworks]] · [[Choosing an App Stack]] · [[Backend Services and Auth]] · [[Offline-first and Sync]]
- [[Mobile Testing in Depth]] · [[Mobile Accessibility and Localisation for Expo and Flutter]] · [[App Security Basics]]
- [[TypeScript Essentials for Apps]] · [[Coding Conventions - CSharp, TypeScript and Luau]] · [[CLAUDE.md and AGENTS.md Templates per Project Type]]
- [[Template - Flutter App]]
