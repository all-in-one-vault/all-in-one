---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [software, architecture, configuration]
source: claude-chat
cssclasses: [sec-architecture]
type: guide
summary: "How to separate app config, user settings, feature flags and entitlements in a .NET 10 desktop app: configuration layering, validated options (including the AOT-friendly source generators), Microsoft.FeatureManagement 4.x with the feature_management schema, a signed remote flag file with kill switches, and flag hygiene."
use-when: ["adding an appsettings.json or environment-specific config", "adding a kill switch or a staged rollout to a desktop app", "deciding between IOptions, IOptionsSnapshot and IOptionsMonitor", "storing and upgrading user settings", "making sure config files can never unlock paid features"]
stack: [csharp, dotnet, wpf, typescript, luau, python]
level: intermediate
---

# Configuration and Feature Flags

> [!summary] TL;DR
> - Four different things, four owners: **app config** (you, per build), **user settings** (the user, via UI), **feature flags** (you, remotely, without a release) and **entitlements** (the signed licence). Never mix them.
> - Use **typed options** with validation and `ValidateOnStart`; inject `IOptionsMonitor<T>` for anything that can reload. No `config["Some:Key"]` strings in business code.
> - **No secrets in shipped config.** Anything in `appsettings.json` is public.
> - Remote flags for a desktop app = a **signed JSON file on your CDN**, cached locally, with built-in defaults. **Kill switches default on, release toggles default off.**
> - Every release toggle gets an owner and an expiry; delete the flag *and* the dead code path within one or two releases.

## Use this note when

- You add any setting, environment switch or "turn this off remotely" capability.
- You want a staged rollout (beta channel, 20% of users) for a risky feature such as a new overlay renderer.
- **Read instead:** [[Notifications Settings Logging and System Integration]] for the user-settings UI and storage location, [[Free vs Pro Feature Splits]] and [[Licensing and Anti-Piracy]] for entitlements, [[Analytics Crash Reporting and Experiments]] for A/B testing, [[Local Data Storage and Encryption]] for secrets.

## Four things that get confused

| Thing | Owned by | Changes when | Example | Lives in |
|---|---|---|---|---|
| **App configuration** | You, the developer | Per build, environment or support case | API base URL, log level, update channel URL | `appsettings.json`, env vars, command line |
| **User settings** | The user | Any time, through the UI | Theme, hotkeys, auto-lock minutes | `%APPDATA%\MyApp\settings.json`, versioned. See [[Notifications Settings Logging and System Integration]] |
| **Feature flags** | You, remotely or per build | Without a release | "New overlay renderer", kill switch for the breach checker | Flag file or service, cached locally |
| **Entitlements** | The licence | Purchase, renewal, refund | Pro: unlimited profiles | Signed licence token, verified offline |

Entitlements aren't really configuration. They come from the licence, not a flag file. See [[Free vs Pro Feature Splits]] and [[Licensing and Anti-Piracy]]. Never let a user-editable file unlock paid features.

```mermaid
flowchart LR
    subgraph Dev["You control"]
        AC[App config<br/>appsettings.json]
        FF[Feature flags<br/>signed flags.json]
    end
    subgraph User["User controls"]
        US[User settings<br/>settings.json v3]
    end
    subgraph Licence["Licence controls"]
        EN[Entitlements<br/>signed licence]
    end
    AC --> APP[App behaviour]
    FF --> APP
    US --> APP
    EN --> APP
```

## Configuration layering in .NET

The Generic Host builds configuration in layers. **Later sources override earlier ones.**

```mermaid
flowchart LR
    A[Defaults in code<br/>options class initialisers] --> B[appsettings.json<br/>shipped with the app]
    B --> C[appsettings.Production.json<br/>or .Development.json]
    C --> D[Remote config cache<br/>signed JSON, optional]
    D --> E[Environment variables<br/>MYAPP_ prefix]
    E --> F[Command line<br/>--Logging:LogLevel:Default=Debug]
```

Not run — check before use.
```csharp
var builder = Host.CreateApplicationBuilder(args);
builder.Configuration
    .AddJsonFile("appsettings.json", optional: false, reloadOnChange: false)
    .AddJsonFile($"appsettings.{builder.Environment.EnvironmentName}.json", optional: true)
    .AddJsonFile(RemoteConfigCache.Path, optional: true, reloadOnChange: true)  // written by our updater
    .AddEnvironmentVariables(prefix: "MYAPP_")
    .AddCommandLine(args);
```

`Host.CreateApplicationBuilder` already adds JSON, environment variables and the command line. Re-adding them as above puts them in *your* order, after the remote cache. Make sure that's what you want.

**Desktop specifics:**
- `appsettings.json` path: the host uses the **content root**, which defaults to the current directory. A shortcut or the Startup folder can start your app with a different working directory, so set `ContentRootPath = AppContext.BaseDirectory` in `HostApplicationBuilderSettings`.
- The environment defaults to `Production`. Set `DOTNET_ENVIRONMENT=Development` in your launch profile, not in shipped files.
- For single-file publish, mark `appsettings.json` as `CopyToOutputDirectory` and `ExcludeFromSingleFile=true`, or embed defaults in code.

Not run — check before use.
```csharp
var builder = Host.CreateApplicationBuilder(new HostApplicationBuilderSettings
{
    Args = args,
    ContentRootPath = AppContext.BaseDirectory,   // don't depend on the working directory
});
```

## The options pattern

Not run — check before use.
```csharp
public sealed class UpdateOptions
{
    public const string Section = "Updates";

    [Required, Url] public string FeedUrl { get; set; } = "https://updates.example.com/stable";
    [Range(1, 168)] public int CheckIntervalHours { get; set; } = 12;
    public bool AllowPrerelease { get; set; }
}

builder.Services.AddOptions<UpdateOptions>()
    .Bind(builder.Configuration.GetSection(UpdateOptions.Section))
    .ValidateDataAnnotations()
    .Validate(o => !o.AllowPrerelease || o.FeedUrl.Contains("/beta", StringComparison.Ordinal),
              "Prerelease updates require the beta feed")
    .ValidateOnStart();   // fail at startup, not three hours later in a timer
```

Which interface to inject:

| Interface | Lifetime | Sees changes? | Use in a desktop app |
|---|---|---|---|
| `IOptions<T>` | Singleton | No, it's read once | Values that never change at runtime |
| `IOptionsSnapshot<T>` | **Scoped** | Per scope | Rarely, because desktop apps seldom create scopes |
| `IOptionsMonitor<T>` | Singleton | Yes: `CurrentValue` plus `OnChange` | Anything that can reload: remote config, flags |

Not run — check before use.
```csharp
public sealed class UpdateScheduler : IDisposable
{
    private readonly IDisposable? _sub;
    private TimeSpan _interval;

    public UpdateScheduler(IOptionsMonitor<UpdateOptions> opts)
    {
        _interval = TimeSpan.FromHours(opts.CurrentValue.CheckIntervalHours);
        _sub = opts.OnChange(o => _interval = TimeSpan.FromHours(o.CheckIntervalHours));
    }
    public void Dispose() => _sub?.Dispose();
}
```

`OnChange` can fire **more than once per file save** (file watchers raise duplicate events) and on a thread-pool thread. Make handlers idempotent and marshal to the UI thread if they touch UI.

### Trimming / Native AOT friendly options

`Bind` and `ValidateDataAnnotations` use reflection. For trimmed or AOT-published utilities ([[Native Interop - P-Invoke, C++ and Native AOT]], [[Performance and App Size]]), .NET 8+ offers two source generators:

Not run — check before use.
```xml
<PropertyGroup>
  <!-- Generates binding code for Configure/Bind/Get calls instead of reflection -->
  <EnableConfigurationBindingGenerator>true</EnableConfigurationBindingGenerator>
</PropertyGroup>
```

Not run — check before use.
```csharp
// Compile-time generated validator for the DataAnnotations on UpdateOptions
[OptionsValidator]
public sealed partial class UpdateOptionsValidator : IValidateOptions<UpdateOptions> { }

builder.Services.AddOptions<UpdateOptions>()
    .Bind(builder.Configuration.GetSection(UpdateOptions.Section))
    .ValidateOnStart();
builder.Services.AddSingleton<IValidateOptions<UpdateOptions>, UpdateOptionsValidator>();
```

*Attribute and property names are from memory of .NET 8; check before relying on them.*

**Rules:**
- **No secrets in configuration files.** Anything shipped in `appsettings.json` is public. Per-user secrets (tokens) go in DPAPI or Credential Manager ([[Local Data Storage and Encryption]]). App-level secrets shouldn't be in a desktop client at all, so put them behind your server.
- Bind to **typed options**, never `IConfiguration["Some:Key"]` scattered through the code (magic strings).
- **Validate at startup** with `ValidateOnStart`. Bad config should fail loudly with a clear log line.
- Core code takes `IOptions<T>`/`IOptionsMonitor<T>` (from `Microsoft.Extensions.Options`), never `IConfiguration`.

## User settings: versioned and migrated

User settings are *data the user owns*, not configuration. Treat them like a tiny document with a schema version, so v3 of your app can read a v1 file.

Not run — check before use.
```csharp
public sealed record UserSettings
{
    public int SchemaVersion { get; init; } = 3;
    public string Theme { get; init; } = "system";
    public TimeSpan AutoLockAfter { get; init; } = TimeSpan.FromMinutes(5);
    public IReadOnlyList<HotkeyBinding> Hotkeys { get; init; } = [];
}

public static class SettingsMigrator
{
    // Each step upgrades exactly one version, operating on raw JSON so old shapes still parse
    private static readonly Dictionary<int, Func<JsonObject, JsonObject>> Steps = new()
    {
        [1] = j => { j["Theme"] = j["DarkMode"]?.GetValue<bool>() == true ? "dark" : "light"; j.Remove("DarkMode"); return j; },
        [2] = j => { j["AutoLockAfter"] = TimeSpan.FromMinutes(j["AutoLockMinutes"]?.GetValue<int>() ?? 5).ToString(); j.Remove("AutoLockMinutes"); return j; },
    };

    public static UserSettings Load(string json)
    {
        var node = JsonNode.Parse(json)!.AsObject();
        var version = node["SchemaVersion"]?.GetValue<int>() ?? 1;
        while (Steps.TryGetValue(version, out var step)) { node = step(node); node["SchemaVersion"] = ++version; }
        return node.Deserialize<UserSettings>() ?? new UserSettings();
    }
}
```

Back up the old file before writing the migrated one, write atomically, and never *downgrade* silently: if `SchemaVersion` is newer than the app knows, open read-only and warn ("This settings file was written by a newer version"). Atomic write code is in [[Local Data Storage and Encryption]].

## Feature flags

### Kinds of flags

| Kind | Lifespan | Example | Default when unknown |
|---|---|---|---|
| **Release toggle** | Weeks, then deleted | New profile editor behind a flag while finishing it | Off |
| **Experiment** | One test | Onboarding variant A/B ([[Analytics Crash Reporting and Experiments]]) | Control |
| **Ops / kill switch** | Permanent | Disable an integration if its API misbehaves; turn off a feature for one app or game that reacts badly to it | **Feature on**, so a missing flag file doesn't break users |
| **Permission / beta** | Long-lived | Beta channel users get early features | Off |

### Microsoft.FeatureManagement (4.x)

The `Microsoft.FeatureManagement` package reads flags from .NET configuration. Since **4.0** the preferred format is the shared **Microsoft schema** (`feature_management` section with a `feature_flags` array); new features such as variants and telemetry aren't supported in the older .NET `FeatureManagement` schema. If the same flag appears in both sections, the `feature_management` one wins. Built-in filters: `Microsoft.Percentage`, `Microsoft.TimeWindow` and `Microsoft.Targeting`.

Not run — check before use.
```json
{
  "feature_management": {
    "feature_flags": [
      { "id": "NewOverlayRenderer", "enabled": false },
      { "id": "BreachCheck", "enabled": true },
      {
        "id": "ProfileSharing",
        "enabled": true,
        "conditions": {
          "client_filters": [
            { "name": "Microsoft.Percentage", "parameters": { "Value": 20 } }
          ]
        }
      }
    ]
  }
}
```

Not run — check before use.
```csharp
builder.Services.AddFeatureManagement();

public sealed class OverlayFactory(IVariantFeatureManager features, IServiceProvider sp)
{
    public async Task<IOverlayRenderer> CreateAsync(CancellationToken ct) =>
        await features.IsEnabledAsync("NewOverlayRenderer", ct)
            ? sp.GetRequiredService<D3D11OverlayRenderer>()
            : sp.GetRequiredService<GdiOverlayRenderer>();
}
```

**Sticky rollouts in a desktop app.** There's no `HttpContext`, so the docs say console-style apps pass a context explicitly: register `ContextualTargetingFilter` (alias `Microsoft.Targeting`) and call `IsEnabledAsync(name, targetingContext)` with a `TargetingContext { UserId = installId, Groups = ["beta"] }`. Targeting is deterministic per user ID, which gives each install a stable answer. Use a random install ID generated once, not a hardware ID or email.

Not run — check before use.
```csharp
var ctx = new TargetingContext { UserId = installId.Value, Groups = settings.BetaChannel ? ["beta"] : [] };
var on = await features.IsEnabledAsync("ProfileSharing", ctx);
```

*Whether the plain `Microsoft.Percentage` filter is random per evaluation (so it flickers between checks) is **unverified**; use targeting for anything a user can see.* The `IVariantFeatureManager` interface also offers `GetVariantAsync` for multi-valued flags (variants).

### A small remote flags service

For a desktop app, a remote flag source is just a **signed JSON file on your CDN**. Fetch it at startup and every few hours, cache it, and fall back to the cache, then to the built-in defaults.

Not run — check before use.
```csharp
public sealed record FlagFile(int Version, DateTimeOffset Issued, Dictionary<string, bool> Flags, string? MinAppVersion);

public sealed class RemoteFlags(HttpClient http, IFlagSignatureVerifier verifier, ILogger<RemoteFlags> log)
{
    private static readonly string CachePath =
        Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "MyApp", "flags.json");

    private static readonly IReadOnlyDictionary<string, bool> Defaults = new Dictionary<string, bool>
    {
        ["BreachCheck"] = true,           // kill switches default ON
        ["NewOverlayRenderer"] = false,   // release toggles default OFF
    };

    private volatile IReadOnlyDictionary<string, bool> _current = Defaults;
    private int _lastVersion;
    public event Action? Changed;

    public bool IsOn(string name) => _current.TryGetValue(name, out var v) ? v : Defaults.GetValueOrDefault(name);

    public async Task RefreshAsync(CancellationToken ct)
    {
        try
        {
            var body = await http.GetByteArrayAsync("flags/v1/flags.json", ct);
            var sig = await http.GetByteArrayAsync("flags/v1/flags.json.sig", ct);
            if (!verifier.Verify(body, sig)) { log.LogWarning("Flag file signature invalid; ignoring"); return; }

            var file = JsonSerializer.Deserialize<FlagFile>(body)!;
            if (file.Version < _lastVersion) { log.LogWarning("Older flag file {V} ignored (rollback attack?)", file.Version); return; }
            Apply(file);
            Directory.CreateDirectory(Path.GetDirectoryName(CachePath)!);
            await File.WriteAllBytesAsync(CachePath, body, ct);   // cache only verified content
            await File.WriteAllBytesAsync(CachePath + ".sig", sig, ct);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException)
        {
            log.LogInformation("Flags unavailable ({Msg}); using cache/defaults", ex.Message);
            await LoadCacheAsync(ct);
        }
    }

    private async Task LoadCacheAsync(CancellationToken ct)
    {
        if (!File.Exists(CachePath) || !File.Exists(CachePath + ".sig")) return;
        var body = await File.ReadAllBytesAsync(CachePath, ct);
        var sig = await File.ReadAllBytesAsync(CachePath + ".sig", ct);
        if (!verifier.Verify(body, sig)) { log.LogWarning("Cached flag file tampered; ignoring"); return; }  // re-verify on load
        var file = JsonSerializer.Deserialize<FlagFile>(body);
        if (file is not null) Apply(file);
    }

    private void Apply(FlagFile file)
    {
        var merged = new Dictionary<string, bool>(Defaults);
        foreach (var (k, v) in file.Flags) merged[k] = v;
        _current = merged;
        _lastVersion = file.Version;
        Changed?.Invoke();
    }
}
```

Changes from the earlier sketch: the cache now stores the signature too and is **re-verified on load** (a local attacker could otherwise edit `flags.json` in `%LOCALAPPDATA%`), and a monotonically increasing `Version` rejects replayed old files.

The signature check means a tampered cache file or a hijacked CDN can't flip your kill switches. Sign with an Ed25519 or ECDSA key that stays on your build machine. [[Secure Auto-Update and Supply-Chain Safety]] covers signing the update feed the same way. [[Auto-Update Options]] describes an update kill switch that can share this file.

An ECDSA verifier with only BCL types:

Not run — check before use.
```csharp
public interface IFlagSignatureVerifier { bool Verify(byte[] body, byte[] signature); }

public sealed class EcdsaFlagVerifier : IFlagSignatureVerifier
{
    // Public key only, embedded at build time (SubjectPublicKeyInfo, base64). Placeholder value.
    private const string PublicKeySpki = "YOUR_PUBLIC_KEY_BASE64";

    public bool Verify(byte[] body, byte[] signature)
    {
        using var ecdsa = ECDsa.Create();
        ecdsa.ImportSubjectPublicKeyInfo(Convert.FromBase64String(PublicKeySpki), out _);
        return ecdsa.VerifyData(body, signature, HashAlgorithmName.SHA256);
    }
}
```

### Local overrides for testing and support

Let a hidden settings page or a command-line switch (`--flag NewOverlayRenderer=on`) override flags locally. Log every override, and **never allow overrides of entitlement checks.**

### Testing code behind flags

- Inject the flag source (`IVariantFeatureManager` or your `RemoteFlags` behind an `IFlags` port) and test **both** paths.
- Write one test that loads the **shipped defaults** and asserts every kill switch is `true` — it catches the "defaulted the kill switch off" bug.
- For a factory that picks implementations, test the selection, not the implementations.

Not run — check before use.
```csharp
public interface IFlags { bool IsOn(string name); }
public sealed class FixedFlags(params (string Name, bool On)[] flags) : IFlags
{
    private readonly Dictionary<string, bool> _f = flags.ToDictionary(x => x.Name, x => x.On);
    public bool IsOn(string name) => _f.GetValueOrDefault(name);
}

[Theory]
[InlineData(true, typeof(D3D11OverlayRenderer))]
[InlineData(false, typeof(GdiOverlayRenderer))]
public void Factory_respects_flag(bool on, Type expected) =>
    Assert.IsType(expected, new OverlaySelector(new FixedFlags(("NewOverlayRenderer", on))).Create());
```

### Flag hygiene

- Every release toggle gets an **owner and an expiry date** in a comment or the flag file. Delete the flag *and the old code path* within one or two releases of reaching 100%.
- Count your flags. More than about ten live release toggles in a solo app means you're shipping a combinatorial test matrix you don't test.
- Avoid nested flags (`if (A && !B)`). Each flag should guard one coherent code path, ideally chosen at a factory ([[Design Patterns That Matter in Apps]]) instead of `if` checks scattered everywhere.
- Name flags by **what they turn on**, positive form: `NewOverlayRenderer`, not `DisableOldRenderer`.

## Other stacks

- **TypeScript / Tauri / Electron:** a typed config module validated with Zod at startup; flags from the same signed JSON (verify with WebCrypto `crypto.subtle.verify` or in the Rust side). Never put flags in `localStorage` where users can flip them.
- **Roblox:** put tunables in a `ModuleScript` config table in `ReplicatedStorage` (shared, read-only) or `ServerStorage` (server-only). Live kill switches across servers can be pushed with MessagingService or polled from MemoryStore ([[MemoryStore and MessagingService]]); decide on the **server**, never trust a client-side flag.

## Decision guide

| You want to… | Use |
|---|---|
| Change the API URL for a dev build | `appsettings.Development.json` or env var |
| Let the user pick a theme | User settings (versioned JSON) |
| Turn off a broken integration for everyone, today | Kill switch in the signed remote flag file |
| Try a new renderer on 10% of installs | Targeting filter keyed on install ID |
| Give beta-channel users a feature | Flag with a `beta` group, or the update channel itself |
| Unlock Pro | Signed licence entitlement, never a flag |
| Tune a value without a release (poll interval) | Remote config section, validated, with sane bounds |

## Worked example

### Example clipboard-history tray tool: a per-app kill switch after another app's update

**Scenario.** A popular remote-desktop app's update starts rewriting the clipboard several times a second while its window is focused (a hypothetical, but runaway clipboard writers are real). Clipboard history floods and CPU spikes. You need to stop recording clipboard changes from that one app **today**, for every installed copy, without shipping a release.

**Before.** Per-app behaviour lived in a hard-coded list:

Not run — check before use.
```csharp
// BEFORE: changing behaviour for one app means a new build, signing, an update, and users installing it
private static readonly string[] Blocked = ["exampleremote.exe"];
public bool CanRecord(string exe) => !Blocked.Contains(exe, StringComparer.OrdinalIgnoreCase);
```

**After.** Three separate sources, three owners, merged in a fixed order:

| Source | Owner | Example | Can it enable paid features? |
|---|---|---|---|
| Built-in defaults (`DefaultFlags.cs`) | You, per build | `perAppRecording = true` | No |
| Signed remote flag file | You, any time | `ignoredApps: ["exampleremote.exe"]` | No |
| User setting | The user | "Always record from this app anyway" | No |

The remote file is a kill switch, so it can only **turn things off**. A user override exists because the user owns their machine, but the UI shows the reason the switch was set.

```json
{
  "version": 37,
  "issuedAt": "2026-11-28T09:15:00Z",
  "expires": "2026-12-28T00:00:00Z",
  "flags": {
    "clipboard.ignoredApps": {
      "values": ["exampleremote.exe"],
      "reason": "v5.2 update rewrites the clipboard ~10 times a second; investigating",
      "owner": "release-manager",
      "reviewBy": "2026-12-12"
    }
  },
  "signature": "BASE64_ED25519_SIGNATURE"
}
```

Not run — check before use.
```csharp
public sealed record AppRecordDecision(bool Record, string? Reason);

public sealed class AppRecordPolicy(
    IRemoteFlags flags,                                  // verified signature, cached, last-known-good
    IOptionsMonitor<UserAppSettings> user,
    ILogger<AppRecordPolicy> log)
{
    public AppRecordDecision Decide(string exeName)
    {
        var kill = flags.GetList("clipboard.ignoredApps");           // default: empty list
        var overrideOn = user.CurrentValue.ForceRecord.Contains(exeName, StringComparer.OrdinalIgnoreCase);

        if (kill.Values.Contains(exeName, StringComparer.OrdinalIgnoreCase))
        {
            if (overrideOn)
            {
                log.LogWarning("User override records clipboard from {Exe} despite kill switch", exeName);
                return new(true, null);
            }
            return new(false, kill.Reason);                          // shown in the tray tooltip
        }
        return new(true, null);
    }
}
```

What makes it safe:
- **Signature check before parsing values**, with the public key compiled into the app ([[Secure Auto-Update and Supply-Chain Safety]]).
- **Expiry**: an old flag file stops applying after `expires`, so a forgotten switch doesn't block an app forever.
- **Last-known-good**: offline users keep the last verified file; with none, built-in defaults apply ([[Caching Architecture for Desktop Apps]]).
- **`reviewBy` and `owner`**: flag hygiene from the section above, written into the data so a script can list overdue flags.
- **Entitlements stay out**: nothing in this file can unlock Pro features; that's the signed licence's job ([[Licensing and Anti-Piracy]]).

### Roblox game: a live kill switch for a broken event

A limited-time event's reward loop has a dupe bug on live servers. Pattern: flags live in a server-only module with defaults, and an admin command broadcasts an override to all servers through `MessagingService`, which each server applies in memory and persists so new servers pick it up.

Not run — check before use.
```lua
--!strict
local MessagingService = game:GetService("MessagingService")
local DataStoreService = game:GetService("DataStoreService")

local DEFAULTS = { eventRewardsEnabled = true, doubleCoins = false }
local store = DataStoreService:GetDataStore("LiveFlags")
local flags = table.clone(DEFAULTS)

local Flags = {}

function Flags.get(name: string): boolean
	local v = flags[name]
	if v == nil then return DEFAULTS[name] == true end
	return v
end

local function apply(update: { [string]: boolean })
	for k, v in update do
		if DEFAULTS[k] ~= nil and typeof(v) == "boolean" then flags[k] = v end  -- known keys only
	end
end

-- New servers: load persisted overrides
local ok, saved = pcall(store.GetAsync, store, "current")
if ok and typeof(saved) == "table" then apply(saved) end

-- Running servers: live broadcast
pcall(function()
	MessagingService:SubscribeAsync("LiveFlags", function(msg) apply(msg.Data) end)
end)

return Flags
```

Only the server reads flags, the admin command checks the caller's user ID server-side, and the event code checks `Flags.get("eventRewardsEnabled")` at the point of granting, not only when the UI opens. Roblox has also been adding first-party experience configuration tooling; whether it fits this use is **unverified**, so check the Creator Docs before building your own ([[MemoryStore and MessagingService]]).

### Also applies to: a mobile app with remote config

Mobile apps can't be hot-patched, and store review delays releases by hours or days, so remote flags matter even more. The same rules hold: **built-in defaults**, **last-known-good cache**, kill switches that only turn things off, and never unlocking paid features from config.

Not run — check before use.
```typescript
// React Native / Expo: typed flags with defaults, cached, fetched in the background
type Flags = { newCheckout: boolean; disableImageUpload: boolean; minSupportedVersion: string };

const DEFAULTS: Flags = { newCheckout: false, disableImageUpload: false, minSupportedVersion: "1.0.0" };

export async function loadFlags(storage: KeyValueStore, fetcher: () => Promise<unknown>): Promise<Flags> {
  const cached = parseFlags(await storage.get("flags"));          // last-known-good, validated
  void fetcher()
    .then(raw => parseFlags(raw))
    .then(fresh => fresh && storage.set("flags", JSON.stringify(fresh)))  // used on next launch
    .catch(() => { /* offline: keep cache */ });
  return { ...DEFAULTS, ...cached };
}

function parseFlags(raw: unknown): Partial<Flags> | null {
  // Validate shape (zod or hand-written); unknown keys dropped, wrong types rejected
  return isFlagObject(raw) ? raw : null;
}
```

Applying fresh flags on the **next launch** rather than mid-session avoids screens changing under the user. A `minSupportedVersion` flag lets you force an update when an old build talks to a changed backend ([[Mobile App Build Walkthrough with Expo]], [[Template - Expo Mobile App]]).

## Validated config in TypeScript and Python

The .NET options pattern has direct equivalents. The rules are the same: **one module reads the environment**, values are **parsed and validated at start-up**, the app **fails fast with a readable message**, and the rest of the code imports a typed object.

### TypeScript (Node, Next.js server, Discord bot): Zod

Not run — check before use. (Zod 3 API; Zod 4 keeps `z.object`, `z.coerce` and `safeParse` but check the changelog.)
```ts
// src/config/env.ts — the ONLY file that reads process.env
import { z } from "zod";

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
  DATABASE_URL: z.string().url(),
  DISCORD_TOKEN: z.string().min(50, "DISCORD_TOKEN looks too short"),
  DISCORD_CLIENT_ID: z.string().regex(/^\d{17,20}$/, "DISCORD_CLIENT_ID must be a snowflake"),
  DEV_GUILD_ID: z.string().regex(/^\d{17,20}$/).optional(),
  XP_COOLDOWN_SECONDS: z.coerce.number().int().min(5).max(600).default(60),
  FLAGS_URL: z.string().url().optional(),
});

export type Env = z.infer<typeof EnvSchema>;

function load(): Env {
  const parsed = EnvSchema.safeParse(process.env);
  if (!parsed.success) {
    // Print names and problems only, never values (they may be secrets)
    const problems = parsed.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n");
    console.error(`Invalid configuration:\n${problems}`);
    process.exit(1);
  }
  return Object.freeze(parsed.data);
}

export const env = load();
```

In Next.js, split server and client config: only variables prefixed `NEXT_PUBLIC_` reach the browser, and anything without the prefix must only be imported from server code (add `import "server-only"` to `env.ts`). A secret that ends up in a `NEXT_PUBLIC_` variable is published to every visitor ([[Web Security - OWASP Top 10 2025, CSP and Headers]]).

### Python (CLI, bot, service): precedence in one place

For CLIs the conventional precedence is **command-line flag > environment variable > config file > built-in default**. Put the merge in one function so every command agrees.

Not run — check before use. (Standard library only; Python 3.11+ for `tomllib`.)
```python
# mytool/config.py
from __future__ import annotations

import os
import tomllib
from dataclasses import dataclass, fields, replace
from pathlib import Path

class ConfigError(Exception):
    pass

@dataclass(frozen=True, slots=True)
class Config:
    api_url: str = "https://api.example.com"
    timeout_seconds: float = 10.0
    max_workers: int = 4
    color: bool = True

    def validate(self) -> "Config":
        if not self.api_url.startswith("https://"):
            raise ConfigError("api_url must use https://")
        if not (0.5 <= self.timeout_seconds <= 120):
            raise ConfigError("timeout_seconds must be between 0.5 and 120")
        if not (1 <= self.max_workers <= 64):
            raise ConfigError("max_workers must be between 1 and 64")
        return self

def _coerce(value: str, target: type) -> object:
    if target is bool:
        return value.strip().lower() in {"1", "true", "yes", "on"}
    return target(value)

def load(cli_overrides: dict[str, object] | None = None,
         config_path: Path | None = None, env_prefix: str = "MYTOOL_") -> Config:
    cfg = Config()
    types = {f.name: type(getattr(cfg, f.name)) for f in fields(Config)}

    path = config_path or Path.home() / ".config" / "mytool" / "config.toml"
    if path.exists():
        with path.open("rb") as fh:
            data = tomllib.load(fh)
        unknown = set(data) - set(types)
        if unknown:
            raise ConfigError(f"Unknown keys in {path}: {', '.join(sorted(unknown))}")
        cfg = replace(cfg, **data)

    env_values = {name: _coerce(os.environ[env_prefix + name.upper()], t)
                  for name, t in types.items() if env_prefix + name.upper() in os.environ}
    cfg = replace(cfg, **env_values)

    if cli_overrides:
        cfg = replace(cfg, **{k: v for k, v in cli_overrides.items() if v is not None})
    return cfg.validate()
```

Rejecting unknown keys catches typos (`timeout_secs = 30` silently ignored is a classic support ticket). A `mytool config show` command that prints the effective config **and where each value came from** saves more support time than any documentation ([[CLI Tools Build Guide]]).

### Per-tenant configuration (Discord guild settings, SaaS workspace settings)

Settings that each server or customer changes at runtime are **user settings stored in a database**, not app config. Same rules: typed, validated, versioned, with defaults, plus a cache because they are read on hot paths (every message, every request).

Not run — check before use.
```ts
// features/settings/guildSettings.ts
import { z } from "zod";

export const GuildSettingsSchema = z.object({
  version: z.literal(2),
  levelUpChannelId: z.string().regex(/^\d{17,20}$/).nullable().default(null),
  xpMultiplier: z.number().min(0).max(5).default(1),
  ignoredChannelIds: z.array(z.string()).max(200).default([]),
});
export type GuildSettings = z.infer<typeof GuildSettingsSchema>;

const DEFAULTS: GuildSettings = GuildSettingsSchema.parse({ version: 2 });

function migrate(raw: unknown): unknown {
  if (raw && typeof raw === "object" && (raw as { version?: number }).version === undefined) {
    const v1 = raw as { levelChannel?: string; multiplier?: number };   // v1 had different names
    return { version: 2, levelUpChannelId: v1.levelChannel ?? null, xpMultiplier: v1.multiplier ?? 1 };
  }
  return raw;
}

export class GuildSettingsService {
  private cache = new Map<string, GuildSettings>();
  constructor(private readonly repo: { load(id: string): Promise<unknown | null>; save(id: string, s: GuildSettings): Promise<void> }) {}

  async get(guildId: string): Promise<GuildSettings> {
    const hit = this.cache.get(guildId);
    if (hit) return hit;
    const raw = await this.repo.load(guildId);
    let settings = DEFAULTS;
    if (raw != null) {
      const parsed = GuildSettingsSchema.safeParse(migrate(raw));
      if (parsed.success) settings = parsed.data;
      else console.warn(`guild ${guildId}: invalid settings row, using defaults`, parsed.error.issues);
    }
    this.cache.set(guildId, settings);
    return settings;
  }

  async update(guildId: string, patch: Partial<Omit<GuildSettings, "version">>): Promise<GuildSettings> {
    const next = GuildSettingsSchema.parse({ ...(await this.get(guildId)), ...patch });   // throws on bad input
    await this.repo.save(guildId, next);
    this.cache.set(guildId, next);       // single process; with shards, also publish an invalidation
    return next;
  }
}
```

A corrupt row falls back to defaults rather than crashing the bot for that server; log it so it gets fixed. With several shards or processes, an update in one must invalidate the cache in the others (a Redis pub/sub message or a short TTL) ([[Discord Bot Architecture and Scaling]], [[Multi-Tenant and Team Accounts]]).

## Percentage rollouts that stay sticky

A percentage rollout must give **the same answer to the same user every time**, or a feature flickers on and off between sessions. Hash a stable ID together with the flag name into a bucket from 0 to 99. Including the flag name means the same users are not always first in every rollout.

Not run — check before use.
```ts
// core/rollout.ts — FNV-1a 32-bit hash; stable across platforms and runtimes
export function bucket(flag: string, stableId: string): number {
  let h = 0x811c9dc5;
  const input = `${flag}:${stableId}`;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h % 100;
}

export const isInRollout = (flag: string, stableId: string, percent: number) =>
  bucket(flag, stableId) < Math.max(0, Math.min(100, percent));
```

Not run — check before use.
```lua
--!strict
-- shared/Rollout.luau — same FNV-1a so server analytics and any web dashboard agree
local Rollout = {}

function Rollout.bucket(flag: string, userId: number): number
	local h = 0x811C9DC5
	local input = flag .. ":" .. tostring(userId)
	for i = 1, #input do
		h = bit32.bxor(h, string.byte(input, i))
		-- 32-bit multiply by the FNV prime (0x01000193 = 2^24 + 403) without losing precision:
		-- h * 2^24 wraps via lshift; h * 403 stays below 2^41, safely inside a double's 2^53
		h = (bit32.lshift(h, 24) + h * 403) % 0x100000000
	end
	return h % 100
end

function Rollout.isIn(flag: string, userId: number, percent: number): boolean
	return Rollout.bucket(flag, userId) < math.clamp(percent, 0, 100)
end

return Rollout
```

Check that both implementations return the same bucket for a few fixed inputs (put them in a shared test vector file). Use an **install ID** (desktop, mobile), **user ID** (SaaS, Roblox) or **guild ID** (Discord, so a whole server sees the same behaviour) as the stable ID; never an email or hardware fingerprint ([[GDPR and Data Protection for Small Apps]]).

## A flag registry that enforces hygiene

Keep every flag in one file with owner, kind and expiry, and let CI fail when a release toggle is overdue. This turns "flag hygiene" from advice into a check.

```yaml
# flags.yaml
- name: new_checkout
  kind: release          # release | experiment | ops | permission
  owner: payments
  default: false
  created: 2026-11-02
  expires: 2027-01-15
  description: "New checkout flow behind a toggle while the old one is retired"
- name: disable_image_upload
  kind: ops              # kill switch: no expiry, default keeps the feature ON (flag false)
  owner: platform
  default: false
  created: 2026-06-01
  description: "Turn off image uploads if the storage provider misbehaves"
```

Not run — check before use. (Needs PyYAML: `pip install pyyaml`.)
```python
#!/usr/bin/env python3
"""check_flags.py — fail CI on expired release toggles, missing owners, and flags unused in code.
Usage: python check_flags.py flags.yaml src"""
import datetime as dt
import pathlib
import sys

import yaml

REQUIRED = {"name", "kind", "owner", "default", "created", "description"}

def main(registry: str, src: str) -> int:
    flags = yaml.safe_load(pathlib.Path(registry).read_text(encoding="utf-8")) or []
    code = "\n".join(p.read_text(encoding="utf-8", errors="ignore")
                     for p in pathlib.Path(src).rglob("*")
                     if p.is_file() and p.suffix in {".ts", ".tsx", ".py", ".cs", ".luau", ".lua", ".gd"})
    today = dt.date.today()
    errors: list[str] = []
    for f in flags:
        missing = REQUIRED - set(f)
        if missing:
            errors.append(f"{f.get('name', '?')}: missing {sorted(missing)}")
            continue
        if f["kind"] in {"release", "experiment"}:
            expires = f.get("expires")
            if not expires:
                errors.append(f"{f['name']}: {f['kind']} flags need an expires date")
            elif dt.date.fromisoformat(str(expires)) < today:
                errors.append(f"{f['name']}: expired {expires}; remove the flag and the dead code path")
        if f["name"] not in code:
            errors.append(f"{f['name']}: not referenced in {src}; delete it from the registry")
    for e in errors:
        print(e)
    return 1 if errors else 0

if __name__ == "__main__":
    sys.exit(main(sys.argv[1], sys.argv[2]))
```

Generate the typed flag list (a TypeScript union, a C# constants class, a Luau table) from the same YAML so code cannot reference a flag that is not registered. **OpenFeature** is a vendor-neutral flag API with SDKs for most languages; coding against it keeps the option of moving to a hosted flag service later without rewriting call sites (SDK maturity per language is **unverified**).

## What great looks like

- [ ] App config, user/tenant settings, feature flags and entitlements are four separate modules with four owners.
- [ ] One module per process reads the environment; everything else imports a typed, frozen object.
- [ ] Invalid config stops start-up with a message naming the key and the problem, never the value.
- [ ] No secret is in a shipped file, a client bundle, a `NEXT_PUBLIC_` variable or a Roblox client-visible location.
- [ ] Persisted settings have a version and a tested migration for every old version.
- [ ] Every flag is in a registry with owner, kind, default and (for release toggles) an expiry, and CI enforces it.
- [ ] Rollouts are sticky (hash of flag + stable ID) and kill switches default to "feature on".
- [ ] Remote flag files are signed or served from an authenticated source, cached as last-known-good, with built-in defaults.

## Telling an AI agent to keep config and flags clean

```markdown
## Config and flags
- Read environment variables ONLY in config/env.ts (or config.py / Options classes). Add new keys there with
  validation and a default where safe. Never print config values in errors or logs.
- Secrets never go in committed files, client code, NEXT_PUBLIC_ variables or Roblox ReplicatedStorage.
  Use placeholders like YOUR_API_KEY in examples.
- New feature flag: add it to flags.yaml (name, kind, owner, default, created, expires for release toggles,
  description) and use the generated constant. Kill switches default to the feature ON.
- Paid features are checked against entitlements from the licence/billing provider, never a flag or setting.
- Changing the shape of persisted settings: bump the version and add a migration + test for the old shape.
- When removing a flag, delete the losing code path in the same change.
```

### Common AI mistakes with configuration

| Mistake | Risk | Fix |
|---|---|---|
| `process.env.X!` sprinkled across files | Crashes deep in a request path; no list of required config | One validated env module |
| Logs the whole config "for debugging" | Secrets in logs and error trackers | Log key names only, or a redacted view |
| Hard-codes a test API key "temporarily" | Leaked key in git history | Env var + `.env.example` with placeholders |
| Adds a flag with no default handling | Feature breaks when the flag service is down | Defaults in code; last-known-good cache |
| Uses `Math.random() < 0.2` for a 20% rollout | Users flip between variants each load | Hash of flag + stable ID |
| Gates a paid feature behind a flag | Users or exploiters unlock it | Entitlement check on the server |

## Pitfalls

- **Content root = working directory**, so the app can't find `appsettings.json` when started from a shortcut. Fix: `ContentRootPath = AppContext.BaseDirectory`.
- **`IOptionsSnapshot` injected into a singleton** throws (scoped into singleton). Use `IOptionsMonitor`.
- **Kill switch defaulting off**, so a CDN outage disables the feature for everyone. Defaults: kill switches on.
- **Unsigned or unverified cached flags.** Sign, and verify again on load.
- **Paid features behind flags**, so editing a JSON file unlocks Pro.
- **Settings without a schema version**, so v2 crashes on a v1 file.
- **Flags evaluated in hot loops** with async calls. Read once per frame/tick into a local, or cache with `IOptionsMonitor`.
- **Secrets in `NEXT_PUBLIC_` / `VITE_` / `EXPO_PUBLIC_` variables**, which are inlined into the client bundle. Fix: server-side only; proxy the call.
- **Unknown config keys silently ignored**, so typos look like "the setting doesn't work". Fix: reject unknown keys.
- **Random per-evaluation rollouts.** Fix: sticky hashing.
- **Per-tenant settings cached forever across shards.** Fix: invalidation message or short TTL.

## Checklist

- [ ] Options classes are typed, validated and `ValidateOnStart`.
- [ ] No secrets in any shipped file.
- [ ] Content root is set to `AppContext.BaseDirectory`.
- [ ] User settings carry `SchemaVersion` and have migration tests for every old version.
- [ ] Remote flags are signed, versioned, re-verified from cache, with built-in defaults.
- [ ] A test asserts every kill switch defaults on.
- [ ] Every release toggle has an owner and an expiry date.
- [ ] Entitlements come only from the licence.

## Quick reference

| Need | API / setting |
|---|---|
| Reloadable typed config | `IOptionsMonitor<T>.CurrentValue`, `OnChange` |
| Fail fast on bad config | `.ValidateDataAnnotations().ValidateOnStart()` |
| AOT-friendly binding | `<EnableConfigurationBindingGenerator>true</EnableConfigurationBindingGenerator>` |
| AOT-friendly validation | `[OptionsValidator]` partial class |
| Flags | `AddFeatureManagement()`, `IVariantFeatureManager.IsEnabledAsync`, `GetVariantAsync` |
| Sticky rollout without HttpContext | `ContextualTargetingFilter` + `TargetingContext { UserId, Groups }` |
| Signature check | `ECDsa.ImportSubjectPublicKeyInfo` + `VerifyData` |

## FAQ

**`IOptions`, `IOptionsSnapshot` or `IOptionsMonitor` in a desktop app?**
`IOptionsMonitor<T>` for anything that can reload (user settings, remote flags); `IOptions<T>` for values fixed at startup. `IOptionsSnapshot<T>` is per-scope and mostly useful in web requests.

**Should I use Microsoft.FeatureManagement on desktop?**
It works (4.8.0 on NuGet, checked 2026-11-28) and gives filters, targeting and variants. For a handful of kill switches, a small signed-file service like the one above is simpler and has no cloud dependency.

**Where do user settings go?**
`%LOCALAPPDATA%\YourApp\settings.json` (or Roaming if they should follow the user), with a `SchemaVersion` and migration steps, written atomically. Not in `appsettings.json`, which is part of the install.

**Can a feature flag unlock Pro features?**
No. Flags can turn things off or roll out free features. Paid features are decided only by the signed licence ([[Free vs Pro Feature Splits]]).

**How do I stop flags piling up?**
Give every release toggle an owner and a review date in the flag data, list overdue ones in CI or a script, and delete the flag and the dead code path within one or two releases.

**How do I test both sides of a flag?**
Inject the flag source and run the test twice (on/off), or use FeatureManagement's in-memory configuration. Never read flags from a static in code you want to test.

**What should happen when the flag file can't be downloaded?**
Use the last verified copy; with none, use built-in defaults. Kill switches default to "feature on" so an outage of your CDN doesn't disable the app.

**How do Roblox games do live config?**
Server-only flag modules with defaults, plus a `MessagingService` broadcast and a DataStore copy for new servers, as in the worked example. Never read flags on the client for anything that grants value.

**`.env` files: commit them or not?**
Commit `.env.example` with every key and placeholder values; never commit `.env` with real values. Add `.env*` (except the example) to `.gitignore` and run a secret scanner in CI ([[Dependency and Supply-Chain Hygiene]]).

**Hosted flag service or a file?**
A signed file or a database table covers kill switches and a few rollouts. A hosted service earns its cost when non-developers change flags, experiments need analysis, or many services share flags. Coding against OpenFeature keeps the switch cheap.

**Which ID should a percentage rollout hash?**
The unit that should see consistent behaviour: install ID for desktop/mobile, user ID for SaaS and Roblox, guild ID for Discord bot features that change a whole server's experience.

## Unverified / changes fast

- Percentage-filter randomness per evaluation.
- `[OptionsValidator]` and `EnableConfigurationBindingGenerator` names are from memory of .NET 8.
- Microsoft.FeatureManagement minor version (4.3+ adds custom merging for Microsoft-schema flags per the reference doc); exact latest version not checked. *(2026-11-28: latest stable on NuGet is 4.8.0.)*
- *(Added 2026-12-01, not re-checked)* Zod 3 vs 4 API differences; Next.js `NEXT_PUBLIC_` and Expo `EXPO_PUBLIC_` inlining rules (stable for years, from memory); OpenFeature SDK maturity per language. The FNV-1a implementations in TypeScript and Luau have not been run against shared test vectors; do that before relying on cross-platform agreement.

## Real-world references

- [[Postmortems - Outages, Data Loss and Bad Deploys]] — Knight Capital (a repurposed flag woke dead code), Cloudflare's 2025 feature-file outage and the Inngest flag-vendor outage: why flags need defaults, validation and staged rollout.
- [[Postmortems - Supply Chain and Update Failures]] — CrowdStrike Channel File 291: a content/config update shipped everywhere at once.
- [[Architecture Case Studies - Web, Backend and SaaS]] — Stripe's dated API versions are a form of per-customer configuration.
- Pete Hodgson, "Feature Toggles (aka Feature Flags)" — https://martinfowler.com/articles/feature-toggles.html
- Microsoft Learn, "Options pattern in .NET" — https://learn.microsoft.com/dotnet/core/extensions/options
- Microsoft Learn, ".NET feature management" reference — https://learn.microsoft.com/azure/azure-app-configuration/feature-management-dotnet-reference
- OpenFeature (vendor-neutral flag API spec) — https://openfeature.dev/

## Sources

- https://learn.microsoft.com/dotnet/core/extensions/options — options pattern and lifetimes, checked 2026-11.
- https://learn.microsoft.com/azure/azure-app-configuration/feature-management-dotnet-reference — `feature_management` schema, 4.0 note on variants/telemetry, built-in filters, `ContextualTargetingFilter` for console apps, `IVariantFeatureManager`, checked 2026-11 (doc dated 2026-06-18).
- https://learn.microsoft.com/en-us/azure/azure-app-configuration/use-feature-flags-dotnet-core — quickstart.
- https://github.com/Azure/AppConfiguration/blob/main/releaseNotes/Microsoft.Featuremanagement.md — release notes.
- https://api.nuget.org/v3-flatcontainer/microsoft.featuremanagement/index.json — latest stable 4.8.0, checked 2026-11-28.
- https://learn.microsoft.com/dotnet/core/resilience/http-resilience — options reload via `IOptionsMonitor` in resilience handlers, checked 2026-11.

## Related

- [[Notifications Settings Logging and System Integration]] — settings UI and storage
- [[Licensing and Anti-Piracy]] · [[Free vs Pro Feature Splits]] — entitlements
- [[Secure Auto-Update and Supply-Chain Safety]] — signing feeds and flag files
- [[Analytics Crash Reporting and Experiments]] — experiments
- [[Refactoring Legacy Code Safely]] — flags for branch by abstraction
- [[Discord Bot Architecture and Scaling]] · [[Multi-Tenant and Team Accounts]] — per-tenant settings
- [[CLI Tools Build Guide]] — config precedence for CLIs
- [[Software Architecture MOC]]
- [[Local Data Migration and Versioned Formats]] — versioned settings files and migration chains
