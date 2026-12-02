import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../l10n/app_localizations.dart';
import 'post.dart';
import 'posts_providers.dart';

class PostsScreen extends ConsumerWidget {
  const PostsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final posts = ref.watch(postsProvider);

    return Scaffold(
      appBar: AppBar(title: Text(l10n.postsTitle)),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _addPost(context, ref),
        icon: const Icon(Icons.add),
        label: Text(l10n.newPost),
      ),
      body: posts.when(
        data: (items) => RefreshIndicator(
          onRefresh: () => ref.read(postsProvider.notifier).refresh(),
          child: items.isEmpty
              ? ListView(
                  physics: const AlwaysScrollableScrollPhysics(),
                  children: [Padding(padding: const EdgeInsets.all(24), child: Text(l10n.postCount(0)))],
                )
              : ListView.separated(
                  physics: const AlwaysScrollableScrollPhysics(),
                  itemCount: items.length,
                  separatorBuilder: (_, _) => const Divider(height: 1),
                  itemBuilder: (context, index) {
                    final post = items[index];
                    return PostTile(
                      post: post,
                      onTap: post.isPending ? null : () => context.go('/posts/${post.id}'),
                    );
                  },
                ),
        ),
        error: (_, _) => _ErrorView(
          message: l10n.loadFailed,
          retryLabel: l10n.tryAgain,
          onRetry: () => ref.invalidate(postsProvider),
        ),
        loading: () => const Center(child: CircularProgressIndicator()),
      ),
    );
  }

  Future<void> _addPost(BuildContext context, WidgetRef ref) async {
    // Read everything that needs context before the await.
    final messenger = ScaffoldMessenger.of(context);
    final l10n = AppLocalizations.of(context);
    final time = TimeOfDay.now().format(context);
    try {
      await ref.read(postsProvider.notifier).addPost(title: 'Hello from Flutter', body: 'Created at $time');
    } catch (_) {
      messenger.showSnackBar(SnackBar(content: Text(l10n.saveFailed)));
    }
  }
}

class PostTile extends StatelessWidget {
  const PostTile({required this.post, required this.onTap, super.key});

  final Post post;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Opacity(
      opacity: post.isPending ? 0.5 : 1,
      child: ListTile(
        minTileHeight: 64,
        title: Text(post.title, maxLines: 1, overflow: TextOverflow.ellipsis),
        subtitle: Text(post.isPending ? l10n.saving : post.body, maxLines: 2, overflow: TextOverflow.ellipsis),
        onTap: onTap,
      ),
    );
  }
}

class _ErrorView extends StatelessWidget {
  const _ErrorView({required this.message, required this.retryLabel, required this.onRetry});

  final String message;
  final String retryLabel;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(message, style: TextStyle(color: Theme.of(context).colorScheme.error)),
            const SizedBox(height: 12),
            FilledButton(onPressed: onRetry, child: Text(retryLabel)),
          ],
        ),
      ),
    );
  }
}
