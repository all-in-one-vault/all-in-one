import 'dart:async';
import 'dart:convert';

import 'package:http/http.dart' as http;

/// statusCode 0 = network error, timeout or bad body.
final class ApiException implements Exception {
  const ApiException(this.statusCode, this.message);

  final int statusCode;
  final String message;

  bool get isClientError => statusCode >= 400 && statusCode < 500;

  @override
  String toString() => 'ApiException($statusCode): $message';
}

final class ApiClient {
  ApiClient({
    required http.Client client,
    required String baseUrl,
    required Future<String?> Function() readToken,
    Duration timeout = const Duration(seconds: 15),
  })  : _client = client,
        _baseUrl = baseUrl.replaceAll(RegExp(r'/+$'), ''),
        _readToken = readToken,
        _timeout = timeout;

  final http.Client _client;
  final String _baseUrl;
  final Future<String?> Function() _readToken;
  final Duration _timeout;

  Future<Object?> getJson(String path) => _send('GET', path);

  Future<Object?> postJson(String path, Map<String, Object?> body) => _send('POST', path, body: body);

  Future<Object?> _send(String method, String path, {Map<String, Object?>? body}) async {
    final uri = Uri.parse('$_baseUrl$path');
    final token = await _readToken();
    final request = http.Request(method, uri)
      ..headers.addAll({
        'Accept': 'application/json',
        if (body != null) 'Content-Type': 'application/json; charset=utf-8',
        if (token != null) 'Authorization': 'Bearer $token',
      });
    if (body != null) {
      request.body = jsonEncode(body);
    }

    final http.Response response;
    try {
      final streamed = await _client.send(request).timeout(_timeout);
      response = await http.Response.fromStream(streamed);
    } on TimeoutException {
      throw ApiException(0, 'Request timed out: $path');
    } on http.ClientException catch (e) {
      throw ApiException(0, 'Network error: ${e.message}');
    }

    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw ApiException(response.statusCode, 'HTTP ${response.statusCode} for $path');
    }
    if (response.bodyBytes.isEmpty) {
      return null;
    }
    try {
      return jsonDecode(utf8.decode(response.bodyBytes));
    } on FormatException {
      throw ApiException(0, 'Invalid JSON for $path');
    }
  }
}
