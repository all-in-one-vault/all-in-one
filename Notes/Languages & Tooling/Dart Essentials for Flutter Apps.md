---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [languages, dart, flutter, null-safety, patterns, async, isolates]
source: claude-chat
cssclasses: [sec-languages]
type: reference
summary: "The Dart language as a Flutter (and Dart CLI) developer needs it in late 2026: sound null safety, records and patterns, sealed classes and class modifiers, extension types, primary constructors (stable in Dart 3.13), async/await, Streams and isolates, JSON without and with codegen, lints and formatting, a C#/TypeScript/Kotlin translation table, and the mistakes AI assistants make most in Dart."
use-when: ["writing or reviewing Dart code for a Flutter app, package or CLI", "coming to Dart from C#, TypeScript or Kotlin and needing the equivalents", "modelling app state with sealed classes, records and switch expressions", "moving heavy work off the UI isolate", "deciding between hand-written JSON parsing, json_serializable and freezed"]
stack: [dart, flutter]
level: intermediate
---

# Dart Essentials for Flutter Apps

> [!summary] TL;DR
> - **Dart 3.x is null-safe, has records, patterns, sealed classes, class modifiers and extension types.** Write modern Dart: `sealed class` + exhaustive `switch` expressions for state, records for small multi-value returns, patterns to destructure JSON, `final` everywhere.
> - **Versions (checked 2026-12-01):** Dart 3.11 (2026-02-11, tooling only), 3.12 (2026-05-18, private named initializing formals; primary constructors as an experiment), **3.13 (2026-08-12, primary constructors stable)**, 3.14 (2026-11-11 alongside Flutter 3.50, per the vault's Flutter template; feature list not verified here). Set the SDK constraint in `pubspec.yaml` and let `dart fix` modernise code.
> - **Avoid `!` and `late` as escape hatches.** Each `!` is a possible runtime crash; prefer flow analysis, local variables, `?.`/`??`, or patterns (`if (x case final v?)`).
> - **The UI runs on one isolate.** `async` does not make CPU work parallel. Use `Isolate.run` (or Flutter's `compute`) for parsing big JSON, image work and crypto; keep the frame budget (16 ms at 60 Hz).
> - **After every `await` in a widget, check `mounted`** (or `context.mounted`) before using `BuildContext` or calling `setState`. The `use_build_context_synchronously` lint catches most cases.
> - **Lints and formatting are non-negotiable:** `package:flutter_lints`/`package:lints` recommended set (or stricter), `dart format` (tall style since 3.7), `dart analyze --fatal-infos` in CI.

## Use this note when

- An AI assistant or a new team member writes Dart and the code looks like Java from 2010 or TypeScript with semicolons.
- Modelling loading/data/error states, API responses, or form validation in a Flutter app.
- Building a small Dart CLI (`dart compile exe`) or a pure-Dart package shared between apps.
- **Read instead:** [[Template - Flutter App]] for a complete project skeleton (Riverpod 3, go_router, flavors), [[Mobile App Build Walkthrough with Flutter]] for a full app build, [[Mobile Frameworks]] for Flutter vs alternatives, [[Mobile Accessibility and Localisation for Expo and Flutter]] for accessibility and l10n, [[Kotlin Multiplatform Shared Modules in Practice]] for the Kotlin route.

## Version snapshot

| Version | Date | Notable for app code |
|---|---|---|
| 3.0 | 2023-05 | 100 % sound null safety; records; patterns; sealed/final/base/interface/mixin class modifiers |
| 3.3 | 2024-02 | Extension types (zero-cost wrappers) |
| 3.7 | 2025-02 | New "tall" formatter style; wildcard `_` variables (from memory) |
| 3.10 | 2025-11 | Dot shorthands (`.center` instead of `MainAxisAlignment.center`) (**unverified** version) |
| 3.11 | 2026-02-11 | No language changes; pub cache garbage collection command |
| 3.12 | 2026-05-18 | Private named initializing formals (`this._x` as a named parameter); primary constructors experimental |
| 3.13 | 2026-08-12 | **Primary constructors stable** |
| 3.14 | 2026-11-11 | Ships with Flutter 3.50 (date from the vault's Flutter template); details **unverified** |

Language features are gated by the **SDK lower bound** in `pubspec.yaml` (`environment: sdk: ^3.13.0`). A package with `^3.0.0` cannot use 3.13 syntax even on a 3.14 SDK.

## Translation table: C#, TypeScript, Kotlin → Dart

| Concept | C# | TypeScript | Kotlin | Dart |
|---|---|---|---|---|
| Immutable local | `var x = 1;` (readonly fields) | `const x = 1` | `val x = 1` | `final x = 1;` (`const` = compile-time constant) |
| Nullable | `string?` | `string \| null` | `String?` | `String?` |
| Null-coalescing | `??`, `?.` | `??`, `?.` | `?:`, `?.` | `??`, `?.`, `??=` |
| Non-null assertion | `!` | `!` | `!!` | `!` (throws at runtime) |
| Record / tuple | `(int, string)` | `[number, string]` | `Pair` / data class | `(int, String)`, `({int x, int y})` |
| Discriminated union | sealed records (C# 15 `union` on .NET 11) | union of object types | `sealed interface` | `sealed class` + subclasses |
| Exhaustive match | `switch` expression | `switch` + `never` check | `when` | `switch` expression / statement with patterns |
| Data class | `record` | object type | `data class` | class with `==`/`hashCode` (or primary constructor + package like `freezed`) |
| Extension methods | `static` extension | n/a | extension functions | `extension on T { ... }` |
| Newtype wrapper | `readonly record struct` | branded type | `@JvmInline value class` | `extension type UserId(String value)` |
| Async | `Task<T>`, `async/await` | `Promise<T>` | `suspend`, `Deferred` | `Future<T>`, `async/await` |
| Async sequence | `IAsyncEnumerable<T>` | async iterator | `Flow<T>` | `Stream<T>`, `async*`/`yield` |
| Threads | `Task.Run` | Worker | `Dispatchers.Default` | `Isolate.run` (no shared memory) |
| Interfaces | `interface` | `interface` | `interface` | every class is an implicit interface; `abstract interface class` to say so |
| Generics | reified | erased | erased (reified inline) | **reified** (`T` known at runtime) |
| String interpolation | `$"{x}"` | `` `${x}` `` | `"$x"` | `'$x'`, `'${a.b}'` |
| Package manager | NuGet | npm/pnpm | Gradle | `pub` (`dart pub add`) |

## Null safety without `!`

```dart
// Not run — check before use. Dart 3.13+.
class Profile {
  Profile({required this.name, this.bio});
  final String name;
  final String? bio;
}

String bioPreview(Profile? p) {
  // 1. Null-aware operators
  final bio = p?.bio ?? 'No bio yet';

  // 2. Promotion works on locals, not on fields of other objects
  final raw = p?.bio;
  if (raw != null && raw.length > 80) return '${raw.substring(0, 80)}…';

  // 3. if-case pattern: bind a non-null value
  if (p case Profile(bio: final b?)) return b;

  return bio;
}
```

Why fields do not promote: another piece of code could change a field between the check and the use (getters may be overridden). Copy to a local (`final b = widget.bio;`) and the check promotes. Private final fields **do** promote since Dart 3.2 (from memory).

**`late`** means "trust me, assigned before first read". Fine for fields initialised in `initState` that never change; dangerous elsewhere (a `LateInitializationError` replaces a compile error). Prefer constructor initialisation or nullable types with explicit handling.

## Records and patterns

```dart
// Not run — check before use.
// A record as a lightweight multi-return
(int wins, int losses) recordFor(List<bool> results) {
  var w = 0, l = 0;
  for (final r in results) { r ? w++ : l++; }
  return (w, l);
}

void main() {
  final (wins, losses) = recordFor([true, false, true]);   // destructuring
  print('$wins-$losses');

  // Named record fields
  ({double lat, double lon}) here = (lat: 51.5, lon: -0.12);
  print(here.lat);
}
```

### Parsing JSON with map patterns (no codegen)

```dart
// Not run — check before use.
import 'dart:convert';

final class Session {
  const Session({required this.id, required this.game, required this.avgFps, this.notes});
  final String id;
  final String game;
  final double avgFps;
  final String? notes;
}

sealed class ParseResult<T> { const ParseResult(); }
final class Parsed<T> extends ParseResult<T> { const Parsed(this.value); final T value; }
final class Invalid<T> extends ParseResult<T> { const Invalid(this.reason); final String reason; }

ParseResult<Session> parseSession(Object? json) => switch (json) {
      {
        'id': String id,
        'game': String game,
        'avgFps': num avgFps,          // ints and doubles both arrive as num
        'notes': String? notes,        // key present, value String or null
      } => Parsed(Session(id: id, game: game, avgFps: avgFps.toDouble(), notes: notes)),
      {'id': String id, 'game': String game, 'avgFps': num avgFps} =>
        Parsed(Session(id: id, game: game, avgFps: avgFps.toDouble())),   // notes key missing
      _ => Invalid('unexpected shape: ${json.runtimeType}'),
    };

List<Session> parseSessions(String body) {
  final decoded = jsonDecode(body);
  if (decoded is! List) return const [];
  return [
    for (final item in decoded)
      if (parseSession(item) case Parsed(:final value)) value,   // collection-if + pattern
  ];
}
```

Map patterns match if the listed keys exist with matching types; extra keys are ignored (good for forward compatibility). For 20+ models or deep nesting, generate code instead (below).

## Sealed classes for UI state

```dart
// Not run — check before use. Dart 3.13+ (primary constructors shown as an option).
sealed class LoadState<T> {
  const LoadState();
}

final class Loading<T> extends LoadState<T> {
  const Loading();
}

final class Loaded<T> extends LoadState<T> {
  const Loaded(this.data, {this.stale = false});
  final T data;
  final bool stale;          // showing cached data while refreshing
}

final class Failed<T> extends LoadState<T> {
  const Failed(this.message, {this.cached});
  final String message;
  final T? cached;
}

// Exhaustive: add a new subclass and every switch without it fails to compile.
String label(LoadState<List<Session>> s) => switch (s) {
      Loading() => 'Loading…',
      Loaded(data: [], stale: false) => 'No sessions yet',
      Loaded(:final data, :final stale) => '${data.length} sessions${stale ? ' (refreshing)' : ''}',
      Failed(:final message, cached: final c?) => '$message. Showing ${c.length} saved.',
      Failed(:final message) => message,
    };
```

In a widget, the same `switch` returns widgets. With Riverpod, `AsyncValue` already models loading/data/error; use `switch (asyncValue) { AsyncData(:final value) => ..., AsyncError(:final error) => ..., _ => spinner }` ([[Template - Flutter App]]).

### Class modifiers

| Modifier | Meaning | Use for |
|---|---|---|
| `sealed` | Subtypes only in this library; enables exhaustive switches | State and result hierarchies |
| `final` | Cannot be extended or implemented outside the library | Most concrete model classes |
| `base` | Can be extended, not implemented, outside the library | Base classes with invariants |
| `interface` | Can be implemented, not extended, outside the library | Contracts (`abstract interface class Repo`) |
| `mixin class` | Usable as both mixin and class | Rare |

Library = file (plus its `part` files). Keep a sealed hierarchy in one file.

### Primary constructors (Dart 3.13+)

Primary constructors put the constructor parameters in the class header and declare fields from them, cutting boilerplate for value classes. Shape (**unverified exact syntax**; check the Dart 3.13 language docs before using):

```dart
// Not run — check before use. Requires sdk: ^3.13.0.
class Point(final int x, final int y) {
  double get length => sqrt(x * x + y * y);
}
```

Until a codebase sets `sdk: ^3.13.0`, keep classic constructors. `dart fix --apply` may offer migrations (**unverified**).

### Extension types

```dart
// Not run — check before use. Zero-cost typed IDs: no wrapper object at runtime.
extension type const UserId(String value) {}
extension type const SessionId(String value) {}

void openSession(UserId user, SessionId session) { /* ... */ }

// openSession(SessionId('s1'), UserId('u1'));   // compile error: types differ
```

Use them for IDs, units (`Celsius(double)`) and validated strings. They are erased at runtime (`is UserId` checks the underlying type), so they are a compile-time aid, not a security boundary.

## Async, Streams and isolates

```dart
// Not run — check before use.
import 'dart:async';
import 'dart:convert';
import 'dart:isolate';
import 'package:http/http.dart' as http;

Future<List<Session>> fetchSessions(http.Client client, Uri url, {Duration timeout = const Duration(seconds: 15)}) async {
  final res = await client.get(url).timeout(timeout);           // TimeoutException on expiry
  if (res.statusCode != 200) throw HttpFailure(res.statusCode);
  // Big payload? Parse off the UI isolate.
  return res.bodyBytes.length > 200 * 1024
      ? Isolate.run(() => parseSessions(utf8.decode(res.bodyBytes)))
      : parseSessions(utf8.decode(res.bodyBytes));
}

final class HttpFailure implements Exception {
  const HttpFailure(this.status);
  final int status;
  @override
  String toString() => 'HttpFailure($status)';
}

// A Stream that polls with backoff and stops when the listener cancels.
Stream<int> onlinePlayers(Future<int> Function() fetch) async* {
  var delay = const Duration(seconds: 5);
  while (true) {
    try {
      yield await fetch();
      delay = const Duration(seconds: 5);
    } on Exception {
      delay = delay * 2 > const Duration(minutes: 2) ? const Duration(minutes: 2) : delay * 2;
    }
    await Future<void>.delayed(delay);
  }
}
```

Rules:
- **`async` ≠ parallel.** `await` yields to the event loop; CPU work still blocks frames. `Isolate.run` copies arguments and results between isolates (or transfers some types), so pass compact data.
- **Do not forget futures.** An un-awaited future's error goes to the zone's error handler, often unseen. The `unawaited_futures` and `discarded_futures` lints catch it; use `unawaited(...)` from `dart:async` when intentional.
- **Cancel subscriptions** in `dispose()` (`StreamSubscription.cancel()`); controllers you create must be closed.
- **`Future.wait`** for parallel IO; add `eagerError: true` to fail fast.
- **Timers** (`Timer.periodic`) are cancelled in `dispose()`; background schedules on mobile go through WorkManager/BGTaskScheduler plugins ([[Background Work on iOS and Android]]).

### BuildContext across async gaps

```dart
// Not run — check before use.
Future<void> _save() async {
  final messenger = ScaffoldMessenger.of(context);   // capture before await
  try {
    await repo.save(form);
    if (!mounted) return;                            // State.mounted (or context.mounted in builders)
    Navigator.of(context).pop();
  } on Exception catch (e) {
    messenger.showSnackBar(SnackBar(content: Text('Could not save: $e')));
  }
}
```

## JSON: by hand, `json_serializable`, or `freezed`

| Approach | Good for | Cost |
|---|---|---|
| Map patterns (above) | < ~15 models, flat shapes, forward-compatible parsing | Hand-written, but readable and fast |
| `json_serializable` + `build_runner` | Many models, nested, renamed keys | Generated `*.g.dart`, build step |
| `freezed` | Immutable models with `copyWith`, unions, equality, JSON | Heavier codegen; check its support for primary constructors/macros (**unverified**) |
| OpenAPI-generated client | Your own API with a spec | See [[Code Generation - Source Generators, Schemas and API Clients]] |

Codegen workflow: `dart run build_runner build --delete-conflicting-outputs` (or `watch`), commit or ignore `*.g.dart`/`*.freezed.dart` consistently, and exclude them from analysis (`analyzer: exclude: ["**/*.g.dart", "**/*.freezed.dart"]`). Dart's experimental **macros** project was stopped in early 2025 (from memory), so code generation via `build_runner` remains the path.

## Errors

- **`Exception`** for expected, recoverable conditions (network, parse); **`Error`** for programmer bugs (`StateError`, `ArgumentError`). Do not catch `Error` in normal code.
- `catch (e)` without `on` catches everything including `Error`s; prefer `on Exception catch (e)` or specific types.
- For expected failures in domain code, return a sealed result type (`ParseResult` above) instead of throwing; see [[Error Handling Result Types and Resilience]].
- In Flutter, set `FlutterError.onError` and `PlatformDispatcher.instance.onError` to forward to crash reporting ([[Analytics Crash Reporting and Experiments]]).

## Collections and immutability

```dart
// Not run — check before use.
final scores = [3, 9, 4];                         // growable list
final top = [...scores]..sort((a, b) => b.compareTo(a));
final evens = [for (final s in scores) if (s.isEven) s];
final byId = {for (final s in sessions) s.id: s}; // map comprehension
final names = sessions.map((s) => s.game).toSet();

const defaults = ['Low', 'Medium', 'High'];       // deeply immutable, canonicalised
final view = List.unmodifiable(scores);           // runtime-unmodifiable copy
```

- `final` list: the variable cannot be reassigned; the list can still be mutated. Expose `List<T>` from models as `List.unmodifiable` or `UnmodifiableListView`, or use `IList` from `fast_immutable_collections` (**unverified** current maintenance).
- `==` on lists compares identity. Use `listEquals` (Flutter foundation) or `DeepCollectionEquality` from `package:collection`.
- `const` constructors on widgets and models let Flutter skip rebuilds; the `prefer_const_constructors` lint finds them.

## Tooling

| Task | Command |
|---|---|
| Create package / CLI | `dart create -t package my_pkg`, `dart create -t console my_cli` |
| Add dependency | `dart pub add http`, `dart pub add --dev test` (`flutter pub add` in Flutter apps) |
| Outdated / upgrade | `dart pub outdated`, `dart pub upgrade --major-versions` |
| Analyze | `dart analyze --fatal-infos` / `flutter analyze` |
| Auto-fix lints and migrations | `dart fix --dry-run`, `dart fix --apply` |
| Format | `dart format .` (CI: `dart format --output=none --set-exit-if-changed .`) |
| Test | `dart test` / `flutter test`, coverage with `--coverage` |
| Compile CLI | `dart compile exe bin/main.dart -o build/tool` (native, per OS) |
| Codegen | `dart run build_runner build --delete-conflicting-outputs` |
| DevTools | `dart devtools` / Flutter DevTools from the IDE ([[Debugging Techniques]], [[Profiling CPU and Memory]]) |

`analysis_options.yaml` worth starting from:

```yaml
# Not run — check before use.
include: package:flutter_lints/flutter.yaml   # or package:lints/recommended.yaml for pure Dart

analyzer:
  language:
    strict-casts: true
    strict-inference: true
    strict-raw-types: true
  exclude:
    - "**/*.g.dart"
    - "**/*.freezed.dart"
  errors:
    unawaited_futures: error
    use_build_context_synchronously: error

linter:
  rules:
    - unawaited_futures
    - discarded_futures
    - prefer_final_locals
    - prefer_const_constructors
    - avoid_dynamic_calls
    - cancel_subscriptions
    - close_sinks
    - always_declare_return_types
    - only_throw_errors
```

## Decision guide

| Situation | Do this |
|---|---|
| Model loading/data/error | `sealed class` + exhaustive `switch`, or Riverpod `AsyncValue` |
| Return two values | Record `(a, b)` or named record |
| Wrap an ID or unit | `extension type` |
| Small JSON surface | Map patterns |
| Many JSON models | `json_serializable` (or `freezed` for unions + `copyWith`) |
| Your own API with OpenAPI | Generated client |
| Heavy CPU work | `Isolate.run` |
| Repeated background IO | `Stream` with cancellation; platform schedulers for background |
| Value classes, SDK ≥ 3.13 | Primary constructors |
| Pure-Dart logic shared by app and CLI | Separate package in a pub workspace (`workspace:` in root `pubspec.yaml`, Dart 3.6+, from memory) |

## What great looks like

- [ ] SDK lower bound set deliberately; `dart fix` applied after bumps.
- [ ] No unexplained `!` or `late`; nullable data handled with patterns or `??`.
- [ ] State and results modelled as sealed hierarchies with exhaustive switches.
- [ ] `dynamic` appears only at JSON boundaries and is parsed immediately into typed models.
- [ ] No un-awaited futures without `unawaited`; subscriptions, controllers and timers disposed.
- [ ] `mounted` checked after every `await` in widgets.
- [ ] CPU-heavy work in isolates; frame times checked in DevTools.
- [ ] Lints strict, format and analyze enforced in CI, generated files excluded.

## Worked example

### Flutter companion app: from `dynamic` maps to typed, sealed state

**Context.** A Flutter companion app for a PC game-stats tool ([[Mobile Companion Apps Build Guide]]) passed `Map<String, dynamic>` from the HTTP layer straight into widgets, used `bool isLoading`, `String? error`, `List? data` in each screen, and crashed with `Null check operator used on a null value` reports from `data!.length`.

**Before (simplified):**

```dart
// Not run — illustrative anti-pattern.
bool isLoading = true;
String? error;
List? data;

Future<void> load() async {
  final res = await http.get(url);
  setState(() {
    data = jsonDecode(res.body)['sessions'];
    isLoading = false;
  });
}

Widget build(BuildContext context) =>
    isLoading ? const CircularProgressIndicator() : Text('${data!.length} sessions: ${data![0]['game']}');
```

Problems: `setState` after dispose when the user navigates away mid-request; `data!` crashes when the API returns `{"sessions": null}`; no error path; parsing on the UI isolate for large histories.

**After:**
1. `Session` model + `parseSessions` with map patterns; unknown keys ignored, missing optional keys handled.
2. `LoadState<List<Session>>` sealed hierarchy; screens `switch` over it.
3. Repository returns `Loaded(cached, stale: true)` immediately from local storage, then refreshes ([[Offline-first and Sync]]).
4. Parsing via `Isolate.run` for bodies over 200 KB.
5. Lints `use_build_context_synchronously` and `unawaited_futures` as errors; CI runs `flutter analyze --fatal-infos`.
6. Unit tests for `parseSessions` with real API fixtures, including `null`, missing keys, extra keys and numbers as ints.

**Result.** Null-check crashes disappeared from crash reports; new states (a "rate limited" banner) were added by extending the sealed class and fixing the compile errors the exhaustive switches produced.

### Dart CLI: a release-notes tool compiled to a single binary

**Context.** A team shipping a Flutter app and a Roblox game wanted one small tool to turn conventional commits into release notes for both stores and a Discord announcement. Dart was chosen so the Flutter developers could maintain it, and `dart compile exe` produces a single native binary per OS for CI.

```dart
// bin/relnotes.dart — Not run — check before use.
import 'dart:convert';
import 'dart:io';

sealed class Change { const Change(this.summary); final String summary; }
final class Feature extends Change { const Feature(super.summary); }
final class Fix extends Change { const Fix(super.summary); }
final class Other extends Change { const Other(super.summary); }

final _conventional = RegExp(r'^(feat|fix|perf|refactor|docs|chore)(\([\w-]+\))?(!)?:\s+(.+)$');

Change classify(String subject) => switch (_conventional.firstMatch(subject)) {
      RegExpMatch m when m[1] == 'feat' => Feature(m[4]!),
      RegExpMatch m when m[1] == 'fix' || m[1] == 'perf' => Fix(m[4]!),
      RegExpMatch m => Other(m[4]!),
      null => Other(subject),
    };

Future<int> main(List<String> args) async {
  if (args.length != 1) {
    stderr.writeln('usage: relnotes <from-tag>');
    return 64;                                             // EX_USAGE
  }
  final result = await Process.run('git', ['log', '--format=%s', '${args.single}..HEAD']);
  if (result.exitCode != 0) {
    stderr.writeln(result.stderr);
    return result.exitCode;
  }
  final changes = const LineSplitter().convert(result.stdout as String).where((l) => l.isNotEmpty).map(classify).toList();
  final features = [for (final c in changes) if (c is Feature) c.summary];
  final fixes = [for (final c in changes) if (c is Fix) c.summary];

  final out = StringBuffer()
    ..writeln(features.isEmpty ? '' : "What's new:")
    ..writeAll(features.map((f) => '• $f\n'))
    ..writeln(fixes.isEmpty ? '' : 'Fixes:')
    ..writeAll(fixes.map((f) => '• $f\n'));
  final text = out.toString().trim();
  if (text.length > 500) stderr.writeln('warning: ${text.length} chars; some store fields have limits');
  stdout.writeln(text);
  return 0;
}
```

CI compiles it on Windows, macOS and Linux runners (`dart compile exe` cannot cross-compile to another OS as of the last check, **unverified** for Dart 3.14) and attaches binaries to a release. Store character limits differ by store; check [[Versioning, Changelogs and Release Notes]] and [[Shipping to the App Stores]].

## Telling an AI agent

```markdown
## Dart rules
- SDK constraint is in pubspec.yaml; use only language features it allows (check before using primary constructors: needs ^3.13.0).
- No `!` or `late` without a comment explaining why it cannot fail. Prefer patterns, `??`, locals for promotion.
- Model state/results with sealed classes and exhaustive switch expressions; no isLoading/error/data trios.
- Parse JSON at the boundary into typed models (map patterns or json_serializable). No dynamic in widgets.
- After any await in a State method: `if (!mounted) return;` before using context or setState.
- Await or explicitly `unawaited(...)` every Future. Cancel subscriptions, close controllers, cancel timers in dispose.
- CPU-heavy work (big JSON, images, crypto) runs in Isolate.run.
- Run `dart format`, `flutter analyze --fatal-infos` and tests before finishing. Never edit *.g.dart / *.freezed.dart.
```

### Common AI mistakes

| Mistake | Effect | Fix |
|---|---|---|
| `data!` / `widget.user!.name` everywhere | Runtime null crashes | Patterns, `??`, locals |
| `late` for values that may never be set | `LateInitializationError` | Nullable + explicit handling, or constructor init |
| `Map<String, dynamic>` passed to widgets | Typos become runtime errors | Typed models at the boundary |
| `bool isLoading; String? error; List? items` | Impossible combinations | Sealed state |
| `setState` after `await` without `mounted` | "setState() called after dispose()" | Check `mounted` |
| Heavy `jsonDecode` on the UI isolate | Jank | `Isolate.run` |
| Fire-and-forget futures | Lost errors | `await` or `unawaited` |
| `catch (e)` around everything | Swallows programmer errors | `on Exception catch (e)` / specific types |
| Pre-null-safety syntax (`@required`, `new`) from old tutorials | Analyzer errors / noise | Modern syntax, `required` keyword |
| Uses primary constructors with `sdk: ^3.6.0` | Compile error | Raise the SDK bound or use classic constructors |
| `==` between lists expecting value equality | Always false for different instances | `listEquals` / `DeepCollectionEquality` |

## FAQ

**Is Dart only for Flutter?**
Mostly in practice, but Dart CLIs (`dart compile exe`), servers (Shelf, Dart Frog, Serverpod) and shared pure-Dart packages are common in Flutter teams. For a standalone CLI with no Flutter team, Go or Rust usually fit better ([[Go for Tools and CLIs]]).

**Records or classes?**
Records for short-lived, local groupings (function returns, map keys). Classes for anything with behaviour, invariants, or that crosses module boundaries.

**How do I get `copyWith` without codegen?**
Write it by hand for small classes, or use `freezed`. Primary constructors reduce field boilerplate but do not generate `copyWith` (**unverified** whether 3.14 adds anything here).

**Are Dart generics like Java's?**
No: Dart generics are reified, so `list is List<int>` works at runtime. Covariance of generics is unsound in places (a `List<Object>` variable can hold a `List<int>`, and adding a `String` throws at runtime).

**What about Dart on the web?**
Flutter web compiles to JS or Wasm (dart2wasm); pure Dart web apps exist but are niche. See [[Web and Desktop Frameworks]] for Flutter's desktop and web targets.

**Are Dart macros coming back?**
The macros experiment was discontinued (announced early 2025, from memory); improvements to `build_runner` and language features like primary constructors replaced much of the motivation.

## Pitfalls

- **Bang and `late` overuse.**
- **`dynamic` leaking from JSON into the app.**
- **Boolean state trios instead of sealed state.**
- **Context and `setState` after async gaps.**
- **UI-isolate CPU work.**
- **Undisposed streams, controllers and timers.**
- **SDK constraint too low for the syntax used**, or too high for users' toolchains in a published package.
- **Generated files edited or analysed.**

## Checklist

- [ ] SDK constraint and Flutter version pinned (FVM or CI setup).
- [ ] Strict analyzer options and lints; CI fails on infos.
- [ ] Typed models at JSON boundaries; tests with real fixtures.
- [ ] Sealed state + exhaustive switches.
- [ ] `mounted` checks; disposals in `dispose()`.
- [ ] Isolates for heavy work.
- [ ] `dart format` clean.

## Quick reference

| Syntax | Meaning |
|---|---|
| `final x = ...;` / `const x = ...;` | Single assignment / compile-time constant |
| `String?`, `x?.y`, `x ?? d`, `x ??= d` | Nullable and null-aware operators |
| `(int, String)`, `({int a})` | Positional / named record types |
| `final (a, b) = rec;` | Destructuring |
| `switch (v) { Pattern() => ... }` | Switch expression with patterns |
| `if (json case {'id': String id}) ...` | If-case pattern |
| `sealed class S {}` | Closed hierarchy, exhaustive switches |
| `extension type Id(String v) {}` | Zero-cost wrapper type |
| `extension X on T { ... }` | Extension methods |
| `Future<T> f() async { await ...; }` | Async function |
| `Stream<T> s() async* { yield ...; }` | Async generator |
| `Isolate.run(() => work())` | Run on a background isolate |
| `unawaited(f())` | Intentional fire-and-forget |
| `[for (x in xs) if (c) x]` | Collection for/if |

## Unverified / changes fast

- Dart 3.14 feature list (date 2026-11-11 from the vault's Flutter template, not independently confirmed here).
- Exact primary constructor syntax and `dart fix` migrations for it; 3.12 private named initializing formals semantics beyond the announcement summary.
- Dot shorthands version (3.10), wildcard variables (3.7), private field promotion (3.2), pub workspaces (3.6), macros discontinuation date: from memory.
- `dart compile exe` cross-compilation support in current SDKs.
- `fast_immutable_collections` and `freezed` compatibility with the newest language features.

## Real-world references

- [[Reference Repos - Mobile Apps]]: open-source Flutter apps to read.
- [[Reading Other People's Code]]: entry points for Flutter projects.
- Dart language tour: https://dart.dev/language
- Patterns: https://dart.dev/language/patterns · Class modifiers: https://dart.dev/language/class-modifiers
- Effective Dart: https://dart.dev/effective-dart

## Sources

- https://dart.dev/guides/whats-new and https://dart.dev/blog/announcing-dart-3-13: Dart 3.11 (2026-02-11, no language changes), 3.12 (2026-05-18, private named initializing formals, primary constructors experimental), 3.13 (2026-08-12, primary constructors stable), a 3.14 announcement exists (search result summaries), checked 2026-12-01.
- https://dart.cn/blog/announcing-dart-3-12 and https://dart.cn/blog/announcing-dart-3-11: mirrors of the announcements (search results), checked 2026-12-01.
- [[Template - Flutter App]]: Flutter 3.50 / Dart 3.14 released 2026-11-11 (vault note, verified there).
- https://dart.dev/tools/linter-rules: lint names, from memory.
- https://api.dart.dev/stable/dart-isolate/Isolate/run.html: `Isolate.run`, from memory.

## Related

- [[Template - Flutter App]] · [[Mobile App Build Walkthrough with Flutter]]
- [[Mobile Frameworks]] · [[Kotlin Multiplatform Shared Modules in Practice]]
- [[TypeScript Essentials for Apps]] · [[Modern CSharp Cheat Sheet]]: the same ideas in other languages
- [[Code Generation - Source Generators, Schemas and API Clients]]: `build_runner` and API clients
- [[App State Management and Unidirectional Data Flow]]: state design behind sealed states
- [[Test Runners per Language Compared]] · [[Language Picker for App Makers]]
- [[Languages & Tooling MOC]]
