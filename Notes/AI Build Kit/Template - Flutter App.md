---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [flutter, dart, riverpod, template, buildkit, mobile]
source: claude-chat
cssclasses: [sec-buildkit]
type: template
summary: "A complete file-by-file Flutter 3.50 / Dart 3.14 app skeleton: Riverpod 3 (no codegen), go_router with an auth redirect and a StatefulShellRoute tab bar, dev/prod flavors with --dart-define-from-file, gen-l10n (English + Spanish), an http API client, a token in flutter_secure_storage, a posts list/detail feature with optimistic add, unit and widget tests and GitHub Actions CI."
use-when: ["starting a new Flutter app and wanting the exact files", "asking an AI to scaffold a Flutter app file by file", "setting up Riverpod 3, go_router, flavors and l10n the standard way", "writing repository and widget tests with provider overrides", "adding format, analyze, test and APK build checks to a Flutter repo"]
stack: [flutter, dart, riverpod, go_router, http, flutter_secure_storage, gen-l10n, github-actions]
level: intermediate
---

# Template - Flutter App

> [!summary] TL;DR
> - **Flutter 3.50 / Dart 3.14** (released 2026-11-11). Note the 3.50 **Material → `material_ui` package** change: use whatever import `flutter create` generates for your SDK (this note writes `package:flutter/material.dart`).
> - **Riverpod 3 without code generation** (`Provider`, `AsyncNotifierProvider`, `FutureProvider.family`) so there's no `build_runner` step. Everything external (HTTP client, token store, repository) is a provider, so tests swap it with `overrides`.
> - **go_router** lives in a provider: `redirect` reads auth state, `refreshListenable` re-runs it on sign-in/out, `StatefulShellRoute.indexedStack` gives tabs that keep their state. Deep links like `/posts/3` work.
> - **Flavors** `dev`/`prod`: Android `productFlavors` (+ `.dev` ID suffix), iOS schemes, and config via `--dart-define-from-file=env/dev.json`.
> - **gen-l10n** with ARB files (en, es) and ICU plurals; `flutter: generate: true`.
> - CI: `dart format --set-exit-if-changed`, `flutter analyze`, `flutter test`, then a dev debug APK as an artifact.

## Use this note when

- You're creating a Flutter app and want the skeleton right before writing features.
- An AI needs exact files to recreate a Riverpod + go_router app with flavors and l10n.
- Read instead: [[Mobile App Build Walkthrough with Flutter]] for the full paid-app journey (drift, Supabase, RevenueCat, FCM, Codemagic, Shorebird); [[Mobile Accessibility and Localisation for Expo and Flutter]] for l10n and a11y depth; [[Mobile Testing in Depth]] for integration tests; [[Shipping to the App Stores]] for store steps; [[Template - Expo Mobile App]] for the TypeScript equivalent.

## Decision guide

| If… | Then… |
|---|---|
| Solo dev, want least ceremony | Riverpod 3 without codegen (this template) |
| Team likes explicit events/states | Bloc/Cubit; keep repositories and go_router the same |
| Many providers with families | Riverpod codegen (`riverpod_annotation` + `build_runner`), run it in CI before analyze |
| Offline data | Add drift ([[Mobile App Build Walkthrough with Flutter]], [[Offline-first and Sync]]) |
| Heavy JSON models | `json_serializable` or `freezed`; this template uses Dart 3 map patterns instead |
| Push notifications | `firebase_messaging` per flavor ([[Push Notifications and Deep Links]]) |

## File tree

Not run — check before use.
```text
flutter_app/
├─ .github/
│  └─ workflows/
│     └─ ci.yml
├─ android/
│  └─ app/
│     ├─ build.gradle.kts         (generated; add the flavor + signing blocks below)
│     └─ src/main/AndroidManifest.xml  (generated; set android:label="@string/app_name")
├─ env/
│  ├─ dev.json
│  └─ prod.json
├─ ios/                           (generated; add schemes dev/prod in Xcode, see Flavors)
├─ lib/
│  ├─ config/
│  │  └─ env.dart
│  ├─ core/
│  │  ├─ api_client.dart
│  │  ├─ providers.dart
│  │  └─ token_store.dart
│  ├─ features/
│  │  ├─ auth/
│  │  │  ├─ auth_controller.dart
│  │  │  └─ sign_in_screen.dart
│  │  ├─ posts/
│  │  │  ├─ post.dart
│  │  │  ├─ post_detail_screen.dart
│  │  │  ├─ posts_providers.dart
│  │  │  ├─ posts_repository.dart
│  │  │  └─ posts_screen.dart
│  │  └─ settings/
│  │     └─ settings_screen.dart
│  ├─ l10n/
│  │  ├─ app_en.arb
│  │  └─ app_es.arb             (app_localizations*.dart are generated here)
│  ├─ router/
│  │  ├─ app_router.dart
│  │  └─ home_shell.dart
│  ├─ app.dart
│  └─ main.dart
├─ test/
│  ├─ posts_repository_test.dart
│  └─ posts_screen_test.dart
├─ analysis_options.yaml
├─ l10n.yaml
└─ pubspec.yaml

Git-ignored (flutter create's .gitignore): build/, .dart_tool/, android/key.properties, *.jks, ios/Pods/ …
```

Feature-first folders: each feature owns its model, repository, providers and screens. `core/` holds things every feature uses.

## Create the project

Not run — check before use.
```powershell
flutter --version                       # expect 3.50.x / Dart 3.14
flutter create --org com.yourname --platforms android,ios flutter_app
cd flutter_app

flutter pub add flutter_riverpod go_router http flutter_secure_storage intl
flutter pub add flutter_localizations --sdk=flutter
flutter pub add --dev flutter_lints

# create the files in this note, then:
flutter pub get                         # also runs gen-l10n because generate: true
flutter run --flavor dev --dart-define-from-file=env/dev.json
```

Commit `pubspec.lock` (apps should pin exact versions).

## Config files

### `pubspec.yaml`

Not run — check before use.
```yaml
name: flutter_app
description: "Template app: Riverpod 3, go_router, flavors, l10n."
publish_to: none
version: 1.0.0+1

environment:
  sdk: ^3.14.0

dependencies:
  flutter:
    sdk: flutter
  flutter_localizations:
    sdk: flutter
  flutter_riverpod: ^3.0.0
  flutter_secure_storage: ^10.0.0
  go_router: ^16.0.0
  http: ^1.2.0
  intl: any # flutter_localizations pins the compatible intl version

dev_dependencies:
  flutter_test:
    sdk: flutter
  flutter_lints: ^6.0.0

flutter:
  generate: true
  uses-material-design: true
```

Version constraints above are **examples**: `flutter pub add` writes the current ones. Keep what it writes.

### `analysis_options.yaml`

Not run — check before use.
```yaml
include: package:flutter_lints/flutter.yaml

analyzer:
  language:
    strict-casts: true
    strict-inference: true
    strict-raw-types: true
  errors:
    unawaited_futures: warning
  exclude:
    - lib/l10n/app_localizations*.dart
    - build/**

linter:
  rules:
    - always_declare_return_types
    - avoid_print
    - prefer_final_locals
    - prefer_const_constructors
    - prefer_const_declarations
    - unawaited_futures
    - use_build_context_synchronously
```

### `l10n.yaml`

Not run — check before use.
```yaml
arb-dir: lib/l10n
template-arb-file: app_en.arb
output-localization-file: app_localizations.dart
output-class: AppLocalizations
nullable-getter: false
```

Generated files land in `lib/l10n/` and are imported as `package:flutter_app/l10n/app_localizations.dart`. (Older Flutter used a synthetic `flutter_gen` package; recent versions generate into the source tree — **unverified** exactly which version switched.)

### `env/dev.json`

Not run — check before use.
```json
{
  "APP_ENV": "dev",
  "API_URL": "https://jsonplaceholder.typicode.com",
  "APP_NAME": "My App Dev"
}
```

### `env/prod.json`

Not run — check before use.
```json
{
  "APP_ENV": "prod",
  "API_URL": "https://jsonplaceholder.typicode.com",
  "APP_NAME": "My App"
}
```

Values compiled in with `--dart-define-from-file` can be read by anyone who unpacks the app. **No secrets** in these files; they hold URLs and switches only.

## Flavors

### `android/app/build.gradle.kts` (add inside the generated `android { }` block)

Not run — check before use.
```kotlin
import java.util.Properties
import java.io.FileInputStream

// Release signing: android/key.properties (git-ignored) holds storeFile, storePassword, keyAlias, keyPassword.
val keystoreProperties = Properties()
val keystorePropertiesFile = rootProject.file("key.properties")
if (keystorePropertiesFile.exists()) {
    keystoreProperties.load(FileInputStream(keystorePropertiesFile))
}

android {
    // ... keep the generated namespace, compileSdk, defaultConfig, etc. ...

    buildFeatures {
        resValues = true // needed for resValue below on newer AGP versions
    }

    flavorDimensions += "env"
    productFlavors {
        create("dev") {
            dimension = "env"
            applicationIdSuffix = ".dev"
            versionNameSuffix = "-dev"
            resValue("string", "app_name", "My App Dev")
        }
        create("prod") {
            dimension = "env"
            resValue("string", "app_name", "My App")
        }
    }

    signingConfigs {
        create("release") {
            if (keystorePropertiesFile.exists()) {
                storeFile = file(keystoreProperties["storeFile"] as String)
                storePassword = keystoreProperties["storePassword"] as String
                keyAlias = keystoreProperties["keyAlias"] as String
                keyPassword = keystoreProperties["keyPassword"] as String
            }
        }
    }

    buildTypes {
        release {
            signingConfig = if (keystorePropertiesFile.exists()) {
                signingConfigs.getByName("release")
            } else {
                signingConfigs.getByName("debug") // lets CI build release without the real key
            }
        }
    }
}
```

The `import` lines go at the top of the file. In `android/app/src/main/AndroidManifest.xml` set `android:label="@string/app_name"` on `<application>`. Make the upload keystore once with `keytool -genkey -v -keystore upload-keystore.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload`, keep it **outside** the repo and back it up.

### iOS (Xcode, once)

1. Open `ios/Runner.xcworkspace`. In **Runner → Info → Configurations**, duplicate Debug/Release/Profile into `Debug-dev`, `Release-dev`, `Profile-dev`, `Debug-prod`, `Release-prod`, `Profile-prod`.
2. **Product → Scheme → Manage Schemes**: duplicate Runner into schemes named exactly `dev` and `prod`, each using its own configurations (Flutter matches `--flavor` to the scheme name).
3. **Runner → Build Settings**: set `PRODUCT_BUNDLE_IDENTIFIER` to `com.yourname.flutterapp.dev` for `*-dev` configs and `com.yourname.flutterapp` for `*-prod`; set **Product Name**/`CFBundleDisplayName` per config.
4. Run `flutter run --flavor dev --dart-define-from-file=env/dev.json` on a simulator to confirm.

## Source: config and core

### `lib/config/env.dart`

Not run — check before use.
```dart
enum AppEnv { dev, prod }

/// Compile-time config from --dart-define-from-file=env/<flavor>.json.
abstract final class Env {
  static const String _name = String.fromEnvironment('APP_ENV', defaultValue: 'dev');
  static const String apiUrl = String.fromEnvironment(
    'API_URL',
    defaultValue: 'https://jsonplaceholder.typicode.com',
  );
  static const String appName = String.fromEnvironment('APP_NAME', defaultValue: 'My App');

  static AppEnv get current => _name == 'prod' ? AppEnv.prod : AppEnv.dev;
}
```

### `lib/core/token_store.dart`

Not run — check before use.
```dart
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Where the auth token lives. Keychain (iOS) / Keystore-backed storage (Android).
abstract interface class TokenStore {
  Future<String?> read();
  Future<void> write(String token);
  Future<void> clear();
}

final class SecureTokenStore implements TokenStore {
  SecureTokenStore([FlutterSecureStorage? storage]) : _storage = storage ?? const FlutterSecureStorage();

  static const String _key = 'auth_token';
  final FlutterSecureStorage _storage;

  @override
  Future<String?> read() => _storage.read(key: _key);

  @override
  Future<void> write(String token) => _storage.write(key: _key, value: token);

  @override
  Future<void> clear() => _storage.delete(key: _key);
}

/// For tests and previews.
final class MemoryTokenStore implements TokenStore {
  MemoryTokenStore([this._token]);

  String? _token;

  @override
  Future<String?> read() async => _token;

  @override
  Future<void> write(String token) async => _token = token;

  @override
  Future<void> clear() async => _token = null;
}
```

### `lib/core/api_client.dart`

Not run — check before use.
```dart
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
```

### `lib/core/providers.dart`

Not run — check before use.
```dart
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:http/http.dart' as http;

import '../config/env.dart';
import 'api_client.dart';
import 'token_store.dart';

/// Override in tests with MemoryTokenStore.
final tokenStoreProvider = Provider<TokenStore>((ref) => SecureTokenStore());

final httpClientProvider = Provider<http.Client>((ref) {
  final client = http.Client();
  ref.onDispose(client.close);
  return client;
});

final apiClientProvider = Provider<ApiClient>((ref) {
  final tokens = ref.watch(tokenStoreProvider);
  return ApiClient(
    client: ref.watch(httpClientProvider),
    baseUrl: Env.apiUrl,
    readToken: tokens.read,
  );
});
```

## Source: auth

### `lib/features/auth/auth_controller.dart`

Not run — check before use.
```dart
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/providers.dart';

@immutable
final class AuthState {
  const AuthState({this.token});

  final String? token;

  bool get isSignedIn => token != null;
}

final authControllerProvider = AsyncNotifierProvider<AuthController, AuthState>(AuthController.new);

final class AuthController extends AsyncNotifier<AuthState> {
  @override
  Future<AuthState> build() async {
    final token = await ref.watch(tokenStoreProvider).read();
    return AuthState(token: token);
  }

  Future<void> signIn(String token) async {
    await ref.read(tokenStoreProvider).write(token);
    state = AsyncData(AuthState(token: token));
  }

  Future<void> signOut() async {
    await ref.read(tokenStoreProvider).clear();
    state = const AsyncData(AuthState());
  }
}
```

### `lib/features/auth/sign_in_screen.dart`

Not run — check before use.
```dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../l10n/app_localizations.dart';
import 'auth_controller.dart';

class SignInScreen extends ConsumerStatefulWidget {
  const SignInScreen({super.key});

  @override
  ConsumerState<SignInScreen> createState() => _SignInScreenState();
}

class _SignInScreenState extends ConsumerState<SignInScreen> {
  bool _busy = false;

  Future<void> _signIn() async {
    setState(() => _busy = true);
    try {
      // Replace with your auth provider; store only the token it returns.
      await ref.read(authControllerProvider.notifier).signIn('demo-token');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final theme = Theme.of(context);
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(l10n.appTitle, style: theme.textTheme.headlineMedium),
                const SizedBox(height: 8),
                Text(l10n.signInTitle, textAlign: TextAlign.center),
                const SizedBox(height: 24),
                FilledButton(
                  onPressed: _busy ? null : _signIn,
                  style: FilledButton.styleFrom(minimumSize: const Size(220, 48)),
                  child: _busy
                      ? const SizedBox.square(dimension: 20, child: CircularProgressIndicator(strokeWidth: 2))
                      : Text(l10n.continueDemo),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
```

## Source: posts (the sample feature)

### `lib/features/posts/post.dart`

Not run — check before use.
```dart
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
```

### `lib/features/posts/posts_repository.dart`

Not run — check before use.
```dart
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
```

### `lib/features/posts/posts_providers.dart`

Not run — check before use.
```dart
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
```

### `lib/features/posts/posts_screen.dart`

Not run — check before use.
```dart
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
```

### `lib/features/posts/post_detail_screen.dart`

Not run — check before use.
```dart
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
```

## Source: settings, router, app

### `lib/features/settings/settings_screen.dart`

Not run — check before use.
```dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../config/env.dart';
import '../../l10n/app_localizations.dart';
import '../auth/auth_controller.dart';

class SettingsScreen extends ConsumerWidget {
  const SettingsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    return Scaffold(
      appBar: AppBar(title: Text(l10n.settingsTitle)),
      body: ListView(
        children: [
          ListTile(
            leading: const Icon(Icons.info_outline),
            title: Text(Env.appName),
            subtitle: Text('${Env.current.name} · ${Env.apiUrl}'),
          ),
          ListTile(
            leading: const Icon(Icons.language),
            title: Text(Localizations.localeOf(context).toLanguageTag()),
          ),
          const Divider(),
          ListTile(
            leading: Icon(Icons.logout, color: Theme.of(context).colorScheme.error),
            title: Text(l10n.signOut),
            onTap: () => ref.read(authControllerProvider.notifier).signOut(),
          ),
        ],
      ),
    );
  }
}
```

### `lib/router/home_shell.dart`

Not run — check before use.
```dart
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../l10n/app_localizations.dart';

/// Bottom navigation for the StatefulShellRoute. Each tab keeps its own stack.
class HomeShell extends StatelessWidget {
  const HomeShell({required this.shell, super.key});

  final StatefulNavigationShell shell;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Scaffold(
      body: shell,
      bottomNavigationBar: NavigationBar(
        selectedIndex: shell.currentIndex,
        onDestinationSelected: (index) => shell.goBranch(index, initialLocation: index == shell.currentIndex),
        destinations: [
          NavigationDestination(icon: const Icon(Icons.list_alt), label: l10n.postsTitle),
          NavigationDestination(icon: const Icon(Icons.settings_outlined), label: l10n.settingsTitle),
        ],
      ),
    );
  }
}
```

### `lib/router/app_router.dart`

Not run — check before use.
```dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../features/auth/auth_controller.dart';
import '../features/auth/sign_in_screen.dart';
import '../features/posts/post_detail_screen.dart';
import '../features/posts/posts_screen.dart';
import '../features/settings/settings_screen.dart';
import 'home_shell.dart';

final routerProvider = Provider<GoRouter>((ref) {
  // Bumped whenever auth changes so go_router re-runs redirect.
  final authChanges = ValueNotifier<int>(0);
  ref.listen(authControllerProvider, (_, _) => authChanges.value++);
  ref.onDispose(authChanges.dispose);

  final router = GoRouter(
    initialLocation: '/posts',
    refreshListenable: authChanges,
    redirect: (context, state) {
      final auth = ref.read(authControllerProvider);
      final location = state.matchedLocation;
      final atSplash = location == '/splash';
      final atSignIn = location == '/sign-in';

      if (auth.isLoading && !auth.hasValue) return atSplash ? null : '/splash';

      final signedIn = auth.value?.isSignedIn ?? false; // errors count as signed out
      if (!signedIn) return atSignIn ? null : '/sign-in';
      if (atSignIn || atSplash) return '/posts';
      return null;
    },
    routes: [
      GoRoute(path: '/splash', builder: (context, state) => const SplashScreen()),
      GoRoute(path: '/sign-in', builder: (context, state) => const SignInScreen()),
      StatefulShellRoute.indexedStack(
        builder: (context, state, shell) => HomeShell(shell: shell),
        branches: [
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/posts',
                builder: (context, state) => const PostsScreen(),
                routes: [
                  GoRoute(
                    path: ':id',
                    builder: (context, state) {
                      final id = int.tryParse(state.pathParameters['id'] ?? '') ?? -1;
                      return PostDetailScreen(postId: id);
                    },
                  ),
                ],
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(path: '/settings', builder: (context, state) => const SettingsScreen()),
            ],
          ),
        ],
      ),
    ],
    errorBuilder: (context, state) => Scaffold(
      appBar: AppBar(),
      body: Center(child: Text('No page at ${state.uri.path}')),
    ),
  );
  ref.onDispose(router.dispose);
  return router;
});

class SplashScreen extends StatelessWidget {
  const SplashScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const Scaffold(body: Center(child: CircularProgressIndicator()));
  }
}
```

### `lib/app.dart`

Not run — check before use.
```dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'config/env.dart';
import 'l10n/app_localizations.dart';
import 'router/app_router.dart';

const _seed = Color(0xFF4F46E5);

class App extends ConsumerWidget {
  const App({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final router = ref.watch(routerProvider);
    return MaterialApp.router(
      onGenerateTitle: (context) => AppLocalizations.of(context).appTitle,
      debugShowCheckedModeBanner: Env.current == AppEnv.dev,
      theme: ThemeData(colorSchemeSeed: _seed, brightness: Brightness.light),
      darkTheme: ThemeData(colorSchemeSeed: _seed, brightness: Brightness.dark),
      localizationsDelegates: AppLocalizations.localizationsDelegates,
      supportedLocales: AppLocalizations.supportedLocales,
      routerConfig: router,
    );
  }
}
```

### `lib/main.dart`

Not run — check before use.
```dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'app.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  // Add crash reporting (Sentry/Crashlytics) here, before runApp.
  runApp(const ProviderScope(child: App()));
}
```

## Localisation

### `lib/l10n/app_en.arb`

Not run — check before use.
```json
{
  "@@locale": "en",
  "appTitle": "My App",
  "postsTitle": "Posts",
  "settingsTitle": "Settings",
  "newPost": "New post",
  "saving": "Saving…",
  "saveFailed": "Could not save the post.",
  "loadFailed": "Could not load posts.",
  "tryAgain": "Try again",
  "notFound": "That page doesn't exist.",
  "signInTitle": "Sign in to see your posts.",
  "continueDemo": "Continue (demo)",
  "signOut": "Sign out",
  "postCount": "{count, plural, =0{No posts yet} =1{1 post} other{{count} posts}}",
  "@postCount": {
    "description": "Number of posts in the list",
    "placeholders": {
      "count": { "type": "int" }
    }
  }
}
```

### `lib/l10n/app_es.arb`

Not run — check before use.
```json
{
  "@@locale": "es",
  "appTitle": "Mi App",
  "postsTitle": "Publicaciones",
  "settingsTitle": "Ajustes",
  "newPost": "Nueva publicación",
  "saving": "Guardando…",
  "saveFailed": "No se pudo guardar la publicación.",
  "loadFailed": "No se pudieron cargar las publicaciones.",
  "tryAgain": "Reintentar",
  "notFound": "Esa página no existe.",
  "signInTitle": "Inicia sesión para ver tus publicaciones.",
  "continueDemo": "Continuar (demo)",
  "signOut": "Cerrar sesión",
  "postCount": "{count, plural, =0{Aún no hay publicaciones} =1{1 publicación} other{{count} publicaciones}}"
}
```

iOS also needs the languages listed: add `CFBundleLocalizations` (`en`, `es`) to `ios/Runner/Info.plist`.

## Tests

### `test/posts_repository_test.dart`

Not run — check before use.
```dart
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
```

### `test/posts_screen_test.dart`

Not run — check before use.
```dart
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
```

Riverpod 3 retries failing providers automatically; if an error-path widget test waits too long, pass `retry: (_, _) => null` to `ProviderScope` in the test (**unverified** parameter shape).

## CI

### `.github/workflows/ci.yml`

Not run — check before use.
```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7

      - uses: subosito/flutter-action@v2
        with:
          channel: stable
          flutter-version: 3.50.x
          cache: true

      - run: flutter pub get

      - name: Format
        run: dart format --output=none --set-exit-if-changed lib test

      - name: Analyze
        run: flutter analyze

      - name: Test
        run: flutter test --coverage

      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: 17

      - name: Build dev APK
        run: flutter build apk --flavor dev --debug --dart-define-from-file=env/dev.json

      - uses: actions/upload-artifact@v4
        with:
          name: app-dev-debug
          path: build/app/outputs/flutter-apk/app-dev-debug.apk
```

## Commands

### Run and test

Not run — check before use.
```powershell
flutter run --flavor dev --dart-define-from-file=env/dev.json
flutter run --flavor prod --dart-define-from-file=env/prod.json --release   # check release-only bugs
dart format lib test
flutter analyze
flutter test
flutter gen-l10n            # manual regenerate after editing .arb (pub get / run also do it)
```

### Ship

Not run — check before use.
```powershell
# Android: signed AAB (needs android/key.properties + keystore)
flutter build appbundle --flavor prod --release --obfuscate --split-debug-info=build/symbols `
  --dart-define-from-file=env/prod.json

# iOS (on a Mac): IPA for App Store Connect
flutter build ipa --flavor prod --release --obfuscate --split-debug-info=build/symbols `
  --dart-define-from-file=env/prod.json
```

Upload the first AAB to the Play Console by hand (internal testing track); upload the IPA with Apple's Transporter app or `xcrun altool`/fastlane. Keep `build/symbols` for each release so crash reports can be de-obfuscated. Bump `version: 1.0.1+2` in `pubspec.yaml` for every upload (the `+N` build number must always rise). Full release flow: [[Mobile App Build Walkthrough with Flutter]] and [[Shipping to the App Stores]].

## How to extend

**New feature** — `lib/features/<name>/` with `model.dart`, `<name>_repository.dart` (interface + HTTP implementation), `<name>_providers.dart`, screens. Register a repository provider so tests can override it.

**New route** — add a `GoRoute` under the right `StatefulShellBranch` (tab) or at top level (full-screen). Navigate with `context.go('/path')` (replace) or `context.push('/path')` (stack). New tab = new branch + `NavigationDestination`.

**New string** — add the key to `app_en.arb` (with `@key` metadata for placeholders), then to every other ARB; run `flutter gen-l10n`. Use `AppLocalizations.of(context).key`.

**New language** — add `app_<code>.arb` and the code to iOS `CFBundleLocalizations`.

**New flavor value** — add the key to both `env/*.json`, read it with `String.fromEnvironment` in `Env`.

**Real auth** — replace the demo `signIn`; store only the token; on a 401 `ApiException`, refresh or call `signOut()` (go_router redirects automatically).

**Codegen later** — add `riverpod_annotation`, `riverpod_generator`, `build_runner`; run `dart run build_runner build -d` locally and in CI before `flutter analyze`.

## Worked example

**Extend this template with a real feature: "Saved" bookmarks that work offline.** Users tap a bookmark icon on any post; a new **Saved** tab lists those posts, survives restarts and works in airplane mode, and the bookmark state updates instantly in the list, the detail screen and the Saved tab. Almost every content app needs this (recipes, articles, products, workouts). It follows the template's layout: a repository interface, providers tests can override, a new `StatefulShellRoute` branch, and strings in ARB files.

Files touched:

| File | Change |
|---|---|
| `pubspec.yaml` | `flutter pub add shared_preferences` |
| `lib/features/saved/saved_repository.dart` | new: interface, `shared_preferences` implementation, in-memory fake |
| `lib/features/saved/saved_providers.dart` | new: `savedProvider`, `isSavedProvider` |
| `lib/features/saved/saved_screen.dart`, `bookmark_button.dart` | new widgets |
| `lib/router/app_router.dart`, `lib/router/home_shell.dart` | third branch + destination |
| `lib/l10n/app_en.arb`, `app_es.arb` | new strings |
| `test/saved_test.dart` | new |

**Step 1 — storage.** `shared_preferences` suits a small list of non-secret data (a few hundred items); use drift/SQLite for thousands of rows or search ([[Offline-first and Sync]]). The whole `Post` is stored, not only its id, so the Saved tab needs no network.

Not run — check before use.
```dart
// lib/features/saved/saved_repository.dart
import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';

import '../posts/post.dart';

abstract interface class SavedRepository {
  Future<List<Post>> load();
  Future<void> save(List<Post> posts);
}

final class PrefsSavedRepository implements SavedRepository {
  static const _key = 'saved_posts_v1'; // bump the suffix if Post's JSON shape changes

  @override
  Future<List<Post>> load() async {
    final raw = await SharedPreferencesAsync().getString(_key);
    if (raw == null) return const [];
    try {
      final list = jsonDecode(raw);
      if (list is! List<Object?>) return const [];
      return list.map(Post.fromJson).toList(growable: false);
    } on FormatException {
      return const []; // corrupt or old data: start empty rather than crash
    }
  }

  @override
  Future<void> save(List<Post> posts) =>
      SharedPreferencesAsync().setString(_key, jsonEncode([for (final p in posts) p.toJson()]));
}

/// For tests and previews.
final class MemorySavedRepository implements SavedRepository {
  List<Post> _posts = const [];
  @override
  Future<List<Post>> load() async => _posts;
  @override
  Future<void> save(List<Post> posts) async => _posts = List.unmodifiable(posts);
}
```
`SharedPreferencesAsync` is the non-caching API added in `shared_preferences` 2.3; on older versions use `SharedPreferences.getInstance()` **(check your version)**.

**Step 2 — state.** One notifier owns the list; `toggle` updates the UI first, writes, and rolls back if the write fails.

Not run — check before use.
```dart
// lib/features/saved/saved_providers.dart
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../posts/post.dart';
import 'saved_repository.dart';

final savedRepositoryProvider = Provider<SavedRepository>((ref) => PrefsSavedRepository());

final savedProvider = AsyncNotifierProvider<SavedNotifier, List<Post>>(SavedNotifier.new);

/// Widgets watch this, not the whole list, so only the icon rebuilds.
final isSavedProvider = Provider.family<bool, int>((ref, id) {
  return ref.watch(savedProvider.select((s) => s.value?.any((p) => p.id == id) ?? false));
});

final class SavedNotifier extends AsyncNotifier<List<Post>> {
  static const maxSaved = 500;

  @override
  Future<List<Post>> build() => ref.watch(savedRepositoryProvider).load();

  Future<void> toggle(Post post) async {
    if (post.isPending) return; // optimistic posts (negative id) can't be saved yet
    final previous = state.value ?? const <Post>[];
    final exists = previous.any((p) => p.id == post.id);
    final next = exists
        ? [for (final p in previous) if (p.id != post.id) p]
        : [post, ...previous].take(maxSaved).toList(growable: false);
    state = AsyncData(next);
    try {
      await ref.read(savedRepositoryProvider).save(next);
    } catch (_) {
      if (ref.mounted) state = AsyncData(previous);
      rethrow;
    }
  }
}
```
Saved items are per device. If they should follow the user, sync them to your API and clear them on sign-out (watch `authControllerProvider` in `build`, as `PostsNotifier` does).

**Step 3 — widgets.**

Not run — check before use.
```dart
// lib/features/saved/bookmark_button.dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../l10n/app_localizations.dart';
import '../posts/post.dart';
import 'saved_providers.dart';

class BookmarkButton extends ConsumerWidget {
  const BookmarkButton({required this.post, super.key});
  final Post post;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final saved = ref.watch(isSavedProvider(post.id));
    final l10n = AppLocalizations.of(context);
    return IconButton(
      tooltip: saved ? l10n.unsavePost : l10n.savePost, // also the screen-reader label
      icon: Icon(saved ? Icons.bookmark : Icons.bookmark_border),
      onPressed: post.isPending
          ? null
          : () async {
              final messenger = ScaffoldMessenger.of(context); // read before the await
              try {
                await ref.read(savedProvider.notifier).toggle(post);
              } catch (_) {
                messenger.showSnackBar(SnackBar(content: Text(l10n.saveFailed)));
              }
            },
    );
  }
}
```

Not run — check before use.
```dart
// lib/features/saved/saved_screen.dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../l10n/app_localizations.dart';
import 'bookmark_button.dart';
import 'saved_providers.dart';

class SavedScreen extends ConsumerWidget {
  const SavedScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    return Scaffold(
      appBar: AppBar(title: Text(l10n.savedTitle)),
      body: switch (ref.watch(savedProvider)) {
        AsyncData(:final value) when value.isEmpty => Center(child: Text(l10n.savedEmpty)),
        AsyncData(:final value) => ListView.separated(
            itemCount: value.length,
            separatorBuilder: (_, _) => const Divider(height: 1),
            itemBuilder: (context, i) => ListTile(
              title: Text(value[i].title, maxLines: 2, overflow: TextOverflow.ellipsis),
              trailing: BookmarkButton(post: value[i]),
              onTap: () => context.go('/posts/${value[i].id}'),
            ),
          ),
        AsyncError() => Center(child: Text(l10n.saveFailed)),
        _ => const Center(child: CircularProgressIndicator()),
      },
    );
  }
}
```
Add `BookmarkButton(post: post)` as the `trailing` of each row in `posts_screen.dart` and to the detail screen's `AppBar.actions`. Offline, `postProvider` can't fetch a detail that isn't in the list cache — read it from `savedProvider` first, or pass the `Post` via go_router's `extra`.

**Step 4 — route, tab and strings.** In `app_router.dart` add `StatefulShellBranch(routes: [GoRoute(path: '/saved', builder: (context, state) => const SavedScreen())])` between the posts and settings branches, and in `home_shell.dart` a `NavigationDestination(icon: const Icon(Icons.bookmark_outline), label: l10n.savedTitle)` at the same position — branch order and destination order must match.

Not run — check before use.
```json
{
  "savedTitle": "Saved",
  "savedEmpty": "Nothing saved yet. Tap the bookmark on any post.",
  "savePost": "Save post",
  "unsavePost": "Remove from saved",
  "saveFailed": "Couldn't update your saved posts."
}
```
Add the same keys to `app_es.arb` ("Guardado", "Aún no has guardado nada.", "Guardar publicación", "Quitar de guardados", "No se pudieron actualizar tus guardados.") and run `flutter gen-l10n`.

**Step 5 — tests.**

Not run — check before use.
```dart
// test/saved_test.dart
import 'package:flutter_app/features/posts/post.dart';
import 'package:flutter_app/features/saved/saved_providers.dart';
import 'package:flutter_app/features/saved/saved_repository.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

const p1 = Post(id: 1, userId: 1, title: 'First', body: 'B');
const p2 = Post(id: 2, userId: 1, title: 'Second', body: 'B');

ProviderContainer makeContainer(SavedRepository repo) {
  final c = ProviderContainer(overrides: [savedRepositoryProvider.overrideWithValue(repo)]);
  addTearDown(c.dispose);
  return c;
}

final class FailingRepo extends MemorySavedRepository {
  @override
  Future<void> save(List<Post> posts) async => throw Exception('disk full');
}

void main() {
  test('toggle adds newest first, then removes and persists', () async {
    final repo = MemorySavedRepository();
    final c = makeContainer(repo);
    await c.read(savedProvider.future);

    await c.read(savedProvider.notifier).toggle(p1);
    await c.read(savedProvider.notifier).toggle(p2);
    expect(c.read(savedProvider).value?.map((p) => p.id), [2, 1]);
    expect(c.read(isSavedProvider(1)), isTrue);

    await c.read(savedProvider.notifier).toggle(p1);
    expect(await repo.load(), [p2]);
  });

  test('a failed write rolls back', () async {
    final c = makeContainer(FailingRepo());
    await c.read(savedProvider.future);
    await expectLater(c.read(savedProvider.notifier).toggle(p1), throwsException);
    expect(c.read(savedProvider).value, isEmpty);
  });
}
```
For a widget test, add `savedRepositoryProvider.overrideWithValue(MemorySavedRepository())` next to the existing overrides in `posts_screen_test.dart`, tap `find.byTooltip('Save post')` and expect `find.byTooltip('Remove from saved')`.

**Watch for:** on iOS `shared_preferences` data is included in device backups — fine for bookmarks, never for tokens (those stay in `flutter_secure_storage`).

## What great looks like
Added 2026-12-01.

- [ ] `flutter analyze` clean with the strict lints, `dart format --set-exit-if-changed` passes, unit and widget tests pass in CI.
- [ ] State lives in Riverpod providers; widgets are thin and rebuild only what changes (`select`, small widgets, `const` constructors).
- [ ] Navigation via go_router only; deep links and the auth redirect tested; back button behaves natively on Android.
- [ ] Every screen has loading, empty, error (with retry) and offline states from `AsyncValue.when`.
- [ ] Tokens in `flutter_secure_storage`, never `shared_preferences`; no secrets in `--dart-define` files that ship.
- [ ] Strings come from `gen-l10n`; layouts tested at 200% text scale and in a right-to-left locale.
- [ ] Touch targets ≥ 48 dp, semantics labels on icon buttons, contrast checked in light and dark.
- [ ] 60 fps on a mid-range Android in profile mode; images sized and cached; app size tracked.
- [ ] Flavors produce distinct app ids, icons and API URLs; release builds use obfuscation with symbol upload.
- [ ] Polish pass done ([[Premium UI Polish Pass - Checklist per Platform]], mobile section).

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| Riverpod 1/2 APIs (`StateNotifierProvider`, `ChangeNotifierProvider`) mixed with v3 | Deprecated or removed; inconsistent patterns | `Notifier` / `AsyncNotifier` with `NotifierProvider` |
| `Navigator.push` alongside go_router | Breaks deep links and redirects | `context.go` / `context.push` |
| Using `BuildContext` after an `await` | "Don't use BuildContext across async gaps" bugs | Check `context.mounted` (or `ref.mounted`) after awaits |
| `setState` in large widgets for app state | Whole-screen rebuilds, lost state | Providers and small widgets |
| `print` for logging | Leaks in release logs, lint failures | `debugPrint` in dev or a logger package |
| Hard-coded colours and text styles | Breaks dark mode and theming | `Theme.of(context).colorScheme` / `textTheme` (Material 3) |
| `http` calls without timeouts or status checks | Hangs and silent failures | Timeouts, typed errors, retry where idempotent |
| Platform channel code for things plugins already do | Maintenance cost on two platforms | Check pub.dev for a maintained plugin first |

## Pitfalls

- **Forgetting `--dart-define-from-file`** → `Env` falls back to defaults (dev URL in a prod build). Script the commands or use IDE launch configs.
- **Flavor name mismatch** — Android flavor, iOS scheme and the `--flavor` argument must be the same string (`dev`, `prod`).
- **Using `BuildContext` after `await`** → crashes or wrong context. Read what you need first (see `_addPost`), or check `mounted`.
- **Creating `GoRouter` inside `build`** → state resets on every rebuild. It lives in `routerProvider`.
- **Reading a provider with `ref.watch` inside callbacks** → use `ref.read` in handlers, `ref.watch` in `build`.
- **Secrets in `env/*.json`** → they're compiled into the app. Server-side only.
- **Losing the upload keystore** → you can't update the Android app without Play's key reset process. Back it up.
- **3.50 Material deprecation** → mass `deprecated_member_use` infos. Upgrade Flutter at the start of a cycle, follow `dart fix --apply` and the migration guide.
- **`intl` version conflicts** → keep `intl: any` so `flutter_localizations` decides.

## Common errors and fixes

| Error / symptom | Cause | Fix |
|---|---|---|
| `Target of URI doesn't exist: 'package:flutter_app/l10n/app_localizations.dart'` | l10n not generated | `flutter gen-l10n`; check `generate: true` and `l10n.yaml` |
| `Gradle task assembleDebug failed … flavor` / "does not match any flavor" | Missing `productFlavors` or typo | Copy the Kotlin block; names must match |
| `The Xcode project does not define custom schemes` | iOS schemes not created | Add `dev`/`prod` schemes (Flavors section) |
| `Bad state: No ProviderScope found` | `runApp` without `ProviderScope` | Wrap `App` (as in `main.dart`) and in tests |
| `MissingPluginException` for secure storage in tests | Real plugin in widget tests | Override `tokenStoreProvider` with `MemoryTokenStore` |
| `pumpAndSettle timed out` | Endless animation (spinner) on screen | Check the redirect left the splash; use `pump(Duration)` for loading states |
| `resValue … requires buildFeatures.resValues` | Newer AGP default | Keep `buildFeatures { resValues = true }` |
| `minSdkVersion … flutter_secure_storage requires 23` | Plugin minimum | Raise `minSdk` in `build.gradle.kts` |
| Analyzer `deprecated_member_use` on `material.dart` | 3.50 Material move | Follow the official migration; don't use `--fatal-infos` until migrated |

## Checklist

- [ ] `flutter doctor` clean; Flutter 3.50.x pinned in CI.
- [ ] Dev and prod install side by side on Android and iOS with different names.
- [ ] `dart format`, `flutter analyze`, `flutter test` all pass locally and in CI.
- [ ] Token only in `flutter_secure_storage`; no secrets in `env/*.json` or Git; `key.properties` and keystore ignored.
- [ ] Sign-out returns to sign-in and the posts list refetches for the next user.
- [ ] Deep link `/posts/3` opens the detail.
- [ ] Both languages render; long Spanish strings don't overflow; plural forms right.
- [ ] Release build tested on a real device with `--obfuscate`; `build/symbols` archived.
- [ ] Accessibility check (labels, 48 dp targets, text scaling) ([[Mobile Accessibility and Localisation for Expo and Flutter]]).

## FAQ

**Flutter or Expo?**
Flutter if you want one rendering engine with identical UI on every device and are happy in Dart; Expo if your team already writes TypeScript/React. Same skeleton in TS: [[Template - Expo Mobile App]].

**Why Riverpod without code generation?**
No `build_runner` step, so builds and CI stay simple. Switch to `riverpod_generator` when you have many family providers (see the Decision guide).

**Do I have to migrate off `package:flutter/material.dart` now?**
Not urgently: 3.50 deprecates it in favour of the `material_ui` package, so expect `deprecated_member_use` infos. Migrate at the start of a release cycle with `dart fix --apply` **(details unverified, see below)**.

**Where do secrets go?**
Tokens in `flutter_secure_storage`; API keys only on your server. Anything in `env/*.json` or `--dart-define` is compiled into the app and can be extracted.

**How do I add a tab?**
A new `StatefulShellBranch` in `app_router.dart` plus a `NavigationDestination` at the same index in `home_shell.dart` — the [[#Worked example]] adds a Saved tab this way.

**How do I keep data offline?**
`shared_preferences` for small non-secret lists (as in the worked example); drift/SQLite for real offline-first data ([[Offline-first and Sync]]).

**Do I need a Mac?**
For iOS builds, yes, or a cloud CI with macOS runners (Codemagic, GitHub Actions macOS). Android builds and tests run on Windows.

**Why two flavors?**
So a dev build (with `.dev` ID suffix and a dev API) installs next to the store build on the same phone, and you can't ship a dev URL by accident.

## Unverified / changes fast

- The Flutter 3.50 Material deprecation and the replacement import (`material_ui` package) come from secondary write-ups and the vault walkthrough; the official release notes page was empty when fetched on 2026-11-28.
- Package major versions (`flutter_riverpod ^3`, `go_router ^16`, `flutter_secure_storage ^10`, `flutter_lints ^6`) are from memory; `flutter pub add` gives the real ones.
- Riverpod 3 details used here (`AsyncValue.value` nullable, `ref.mounted`, `ProviderScope(retry:)`, auto-retry) are from memory of the 3.0 release.
- gen-l10n output location (non-synthetic package) and the AGP `resValues` default: check against your Flutter/AGP versions.
- `subosito/flutter-action@v2` accepting `3.50.x` and Java 17 being enough for the current AGP: **unverified**.

## Real-world references

- [[Reference Repos - Mobile Apps]] — open-source Flutter apps to compare Riverpod, go_router and flavor setups with.
- [[Screen Blueprints - Common App and Web Screens]] — list, detail, saved/empty-state and settings layouts.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — bottom navigation, lists and snackbar behaviour.
- [[Platform Policies and Guidelines Directory]] — App Store and Google Play policy links.
- https://docs.flutter.dev/ — official Flutter docs (flavors, gen-l10n, testing, deployment).
- https://riverpod.dev/ — Riverpod docs (AsyncNotifier, overrides in tests).
- https://pub.dev/packages/go_router — go_router package and `StatefulShellRoute` examples.
- https://pub.dev/packages/shared_preferences — the storage package used in the worked example.

## Sources

- https://verygood.ventures/blog/flutter-3-50-dart-3-14/ — Flutter 3.50 and Dart 3.14 shipped 2026-11-11 (checked 2026-11).
- https://byteiota.com/flutter-350-dart-314-material-deprecated-native-interop/ — reports `package:flutter/material.dart` deprecated in 3.50 (secondary source, checked 2026-11).
- https://dart.dev/guides/whats-new — Dart 3.14 release and `dart migrate` tool (checked 2026-11).
- [[Mobile App Build Walkthrough with Flutter]] — Riverpod 3, go_router, flavors and `--dart-define-from-file`, `material_ui` migration note, build commands (vault, verified 2026-11-28).

## Related

- [[Mobile App Build Walkthrough with Flutter]] · [[Mobile Frameworks]] · [[Choosing an App Stack]]
- [[Mobile Accessibility and Localisation for Expo and Flutter]] · [[Mobile Testing in Depth]] · [[Testing Mobile Companion Apps]]
- [[Push Notifications and Deep Links]] · [[Offline-first and Sync]] · [[Shipping to the App Stores]] · [[App Security Basics]]
- [[Secure Coding Quick Checks by Stack]] · [[CLAUDE.md and AGENTS.md Templates per Project Type]]
- [[Template - Expo Mobile App]]
