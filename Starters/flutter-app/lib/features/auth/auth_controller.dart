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
