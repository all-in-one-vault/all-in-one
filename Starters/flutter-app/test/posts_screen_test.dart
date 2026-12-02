import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_app/app.dart';
import 'package:flutter_app/core/providers.dart';
import 'package:flutter_app/core/token_store.dart';
import 'package:flutter_app/features/posts/post.dart';
import 'package:flutter_app/features/posts/posts_providers.dart';
import 'package:flutter_app/features/posts/posts_repository.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

final class FakePostsRepository implements PostsRepository {
  final List<Post> posts = [const Post(id: 1, userId: 1, title: 'First post', body: 'Hello')];
  Completer<Post>? pendingCreate;

  @override
  Future<List<Post>> fetchPosts() async => posts;

  @override
  Future<Post> fetchPost(int id) async => posts.firstWhere((p) => p.id == id);

  @override
  Future<Post> createPost({required String title, required String body}) {
    pendingCreate = Completer<Post>();
    return pendingCreate!.future;
  }
}

Widget buildApp(FakePostsRepository repo, {String? token = 'test-token'}) {
  return ProviderScope(
    overrides: [
      tokenStoreProvider.overrideWithValue(MemoryTokenStore(token)),
      postsRepositoryProvider.overrideWithValue(repo),
    ],
    child: const App(),
  );
}

void main() {
  testWidgets('signed-in user sees posts', (tester) async {
    await tester.pumpWidget(buildApp(FakePostsRepository()));
    await tester.pumpAndSettle();

    expect(find.text('First post'), findsOneWidget);
  });

  testWidgets('signed-out user lands on sign-in', (tester) async {
    await tester.pumpWidget(buildApp(FakePostsRepository(), token: null));
    await tester.pumpAndSettle();

    expect(find.text('Continue (demo)'), findsOneWidget);
  });

  testWidgets('new post shows optimistically, then the saved copy', (tester) async {
    final repo = FakePostsRepository();
    await tester.pumpWidget(buildApp(repo));
    await tester.pumpAndSettle();

    await tester.tap(find.text('New post'));
    await tester.pump();
    expect(find.text('Saving…'), findsOneWidget);

    repo.pendingCreate!.complete(const Post(id: 101, userId: 1, title: 'Hello from Flutter', body: 'Saved'));
    await tester.pumpAndSettle();

    expect(find.text('Saving…'), findsNothing);
    expect(find.text('Saved'), findsOneWidget);
  });
}
