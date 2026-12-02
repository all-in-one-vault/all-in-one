# Flutter App starter

Flutter 3.50 app with Riverpod 3 (no codegen), go_router, flavors, l10n, secure token storage, repository + widget tests and CI.

- **Template note:** [[Template - Flutter App]] (source of truth; the files here are its code blocks extracted as-is)
- **Stack:** flutter, dart, riverpod, go_router, http, flutter_secure_storage, gen-l10n, github-actions
- **Check status:** Not built (2026-12-02)
- **Index:** [[Starters Index]]

## Prerequisites

- Flutter 3.50 / Dart 3.14
- Android Studio (Android SDK) and/or Xcode

## Start here

This folder is not a complete project on its own. Follow **SETUP.md** first: it runs the scaffold command and then copies these files over the generated project.

## Setup, run and test (from the note)

Copied from the template note. Where the note says to scaffold a project and paste files, this folder already holds those files.

### Create the project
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

### Commands
#### Run and test

Not run — check before use.
```powershell
flutter run --flavor dev --dart-define-from-file=env/dev.json
flutter run --flavor prod --dart-define-from-file=env/prod.json --release   # check release-only bugs
dart format lib test
flutter analyze
flutter test
flutter gen-l10n            # manual regenerate after editing .arb (pub get / run also do it)
```

#### Ship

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

## Build status

**This folder:** Not built 2026-12-02: Flutter is not installed on this machine. YAML/JSON files parse. The note marks every block "Not run".

**The note's own check:** Not built by the note: every block is marked "Not run — check before use" (versions checked against docs on 2026-11-28).

Details of the note's build check (dates, versions, what changed) are in [[Template - Flutter App]]; read its "Unverified / changes fast" section before relying on versions.

## Added or changed when making this folder

- `SETUP.md`: the scaffold commands from the note and how to copy these files over the generated project.
- `.gitignore` (the note does not give one).
- `android/app/build.gradle.kts.additions`: the note's block to merge into the `android { }` block that `flutter create` generates (it is not a whole file).

## Not included

- Everything `flutter create` generates (android/, ios/, AndroidManifest.xml), see SETUP.md

## Files

```text
.github/workflows/ci.yml
.gitignore
README.md
SETUP.md
analysis_options.yaml
android/app/build.gradle.kts.additions
env/dev.json
env/prod.json
l10n.yaml
lib/app.dart
lib/config/env.dart
lib/core/api_client.dart
lib/core/providers.dart
lib/core/token_store.dart
lib/features/auth/auth_controller.dart
lib/features/auth/sign_in_screen.dart
lib/features/posts/post.dart
lib/features/posts/post_detail_screen.dart
lib/features/posts/posts_providers.dart
lib/features/posts/posts_repository.dart
lib/features/posts/posts_screen.dart
lib/features/settings/settings_screen.dart
lib/l10n/app_en.arb
lib/l10n/app_es.arb
lib/main.dart
lib/router/app_router.dart
lib/router/home_shell.dart
pubspec.yaml
test/posts_repository_test.dart
test/posts_screen_test.dart
```
