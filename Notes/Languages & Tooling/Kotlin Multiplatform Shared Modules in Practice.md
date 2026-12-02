---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [languages, kotlin, kmp, multiplatform, ios, android, swift, compose]
source: claude-chat
cssclasses: [sec-languages]
type: guide
summary: "Building a Kotlin Multiplatform shared module for Android, iOS and desktop in late 2026: what to share, source-set layout, Gradle setup, Ktor + kotlinx.serialization + SQLDelight/Room, expect/actual vs interfaces, exposing coroutines and Flow to Swift (Objective-C export, SKIE, Swift export Alpha), shipping to Xcode via direct integration or SwiftPM, tests and CI, with worked examples for a gaming companion app and an offline habit tracker."
use-when: ["sharing business logic, networking and storage between an Android app and an iOS app", "deciding between Kotlin Multiplatform, Flutter, React Native and two native apps", "laying out a KMP project's modules and source sets", "making Kotlin suspend functions and Flows pleasant to call from Swift", "adding Compose Multiplatform shared UI or a desktop target to an existing KMP module"]
stack: [kotlin, kmp, gradle, swift, swiftui, android, compose, ktor, sqldelight]
level: intermediate
---

# Kotlin Multiplatform Shared Modules in Practice

> [!summary] TL;DR
> - **Kotlin Multiplatform (KMP) shares code, not necessarily UI.** The default is a `shared` module (models, API client, storage, validation, view-model logic) used by a native **Jetpack Compose** Android app and a native **SwiftUI** iOS app. **Compose Multiplatform** can share UI too; use it when the UI is mostly custom and parity matters more than platform feel.
> - **Status as checked 2026-12-01:** KMP itself has been stable since November 2023. **Kotlin 2.4.0** is current (JetBrains announcement in June 2026; the docs page lists 2026-07-14), with Swift package dependencies in Gradle, a new default concurrent-marking GC on Native, iOS 15 as the default minimum, and a minimum AGP of 8.5.2. **Compose Multiplatform 1.10.0** shipped in January 2026. **Swift export is still Alpha**: Objective-C export remains the production path.
> - **Swift friction is the main cost.** Suspend functions, `Flow`, sealed classes, generics and default arguments map poorly through Objective-C headers. Use **SKIE** (or KMP-NativeCoroutines) to get Swift `async`, `AsyncSequence` and exhaustive enums today; plan to move to Swift export when it reaches Beta/Stable.
> - **Prefer interfaces + dependency injection over `expect`/`actual`** for anything bigger than a function or two. Keep platform code thin.
> - **Ship to iOS** by direct Xcode integration (`embedAndSignAppleFrameworkForXcode`) in a monorepo, or as an XCFramework published as a Swift package when the iOS team works in a separate repo. Move off CocoaPods.
> - **CI needs a macOS runner** for iOS builds and `iosSimulatorArm64Test`; run `commonTest` and Android tests on Linux.

## Use this note when

- A product has (or will have) both Android and iOS apps with the same rules, API and offline storage.
- A desktop or web product needs a phone companion, and the team already writes Kotlin for Android.
- Someone asks an AI to "add iOS support" to an Android app.
- **Read instead:** [[Kotlin and Swift for Companion Apps]] for Kotlin and Swift language basics and fully separate native apps, [[Mobile Frameworks]] and [[Cross-platform Companion Apps]] for the Flutter/React Native/KMP decision at product level, [[Mobile Companion Apps Build Guide]] for companion-app product features, [[Template - Flutter App]] and [[Template - Expo Mobile App]] if a non-Kotlin stack wins, [[Testing Mobile Companion Apps]] for device testing.

## Where KMP fits

| Option | Shares | UI feel | Team skills | Choose when |
|---|---|---|---|---|
| Two native apps | Nothing (maybe an OpenAPI client) | Best | Kotlin + Swift | Small apps, platform-heavy features, separate teams |
| **KMP + native UI** | Models, networking, storage, rules, view-model state | Native (Compose / SwiftUI) | Kotlin (+ Swift for UI) | Logic-heavy apps, offline sync, an existing Android codebase |
| **KMP + Compose Multiplatform** | Logic and most UI | Custom, same on all platforms (native-feeling controls are partly available on iOS) | Kotlin | Custom-styled apps, games-adjacent tools, internal apps, desktop + mobile from one UI |
| Flutter | Logic and UI (Dart) | Custom, consistent | Dart | Single team, design-led UI, fast iteration ([[Dart Essentials for Flutter Apps]]) |
| React Native / Expo | Logic and UI (TS) | Native components | TypeScript | Web team, OTA updates ([[Mobile App Build Walkthrough with Expo]]) |

KMP's strength is **incremental adoption**: start by sharing one API client and its models inside an existing pair of native apps, grow from there, and never rewrite UI unless it pays.

## Status snapshot (checked 2026-12-01)

| Item | Status | Source |
|---|---|---|
| Kotlin Multiplatform | Stable since 2023-11 | JetBrains blog |
| Kotlin | 2.4.0 (blog 2026-06; docs "What's new" lists 2026-07-14) | kotlinlang.org whatsnew24 |
| Kotlin 2.4 Native | Concurrent-marking GC default (`kotlin.native.binary.gc=pmcs` to revert); LLVM 21; Xcode 26.4 support | whatsnew24 |
| Apple minimums (2.4 defaults) | iOS/tvOS 15.0, macOS 12.0, watchOS 8.0 | whatsnew24 |
| Gradle / AGP | Gradle 7.6.3–9.5.0 fully compatible; minimum AGP 8.5.2 | whatsnew24 |
| Swift package dependencies from Gradle | New in 2.4 (`swiftPMDependencies { }`), with a CocoaPods → SwiftPM migration guide | whatsnew24 |
| Swift export | **Alpha** in 2.4: `suspend` → Swift `async`, `Flow` → `AsyncSequence` (default on) | whatsnew24 |
| Compose Multiplatform | 1.10.0 (2026-01): common `@Preview`, Navigation 3 on non-Android targets, Compose Hot Reload bundled; 1.11 in beta with native iOS text input | JetBrains blog, kotlinlang docs |
| Compose Multiplatform for iOS | Stable since 1.8.0 (2025-05, from memory) | **unverified** date |
| JetBrains Swift IDE support in the KMP plugin | A 2026-10 JetBrains blog post title announces it is being **discontinued**; details not readable on 2026-12-01 (HTTP 403). Expect to edit Swift in Xcode | **unverified** details |

## Project layout

```text
my-app/
├─ gradle/libs.versions.toml          # one version catalog for everything
├─ settings.gradle.kts
├─ shared/                            # the KMP module
│  ├─ build.gradle.kts
│  └─ src/
│     ├─ commonMain/kotlin/…          # 80–95 % of shared code
│     ├─ commonTest/kotlin/…
│     ├─ androidMain/kotlin/…         # actuals, Android drivers
│     ├─ iosMain/kotlin/…             # actuals, Darwin drivers (shared by all iOS targets)
│     ├─ iosTest/kotlin/…
│     └─ jvmMain/kotlin/…             # optional desktop target
├─ androidApp/                        # Jetpack Compose app, depends on :shared
├─ iosApp/                            # Xcode project (SwiftUI), links Shared.framework
└─ desktopApp/                        # optional Compose Desktop app
```

- The **default hierarchy template** creates intermediate source sets (`iosMain`, `appleMain`, `nativeMain`) automatically from the targets you declare. Do not hand-wire `dependsOn` unless you need a custom grouping.
- Split `shared` into several modules (`:core:model`, `:core:network`, `:feature:sync`) once it passes ~20k lines or build times hurt. **Only one module should be exported to iOS** as a framework (an "umbrella" module that `export`s the others), because each exported framework carries its own copy of the Kotlin runtime and types do not match across frameworks.

## Gradle setup

Not run — check before use. Plugin IDs and the Android KMP library plugin DSL change between AGP versions; **check the current Android "KMP library plugin" docs** before copying.

```toml
# gradle/libs.versions.toml (versions illustrative — check each before use)
[versions]
kotlin = "2.4.0"
agp = "8.13.0"                 # unverified: any AGP >= 8.5.2 that matches your Android Studio
coroutines = "1.10.2"          # unverified
serialization = "1.9.0"        # unverified
ktor = "3.3.0"                 # unverified
sqldelight = "2.1.0"           # unverified
skie = "0.10.6"                # unverified

[libraries]
kotlinx-coroutines-core = { module = "org.jetbrains.kotlinx:kotlinx-coroutines-core", version.ref = "coroutines" }
kotlinx-coroutines-test = { module = "org.jetbrains.kotlinx:kotlinx-coroutines-test", version.ref = "coroutines" }
kotlinx-serialization-json = { module = "org.jetbrains.kotlinx:kotlinx-serialization-json", version.ref = "serialization" }
ktor-client-core = { module = "io.ktor:ktor-client-core", version.ref = "ktor" }
ktor-client-content-negotiation = { module = "io.ktor:ktor-client-content-negotiation", version.ref = "ktor" }
ktor-serialization-json = { module = "io.ktor:ktor-serialization-kotlinx-json", version.ref = "ktor" }
ktor-client-okhttp = { module = "io.ktor:ktor-client-okhttp", version.ref = "ktor" }
ktor-client-darwin = { module = "io.ktor:ktor-client-darwin", version.ref = "ktor" }
ktor-client-mock = { module = "io.ktor:ktor-client-mock", version.ref = "ktor" }
sqldelight-android = { module = "app.cash.sqldelight:android-driver", version.ref = "sqldelight" }
sqldelight-native = { module = "app.cash.sqldelight:native-driver", version.ref = "sqldelight" }
sqldelight-coroutines = { module = "app.cash.sqldelight:coroutines-extensions", version.ref = "sqldelight" }

[plugins]
kotlin-multiplatform = { id = "org.jetbrains.kotlin.multiplatform", version.ref = "kotlin" }
kotlin-serialization = { id = "org.jetbrains.kotlin.plugin.serialization", version.ref = "kotlin" }
android-kmp-library = { id = "com.android.kotlin.multiplatform.library", version.ref = "agp" }
sqldelight = { id = "app.cash.sqldelight", version.ref = "sqldelight" }
skie = { id = "co.touchlab.skie", version.ref = "skie" }
```

```kotlin
// shared/build.gradle.kts — Not run — check before use.
plugins {
    alias(libs.plugins.kotlin.multiplatform)
    alias(libs.plugins.kotlin.serialization)
    alias(libs.plugins.android.kmp.library)
    alias(libs.plugins.sqldelight)
    alias(libs.plugins.skie)
}

kotlin {
    androidLibrary {                                  // Android KMP library plugin DSL (AGP 8.x+)
        namespace = "com.example.shared"
        compileSdk = 36
        minSdk = 26
    }

    listOf(iosArm64(), iosSimulatorArm64()).forEach { target ->
        target.binaries.framework {
            baseName = "Shared"
            isStatic = true                           // static frameworks avoid dyld cost and duplicate-runtime surprises
        }
    }

    jvm("desktop")                                     // optional

    sourceSets {
        commonMain.dependencies {
            implementation(libs.kotlinx.coroutines.core)
            implementation(libs.kotlinx.serialization.json)
            implementation(libs.ktor.client.core)
            implementation(libs.ktor.client.content.negotiation)
            implementation(libs.ktor.serialization.json)
            implementation(libs.sqldelight.coroutines)
        }
        commonTest.dependencies {
            implementation(kotlin("test"))
            implementation(libs.kotlinx.coroutines.test)
            implementation(libs.ktor.client.mock)
        }
        androidMain.dependencies {
            implementation(libs.ktor.client.okhttp)
            implementation(libs.sqldelight.android)
        }
        iosMain.dependencies {
            implementation(libs.ktor.client.darwin)
            implementation(libs.sqldelight.native)
        }
    }

    compilerOptions {
        freeCompilerArgs.add("-Xexpect-actual-classes")   // only if you use expect/actual classes
    }
}

sqldelight {
    databases {
        create("AppDatabase") {
            packageName.set("com.example.shared.db")
            schemaOutputDirectory.set(file("src/commonMain/sqldelight/databases"))
            verifyMigrations.set(true)
        }
    }
}
```

Intel Macs need `iosX64()` too; with iOS 15 as the default minimum and Apple Silicon on all supported Macs, many projects drop it (**check** your CI runners and team machines).

## What to share, layer by layer

| Layer | Share? | Library choices (2026) | Notes |
|---|---|---|---|
| Models, validation, business rules | Yes | Plain Kotlin, `kotlinx-datetime` | The highest-value code to share |
| Serialization | Yes | `kotlinx.serialization` | Generate DTOs from OpenAPI if the API is yours ([[Code Generation - Source Generators, Schemas and API Clients]]) |
| HTTP | Yes | **Ktor client** with `OkHttp` (Android) and `Darwin` (iOS) engines | Auth refresh, retries and error mapping once |
| Local database | Yes | **SQLDelight** (SQL-first, typed queries) or **Room** (KMP support since Room 2.7, **unverified** current version) | SQLDelight `verifyMigrations` + `.sqm` files pair with [[Local Data Migration and Versioned Formats]] |
| Key-value settings | Yes | `multiplatform-settings`, AndroidX DataStore (KMP) | Secrets go to Keychain/Keystore via platform code, not settings |
| Secrets | **Platform** | Keychain (iOS), Android Keystore / EncryptedFile | Thin `SecretStore` interface in common, implementations per platform |
| View-model state | Yes (often) | AndroidX `lifecycle-viewmodel` (KMP), or plain classes exposing `StateFlow` | Keep it UI-framework-agnostic: state + intents |
| Navigation | Usually platform | Compose Navigation / SwiftUI `NavigationStack`; Navigation 3 for Compose MP | Do not force shared navigation on native UIs |
| UI | Platform, or Compose MP | Compose (Android), SwiftUI (iOS), or Compose Multiplatform | See decision guide |
| DI | Yes, lightly | Manual constructor wiring, Koin, or kotlin-inject | Manual wiring is fine under ~30 classes |
| Logging / crash | Common facade + platform sinks | Kermit, Napier; Crashlytics/Sentry via platform SDKs | Kotlin/Native crash symbolication needs dSYMs uploaded |
| Push, billing, camera, widgets, Health | Platform | Native SDKs | Expose results to shared code via interfaces |

## expect/actual vs interfaces

```kotlin
// commonMain — Not run — check before use.
package com.example.shared.platform

// Small, stable, stateless: expect/actual function is fine.
expect fun platformName(): String

// Anything with state, dependencies or several methods: an interface, injected.
interface SecretStore {
    suspend fun put(key: String, value: ByteArray)
    suspend fun get(key: String): ByteArray?
    suspend fun delete(key: String)
}
```

```kotlin
// androidMain
package com.example.shared.platform
actual fun platformName(): String = "Android ${android.os.Build.VERSION.SDK_INT}"
```

```kotlin
// iosMain
package com.example.shared.platform
import platform.UIKit.UIDevice
actual fun platformName(): String = UIDevice.currentDevice.systemName() + " " + UIDevice.currentDevice.systemVersion
```

The Android and iOS `SecretStore` implementations live in each app (or in platform source sets) and are passed in when the shared graph is built. Benefits: tests use an in-memory `SecretStore`; Swift can implement a Kotlin interface (exported as an Objective-C protocol) directly with Keychain code; no `expect class` beta flag.

## Shared code example: repository + view-model state

Not run — check before use.

```kotlin
// commonMain/kotlin/com/example/shared/stats/StatsApi.kt
package com.example.shared.stats

import io.ktor.client.HttpClient
import io.ktor.client.call.body
import io.ktor.client.plugins.HttpRequestRetry
import io.ktor.client.plugins.HttpTimeout
import io.ktor.client.plugins.contentnegotiation.ContentNegotiation
import io.ktor.client.plugins.defaultRequest
import io.ktor.client.request.get
import io.ktor.client.request.header
import io.ktor.client.statement.HttpResponse
import io.ktor.serialization.kotlinx.json.json
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

@Serializable
data class SessionStatsDto(val id: String, val game: String, val avgFps: Double, val p1LowFps: Double, val startedAtEpochMs: Long)

sealed interface ApiResult<out T> {
    data class Ok<T>(val value: T) : ApiResult<T>
    data class HttpError(val status: Int) : ApiResult<Nothing>
    data class NetworkError(val message: String) : ApiResult<Nothing>
}

fun createHttpClient(baseUrl: String, tokenProvider: suspend () -> String?, engine: HttpClient = HttpClient()): HttpClient =
    engine.config {
        install(ContentNegotiation) { json(Json { ignoreUnknownKeys = true; explicitNulls = false }) }
        install(HttpTimeout) { requestTimeoutMillis = 15_000 }
        install(HttpRequestRetry) { retryOnServerErrors(maxRetries = 2); exponentialDelay() }
        defaultRequest { url(baseUrl) }
        expectSuccess = false
    }

class StatsApi(private val http: HttpClient, private val tokenProvider: suspend () -> String?) {
    suspend fun recentSessions(): ApiResult<List<SessionStatsDto>> = try {
        val res: HttpResponse = http.get("v1/sessions/recent") {
            tokenProvider()?.let { header("Authorization", "Bearer $it") }
        }
        if (res.status.value in 200..299) ApiResult.Ok(res.body()) else ApiResult.HttpError(res.status.value)
    } catch (e: Exception) {
        if (e is kotlinx.coroutines.CancellationException) throw e      // never swallow cancellation
        ApiResult.NetworkError(e.message ?: "network error")
    }
}
```

```kotlin
// commonMain/kotlin/com/example/shared/stats/StatsViewModel.kt
package com.example.shared.stats

import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class StatsUiState(
    val loading: Boolean = false,
    val sessions: List<SessionRow> = emptyList(),
    val error: String? = null,
)

data class SessionRow(val id: String, val title: String, val subtitle: String)

/** UI-framework-agnostic: Android collects with collectAsStateWithLifecycle, iOS observes via SKIE/AsyncSequence. */
class StatsViewModel(private val api: StatsApi) {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private val _state = MutableStateFlow(StatsUiState())
    val state: StateFlow<StatsUiState> = _state.asStateFlow()

    fun refresh() {
        _state.update { it.copy(loading = true, error = null) }
        scope.launch {
            when (val r = api.recentSessions()) {
                is ApiResult.Ok -> _state.update {
                    StatsUiState(sessions = r.value.map { s ->
                        SessionRow(s.id, s.game, "avg ${s.avgFps.toInt()} fps · 1% low ${s.p1LowFps.toInt()}")
                    })
                }
                is ApiResult.HttpError -> _state.update { it.copy(loading = false, error = "Server error ${r.status}") }
                is ApiResult.NetworkError -> _state.update { it.copy(loading = false, error = "Offline. Showing saved data.") }
            }
        }
    }

    fun clear() = scope.cancel()
}
```

`Dispatchers.Main` on iOS requires the main run loop; it works in an app, but plain `commonTest` on iOS needs `Dispatchers.setMain(StandardTestDispatcher())` from `kotlinx-coroutines-test`. If you use AndroidX `ViewModel` (KMP), replace the manual scope with `viewModelScope`.

## Swift interop: what crosses well

Through the default **Objective-C export**:

| Kotlin | Seen in Swift as | Fix |
|---|---|---|
| `class`, `interface` | Class, protocol | Fine |
| `data class` | Class with `copy`/`equals` methods | Fine; no Swift struct semantics |
| `sealed interface` / `sealed class` | Class hierarchy; `switch` not exhaustive | **SKIE** generates exhaustive Swift enums (`onEnum(of:)`) |
| `enum class` | Class with static instances | SKIE → real Swift enum |
| `suspend fun` | `async` function or completion handler (Objective-C export supports this since Kotlin 1.x; cancellation does **not** propagate) | SKIE adds cancellation support; Swift export Alpha maps to `async` natively |
| `Flow<T>` / `StateFlow<T>` | Opaque `Kotlinx_coroutines_coreFlow` | SKIE → `AsyncSequence`; KMP-NativeCoroutines; Swift export Alpha (2.4) → `AsyncSequence` |
| Generics on classes | Kept (lightweight generics) | Generics on interfaces/functions are erased |
| Default arguments | Not available; all parameters required | Add overloads, or SKIE default-arguments (opt-in) |
| Top-level functions | `FileNameKt.function()` | Put API on objects/classes with good names |
| `Int`, `Long`, `Boolean` | `Int32`, `Int64`, `Bool`; nullable primitives as `KotlinInt?` boxes | Avoid nullable primitives in exported APIs |
| Exceptions | Crash unless declared with `@Throws` | `@Throws(CancellationException::class, IOException::class)` or return result types |

Rules for an iOS-friendly API surface:
1. **Design a façade** in `iosMain` or `commonMain` that the Swift app uses; hide internal types with `internal`.
2. **Return results, not exceptions**, across the boundary (`ApiResult` above).
3. **Avoid nullable primitives, deep generics and top-level functions** in exported APIs.
4. **Name things for Swift** (`@ObjCName("StatsViewModel", swiftName = "StatsViewModel")` where helpful, **unverified** exact annotation parameters).

### SwiftUI consumer with SKIE

Not run — check before use. Assumes SKIE is applied, so `StateFlow` is an `AsyncSequence` and suspend functions are `async` with cancellation.

```swift
// iosApp/Stats/StatsScreen.swift
import SwiftUI
import Shared

@MainActor
final class StatsModel: ObservableObject {
    @Published private(set) var state = StatsUiState(loading: false, sessions: [], error: nil)
    private let vm: StatsViewModel
    private var task: Task<Void, Never>?

    init(vm: StatsViewModel) { self.vm = vm }

    func start() {
        task = Task { [weak self] in
            guard let self else { return }
            for await s in vm.state {              // SKIE: StateFlow -> AsyncSequence
                self.state = s
            }
        }
        vm.refresh()
    }

    func stop() { task?.cancel(); vm.clear() }
}

struct StatsScreen: View {
    @StateObject var model: StatsModel

    var body: some View {
        List(model.state.sessions, id: \.id) { row in
            VStack(alignment: .leading) {
                Text(row.title).font(.headline)
                Text(row.subtitle).font(.subheadline).foregroundStyle(.secondary)
            }
        }
        .overlay { if model.state.loading { ProgressView() } }
        .overlay(alignment: .bottom) {
            if let error = model.state.error { Text(error).padding().background(.thinMaterial).clipShape(Capsule()) }
        }
        .refreshable { model.start() }
        .task { model.start() }
        .onDisappear { model.stop() }
    }
}
```

The Android side collects `vm.state` with `collectAsStateWithLifecycle()` in Compose; the same `StatsUiState` drives both UIs.

### Swift export (Alpha) in Kotlin 2.4

Swift export generates Swift-native APIs directly instead of Objective-C headers. In 2.4 it exports `suspend` functions as Swift `async` and `Flow` as `AsyncSequence` (on by default). It is **Alpha**: breaking changes expected, not all features covered. Try it in a branch; keep SKIE or Objective-C export for production until JetBrains announces Beta/Stable. Check https://kotlinlang.org/docs/native-swift-export.html for the switch and current limits.

## Shipping the framework to Xcode

| Method | How | Choose when |
|---|---|---|
| **Direct integration** | Xcode "Run Script" build phase: `./gradlew :shared:embedAndSignAppleFrameworkForXcode`; framework search paths point to Gradle output | Monorepo, one team, simplest setup (the KMP wizard default) |
| **XCFramework + Swift package** | `assembleSharedReleaseXCFramework` (or `XCFramework` task), zip, publish with a `Package.swift` (binary target with checksum); KMMBridge automates it (**unverified** current maintenance) | Separate iOS repo or team; iOS devs should not need a JDK |
| CocoaPods | `kotlin("native.cocoapods")` plugin | Legacy; CocoaPods trunk is read-only from late 2026 (**unverified**); Kotlin 2.4 docs include a migration guide to Swift packages |
| Swift packages **into** Kotlin | Kotlin 2.4 `swiftPMDependencies { swiftPackage(...) }` | Shared iOS code needs an Apple-platform SDK (Firebase etc.) |

Direct integration notes:
- Xcode's build phase needs `JAVA_HOME`; set it in the script or the scheme, or builds fail only on machines without a shell profile.
- Disable Xcode's "User Script Sandboxing" for that phase (or the Gradle call cannot write outside the sandbox) (**unverified** default in current Xcode).
- Debug builds for simulator use `iosSimulatorArm64`; release builds `iosArm64`.

## Testing and CI

| Test kind | Where | Command |
|---|---|---|
| Shared unit tests (all targets) | `commonTest` | `./gradlew :shared:allTests` |
| Fast loop on JVM/Android host | `commonTest` run on JVM | `./gradlew :shared:testAndroidHostTest` / `:shared:desktopTest` (task names depend on plugin, **check** `./gradlew tasks`) |
| iOS simulator tests | `commonTest` + `iosTest` | `./gradlew :shared:iosSimulatorArm64Test` (macOS only) |
| Ktor client tests | `MockEngine` in `commonTest` | as above |
| Flow tests | Turbine (`app.cash.turbine`) | as above |
| SQLDelight migrations | `verifyMigrations = true`, `.sqm` files | `./gradlew :shared:verifySqlDelightMigration` (**unverified** task name) |
| UI tests | Compose UI tests / XCUITest | per platform ([[Testing Mobile Companion Apps]]) |

```kotlin
// commonTest — Not run — check before use.
import io.ktor.client.HttpClient
import io.ktor.client.engine.mock.MockEngine
import io.ktor.client.engine.mock.respond
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpStatusCode
import io.ktor.http.headersOf
import kotlinx.coroutines.test.runTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs

class StatsApiTest {
    private fun clientReturning(status: HttpStatusCode, body: String) = createHttpClient(
        baseUrl = "https://api.example.test/",
        tokenProvider = { "test-token" },
        engine = HttpClient(MockEngine { respond(body, status, headersOf(HttpHeaders.ContentType, "application/json")) }),
    )

    @Test fun parses_sessions_and_ignores_unknown_fields() = runTest {
        val json = """[{"id":"s1","game":"Orb Rush","avgFps":143.2,"p1LowFps":97.0,"startedAtEpochMs":1,"newField":true}]"""
        val api = StatsApi(clientReturning(HttpStatusCode.OK, json)) { "test-token" }
        val r = api.recentSessions()
        assertIs<ApiResult.Ok<List<SessionStatsDto>>>(r)
        assertEquals("Orb Rush", r.value.single().game)
    }

    @Test fun maps_500_to_http_error() = runTest {
        val api = StatsApi(clientReturning(HttpStatusCode.InternalServerError, "{}")) { null }
        assertEquals(ApiResult.HttpError(500), api.recentSessions())
    }
}
```

CI layout (GitHub Actions): a Linux job runs `:shared:desktopTest`/Android host tests and Android builds; a `macos-latest` job runs `iosSimulatorArm64Test` and builds the iOS app with `xcodebuild`. macOS minutes cost several times Linux minutes on GitHub-hosted runners, so run the macOS job on PRs touching `shared/` or `iosApp/` and nightly otherwise. Cache `~/.gradle` and `~/.konan`. More in [[Test Runners per Language Compared]] and [[Git and GitHub Workflow for a Solo Dev]].

## Decision guide

| Situation | Do this |
|---|---|
| Existing Android app, new iOS app planned | Extract `shared` (models + API + storage) from the Android code; SwiftUI on iOS |
| Two existing native apps, duplicated logic | Start with one shared feature (API client); grow per feature |
| Custom-styled UI, small team, desktop too | Compose Multiplatform for UI |
| Heavy platform UI (widgets, Live Activities, watch) | Native UI; share logic only |
| iOS team in a separate repo | XCFramework via Swift package |
| Need suspend/Flow in Swift today | SKIE (or KMP-NativeCoroutines); evaluate Swift export in a branch |
| Platform API needed from shared code | Interface in common + platform implementation injected |
| Tiny function differs per platform | `expect fun` / `actual fun` |
| Team has no Kotlin experience | Consider Flutter or React Native instead ([[Mobile Frameworks]]) |

## What great looks like

- [ ] One exported umbrella framework; shared code split into internal modules when large.
- [ ] Common code has no platform types; platform needs come through small interfaces.
- [ ] Exported API is a deliberate façade: result types, no nullable primitives, Swift-friendly names.
- [ ] Coroutines and Flows reach Swift as `async`/`AsyncSequence` with cancellation (SKIE or Swift export).
- [ ] Database schema versioned with verified migrations.
- [ ] `commonTest` covers API mapping, rules and view-model state; iOS tests run in CI on macOS.
- [ ] iOS developers can build without guessing (`JAVA_HOME`, Gradle wrapper, or a prebuilt XCFramework).
- [ ] Version catalog pins Kotlin, Compose MP, AGP, Ktor, SQLDelight, SKIE together; upgrades happen together.

## Worked example

### Gaming companion app: sharing the API client and stats logic

**Context.** A Windows FPS/telemetry tray utility ([[FPS Counter and Frametime Capture with PresentMon]]) uploads session summaries to a small backend. A phone companion shows recent sessions, per-game averages and alerts when temperatures spiked. An Android app existed (Compose); iOS was requested by users.

**Plan.**
1. Create `shared` with `StatsApi`, DTOs, `StatsRules` (what counts as a "spike", rolling averages) and `StatsViewModel`. Move these out of the Android app; the Android app now depends on `:shared`.
2. SQLDelight cache of the last 200 sessions so both apps open instantly offline.
3. Auth tokens stored via a `SecretStore` interface: Android Keystore implementation in `androidApp`, Keychain implementation written in Swift in `iosApp` conforming to the exported protocol.
4. SKIE for `StateFlow` → `AsyncSequence` and exhaustive `ApiResult` in Swift.
5. SwiftUI screens mirroring the Compose ones, but with iOS conventions (pull-to-refresh, `NavigationStack`, SF Symbols).
6. Push notifications for spikes handled by each platform's push SDK; payload parsing shared (`SpikeAlert.parse(json)`).

**Numbers to watch.** The release `Shared.framework` added a few MB to the iOS app (**illustrative**, measure with the App Store size report); link time for release builds was the slowest CI step (Kotlin 2.4's reduced devirtualization memory helped on 16 GB runners, per JetBrains' note).

**What went wrong and the fixes.**
- Swift code `switch`ed on `ApiResult` without exhaustiveness before SKIE; a new `RateLimited` case silently fell into `default`. SKIE's `onEnum(of:)` made the compiler catch it.
- A `suspend fun` threw `IOException` into Swift without `@Throws`, crashing the app. Fix: result types at the boundary and a lint check (Detekt rule or review checklist) that exported suspend functions return results.
- Timestamps were `Long` epoch ms in DTOs and `Date` in Swift; a shared `formatSessionTime(epochMs, locale)` function returned display strings instead, removing per-platform formatting differences ([[Falsehoods and Pitfalls - Time, Text, Numbers and Files]]).

### Offline habit tracker: Compose Multiplatform on Android, iOS and desktop

**Context.** A habit and streak app ([[Habit and Streak Design]]) with a custom, playful UI wanted Android, iOS and a desktop version for people who track at their desk. No platform-specific UI elements beyond notifications.

**Choices.**
- **Compose Multiplatform 1.10** for all UI, with Navigation 3 and the common `@Preview` for fast iteration; Compose Hot Reload for desktop.
- **SQLDelight** with `.sqm` migrations; the streak rules (`StreakCalculator`, time-zone aware with `kotlinx-datetime` `TimeZone.currentSystemDefault()`) in `commonMain` with heavy table tests (DST boundaries, travel across time zones, missed days).
- Notifications via an interface `ReminderScheduler` with implementations using WorkManager (Android), `UNUserNotificationCenter` (iOS) and a tray reminder on desktop ([[Background Scheduling and Timers in Client Apps]]).
- iOS text input: Compose MP 1.11's native iOS text input (beta) was evaluated for better IME behaviour in Japanese and Chinese; it stayed off until stable (**check** status when you read this).

**Trade-offs found.**
- Scrolling physics and text selection feel slightly different from native iOS; user testing showed nobody noticed for this app, but a notes or reading app would.
- Accessibility needed explicit `semantics` labels on custom controls; VoiceOver testing on a device found three unlabelled buttons ([[Mobile Accessibility and Localisation for Expo and Flutter]] covers the checks, which apply here too).
- App size on iOS was larger than a SwiftUI build because Skia-based rendering ships with the app (**unverified** current size overhead; measure).

## Telling an AI agent

```markdown
## Kotlin Multiplatform rules
- Shared code goes in shared/src/commonMain. No android.* or platform.* imports in commonMain.
- Platform capabilities: define an interface in commonMain; implement in androidMain/iosMain or in the app;
  inject it. Use expect/actual only for small stateless functions.
- The iOS-facing API is a façade: return ApiResult-style results, no exceptions across the boundary
  (add @Throws only when unavoidable), no nullable primitives, no top-level functions for public API.
- Coroutines: never catch CancellationException without rethrowing. Use Dispatchers.Main only in
  view-model code; tests set Dispatchers.setMain(StandardTestDispatcher()).
- Database changes: add a SQLDelight .sqm migration and keep verifyMigrations on.
- Versions live in gradle/libs.versions.toml; upgrade Kotlin, Compose MP, SKIE and AGP together.
- Do not suggest CocoaPods for new setups; use direct integration or an XCFramework Swift package.
```

### Common AI mistakes

| Mistake | Effect | Fix |
|---|---|---|
| Imports `java.time` / `android.*` in `commonMain` | Fails to compile for iOS | `kotlinx-datetime`; interfaces for platform APIs |
| `expect class` for everything platform-specific | Beta flag, hard to test | Interfaces + DI |
| Exports several frameworks to iOS | Duplicate Kotlin runtimes, types don't match across frameworks | One umbrella framework with `export(...)` |
| `catch (e: Exception)` swallowing cancellation | Coroutines keep running after the screen closes | Rethrow `CancellationException` |
| Exposes `Flow` raw to Swift and polls | Unusable API | SKIE / NativeCoroutines / Swift export |
| Suspend function throws into Swift without `@Throws` | iOS crash | Result types or `@Throws` |
| Old `com.android.library` + `androidTarget()` setup copied from 2023 tutorials | Works but deprecated paths, future breakage | Current Android KMP library plugin docs |
| `iosX64` only or missing `iosSimulatorArm64` | Cannot run on Apple Silicon simulators | Declare `iosSimulatorArm64()` |
| Assumes Swift export is production-ready | Breaking changes | Alpha in 2.4; branch only |
| Writes Keychain code in Kotlin/Native via cinterop for simple storage | Fragile | Swift implementation of the shared interface |

## FAQ

**KMP or Flutter for a new app with no existing code?**
If the team knows Kotlin and wants native-feeling iOS UI, KMP + SwiftUI. If one person builds both platforms and the UI is custom, Flutter or Compose Multiplatform are faster. See [[Mobile Frameworks]].

**Does the iOS developer need to learn Kotlin?**
To read the shared API, a little. With a prebuilt XCFramework and a clean façade, they work in Swift only. With direct integration they need a JDK and Gradle working on their Mac.

**Can I share code with a web app?**
KMP has JS and Wasm targets (Kotlin/Wasm incremental compilation is stable in 2.4). For a TypeScript web app, sharing via an OpenAPI contract is usually simpler than shipping Kotlin to the browser.

**Can the desktop tray utility (C#/.NET) use the shared module?**
Not directly. Share the contract (OpenAPI/JSON schema) and generate clients for both ([[Code Generation - Source Generators, Schemas and API Clients]]). A JVM desktop target makes sense only for a Compose Desktop app.

**How big does the iOS framework get?**
It depends on dependencies (Ktor, serialization and coroutines dominate). Use static frameworks, release builds and App Store size reports to measure; do not trust numbers from blog posts.

**What breaks on Kotlin upgrades?**
Compiler plugins (SKIE, Compose compiler, serialization) must match the Kotlin version; SKIE in particular supports specific Kotlin versions, so check its compatibility table before bumping Kotlin.

**Is Room or SQLDelight better for KMP?**
SQLDelight is SQL-first and has been multiplatform longest; Room KMP suits teams already on Room. Both work; pick one and test migrations.

## Pitfalls

- **Sharing UI too early** in an app whose iOS users expect native behaviour.
- **Leaky façades:** internal types and exceptions crossing into Swift.
- **Multiple exported frameworks.**
- **Forgetting macOS CI** until a release build fails.
- **Mismatched plugin versions** (SKIE, Compose compiler) after a Kotlin bump.
- **Coroutines scope leaks** in view-models that are never cleared from Swift.
- **CocoaPods-based setups** copied from old tutorials.
- **Ignoring the new iOS 15 minimum default** in Kotlin 2.4 when the app still supports iOS 14 (override with `-Xoverride-konan-properties=minVersion.ios=14.0`, if you really must).

## Checklist

- [ ] Version catalog with Kotlin 2.4.x and matching Compose MP/SKIE/AGP.
- [ ] `commonMain` free of platform imports; interfaces for platform needs.
- [ ] One exported framework, static, with a Swift-friendly façade.
- [ ] SKIE or equivalent for async/Flow; exhaustive sealed handling in Swift.
- [ ] SQLDelight/Room migrations verified.
- [ ] `allTests` green on Linux and macOS CI.
- [ ] iOS build instructions (`JAVA_HOME`, script phase) in the README.
- [ ] dSYMs and Kotlin/Native crash symbolication set up in the crash reporter.

## Quick reference

| Task | Command / API |
|---|---|
| All shared tests | `./gradlew :shared:allTests` |
| iOS simulator tests | `./gradlew :shared:iosSimulatorArm64Test` |
| Xcode build phase | `./gradlew :shared:embedAndSignAppleFrameworkForXcode` |
| XCFramework | `./gradlew :shared:assembleSharedReleaseXCFramework` (name follows `baseName`) |
| Revert Native GC to previous default | `kotlin.native.binary.gc=pmcs` in `gradle.properties` |
| Keep iOS 14 support | `-Xoverride-konan-properties=minVersion.ios=14.0` |
| Swift package dependency (2.4) | `kotlin { swiftPMDependencies { swiftPackage(url = url("…"), version = from("x.y.z"), products = listOf(product("Name"))) } }` |
| Platform function | `expect fun x(): T` / `actual fun x(): T` |
| Flow test | Turbine `flow.test { awaitItem() }` |

## Unverified / changes fast

- Kotlin 2.4.0 release date: the JetBrains blog URL is dated 2026-06, the docs page says 2026-07-14.
- Library versions in the catalog (AGP, coroutines, serialization, Ktor, SQLDelight, SKIE) are placeholders; check Maven Central and each project's compatibility table.
- The Android KMP library plugin DSL (`androidLibrary { }`) and Gradle test task names change between AGP versions.
- JetBrains' 2026-10 post on discontinuing Swift language IDE support in the KMP plugin could not be read (HTTP 403); only its title is known.
- Compose Multiplatform for iOS stable date (1.8.0, 2025-05), CocoaPods trunk read-only timeline, KMMBridge maintenance, Room KMP version, `@ObjCName` parameters, Xcode script sandboxing defaults: from memory.
- App size and link-time figures in the worked examples are illustrative.

## Real-world references

- [[Reference Repos - Mobile Apps]]: open-source KMP and native apps to study.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]]: shared-core architectures across platforms.
- JetBrains KMP samples: https://kotlinlang.org/docs/multiplatform/multiplatform-samples.html
- Swift export sample: https://github.com/Kotlin/swift-export-sample
- SKIE: https://skie.touchlab.co/
- SQLDelight: https://sqldelight.github.io/sqldelight/

## Sources

- https://kotlinlang.org/docs/whatsnew24.html: Kotlin 2.4.0 date, Swift package dependencies, CMS GC default, LLVM 21, Xcode 26.4, Apple minimums, Gradle 7.6.3–9.5.0, AGP 8.5.2 minimum, Swift export Alpha with async and AsyncSequence, checked 2026-12-01.
- https://blog.jetbrains.com/kotlin/2026/06/kotlin-2-4-0-released/: 2.4.0 announcement (search result summary), checked 2026-12-01.
- https://blog.jetbrains.com/kotlin/2026/01/compose-multiplatform-1-10-0/: Compose MP 1.10.0, common `@Preview`, Navigation 3, Hot Reload (search result summary), checked 2026-12-01.
- https://kotlinlang.org/docs/multiplatform/whats-new-compose-111.html: 1.11 beta native iOS text input (search result summary), checked 2026-12-01.
- https://kotlinlang.org/docs/native-swift-export.html: Swift export Alpha status, checked 2026-12-01 via search.
- https://blog.jetbrains.com/kotlin/2023/11/kotlin-multiplatform-stable/: KMP stable.
- https://blog.jetbrains.com/kotlin/2026/10/discontinuing-swift-language-ide-support-in-the-kotlin-multiplatform-plugin/: title only (403 on fetch), 2026-12-01.

## Related

- [[Kotlin and Swift for Companion Apps]]: the languages themselves
- [[Mobile Frameworks]] · [[Cross-platform Companion Apps]] · [[Mobile Companion Apps Build Guide]]
- [[Dart Essentials for Flutter Apps]]: the main alternative stack
- [[Code Generation - Source Generators, Schemas and API Clients]]: sharing contracts with non-Kotlin clients
- [[Local Data Migration and Versioned Formats]]: database migrations on devices
- [[Testing Mobile Companion Apps]] · [[Package Managers and Build Tools]]
- [[Languages & Tooling MOC]]
