import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'app.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  // Add crash reporting (Sentry/Crashlytics) here, before runApp.
  runApp(const ProviderScope(child: App()));
}
