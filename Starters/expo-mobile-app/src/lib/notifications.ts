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
