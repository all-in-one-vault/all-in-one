import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/providers.dart';
import '../auth/auth_controller.dart';
import 'post.dart';
import 'posts_repository.dart';

/// Override in tests with a fake.
final postsRepositoryProvider = Provider<PostsRepository>((ref) {
  return HttpPostsRepository(ref.watch(apiClientProvider));
});

final postsProvider = AsyncNotifierProvider<PostsNotifier, List<Post>>(PostsNotifier.new);

final class PostsNotifier extends AsyncNotifier<List<Post>> {
  @override
  Future<List<Post>> build() {
    // Rebuild (and drop the old user's data) whenever the signed-in token changes.
    ref.watch(authControllerProvider.select((auth) => auth.value?.token));
    return ref.watch(postsRepositoryProvider).fetchPosts();
  }

  Future<void> refresh() async {
    ref.invalidateSelf();
    await future;
  }

  /// Optimistic add: shows the post at once, swaps in the server copy, rolls back on error.
  Future<void> addPost({required String title, required String body}) async {
    final previous = state.value ?? const <Post>[];
    final optimistic = Post(id: -DateTime.now().millisecondsSinceEpoch, userId: 1, title: title, body: body);
    state = AsyncData([optimistic, ...previous]);
    try {
      final created = await ref.read(postsRepositoryProvider).createPost(title: title, body: body);
      if (!ref.mounted) return;
      final current = state.value ?? const <Post>[];
      state = AsyncData([for (final post in current) post.id == optimistic.id ? created : post]);
    } catch (_) {
      if (ref.mounted) state = AsyncData(previous);
      rethrow;
    }
  }
}

/// Detail: reuse the list's copy if we have it, otherwise fetch.
final postProvider = FutureProvider.autoDispose.family<Post, int>((ref, id) async {
  final cached = ref.read(postsProvider).value?.where((post) => post.id == id).firstOrNull;
  if (cached != null) return cached;
  return ref.watch(postsRepositoryProvider).fetchPost(id);
});
