---
created: 2026-11-27
updated: 2026-12-01
tags: [software, testing, mocking, windows-api]
source: claude-chat
cssclasses: [sec-testing]
type: guide
summary: "Fakes vs mocks, NSubstitute vs Moq vs FakeItEasy after SponsorLink, and ready-made seams for time, files, HTTP, registry, processes, hotkeys, audio devices, hardware and security APIs in .NET desktop apps, with contract tests to keep fakes honest."
use-when: ["testing code that calls the registry, hotkeys, processes, audio, GPU or display APIs", "choosing a mocking library for a commercial .NET app", "replacing DateTime.Now with something testable", "faking HttpClient for a licence or update check", "a test suite breaks on every refactor because of heavy mocks"]
stack: [csharp, dotnet, nsubstitute, windows]
level: intermediate
verified: 2026-11-28
---

# Test Doubles Mocking and OS Seams

> [!summary] TL;DR
> - **Hand-written fakes for your own interfaces; mocks only at the edges.** Fakes survive refactors, mocks tie tests to implementation.
> - Library: **NSubstitute 5.3.0** + `NSubstitute.Analyzers.CSharp`. Moq is still usable but treat it as a supply-chain risk after the 2023 SponsorLink episode. FakeItEasy is a fine alternative.
> - Every OS or hardware call goes behind an **app-shaped interface** in Core, a thin real implementation in `Platform.Windows`, a fake for tests, and a **contract test** that runs against both.
> - Time: inject `TimeProvider`, test with `FakeTimeProvider` (it also fires timers on `Advance`). HTTP: fake `HttpMessageHandler` or an in-process server, never mock `HttpClient`.
> - Fakes must model the **ugly cases**: missing devices, stale readings, unplugged hardware, access denied, values out of range.

## Use this note when

- Your code touches the registry, global hotkeys, running processes, audio devices, GPU/display APIs, RGB devices, the clipboard, DPAPI or Windows Hello.
- You're choosing a mocking library.
- Your tests break every time you refactor.
- **Read instead:** real-infrastructure tests in [[Integration Tests with SQLite and Testcontainers]]; view-model specifics in [[Testing MVVM View Models]]; P/Invoke itself in [[Native Interop - P-Invoke, C++ and Native AOT]].

Desktop utilities talk to things that are hard to put in a test. This note covers how to replace them in tests (test doubles), which mocking library to use, and how to build **seams**: thin interfaces around OS and hardware calls so the logic behind them can be tested.

## The five kinds of test double

| Double | What it does | Use it for |
|---|---|---|
| **Dummy** | Gets passed in but is never used | Filling constructor parameters |
| **Stub** | Returns canned answers | "Pretend the licence server says *expired*" |
| **Spy** | Records calls so you can check them later | "Was the clipboard cleared?" |
| **Mock** | A stub or spy built by a library, with call checks | Checking an interaction at a boundary |
| **Fake** | A small working implementation | An in-memory repository, a fake clock, a fake file system |

Rule of thumb: **use fakes for your own interfaces and mocks only at the edges.** Hand-written fakes are refactor-friendly, read clearly, and can be shared by many tests. Heavy mock setups tie tests to implementation details and break on every refactor.

### State vs interaction testing

- **State testing** (preferred): do the thing, then check the result or the fake's state. `appLock.IsLocked.ShouldBeTrue()`.
- **Interaction testing**: check that a call happened. `licence.Received(1).ValidateAsync(...)`. Use it only when the call *is* the behaviour (sending an email, writing to the vendor API, clearing the clipboard) and there's no state to look at.

## Choosing a mocking library

**The Moq story (SponsorLink).** In August 2023, Moq 4.20.0 shipped *SponsorLink*. At build time it read the developer's git email, hashed it and sent it to a remote server to check sponsorship. The backlash covered privacy, licensing and open-source ethics. 4.20.2 removed it, and the maintainer said the reason was broken restores on macOS and Linux. Some reports said it might come back. Many projects moved to **NSubstitute** (Autofac merged a Moq to NSubstitute PR in November 2023), and some pinned Moq below 4.20.0. Not everyone sees the switch as an upgrade: some people find Moq's matching and sequence setup easier to read. Moq's 2026 release status was not re-checked (**unverified**).

For a commercial solo dev the deciding factor is **supply-chain trust**: a test dependency runs on your machine and in CI with your signing secrets nearby.

| Library | Version seen | Notes |
|---|---|---|
| **NSubstitute** | 5.3.0 | Short syntax. Add `NSubstitute.Analyzers.CSharp` to catch misuse such as substituting non-virtual members |
| FakeItEasy | — (**unverified**) | Another popular choice with a clean API (`A.Fake<T>()`, `A.CallTo(...)`) |
| Moq | — | Still widely used. Pin and review it carefully if you keep it |
| Hand-written fakes | — | Zero dependencies. The default for your own interfaces |

### Same test in NSubstitute and Moq

Not run — check before use.
```csharp
// NSubstitute
var licence = Substitute.For<ILicenceClient>();
licence.ValidateAsync("KEY-123", Arg.Any<CancellationToken>())
       .Returns(new LicenceResult(LicenceStatus.Expired));

var sut = new ActivationService(licence, new FakeLicenceCache());
var result = await sut.ActivateAsync("KEY-123", CancellationToken.None);

result.ShouldBe(ActivationOutcome.ShowRenewPrompt);
await licence.Received(1).ValidateAsync("KEY-123", Arg.Any<CancellationToken>());
```

Not run — check before use.
```csharp
// Moq equivalent
var licence = new Mock<ILicenceClient>();
licence.Setup(l => l.ValidateAsync("KEY-123", It.IsAny<CancellationToken>()))
       .ReturnsAsync(new LicenceResult(LicenceStatus.Expired));
var sut = new ActivationService(licence.Object, new FakeLicenceCache());
// ...
licence.Verify(l => l.ValidateAsync("KEY-123", It.IsAny<CancellationToken>()), Times.Once);
```

### NSubstitute patterns you'll actually use

Not run — check before use.
```csharp
using NSubstitute;
using NSubstitute.ExceptionExtensions;

var store = Substitute.For<IProfileStore>();

// Successive return values: first call fails, second succeeds (retry logic)
store.LoadAsync(Arg.Any<CancellationToken>())
     .Returns(_ => throw new IOException("locked"), _ => Task.FromResult(ProfileSet.Sample()));

// Throw from an async method
store.SaveAsync(Arg.Any<Profile>(), Arg.Any<CancellationToken>())
     .ThrowsAsync(new UnauthorizedAccessException());

// Capture an argument for later checks
Profile? saved = null;
store.SaveAsync(Arg.Do<Profile>(p => saved = p), Arg.Any<CancellationToken>()).Returns(Task.CompletedTask);

// Match on a condition
await store.Received().SaveAsync(Arg.Is<Profile>(p => p.Exe == "obs64.exe"), Arg.Any<CancellationToken>());

// Check something did NOT happen
await store.DidNotReceive().DeleteAsync(Arg.Any<string>(), Arg.Any<CancellationToken>());

// Run code when a void member is called
var clipboard = Substitute.For<ISecureClipboard>();
var clears = 0;
clipboard.When(c => c.Clear()).Do(_ => clears++);
```

`ThrowsAsync` lives in `NSubstitute.ExceptionExtensions`. Check the exact overloads against 5.3.0.

**Don't mock what you don't own.** Don't mock `HttpClient`, `RegistryKey` or `Process`. Wrap them in your own small interface, then mock or fake *that*. Test the wrapper itself with an integration test ([[Integration Tests with SQLite and Testcontainers]]).

## Seams for OS and hardware code

The pattern is always the same:
1. Define an interface in `MyApp.Core`, shaped by **what your app needs**, not by the Win32 API.
2. Implement it in `MyApp.Platform.Windows` with the real calls (P/Invoke, CsWin32, WMI, HID).
3. Write a **fake** for tests.
4. Write **contract tests** that run against both the fake and the real implementation, so the fake can't drift from reality.

### Time: use `TimeProvider`

.NET 8 added `TimeProvider`. Inject it everywhere: auto-lock timers, trial expiry, debounce, "remind me later", focus-timer sessions.

Not run — check before use.
```csharp
// dotnet add package Microsoft.Extensions.TimeProvider.Testing
public sealed class AutoLock(TimeProvider time, IAppLock appLock)
{
    private DateTimeOffset _lastActivity = time.GetUtcNow();
    public void Touch() => _lastActivity = time.GetUtcNow();
    public void Tick() { if (time.GetUtcNow() - _lastActivity > TimeSpan.FromMinutes(5)) appLock.Lock(); }
}

[Fact]
public void Locks_after_five_idle_minutes()
{
    var time = new FakeTimeProvider(DateTimeOffset.Parse("2026-11-27T10:00Z"));
    var appLock = new FakeAppLock();
    var sut = new AutoLock(time, appLock);

    time.Advance(TimeSpan.FromMinutes(4)); sut.Tick(); appLock.IsLocked.ShouldBeFalse();
    time.Advance(TimeSpan.FromMinutes(2)); sut.Tick(); appLock.IsLocked.ShouldBeTrue();
}
```

Timers also go through the provider, so `FakeTimeProvider.Advance` fires them without waiting:

Not run — check before use.
```csharp
public sealed class ClipboardClearer(TimeProvider time, IClipboard clipboard) : IDisposable
{
    private ITimer? _timer;
    public void CopySecret(string secret, TimeSpan clearAfter)
    {
        clipboard.SetText(secret);
        _timer?.Dispose();
        _timer = time.CreateTimer(_ => clipboard.ClearIfStillEquals(secret), null, clearAfter, Timeout.InfiniteTimeSpan);
    }
    public void Dispose() => _timer?.Dispose();
}

[Fact]
public void Clears_secret_after_thirty_seconds()
{
    var time = new FakeTimeProvider();
    var clip = new FakeClipboard();
    using var sut = new ClipboardClearer(time, clip);

    sut.CopySecret("s3cret-placeholder", TimeSpan.FromSeconds(30));
    time.Advance(TimeSpan.FromSeconds(29)); clip.Text.ShouldBe("s3cret-placeholder");
    time.Advance(TimeSpan.FromSeconds(1));  clip.Text.ShouldBeNull();
}
```

`Task.Delay(delay, time, ct)` (the `TimeProvider` overload) works the same way. Add `DateTime.Now`/`DateTime.UtcNow` to a banned-API list so nobody bypasses the seam (see [[Static Analysis and Nullable Reference Types]]).

### Randomness

Inject an interface for non-secret randomness (shuffles, jitter, IDs in tests). For secrets, always use `RandomNumberGenerator` in production, but put the *selection logic* behind a seam so tests can feed fixed bytes:

Not run — check before use.
```csharp
public interface IRandomSource { int Next(int maxExclusive); }
public sealed class CryptoRandomSource : IRandomSource
{ public int Next(int max) => RandomNumberGenerator.GetInt32(max); }
public sealed class SeededRandomSource(int seed) : IRandomSource
{ private readonly Random _r = new(seed); public int Next(int max) => _r.Next(max); }
```

### File system

Use `System.IO.Abstractions` (`IFileSystem`) with `MockFileSystem` from the TestingHelpers package for logic tests. For file locking, OneDrive paths and atomic-rename behaviour, use real temp folders in integration tests instead.

Not run — check before use.
```csharp
// dotnet add package System.IO.Abstractions ; TestingHelpers in the test project
[Fact]
public void Missing_settings_file_gives_defaults()
{
    var fs = new MockFileSystem(new Dictionary<string, MockFileData>());
    var sut = new SettingsStore(fs, @"C:\Users\test\AppData\Roaming\MyApp\settings.json");
    sut.Load().Hotkey.ShouldBe(Settings.Default.Hotkey);
}
```

### HTTP: licence checks, update feeds, APIs

Fake the handler, not the client. A tiny reusable handler:

Not run — check before use.
```csharp
public sealed class StubHandler(Func<HttpRequestMessage, HttpResponseMessage> respond) : HttpMessageHandler
{
    public List<HttpRequestMessage> Requests { get; } = [];
    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage req, CancellationToken ct)
    {
        Requests.Add(req);
        return Task.FromResult(respond(req));
    }
}

[Fact]
public async Task Expired_licence_maps_to_renew_prompt()
{
    var handler = new StubHandler(_ => new HttpResponseMessage(HttpStatusCode.OK)
    {
        Content = JsonContent.Create(new { status = "expired" })
    });
    var client = new LicenceClient(new HttpClient(handler) { BaseAddress = new("https://licence.example.test/") });

    var result = await client.ValidateAsync("TEST-KEY", TestContext.Current.CancellationToken);

    result.Status.ShouldBe(LicenceStatus.Expired);
    handler.Requests.Single().RequestUri!.AbsolutePath.ShouldBe("/v1/validate");
}
```

For retries, timeouts and real serialisation use an in-process server (WireMock.Net or an ASP.NET Core minimal API on a random port) in an integration test.

### Registry

Not run — check before use.
```csharp
public interface IStartupRegistration      // app-shaped: "start with Windows", not "RegistryKey"
{
    bool IsEnabled();
    void Enable(string exePath);
    void Disable();
}
```

The real version writes `HKCU\Software\Microsoft\Windows\CurrentVersion\Run`. The fake is a `bool` and a `string`. Test the real one once in an integration test that uses a throwaway value name and deletes it in `Dispose`.

### Foreground app detection (per-app profiles)

Not run — check before use.
```csharp
public interface IProcessSource
{
    IReadOnlyList<RunningProcess> Snapshot();   // name, pid, path, isForeground
}

public sealed class FakeProcessSource : IProcessSource
{
    public List<RunningProcess> Processes { get; } = [];
    public IReadOnlyList<RunningProcess> Snapshot() => Processes.ToList();
}

[Fact]
public void Applies_profile_when_app_becomes_foreground()
{
    var procs = new FakeProcessSource();
    var profiles = new FakeProfileApplier();
    var sut = new ForegroundWatcher(procs, profiles, ProfileSet.With("obs64.exe", "Streaming"));

    procs.Processes.Add(new("obs64.exe", 4242, @"C:\Program Files\obs-studio\bin\64bit\obs64.exe", IsForeground: true));
    sut.Poll();

    profiles.Applied.ShouldBe(["Streaming"]);
}
```

This is the shape an audio switcher uses ("OBS in front → switch output to the headset"), and a game utility uses for per-game profiles. Also test: the app exits (profile reverts), two watched apps run (foreground wins), a process with access-denied path (`Path` is empty), and the same exe name in two folders. The gaming version is in [[Game Detection and Per-Game Profiles]].

### Audio devices and other "restore on exit" settings

The worst bug in a tool that changes a system setting (output volume, default audio device, display colour, power plan) is leaving it changed after the app exits or crashes. Make "restore" testable. Example: a focus-timer tray tool that turns every output down during a focus session:

Not run — check before use.
```csharp
public interface IAudioEndpoint
{
    string Id { get; }
    int GetVolume();                   // 0..100, app-shaped, not Core Audio's 0.0..1.0 scalar
    void SetVolume(int value);
}

public sealed class FakeEndpoint(string id, int start = 50) : IAudioEndpoint
{
    public string Id => id;
    public int Value { get; private set; } = start;
    public bool ThrowOnSet { get; set; }
    public int GetVolume() => Value;
    public void SetVolume(int v) { if (ThrowOnSet) throw new InvalidOperationException("device"); Value = v; }
}

[Fact]
public void Restores_original_volume_on_dispose_even_if_one_device_fails()
{
    var a = new FakeEndpoint("SPEAKERS", 50);
    var b = new FakeEndpoint("HEADSET", 40);
    var sut = new FocusVolumeSession([a, b]);

    sut.Apply(10);
    b.ThrowOnSet = true;
    sut.Dispose();                                   // must not throw, must restore what it can

    a.Value.ShouldBe(50);
}
```

The same seam works for any vendor or OS setting you change and must put back; the Windows side of audio and hotkeys is in [[Hotkeys, Audio, Input and RGB]].

### Global hotkeys

Not run — check before use.
```csharp
public interface IHotkeyRegistrar
{
    bool TryRegister(Hotkey key, out HotkeyRegistration reg);  // false = already taken by another app
    event EventHandler<Hotkey> Pressed;
}
```

The fake lets you test "hotkey conflict shows a warning", "pressing the hotkey toggles the overlay" and "unregister on dispose" without `RegisterHotKey`. Test the real `RegisterHotKey` wrapper once by hand, or in a `Hardware` trait test on your own PC.

### Hardware: sensors, RGB, HID, controllers

Not run — check before use.
```csharp
public interface IGpuSensor { ValueTask<SensorReading?> ReadAsync(CancellationToken ct); }
```

Fakes should be able to model the **ugly cases** that real hardware produces: `null` (sensor missing), stale readings, exceptions when the device is unplugged, and values out of range (−1 °C, 65535 RPM). Most real-world bugs in hardware utilities come from these cases, not from the happy path.

Not run — check before use.
```csharp
public sealed class ScriptedSensor(params Func<SensorReading?>[] script) : IGpuSensor
{
    private int _i;
    public ValueTask<SensorReading?> ReadAsync(CancellationToken ct)
        => ValueTask.FromResult(script[Math.Min(_i++, script.Length - 1)]());
}

var sensor = new ScriptedSensor(
    () => new SensorReading(65, DateTimeOffset.UnixEpoch),
    () => null,                                            // unplugged
    () => throw new IOException("device removed"),
    () => new SensorReading(-1, DateTimeOffset.UnixEpoch)); // nonsense value
```

### Security APIs (2FA authenticator, file encryptor)

Put DPAPI (`ProtectedData`), Windows Hello / `KeyCredentialManager` and the clipboard behind interfaces:

Not run — check before use.
```csharp
public interface ISecureClipboard
{
    void SetText(string secret, TimeSpan clearAfter);
    void Clear();
}

public interface IMachineKeyProtector          // DPAPI, app-shaped
{
    byte[] Protect(ReadOnlySpan<byte> data);
    byte[] Unprotect(ReadOnlySpan<byte> data);  // throws KeyUnavailableException on another machine/user
}
```

Test "clears after 30 s", "doesn't clear if the user copied something else in the meantime" and "excludes the secret from clipboard history" in the fake plus `FakeTimeProvider`. Then check the real behaviour manually once per release ([[Beta Testing and Manual QA]]). A fake DPAPI should be able to throw "key unavailable", so you test the "encrypted data moved to a new PC" path. The clipboard rules are in [[Secure Clipboard and Auto-Clear]]; a full security review checklist for apps that hold secrets is [[Security Code Review Checklist - Apps That Hold Secrets]].

## Contract tests: keep fakes honest

Not run — check before use.
```csharp
public abstract class ProcessSourceContract
{
    protected abstract IProcessSource Create();

    [Fact]
    public void Snapshot_includes_current_process()
    {
        var me = Environment.ProcessId;
        Create().Snapshot().ShouldContain(p => p.Pid == me);
    }

    [Fact]
    public void Snapshot_is_a_copy_not_a_live_view()
    {
        var src = Create();
        var first = src.Snapshot();
        Should.NotThrow(() => first.ToList());   // enumerating later must be safe
    }
}

public sealed class FakeProcessSourceContract : ProcessSourceContract
{
    protected override IProcessSource Create()
    {
        var f = new FakeProcessSource();
        f.Processes.Add(new("testhost.exe", Environment.ProcessId, "", false));
        return f;
    }
}

[Trait("Category", "Integration")]
public sealed class WindowsProcessSourceContract : ProcessSourceContract
{
    protected override IProcessSource Create() => new WindowsProcessSource();
}
```

When a real-hardware bug shows a behaviour the fake didn't have (for example the sensor returns `NaN`), add it to the contract and to the fake in the same commit.

## Keep P/Invoke layers thin

Generate signatures with CsWin32 (or write `LibraryImport` by hand), and keep the wrapper to "call API, check error, map result". If a wrapper has an `if` that isn't about error handling, move that logic into Core where it can be tested.

## Test doubles in the other stacks

The rules are the same everywhere (fakes for your own interfaces, mocks only at the edges, contract tests to keep fakes honest); the tools differ.

| Stack | Fake your own interface | Edge mocking | Time |
|---|---|---|---|
| TypeScript (Vitest) | A class implementing the interface with in-memory state | `vi.fn()` for callbacks; **MSW 3** for HTTP; `vi.mock` only for modules you can't inject | `vi.useFakeTimers()`, `vi.setSystemTime()` |
| Python (pytest) | A small class with the same methods (a `Protocol` documents the shape) | `unittest.mock.AsyncMock` / `MagicMock(spec=...)`; `respx` or `responses` for HTTP | Inject a `now` callable; `freezegun` / `time-machine` if you can't |
| Rust | A struct implementing the trait | `mockall` for traits at boundaries | Pass `Instant`/clock trait; `tokio::time::pause()` for async |
| Luau (Roblox) | A table with the same functions as the service wrapper (fake DataStore with failure injection, [[Testing Roblox Games]]) | Jest-Lua `jest.fn()` | Pass `os.time`/`os.clock` as arguments |
| GDScript (Godot) | A script with the same methods, passed in | GUT `double()` / `stub()`, gdUnit4 `mock()` / `spy()` | Call `tick(delta)` directly |
| Discord bots | A fake "responder" (`send(content, ephemeral)`) instead of a fake `Interaction` object | Don't mock the whole discord.js/discord.py object graph | Injected clock |

**`MagicMock(spec=RealClass)` / `create_autospec`:** in Python, always give mocks a spec. Without one, a typo like `store.ad(...)` silently returns another mock and the test passes.

## Fakes for platform objects: fake the port, not the SDK

Discord, Roblox, browser and mobile SDKs have huge object graphs. Faking `ChatInputCommandInteraction` or `Player` faithfully is a project of its own, and every SDK update breaks the fake. Instead, define a **small port** in your own words (what your code needs: "reply privately", "get the user's ID", "save this table") and fake that. The adapter from the SDK to the port is a few lines, checked by a handful of integration or manual tests.

| Platform object | Port to define instead |
|---|---|
| discord.js `Interaction` | `{ userId, guildId, options, reply(msg), defer() }` |
| Roblox `Player` + `DataStore` | `{ userId }` + `ProfileStore`-like `load/save/update` |
| `chrome.*` APIs | `Storage`, `Alarms`, `Tabs` wrappers with the methods you call ([[Browser Extension End-to-End Testing]]) |
| Flutter `in_app_purchase` | `StoreGateway` ([[Testing Mobile Companion Apps]]) |
| Unity `MonoBehaviour` | Plain C# class the behaviour forwards to ([[Testing in Game Engines]]) |

## Decision guide

| Situation | Use |
|---|---|
| Your own interface, used by many tests | Hand-written fake |
| Need to check a single outgoing call (email sent, vendor API written) | NSubstitute `Received()` |
| Time, timers, delays | `FakeTimeProvider` |
| Files: logic only | `MockFileSystem` |
| Files: locking, rename, encoding | Real temp folder (integration) |
| HTTP: mapping responses | Stub `HttpMessageHandler` |
| HTTP: retries, timeouts, real JSON | In-process server / WireMock.Net (integration) |
| OS / hardware | App-shaped interface + fake + contract test |
| Third-party SDK class you can't wrap cheaply | Thin adapter class you own, then fake that |

## Worked example

**Target: the focus session in an example focus-timer tray tool** — the code that turns every audio output down for a focus session and must put the original volumes back, even when a headset is unplugged mid-session or the device call fails. Plus the "heartbeat lost" timer that restores normal volume ten seconds after the timer last ticked (crash or hang). This is the "worst bug in a tool that changes a system setting" from the section above, made concrete.

**Step 1 — app-shaped seams.** `IAudioEndpoint` (one per output device, 0–100 volume, not Core Audio's scalar) and `ITrayNotifier` (shows a balloon). Time comes from `TimeProvider`.

**Step 2 — a hand-written fake for the device** (it's used by many tests and needs history and failure modes), and an **NSubstitute** mock for the notifier (the call *is* the behaviour: "the user was warned").

**Step 3 — code and tests.**

Ran with .NET SDK 10.0.404 on 2026-11-28 with earlier example names (built and tests passed: 6 of 6; xunit.v3 4.0.3, NSubstitute 6.2.0, Microsoft.Extensions.TimeProvider.Testing 10.0.0); only names changed since — re-run before use.
```csharp
using Microsoft.Extensions.Time.Testing;
using NSubstitute;
using NSubstitute.ExceptionExtensions;

namespace ExampleFocusTimer.Core;

public interface IAudioEndpoint
{
    string Id { get; }
    int GetVolume();
    void SetVolume(int value);
}

public interface ITrayNotifier { void Warn(string message); }

// Turns every output down for a focus session and guarantees the originals come back.
public sealed class FocusVolumeSession : IDisposable
{
    private readonly IReadOnlyList<IAudioEndpoint> _endpoints;
    private readonly ITrayNotifier _notify;
    private readonly Dictionary<string, int> _original = new();
    private bool _disposed;

    public FocusVolumeSession(IReadOnlyList<IAudioEndpoint> endpoints, ITrayNotifier notify)
    {
        _endpoints = endpoints; _notify = notify;
        foreach (var d in endpoints) _original[d.Id] = d.GetVolume();
    }

    public void Apply(int level)
    {
        foreach (var d in _endpoints)
        {
            try { d.SetVolume(Math.Clamp(level, 0, 100)); }
            catch (Exception ex) when (ex is InvalidOperationException or IOException)
            { _notify.Warn($"Couldn't set volume on {d.Id}: {ex.Message}"); }
        }
    }

    public void Dispose()
    {
        if (_disposed) return;
        _disposed = true;
        foreach (var d in _endpoints)
        {
            try { d.SetVolume(_original[d.Id]); }
            catch (Exception ex) when (ex is InvalidOperationException or IOException)
            { _notify.Warn($"Couldn't restore {d.Id}; set it back in Sound settings."); }
        }
    }
}

// Restores normal volume if the focus timer hasn't ticked for a while (crash, hang).
public sealed class IdleRevert(TimeProvider time, Action revert) : IDisposable
{
    private ITimer? _timer;
    public void Heartbeat() { _timer?.Dispose(); _timer = time.CreateTimer(_ => revert(), null, TimeSpan.FromSeconds(10), Timeout.InfiniteTimeSpan); }
    public void Dispose() => _timer?.Dispose();
}

public sealed class FakeEndpoint(string id, int start = 50) : IAudioEndpoint
{
    public string Id => id;
    public int Value { get; private set; } = start;
    public Exception? ThrowOnSet { get; set; }
    public List<int> History { get; } = [];
    public int GetVolume() => Value;
    public void SetVolume(int v) { if (ThrowOnSet is not null) throw ThrowOnSet; Value = v; History.Add(v); }
}

public class FocusVolumeSessionTests
{
    private readonly ITrayNotifier _notify = Substitute.For<ITrayNotifier>();

    [Fact]
    public void Restores_every_endpoint_on_dispose()
    {
        var a = new FakeEndpoint("SPEAKERS", 50); var b = new FakeEndpoint("HEADSET", 40);
        using (var s = new FocusVolumeSession([a, b], _notify)) s.Apply(10);
        Assert.Equal((50, 40), (a.Value, b.Value));
        Assert.Equal([10, 50], a.History);
    }

    [Fact]
    public void One_failing_endpoint_does_not_stop_the_others_and_warns()
    {
        var a = new FakeEndpoint("SPEAKERS", 50); var b = new FakeEndpoint("HEADSET", 40);
        var s = new FocusVolumeSession([a, b], _notify);
        s.Apply(10);
        b.ThrowOnSet = new IOException("headset unplugged");
        s.Dispose();
        Assert.Equal(50, a.Value);
        _notify.Received(1).Warn(Arg.Is<string>(m => m.Contains("HEADSET")));
    }

    [Fact]
    public void Clamps_out_of_range_levels()
    {
        var a = new FakeEndpoint("SPEAKERS");
        using var s = new FocusVolumeSession([a], _notify);
        s.Apply(250);
        Assert.Equal(100, a.Value);
    }

    [Fact]
    public void Dispose_twice_restores_once()
    {
        var a = new FakeEndpoint("SPEAKERS", 50);
        var s = new FocusVolumeSession([a], _notify);
        s.Apply(20); s.Dispose(); s.Dispose();
        Assert.Equal([20, 50], a.History);
    }

    [Fact]
    public void Nsubstitute_device_can_throw_on_set()
    {
        var dev = Substitute.For<IAudioEndpoint>();
        dev.Id.Returns("USB-DAC");
        dev.GetVolume().Returns(50);
        dev.When(d => d.SetVolume(Arg.Any<int>())).Do(_ => throw new InvalidOperationException("AUDCLNT_E_DEVICE_INVALIDATED"));
        using var s = new FocusVolumeSession([dev], _notify);
        s.Apply(10);
        _notify.Received(1).Warn(Arg.Is<string>(m => m.Contains("AUDCLNT_E_DEVICE_INVALIDATED")));
    }

    [Fact]
    public void Idle_revert_fires_ten_seconds_after_last_heartbeat()
    {
        var time = new FakeTimeProvider();
        var reverted = 0;
        using var idle = new IdleRevert(time, () => reverted++);
        idle.Heartbeat();
        time.Advance(TimeSpan.FromSeconds(9)); idle.Heartbeat();    // still running: timer restarts
        time.Advance(TimeSpan.FromSeconds(9)); Assert.Equal(0, reverted);
        time.Advance(TimeSpan.FromSeconds(1)); Assert.Equal(1, reverted);
    }
}
```

(The `NSubstitute.ExceptionExtensions` using isn't needed by these tests; under the solution conventions IDE0005 would flag it — delete it in a real project.)

**Step 4 — what the run settled:**
- **NSubstitute 6.2.0** (what a floating `Version="*"` restored on 2026-11-28) works with xunit.v3 4.0.3; the 5.x patterns in this note (`Substitute.For`, `Returns`, `When(...).Do(...)`, `Received(1)`, `Arg.Is`) compiled unchanged. The templates still pin 5.3.0; moving to 6.x is a reviewed bump, not a forced one. Read its release notes for breaking changes before upgrading (**unverified** which changed).
- `FakeTimeProvider.Advance` fires `ITimer` callbacks synchronously, and recreating the timer on every `Heartbeat()` correctly pushes the deadline out.

**Step 5 — the contract test for the real device.** Write `AudioEndpointContract` with `Get → Set → Get` round trip and "set out of range throws or clamps" cases, run it against `FakeEndpoint` always and against the real Core Audio (`IAudioEndpointVolume`) wrapper under `[Trait("Category", "Hardware")]` on your own PC only. When the real device returns something the fake doesn't (for example a volume that comes back as 49 after setting 50 because of scalar rounding), fix the wrapper's mapping and add the case to the contract in the same commit. See [[Hotkeys, Audio, Input and RGB]] and [[Cookbook - Win32 and P-Invoke for Desktop Apps]].

**Step 6 — the crash path.** `Dispose` doesn't run if the process is killed. Pair these tests with a startup check ("last session didn't restore → restore now") and test that with a fake "session marker" file ([[Integration Tests with SQLite and Testcontainers]] covers real temp-folder tests).

### Second worked example: a TypeScript fake kept honest by a contract test

**Target:** a Discord bot that stores per-guild settings. Production uses Postgres through a `GuildSettingsRepo`; unit tests use an in-memory fake. Risk: the fake drifts (for example, it returns a shared object that tests mutate, while Postgres returns fresh copies; or it accepts a missing guild where Postgres throws).

Not run — check before use.
```ts
// src/settings/repo.ts
export interface GuildSettings { guildId: string; welcomeChannelId: string | null; autoModLevel: 0 | 1 | 2; }

export interface GuildSettingsRepo {
  get(guildId: string): Promise<GuildSettings>;              // returns defaults for an unknown guild
  update(guildId: string, patch: Partial<Omit<GuildSettings, "guildId">>): Promise<GuildSettings>;
}

export const DEFAULTS = (guildId: string): GuildSettings => ({ guildId, welcomeChannelId: null, autoModLevel: 1 });
```

Not run — check before use.
```ts
// test/fakes/inMemoryRepo.ts
import { DEFAULTS, type GuildSettings, type GuildSettingsRepo } from "../../src/settings/repo";

export class InMemoryGuildSettingsRepo implements GuildSettingsRepo {
  private rows = new Map<string, GuildSettings>();
  failNext: Error | null = null;                               // failure injection

  async get(guildId: string) {
    this.throwIfFailing();
    return structuredClone(this.rows.get(guildId) ?? DEFAULTS(guildId));   // copies, like a database
  }

  async update(guildId: string, patch: Partial<Omit<GuildSettings, "guildId">>) {
    this.throwIfFailing();
    if (patch.autoModLevel !== undefined && ![0, 1, 2].includes(patch.autoModLevel)) {
      throw new RangeError("autoModLevel must be 0, 1 or 2");               // same rule as the DB CHECK
    }
    const next = { ...(this.rows.get(guildId) ?? DEFAULTS(guildId)), ...patch, guildId };
    this.rows.set(guildId, next);
    return structuredClone(next);
  }

  private throwIfFailing() {
    if (this.failNext) { const e = this.failNext; this.failNext = null; throw e; }
  }
}
```

Not run — check before use.
```ts
// test/contracts/guildSettingsRepo.contract.ts — the same expectations for the fake and for Postgres
import { describe, it, expect } from "vitest";
import type { GuildSettingsRepo } from "../../src/settings/repo";

export function guildSettingsRepoContract(name: string, makeRepo: () => Promise<GuildSettingsRepo>) {
  describe(`GuildSettingsRepo contract: ${name}`, () => {
    it("returns defaults for an unknown guild", async () => {
      const repo = await makeRepo();
      expect(await repo.get("g1")).toEqual({ guildId: "g1", welcomeChannelId: null, autoModLevel: 1 });
    });

    it("persists a partial update and keeps other fields", async () => {
      const repo = await makeRepo();
      await repo.update("g1", { welcomeChannelId: "c9" });
      await repo.update("g1", { autoModLevel: 2 });
      expect(await repo.get("g1")).toEqual({ guildId: "g1", welcomeChannelId: "c9", autoModLevel: 2 });
    });

    it("returns copies, so callers can't change stored data by accident", async () => {
      const repo = await makeRepo();
      const s = await repo.get("g1");
      s.autoModLevel = 0;
      expect((await repo.get("g1")).autoModLevel).toBe(1);
    });

    it("rejects an out-of-range auto-mod level", async () => {
      const repo = await makeRepo();
      await expect(repo.update("g1", { autoModLevel: 5 as 2 })).rejects.toThrow();
    });
  });
}
```

Not run — check before use.
```ts
// test/unit/inMemoryRepo.test.ts — runs on every build
import { guildSettingsRepoContract } from "../contracts/guildSettingsRepo.contract";
import { InMemoryGuildSettingsRepo } from "../fakes/inMemoryRepo";
guildSettingsRepoContract("in-memory fake", async () => new InMemoryGuildSettingsRepo());

// test/integration/postgresRepo.test.ts — runs in the integration job with a real database
import { guildSettingsRepoContract } from "../contracts/guildSettingsRepo.contract";
import { PostgresGuildSettingsRepo } from "../../src/settings/postgresRepo";
import { freshTestDatabase } from "./db";
guildSettingsRepoContract("postgres", async () => new PostgresGuildSettingsRepo(await freshTestDatabase()));
```

When the Postgres run fails a contract test the fake passes, the fake is wrong, and every unit test built on it was trusting a lie. Fix the fake first. The "returns copies" case is the one AI-written fakes most often miss. Integration setup: [[Integration Tests with SQLite and Testcontainers]].

## Pitfalls

- **Mocking types you don't own** (`HttpClient`, `RegistryKey`). Breaks on library upgrades. Fix: wrap, then fake the wrapper.
- **Verifying every call.** Tests become a copy of the implementation. Fix: assert outcomes; verify only calls that are the behaviour.
- **Fakes that only do the happy path.** Bugs live in the error cases. Fix: scripted fakes with null, throw and nonsense values.
- **Fakes drifting from reality.** Fix: contract tests against both.
- **Interfaces shaped like Win32.** `IUser32` leaks API details everywhere. Fix: shape interfaces around app needs (`IStartupRegistration`).
- **Static `DateTime.Now` sneaking back in.** Fix: banned-API analyzer.
- **Substituting classes with non-virtual members.** NSubstitute silently calls the real code. Fix: substitute interfaces; run `NSubstitute.Analyzers`.

- **Python mocks without `spec`.** Typos in method names pass silently. Fix: `create_autospec` or `MagicMock(spec=...)`.
- **Faking the whole platform SDK.** Breaks on every SDK update. Fix: a small port in your own words, faked; the adapter tested lightly.
- **Fakes that share mutable state with callers.** Real stores return copies. Fix: return clones and keep a contract test for it.

### Common AI mistakes

| Mistake | Fix |
|---|---|
| Strict mocks asserting every internal call (`toHaveBeenCalledTimes(3)` on a helper) | Assert outcomes; check calls only at real boundaries (sent a message, wrote a file) |
| A fake with only the happy path | Failure injection, missing items, out-of-range values |
| `vi.mock` of the module under test's own internals | Inject dependencies; mock only external modules |
| Mocking `HttpClient` / `fetch` directly | Fake handler or MSW; real request objects |
| No contract test, so the fake drifts from the real thing | One shared contract suite run against both |

## Checklist

- [ ] Every OS/hardware dependency is behind an interface in Core
- [ ] Each interface has a fake and a contract test
- [ ] `TimeProvider` injected everywhere time matters; `DateTime.Now` banned
- [ ] HTTP code tested with a stub handler and one in-process server test
- [ ] Fakes cover missing, stale, throwing and out-of-range cases
- [ ] Mocking library pinned in `Directory.Packages.props`

- [ ] Every fake used by more than one test file has a contract suite run against the real implementation in the integration job
- [ ] Platform SDK objects are hidden behind small ports; only ports are faked

### What great looks like

- Fakes are small, stateful, model failure cases, and are proven equivalent to the real thing by contract tests.
- Mocks appear only at true boundaries, and assertions are on outcomes.
- No test depends on the real clock, network or a platform SDK's object graph.

## Quick reference

| Need | NSubstitute | Moq | FakeItEasy (**unverified** syntax) |
|---|---|---|---|
| Create | `Substitute.For<T>()` | `new Mock<T>()` | `A.Fake<T>()` |
| Return | `.Returns(x)` | `.Setup(...).Returns(x)` | `A.CallTo(...).Returns(x)` |
| Any arg | `Arg.Any<T>()` | `It.IsAny<T>()` | `A<T>._` |
| Verify | `.Received(1).M()` | `.Verify(..., Times.Once)` | `A.CallTo(...).MustHaveHappenedOnceExactly()` |
| Throw | `.Throws(ex)` / `.ThrowsAsync(ex)` | `.Throws(ex)` | `.Throws(ex)` |
| Throw from a void member | `.When(x => x.M()).Do(_ => throw ex)` (ran on 6.2.0, 2026-11-28) | `.Setup(x => x.M()).Throws(ex)` | `A.CallTo(() => x.M()).Throws(ex)` |

## FAQ

**Fake or mock — which by default?** A hand-written fake for your own interfaces; an NSubstitute mock only when the outgoing call itself is the behaviour (a warning shown, an email sent).

**NSubstitute 5.3 or 6.x?** Both work with xunit.v3 4.0.3; 6.2.0 ran the worked example (under earlier example names) unchanged on 2026-11-28. The templates pin 5.3.0 — upgrade as a reviewed dependency PR.

**Is Moq safe to use now?** It's usable, but after SponsorLink treat it as a supply-chain risk: pin it and review every bump ([[Dependency and Supply-Chain Hygiene]]).

**How do I test code that uses `DateTime.Now`?** Change it to take `TimeProvider`, test with `FakeTimeProvider`, and ban `DateTime.Now` with the banned-API analyzer ([[Static Analysis and Nullable Reference Types]]).

**Should I mock `HttpClient`?** No. Fake the `HttpMessageHandler`, or run an in-process server for retries and timeouts.

**How do I keep a fake honest?** A shared abstract contract test class run against both the fake and the real implementation (real one under an Integration/Hardware trait).

**How do I test the "restore on exit" path if the app crashes?** `Dispose` won't run on a kill, so add a startup "restore if last session didn't" path and test it with a fake marker file, as in the worked example.

**Can AI write good fakes?** Usually for happy paths; check it added the ugly cases (null, throw, stale, out of range) and a contract test ([[Reviewing AI-Generated Code Checklist]]).

**Do I need `System.IO.Abstractions` for every file call?** No. Use it for logic tests; use real temp folders for locking, rename and encoding behaviour.

**How do I fake a Discord interaction?** Don't fake the SDK object. Define a small port (`userId`, `options`, `reply`, `defer`), fake that, and keep a thin adapter tested in a test guild.

**Which NSubstitute version now?** 6.2.0 was the newest on NuGet on 2026-12-01 (the TL;DR's 5.3.0 is the older template pin); both ran with xunit.v3 4.0.3 in this section's runs.

## Unverified / changes fast

- Moq's release activity and SponsorLink status in 2026.
- FakeItEasy current version and exact syntax.
- NSubstitute `ThrowsAsync` overloads in 5.3.0.
- NSubstitute 6.x breaking changes relative to 5.3.0 (the patterns in the worked example compiled unchanged on 6.2.0).

- NSubstitute 6.2.0 and NSubstitute.Analyzers.CSharp 1.0.17 were the newest on NuGet on 2026-12-01; `respx`, `freezegun`, `time-machine` and `mockall` versions not checked.

## Real-world references

- [[Template - WPF Tray Utility]] — the tray-app layout (Core vs Platform.Windows) these seams assume.
- [[Cookbook - Win32 and P-Invoke for Desktop Apps]] — the real implementations behind the interfaces.
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — open-source GPU/RGB/sensor tools to see how they isolate hardware.
- [[Dependency and Supply-Chain Hygiene]] — judging mocking-library bumps after SponsorLink.
- [[Postmortems - Supply Chain and Update Failures]] — why test dependencies are part of your supply chain.
- `TimeProvider` overview — https://learn.microsoft.com/dotnet/standard/datetime/timeprovider-overview
- NSubstitute docs — https://nsubstitute.github.io/help/getting-started/

## Sources

- Local run 2026-11-28 (.NET SDK 10.0.404): worked example 6/6 passed under earlier example names (only identifiers renamed since); floating NSubstitute restore resolved 6.2.0.
- https://www.devclass.com/devops/2023/08/10/moq-testing-framework-under-fire-for-phone-home-sponsorlink-monetization/1620116 — SponsorLink episode
- https://alternativeto.net/news/2023/8/moq-s-controversial-integration-of-sponsorlink-sparks-privacy-concerns-in-open-source-community
- https://dariusz-wozniak.github.io/fossed/library/moq
- https://dev.to/cloudx/moq-vs-nsubstitute-who-is-the-winner-40gi
- https://redirect.github.com/autofac/Autofac/issues/1390 — Autofac moving to NSubstitute
- https://www.nuget.org/packages/NSubstitute — 5.3.0
- https://www.github.com/nsubstitute/NSubstitute/releases
- https://learn.microsoft.com/dotnet/standard/datetime/timeprovider-overview — `TimeProvider` (from memory, not re-fetched 2026-11)

- https://api.nuget.org/v3-flatcontainer/nsubstitute/index.json — 6.2.0 (checked 2026-12-01)
- https://docs.python.org/3/library/unittest.mock.html#autospeccing — `create_autospec` and `spec` (from memory, not re-fetched 2026-12-01)

## Related

- [[Testing & Quality MOC]] · [[Unit Testing in .NET]] · [[Testing MVVM View Models]]
- [[Integration Tests with SQLite and Testcontainers]] · [[Static Analysis and Nullable Reference Types]]
- [[Contract Testing Between App and Your Own API]] — the same "keep fakes honest" idea across the network (OpenAPI diffs, Pact)
- [[Hotkeys, Audio, Input and RGB]] · [[GPU Vendor Wrapper Design]] · [[Game Detection and Per-Game Profiles]]
- [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]] · [[Native Interop - P-Invoke, C++ and Native AOT]]

- [[Discord Bot Architecture and Scaling]] · [[Cookbook - TypeScript and Node Everyday Tasks]]
- [[Fault Injection and Resilience Testing]] — scripted faults, Polly chaos strategies, MSW network errors
