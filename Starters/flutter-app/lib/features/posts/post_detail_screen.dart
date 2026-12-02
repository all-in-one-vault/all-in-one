import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../l10n/app_localizations.dart';
import 'posts_providers.dart';

class PostDetailScreen extends ConsumerWidget {
  const PostDetailScreen({required this.postId, super.key});

  final int postId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    if (postId <= 0) {
      return Scaffold(appBar: AppBar(), body: Center(child: Text(l10n.notFound)));
    }

    final post = ref.watch(postProvider(postId));
    return Scaffold(
      appBar: AppBar(title: Text(post.value?.title ?? '')),
      body: post.when(
        data: (p) => ListView(
          padding: const EdgeInsets.all(20),
          children: [
            Text(p.title, style: Theme.of(context).textTheme.headlineSmall),
            const SizedBox(height: 12),
            Text(p.body, style: Theme.of(context).textTheme.bodyLarge),
          ],
        ),
        error: (_, _) => Center(child: Text(l10n.loadFailed)),
        loading: () => const Center(child: CircularProgressIndicator()),
      ),
    );
  }
}
