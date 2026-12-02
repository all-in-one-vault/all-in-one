---
created: 2026-11-28
updated: 2026-12-01
tags: [software, languages, kotlin, swift, android, ios, mobile, companion-apps]
source: claude-chat
cssclasses: [sec-languages]
type: guide
summary: "Kotlin (Android, Jetpack Compose) and Swift (iOS, SwiftUI) for a C# developer building a phone companion to a desktop app or backend: side-by-side syntax tables, project setup on Windows and Mac, a working Compose screen and SwiftUI view, talking to an ASP.NET Core API through OpenAPI, local-network pairing, and the errors that catch C# devs, with November 2026 versions."
use-when: ["building a native Android or iOS companion to a Windows app or licence server", "reading or writing Kotlin or Swift as a C# developer", "setting up an Android Studio or Xcode project for the first time", "connecting a phone app to an ASP.NET Core API", "deciding between native Kotlin/Swift and MAUI, Flutter or Expo"]
stack: [kotlin, jetpack-compose, android, swift, swiftui, ios, csharp, aspnetcore, openapi]
level: intermediate
verified: 2026-11-28
---

# Kotlin and Swift for Companion Apps

A **companion app** is the phone side of something that lives elsewhere: a remote for a Windows tray utility, a stats viewer for a game tool, an approval screen for a 2FA sign-in, or a notification target for a licence server. This note is the language and tooling layer for building it **natively**. Whether to go native at all is covered in [[Mobile Frameworks]] and [[Cross-platform Companion Apps]]; the feature design is in [[Mobile Companion Apps Build Guide]].

> [!summary] TL;DR
> - **Go native** (Kotlin + Compose, Swift + SwiftUI) when the app needs deep OS features (widgets, Live Activities, background work, Bluetooth, local-network discovery) or you only need **one** platform. Otherwise .NET MAUI or Expo can share more code ([[Mobile App Build Walkthrough with Expo]]).
> - **Kotlin feels like C#** with stricter null safety and coroutines instead of `Task`. **Swift feels like C#** with value-type `struct`s everywhere, `async/await` and actors. Both read quickly after a week.
> - Versions checked 2026-11-28: **Kotlin 2.4.20** (2.5.0-RC on 2026-11-11), **Compose Multiplatform 1.12.2**; **Swift 6.4** with **Xcode 27** (2026-09-14/15), Xcode 27.1 on 2026-10-15.
> - **iOS needs a Mac** (or a cloud Mac / macOS CI runner) for building, signing and the App Store. Android builds fine on Windows.
> - Talk to the shared backend through an **OpenAPI contract** generated from ASP.NET Core, then generate Kotlin and Swift clients. Agree on camelCase JSON, ISO-8601 UTC dates and string enums up front.

## Use this note when

- You know C# and need to read, write or review Kotlin or Swift.
- You're creating the first Android Studio or Xcode project for a companion app.
- The phone app must call your ASP.NET Core API or find the desktop app on the local network.
- **Read instead:** [[Mobile Frameworks]] for the native vs cross-platform decision; [[Push Notifications and Deep Links]] for FCM/APNs; [[Shipping to the App Stores]] for store submission; [[Mobile Layout and Navigation]] and [[Mobile App UI References]] for UI design.

## Versions and tools (checked 2026-11-28)

| Thing | State | Notes |
|---|---|---|
| Kotlin | 2.4.0 (2026-06), 2.4.20 (2026-09-07), 2.5.0-RC (2026-11-11) | 2.4 made context parameters stable and added Java 26 support and Swift export work |
| Compose Multiplatform | 1.12.0 (2026-08), 1.12.2 (2026-10-15) | Shares Compose UI with iOS, desktop and web |
| Jetpack Compose (Android) | Versioned through the Compose BOM | Pin the BOM in `libs.versions.toml` (**unverified** current BOM date) |
| Android Studio | Current stable release from developer.android.com | Ships its own JDK; use it for Gradle |
| Google Play target API | New apps and updates must target a recent API level each August | Check the current requirement before release (**unverified** level for 2026) |
| Swift | 6.3 (2026-03-24, first official Swift SDK for Android), 6.4 (2026-09-15) | 6.4 adds module selectors (`::`), `@diagnose` per-declaration warnings, `anyAppleOS` availability (secondary sources) |
| Xcode | 27 (2026-09-14), 27.1 (2026-10-15) | On-device code completion model on Apple Silicon |
| Swift on Windows | Toolchains from swift.org | Good for learning the language and server code; **no iOS SDK** |

## C# → Kotlin → Swift cheat sheet

| Concept | C# | Kotlin | Swift |
|---|---|---|---|
| Immutable / mutable local | `var x = 1;` (mutable), `const` | `val x = 1` / `var x = 1` | `let x = 1` / `var x = 1` |
| Nullable | `string?` + NRT warnings | `String?` (compile error if unchecked) | `String?` (Optional) |
| Null-safe access | `a?.b ?? "x"` | `a?.b ?: "x"` | `a?.b ?? "x"` |
| Unwrap or bail | `if (a is null) return;` | `val a = a ?: return` | `guard let a else { return }` |
| Force unwrap | `a!` (suppresses warning only) | `a!!` (throws) | `a!` (crashes) |
| String interpolation | `$"Hi {name}"` | `"Hi $name"` / `"${a.b}"` | `"Hi \(name)"` |
| Record / DTO | `record Item(string Name, int Price);` | `data class Item(val name: String, val price: Int)` | `struct Item: Codable { let name: String; let price: Int }` |
| Reference type | `class` | `class` (final by default; `open` to inherit) | `class` (reference) or `actor` |
| Value type | `struct` | `@JvmInline value class` (single field) | `struct` (the default choice) |
| Enum with data | records + `switch` | `sealed interface` + `data class` cases | `enum` with associated values |
| Pattern match | `x switch { A a => …, _ => … }` | `when (x) { is A -> …; else -> … }` | `switch x { case .a(let v): … }` |
| Interface | `interface IRepo` | `interface Repo` | `protocol Repo` |
| Extension method | `static … this T` | `fun T.ext()` | `extension T { func ext() }` |
| Property | `public int Count { get; private set; }` | `var count: Int = 0; private set` | `private(set) var count = 0` |
| Lambda | `x => x * 2` | `{ x -> x * 2 }` or `{ it * 2 }` | `{ $0 * 2 }` |
| LINQ | `items.Where(i => i.Price < 5).Select(i => i.Name)` | `items.filter { it.price < 5 }.map { it.name }` | `items.filter { $0.price < 5 }.map(\.name)` |
| Async function | `async Task<T> GetAsync()` | `suspend fun get(): T` | `func get() async throws -> T` |
| Await | `await GetAsync()` | `get()` (inside a coroutine) | `try await get()` |
| Fire and forget | `_ = Task.Run(…)` | `scope.launch { … }` | `Task { … }` |
| Cancellation | `CancellationToken` | Structured: cancel the scope / job | `Task.cancel()`, `try Task.checkCancellation()` |
| UI thread | `Dispatcher` / `SynchronizationContext` | `Dispatchers.Main`, `viewModelScope` | `@MainActor` |
| Exceptions | `try/catch`, unchecked | `try/catch`, unchecked; `runCatching` | `do/try/catch`, functions marked `throws` |
| JSON | `System.Text.Json` | `kotlinx.serialization` (`@Serializable`) | `Codable` + `JSONDecoder` |
| HTTP | `HttpClient` | Ktor client or Retrofit/OkHttp | `URLSession` |
| DI | `Microsoft.Extensions.DependencyInjection` | Hilt, Koin, or manual | Manual init, or environment objects |
| Package manager | NuGet | Gradle + Maven Central (`libs.versions.toml`) | Swift Package Manager |
| Unit tests | xUnit | JUnit 5 / `kotlin.test` | Swift Testing (`@Test`, `#expect`) or XCTest |

## Project setup

### Android (works on Windows)

1. Install Android Studio with `winget install Google.AndroidStudio` (ID **unverified**; or download from developer.android.com).
2. New Project → **Empty Activity** (this is the Compose template) → language Kotlin, build config **Kotlin DSL**, minimum SDK around API 26–29 for a companion app.
3. Use the bundled JDK for Gradle (Settings → Build Tools → Gradle → Gradle JDK).
4. Build from the terminal with the wrapper.

Not run — check before use.
```powershell
.\gradlew.bat assembleDebug          # APK in app\build\outputs\apk\debug
.\gradlew.bat test                   # JVM unit tests
.\gradlew.bat connectedAndroidTest   # instrumented tests on a device/emulator
.\gradlew.bat bundleRelease          # AAB for Google Play (needs a signing config)
adb install -r app\build\outputs\apk\debug\app-debug.apk
```

Not run — check before use. Versions are placeholders; Android Studio's template fills real ones.
```toml
# gradle/libs.versions.toml (excerpt)
[versions]
kotlin = "2.4.20"
composeBom = "YYYY.MM.00"
ktor = "x.y.z"
lifecycle = "x.y.z"

[libraries]
compose-bom = { group = "androidx.compose", name = "compose-bom", version.ref = "composeBom" }
compose-material3 = { group = "androidx.compose.material3", name = "material3" }
lifecycle-viewmodel-compose = { group = "androidx.lifecycle", name = "lifecycle-viewmodel-compose", version.ref = "lifecycle" }
lifecycle-runtime-compose = { group = "androidx.lifecycle", name = "lifecycle-runtime-compose", version.ref = "lifecycle" }
ktor-client-okhttp = { group = "io.ktor", name = "ktor-client-okhttp", version.ref = "ktor" }
ktor-client-content-negotiation = { group = "io.ktor", name = "ktor-client-content-negotiation", version.ref = "ktor" }
ktor-serialization-json = { group = "io.ktor", name = "ktor-serialization-kotlinx-json", version.ref = "ktor" }

[plugins]
kotlin-serialization = { id = "org.jetbrains.kotlin.plugin.serialization", version.ref = "kotlin" }
compose-compiler = { id = "org.jetbrains.kotlin.plugin.compose", version.ref = "kotlin" }
```

### iOS (needs macOS)

1. Install Xcode from the Mac App Store; run it once to install simulators.
2. File → New → Project → iOS **App** → Interface **SwiftUI**, language Swift, storage none (add SwiftData later if needed).
3. Sign in with your Apple ID under Settings → Accounts. A paid Apple Developer Program membership is needed for TestFlight and the App Store ([[Shipping to the App Stores]]).
4. Add packages via File → Add Package Dependencies (Swift Package Manager).

No Mac? Options: a used Mac mini, a cloud Mac rental, or macOS runners on GitHub Actions / Codemagic for builds only. You still need a Mac (or cloud Mac) to use Xcode's UI and simulators comfortably.

## Jetpack Compose basics

Compose is declarative like SwiftUI, React and Blazor: functions marked `@Composable` describe the UI for the current state, and Compose re-runs them when state changes. Coming from WPF, think "the View is a function of the ViewModel's state", with no XAML and no bindings ([[MVVM and Dependency Injection]] still applies to the ViewModel).

Not run — check before use. A device list that calls the shared API through Ktor.
```kotlin
// DevicesScreen.kt
package com.example.companion

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.compose.viewModel
import io.ktor.client.*
import io.ktor.client.call.*
import io.ktor.client.engine.okhttp.*
import io.ktor.client.plugins.contentnegotiation.*
import io.ktor.client.request.*
import io.ktor.serialization.kotlinx.json.*
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

@Serializable
data class Device(val id: String, val name: String, val online: Boolean)

sealed interface DevicesState {
    data object Loading : DevicesState
    data class Loaded(val devices: List<Device>) : DevicesState
    data class Failed(val message: String) : DevicesState
}

class DevicesViewModel : ViewModel() {
    private val http = HttpClient(OkHttp) {
        install(ContentNegotiation) { json(Json { ignoreUnknownKeys = true }) }
    }
    private val _state = MutableStateFlow<DevicesState>(DevicesState.Loading)
    val state: StateFlow<DevicesState> = _state

    init { refresh() }

    fun refresh() {
        viewModelScope.launch {               // runs on Main; Ktor suspends off the main thread
            _state.value = DevicesState.Loading
            _state.value = try {
                DevicesState.Loaded(http.get("https://api.example.com/v1/devices").body())
            } catch (e: Exception) {
                DevicesState.Failed(e.message ?: "Network error")
            }
        }
    }

    override fun onCleared() = http.close()
}

@Composable
fun DevicesScreen(vm: DevicesViewModel = viewModel()) {
    val state by vm.state.collectAsStateWithLifecycle()
    Column(Modifier.fillMaxSize().padding(16.dp)) {
        Button(onClick = vm::refresh) { Text("Refresh") }
        Spacer(Modifier.height(12.dp))
        when (val s = state) {
            DevicesState.Loading -> CircularProgressIndicator()
            is DevicesState.Failed -> Text("Couldn't load devices: ${s.message}")
            is DevicesState.Loaded -> LazyColumn {
                items(s.devices, key = { it.id }) { d ->
                    ListItem(
                        headlineContent = { Text(d.name) },
                        supportingContent = { Text(if (d.online) "Online" else "Offline") },
                    )
                }
            }
        }
    }
}
```

Add `<uses-permission android:name="android.permission.INTERNET" />` to `AndroidManifest.xml`. In a real app, inject the `HttpClient` (Hilt or Koin) and keep the auth token in secure storage.

## SwiftUI basics

SwiftUI views are `struct`s with a `body`. State lives in `@State` (view-local) or an `@Observable` class (Observation framework, iOS 17+). `.task { }` runs async work tied to the view's lifetime and cancels it when the view disappears.

Not run — check before use.
```swift
// DevicesView.swift
import SwiftUI

struct Device: Codable, Identifiable, Sendable {
    let id: String
    let name: String
    let online: Bool
}

@MainActor
@Observable
final class DevicesModel {
    enum State { case loading, loaded([Device]), failed(String) }
    private(set) var state: State = .loading

    private let decoder: JSONDecoder = {
        let d = JSONDecoder()
        d.dateDecodingStrategy = .iso8601     // see the date pitfall below
        return d
    }()

    func refresh() async {
        state = .loading
        do {
            let url = URL(string: "https://api.example.com/v1/devices")!
            let (data, response) = try await URLSession.shared.data(from: url)
            guard (response as? HTTPURLResponse)?.statusCode == 200 else {
                state = .failed("Server error")
                return
            }
            state = .loaded(try decoder.decode([Device].self, from: data))
        } catch {
            state = .failed(error.localizedDescription)
        }
    }
}

struct DevicesView: View {
    @State private var model = DevicesModel()

    var body: some View {
        NavigationStack {
            Group {
                switch model.state {
                case .loading:
                    ProgressView()
                case .failed(let message):
                    ContentUnavailableView("Couldn't load devices",
                                           systemImage: "wifi.exclamationmark",
                                           description: Text(message))
                case .loaded(let devices):
                    List(devices) { d in
                        LabeledContent(d.name, value: d.online ? "Online" : "Offline")
                    }
                }
            }
            .navigationTitle("Devices")
            .toolbar { Button("Refresh") { Task { await model.refresh() } } }
            .task { await model.refresh() }
            .refreshable { await model.refresh() }
        }
    }
}
```

## Talking to the shared backend

### Contract first

Generate an OpenAPI document from the ASP.NET Core API (built-in `Microsoft.AspNetCore.OpenApi` since .NET 9, see [[ASP.NET Core Minimal API Zero to Deployed]] and [[Designing APIs and SDKs]]), commit it, and generate clients from it so the phone apps can't drift.

| Generator | Output | Notes |
|---|---|---|
| OpenAPI Generator (`openapi-generator-cli generate -g kotlin` / `-g swift5`) | Kotlin (OkHttp/Ktor) and Swift clients | One tool for both; review the generated code |
| Apple `swift-openapi-generator` | Swift, as an SPM build plugin | Idiomatic async Swift; Apple-maintained |
| Hand-written thin client | Either | Fine for fewer than ~10 endpoints |

### JSON rules to agree on

| Rule | Why |
|---|---|
| camelCase property names | Default in System.Text.Json web settings, `kotlinx.serialization` and `Codable` with matching names |
| Dates as ISO-8601 **UTC** with a `Z` | All three parse it; time zones handled in the app |
| Enums as **strings** (`JsonStringEnumConverter`) | Numbers break silently when you reorder enum members |
| Unknown fields ignored by clients | Lets the server add fields without breaking old app versions (`ignoreUnknownKeys = true`; `Codable` ignores extras by default) |
| Versioned routes (`/v1/`) | Phone apps stay installed for years |
| Problem Details (`application/problem+json`) for errors | One error shape to decode |

### Auth and secrets on the phone

| Need | Android | iOS |
|---|---|---|
| Store a refresh token | Android Keystore key encrypting a DataStore value (the old `security-crypto` EncryptedSharedPreferences is deprecated, **unverified** date) | Keychain (`kSecClassGenericPassword`) |
| Sign in | Authorization Code + PKCE in a Custom Tab (AppAuth) or Credential Manager passkeys | `ASWebAuthenticationSession`, passkeys via AuthenticationServices |
| Never | API keys or signing secrets in the app; anything in the binary can be extracted ([[App Security Basics]]) | Same |

More in [[Auth Protocols OAuth OIDC JWT and Passkeys]].

### Pairing with a desktop app on the local network

A Windows tray app can expose a small local HTTP or WebSocket server; the phone finds it and pairs once.

| Step | Android | iOS | Windows side |
|---|---|---|---|
| Discover | `NsdManager` (mDNS/DNS-SD) | `NWBrowser` (Bonjour) | Advertise `_myapp._tcp` with mDNS |
| Permission | `NEARBY_WIFI_DEVICES` on recent Android (**unverified** which API levels need it for NSD) | `NSLocalNetworkUsageDescription` + `NSBonjourServices` in Info.plist, or discovery silently fails | Windows Firewall rule for the port, private networks only |
| Pair | Scan a QR code shown by the desktop app holding a one-time code + public key fingerprint | Same | Show QR, accept once, store the device key |
| Transport | TLS with a pinned self-signed cert, or a Noise/ECDH session | Same | Same |

Never accept unauthenticated commands on a LAN port; café and dorm networks are hostile. For remote use, relay through your backend instead ([[Offline-first and Sync]], [[IPC and Background Workers]]).

### Real-time updates

SignalR has an official Java client (usable from Kotlin) and a Swift client from Microsoft (**unverified** maturity). Plain WebSockets work everywhere (Ktor `WebSockets`, `URLSessionWebSocketTask`). For "wake up and show something" use push notifications instead ([[Push Notifications and Deep Links]]).

## Kotlin Multiplatform: sharing logic instead of rewriting it

Kotlin Multiplatform (KMP) compiles shared Kotlin code to Android (JVM) and iOS (native framework). Typical split for a companion app: API client, models, validation and caching in a shared module; UI native (Compose and SwiftUI) or shared with Compose Multiplatform. Kotlin 2.4 continued work on **Swift export** so Swift sees nicer APIs than the old Objective-C bridge (**unverified** whether it is stable). Choose KMP if you'll build both platforms natively; choose plain Swift if iOS is the only target.

## Common errors and fixes

| Error | Platform | Cause | Fix |
|---|---|---|---|
| `NetworkOnMainThreadException` | Android | Blocking network call on the UI thread | Use a `suspend` client (Ktor) inside `viewModelScope.launch`, or `withContext(Dispatchers.IO)` |
| `CLEARTEXT communication to 192.168.x.x not permitted` | Android | Plain HTTP is blocked by default | Use HTTPS; for LAN dev only, a `network_security_config.xml` with a scoped `domain-config` |
| App can't reach `localhost:5000` | Android emulator | Emulator's `localhost` is itself | Use `10.0.2.2`, or `adb reverse tcp:5000 tcp:5000` |
| `@Composable invocations can only happen from the context of a @Composable function` | Android | Calling UI from a lambda like `onClick` | Change state in the lambda; let the composable read the state |
| Gradle "Unsupported class file major version" / JDK errors | Android | Gradle running on the wrong JDK | Point Gradle JDK at Android Studio's bundled JDK |
| `Serializer for class 'X' is not found` | Kotlin | Missing `@Serializable` or serialization plugin | Add the annotation and the `kotlin-serialization` plugin |
| `dataCorrupted … Expected date string to be ISO8601-formatted` | iOS | .NET sends fractional seconds (`2026-11-28T10:00:00.1234567Z`); `.iso8601` strategy rejects them | Custom strategy with `ISO8601DateFormatter` using `.withFractionalSeconds`, or have the API format without fractions |
| `keyNotFound(CodingKeys(stringValue: "name"))` | iOS | Field missing or differently cased | Make it optional, or match names / use `CodingKeys` |
| `Main actor-isolated property 'state' can not be mutated from a nonisolated context` | Swift 6 | Strict concurrency checking | Mark the model `@MainActor`, or hop with `await MainActor.run { }` |
| `Sending 'x' risks causing data races` | Swift 6 | Passing a non-`Sendable` value across actors | Make it a `Sendable` struct, or keep it on one actor |
| App Transport Security blocks an `http://` URL | iOS | ATS requires HTTPS | HTTPS; for local pairing use a scoped `NSExceptionDomains` entry, never `NSAllowsArbitraryLoads` |
| Bonjour finds nothing, no prompt shown | iOS | Missing Info.plist keys | Add `NSLocalNetworkUsageDescription` and list the service in `NSBonjourServices` |
| `Unresolved reference: viewModelScope` | Android | Missing lifecycle dependency | Add `androidx.lifecycle:lifecycle-viewmodel-ktx` (or the `-compose` artifact from the TOML above) |
| `JsonDecodingException: Unexpected JSON token … Expected start of the object` | Kotlin | The server returned an error body or Problem Details instead of the DTO | Check the status code first (`expectSuccess = true` in Ktor) and decode errors separately |
| `Type mismatch: inferred type is String? but String was expected` | Kotlin | A nullable value passed where non-null is needed | `?: default`, `?.let { }`, or model the absence in the type |
| `Value of optional type 'URL?' must be unwrapped` | Swift | `URL(string:)` returns an optional | `guard let url = URL(string: s) else { … }`, or build URLs with `URLComponents` |

## Worked example

**Goal:** a phone remote for a Windows audio-switcher tray app. The phone lists the user's PCs and switches the active audio profile (and its volume level) on one of them. The phone never talks to the PC directly in this version; it calls the ASP.NET Core backend, which queues the command for the tray app (relay model from [[Mobile Companion Apps Build Guide]]). The point of the example is keeping the **one contract** consistent across C#, Kotlin and Swift.

### Step 1: the contract on the C# side

Not run — check before use.

```csharp
// Program.cs (excerpt) — .NET 10 minimal API
using System.Text.Json.Serialization;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddOpenApi();                                    // Microsoft.AspNetCore.OpenApi
builder.Services.ConfigureHttpJsonOptions(o =>
    o.SerializerOptions.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.CamelCase)));
builder.Services.AddProblemDetails();
var app = builder.Build();
app.MapOpenApi();                                                 // /openapi/v1.json

var v1 = app.MapGroup("/v1").RequireAuthorization();

v1.MapGet("/devices", (IDeviceStore store, ClaimsPrincipal user) =>
    store.ForUser(user.GetUserId()));                             // List<DeviceDto>

v1.MapPost("/devices/{id}/profile", async (string id, SetProfileRequest req,
                                            IDeviceStore store, ClaimsPrincipal user) =>
{
    if (req.Level is < 0 or > 100)
        return Results.Problem("level must be 0-100", statusCode: 400);
    var ok = await store.QueueProfileAsync(user.GetUserId(), id, req.Profile, req.Level);
    return ok ? Results.Accepted() : Results.NotFound();
});

app.Run();

public enum ProfileKind { Default, Meeting, Music }
public sealed record DeviceDto(string Id, string Name, bool Online, ProfileKind Profile, DateTimeOffset LastSeenUtc);
public sealed record SetProfileRequest(ProfileKind Profile, int Level);
```

Commit the generated `openapi/v1.json` and treat a diff in it as a breaking-change review. The JSON on the wire looks like `{"id":"pc-1","name":"Desk PC","online":true,"profile":"meeting","lastSeenUtc":"2026-11-28T10:00:00.1234567+00:00"}`. Note the seven fractional digits and the `+00:00` offset: both trip up mobile decoders, so either decode them carefully (below) or serialise `DateTime` UTC values, which System.Text.Json writes with `Z` (**unverified** for `DateTimeOffset` with zero offset; check your output).

### Step 2: Kotlin client and ViewModel

Not run — check before use.

```kotlin
// RemoteApi.kt
@Serializable
enum class ProfileKind { @SerialName("default") Default, @SerialName("meeting") Meeting, @SerialName("music") Music }

@Serializable
data class DeviceDto(
    val id: String,
    val name: String,
    val online: Boolean,
    val profile: ProfileKind,
    val lastSeenUtc: String,          // parse with java.time.OffsetDateTime.parse when displaying
)

@Serializable
data class SetProfileRequest(val profile: ProfileKind, val level: Int)

class RemoteApi(private val http: HttpClient, private val baseUrl: String) {
    suspend fun devices(): List<DeviceDto> = http.get("$baseUrl/v1/devices").body()

    suspend fun setProfile(id: String, profile: ProfileKind, level: Int) {
        require(level in 0..100) { "level must be 0-100" }
        http.post("$baseUrl/v1/devices/$id/profile") {
            contentType(ContentType.Application.Json)
            setBody(SetProfileRequest(profile, level))
        }
    }
}

fun remoteHttpClient(tokenProvider: suspend () -> String) = HttpClient(OkHttp) {
    expectSuccess = true                                    // non-2xx throws ResponseException
    install(ContentNegotiation) { json(Json { ignoreUnknownKeys = true }) }
    install(HttpTimeout) { requestTimeoutMillis = 10_000 }
    defaultRequest { headers.append(HttpHeaders.Authorization, "Bearer ${runBlocking { tokenProvider() }}") }
}
```

The `runBlocking` inside `defaultRequest` is a shortcut; the cleaner option is Ktor's `Auth` plugin with `bearer { loadTokens { … } refreshTokens { … } }`, which also handles refresh on 401. Plugin and builder names are from Ktor 2/3 as remembered (**unverified** for the current Ktor release).

A JVM unit test with Ktor's `MockEngine`, so no server or emulator is needed:

Not run — check before use.

```kotlin
class RemoteApiTest {
    @Test
    fun `decodes devices and string enums`() = runTest {
        val engine = MockEngine { request ->
            assertEquals("/v1/devices", request.url.encodedPath)
            respond(
                content = """[{"id":"pc-1","name":"Desk PC","online":true,"profile":"meeting",
                              "lastSeenUtc":"2026-11-28T10:00:00.1234567+00:00","extra":1}]""",
                headers = headersOf(HttpHeaders.ContentType, "application/json"),
            )
        }
        val http = HttpClient(engine) { install(ContentNegotiation) { json(Json { ignoreUnknownKeys = true }) } }
        val devices = RemoteApi(http, "https://api.example.test").devices()
        assertEquals(ProfileKind.Meeting, devices.single().profile)
    }
}
```

Run it with `.\gradlew.bat test` (needs `io.ktor:ktor-client-mock` and `kotlinx-coroutines-test` as test dependencies).

### Step 3: Swift client with a date decoder that accepts .NET output

Not run — check before use.

```swift
// RemoteAPI.swift
import Foundation

enum ProfileKind: String, Codable, Sendable, CaseIterable { case `default`, meeting, music }

struct DeviceDTO: Codable, Identifiable, Sendable {
    let id: String
    let name: String
    let online: Bool
    let profile: ProfileKind
    let lastSeenUtc: Date
}

struct SetProfileRequest: Codable, Sendable { let profile: ProfileKind; let level: Int }

enum RemoteError: Error { case badStatus(Int), badDate(String) }

struct RemoteAPI: Sendable {
    let baseURL: URL
    let token: @Sendable () async throws -> String

    static let decoder: JSONDecoder = {
        let d = JSONDecoder()
        d.dateDecodingStrategy = .custom { decoder in
            let s = try decoder.singleValueContainer().decode(String.self)
            // .NET may send 7 fractional digits; ISO8601DateFormatter handles at most 3 reliably,
            // so trim the fraction to milliseconds before parsing.
            let trimmed = s.replacingOccurrences(of: #"(\.\d{3})\d+"#, with: "$1", options: .regularExpression)
            let f = ISO8601DateFormatter()
            f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
            if let date = f.date(from: trimmed) { return date }
            f.formatOptions = [.withInternetDateTime]
            if let date = f.date(from: trimmed) { return date }
            throw RemoteError.badDate(s)
        }
        return d
    }()

    func devices() async throws -> [DeviceDTO] {
        var req = URLRequest(url: baseURL.appending(path: "v1/devices"))
        req.setValue("Bearer \(try await token())", forHTTPHeaderField: "Authorization")
        let (data, resp) = try await URLSession.shared.data(for: req)
        guard let http = resp as? HTTPURLResponse, (200..<300).contains(http.statusCode) else {
            throw RemoteError.badStatus((resp as? HTTPURLResponse)?.statusCode ?? -1)
        }
        return try Self.decoder.decode([DeviceDTO].self, from: data)
    }

    func setProfile(id: String, profile: ProfileKind, level: Int) async throws {
        precondition((0...100).contains(level))
        var req = URLRequest(url: baseURL.appending(path: "v1/devices/\(id)/profile"))
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.setValue("Bearer \(try await token())", forHTTPHeaderField: "Authorization")
        req.httpBody = try JSONEncoder().encode(SetProfileRequest(profile: profile, level: level))
        let (_, resp) = try await URLSession.shared.data(for: req)
        guard let http = resp as? HTTPURLResponse, http.statusCode == 202 else {
            throw RemoteError.badStatus((resp as? HTTPURLResponse)?.statusCode ?? -1)
        }
    }
}
```

`ISO8601DateFormatter` isn't documented as thread-safe for mutation, which is why the example creates one per call; cache two configured formatters if profiling says it matters. `URL.appending(path:)` needs iOS 16+.

A Swift Testing check for the decoder:

Not run — check before use.

```swift
import Testing
@testable import Companion

@Test func decodesDotNetDates() throws {
    let json = #"[{"id":"pc-1","name":"Desk PC","online":true,"profile":"meeting","lastSeenUtc":"2026-11-28T10:00:00.1234567+00:00"}]"#
    let devices = try RemoteAPI.decoder.decode([DeviceDTO].self, from: Data(json.utf8))
    #expect(devices.first?.profile == .meeting)
    #expect(devices.first?.lastSeenUtc.timeIntervalSince1970 == 1_795_860_000.123)
}
```

The epoch value in the last line is for 2026-11-28T10:00:00.123Z; floating-point equality on `Date` can be brittle, so compare with a tolerance if it flakes.

### Step 4: the screen, in one line of thought

Reuse the `DevicesScreen` / `DevicesView` patterns above: a sealed state (Kotlin) or enum state (Swift), a refresh action, and a row per device with a profile picker (`ExposedDropdownMenuBox` in Compose, `Picker` in SwiftUI). Sending a change shows an optimistic "Applying…" label and reverts on error; the tray app confirms by updating `profile` on its next heartbeat.

### Step 5: checks before shipping the remote

- The API rejects levels outside 0–100 even though both clients check (never trust the client).
- An unknown enum value from a newer server doesn't crash old apps: Kotlin's `kotlinx.serialization` throws on unknown enum strings by default, so add a fallback (`@JsonNames` or a custom serializer) or decode `profile` as `String` (**unverified** best current option); Swift's `Codable` enum also throws, so use `init(from:)` with a fallback case.
- Tokens are in Keystore/Keychain, the base URL is HTTPS, and the OpenAPI file in Git matches what the server serves.

## What great looks like

A Kotlin or Swift app meets the bar when:

- [ ] **Kotlin:** Gradle Kotlin DSL (`build.gradle.kts`) with a **version catalog** (`gradle/libs.versions.toml`), KSP (not kapt) for annotation processing, `allWarningsAsErrors` or a detekt baseline, ktlint/Spotless formatting in CI.
- [ ] **Swift:** Swift 6 language mode with **complete strict concurrency** checking, no warnings, SwiftLint or `swift-format` in CI, dependencies through Swift Package Manager with `Package.resolved` committed.
- [ ] UI state is a single immutable value per screen (`data class UiState` / `struct ViewState`), exposed as `StateFlow` (Kotlin) or an `@Observable` model (Swift), with loading, empty, error and content states all designed.
- [ ] No force-unwraps (`!!`, `!`) outside tests and truly impossible cases with a comment; no `GlobalScope`, no detached Tasks without a reason.
- [ ] Network models are generated from the OpenAPI contract or tested against captured real JSON; unknown enum values and fields decode without crashing.
- [ ] Secrets/tokens in Keystore/Keychain, never in `BuildConfig`, `Info.plist` or source.
- [ ] Unit tests for view models and parsing run without an emulator/simulator (JVM tests, `swift test`).
- [ ] Release builds are minified (R8) and symbols (mapping files, dSYMs) are uploaded for crash reports.

## Idiomatic vs AI-typical Kotlin and Swift

AI assistants often produce 2018-era Android and 2019-era iOS code.

| AI-typical (Kotlin/Android) | Idiomatic now | Why |
|---|---|---|
| `LiveData` + XML layouts + `findViewById` in new screens | Jetpack Compose + `StateFlow` collected with `collectAsStateWithLifecycle()` | Current toolkit; lifecycle-safe |
| `GlobalScope.launch { }` | `viewModelScope.launch { }` / structured concurrency | Cancelled with the owner |
| `AsyncTask`, `Handler().postDelayed` | Coroutines, `delay()` | AsyncTask was removed |
| `user!!.name` | `user?.name ?: return`, or model the absent state | `!!` turns nulls back into crashes |
| `kapt` for Room/Hilt/Moshi | KSP | kapt is in maintenance; KSP is faster and K2-ready |
| Groovy `build.gradle` with hard-coded versions | `build.gradle.kts` + `libs.versions.toml` | Type-safe, one place for versions |
| Gson | `kotlinx.serialization` (or Moshi) | Kotlin nullability and defaults respected |
| `var` everywhere, mutable lists exposed | `val`, `List<T>` exposed, `MutableStateFlow` private with a read-only `StateFlow` | Encapsulation |
| `Dispatchers.IO` hard-coded inside repositories | Inject the dispatcher | Testable with `StandardTestDispatcher` |

| AI-typical (Swift/iOS) | Idiomatic now | Why |
|---|---|---|
| `class VM: ObservableObject { @Published var x }` + `@StateObject` | `@Observable final class VM { var x }` + `@State` (iOS 17+) | Less boilerplate, finer-grained updates |
| Completion handlers `func load(completion: @escaping (Result<…>) -> Void)` | `func load() async throws -> T` | async/await is the standard |
| `DispatchQueue.main.async { self.items = … }` | `@MainActor` on the model or `await MainActor.run { }` | Compiler-checked main-thread access |
| `try!`, `as!`, `value!` | `do/catch`, `as?`, `guard let … else { return }` | No crash paths |
| `NavigationView` | `NavigationStack` with value-based `navigationDestination` | `NavigationView` is deprecated |
| `URLSession.shared.dataTask` with callbacks | `try await URLSession.shared.data(for: request)` | Async API |
| Ignoring `Sendable` warnings | Fix them; Swift 6 mode makes data races compile errors | Real races in background work |
| XCTest for new unit tests | Swift Testing (`@Test`, `#expect`) | Better diagnostics, parameterised tests ([[Test Runners per Language Compared]]) |

## Common AI mistakes with mobile toolchains

| Mistake | Fix |
|---|---|
| Kotlin and Compose compiler versions set separately | Kotlin 2.x ships the Compose compiler as a Gradle plugin (`org.jetbrains.kotlin.plugin.compose`) matching the Kotlin version |
| `compileSdk`/`targetSdk` from old samples | Google Play requires a recent `targetSdk` each year; check the current requirement before release (**unverified** current level) |
| Telling a Windows-only developer to "just build the iOS app" | iOS needs macOS + Xcode (local, cloud Mac or macOS CI) |
| Mixing Swift 5 and Swift 6 language modes without noticing | Set the language mode per target deliberately; migrate module by module |
| `Info.plist` usage strings missing for local network/Bluetooth/camera | Add the `NS…UsageDescription` keys; the app crashes or is rejected otherwise |
| Storing tokens in `SharedPreferences`/`UserDefaults` | Android Keystore-backed storage / Keychain |

## Second worked example - a Ktor webhook receiver in Kotlin (server side)

**Goal:** Kotlin outside the phone. A small SaaS backend receives payment-provider webhooks, verifies the HMAC signature in constant time, rejects replays older than five minutes, and hands the event to a queue. Ktor on the JVM, deployable as a fat JAR or container. This rotates away from the phone remote above and shows idiomatic server Kotlin; the general webhook rules are in [[Webhooks Receiving and Sending Reliably]].

Not run — check before use. Header names and the signature scheme are a generic example (`t=<unix>,v1=<hex>` over `"$t.$body"`, similar to several providers) — follow your provider's documented format exactly.

```kotlin
// src/main/kotlin/Main.kt
import io.ktor.http.HttpStatusCode
import io.ktor.server.application.Application
import io.ktor.server.engine.embeddedServer
import io.ktor.server.netty.Netty
import io.ktor.server.request.receiveText
import io.ktor.server.request.header
import io.ktor.server.response.respond
import io.ktor.server.routing.post
import io.ktor.server.routing.routing
import java.security.MessageDigest
import java.time.Clock
import javax.crypto.Mac
import javax.crypto.spec.SecretKeySpec

class SignatureVerifier(private val secret: ByteArray, private val clock: Clock = Clock.systemUTC()) {
    sealed interface Result {
        data object Ok : Result
        data class Rejected(val reason: String) : Result
    }

    fun verify(header: String?, body: String, toleranceSeconds: Long = 300): Result {
        if (header == null) return Result.Rejected("missing signature header")
        val parts = header.split(',').mapNotNull { it.split('=', limit = 2).takeIf { p -> p.size == 2 } }
            .associate { (k, v) -> k.trim() to v.trim() }
        val timestamp = parts["t"]?.toLongOrNull() ?: return Result.Rejected("bad timestamp")
        val given = parts["v1"] ?: return Result.Rejected("no v1 signature")

        val age = clock.instant().epochSecond - timestamp
        if (age !in -30..toleranceSeconds) return Result.Rejected("timestamp outside tolerance")

        val mac = Mac.getInstance("HmacSHA256").apply { init(SecretKeySpec(secret, "HmacSHA256")) }
        val expected = mac.doFinal("$timestamp.$body".toByteArray()).toHex()
        // Constant-time comparison; never use == on secrets or signatures
        return if (MessageDigest.isEqual(expected.toByteArray(), given.lowercase().toByteArray())) Result.Ok
        else Result.Rejected("signature mismatch")
    }

    private fun ByteArray.toHex() = joinToString("") { "%02x".format(it) }
}

fun Application.webhooks(verifier: SignatureVerifier, enqueue: suspend (String) -> Unit) {
    routing {
        post("/webhooks/payments") {
            val body = call.receiveText()                      // raw body: re-serialised JSON would break the HMAC
            when (val r = verifier.verify(call.request.header("Webhook-Signature"), body)) {
                is SignatureVerifier.Result.Rejected -> {
                    application.log.warn("webhook rejected: {}", r.reason)   // never log the body or secret
                    call.respond(HttpStatusCode.BadRequest)
                }
                SignatureVerifier.Result.Ok -> {
                    enqueue(body)                              // do the work asynchronously
                    call.respond(HttpStatusCode.OK)            // acknowledge fast; providers retry on timeouts
                }
            }
        }
    }
}

fun main() {
    val secret = System.getenv("WEBHOOK_SECRET")?.toByteArray()
        ?: error("WEBHOOK_SECRET is not set")
    embeddedServer(Netty, port = System.getenv("PORT")?.toIntOrNull() ?: 8080) {
        webhooks(SignatureVerifier(secret)) { event -> /* push to a queue or DB outbox */ }
    }.start(wait = true)
}
```

```kotlin
// src/test/kotlin/SignatureVerifierTest.kt — fixed clock, no network
import java.time.Clock
import java.time.Instant
import java.time.ZoneOffset
import kotlin.test.Test
import kotlin.test.assertIs

class SignatureVerifierTest {
    private val clock = Clock.fixed(Instant.ofEpochSecond(1_764_590_400), ZoneOffset.UTC)
    private val verifier = SignatureVerifier("test-secret".toByteArray(), clock)

    @Test fun `rejects old timestamps`() {
        val r = verifier.verify("t=${1_764_590_400 - 3600},v1=00", "{}")
        assertIs<SignatureVerifier.Result.Rejected>(r)
    }

    @Test fun `rejects missing header`() {
        assertIs<SignatureVerifier.Result.Rejected>(verifier.verify(null, "{}"))
    }
}
```

Idiomatic points: a `sealed interface` result instead of exceptions for expected rejections; `Clock` injected so replay logic is testable; `data object` (Kotlin 1.9+); extension function `Application.webhooks` keeps routing composable and testable with Ktor's `testApplication {}`; constant-time comparison with `MessageDigest.isEqual`; idempotency (dedupe by event ID) belongs in the consumer of the queue.

## Pitfalls

- **Writing C# in Kotlin.** Using `!!` everywhere and `lateinit` to dodge nullability throws away Kotlin's biggest benefit. Model "not loaded yet" as a state.
- **Treating Swift `struct`s like C# classes.** Copies are independent; mutating a copy doesn't change the original. That's usually what you want in SwiftUI.
- **Firing coroutines or Tasks with no owner.** Use `viewModelScope` and `.task {}` so work is cancelled with the screen. `GlobalScope` and detached Tasks leak.
- **Trusting the client.** Licence status, prices and permissions are checked on the server ([[Licence Server and Activation Backend]]).
- **Breaking old app versions.** Phones update slowly; keep old API versions working for months.
- **Ignoring store rules.** Digital purchases inside iOS/Android apps have platform fee and payment rules that change often ([[In-app Purchases and Subscriptions]], [[Store Fees and Alternative Distribution 2026]]).
- **AI-generated legacy Android/iOS code** (`LiveData`, `AsyncTask`, `ObservableObject` everywhere, completion handlers). Ask for Compose + `StateFlow` and `@Observable` + async/await explicitly.
- **Comparing webhook signatures with `==`.** Use a constant-time comparison (`MessageDigest.isEqual`).

## Checklist before the first TestFlight / internal test

- [ ] API contract committed and clients generated from it
- [ ] Tokens in Keystore/Keychain, nothing secret in the binary
- [ ] HTTPS everywhere; no cleartext or ATS blanket exceptions
- [ ] Local-network permissions and Info.plist strings written in plain English
- [ ] Dates, enums and unknown fields tested against the real API
- [ ] Error and offline states designed, not just the happy path
- [ ] Crash reporting wired up ([[Analytics Crash Reporting and Experiments]])
- [ ] Unknown enum values and extra fields from a newer server decode without crashing
- [ ] Decoder tests use real JSON captured from the ASP.NET Core API, including .NET's fractional-second dates

## FAQ

**Native Kotlin/Swift, or MAUI/Expo/Flutter for the companion?**
Native when you need widgets, Live Activities, background work, Bluetooth or one platform only. If both platforms matter and the app is mostly lists and buttons, a cross-platform framework shares more ([[Mobile Frameworks]], [[Template - Expo Mobile App]], [[Template - Flutter App]]).

**Can I build the iOS app on my Windows PC?**
You can write and test Swift logic with the Windows toolchain, but building, signing and submitting an iOS app needs macOS: a Mac, a cloud Mac, or macOS CI runners.

**Which Kotlin version should a new project use?**
Whatever Android Studio's template and the Compose BOM agree on; as of 2026-11-28 that's the 2.4.x line (2.4.20), with 2.5.0 at RC. Keep Kotlin, the Compose compiler plugin and KSP versions in step in `libs.versions.toml`.

**How do I share models between the C# backend and the apps?**
Don't share code; share the OpenAPI contract and generate or hand-write clients from it. Agree on camelCase, string enums and UTC ISO-8601 dates as in "JSON rules to agree on".

**Why does my Swift app fail to decode dates from ASP.NET Core?**
.NET writes up to seven fractional-second digits, and the `.iso8601` strategy rejects fractions. Use a custom strategy like the worked example, or format dates on the server without fractions.

**Should the phone talk to the PC directly or through the backend?**
Through the backend for anything outside the home network, and as the default. Direct LAN pairing (mDNS + QR + pinned TLS) is faster but needs firewall rules, local-network permissions and careful authentication.

**Where do I keep the login token on the phone?**
Android Keystore-backed storage and the iOS Keychain. Never put API keys or signing secrets in the app binary ([[Secure Coding Quick Checks by Stack]], [[Mobile and macOS Client Hardening]]).

**Is Kotlin Multiplatform worth it for one small companion?**
Only if you're building both platforms natively and the shared part (API client, models, caching) is substantial. For one platform or a thin client, plain Kotlin or Swift is simpler.
**`ObservableObject` or `@Observable` for a new SwiftUI app?**
`@Observable` (Observation framework) if the minimum iOS is 17 or later; it needs no `@Published` and updates views more precisely. Keep `ObservableObject` only when supporting iOS 16 or older.

**Is Kotlin worth it for backend code too?**
Yes, if the team already writes Kotlin for Android: Ktor or Spring Boot run on the JVM, share models via Kotlin Multiplatform, and coroutines map well to I/O-heavy services. A C# backend is equally good if the desktop side is .NET ([[Language Picker for App Makers]]).

## Unverified / changes fast

- Google Play target-API requirement for 2026; current Compose BOM and Android Studio version.
- Swift 6.4 feature list (from secondary blogs); whether Kotlin Swift export is stable in 2.4.
- Deprecation status of `androidx.security:security-crypto`; Android permission needed for NSD on each API level.
- SignalR Swift client maturity; `winget` ID for Android Studio.
- Kotlin 2.5.0 final release date.
- Worked example: Ktor `Auth`/`HttpTimeout`/`MockEngine` names for the current Ktor major; how System.Text.Json writes a zero-offset `DateTimeOffset`; the best current way to give `kotlinx.serialization` enums a fallback value.
- Added 2026-12-01: Google Play's current `targetSdk` requirement, Ktor 3.x import paths (`io.ktor.server.request.header`), and kapt's maintenance status are from memory (**unverified**). `@Observable` needs iOS 17+/macOS 14+ (long-standing).

## Real-world references

- [[Reference Repos - Mobile Apps]]: open-source Android and iOS apps to study for structure, Compose/SwiftUI patterns and networking.
- [[Reference Repos - Backends and APIs]]: API projects that show versioned routes and contracts the phone apps depend on.
- [[Template - ASP.NET Core API]]: the backend skeleton the companion talks to.
- [[Template - Expo Mobile App]] and [[Template - Flutter App]]: the cross-platform alternatives, for comparison before committing to two native codebases.
- [[Official Documentation Directory]]: Android, Apple and Kotlin doc locations.
- Kotlin docs: https://kotlinlang.org/docs/home.html ; Android developer docs (Compose): https://developer.android.com/develop/ui/compose
- The Swift Programming Language: https://docs.swift.org/swift-book/ ; SwiftUI docs: https://developer.apple.com/documentation/swiftui

## Sources

- https://blog.jetbrains.com/kotlin/2026/06/kotlin-2-4-0-released/ — Kotlin 2.4.0 (search result 2026-11)
- https://blog.jetbrains.com/kotlin/2026/09/kotlin-2-4-20-released/ — Kotlin 2.4.20 (search result 2026-11)
- https://kotlinlang.org/docs/whatsnew-eap.html — Kotlin 2.5.0-RC dated 2026-11-11 (search result 2026-11)
- https://kotlinlang.org/docs/multiplatform/whats-new-compose-112.html — Compose Multiplatform 1.12.x (search result 2026-11)
- https://swift.org/blog/swift-6.3-released/ — Swift 6.3, Android SDK (search result 2026-11)
- https://developer.apple.com/news/releases/ — Xcode 27 (2026-09-14) and 27.1 (2026-10-15) (search result 2026-11)
- https://infoq.com/news/2026/06/swift-6-4-beta-features and https://alternativeto.net/news/2026/9/swift-6-4-brings-better-interoperability-faster-performance-and-swift-build-by-default/ — Swift 6.4 features (secondary, search result 2026-11)
- https://developer.android.com/develop/ui/compose and https://developer.apple.com/documentation/swiftui — Compose and SwiftUI APIs used in the code (from knowledge, **unverified** this month)
- https://developer.apple.com/documentation/observation — Observation framework / `@Observable` (doc home, not re-fetched 2026-12-01)
- https://developer.android.com/develop/ui/compose/compiler — Compose compiler Gradle plugin with Kotlin 2.x (doc home, not re-fetched 2026-12-01)
- https://ktor.io/docs/server-create-a-new-project.html — Ktor server basics (doc home, not re-fetched 2026-12-01)

## Related
- [[Java for Plugins, Mods and Services]]: modern Java for Minecraft plugins/mods and JVM codebases
- [[Languages & Tooling MOC]]
- [[Language Picker for App Makers]]
- [[Mobile Frameworks]]
- [[Cross-platform Companion Apps]]
- [[Mobile Companion Apps Build Guide]]
- [[Mobile App Build Walkthrough with Expo]]
- [[Push Notifications and Deep Links]]
- [[Shipping to the App Stores]]
- [[Designing APIs and SDKs]]
- [[Modern CSharp Cheat Sheet]]
- [[Test Runners per Language Compared]]
- [[Kotlin Multiplatform Shared Modules in Practice]] — sharing Kotlin logic with the iOS app
