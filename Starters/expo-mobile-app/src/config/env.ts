import Constants from 'expo-constants';

const rawApiUrl = process.env.EXPO_PUBLIC_API_URL ?? 'https://jsonplaceholder.typicode.com';

export const env = {
  apiUrl: rawApiUrl.replace(/\/+$/, ''),
  easProjectId:
    (Constants.expoConfig?.extra?.eas?.projectId as string | undefined) ?? Constants.easConfig?.projectId,
} as const;
