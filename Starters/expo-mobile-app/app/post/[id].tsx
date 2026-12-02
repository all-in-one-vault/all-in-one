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
