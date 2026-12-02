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
