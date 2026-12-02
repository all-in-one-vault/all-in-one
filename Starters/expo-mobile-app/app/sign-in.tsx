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
