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
