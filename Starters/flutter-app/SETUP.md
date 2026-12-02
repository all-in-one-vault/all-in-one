# Setup: Flutter App

This starter holds only the files written out in [[Template - Flutter App]]. The rest of the project comes from the scaffold tool.

Run `flutter create` (below), then copy every file from this starter into the generated project. `android/app/build.gradle.kts.additions` is not a whole file: merge its imports into the top of the generated `android/app/build.gradle.kts` and its blocks into the `android { }` block, then set `android:label="@string/app_name"` in `android/app/src/main/AndroidManifest.xml`.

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
