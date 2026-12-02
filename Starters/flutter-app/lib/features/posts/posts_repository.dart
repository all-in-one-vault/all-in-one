import '../../core/api_client.dart';
import 'post.dart';

abstract interface class PostsRepository {
  Future<List<Post>> fetchPosts();
  Future<Post> fetchPost(int id);
  Future<Post> createPost({required String title, required String body});
}

final class HttpPostsRepository implements PostsRepository {
  HttpPostsRepository(this._api);

  final ApiClient _api;

  @override
  Future<List<Post>> fetchPosts() async {
    final json = await _api.getJson('/posts?_limit=20');
    if (json is! List<Object?>) {
      throw const ApiException(0, 'Expected a list of posts');
    }
    return _parse(() => json.map(Post.fromJson).toList(growable: false));
  }

  @override
  Future<Post> fetchPost(int id) async {
    final json = await _api.getJson('/posts/$id');
    return _parse(() => Post.fromJson(json));
  }

  @override
  Future<Post> createPost({required String title, required String body}) async {
    final json = await _api.postJson('/posts', {'title': title, 'body': body, 'userId': 1});
    return _parse(() => Post.fromJson(json));
  }

  T _parse<T>(T Function() parse) {
    try {
      return parse();
    } on FormatException catch (e) {
      throw ApiException(0, 'Unexpected response shape: ${e.message}');
    }
  }
}
