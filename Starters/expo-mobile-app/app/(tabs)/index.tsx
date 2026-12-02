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
