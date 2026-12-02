import 'package:flutter/foundation.dart';

@immutable
final class Post {
  const Post({required this.id, required this.userId, required this.title, required this.body});

  /// Validates shape with a Dart 3 map pattern; throws FormatException on anything else.
  factory Post.fromJson(Object? json) {
    if (json case {'id': final int id, 'userId': final int userId, 'title': final String title, 'body': final String body}) {
      return Post(id: id, userId: userId, title: title, body: body);
    }
    throw const FormatException('Invalid post JSON');
  }

  final int id;
  final int userId;
  final String title;
  final String body;

  /// Negative ids are optimistic posts not yet saved.
  bool get isPending => id < 0;

  Map<String, Object?> toJson() => {'id': id, 'userId': userId, 'title': title, 'body': body};

  @override
  bool operator ==(Object other) =>
      other is Post && other.id == id && other.userId == userId && other.title == title && other.body == body;

  @override
  int get hashCode => Object.hash(id, userId, title, body);
}
