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
