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
