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
