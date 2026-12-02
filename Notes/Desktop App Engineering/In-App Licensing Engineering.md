---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [desktop, licensing, activation, ed25519, trial, feature-gating, tauri, electron, microsoft-store]
source: claude-chat
cssclasses: [sec-desktop]
type: guide
summary: "The client-side engineering of licensing in a .NET 10 desktop app: a pure, testable licence evaluator and state machine, feature gates, Ed25519 token verification with key rotation, a clock-rollback guard, online and offline (file) activation, a background refresh worker with backoff, trial clocks and their honest limits, privacy-safe machine IDs, the UI for every state, and tests with FakeTimeProvider."
use-when: ["wiring a licence check into a WPF or WinUI 3 app", "designing the Free, Trial, Pro, grace and expired states and their UI", "adding offline activation for users without internet", "handling clock rollback and trial resets without punishing honest users", "unit-testing licence logic with a fake clock"]
stack: [csharp, dotnet, wpf, winui3, bouncycastle, ed25519, timeprovider]
level: intermediate
---

# In-App Licensing Engineering

> [!summary] TL;DR
> - **Split it into pieces:** a pure `LicenceEvaluator` (token + clock + machine → state), a `LicenceService` that owns storage and raises `StateChanged`, `IFeatureGate` for the UI and features, and a `LicenceRefreshWorker` in the background. The evaluator has no I/O, so you can test every state in milliseconds.
> - **Never block on the network.** Start-up evaluates the saved token offline. Refresh happens later in the background. A failed refresh is never a reason to downgrade a valid token.
> - **Ed25519 verification needs a library on .NET 10** (BouncyCastle.Cryptography or NSec): .NET 10 added post-quantum algorithms (ML-DSA, ML-KEM, SLH-DSA), not Ed25519. Keep a `kid → public key` table so you can rotate keys.
> - **Clock guard:** remember the latest trusted time seen (including the server's `Date` header). If the clock goes back by more than a day, use the remembered time. Trials should be **server-issued tokens**. Local-only trials can always be reset, so keep them simple.
> - **The goal is honest users never noticing licensing.** Patching `IsPro` in a .NET assembly is easy. Don't add obfuscators, packers or anti-debug, because they trigger antivirus false positives and cost you more than piracy does.

## Use this note when
- You are adding Pro features to an existing app and need the client code structure.
- You want every licence state to have a clear UI.
- Some buyers are offline (air-gapped PCs, strict company networks) and need to activate anyway.
- Wrong note?
  - Licensing models, providers, the signed payload design, the activation server and Paddle webhooks: [[Licensing and Anti-Piracy]].
  - Server endpoints, tables, key rotation on the server, refunds and trials on the server: [[Licence Server and Activation Backend]].
  - What goes in Free vs Pro: [[Free vs Pro Feature Splits]]. Upgrade prompts: [[Paywalls and Upgrade Prompts in Desktop Apps]].

## Architecture

Not compiled — check before use (diagram).
```mermaid
flowchart LR
    Store[LicenceStore\nlicence.lic + clock.dat] --> Svc[LicenceService]
    Clock[TimeProvider + ClockGuard] --> Eval
    Machine[IMachineIdentity] --> Eval
    Svc --> Eval[LicenceEvaluator\npure function]
    Eval --> Svc
    Svc -->|StateChanged| Gate[IFeatureGate]
    Svc -->|StateChanged| UI[Licence page, banner, badge]
    Worker[LicenceRefreshWorker] --> Api[LicenceApiClient]
    Api --> Svc
    UI -->|Activate / Deactivate| Api
```

| Piece | Owns | Does not |
|---|---|---|
| `LicenceEvaluator` | The rules: signature, product, machine, expiry, grace, updates entitlement | Touch disk, network or `DateTime.Now` |
| `LicenceService` | Load and save the token, current `LicenceStatus`, `StateChanged` | Decide UI wording |
| `IFeatureGate` | "Is feature X allowed now?" | Know about tokens |
| `LicenceApiClient` | HTTP calls, error mapping | Change state directly |
| `LicenceRefreshWorker` | When to refresh, backoff | Downgrade on failure |
| `ClockGuard` | Latest trusted time | Lock the user out |

## States and what the UI shows

| State | Meaning | Pro features | Badge | Banner | Main action |
|---|---|---|---|---|---|
| `Free` | No token | Off | "Free" | None (no nagging) | "Upgrade" in Settings > Licence |
| `Trial` | Server-issued trial token, not expired | On | "Trial: 9 days left" | From 3 days left only | "Buy Pro" |
| `TrialEnded` | Trial token expired | Off | "Free" | One-time dialog, then a quiet line in Settings | "Buy Pro" |
| `Pro` | Valid token | On | "Pro" | None | "Manage licence" |
| `ProGrace` | Subscription past expiry, inside grace | On | "Pro" | "Couldn't confirm your subscription. Pro stays on until 12 Dec." | "Check now" |
| `UpdatesExpired` | Perpetual licence, but this build is newer than `updatesUntil` | Off in this build | "Pro (updates ended)" | "Your licence covers versions up to 2.3. Renew updates or install 2.3." | "Renew" / "Download 2.3" |
| `NeedsReactivation` | Token is for another machine hash (Windows reinstall, cloned VM) | Off | "Pro: reactivate" | "Reactivate Pro on this PC" | "Reactivate" (one click if the key is stored) |
| `Revoked` | Server said revoked (refund, chargeback) | Off | "Free" | One-time message with a support link | "Contact support" |
| `Invalid` | Token present but fails signature or parsing | Off | "Free" | None. Log it and delete the file | "Enter key" |

Rules for all states:
- **Never touch user data.** Losing Pro turns features off. Settings, profiles and user documents stay readable and exportable.
- **Pro features that were in use degrade gracefully.** A Pro-only profile stays visible with a lock icon instead of disappearing.
- Use plain words: "Pro", "Free", "Reactivate". Avoid "DRM", "violation", "tampered".

## Code

NuGet: `BouncyCastle.Cryptography` (managed Ed25519). Testing: `Microsoft.Extensions.TimeProvider.Testing` (`FakeTimeProvider`).

### Token and evaluator (pure)

Not run — check before use.
```csharp
// Licensing/LicenceEvaluator.cs
using System.Text.Json;
using Org.BouncyCastle.Crypto.Parameters;
using Org.BouncyCastle.Crypto.Signers;

namespace MyUtility.Licensing;

public enum LicenceState { Free, Trial, TrialEnded, Pro, ProGrace, UpdatesExpired, NeedsReactivation, Revoked, Invalid }

public sealed record LicencePayload(
    int V, string Kid, string Lid, string Product, string Tier, string Machine, string Kind,  // Kind: "trial" | "perpetual" | "subscription"
    DateTimeOffset Issued, DateTimeOffset? UpdatesUntil, DateTimeOffset? Expires, DateTimeOffset RefreshAfter);

public sealed record LicenceStatus(LicenceState State, LicencePayload? Payload, int? DaysLeft = null, string? Detail = null)
{
    public bool ProEnabled => State is LicenceState.Pro or LicenceState.ProGrace or LicenceState.Trial;
    public static readonly LicenceStatus Free = new(LicenceState.Free, null);
}

public sealed record EvaluationInput(string? Token, DateTimeOffset TrustedNow, string MachineHash,
                                     DateTimeOffset BuildDate, bool RevokedFlag);

public sealed class LicenceEvaluator(IReadOnlyDictionary<string, byte[]> publicKeys, string product, TimeSpan grace)
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);

    public LicenceStatus Evaluate(EvaluationInput input)
    {
        if (input.RevokedFlag) return new(LicenceState.Revoked, null);
        if (string.IsNullOrWhiteSpace(input.Token)) return LicenceStatus.Free;

        var p = Verify(input.Token);
        if (p is null || p.Product != product) return new(LicenceState.Invalid, null, Detail: "signature-or-product");
        if (p.Issued > input.TrustedNow.AddDays(2)) return new(LicenceState.Invalid, p, Detail: "issued-in-future");
        if (p.Machine != input.MachineHash) return new(LicenceState.NeedsReactivation, p);

        if (p.Kind == "trial")
        {
            if (p.Expires is not { } end || input.TrustedNow > end) return new(LicenceState.TrialEnded, p);
            return new(LicenceState.Trial, p, DaysLeft: (int)Math.Ceiling((end - input.TrustedNow).TotalDays));
        }

        // "N years of updates": compare with THIS build's date, so older builds keep working forever.
        if (p.UpdatesUntil is { } until && input.BuildDate > until) return new(LicenceState.UpdatesExpired, p);

        if (p.Expires is null) return new(LicenceState.Pro, p);                                   // perpetual
        if (input.TrustedNow <= p.Expires) return new(LicenceState.Pro, p);
        if (input.TrustedNow <= p.Expires + grace)
            return new(LicenceState.ProGrace, p, DaysLeft: (int)Math.Ceiling((p.Expires.Value + grace - input.TrustedNow).TotalDays));
        return LicenceStatus.Free with { Detail = "subscription-ended" };
    }

    /// Token format: "v1." + base64url(payload JSON) + "." + base64url(Ed25519 signature over the payload bytes).
    public LicencePayload? Verify(string token)
    {
        var parts = token.Trim().Split('.');
        if (parts.Length != 3 || parts[0] != "v1") return null;
        byte[] body, sig;
        try { body = B64Url.Decode(parts[1]); sig = B64Url.Decode(parts[2]); } catch (FormatException) { return null; }
        if (sig.Length != 64) return null;

        LicencePayload? p;
        try { p = JsonSerializer.Deserialize<LicencePayload>(body, Json); } catch (JsonException) { return null; }
        if (p is null || !publicKeys.TryGetValue(p.Kid, out var pub)) return null;

        var verifier = new Ed25519Signer();
        verifier.Init(false, new Ed25519PublicKeyParameters(pub, 0));
        verifier.BlockUpdate(body, 0, body.Length);             // the exact bytes that were signed, never re-serialised
        return verifier.VerifySignature(sig) ? p : null;
    }
}

public static class B64Url
{
    public static string Encode(byte[] b) => Convert.ToBase64String(b).TrimEnd('=').Replace('+', '-').Replace('/', '_');
    public static byte[] Decode(string s)
    {
        s = s.Replace('-', '+').Replace('_', '/');
        return Convert.FromBase64String(s + (s.Length % 4) switch { 2 => "==", 3 => "=", _ => "" });
    }
}
```
- The token format adds a `v1.` prefix to the design in [[Licensing and Anti-Piracy]], so you can change the format later without guessing. Match whatever your server issues.
- Public keys are compiled in. They are not secrets. The private key lives only on the server ([[Licence Server and Activation Backend]]).
- Ship the **next** public key one release before the server starts signing with it.

### Clock guard

Not run — check before use.
```csharp
// Licensing/ClockGuard.cs: the latest trusted time we've seen, stored with DPAPI so casual edits fail.
using System.Security.Cryptography;
using System.Text;

public sealed class ClockGuard(string path, TimeProvider clock)
{
    private static readonly byte[] Entropy = "myutility-clock-v1"u8.ToArray();
    private static readonly TimeSpan Tolerance = TimeSpan.FromDays(1);   // time zones, BIOS drift, travel
    private DateTimeOffset _latest = DateTimeOffset.MinValue;

    public void Load()
    {
        try
        {
            var raw = ProtectedData.Unprotect(File.ReadAllBytes(path), Entropy, DataProtectionScope.CurrentUser);
            _latest = DateTimeOffset.Parse(Encoding.UTF8.GetString(raw));
        }
        catch (Exception ex) when (ex is IOException or CryptographicException or FormatException) { _latest = DateTimeOffset.MinValue; }
    }

    /// The time to evaluate licences with. Never earlier than (latest seen - tolerance).
    public DateTimeOffset TrustedNow()
    {
        var now = clock.GetUtcNow();
        if (now > _latest) Remember(now);
        return now < _latest - Tolerance ? _latest : now;
    }

    /// Call with the server's HTTP Date header after any successful licence call.
    public void ObserveServerTime(DateTimeOffset serverUtc)
    {
        if (serverUtc > _latest) Remember(serverUtc);
    }

    public bool ClockLooksRolledBack => clock.GetUtcNow() < _latest - Tolerance;

    private void Remember(DateTimeOffset t)
    {
        _latest = t;
        try
        {
            Directory.CreateDirectory(Path.GetDirectoryName(path)!);
            File.WriteAllBytes(path, ProtectedData.Protect(Encoding.UTF8.GetBytes(t.ToString("o")), Entropy, DataProtectionScope.CurrentUser));
        }
        catch (IOException) { /* best effort */ }
    }
}
```
- Write throttling: in a long-running tray app, only persist when the stored value is more than an hour old, not on every call.
- `ClockLooksRolledBack` drives a gentle message for subscriptions and trials ("Your PC's clock looks wrong. Pro will use the last known date."). It never blocks the app.
- Deleting `clock.dat` resets the guard. That's accepted. It only stops casual rollback.

### Licence service, feature gate and refresh worker

Not run — check before use.
```csharp
// Licensing/LicenceService.cs
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

public enum Feature { MultipleProfiles, PerGameAutoSwitch, Overlay, CloudSync }

public interface IFeatureGate
{
    bool IsEnabled(Feature f);
    event EventHandler? Changed;
}

public sealed class LicenceService : IFeatureGate
{
    private static readonly HashSet<Feature> FreeFeatures = [];
    private readonly LicenceEvaluator _eval;
    private readonly ClockGuard _clock;
    private readonly IMachineIdentity _machine;
    private readonly string _tokenPath, _revokedPath;
    private readonly ILogger<LicenceService> _log;

    public LicenceStatus Status { get; private set; } = LicenceStatus.Free;
    public event EventHandler? Changed;

    public LicenceService(LicenceEvaluator eval, ClockGuard clock, IMachineIdentity machine, IAppPaths paths, ILogger<LicenceService> log)
    {
        (_eval, _clock, _machine, _log) = (eval, clock, machine, log);
        _tokenPath = Path.Combine(paths.DataDir, "licence.lic");
        _revokedPath = Path.Combine(paths.DataDir, "licence.revoked");
    }

    /// Synchronous, offline, fast: call once before the first window.
    public void Initialise()
    {
        _clock.Load();
        Reevaluate();
    }

    public bool IsEnabled(Feature f) => FreeFeatures.Contains(f) || Status.ProEnabled;

    public void Reevaluate()
    {
        var token = File.Exists(_tokenPath) ? File.ReadAllText(_tokenPath) : null;
        var next = _eval.Evaluate(new EvaluationInput(token, _clock.TrustedNow(), _machine.Hash, AppInfo.BuildDateUtc, File.Exists(_revokedPath)));

        if (next.State == LicenceState.Invalid)
        {
            _log.LogWarning(4101, "Licence file rejected ({Detail}); removing it", next.Detail);
            TryDelete(_tokenPath);
            next = LicenceStatus.Free;
        }
        if (next.State != Status.State || next.DaysLeft != Status.DaysLeft)
        {
            _log.LogInformation(4100, "Licence state {Old} -> {New}", Status.State, next.State);  // never log the token or key
            Status = next;
            Changed?.Invoke(this, EventArgs.Empty);
        }
    }

    public void Install(string token)
    {
        if (_eval.Verify(token) is null) throw new InvalidDataException("The licence file is not valid for this app.");
        AtomicFile.WriteAllText(_tokenPath, token.Trim());          // temp file + File.Move(overwrite) pattern
        TryDelete(_revokedPath);
        Reevaluate();
    }

    public void MarkRevoked()
    {
        TryDelete(_tokenPath);
        File.WriteAllText(_revokedPath, "1");
        Reevaluate();
    }

    public void Remove() { TryDelete(_tokenPath); Reevaluate(); }
    public string? CurrentToken => File.Exists(_tokenPath) ? File.ReadAllText(_tokenPath) : null;
    private static void TryDelete(string p) { try { File.Delete(p); } catch (IOException) { } }
}

public sealed class LicenceRefreshWorker(LicenceService licence, LicenceApiClient api, TimeProvider clock,
                                         ILogger<LicenceRefreshWorker> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        await Task.Delay(TimeSpan.FromSeconds(20 + Random.Shared.Next(40)), clock, ct);   // after start-up settles
        var backoff = TimeSpan.FromMinutes(30);
        while (!ct.IsCancellationRequested)
        {
            licence.Reevaluate();                                   // also catches expiry while running for days
            var p = licence.Status.Payload;
            if (p is not null && clock.GetUtcNow() >= p.RefreshAfter && licence.CurrentToken is { } token)
            {
                var result = await api.RefreshAsync(token, ct);
                switch (result.Outcome)
                {
                    case RefreshOutcome.NewToken: licence.Install(result.Token!); backoff = TimeSpan.FromMinutes(30); break;
                    case RefreshOutcome.Revoked: licence.MarkRevoked(); break;
                    case RefreshOutcome.Reactivate: licence.Reevaluate(); break;
                    case RefreshOutcome.Offline:
                    case RefreshOutcome.ServerError:
                        log.LogDebug(4102, "Licence refresh deferred ({Outcome})", result.Outcome);
                        backoff = TimeSpan.FromTicks(Math.Min(backoff.Ticks * 2, TimeSpan.FromHours(12).Ticks));
                        break;
                }
            }
            await Task.Delay(backoff, clock, ct);
        }
    }
}
```
- `Reevaluate()` on a timer matters for tray apps: a subscription can expire while the app runs for three weeks.
- Marshal `Changed` to the UI thread in the view model (`Dispatcher.InvokeAsync` / `DispatcherQueue.TryEnqueue`), not in the service ([[MVVM and Dependency Injection]]).

### API client and error mapping

Not run — check before use.
```csharp
// Licensing/LicenceApiClient.cs: maps server problem types to user-facing outcomes.
using System.Net;
using System.Net.Http.Json;

public enum RefreshOutcome { NewToken, Revoked, Reactivate, Offline, ServerError }
public sealed record RefreshResult(RefreshOutcome Outcome, string? Token = null);
public sealed record ActivationResult(bool Ok, string Message, string? Token = null);

public sealed class LicenceApiClient(HttpClient http, ClockGuard clock, IMachineIdentity machine)
{
    // HttpClient configured in DI: BaseAddress = https://licence.example.com/, Timeout = 15 s, system proxy (default).

    public async Task<ActivationResult> ActivateAsync(string key, CancellationToken ct)
    {
        try
        {
            using var res = await http.PostAsJsonAsync("v1/activate",
                new { key = NormaliseKey(key), machine = machine.Hash, label = machine.FriendlyLabel }, ct);
            Observe(res);
            if (res.IsSuccessStatusCode)
                return new(true, "Pro is active on this PC. Thank you!", (await res.Content.ReadFromJsonAsync<TokenDto>(ct))!.Token);

            var problem = await res.Content.ReadFromJsonAsync<ProblemDto>(ct);
            return problem?.Type switch
            {
                var t when t?.EndsWith("/seat-limit") == true =>
                    new(false, "This key is already active on the maximum number of PCs. Deactivate one from your account page, or contact support."),
                var t when t?.EndsWith("/licence-inactive") == true =>
                    new(false, "This licence is no longer active. If you think that's wrong, contact support."),
                _ when res.StatusCode == HttpStatusCode.NotFound =>
                    new(false, "That key wasn't recognised. Check for typos, or copy it from your receipt email."),
                _ when res.StatusCode == HttpStatusCode.TooManyRequests =>
                    new(false, "Too many attempts. Wait a few minutes and try again."),
                _ => new(false, "Activation failed on our side. Try again later, or use offline activation.")
            };
        }
        catch (HttpRequestException)
        {
            return new(false, "Couldn't reach the licence server. Check your connection, or use offline activation.");
        }
        catch (TaskCanceledException) when (!ct.IsCancellationRequested)
        {
            return new(false, "The licence server took too long to answer. Try again, or use offline activation.");
        }
    }

    public async Task<RefreshResult> RefreshAsync(string token, CancellationToken ct)
    {
        try
        {
            using var res = await http.PostAsJsonAsync("v1/refresh", new { token }, ct);
            Observe(res);
            if (res.IsSuccessStatusCode) return new(RefreshOutcome.NewToken, (await res.Content.ReadFromJsonAsync<TokenDto>(ct))!.Token);
            if (res.StatusCode == HttpStatusCode.Gone) return new(RefreshOutcome.Revoked);
            if (res.StatusCode == HttpStatusCode.Conflict) return new(RefreshOutcome.Reactivate);
            return new(RefreshOutcome.ServerError);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException) { return new(RefreshOutcome.Offline); }
    }

    private void Observe(HttpResponseMessage res)
    {
        if (res.Headers.Date is { } serverTime) clock.ObserveServerTime(serverTime);
    }

    private static string NormaliseKey(string key) =>
        new string(key.Where(char.IsLetterOrDigit).ToArray()).ToUpperInvariant();   // tolerate spaces, dashes, lower case

    private sealed record TokenDto(string Token);
    private sealed record ProblemDto(string? Type, string? Title);
}
```

### Offline activation (file round trip)

For PCs with no internet or a blocking proxy:
1. In the app: Licence > "Activate offline" saves `activation-request.txt` containing the key's hash prefix (not the key), the machine hash, the app version and a nonce. It also shows the same text as a QR code for phone users.
2. On any device with internet, the user opens your activation page, pastes the key and uploads the request (or scans the QR).
3. The server returns `licence.lic` (the same signed token as online activation) for download.
4. In the app: "Load licence file…" calls `LicenceService.Install(text)`. The signature check is the same as online.

The request file is not secret, but don't put the full key in it. Emails and shared drives leak.

### Machine identity and privacy

Not run — check before use.
```csharp
// Licensing/MachineIdentity.cs
using System.Security.Cryptography;
using System.Text;
using Microsoft.Win32;

public interface IMachineIdentity { string Hash { get; } string FriendlyLabel { get; } }

public sealed class MachineIdentity : IMachineIdentity
{
    private const string ProductSalt = "myutility-machine-v1";    // per product, so hashes can't be joined across vendors

    public string Hash { get; } = Compute();
    public string FriendlyLabel { get; } = "Windows PC";          // user can rename it on the account page; don't send the machine name by default

    private static string Compute()
    {
        using var hklm = RegistryKey.OpenBaseKey(RegistryHive.LocalMachine, RegistryView.Registry64);
        using var k = hklm.OpenSubKey(@"SOFTWARE\Microsoft\Cryptography");
        var guid = k?.GetValue("MachineGuid") as string;
        if (string.IsNullOrEmpty(guid)) guid = FallbackId();
        return B64Url.Encode(SHA256.HashData(Encoding.UTF8.GetBytes(ProductSalt + "|" + guid)));
    }

    // Random ID stored per user if MachineGuid is missing (rare: some locked-down images).
    private static string FallbackId()
    {
        var path = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "MyUtility", "machine.id");
        if (File.Exists(path)) return File.ReadAllText(path);
        var id = Convert.ToHexString(RandomNumberGenerator.GetBytes(16));
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        File.WriteAllText(path, id);
        return id;
    }
}
```
- `RegistryView.Registry64` matters: a 32-bit or emulated process otherwise reads the redirected view and may get a different value.
- **Cloned VMs and imaged company PCs share a `MachineGuid`.** Those users hit the seat limit "on one PC" or share one seat by accident. Support handles it. Don't add disk serials or MAC addresses to "fix" it: they change with docks, VPNs and VMs, and they are more identifying.
- The hash is still pseudonymous personal data under the EU and UK GDPR (and may count as personal information under some US state privacy laws). List "a hashed device ID, used to count activations" in the privacy notice ([[GDPR and Data Protection for Small Apps]]).
- Don't send the computer name by default. Let the user type a label ("Gaming PC") on activation if they want to tell seats apart.

## Trial clocks

| Approach | How | Reset by a determined user? | Use |
|---|---|---|---|
| **Server-issued trial token** | `POST /v1/trials` with the machine hash returns a normal token with `kind: trial` and `expires` | Only with a new machine hash (Windows reinstall, VM) | Default. Same code path as Pro |
| Local first-run date | Store first-run time with DPAPI in `%LOCALAPPDATA%` and HKCU | Yes, by deleting two things | Offline-only apps. Accept the leaks |
| Feature-limited Free tier, no trial | No clock at all | n/a | Often the best: nothing to reset, nothing to nag about ([[Free vs Pro Feature Splits]]) |
| Usage-count trial ("50 auto-switches") | Counter in settings | Yes | Rarely worth the complexity |

- **Trials start when the user asks** ("Start 14-day Pro trial"), not at install. Users who install and forget don't burn their trial.
- **Trial ended** is shown once as a dialog with "Buy Pro" and "Keep using Free". After that, a quiet line in Settings. No countdown pop-ups each launch ([[Paywalls and Upgrade Prompts in Desktop Apps]]).
- Server-side rules (one trial per machine hash per product, rate limits) are in [[Licence Server and Activation Backend]].

## Tamper resistance: what's worth doing

| Measure | Worth it? | Why |
|---|---|---|
| Ed25519 signature check on the token | **Yes** | Stops key generators and edited licence files. Cheap |
| Machine binding via hashed `MachineGuid` | **Yes** | Stops one file being shared on a forum |
| Background refresh and revocation | **Yes** | Handles refunds, chargebacks and leaked keys |
| Clock guard with tolerance | **Yes**, for subscriptions and trials | Stops casual rollback |
| Checking the licence in a few places (feature gate, plus a second check inside a Pro service) | Mild yes | Makes the simplest one-line patch insufficient. Cheap |
| Server-side Pro features (cloud sync, online profiles) | **Yes**, if the product has them | The only truly enforceable part |
| Obfuscators (ConfuserEx-style), packers, encrypted assemblies | **No** | Antivirus false positives, slower start-up, harder crash reports ([[Antivirus False Positives]]) |
| Anti-debugging, integrity self-hashing | **No** | Broken by any cracker in minutes. Breaks with updates and security tools |
| Native AOT "to hide the code" | Only for its own sake | Slightly harder to patch than IL. Not a licensing feature |

Expect cracks if the app sells well. The reply is a good update cadence and a fair price, not a DRM arms race ([[Licensing and Anti-Piracy]]).

## Testing

Not run — check before use.
```csharp
// tests/Licensing/LicenceEvaluatorTests.cs (xUnit). A test key pair is generated per test run; never the real key.
using Org.BouncyCastle.Crypto.Generators;
using Org.BouncyCastle.Crypto.Parameters;
using Org.BouncyCastle.Crypto.Signers;
using Org.BouncyCastle.Security;
using System.Text.Json;

public class LicenceEvaluatorTests
{
    private static readonly DateTimeOffset Now = new(2026, 11, 28, 12, 0, 0, TimeSpan.Zero);
    private readonly Ed25519PrivateKeyParameters _priv;
    private readonly LicenceEvaluator _eval;

    public LicenceEvaluatorTests()
    {
        var gen = new Ed25519KeyPairGenerator();
        gen.Init(new Ed25519KeyGenerationParameters(new SecureRandom()));
        var pair = gen.GenerateKeyPair();
        _priv = (Ed25519PrivateKeyParameters)pair.Private;
        var pub = ((Ed25519PublicKeyParameters)pair.Public).GetEncoded();
        _eval = new LicenceEvaluator(new Dictionary<string, byte[]> { ["test-1"] = pub }, "myutility", TimeSpan.FromDays(14));
    }

    private string Sign(LicencePayload p)
    {
        var body = JsonSerializer.SerializeToUtf8Bytes(p, new JsonSerializerOptions(JsonSerializerDefaults.Web));
        var s = new Ed25519Signer(); s.Init(true, _priv); s.BlockUpdate(body, 0, body.Length);
        return $"v1.{B64Url.Encode(body)}.{B64Url.Encode(s.GenerateSignature())}";
    }

    private LicencePayload Sub(DateTimeOffset? expires) =>
        new(1, "test-1", "lic_1", "myutility", "pro", "M1", "subscription", Now.AddDays(-30), null, expires, Now.AddDays(3));

    [Fact] public void Valid_subscription_is_pro() =>
        Assert.Equal(LicenceState.Pro, _eval.Evaluate(new(Sign(Sub(Now.AddDays(5))), Now, "M1", Now, false)).State);

    [Fact] public void Expired_inside_grace_is_grace() =>
        Assert.Equal(LicenceState.ProGrace, _eval.Evaluate(new(Sign(Sub(Now.AddDays(-3))), Now, "M1", Now, false)).State);

    [Fact] public void Expired_after_grace_is_free() =>
        Assert.Equal(LicenceState.Free, _eval.Evaluate(new(Sign(Sub(Now.AddDays(-20))), Now, "M1", Now, false)).State);

    [Fact] public void Other_machine_needs_reactivation() =>
        Assert.Equal(LicenceState.NeedsReactivation, _eval.Evaluate(new(Sign(Sub(null)), Now, "M2", Now, false)).State);

    [Fact] public void Edited_payload_is_invalid()
    {
        var parts = Sign(Sub(Now.AddDays(5))).Split('.');
        var forged = $"v1.{B64Url.Encode(JsonSerializer.SerializeToUtf8Bytes(Sub(null)))}.{parts[2]}";
        Assert.Equal(LicenceState.Invalid, _eval.Evaluate(new(forged, Now, "M1", Now, false)).State);
    }
}
```
- Test `ClockGuard` with `FakeTimeProvider`: advance, persist, then set the time back 3 days and assert `TrustedNow()` returns the remembered time.
- Run a manual matrix before release: offline start with each state, server down, proxy, clock moved back, Windows reinstall (new VM), refund (revoke in the admin page) and seat limit.
- Keep a **debug-only** "Licence simulator" menu (`#if DEBUG`) that injects each state, so UI work doesn't need real tokens. Make sure it can't exist in Release builds.

## Same design in Tauri 2 and Electron

The architecture (pure evaluator, service, gate, refresh worker, clock guard) is language-neutral. Only verification and storage change.

### Tauri 2: verify in Rust, never in the webview

The webview is the easiest part to tamper with and the least trusted. Keep the token, verification and the feature gate in Rust; expose a read-only `licence_status` command.

Not run — check before use. (Crate: `ed25519-dalek` 2.x, `base64` 0.22, `serde_json`; check current versions.)
```rust
// src-tauri/src/licence.rs
use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine};
use ed25519_dalek::{Signature, Verifier, VerifyingKey};
use serde::Deserialize;

#[derive(Deserialize, Clone)]
pub struct Payload {
    pub v: u32, pub kid: String, pub product: String, pub tier: String,
    pub machine: String, pub kind: String,
    pub expires: Option<String>,            // RFC 3339; parse with time/chrono before comparing
}

const KEYS: &[(&str, [u8; 32])] = &[
    ("2026-a", [0u8; 32]),                  // replace with the real public key bytes
];

pub fn verify(token: &str, product: &str) -> Option<Payload> {
    let mut parts = token.trim().split('.');
    let (Some("v1"), Some(body_b64), Some(sig_b64), None) =
        (parts.next(), parts.next(), parts.next(), parts.next()) else { return None };
    let body = URL_SAFE_NO_PAD.decode(body_b64).ok()?;
    let sig_bytes: [u8; 64] = URL_SAFE_NO_PAD.decode(sig_b64).ok()?.try_into().ok()?;
    let p: Payload = serde_json::from_slice(&body).ok()?;
    let key = KEYS.iter().find(|(k, _)| *k == p.kid)?.1;
    let vk = VerifyingKey::from_bytes(&key).ok()?;
    vk.verify(&body, &Signature::from_bytes(&sig_bytes)).ok()?;   // the original bytes, never re-serialised
    (p.product == product).then_some(p)
}

#[tauri::command]
pub fn licence_status(state: tauri::State<'_, crate::AppState>) -> crate::LicenceStatusDto {
    state.licence.read().unwrap().to_dto()     // state, days left, tier; never the token
}
```
- Store the token in the app data dir (`app.path().app_data_dir()`); it is signed, so it needn't be secret. Store the **key** (if you keep it for one-click reactivation) in the OS credential store (`keyring` crate).
- Gate Pro work in Rust commands too: a patched frontend that shows a Pro button should still get "not licensed" from the command.

### Electron: Node's crypto verifies Ed25519 natively

Not run — check before use.
```javascript
// main/licence.js — runs in the main process only; renderers get state through IPC.
const crypto = require('node:crypto');

const PUBLIC_KEYS = {
  '2026-a': crypto.createPublicKey({
    key: Buffer.from('MCowBQYDK2VwAyEA_REPLACE_WITH_DER_BASE64', 'base64'),   // SPKI DER of the Ed25519 key
    format: 'der', type: 'spki',
  }),
};

function verify(token, product) {
  const parts = token.trim().split('.');
  if (parts.length !== 3 || parts[0] !== 'v1') return null;
  const body = Buffer.from(parts[1], 'base64url');
  const sig = Buffer.from(parts[2], 'base64url');
  let p;
  try { p = JSON.parse(body.toString('utf8')); } catch { return null; }
  const key = PUBLIC_KEYS[p.kid];
  if (!key || sig.length !== 64) return null;
  // Ed25519: algorithm argument must be null.
  return crypto.verify(null, body, key, sig) && p.product === product ? p : null;
}

module.exports = { verify };
```
- Expose only `licence:get-status` and `licence:activate` over `ipcMain.handle`; never let the renderer pass a token that main trusts without verifying.
- `safeStorage.encryptString()` protects a stored key with DPAPI on Windows and the Keychain on macOS.

## Microsoft Store builds

A Store build should use the Store's own licence (no keys, no activation server for that channel). Keep the `IFeatureGate` shape and swap the licence source.

Not run — check before use. (Windows.Services.Store from a packaged .NET 10 desktop app with a Windows 10 19041+ TFM.)
```csharp
using Windows.Services.Store;
using WinRT.Interop;

public sealed class StoreLicenceSource
{
    private StoreContext? _ctx;

    public async Task<bool> HasProAsync(nint ownerHwnd)
    {
        _ctx ??= StoreContext.GetDefault();
        InitializeWithWindow.Initialize(_ctx, ownerHwnd);               // required for desktop (non-UWP) apps
        var lic = await _ctx.GetAppLicenseAsync();
        // Durable add-on "pro" (Store ID placeholder); a paid app would check lic.IsActive && !lic.IsTrial instead.
        return lic.AddOnLicenses.Values.Any(a => a.SkuStoreId.StartsWith("9NXXXXXXXXXX") && a.IsActive);
    }

    public async Task<StorePurchaseStatus> BuyProAsync(nint ownerHwnd)
    {
        _ctx ??= StoreContext.GetDefault();
        InitializeWithWindow.Initialize(_ctx, ownerHwnd);
        var result = await _ctx.RequestPurchaseAsync("9NXXXXXXXXXX");   // add-on Store ID
        return result.Status;
    }
}
```
- Decide the channel at build time (`<DefineConstants>STORE</DefineConstants>`) or at run time (packaged with Store identity). Don't show "Enter licence key" in the Store build; Store policy expects Store purchases for digital goods sold in the app (**check the current Microsoft Store policy** for exceptions).
- Cross-channel upgrades (bought direct, now using the Store build) need your own account system; most small apps simply don't support them.

## Activation UX that feels effortless

The best activation is the one the user never types. Patterns from polished paid utilities (see [[Sleek Desktop App UI References]] and [[What Makes a UI Feel Sleek - Patterns and Recipes]] for the visual side):

| Pattern | How |
|---|---|
| Activate from the receipt email | Email contains `myutility://activate?code=<one-time code>`; the app validates the code format, shows "Activate Pro on this PC?", then calls the server ([[Windows Paths Registry and Protocol Handlers Reference]]) |
| Paste detection | When the licence page opens and the clipboard holds something shaped like a key, show "Use the key from your clipboard?" (read the clipboard only on that page, only on open) |
| Forgiving input | Accept spaces, dashes, lower case and the whole email line; normalise before sending |
| Instant feedback | Button shows a spinner within 100 ms; success state shows the tier, seats used ("2 of 3 PCs") and a link to manage devices |
| Clear failure | One sentence that says what happened and what to do, with a "Copy details" button for support |
| No restart | Features unlock live through `IFeatureGate.Changed` |

## Decision guide

| If… | Then… |
|---|---|
| Perpetual licence with updates for a year | `Kind: perpetual`, `UpdatesUntil`, refresh rarely (30 days), never downgrade offline |
| Subscription | `Expires` = period end, 14-day grace, refresh every 3–7 days |
| Users offline for months | Perpetual, or long token lifetime + offline file activation |
| Sold on the Microsoft Store too | Store licence check for Store installs, your token for direct sales ([[Licensing and Anti-Piracy]]) |
| App that stores user data (notes, secrets, documents) | Licensing never gates opening, reading or export. Only extras (sync, sharing) |
| Using Keygen or Polar instead of your own server | Keep the same `LicenceService`/`IFeatureGate` shape. Swap `LicenceApiClient` and the verifier for the provider's format |

## Errors and fixes

| Symptom | Cause | Fix |
|---|---|---|
| Valid licence shows Free after an update | New build date past `UpdatesUntil`, or public key table lost the old `kid` | Show `UpdatesExpired` explicitly. Keep old keys in the table |
| Everyone shows NeedsReactivation after an update | Machine hash formula changed, or 32/64-bit registry view differs | Never change the formula. Version it (`-v1`) and accept both during migration |
| Pro lost while offline on a plane | Refresh failure treated as revocation | Only `410 Gone` revokes. Network errors are "offline" |
| Activation fails behind a company proxy | Custom `HttpClientHandler` without the system proxy | Use the default handler (system proxy). Offer offline activation |
| Trial resets on every reinstall | Local-only trial | Server-issued trials |
| Clock warning for travellers | Tolerance too small | 24 hours or more. UTC everywhere |
| Signature fails on a valid token | Re-serialised JSON before verifying | Verify the original bytes from the token |
| UI doesn't update after activation | `Changed` raised on a worker thread | Marshal to the UI thread in the view model |

## Checklist
- [ ] Start-up evaluation is offline and under a few ms. No network before first frame.
- [ ] Every state has a badge, banner rule and action. Wording reviewed.
- [ ] User data stays readable and exportable in every state.
- [ ] Public key table has the current and next `kid`. No private key in the repo.
- [ ] Refresh worker: jitter, backoff, re-evaluates expiry while running.
- [ ] Offline activation tested end to end.
- [ ] Machine hash uses `Registry64`, a product salt, and is listed in the privacy notice.
- [ ] Debug licence simulator excluded from Release.
- [ ] No obfuscator or packer in the pipeline.

## Worked example
**Goal:** add a Pro tier to a focus-timer tray app. Free: manual timer presets and one hotkey. Pro: sessions that start automatically when a chosen work app opens, and custom sound packs. Licences are perpetual with one year of updates, sold through a licence server ([[Licence Server and Activation Backend]]).

**Step 1 — list the gated features in one place.**

Not run — check before use.
```csharp
// Licensing/Feature.cs
public enum Feature { AutoSessionsPerApp, CustomSoundPacks, UnlimitedHotkeys }

public sealed class FeatureGate(ILicenceService licences) : IFeatureGate
{
    static readonly HashSet<Feature> ProOnly = [Feature.AutoSessionsPerApp, Feature.CustomSoundPacks, Feature.UnlimitedHotkeys];

    public bool IsEnabled(Feature f) => !ProOnly.Contains(f) || licences.Current.ProEnabled;
    public event Action? Changed { add => licences.StateChanged += value; remove => licences.StateChanged -= value; }
}
```

**Step 2 — use the gate where the feature runs, not just in the UI.** The app watcher checks the gate before starting a session; the settings page shows the Pro-only rows with a lock icon and an "Upgrade" link instead of hiding them.

Not run — check before use.
```csharp
// In AppWatcher (a BackgroundService)
if (app is not null && _gate.IsEnabled(Feature.AutoSessionsPerApp)
    && _presets.TryGetForExe(app.ExeName, out var preset))
{
    _timer.Start(preset);
}
```

**Step 3 — test the states that matter with a fake clock.** The two that cause support mail are "updates ended" (a perpetual licence running a newer build) and a clock rollback.

Not run — check before use.
```csharp
[Fact]
public void Perpetual_licence_on_a_build_after_updatesUntil_is_UpdatesExpired()
{
    var token = TestTokens.Perpetual(updatesUntil: new DateTimeOffset(2026, 12, 31, 0, 0, 0, TimeSpan.Zero));
    var eval = TestTokens.Evaluator();

    var status = eval.Evaluate(new EvaluationInput(
        Token: token,
        TrustedNow: new DateTimeOffset(2027, 3, 1, 0, 0, 0, TimeSpan.Zero),
        MachineHash: TestTokens.Machine,
        BuildDate: new DateTimeOffset(2027, 2, 15, 0, 0, 0, TimeSpan.Zero),   // build newer than updatesUntil
        RevokedFlag: false));

    Assert.Equal(LicenceState.UpdatesExpired, status.State);
}

[Fact]
public void Clock_moved_back_a_week_uses_the_remembered_time()
{
    var clock = new FakeTimeProvider(new DateTimeOffset(2027, 1, 10, 12, 0, 0, TimeSpan.Zero));
    var guard = new ClockGuard(clock, new InMemoryClockStore());
    _ = guard.TrustedNow();                         // remembers 2027-01-10
    clock.SetUtcNow(clock.GetUtcNow().AddDays(-7)); // user winds the clock back

    Assert.Equal(new DateTimeOffset(2027, 1, 10, 12, 0, 0, TimeSpan.Zero), guard.TrustedNow());
}
```
(`TestTokens`, `InMemoryClockStore` and the `ClockGuard` constructor shape are test helpers you write against the code above; adjust to your actual signatures.)

**Step 4 — wire the UI per state** using the states table: a "Pro" badge in the tray tooltip, a one-time "Trial ended" dialog, a "Download 2.3" link for `UpdatesExpired`. Never remove saved Pro presets when Pro turns off.

**Step 5 — check the privacy side.** The machine hash is a salted hash, never the raw serial or MAC; the diagnostics bundle includes the licence *state* and `kid`, never the token.

**Notes app variant:** gate only convenience features (sync, extra notebooks, themes). Opening, reading and exporting notes must always work, even when the licence is invalid, so users can never lose access to their own writing. The same rule applies to any app that holds user data, such as an authenticator.

## Worked example 2: a Tauri 2 sprite-sheet tool for indie game developers

**Goal:** a Tauri app that packs sprite sheets. Free: up to 64 sprites per sheet. Pro (perpetual, one year of updates): unlimited sprites, CLI export for build pipelines. Sold through a merchant of record that issues licence keys, with your own small server signing Ed25519 tokens.

1. **Rust owns the licence.** `licence::verify` above runs at start-up on the stored token; the result lives in `AppState` behind an `RwLock`. The frontend calls `licence_status` to draw the badge.
2. **Gate in the command that does the work.** `pack_sheet(sprites)` checks `sprites.len() > 64 && !state.pro()` and returns a typed error `"needs-pro"`; the frontend shows the upgrade sheet. A patched frontend gains nothing.
3. **CLI mode respects the same token.** `spritepack --cli pack ./sprites` reads the same token file; CI machines are treated as seats, so the docs explain "one seat per build server" and offer offline activation for air-gapped build agents.
4. **Updates-ended rule.** The build date is embedded at compile time (`env!("BUILD_DATE")` set by CI); a perpetual licence with `updates_until` earlier than the build date shows "Your licence covers versions released before 2027-12-01" with a download link for the last covered version.
5. **Tests.** Rust unit tests generate a key pair (`SigningKey::generate`), sign payloads and cover every state, mirroring the C# tests above.

## What great looks like

| Area | Acceptance bar |
|---|---|
| Honest users | Never see a licence prompt during normal use; start-up never waits on the network; offline for a month changes nothing for a perpetual licence |
| States | Every state in the table has a badge, a banner rule and one clear action; wording reviewed for blame-free tone |
| Data safety | Losing Pro never hides, deletes or locks user data; export always works |
| Security | Ed25519 signature over the exact token bytes; key table with rotation; gate enforced where the work happens (service/command), not only in the UI |
| Privacy | Salted machine hash; no raw serials, MACs or computer names sent by default; token and key never logged |
| Recovery | Reactivation after reinstall is one click; seat management is self-service; offline activation works end to end |
| Tests | Evaluator states, clock rollback and forged tokens covered by unit tests with a fake clock and a test key pair |

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Checking the licence online in `Main` or `OnStartup` | Offline evaluation at start-up; background refresh |
| Treating a network error as "licence invalid" | Only an explicit revocation response revokes |
| HMAC with a secret embedded in the app | Asymmetric signatures (Ed25519); only the public key ships |
| Using `DateTime.Now` for expiry | `TimeProvider` + UTC + clock guard |
| Verifying a re-serialised JSON object | Verify the original bytes from the token |
| Putting `if (IsPro)` in dozens of view models | One `Feature` enum and `IFeatureGate` |
| Recommending an obfuscator or anti-debug | No; they cause AV false positives and don't stop crackers |
| Machine ID from MAC address or disk serial | Salted hash of `MachineGuid` (Registry64) with a random fallback |
| Verifying licences in the Tauri/Electron renderer | Verify and gate in Rust or the Electron main process |
| Selling keys inside a Microsoft Store build | Use Store add-ons and `StoreContext` there |

## Pitfalls
- **Licensing code spread through view models** (`if (licence.IsPro)` in 40 places). Use `IFeatureGate` and one `Feature` enum, so Free/Pro splits can change in one file.
- **Checking the licence on the UI thread with a network call.** The app hangs for 15 s on a bad connection.
- **Logging tokens or keys.** Log state changes and EventIds only ([[Logging and Telemetry for Desktop Apps]]).
- **Assuming `DateTime.Now` is honest or local time is fine.** Use `TimeProvider` and UTC, plus the clock guard.
- **Hard downgrades in the middle of a session.** If the state drops while the app runs, finish the current action, then switch.
- **"Your licence is invalid" messages that blame the user.** Most failures are your server, their network, or a reinstall.
- **Forgetting `InitializeWithWindow` for `StoreContext` in desktop apps.** Purchase dialogs fail or appear behind the window.
- **Embedding the build date from the developer's clock.** Set it in CI from the tag or commit time so "updates ended" is predictable.
- **Different licence logic in the CLI and the GUI.** Share one library so a key works the same in both.

## FAQ
**Should the app check the licence online at start-up?** No. Evaluate the saved token offline at start-up and refresh in the background later. A network failure must never downgrade a valid token.

**Is .NET's built-in crypto enough for Ed25519?** Not in .NET 10, which added ML-KEM, ML-DSA and SLH-DSA but not Ed25519. Use BouncyCastle.Cryptography or NSec (see the Unverified list).

**How do I stop clock rollback resetting a trial?** Remember the latest trusted time and use it when the clock goes back more than a day; better, make trials server-issued tokens. Local-only trials can always be reset, so keep them generous and simple.

**Should I obfuscate the licensing code?** No. Obfuscators and packers cause antivirus false positives ([[Antivirus False Positives]]) and determined crackers patch .NET anyway. Make buying easier than cracking.

**What happens after a Windows reinstall?** The machine hash changes, the state becomes `NeedsReactivation`, and one click reactivates if the key is stored. The server should free the old seat automatically after a while.

**How many machines per licence?** A business decision; 2–3 personal machines is common for utilities. See [[Licensing and Anti-Piracy]] and [[Free vs Pro Feature Splits]].

**Can I log the licence key for support?** Never. Log state changes and EventIds; show the last four characters in the UI if users need to tell keys apart. See [[Logging and Telemetry for Desktop Apps]].

**Store version — use this or the Store's licensing?** Inside a Store build, use the Store's add-on and licence APIs and keep this code for the direct-download build. See [[In-app Purchases and Subscriptions]].

**Does Node or Rust need extra libraries for Ed25519?** Node's built-in `crypto.verify(null, …)` supports Ed25519; Rust uses `ed25519-dalek` (or `ring`). .NET 10 needs BouncyCastle or NSec.

**Can I use a merchant of record's licence API directly?** Yes: Lemon Squeezy, Paddle, Polar and Keygen expose activation/validation APIs. Wrap them behind the same `LicenceApiClient` interface and cache a signed result where the provider offers one; otherwise cache your own state with the clock guard.

## Unverified / changes fast
- Whether .NET 11 (released 2026-11-10) added a built-in Ed25519 type: not checked.
- `ed25519-dalek` 2.x API (`VerifyingKey::from_bytes`, `Signature::from_bytes`), `StoreContext` add-on property names (`SkuStoreId`) and current Store policy on external licence keys.
- .NET 10 has no built-in Ed25519 type: the search on 2026-11-28 found third-party guides saying so and Microsoft's .NET 10 notes listing only ML-KEM, ML-DSA and SLH-DSA as new asymmetric algorithms. An official "not supported" statement wasn't found, and .NET 11 status is **unverified**. Check `System.Security.Cryptography` before adding a dependency.
- BouncyCastle `Ed25519Signer` API names are from the existing vault note and memory (**unverified** against the latest 2.x).
- `Microsoft.Extensions.TimeProvider.Testing` package name for `FakeTimeProvider` is from memory (**unverified**).
- PECR (UK), ePrivacy and GDPR (EU/UK) treatment of hashed device IDs is general guidance, not legal advice.

## Real-world references
- [[Paid Utility Teardowns]] — how shipped paid utilities present Free vs Pro and handle activation.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — licence checks that stay out of the way in real apps.
- [[Standards, RFCs and Specs Every App Developer Meets]] — RFC 8032 (Ed25519) and related token formats.
- [[Secure Coding Quick Checks by Stack]] and [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] — Build Kit checks for the crypto and time handling here.
- [[Reusable Feature Blueprints]] — the Build Kit's licence/feature-gate blueprint.
- `TimeProvider` overview: https://learn.microsoft.com/en-us/dotnet/standard/datetime/timeprovider-overview
- RFC 8032 (EdDSA): https://www.rfc-editor.org/rfc/rfc8032

## Sources
- https://learn.microsoft.com/en-us/dotnet/core/whats-new/dotnet-10/libraries — .NET 10 crypto additions (search result 2026-11-28)
- https://devblogs.microsoft.com/dotnet/post-quantum-cryptography-in-dotnet/ — ML-KEM, ML-DSA, SLH-DSA in .NET 10 (search result 2026-11-28)
- https://github.com/dotnet/runtime/issues/14741 — open request for Ed25519 in the BCL (search result 2026-11-28)
- https://www.nuget.org/packages/BouncyCastle.Cryptography — managed Ed25519 (general knowledge)
- https://learn.microsoft.com/en-us/dotnet/standard/datetime/timeprovider-overview — `TimeProvider` (general knowledge)
- https://nodejs.org/api/crypto.html#cryptoverifyalgorithm-data-key-signature-callback — Node `crypto.verify` with Ed25519 (general knowledge)
- https://docs.rs/ed25519-dalek — Rust Ed25519 (general knowledge; not re-fetched 2026-12)
- https://learn.microsoft.com/en-us/windows/apps/develop/store/in-app-purchases — `StoreContext` from desktop apps, `InitializeWithWindow` (general knowledge; not re-fetched 2026-12)

## Related
- [[Sleek Desktop App UI References]] · [[What Makes a UI Feel Sleek - Patterns and Recipes]] — licence and upgrade screens that feel polished
- [[Cross-Platform Desktop Frameworks Compared]]
- [[Licensing and Anti-Piracy]] — models, providers, payload design, server sketch
- [[Licence Server and Activation Backend]] — endpoints, key rotation, trials, refunds
- [[Free vs Pro Feature Splits]] · [[Paywalls and Upgrade Prompts in Desktop Apps]] · [[Subscriptions vs One-Time vs Lifetime Deals]]
- [[Local Data Storage and Encryption]] — DPAPI and atomic writes
- [[Crypto Libraries - Don't Roll Your Own]] · [[Customer Support and Refunds Playbook]]
- [[Desktop App Engineering MOC]]
