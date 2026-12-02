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
