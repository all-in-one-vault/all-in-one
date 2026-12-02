---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [app-dev, mobile, flutter, dart, walkthrough]
source: claude-chat
cssclasses: [sec-appdev]
type: walkthrough
summary: "The Flutter twin of the Expo walkthrough: the same paid LoadoutPal app built with Flutter 3.50, Riverpod 3, go_router, drift (SQLite), supabase_flutter, RevenueCat, FCM push, Sentry/PostHog, flavors, Codemagic/fastlane and Shorebird, from empty folder to TestFlight and Play closed testing."
use-when: ["starting a new Flutter app and wanting the exact order of steps", "an AI assistant needs a concrete Flutter build plan", "comparing what the Expo and Flutter builds involve", "setting up flavors, offline SQLite, Supabase and RevenueCat in Flutter", "shipping a Flutter app to both stores for the first time"]
stack: [flutter, dart, riverpod, go_router, drift, supabase_flutter, purchases_flutter, firebase_messaging, sentry_flutter, posthog_flutter, codemagic, fastlane, shorebird]
level: intermediate
---

# Mobile App Build Walkthrough with Flutter

> [!summary] TL;DR
> - **Stack:** Flutter 3.50 / Dart 3.14, Riverpod 3, go_router, **drift** over SQLite for offline data, `supabase_flutter` for auth and sync, `purchases_flutter` + `purchases_ui_flutter` (RevenueCat), `firebase_messaging` for push, `sentry_flutter` + `posthog_flutter`, flavors for dev/prod, Codemagic or GitHub Actions + fastlane for builds, Shorebird for Dart-only hotfixes.
> - **Same order as Expo:** IDs and accounts → flavors and first device run → offline core loop → auth + sync → paywall → push → monitoring → store builds. Each phase ends with something running on your phone.
> - **Flutter-specific day-1 jobs:** a clean `flutter doctor`, flavors with separate bundle IDs, `--dart-define-from-file` for config, and the **3.50 Material → `material_ui` package** migration decision (new projects: follow the current `flutter create` template).
> - **Start Google's 14-day closed test** (12 testers, new personal accounts) as soon as the first release build installs.
> - Realistic solo timeline: 4–8 weeks part-time; a bit longer than Expo if you are new to Dart, a bit shorter if you dislike JS tooling.

## Use this note when
- You (or an AI assistant) picked Flutter and want a concrete build sequence.
- **Read instead:** [[Mobile App Build Walkthrough with Expo]] for the TypeScript version of this exact app; [[Mobile Frameworks]] for the Flutter version snapshot and hello-world; [[Choosing an App Stack]] if you haven't decided; [[Mobile Testing in Depth]] for the test strategy; [[Mobile Accessibility and Localisation for Expo and Flutter]] for a11y and gen-l10n.

## The example app (same as the Expo walkthrough)

**"LoadoutPal"**: plan game loadouts offline, sync across devices, Pro unlocks unlimited loadouts and cloud sync, optional event reminders.

| Requirement | Phase | Flutter pieces |
|---|---|---|
| Works offline | 2 | drift, Riverpod |
| Sign in, sync | 3 | supabase_flutter, sign_in_with_apple |
| Pro subscription + lifetime | 4 | purchases_flutter, purchases_ui_flutter |
| Event reminders | 5 | firebase_messaging, flutter_local_notifications, app_links |
| Crash + funnel data | 6 | sentry_flutter, posthog_flutter |
| Store release | 7–8 | flavors, fastlane/Codemagic, Shorebird |

## Expo ↔ Flutter equivalents

| Job | Expo | Flutter |
|---|---|---|
| Create | `create-expo-app` | `flutter create --org com.yourname` |
| Environments | `APP_ENV` + `app.config.ts` | Flavors + `--dart-define-from-file=env/dev.json` |
| Dev builds | `eas build --profile development` | `flutter run --flavor dev` (local Xcode/Android Studio) |
| Routing | Expo Router | go_router |
| State / data fetching | Zustand + TanStack Query | Riverpod 3 (`Notifier`, `AsyncNotifier`) |
| Local DB | `expo-sqlite` | drift (typed, migrations, reactive queries) or sqflite |
| Secure storage | `expo-secure-store` | `flutter_secure_storage` |
| Purchases | `react-native-purchases` | `purchases_flutter` |
| Push | `expo-notifications` + Expo push service | `firebase_messaging` (FCM for both; APNs key in Firebase) |
| Cloud builds | EAS Build | Codemagic, Bitrise, or GitHub Actions macOS runners |
| Store upload | EAS Submit | fastlane (`deliver`, `supply`), Codemagic publishing, Transporter |
| OTA updates | EAS Update | Shorebird code push (Dart code only) |
| E2E | Maestro | `integration_test`, Patrol, Maestro |

## Phase 0: decisions and accounts (day 1)

- [ ] **Bundle ID / application ID:** `com.yourname.loadoutpal` (prod), `.dev` suffix for the dev flavor. Permanent on both stores.
- [ ] App name ≤ 30 characters, store clash check ([[App Store Optimisation]]).
- [ ] Apple Developer Program, Google Play Console, Paid Apps agreement, **Small Business Program**.
- [ ] A Mac with Xcode 27 (Apple-silicon only) for iOS builds, or a cloud Mac (Codemagic).
- [ ] Supabase project (Pro before launch), RevenueCat, Sentry, PostHog, **Firebase project** (for FCM only).
- [ ] Domain for privacy policy, terms, support, web account deletion, deep links.

## Phase 1: project, flavors and first run (days 1–2)

Not run — check before use.
```sh
flutter --version                 # expect 3.50.x / Dart 3.14
flutter doctor                    # fix every red item first
flutter create --org com.yourname --platforms ios,android loadoutpal
cd loadoutpal
flutter pub add flutter_riverpod go_router drift drift_flutter path_provider uuid \
  supabase_flutter flutter_secure_storage sign_in_with_apple \
  purchases_flutter purchases_ui_flutter \
  firebase_core firebase_messaging flutter_local_notifications app_links \
  sentry_flutter posthog_flutter connectivity_plus
flutter pub add dev:build_runner dev:drift_dev dev:very_good_analysis
```

Versions resolve to whatever is current; commit `pubspec.lock`. Check each package's changelog for Flutter 3.50 / `material_ui` compatibility before upgrading later.

**Flavors.** Android, in `android/app/build.gradle.kts`:

Not run — check before use.
```kotlin
android {
    namespace = "com.yourname.loadoutpal"
    defaultConfig {
        applicationId = "com.yourname.loadoutpal"
        minSdk = 24
        targetSdk = 36                       // required for new apps and updates from 2026-08-31
    }
    flavorDimensions += "env"
    productFlavors {
        create("dev")  { dimension = "env"; applicationIdSuffix = ".dev"; resValue("string", "app_name", "LoadoutPal (dev)") }
        create("prod") { dimension = "env"; resValue("string", "app_name", "LoadoutPal") }
    }
}
```

iOS: in Xcode create build configurations `Debug-dev`, `Release-dev`, `Debug-prod`, `Release-prod`, schemes `dev` and `prod`, and set `PRODUCT_BUNDLE_IDENTIFIER` per configuration (Flutter's flavors guide walks through it; tools like `flutter_flavorizr` automate it).

Config per environment, no secrets (only public keys such as the Supabase anon key and RevenueCat public SDK keys):

Not run — check before use.
```json
// env/dev.json  (commit env/*.example.json; keep real files out of git if you prefer)
{
  "APP_ENV": "dev",
  "SUPABASE_URL": "https://YOUR_DEV_PROJECT.supabase.co",
  "SUPABASE_ANON_KEY": "YOUR_DEV_ANON_KEY",
  "RC_APPLE_KEY": "appl_YOUR_PUBLIC_KEY",
  "RC_GOOGLE_KEY": "goog_YOUR_PUBLIC_KEY",
  "SENTRY_DSN": "https://YOUR_DSN",
  "POSTHOG_KEY": "phc_YOUR_PROJECT_KEY"
}
```

Not run — check before use.
```dart
// lib/config.dart
class Config {
  static const env = String.fromEnvironment('APP_ENV', defaultValue: 'dev');
  static const supabaseUrl = String.fromEnvironment('SUPABASE_URL');
  static const supabaseAnonKey = String.fromEnvironment('SUPABASE_ANON_KEY');
  static const rcAppleKey = String.fromEnvironment('RC_APPLE_KEY');
  static const rcGoogleKey = String.fromEnvironment('RC_GOOGLE_KEY');
  static const sentryDsn = String.fromEnvironment('SENTRY_DSN');
  static const posthogKey = String.fromEnvironment('POSTHOG_KEY');
  static bool get isProd => env == 'prod';
}
```

Run on a real phone: `flutter run --flavor dev --dart-define-from-file=env/dev.json`.

**Done when:** the dev flavor and prod flavor install side by side on your phone and hot reload works.

## Phase 2: core loop, offline (days 3–10)

Layout (feature-first, as in [[Mobile Frameworks]]):

Not run — check before use.
```text
lib/
├─ main.dart                  # Sentry, Supabase, Firebase init → ProviderScope → App
├─ app.dart                   # MaterialApp.router, theme, l10n
├─ config.dart
├─ router.dart                # go_router with auth/paywall redirects
├─ data/
│  ├─ db.dart                 # drift database + migrations
│  ├─ loadout_repository.dart # local writes + outbox
│  └─ sync_service.dart       # push outbox, pull by cursor
├─ features/
│  ├─ loadouts/  list_screen.dart, editor_screen.dart, loadouts_controller.dart
│  ├─ events/
│  ├─ paywall/
│  └─ settings/
└─ shared/   widgets/, theme.dart
```

drift database with an outbox table and explicit migrations:

Not run — check before use.
```dart
// lib/data/db.dart
import 'package:drift/drift.dart';
import 'package:drift_flutter/drift_flutter.dart';

part 'db.g.dart';   // generated: dart run build_runner build

class Loadouts extends Table {
  TextColumn get id => text()();                                   // client UUID
  TextColumn get game => text()();
  TextColumn get name => text()();
  TextColumn get items => text().withDefault(const Constant('[]'))();
  DateTimeColumn get updatedAt => dateTime().nullable()();
  DateTimeColumn get deletedAt => dateTime().nullable()();
  BoolColumn get dirty => boolean().withDefault(const Constant(true))();
  @override
  Set<Column> get primaryKey => {id};
}

class Outbox extends Table {
  IntColumn get seq => integer().autoIncrement()();
  TextColumn get op => text()();          // 'upsert' | 'delete'
  TextColumn get payload => text()();     // JSON
  IntColumn get attempts => integer().withDefault(const Constant(0))();
}

class SyncState extends Table {
  TextColumn get key => text()();
  TextColumn get value => text()();
  @override
  Set<Column> get primaryKey => {key};
}

@DriftDatabase(tables: [Loadouts, Outbox, SyncState])
class AppDb extends _$AppDb {
  AppDb() : super(driftDatabase(name: 'loadoutpal'));

  @override
  int get schemaVersion => 1;           // bump + add a step for every schema change

  @override
  MigrationStrategy get migration => MigrationStrategy(
        onCreate: (m) => m.createAll(),
        onUpgrade: (m, from, to) async {
          // if (from < 2) await m.addColumn(loadouts, loadouts.favourite);
        },
        beforeOpen: (details) async => customStatement('PRAGMA foreign_keys = ON'),
      );

  Future<void> wipe() => transaction(() async {      // used on sign-out
        await delete(loadouts).go();
        await delete(outbox).go();
        await delete(syncState).go();
      });
}
```

Repository with a transactional write + outbox entry and a reactive list:

Not run — check before use.
```dart
// lib/data/loadout_repository.dart
import 'dart:convert';
import 'package:drift/drift.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:uuid/uuid.dart';
import 'db.dart';

final dbProvider = Provider<AppDb>((ref) {
  final db = AppDb();
  ref.onDispose(db.close);
  return db;
});

final loadoutRepoProvider = Provider((ref) => LoadoutRepository(ref.watch(dbProvider)));

final loadoutsProvider = StreamProvider<List<Loadout>>(
  (ref) => ref.watch(loadoutRepoProvider).watchAll(),
);

class LoadoutRepository {
  LoadoutRepository(this._db);
  final AppDb _db;
  static const _uuid = Uuid();

  Stream<List<Loadout>> watchAll() => (_db.select(_db.loadouts)
        ..where((t) => t.deletedAt.isNull())
        ..orderBy([(t) => OrderingTerm.desc(t.updatedAt)]))
      .watch();

  Future<String> create(String game, String name) async {
    final id = _uuid.v4();
    final now = DateTime.now().toUtc();
    await _db.transaction(() async {
      await _db.into(_db.loadouts).insert(LoadoutsCompanion.insert(
            id: id, game: game, name: name, updatedAt: Value(now)));
      await _db.into(_db.outbox).insert(OutboxCompanion.insert(
            op: 'upsert',
            payload: jsonEncode({'id': id, 'game': game, 'name': name, 'items': '[]'})));
    });
    return id;
  }

  Future<void> softDelete(String id) => _db.transaction(() async {
        await (_db.update(_db.loadouts)..where((t) => t.id.equals(id))).write(
            LoadoutsCompanion(deletedAt: Value(DateTime.now().toUtc()), dirty: const Value(true)));
        await _db.into(_db.outbox).insert(
            OutboxCompanion.insert(op: 'delete', payload: jsonEncode({'id': id})));
      });
}
```

The push-outbox / pull-cursor sync logic is the same as in [[Offline-first and Sync]]; port the TypeScript `syncOnce()` to a `SyncService` class that reads `outbox` in `seq` order, upserts to Supabase, deletes sent rows, then pulls rows with `updated_at > cursor`.

**Done when:** create, edit and delete work in airplane mode and survive a restart. Define the **aha moment** ("saved a first loadout").

### The sync service in Dart (port of `syncOnce()`)

Not run — check before use. `supabase_flutter` query-builder names follow its v2-era API as generally known.

```dart
// lib/data/sync_service.dart
import 'dart:convert';
import 'package:drift/drift.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'db.dart';

class SyncService {
  SyncService(this._db, this._sb);
  final AppDb _db;
  final SupabaseClient _sb;
  bool _running = false;
  static const _overlap = Duration(seconds: 5);

  Future<void> sync() async {
    if (_running || _sb.auth.currentSession == null) return;   // single flight; signed-in only
    _running = true;
    try {
      await _push();
      await _pull();
    } finally {
      _running = false;
    }
  }

  Future<void> _push() async {
    final ops = await (_db.select(_db.outbox)..orderBy([(o) => OrderingTerm.asc(o.seq)])..limit(100)).get();
    for (final op in ops) {
      final p = jsonDecode(op.payload) as Map<String, dynamic>;
      try {
        if (op.op == 'delete') {
          await _sb.from('loadouts').update({'deleted_at': DateTime.now().toUtc().toIso8601String()}).eq('id', p['id']);
        } else {
          await _sb.from('loadouts').upsert(p);          // user_id defaults to auth.uid() server-side
        }
        await (_db.delete(_db.outbox)..where((o) => o.seq.equals(op.seq))).go();
      } catch (_) {
        await (_db.update(_db.outbox)..where((o) => o.seq.equals(op.seq)))
            .write(OutboxCompanion(attempts: Value(op.attempts + 1)));
        return;                                          // keep order; retry later with backoff
      }
    }
    // Clear dirty flags for rows with nothing left in the outbox
    await _db.customStatement(
      "UPDATE loadouts SET dirty = 0 WHERE dirty = 1 AND id NOT IN "
      "(SELECT json_extract(payload, '\$.id') FROM outbox)");
  }

  Future<void> _pull() async {
    final cursorRow = await (_db.select(_db.syncState)..where((s) => s.key.equals('loadouts_cursor'))).getSingleOrNull();
    final since = (cursorRow == null ? DateTime.fromMillisecondsSinceEpoch(0) : DateTime.parse(cursorRow.value))
        .subtract(_overlap).toUtc().toIso8601String();
    final rows = await _sb.from('loadouts')
        .select('id, game, name, items, updated_at, deleted_at')
        .gt('updated_at', since).order('updated_at').limit(500);
    if (rows.isEmpty) return;
    await _db.transaction(() async {
      for (final r in rows) {
        await _db.customStatement(
          'INSERT INTO loadouts (id, game, name, items, updated_at, deleted_at, dirty) VALUES (?, ?, ?, ?, ?, ?, 0) '
          'ON CONFLICT(id) DO UPDATE SET game = excluded.game, name = excluded.name, items = excluded.items, '
          'updated_at = excluded.updated_at, deleted_at = excluded.deleted_at, dirty = 0 WHERE loadouts.dirty = 0',
          [r['id'], r['game'], r['name'], r['items'] is String ? r['items'] : jsonEncode(r['items']),
           r['updated_at'], r['deleted_at']],
        );
      }
      await _db.into(_db.syncState).insertOnConflictUpdate(
          SyncStateCompanion.insert(key: 'loadouts_cursor', value: rows.last['updated_at'] as String));
    });
    if (rows.length == 500) await _pull();               // next page
  }
}
```

Note: drift stores `DateTimeColumn` values as Unix timestamps by default unless `store_date_time_values_as_text` is enabled in `build.yaml`; pick one representation and make the raw SQL above match it (**check** your drift options).

### Phase 2b: app shell polish (theme, tabs, states)

Not run — check before use. Uses Material 3 APIs as generally known; after the 3.50 package migration, import paths may change to the `material_ui` package.

```dart
// lib/app.dart — seeded Material 3 theme in light/dark, router with persistent tabs
final _seed = const Color(0xFF5B5BD6);

ThemeData _theme(Brightness b) {
  final scheme = ColorScheme.fromSeed(seedColor: _seed, brightness: b);
  return ThemeData(
    colorScheme: scheme,
    useMaterial3: true,
    visualDensity: VisualDensity.standard,
    cardTheme: CardThemeData(elevation: 0, color: scheme.surfaceContainerLow,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16))),
    pageTransitionsTheme: const PageTransitionsTheme(builders: {
      TargetPlatform.iOS: CupertinoPageTransitionsBuilder(),      // native-feeling back swipe on iOS
      TargetPlatform.android: PredictiveBackPageTransitionsBuilder(),
    }),
  );
}

// lib/router.dart — StatefulShellRoute keeps each tab's stack and scroll position
final router = GoRouter(routes: [
  StatefulShellRoute.indexedStack(
    builder: (context, state, shell) => Scaffold(
      body: shell,
      bottomNavigationBar: NavigationBar(
        selectedIndex: shell.currentIndex,
        onDestinationSelected: (i) => shell.goBranch(i, initialLocation: i == shell.currentIndex),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.inventory_2_outlined), label: 'Loadouts'),
          NavigationDestination(icon: Icon(Icons.event_outlined), label: 'Events'),
          NavigationDestination(icon: Icon(Icons.settings_outlined), label: 'Settings'),
        ],
      ),
    ),
    branches: [
      StatefulShellBranch(routes: [GoRoute(path: '/', builder: (_, __) => const LoadoutListScreen())]),
      StatefulShellBranch(routes: [GoRoute(path: '/events', builder: (_, __) => const EventsScreen())]),
      StatefulShellBranch(routes: [GoRoute(path: '/settings', builder: (_, __) => const SettingsScreen())]),
    ],
  ),
  GoRoute(path: '/loadout/:id', builder: (_, s) => LoadoutEditorScreen(id: s.pathParameters['id']!)),
  GoRoute(path: '/paywall', pageBuilder: (_, s) => MaterialPage(fullscreenDialog: true,
      child: PaywallScreen(placement: s.uri.queryParameters['placement'] ?? 'unknown'))),
]);
```

Every list screen renders all states from one `AsyncValue`: `loading` → skeleton rows of the final height, `error` → message + Retry, `data([])` → empty state with the one action that fills it, `data(rows)` → the list. Compare screens against [[Sleek Mobile App UI References]] and decide early whether iOS should get Cupertino-style controls (`Switch.adaptive`, `CupertinoSliverNavigationBar`) or a consistent branded Material look.

## What great looks like (Flutter release bar)

- [ ] `flutter analyze` clean with a strict `analysis_options.yaml` (e.g. `flutter_lints` or `very_good_analysis`), codegen up to date in CI.
- [ ] Release build profiled in `--profile` mode on a mid-range Android: cold start ≤ 2 s, no jank on the loadout list (DevTools frame chart).
- [ ] Light/dark themes from one seed; text scales to 200% without overflow warnings; `meetsGuideline` tests on key screens.
- [ ] Android predictive back and iOS edge-swipe back both work; `PopScope` used only where unsaved changes need a confirm.
- [ ] Offline create/edit/delete + restart passes; migration from every shipped `schemaVersion` tested.
- [ ] Purchases, restore, push tap routing (killed/background/foreground) and deep links tested on real devices.
- [ ] Obfuscated builds with symbols uploaded; Sentry shows readable Dart stacks.

## Common AI mistakes in Flutter app code

| Mistake | Fix |
|---|---|
| `setState` in big screens and global singletons for app state | Riverpod providers; small widgets |
| `Navigator.push` with widget instances everywhere | `go_router` paths so deep links, web URLs and tests work |
| `MediaQuery.of(context).textScaleFactor` | `MediaQuery.textScalerOf(context)` (since 3.16) |
| Calls `ref.read` in `build` to get reactive data | `ref.watch` in build, `ref.read` in callbacks |
| `FutureBuilder` creating the future inside `build` | Provider-held futures/streams |
| Hard-coded colours and `TextStyle(fontSize: 14)` per widget | `Theme.of(context).colorScheme` / `textTheme` |
| Forgets `const` constructors on static widgets | `const` where possible (fewer rebuilds) |
| Uses `shared_preferences` for tokens | `flutter_secure_storage` |
| Ignores the 3.50 `material_ui` migration notes when upgrading | Read the migration guide; upgrade at the start of a cycle |

## Phase 3: sign-in and sync (days 11–15)

1. Same Supabase migration as the Expo build: `loadouts` with `user_id uuid not null default auth.uid()`, RLS `to authenticated` using `(select auth.uid()) = user_id`, `touch_updated_at` trigger, soft deletes ([[Backend Services and Auth]]).
2. Initialise Supabase with secure session storage.
3. Sign in with Apple (native, via `sign_in_with_apple` → `signInWithIdToken`), Google, email magic link.
4. Run `sync()` on app resume, connectivity regained and after writes (debounced).
5. In-app **account deletion** calling a `delete-account` Edge Function; web deletion page for Play.
6. Sign-out wipes the local DB.

Not run — check before use.
```dart
// lib/main.dart
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:sentry_flutter/sentry_flutter.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'app.dart';
import 'config.dart';

class SecureSessionStorage extends LocalStorage {
  const SecureSessionStorage();
  static const _s = FlutterSecureStorage();
  static const _key = 'sb_session';
  @override Future<void> initialize() async {}
  @override Future<bool> hasAccessToken() async => (await _s.read(key: _key)) != null;
  @override Future<String?> accessToken() => _s.read(key: _key);
  @override Future<void> persistSession(String value) => _s.write(key: _key, value: value);
  @override Future<void> removePersistedSession() => _s.delete(key: _key);
}

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Firebase.initializeApp();          // FCM only; options from flutterfire configure
  await Supabase.initialize(
    url: Config.supabaseUrl,
    anonKey: Config.supabaseAnonKey,
    authOptions: const FlutterAuthClientOptions(localStorage: SecureSessionStorage()),
  );
  await SentryFlutter.init(
    (o) {
      o.dsn = Config.sentryDsn;
      o.environment = Config.env;
      o.sendDefaultPii = false;
      o.tracesSampleRate = Config.isProd ? 0.1 : 1.0;
    },
    appRunner: () => runApp(const ProviderScope(child: App())),
  );
}
```

The `LocalStorage` interface shape varies between `supabase_flutter` versions; check the current one. Sign in with Apple:

Not run — check before use.
```dart
// lib/features/auth/apple_sign_in.dart
import 'dart:convert';
import 'dart:math';
import 'package:crypto/crypto.dart';
import 'package:sign_in_with_apple/sign_in_with_apple.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

Future<void> signInWithApple() async {
  final rawNonce = List.generate(32, (_) => Random.secure().nextInt(256))
      .map((b) => b.toRadixString(16).padLeft(2, '0')).join();
  final hashed = sha256.convert(utf8.encode(rawNonce)).toString();
  final cred = await SignInWithApple.getAppleIDCredential(
    scopes: [AppleIDAuthorizationScopes.email, AppleIDAuthorizationScopes.fullName],
    nonce: hashed,
  );
  final idToken = cred.identityToken;
  if (idToken == null) throw const AuthException('No Apple identity token');
  await Supabase.instance.client.auth.signInWithIdToken(
    provider: OAuthProvider.apple, idToken: idToken, nonce: rawNonce);
}
```

(Add `crypto` with `flutter pub add crypto`.)

Router with an auth-aware redirect:

Not run — check before use.
```dart
// lib/router.dart
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

final routerProvider = Provider<GoRouter>((ref) {
  final auth = Supabase.instance.client.auth;
  return GoRouter(
    initialLocation: '/',
    refreshListenable: GoRouterRefreshStream(auth.onAuthStateChange),  // small helper: ChangeNotifier over a Stream
    redirect: (ctx, state) {
      final signedIn = auth.currentSession != null;
      final needsAuth = state.matchedLocation.startsWith('/account');
      if (needsAuth && !signedIn) return '/sign-in?from=${Uri.encodeComponent(state.uri.toString())}';
      return null;
    },
    routes: [
      GoRoute(path: '/', builder: (_, __) => const LoadoutListScreen()),
      GoRoute(path: '/loadout/:id', builder: (_, s) => LoadoutEditorScreen(id: s.pathParameters['id']!)),
      GoRoute(path: '/events', builder: (_, __) => const EventsScreen()),
      GoRoute(path: '/settings', builder: (_, __) => const SettingsScreen()),
      GoRoute(path: '/sign-in', builder: (_, s) => SignInScreen(from: s.uri.queryParameters['from'])),
      GoRoute(path: '/account', builder: (_, __) => const AccountScreen()),
    ],
  );
});
```

Local data is usable signed-out; sign-in only gates sync and Pro. **Done when:** a loadout made on phone A shows on phone B and a second test user can't read the first user's rows.

## Phase 4: paywall and purchases (days 16–20)

1. Products `pro_monthly`, `pro_annual` (group "Pro"), `pro_lifetime` (non-consumable) in both stores ([[In-app Purchases and Subscriptions]]).
2. RevenueCat entitlement `pro`, offering `default`.
3. Configure after sign-in with the Supabase user ID as the app user ID.
4. Webhook → `entitlements` table so the server enforces "free users sync at most 3 loadouts".
5. Paywall via RevenueCat Paywalls (`purchases_ui_flutter`) or your own screen with the same contents as the Expo build: outcome headline, 3 benefits, plan picker, trial line, Restore, Terms, Privacy, visible close.

Not run — check before use.
```dart
// lib/features/paywall/purchases.dart
import 'dart:io';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:purchases_flutter/purchases_flutter.dart';
import 'package:purchases_ui_flutter/purchases_ui_flutter.dart';
import '../../config.dart';

Future<void> initPurchases(String? userId) async {
  await Purchases.setLogLevel(Config.isProd ? LogLevel.warn : LogLevel.debug);
  final cfg = PurchasesConfiguration(Platform.isIOS ? Config.rcAppleKey : Config.rcGoogleKey)
    ..appUserID = userId;
  await Purchases.configure(cfg);
}

Future<void> onSignedIn(String userId) => Purchases.logIn(userId);
Future<void> onSignedOut() => Purchases.logOut();

final isProProvider = StreamProvider<bool>((ref) async* {
  final info = await Purchases.getCustomerInfo();
  yield info.entitlements.active.containsKey('pro');
  final controller = Stream<CustomerInfo>.multi((c) {
    void listener(CustomerInfo i) => c.add(i);
    Purchases.addCustomerInfoUpdateListener(listener);
    c.onCancel = () => Purchases.removeCustomerInfoUpdateListener(listener);
  });
  await for (final i in controller) {
    yield i.entitlements.active.containsKey('pro');
  }
});

/// Show the paywall only if the user isn't Pro. Returns true if they are Pro afterwards.
Future<bool> presentPaywall({String placement = 'feature_gate'}) async {
  final result = await RevenueCatUI.presentPaywallIfNeeded('pro');
  return result == PaywallResult.purchased || result == PaywallResult.restored ||
      result == PaywallResult.notPresented;
}
```

The Play Billing permission is merged into the manifest by the plugin. **Done when:** a sandbox purchase unlocks Pro on both devices, Restore works on a fresh install, and the server `entitlements` row updates.

## Phase 5: push and deep links (days 21–23)

- Firebase: `dart pub global activate flutterfire_cli` then `flutterfire configure` per flavor (separate Firebase apps for dev/prod bundle IDs). Upload the **APNs auth key** to Firebase Cloud Messaging settings.
- iOS: enable Push Notifications and Background Modes → Remote notifications in Xcode.
- Ask permission with a primer when the user taps "Remind me" (not at launch); create an Android channel "Event reminders" with `flutter_local_notifications`.
- Save the FCM token to a `push_tokens` table; your server sends via FCM HTTP v1 (service-account credentials stay on the server, see [[Push Notifications and Deep Links]]).

Not run — check before use.
```dart
// lib/features/events/push.dart
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:go_router/go_router.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

Future<bool> enableReminders() async {
  final fm = FirebaseMessaging.instance;
  final settings = await fm.requestPermission(alert: true, badge: true, sound: true);
  if (settings.authorizationStatus == AuthorizationStatus.denied) return false;
  final token = await fm.getToken();
  if (token != null) await _saveToken(token);
  fm.onTokenRefresh.listen(_saveToken);
  return true;
}

Future<void> _saveToken(String token) async {
  final user = Supabase.instance.client.auth.currentUser;
  if (user == null) return;
  await Supabase.instance.client.from('push_tokens').upsert({'token': token, 'platform': 'fcm'});
}

/// Route taps to an allow-listed path only (never navigate to arbitrary URLs from a payload).
void wireNotificationTaps(GoRouter router) {
  void handle(RemoteMessage m) {
    final id = m.data['eventId'];
    if (id is String && RegExp(r'^[0-9a-f-]{36}$').hasMatch(id)) router.go('/events?highlight=$id');
  }
  FirebaseMessaging.onMessageOpenedApp.listen(handle);
  FirebaseMessaging.instance.getInitialMessage().then((m) { if (m != null) handle(m); });
}
```

- Universal Links / App Links for `https://loadoutpal.app/loadout/<id>`: host `apple-app-site-association` and `assetlinks.json`, add Associated Domains (iOS) and an `autoVerify` intent filter (Android). go_router handles the incoming path; `app_links` gives you the URI if you need custom handling. Files in [[Push Notifications and Deep Links]].

## Phase 6: monitoring (day 24)

- **Sentry:** `sentry_flutter` initialised in `main()` above; wrap the router with `SentryNavigatorObserver`; upload **obfuscation symbols** from `--split-debug-info` with `sentry_dart_plugin` (`dart run sentry_dart_plugin`) in the release job, with `SENTRY_AUTH_TOKEN` from CI secrets.
- **PostHog:** `posthog_flutter` with a typed `track()` wrapper and the event schema from [[Analytics Crash Reporting and Experiments]]. Same funnel as Expo: `app_opened` → `onboarding_completed` → `aha_reached` → `paywall_viewed` → `trial_started`.
- No PII in events; identify by Supabase user ID only after sign-in.

## Phase 7: polish, tests and CI (days 25–30)

- [ ] `flutter analyze` clean with `very_good_analysis` (or `flutter_lints`).
- [ ] Unit tests for `SyncService` merge logic and entitlement rules; widget tests for paywall and empty/error states; drift tests with an in-memory database (`NativeDatabase.memory()`).
- [ ] Two `integration_test` (or Maestro) flows: "create a loadout offline", "open paywall and close it" ([[Mobile Testing in Depth]]).
- [ ] `meetsGuideline` accessibility tests and a VoiceOver/TalkBack pass; gen-l10n set up even if English-only ([[Mobile Accessibility and Localisation for Expo and Flutter]]).
- [ ] Release build on a cheap Android phone: check jank with the performance overlay and DevTools; Impeller is default on Android API 29+.
- [ ] Empty states, error states, offline banner (`connectivity_plus`).

CI with GitHub Actions for PRs, plus a release lane:

Not run — check before use.
```yaml
# .github/workflows/flutter-ci.yml
name: flutter-ci
on: [pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: subosito/flutter-action@v2         # community action
        with: { channel: stable, cache: true }
      - run: flutter pub get
      - run: dart run build_runner build --delete-conflicting-outputs
      - run: dart format --set-exit-if-changed lib test
      - run: flutter analyze
      - run: flutter test --coverage
  android-release-build:
    runs-on: ubuntu-latest
    needs: test
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-java@v4
        with: { distribution: temurin, java-version: 17 }
      - uses: subosito/flutter-action@v2
        with: { channel: stable, cache: true }
      - run: flutter pub get && dart run build_runner build --delete-conflicting-outputs
      - name: Write env file from secrets
        run: echo '${{ secrets.ENV_PROD_JSON }}' > env/prod.json
      - run: flutter build appbundle --flavor prod --release --obfuscate --split-debug-info=build/symbols --dart-define-from-file=env/prod.json
```

Upload signing (Android keystore, iOS certificates/profiles) lives in CI secrets or Codemagic's code-signing store; never in the repo. Codemagic's `codemagic.yaml` can do the iOS build on a cloud Mac and publish to TestFlight and Play in one workflow, which is the easiest route if you don't own a Mac.

## Phase 8: store release (days 30–45)

Not run — check before use.
```sh
# Android: AAB to the internal track
flutter build appbundle --flavor prod --release --obfuscate --split-debug-info=build/symbols \
  --dart-define-from-file=env/prod.json
cd android && bundle exec fastlane supply --aab ../build/app/outputs/bundle/prodRelease/app-prod-release.aab --track internal

# iOS: IPA to TestFlight
flutter build ipa --flavor prod --release --obfuscate --split-debug-info=build/symbols \
  --dart-define-from-file=env/prod.json --export-options-plist=ios/ExportOptions.plist
cd ios && bundle exec fastlane pilot upload --ipa ../build/ios/ipa/loadoutpal.ipa
```

fastlane needs an App Store Connect API key (`.p8`) and a Play service-account JSON, both from CI secrets. Store steps are identical to the Expo walkthrough:

iOS:
1. TestFlight internal → external group (Beta App Review).
2. Listing, screenshots (no prices in creatives, guideline 2.3.14), privacy policy URL.
3. App Privacy label: Supabase (account data), RevenueCat (purchases), Sentry (diagnostics), PostHog (usage), Firebase Messaging (device ID / push token).
4. Review notes with a demo account and how to reach Pro; manual release, phased release later.

Android:
1. Internal → **closed track with 12+ testers for 14 continuous days** (new personal accounts) → apply for production.
2. Data safety form with the web deletion link; content rating; target audience.
3. Target API 36; staged rollout 10% → 50% → 100%.
4. Upload `build/symbols` to Sentry and the native debug symbols to Play Console for readable ANRs.

**After launch:** Dart-only fixes can ship with **Shorebird** (`shorebird release android --flavor prod`, then `shorebird patch android`); it can't change native code, plugins' native parts or assets in the same way, and you must build releases through Shorebird for patches to apply. Anything native needs a new store build. Check Shorebird's current pricing and Apple-policy notes before relying on it (**unverified** for 2026-11).

## Time and cost summary

| Phase | Part-time days | Main risk (Flutter-specific) |
|---|---|---|
| 0–1 Setup + flavors | 2–3 | iOS flavor schemes misconfigured; Xcode signing |
| 2 Core loop | 8 | drift codegen friction; over-scoping |
| 3 Auth + sync | 5 | RLS mistakes; session storage |
| 4 Purchases | 5 | Store agreements not signed; testing on simulator only |
| 5 Push + links | 3 | APNs key not in Firebase; per-flavor Firebase config |
| 6 Monitoring | 1 | Obfuscated stacks without symbols |
| 7 Polish + CI | 6 | Release-only bugs, `material_ui` migration breakage |
| 8 Store | 7–15 | Play 14-day test, review rejections |

## Decision guide

| If… | Then… |
|---|---|
| No Mac | Codemagic (cloud Mac) for iOS builds and TestFlight upload |
| Simple local storage only | `shared_preferences` + JSON; switch to drift when you need queries or sync |
| Want relational offline + sync | drift + the outbox pattern here, or PowerSync for a managed sync engine ([[Offline-first and Sync]]) |
| Team prefers strict events/states | Bloc instead of Riverpod |
| Need web too | go_router URLs already work; test `flutter build web --wasm` early |
| Need hotfixes without review | Shorebird for Dart-only patches; keep native changes rare |
| Already know TypeScript and React | Reconsider [[Mobile App Build Walkthrough with Expo]] |

## Worked example

**Adapting the walkthrough to a phone remote for an example Windows audio-switcher tray tool, in Flutter** (no Supabase, LAN link to the Windows app, one $1.99 non-consumable). What changes, phase by phase:

| Phase | LoadoutPal | Audio-switcher remote |
|---|---|---|
| 2 Core loop | drift tables | Cached audio profiles from the PC in drift; source of truth is the PC |
| 3 Sign-in + sync | Supabase | **Pairing** by QR instead of accounts; token in `flutter_secure_storage` |
| 4 Purchases | Subscription + lifetime | One non-consumable `remote_pro`; also unlocked by desktop Pro over the LAN |
| 5 Push | FCM reminders | None in v1 |
| New | — | iOS Local Network permission string; Android cleartext exception for the LAN host if not using TLS |

**Step 1 — packages.**

Not run — check before use.

```sh
flutter pub add mobile_scanner web_socket_channel flutter_secure_storage purchases_flutter
```

**Step 2 — scan the pairing QR.** `mobile_scanner`'s `MobileScanner(onDetect: ...)` returns the raw string; accept only values starting with the app's pairing scheme and parse with `Uri.parse`, validating host (private IPv4 range), port (1024–65535) and code format. Store `{host, port, deviceId, token}` in secure storage.

**Step 3 — talk to the PC.**

Not run — check before use.

```dart
// lib/companion/lan_client.dart
import 'dart:convert';
import 'package:web_socket_channel/web_socket_channel.dart';

class LanClient {
  LanClient(this.host, this.port, this.deviceId, this.crypto);
  final String host;
  final int port;
  final String deviceId;
  final SessionCrypto crypto;          // wraps a vetted library (e.g. a libsodium binding); not hand-rolled
  WebSocketChannel? _ch;

  Stream<Map<String, dynamic>> connect() {
    _ch = WebSocketChannel.connect(Uri.parse('ws://$host:$port/ws?d=$deviceId'));
    return _ch!.stream
        .map((frame) => crypto.open(frame as String))              // null if the auth tag fails
        .where((plain) => plain != null)
        .map((plain) => jsonDecode(plain!) as Map<String, dynamic>)
        .where((m) => m['v'] == 3);                                // protocolVersion
  }

  void switchProfile(String name) => _ch?.sink.add(crypto.seal(jsonEncode(
        {'type': 'command', 'v': 3, 'name': 'switch_profile', 'arg': name})));

  Future<void> close() async => _ch?.sink.close();
}
```

The desktop side is the .NET `LanHost` in [[Cross-platform Companion Apps]]; both validate against the same JSON Schema (see [[Choosing an App Stack]]).

**Step 4 — reconnect on resume.** Listen to `AppLifecycleListener(onResume: ...)` and reconnect; show "Reconnecting…" rather than an error for the first 5 seconds.

**Step 5 — iOS strings.** Add `NSLocalNetworkUsageDescription` and `NSCameraUsageDescription` to `Info.plist` (and per-locale `InfoPlist.strings` if localised). Ask for the camera only on the pairing screen.

**Step 6 — build requirements.** iOS uploads have needed Xcode 26+ (iOS 26 SDK) since 2026-04-28, so the Xcode 27 Mac or Codemagic image here is fine; Android `targetSdk = 36` as in Phase 1.

**Step 7 — test.** Widget test the pairing parser with good and malicious QR strings; integration test "scan → paired → list profiles" against a fake WebSocket server in the test harness.

## Pitfalls
- **Skipping flavors** "until later". Separate bundle IDs, Firebase apps and Supabase projects are painful to retrofit.
- **Secrets in `--dart-define`.** They're compiled into the binary and readable. Only public keys there; real secrets on the server ([[App Security Basics]]).
- **Forgetting `build_runner`** in CI. drift/Riverpod codegen files go stale and builds fail; run it before analyze/test.
- **No migration step when bumping `schemaVersion`.** Installed apps crash on open. Write and test `onUpgrade` from every shipped version.
- **Obfuscating without uploading symbols.** Unreadable crashes. Keep `build/symbols` as a CI artifact and upload to Sentry.
- **Testing purchases only on the iOS simulator.** Use StoreKit config files for UI, then real-device sandbox before release.
- **Asking for push permission on launch.** Lower opt-in; ask from the "Remind me" button.
- **Navigating to any path in a notification payload.** Allow-list routes and validate IDs.
- **Upgrading Flutter the week of release.** 3.50's Material deprecation shows why: upgrade at the start of a cycle.
- **Sign-out without wiping drift tables.** Next user sees previous data.

## Checklist
- [ ] Flavors dev/prod with separate bundle IDs, Firebase apps and Supabase projects.
- [ ] `flutter analyze` clean; unit, widget and two integration flows green in CI.
- [ ] Core loop works offline; drift migrations tested from every shipped schema.
- [ ] RLS tested with a second user; account deletion works end to end.
- [ ] Purchases: buy, restore, refund, renewal tested in sandbox on real devices.
- [ ] Push primer, Android channel, token refresh saved, safe tap routing.
- [ ] Sentry symbols uploaded; PostHog funnel visible.
- [ ] Privacy policy, terms, support, web deletion page live.
- [ ] Listing, screenshots, privacy label, Data safety form done.
- [ ] Play closed test running with 12+ testers.

## Quick reference

| Task | Command |
|---|---|
| Run dev flavor | `flutter run --flavor dev --dart-define-from-file=env/dev.json` |
| Codegen | `dart run build_runner build --delete-conflicting-outputs` (or `watch`) |
| Tests | `flutter test`, `flutter test integration_test/ -d <id>` |
| Release AAB | `flutter build appbundle --flavor prod --obfuscate --split-debug-info=build/symbols` |
| Release IPA | `flutter build ipa --flavor prod --export-options-plist=ios/ExportOptions.plist` |
| Firebase config | `flutterfire configure` |
| Translations | `flutter gen-l10n` |
| Dart hotfix | `shorebird patch android` / `shorebird patch ios` |

## FAQ

**Do I need a Mac to build a Flutter iOS app?**
For local builds, yes (Xcode). Without one, use Codemagic or another cloud Mac service to build and upload to TestFlight.

**Riverpod or Bloc?**
Riverpod 3 for most solo projects (less boilerplate, works well with streams from drift). Bloc if you prefer strict events and states.

**drift or sqflite?**
drift for typed queries, reactive streams and migrations; sqflite for very small apps with a few raw queries.

**What does the Flutter 3.50 `material_ui` migration mean for a new app?**
Follow the current `flutter create` template and package changelogs; for existing apps, schedule the migration at the start of a release cycle, not before launch.

**Is Shorebird allowed by the App Store?**
Shorebird says Dart-only code push fits Apple's rules for interpreted code, but check its current policy notes and pricing; never use it to add features that bypass review.

**Can I share code with a .NET desktop app?**
Not directly; share the protocol (JSON Schema) and generate Dart and C# types, or hand-write matching classes tested against the same sample JSON.

**How do I keep secrets out of a Flutter build?**
Only public keys go in `--dart-define-from-file`; anything secret stays on the server. Values compiled into the app are readable.

**Is Flutter faster to ship than Expo?**
Similar for a developer fluent in either; Expo has cloud builds and OTA built in, Flutter has more consistent custom UI. Pick on skills; see [[Choosing an App Stack]].

**Should a Flutter app look Material on iOS?**
Either is acceptable to reviewers. A consistent branded look across platforms is Flutter's strength; if users expect a native iOS feel, use adaptive widgets and Cupertino transitions for navigation, switches and dialogs at minimum.

**How do I make tabs keep their scroll position?**
`StatefulShellRoute.indexedStack` in `go_router` (shown in Phase 2b) keeps one navigator per tab.

**Where do I find a ready project skeleton?**
[[Template - Flutter App]] in the AI Build Kit has the folder layout, lints and CI to start from.

## Unverified / changes fast
- Package versions resolved by `flutter pub add` on 2026-11-28 and their compatibility with Flutter 3.50's `material_ui` migration.
- `supabase_flutter` `LocalStorage` interface shape and `FlutterAuthClientOptions` field names in the current major.
- `purchases_ui_flutter` `PaywallResult` names and `presentPaywallIfNeeded` signature.
- Shorebird pricing, iOS policy stance and support for Flutter 3.50.
- Whether `flutter create` in 3.50 generates Kotlin DSL Gradle files with the exact flavor syntax above.
- `mobile_scanner` and `web_socket_channel` APIs in their current majors.
- Flutter 3.50 release date re-checked 2026-12-01 via search (listed as 2026-11-11; Dart 3.14 pairing from one docs page only).
- `PredictiveBackPageTransitionsBuilder`, `CardThemeData`, `surfaceContainerLow` names and the drift date-storage note are general knowledge; check against your Flutter and drift versions.

## Real-world references
- [[Reference Repos - Mobile Apps]] — open-source Flutter apps to read.
- [[Official Documentation Directory]] — Flutter, drift, Supabase and RevenueCat docs.
- [[Talks, Courses and Channels Worth Your Time]] — Flutter channels and talks.
- Flutter "What's new": https://docs.flutter.dev/release/whats-new
- Flutter flavors guide: https://docs.flutter.dev/deployment/flavors
- drift documentation: https://drift.simonbinder.eu/
- RevenueCat Flutter installation: https://www.revenuecat.com/docs/getting-started/installation/flutter

## Sources
- https://docs.flutter.dev/deployment/flavors — flavors on Android and iOS (from knowledge, not re-fetched 2026-11)
- https://docs.flutter.dev/deployment/obfuscate — `--obfuscate --split-debug-info` (from knowledge)
- https://drift.simonbinder.eu/ — drift tables, migrations, `drift_flutter` (from knowledge)
- https://supabase.com/docs/reference/dart/introduction — `supabase_flutter`, `signInWithIdToken` (from knowledge)
- https://www.revenuecat.com/docs/getting-started/installation/flutter — `purchases_flutter` and Paywalls (from knowledge)
- https://firebase.google.com/docs/cloud-messaging/flutter/client — FCM in Flutter (from knowledge)
- https://docs.sentry.io/platforms/dart/guides/flutter/ — `sentry_flutter`, symbol upload (from knowledge)
- https://docs.shorebird.dev/ — code push (from knowledge)
- https://support.google.com/googleplay/android-developer/answer/14151465 — 12 testers, 14 days (as cited in the Expo walkthrough, 2026-11)
- Flutter 3.50 facts come from [[Mobile Frameworks]] (checked there 2026-11-27).
- https://docs.flutter.dev/release/whats-new — Flutter 3.50 listed under 2026-11-11 (checked 2026-11-28)
- https://developer.apple.com/news/upcoming-requirements/ — Xcode 26 / iOS 26 SDK required since 2026-04-28 (2026-11-28)

## Related
- [[Sleek Mobile App UI References]] · [[Template - Flutter App]] · [[Design Systems and Tokens]]
- [[Mobile App Build Walkthrough with Expo]] · [[Mobile Frameworks]] · [[Choosing an App Stack]] · [[Offline-first and Sync]] · [[Backend Services and Auth]] · [[In-app Purchases and Subscriptions]] · [[Push Notifications and Deep Links]] · [[Analytics Crash Reporting and Experiments]] · [[Mobile Testing in Depth]] · [[Mobile Accessibility and Localisation for Expo and Flutter]] · [[Shipping to the App Stores]] · [[App Development MOC]]
