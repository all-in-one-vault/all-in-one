import 'dart:convert';

import 'package:flutter_app/core/api_client.dart';
import 'package:flutter_app/features/posts/posts_repository.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

HttpPostsRepository repoWith(MockClientHandler handler, {String? token}) {
  return HttpPostsRepository(
    ApiClient(client: MockClient(handler), baseUrl: 'https://api.test', readToken: () async => token),
  );
}

void main() {
  test('fetchPosts parses a list and sends the bearer token', () async {
    final repo = repoWith((request) async {
      expect(request.url.path, '/posts');
      expect(request.headers['Authorization'], 'Bearer t1');
      return http.Response(
        jsonEncode([
          {'id': 1, 'userId': 1, 'title': 'First', 'body': 'Body'},
        ]),
        200,
        headers: {'content-type': 'application/json'},
      );
    }, token: 't1');

    final posts = await repo.fetchPosts();

    expect(posts, hasLength(1));
    expect(posts.single.title, 'First');
  });

  test('a wrong shape becomes ApiException', () async {
    final repo = repoWith((_) async => http.Response(jsonEncode([{'id': 'x'}]), 200));
    expect(repo.fetchPosts(), throwsA(isA<ApiException>()));
  });

  test('HTTP errors keep the status code', () async {
    final repo = repoWith((_) async => http.Response('nope', 404));
    expect(
      repo.fetchPost(9),
      throwsA(isA<ApiException>().having((e) => e.statusCode, 'statusCode', 404)),
    );
  });
}
