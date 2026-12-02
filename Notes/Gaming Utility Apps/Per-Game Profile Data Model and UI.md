---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, gaming-utility, profiles]
source: claude-chat
cssclasses: [sec-gaming]
type: reference
summary: "A versioned C# record model for per-game profiles (audio device, power plan, overlay, display settings; Default inheritance, nullable overrides, display targeting by device path), a scored deterministic matcher that can explain itself, atomic JSON storage with backup and migration, safe import/export, and the screens and states the UI needs; plus share codes, cross-PC sync that keeps device-bound fields local, and a Discord bot that renders shared profiles."
use-when: ["designing the settings file for any per-game tool", "deciding which profile wins when several rules match", "storing settings so a crash or bad hand-edit can't lose them", "building profile sharing/import without leaking user paths", "laying out the profiles and displays screens"]
stack: [csharp, dotnet, system-text-json, winforms, wpf]
level: intermediate
verified: 2026-11-27
---

# Per-Game Profile Data Model and UI

> [!summary] TL;DR
> - The user's original settings are the **Default profile**; game profiles hold only **nullable overrides** (`effective = game.X ?? default.X`).
> - Match score: `ExactPath 100 > SteamAppId 90 > PathPrefix 60 > ExeName 40 > TitleRegex 30`, then `Priority`, then newest `Modified`. Show the winning rule in the UI.
> - Group settings by module (audio, power plan, overlay, displays) so each one can be optional. Target displays by `DevicePath` (+ EDID fallback); `null` = "the game's monitor". Store **separate HDR values** for anything that looks different in HDR.
> - Storage: source-generated System.Text.Json, `SchemaVersion`, temp-file + write-through + `File.Move(overwrite)`, `.bak`, migrations with fixture tests.
> - Shared profiles carry only `ExeName`/`SteamAppId` rules and portable values — never full paths with the username or machine-specific device IDs.

## Use this note when
- You are writing `Model/` for a per-game tool (audio device, power plan, overlay, keybinds, resolution, display colour).
- Users report "wrong profile applied" and you need deterministic, explainable matching.

Read instead: [[Game Detection and Per-Game Profiles]] for how `ForegroundInfo` is produced; [[Local Data Storage and Encryption]] for general storage options; [[Configuration and Feature Flags]] for app-wide settings patterns.

The data model, matching rules, storage and screens for per-game profiles. Detection mechanics (foreground hook, process watching) are in [[Game Detection and Per-Game Profiles]]; display identity comes from the [[Windows Display Settings Cookbook]]; the app wiring is in [[Project Walkthrough - Gaming Tray Utility]].

## Requirements the model has to meet
- A user's **original settings** are a first-class "profile" (the Desktop/Default profile) so revert is just "apply Default".
- A game profile only **overrides** what it sets. Unset fields inherit from Default.
- Profiles target **displays by stable identity** (device path + EDID), with a "the game's monitor" option.
- Matching is **deterministic**: given an exe path and window title, exactly one profile wins, and the UI can explain why.
- Files are **human-readable JSON**, versioned, small enough to share, and safe against half-written saves.

## Entity diagram

```mermaid
erDiagram
  SETTINGS ||--|| DEFAULT_PROFILE : has
  SETTINGS ||--o{ GAME_PROFILE : has
  SETTINGS ||--o{ HOTKEY : has
  GAME_PROFILE ||--|{ MATCH_RULE : "matched by"
  GAME_PROFILE ||--o| AUDIO_OVERRIDE : "sets"
  GAME_PROFILE ||--o| OVERLAY_OVERRIDE : "sets"
  GAME_PROFILE ||--o{ DISPLAY_OVERRIDE : "sets"
  DEFAULT_PROFILE ||--o| AUDIO_OVERRIDE : "captures"
  DEFAULT_PROFILE ||--o{ DISPLAY_OVERRIDE : "captures"
  DISPLAY_OVERRIDE }o--|| DISPLAY_REF : "targets"
```

## C# model (.NET 8/9, System.Text.Json source-generated)

Not run — check before use.
```csharp
using System.Text.Json;
using System.Text.Json.Serialization;

public sealed record AppSettings
{
    public int SchemaVersion { get; init; } = 2;
    public bool Enabled { get; init; } = true;
    public bool StartWithWindows { get; init; }
    public RevertPolicy Revert { get; init; } = RevertPolicy.OnFocusLossAndExit;
    public int DebounceMs { get; init; } = 200;
    public Profile Default { get; init; } = Profile.CreateDefault();
    public List<Profile> Games { get; init; } = new();
    public List<HotkeyBinding> Hotkeys { get; init; } = HotkeyBinding.Defaults();
}

public enum RevertPolicy { OnFocusLossAndExit, OnExitOnly }

public sealed record Profile
{
    public Guid Id { get; init; } = Guid.NewGuid();
    public string Name { get; init; } = "";
    public bool Enabled { get; init; } = true;
    public int Priority { get; init; }                    // higher wins on ties
    public List<MatchRule> Match { get; init; } = new();
    public DisplayScope Scope { get; init; } = DisplayScope.GameMonitor;
    public AudioOverride? Audio { get; init; }            // default playback device + volume
    public Guid? PowerPlan { get; init; }                 // power scheme GUID (see Performance Tweaks note)
    public OverlayOverride? Overlay { get; init; }        // FPS overlay / crosshair on or off, corner
    public List<DisplayOverride> Displays { get; init; } = new();   // resolution, HDR, colour: all optional
    public string? IconPath { get; init; }
    public DateTimeOffset Modified { get; init; } = DateTimeOffset.UtcNow;

    public static Profile CreateDefault() => new() { Id = Guid.Empty, Name = "Desktop (your normal settings)" };
}

public enum DisplayScope { GameMonitor, AllMonitors, Listed }

public sealed record MatchRule
{
    public MatchKind Kind { get; init; }
    public string Value { get; init; } = "";              // path, exe name, or regex
    public bool FullscreenOnly { get; init; }
}
public enum MatchKind { ExactPath, ExeName, PathPrefix, TitleRegex, SteamAppId }

public sealed record DisplayRef(string DevicePath, ushort EdidVendor, ushort EdidProduct, string FriendlyName);

public sealed record AudioOverride(string? DeviceId = null, string? DeviceName = null, int? VolumePercent = null);
// DeviceId is the Core Audio endpoint ID (machine-specific); DeviceName is the fallback when the ID changes.

public sealed record OverlayOverride(bool? FpsCounter = null, bool? Crosshair = null, OverlayCorner? Corner = null);
public enum OverlayCorner { TopLeft, TopRight, BottomLeft, BottomRight }

public sealed record DisplayOverride
{
    public DisplayRef? Display { get; init; }             // null = "whichever monitor the game is on"
    public ModeOverride? Mode { get; init; }              // resolution / refresh
    public bool? Hdr { get; init; }
    public double? SaturationPercent { get; init; }       // optional colour module, normalised (see GPU Vendor Wrapper Design)
    public int? NativeSaturation { get; init; }           // power-user exact value, wins over percent
    public double? Gamma { get; init; }                   // fallback "shadow boost"
}

public sealed record ModeOverride(int Width, int Height, uint HzNumerator, uint HzDenominator = 1);

public sealed record HotkeyBinding(string Action, uint Modifiers, uint VirtualKey)
{
    public static List<HotkeyBinding> Defaults() => new()
    {
        new("toggle",      0x0002 | 0x0001, 0x47),   // Ctrl+Alt+G
        new("panic-reset", 0x0002 | 0x0001, 0x52),   // Ctrl+Alt+R
        new("cycle",       0x0002 | 0x0001, 0x50),   // Ctrl+Alt+P
    };
}

[JsonSourceGenerationOptions(WriteIndented = true, UseStringEnumConverter = true,
    DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull)]
[JsonSerializable(typeof(AppSettings))]
[JsonSerializable(typeof(Profile))]
public partial class SettingsJson : JsonSerializerContext { }
```

Why these choices:
- **Nullable overrides** give inheritance for free: `effective = game.X ?? default.X`.
- **Modules, not one flat bag**: a user who only wants audio switching never sees colour or resolution fields, and each module can be unsupported on a machine without breaking the others.
- **Device ID plus name** for audio: endpoint IDs change when a headset is re-paired or a driver is reinstalled; the name lets you re-find it and ask.
- **Percent and native** for the optional colour module: percent survives moving a profile between NVIDIA (0–63) and AMD (driver range) machines; native is for people who copy values from forums.
- **Rational refresh** keeps 119.88 Hz exact (see the cookbook's Recipe 6).
- **Source-generated JSON** keeps startup fast and is trimming/AOT-safe.

## Example settings file

```json
{
  "SchemaVersion": 2,
  "Enabled": true,
  "Revert": "OnFocusLossAndExit",
  "DebounceMs": 200,
  "Default": { "Id": "00000000-0000-0000-0000-000000000000", "Name": "Desktop (your normal settings)",
               "Audio": { "DeviceId": "{0.0.0.00000000}.{6a1c...}", "DeviceName": "Speakers (Realtek(R) Audio)", "VolumePercent": 40 },
               "PowerPlan": "381b4222-f694-41f0-9685-ff5bb260df2e",
               "Overlay": { "FpsCounter": false, "Crosshair": false },
               "Displays": [ { "Display": { "DevicePath": "\\\\?\\DISPLAY#DELA0B7#...", "EdidVendor": 4268,
                 "EdidProduct": 41143, "FriendlyName": "DELL S2721DGF" },
                 "Mode": { "Width": 2560, "Height": 1440, "HzNumerator": 165, "HzDenominator": 1 } } ] },
  "Games": [
    { "Id": "6c1f...", "Name": "Counter-Strike 2", "Priority": 10,
      "Match": [ { "Kind": "SteamAppId", "Value": "730" },
                 { "Kind": "ExactPath", "Value": "D:\\Steam\\steamapps\\common\\Counter-Strike Global Offensive\\game\\bin\\win64\\cs2.exe" } ],
      "Scope": "GameMonitor",
      "Audio": { "DeviceName": "Headset (Arctis 7)", "VolumePercent": 70 },
      "PowerPlan": "8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c",
      "Overlay": { "FpsCounter": true, "Corner": "TopRight" } },
    { "Id": "a90e...", "Name": "Elden Ring", "Match": [ { "Kind": "ExeName", "Value": "eldenring.exe" } ],
      "Displays": [ { "Hdr": true, "SaturationPercent": 55 } ] }
  ]
}
```

## Matching algorithm

```mermaid
flowchart TD
  F[Foreground changed: exePath, title, monitor, isFullscreen] --> E{App enabled?}
  E -- no --> X[Do nothing]
  E -- yes --> C[Collect enabled profiles with any rule matching]
  C --> S[Score each match: ExactPath 100, SteamAppId 90, PathPrefix 60, ExeName 40, TitleRegex 30]
  S --> FS{Rule FullscreenOnly and not fullscreen?}
  FS -- yes --> D[discard that rule]
  FS -- no --> P[Best = max score, then Priority, then most recently Modified]
  D --> P
  P --> R{Any?}
  R -- yes --> A["Apply merged Default + Best"]
  R -- no --> B[Apply Default if last applied != Default]
```

Not run — check before use.
```csharp
public sealed record ForegroundInfo(string ExePath, string Title, string? MonitorDevicePath, bool IsFullscreen, string? SteamAppId);
public sealed record MatchResult(Profile Profile, MatchRule Rule, int Score);

public static class ProfileMatcher
{
    static int BaseScore(MatchKind k) => k switch
    {
        MatchKind.ExactPath => 100, MatchKind.SteamAppId => 90, MatchKind.PathPrefix => 60,
        MatchKind.ExeName => 40, MatchKind.TitleRegex => 30, _ => 0
    };

    public static MatchResult? Find(IEnumerable<Profile> games, ForegroundInfo fg)
    {
        MatchResult? best = null;
        foreach (var p in games.Where(p => p.Enabled))
        foreach (var r in p.Match)
        {
            if (r.FullscreenOnly && !fg.IsFullscreen) continue;
            if (!IsMatch(r, fg)) continue;
            var m = new MatchResult(p, r, BaseScore(r.Kind));
            if (best is null || Better(m, best)) best = m;
        }
        return best;
    }

    static bool Better(MatchResult a, MatchResult b) =>
        a.Score != b.Score ? a.Score > b.Score :
        a.Profile.Priority != b.Profile.Priority ? a.Profile.Priority > b.Profile.Priority :
        a.Profile.Modified > b.Profile.Modified;

    static bool IsMatch(MatchRule r, ForegroundInfo fg)
    {
        try
        {
            return r.Kind switch
            {
                MatchKind.ExactPath  => string.Equals(Normalize(r.Value), Normalize(fg.ExePath), StringComparison.OrdinalIgnoreCase),
                MatchKind.PathPrefix => Normalize(fg.ExePath).StartsWith(Normalize(r.Value), StringComparison.OrdinalIgnoreCase),
                MatchKind.ExeName    => string.Equals(Path.GetFileName(fg.ExePath), r.Value, StringComparison.OrdinalIgnoreCase),
                MatchKind.TitleRegex => System.Text.RegularExpressions.Regex.IsMatch(fg.Title, r.Value,
                                          System.Text.RegularExpressions.RegexOptions.IgnoreCase, TimeSpan.FromMilliseconds(20)),
                MatchKind.SteamAppId => fg.SteamAppId == r.Value,
                _ => false
            };
        }
        catch (System.Text.RegularExpressions.RegexMatchTimeoutException) { return false; }  // user-supplied regex
        catch (ArgumentException) { return false; }                                          // invalid regex
    }

    static string Normalize(string p) => Path.GetFullPath(p).TrimEnd('\\');
}
```

`SteamAppId` for the foreground process: map it from the Steam library scan (exe under `steamapps\common\<installdir>` → appid), see [[Launchers, Capture and Integrations]].

### Explaining the match ("Why this profile?")

Not run — check before use.
```csharp
public sealed record MatchExplanation(string Winner, string Rule, int Score, IReadOnlyList<string> Considered);

public static MatchExplanation? Explain(IEnumerable<Profile> games, ForegroundInfo fg)
{
    var lines = new List<string>();
    MatchResult? best = null;
    foreach (var p in games)
    foreach (var r in p.Match)
    {
        string why;
        if (!p.Enabled) why = "profile disabled";
        else if (r.FullscreenOnly && !fg.IsFullscreen) why = "needs fullscreen";
        else if (!ProfileMatcherTestHooks.IsMatch(r, fg)) why = "no match";
        else
        {
            var m = new MatchResult(p, r, ProfileMatcherTestHooks.BaseScore(r.Kind));
            why = $"match, score {m.Score}, priority {p.Priority}";
            if (best is null || ProfileMatcherTestHooks.Better(m, best)) best = m;
        }
        lines.Add($"{p.Name} · {r.Kind} '{r.Value}': {why}");
    }
    return best is null ? null : new(best.Profile.Name, $"{best.Rule.Kind} '{best.Rule.Value}'", best.Score, lines);
}
// ProfileMatcherTestHooks = make IsMatch/BaseScore/Better internal and expose them via InternalsVisibleTo or a partial class.
// Show only exe names (not full paths) when this is copied into a support email.
```

### Separate SDR and HDR values

Anything colour-related tuned in SDR usually looks different in HDR (community observation for saturation and gamma; **unverified**). If the profile has a colour module, add an optional HDR value rather than a second profile:

Not run — check before use.
```csharp
public sealed record DisplayOverride
{
    // ...existing fields...
    public double? SaturationPercentHdr { get; init; }   // used when the target display reports HDR on; falls back to SaturationPercent
}

public static double? EffectiveSaturation(DisplayOverride o, bool hdrOn) =>
    hdrOn ? o.SaturationPercentHdr ?? o.SaturationPercent : o.SaturationPercent;
```

Bump `SchemaVersion` to 3 when you add it; the migration is a no-op (new nullable field), but the version number tells older app builds the file is newer than they understand (refuse to save over it, show "settings from a newer version").

### Merging Default + game profile

Not run — check before use.
```csharp
public static Profile MergeModules(Profile @default, Profile game) => game with
{
    Audio     = game.Audio is null ? @default.Audio
              : new AudioOverride(game.Audio.DeviceId ?? (game.Audio.DeviceName is null ? @default.Audio?.DeviceId : null),
                                  game.Audio.DeviceName ?? @default.Audio?.DeviceName,
                                  game.Audio.VolumePercent ?? @default.Audio?.VolumePercent),
    PowerPlan = game.PowerPlan ?? @default.PowerPlan,
    Overlay   = new OverlayOverride(game.Overlay?.FpsCounter ?? @default.Overlay?.FpsCounter,
                                    game.Overlay?.Crosshair  ?? @default.Overlay?.Crosshair,
                                    game.Overlay?.Corner     ?? @default.Overlay?.Corner),
};

public static DisplayOverride Merge(DisplayOverride @default, DisplayOverride? game) => game is null ? @default : new()
{
    Display           = @default.Display,
    Mode              = game.Mode ?? @default.Mode,
    Hdr               = game.Hdr ?? @default.Hdr,
    SaturationPercent = game.NativeSaturation is null ? game.SaturationPercent ?? @default.SaturationPercent : null,
    NativeSaturation  = game.NativeSaturation ?? (game.SaturationPercent is null ? @default.NativeSaturation : null),
    Gamma             = game.Gamma ?? @default.Gamma,
};
```

A game that names only a `DeviceName` (typical for an imported profile) drops the Default's `DeviceId`, so the audio module resolves the name on this machine instead of switching back to the desktop speakers by ID.

## Storage: atomic, versioned, backed up

Not run — check before use.
```csharp
public static class SettingsStore
{
    static readonly string Dir  = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "GameProfiles");
    static readonly string File_ = Path.Combine(Dir, "settings.json");

    public static AppSettings Load()
    {
        Directory.CreateDirectory(Dir);
        foreach (var path in new[] { File_, File_ + ".bak" })
        {
            try
            {
                if (!File.Exists(path)) continue;
                using var doc = JsonDocument.Parse(File.ReadAllText(path));
                int v = doc.RootElement.TryGetProperty("SchemaVersion", out var sv) ? sv.GetInt32() : 1;
                var json = Migrate(doc.RootElement.GetRawText(), v);
                return JsonSerializer.Deserialize(json, SettingsJson.Default.AppSettings) ?? new AppSettings();
            }
            catch (JsonException) { /* corrupt: try backup next */ }
            catch (IOException)   { /* locked: try backup next */ }
        }
        return new AppSettings();   // first run
    }

    public static void Save(AppSettings s)
    {
        Directory.CreateDirectory(Dir);
        var tmp = File_ + ".tmp";
        var bytes = JsonSerializer.SerializeToUtf8Bytes(s, SettingsJson.Default.AppSettings);
        using (var fs = new FileStream(tmp, FileMode.Create, FileAccess.Write, FileShare.None, 4096, FileOptions.WriteThrough))
        { fs.Write(bytes); fs.Flush(true); }
        if (File.Exists(File_)) File.Copy(File_, File_ + ".bak", overwrite: true);
        File.Move(tmp, File_, overwrite: true);      // replace in one step
    }

    // v1 stored a flat "AudioDevice" name string per game; v2 uses an Audio object.
    static string Migrate(string json, int fromVersion)
    {
        if (fromVersion >= 2) return json;
        var node = System.Text.Json.Nodes.JsonNode.Parse(json)!.AsObject();
        if (node["Games"] is System.Text.Json.Nodes.JsonArray games)
            foreach (var g in games.OfType<System.Text.Json.Nodes.JsonObject>())
                if (g["AudioDevice"] is { } dev)
                {
                    g["Audio"] = new System.Text.Json.Nodes.JsonObject { ["DeviceName"] = dev.GetValue<string>() };
                    g.Remove("AudioDevice");
                }
        node["SchemaVersion"] = 2;
        return node.ToJsonString();
    }
}
```

- Debounce saves (500 ms after the last slider move) so dragging a slider doesn't write 60 files a second.
- Keep the crash journal (originals + dirty flag) in a **separate** file from settings; see `StateJournal` in [[Project Walkthrough - Gaming Tray Utility]].

### Validation rules (apply on load, import and save)

| Field | Rule | On violation |
|---|---|---|
| `SchemaVersion` | ≤ current | Newer: read-only mode, don't save |
| `DebounceMs` | 50–2000 | Clamp |
| `Audio.VolumePercent` | 0–100 | Clamp |
| `Audio.DeviceId` | Endpoint exists and is active | Fall back to `DeviceName`; if neither resolves, skip audio and show "Device not found" |
| `PowerPlan` | GUID listed by `powercfg /list` on this machine | Skip and show "Plan not found" |
| `SaturationPercent`, `SaturationPercentHdr` | −100…100 (negative = desaturate) | Clamp |
| `NativeSaturation` | Within the backend's runtime range | Clamp at apply time (ranges differ per GPU) |
| `Gamma` | 0.6–1.0 | Clamp |
| `ModeOverride` | Width/height > 0, `HzDenominator` ≥ 1 | Drop the override |
| `MatchRule.Value` | Non-empty; regex compiles; length ≤ 260 (path) / 200 (regex) | Drop the rule; warn |
| `Profile.Match` | At least one rule | Disable the profile |
| Hotkeys | No duplicates, no F12, no `MOD_WIN` | Drop the later duplicate |
| Unknown properties | Ignore on read | Lost on next save (document it) |

## Import / export and sharing
- Export one profile as `<name>.gameprofile.json` with **only** `Name`, `Match` (ExeName/SteamAppId kinds only, never full paths with the user's username), portable values (`Overlay`, `Audio.VolumePercent`, built-in `PowerPlan` GUIDs, `Displays` with `SaturationPercent`/`Gamma`), and `SchemaVersion`. Audio device IDs and monitor paths are machine-specific: never export them.
- On import: validate schema, clamp values, regenerate `Id`, drop unknown fields, and show a preview before saving. Treat imported regexes as untrusted (the matcher already times them out).
- A community gallery later is just a folder of these files.

## UI

```text
┌ Game Profiles ───────────────────────────────────────────────────┐
│ Now                           │ Profiles                         │
│ ┌──────────────────────────┐  │ [Search…]            [+ Add game]│
│ │ CS2  ● Applied           │  │ ▸ Desktop (your normal settings) │
│ │ Audio: Headset (Arctis 7)│  │ ▸ Counter-Strike 2   Headset  ✓  │
│ │ Power: High performance  │  │ ▸ Valorant           Headset  ✓  │
│ │ Overlay: FPS top-right   │  │ ▸ Elden Ring   (HDR on)        ✓ │
│ └──────────────────────────┘  │                                  │
│ ┌──────────────────────────┐  │ Profile: Counter-Strike 2        │
│ │ Colour  ○ Unsupported (?)│  │  Match: Steam app 730 · cs2.exe  │
│ └──────────────────────────┘  │  Audio: Headset (Arctis 7) ▾ 70 %│
│                               │  Power plan: High performance ▾  │
│ Activity: 12:03 applied CS2   │  Overlay: FPS ☑ Crosshair ☐      │
│ (audio, power, overlay)       │  Display: keep ▾  HDR: keep ▾    │
│                               │  [Test 10 s] [Export] [Delete]   │
└──────────────────────────────────────────────────────────────────┘
```

**Add-game flow:** (1) pick from running processes (show icon, window title, full path), (2) or "Import from Steam/Epic", (3) or drag an `.exe`. Default the new profile to `ExactPath` + `ExeName` rules and the game's monitor.

**Must-have UI states (per module):** Applied / Overwritten by another app (e.g. the user changed the audio device by hand) / Unsupported (with reason) / Device not found / Paused (app disabled) / HDR active (colour may look different).

**Test 10 s:** apply the profile to the desktop for 10 seconds, then auto-revert, so users can tune without launching the game.

Run the screens through [[UI Review Checklist]].

**State colours and labels** (never colour alone — pair with an icon and text for colour-blind users, see [[Accessibility Checklist]]):

| State | Icon + text | Suggested colour token |
|---|---|---|
| Applied | ● Applied | success green (e.g. `#2E9E5B`) |
| Overwritten by another app | ⚠ Overwritten — Re-apply | warning amber (`#C98A00`) |
| Unsupported | ○ Unsupported (?) with reason link | neutral grey (`#8A8F98`) |
| Paused | ❚❚ Paused | neutral |
| HDR active | HDR badge + "colour may look different" | info blue (`#2F6FDE`) |
| Error | ✕ Couldn't apply — details | danger red (`#D64545`) |

**Keyboard and screen reader basics:** every slider has a numeric box beside it (type 62 instead of dragging), the profile list supports arrow keys and Delete with confirm, and the hotkey box announces "Press a combination" via its accessible name. Test with Narrator ([[Accessibility Testing for Windows Apps]]).

## Share codes (profiles as short text)

Players share settings in Discord and forums as text, the way many games share crosshair or loadout codes. A share code is the portable export, compressed and wrapped so it survives copy-paste.

Format: `GP1-` + base64url( deflate( UTF-8 JSON of the portable export ) ) + `-` + 8-hex CRC32 of the JSON. The prefix carries the format version; the checksum catches truncated pastes before you try to parse.

Not run — check before use.
```csharp
using System.IO.Compression;
using System.Text;

public static class ShareCode
{
    const string Prefix = "GP1-";
    const int MaxJsonBytes = 16 * 1024;           // refuse anything bigger: zip-bomb and abuse guard

    public static string Encode(string portableJson)
    {
        byte[] raw = Encoding.UTF8.GetBytes(portableJson);
        if (raw.Length > MaxJsonBytes) throw new InvalidOperationException("Profile too large to share as a code.");
        using var ms = new MemoryStream();
        using (var z = new DeflateStream(ms, CompressionLevel.SmallestSize, leaveOpen: true)) z.Write(raw);
        string body = Convert.ToBase64String(ms.ToArray()).TrimEnd('=').Replace('+', '-').Replace('/', '_');
        return $"{Prefix}{body}-{System.IO.Hashing.Crc32.HashToUInt32(raw):x8}";   // NuGet: System.IO.Hashing
    }

    public static string? TryDecode(string code)
    {
        code = code.Trim();
        if (!code.StartsWith(Prefix, StringComparison.Ordinal)) return null;
        int dash = code.LastIndexOf('-');
        if (dash <= Prefix.Length) return null;
        string body = code[Prefix.Length..dash], crcHex = code[(dash + 1)..];
        string b64 = body.Replace('-', '+').Replace('_', '/');
        b64 = b64.PadRight(b64.Length + (4 - b64.Length % 4) % 4, '=');
        try
        {
            using var input = new MemoryStream(Convert.FromBase64String(b64));
            using var z = new DeflateStream(input, CompressionMode.Decompress);
            using var output = new MemoryStream();
            var buf = new byte[4096]; int n;
            while ((n = z.Read(buf)) > 0)
            {
                output.Write(buf, 0, n);
                if (output.Length > MaxJsonBytes) return null;            // stop decompression bombs early
            }
            byte[] raw = output.ToArray();
            if (System.IO.Hashing.Crc32.HashToUInt32(raw).ToString("x8") != crcHex) return null;
            return Encoding.UTF8.GetString(raw);                           // then run the normal import validation
        }
        catch (FormatException) { return null; }
        catch (InvalidDataException) { return null; }
    }
}
```

The decoded JSON goes through exactly the same import path as a file: schema check, clamping, regex timeouts, new `Id`, preview. A share code is untrusted input from the internet.

## Syncing profiles across PCs

Players with a desktop and a laptop want the same profiles on both. Most of a profile is portable; some fields are not.

| Field kind | Sync? | Example |
|---|---|---|
| Rules by exe name / Steam app id | Yes | `cs2.exe`, `SteamAppId 730` |
| Full exe paths | No (or rewrite) | `D:\SteamLibrary\...` differs per PC |
| Portable values | Yes | overlay layout, volume %, crosshair preset |
| Device-bound values | No — keep per machine | audio endpoint IDs, monitor device paths, GPU-specific settings |
| Hotkeys | Ask | Keyboard layouts differ |

Merge rule that avoids surprises: each profile carries `Modified` (UTC) and `ModifiedBy` (a random per-install id). Sync is per profile, last writer wins, and device-bound fields are stored in a separate local overlay file keyed by profile id, so syncing never overwrites "which headset on this PC". Show a small "synced from Laptop, 2 min ago" line in the editor.

Transport options: a folder the user already syncs (OneDrive, Dropbox, a NAS) is the cheapest and needs no backend; write each profile as its own file to minimise conflicts and handle the sync client's conflict copies (`profile (1).json`) by picking the newest valid one. A hosted account sync is a product decision with privacy duties (UK/EU GDPR, US state privacy laws) — see [[Licence Server and Activation Backend]] if you already run a backend.

## What great looks like

- [ ] A new user with zero profiles gets sensible behaviour (Default profile = their current settings; nothing changes until they create a game profile).
- [ ] The editor always shows *why* a profile applies ("Matched by exe path, score 100") and *what* it changes compared with Default (only overridden fields highlighted).
- [ ] Every module can be switched off per profile; an empty override means "inherit", visibly.
- [ ] Saving is atomic; a power cut during save never loses the settings file; a `.bak` restores the previous version.
- [ ] Files from a newer app version open read-only with a clear message.
- [ ] Import, share codes and sync all pass through one validator with tests for hostile input (huge strings, catastrophic regexes, negative values, unknown fields).
- [ ] Undo for the last change in the editor; "Reset this game to Default" is one click with confirmation.
- [ ] Profiles are human-readable JSON that support can ask users to attach.

## Second worked example: a Discord bot that renders shared profiles

Context: a gaming-tool community server wants people to paste share codes and see a readable card instead of a blob, plus a `/profile top` command for popular codes. This is a Discord bot, not the desktop app, but it must apply the same validation.

Flow:
1. A message contains `GP1-...`. The bot decodes it with a TypeScript port of `ShareCode.TryDecode` (same 16 KB cap, same CRC check).
2. It validates the JSON with the same schema (port it to zod and share **test vectors** between the C# and TypeScript implementations so both accept and reject the same inputs).
3. It replies with an embed: game, overlay position, crosshair preset summary, audio volume, and a "Copy code" button. It never shows anything machine-specific because the portable format doesn't contain it.
4. `/profile top <game>` lists the most-shared codes, counted by a hash of the normalised JSON, with the poster's consent (the bot only stores codes from a dedicated sharing channel).

Rules: rate-limit decoding per user, ignore codes in DMs unless the user invoked the bot, and never follow links inside profile fields. See [[Discord Bot UX - Commands, Components V2, Modals and Embeds]], [[Discord Bot Security, Permissions and Abuse Prevention]] and [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]].

## Common AI mistakes with profile models

| Mistake | Fix |
|---|---|
| Copying every setting into each game profile | Nullable overrides on top of Default |
| Matching only on exe name | Scored rules with path and Steam app id first |
| Storing monitors by `\\.\DISPLAY1` or `HMONITOR` | Device path + EDID fallback |
| `File.WriteAllText` straight over the settings file | Temp file, flush, atomic move, `.bak` |
| Deserialising imported JSON into the full model without limits | Size cap, schema check, clamps, regex timeout |
| Exporting audio device ids and user paths in shared profiles | Portable export only |
| No `SchemaVersion` | Version from day one, migrations with fixtures |
| Letting sync overwrite device-bound fields | Separate local overlay file |

## Edge cases
- **Same exe, different games** (Unity/Unreal launchers, emulators): use `TitleRegex` or `PathPrefix`; show a warning when two profiles share an ExeName rule.
- **Launcher → game handoff**: a profile that matches the launcher should not fire; suggest `FullscreenOnly`.
- **Game moved to another drive**: `ExactPath` fails, `ExeName`/`SteamAppId` still match. Offer "update path" when a lower-score rule matched.
- **Monitor replaced**: a `DisplayRef` that no longer resolves falls back to "the game's monitor" and the UI flags it.
- **Headset unplugged**: the audio module skips, the other modules still apply, and the UI shows "Device not found" on that profile.
- **Two identical monitors**: EDID IDs are equal; `DevicePath` distinguishes them, so never match on EDID alone when a path match exists.
- **Settings edited by hand with errors**: `Load` falls back to `.bak`, then defaults, and the UI says "settings were reset, backup kept".

## Testing
- Table-driven tests for `ProfileMatcher` covering score order, priority ties, FullscreenOnly and invalid regex.
- Round-trip test: `Save(Load())` produces byte-identical JSON.
- Migration tests with real v1 files kept in `tests/fixtures/`.
- Fuzz the importer with random JSON (unknown fields, huge strings, negative numbers).

## Worked example

**Goal:** ship the "Import profile" feature for a per-game profile switcher safely. A user downloads `apex-legends.gameprofile.json` from a Discord server and drags it onto the window. The app must validate it, strip anything personal or dangerous, show a preview with "what this will change", and save it without disturbing existing profiles. (The heading above says .NET 8/9; new projects should target .NET 10 LTS, since .NET 8 and 9 support ended on 2026-11-10 — see [[Project Walkthrough - Gaming Tray Utility]].)

**Step 1 — the export format is a subset, not the settings file.**

```json
{
  "SchemaVersion": 2,
  "Kind": "gameprofiles.profile",
  "Name": "Apex Legends",
  "Match": [ { "Kind": "SteamAppId", "Value": "1172470" }, { "Kind": "ExeName", "Value": "r5apex.exe" } ],
  "Audio": { "VolumePercent": 80 },
  "Overlay": { "FpsCounter": true, "Corner": "TopLeft" },
  "Displays": [ { "SaturationPercent": 75 } ]
}
```

(Steam app ID shown as an example of the shape; check the real ID from the user's library scan, **unverified** here.)

**Step 2 — the importer: size cap, schema check, allow-list copy, clamp, new Id.**

Not run — check before use.
```csharp
public sealed record ImportPreview(Profile Profile, IReadOnlyList<string> Warnings, Profile? Replaces);

public static class ProfileImporter
{
    private const int MaxBytes = 64 * 1024;                       // a profile is ~1 KB; anything bigger is suspicious
    private const int SupportedSchema = 2;
    private static readonly HashSet<MatchKind> SharableKinds = new() { MatchKind.ExeName, MatchKind.SteamAppId, MatchKind.TitleRegex };
    private static readonly HashSet<Guid> BuiltInPlans = new()
    {
        new("381b4222-f694-41f0-9685-ff5bb260df2e"),   // Balanced
        new("8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c"),   // High performance
        new("a1841308-3541-4fab-bc81-f71556f20b4a"),   // Power saver
    };

    public static ImportPreview Prepare(string filePath, AppSettings current)
    {
        var info = new FileInfo(filePath);
        if (info.Length > MaxBytes) throw new InvalidDataException("File is too large to be a profile.");

        using var doc = JsonDocument.Parse(File.ReadAllBytes(filePath),
            new JsonDocumentOptions { MaxDepth = 16, CommentHandling = JsonCommentHandling.Skip });
        var root = doc.RootElement;
        if (!root.TryGetProperty("Kind", out var k) || k.GetString() != "gameprofiles.profile")
            throw new InvalidDataException("This isn't a game profile file.");
        int schema = root.TryGetProperty("SchemaVersion", out var sv) ? sv.GetInt32() : 1;
        if (schema > SupportedSchema) throw new InvalidDataException("Made with a newer version of the app. Update first.");

        var warnings = new List<string>();
        var incoming = JsonSerializer.Deserialize(root.GetRawText(), SettingsJson.Default.Profile)
                       ?? throw new InvalidDataException("Empty profile.");

        // Allow-list copy: only the fields we expect, so unknown or dangerous ones never reach settings.
        var rules = incoming.Match
            .Where(r => SharableKinds.Contains(r.Kind))
            .Where(r => r.Value.Length is > 0 and <= 200)
            .Where(r => r.Kind != MatchKind.TitleRegex || RegexIsSafe(r.Value, warnings))
            .Select(r => r with { Value = r.Kind == MatchKind.ExeName ? Path.GetFileName(r.Value) : r.Value })   // strip any path
            .ToList();
        if (rules.Count < incoming.Match.Count) warnings.Add("Some match rules were removed (full paths or unsafe patterns).");
        if (rules.Count == 0) throw new InvalidDataException("The profile has no usable match rules.");

        var displays = incoming.Displays.Take(4).Select(d => new DisplayOverride
        {
            Display = null,                                                   // never import someone else's monitor path
            SaturationPercent = d.SaturationPercent is { } p ? Math.Clamp(p, -100, 100) : null,
            Gamma = d.Gamma is { } g ? Math.Clamp(g, 0.6, 1.0) : null,
            // NativeSaturation, Mode and Hdr are machine-specific: not imported.
        }).ToList();

        // Audio: keep only the volume; device IDs/names from someone else's PC are meaningless here.
        var audio = incoming.Audio?.VolumePercent is { } vol ? new AudioOverride(VolumePercent: Math.Clamp(vol, 0, 100)) : null;
        if (incoming.Audio?.DeviceId is not null || incoming.Audio?.DeviceName is not null)
            warnings.Add("The audio device was not imported. Pick one of your own devices after importing.");
        // Power plan: only the three built-in plans have the same GUID on every PC.
        Guid? plan = incoming.PowerPlan is { } pp && BuiltInPlans.Contains(pp) ? pp : null;

        var profile = new Profile
        {
            Id = Guid.NewGuid(), Name = Truncate(incoming.Name, 60), Enabled = true, Priority = 0,
            Match = rules, Scope = DisplayScope.GameMonitor, Audio = audio, PowerPlan = plan,
            Overlay = incoming.Overlay, Displays = displays, Modified = DateTimeOffset.UtcNow,
        };

        var clash = current.Games.FirstOrDefault(g => g.Match.Any(a => rules.Any(b => a.Kind == b.Kind &&
                        string.Equals(a.Value, b.Value, StringComparison.OrdinalIgnoreCase))));
        if (clash is not null) warnings.Add($"You already have \"{clash.Name}\" for this game. Importing will replace it.");
        return new ImportPreview(profile, warnings, clash);
    }

    private static bool RegexIsSafe(string pattern, List<string> warnings)
    {
        try { _ = new System.Text.RegularExpressions.Regex(pattern, System.Text.RegularExpressions.RegexOptions.None, TimeSpan.FromMilliseconds(20)); return true; }
        catch (ArgumentException) { warnings.Add("A title pattern was invalid and was removed."); return false; }
    }

    private static string Truncate(string s, int n) => string.IsNullOrWhiteSpace(s) ? "Imported profile" : s.Length <= n ? s : s[..n];
}
```

**Step 3 — preview screen.** Show name, matched game ("Steam app 1172470 · r5apex.exe"), what it changes ("Volume 80 % · FPS counter top-left · Saturation 75 % on the game's monitor"), the warnings list, and two buttons: Import / Cancel. If `Replaces` is set, show the old values beside the new ones.

**Step 4 — save through the normal path.** `settings with { Games = [..settings.Games.Where(g => g.Id != preview.Replaces?.Id), preview.Profile] }` → `SettingsStore.Save` (atomic write + `.bak`). Never write the imported file's bytes into settings.

**Step 5 — tests that pin the safety rules.**

| Input file | Expected |
|---|---|
| `ExactPath` rule `C:\Users\alice\Games\r5apex.exe` | Rule dropped, warning shown |
| `ExeName` value `..\..\evil\r5apex.exe` | Becomes `r5apex.exe` |
| `SaturationPercent: 9999` | Clamped to 100 |
| `Audio.DeviceId` from another PC | Dropped, warning "pick your own device" |
| `PowerPlan` custom GUID | Dropped (only built-in plans import) |
| `SchemaVersion: 7` | Refused: "newer version of the app" |
| 2 MB file | Refused before parsing |
| Regex `(a+)+$` | Kept but matcher times out at 20 ms; fuzz test proves no hang |
| Unknown field `"PostInstallCommand"` | Ignored, never stored |

## Pitfalls
- **Storing machine-specific values only.** Audio endpoint IDs, custom power plan GUIDs and NVIDIA 0–63 vs AMD colour ranges differ per PC; a shared profile breaks. Fix: names/percent by default, IDs and native values as local overrides.
- **Non-deterministic ties.** Two ExeName rules → profile flips between runs. Fix: Priority then Modified, and warn on duplicates.
- **Saving on every slider tick.** Disk churn and half-written files. Fix: 500 ms debounce + atomic write.
- **Overwriting a newer schema.** An older build "downgrades" the file and drops fields. Fix: refuse to save when `SchemaVersion` > supported.
- **Exporting full paths.** Leaks `C:\Users\<name>`. Fix: export ExeName/SteamAppId only.
- **Catastrophic regex.** User regex hangs the matcher on long titles. Fix: 20 ms timeout (already in `IsMatch`), length cap.
- **Journal and settings in one file.** A settings reset loses the crash originals. Fix: separate files and folders.
- **`Path.GetFullPath` on odd inputs.** Throws on invalid characters from hand-edited files. Fix: catch `ArgumentException` (already treated as no match) and validate on load.

## Quick reference

| Item | Value |
|---|---|
| Schema | `SchemaVersion` 2 (3 when adding HDR values) |
| Score | ExactPath 100, SteamAppId 90, PathPrefix 60, ExeName 40, TitleRegex 30 |
| Tie-break | Priority (higher wins), then Modified (newer wins) |
| Scopes | `GameMonitor`, `AllMonitors`, `Listed` |
| Revert policies | `OnFocusLossAndExit`, `OnExitOnly` |
| Files | `settings.json`, `settings.json.bak`, `settings.json.tmp` in `%APPDATA%\<AppName>` |
| Export | `<name>.gameprofile.json` |
| Built-in power plans | Balanced `381b4222-…`, High performance `8c5e7fda-…`, Power saver `a1841308-…` |
| Regex timeout | 20 ms |

## FAQ

**Can a profile setting make the app unsafe for anti-cheat?** No: profiles only store values and match rules, and matching uses the exe path/name and window title the OS already gives every app. Never add a profile field that reads game memory or files ([[Anti-Cheat Compatibility Checklist]]).

**What happens when the profile's headset isn't plugged in?** The audio module resolves by ID, then by name; if neither is found it skips (leaving the current device) and the profile shows "Device not found". The other modules still apply.

**Why percent instead of the native NVIDIA 0–63 value for colour?** Percent moves between NVIDIA, AMD and Intel machines; the native value is kept as an optional power-user override that wins when set.

**How should multi-monitor profiles work?** Default scope is "the game's monitor". `Listed` targets specific monitors by `DevicePath` with EDID fallback, and a missing monitor falls back to the game's monitor with a warning.

**Where do HDR values go?** Separate nullable fields per display override (schema 3). Null means "don't change in HDR", which is the safe default ([[HDR, Monitors and Multi-Monitor]]).

**What if two profiles match the same game?** The score table decides (exact path beats app ID beats prefix beats exe name beats title), then Priority, then newest. The UI warns about duplicate rules and shows "Why this profile?".

**Where should settings live — registry or JSON?** JSON in `%APPDATA%\<AppName>`: human-readable, easy to back up and share, and atomic with temp-file + move. The registry is only for the "Start with Windows" Run key.

**Is a community profile gallery a good paid feature?** Importing and sharing are good growth loops; keep import free and consider premium "packs" only for curated sets. Selling ideas are in [[Gaming Utility Teardowns]] and [[Store Listing and Screenshots for a Gaming Utility]].

**How do I migrate when I add a field?** Bump `SchemaVersion`, add a no-op or transform step in `Migrate`, keep a real old file in `tests/fixtures/`, and refuse to save over a newer schema.

**How do I let users share profiles in chat?**
Use a versioned share code: compressed portable JSON, base64url, with a checksum. Decode with a size cap and run the normal import validation.

**Can profiles sync between my desktop and laptop?**
Yes for portable fields. Keep device-bound fields (audio endpoints, monitor paths) in a per-machine file so sync never overwrites them.

## Unverified / changes fast
- Example Steam app ID in the worked example (shape only; read real IDs from the user's library).
- HDR vs SDR perceived saturation difference (community observation).
- Built-in power plan GUIDs are stable on stock Windows; OEM images and Windows 11 power modes can hide or replace them (check `powercfg /list`).
- Suggested colour tokens are placeholders, not brand colours.
- Steam app ID mapping relies on Steam's library file layout (see [[Launchers, Capture and Integrations]]).

- `System.IO.Hashing.Crc32.HashToUInt32` availability in the System.IO.Hashing package version you reference (check the API).

## Key takeaways
- Model the user's original settings as the Default profile; games only override.
- Score rules (exact path > app id > prefix > exe name > title) and let the UI explain the winning rule.
- Atomic writes + backup + schema version from day one, because profile files outlive app versions.

## Feature ideas to reuse
- "Why this profile?" tooltip showing the winning rule and score.
- One-click "duplicate profile for another monitor".
- Profile packs: "Competitive FPS pack" with 10 popular games preset (ExeName + SteamAppId only, overlay and volume only).
- Per-profile notes field for users ("set in-game gamma to 2.2 first").
- "Headset follows the game": one toggle that switches to the headset for any profiled game and back to speakers on exit.

## Real-world references
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — Playnite (game library model, Steam/Epic IDs), nvidiaProfileInspector (per-game driver profiles), vibranceGUI's registry-based settings (no licence: study only).
- [[Reference Repos - Windows Desktop Apps]] — EarTrumpet (per-app audio, endpoint handling).
- [[Reference Repos - Windows Desktop Apps]] — PowerToys settings (JSON per module, schema versions), Flow Launcher plugin settings.
- [[Cookbook - CSharp Everyday Tasks]] — System.Text.Json, atomic file writes.
- [[Cookbook - WPF and WinUI UI Recipes]] — list/detail screens, sliders with numeric boxes.
- [[Template - WPF Tray Utility]] — settings folder layout and startup.
- Microsoft Learn, System.Text.Json source generation: https://learn.microsoft.com/en-us/dotnet/standard/serialization/system-text-json/source-generation
- Microsoft Learn, regular expression timeouts (`Regex` match timeout): https://learn.microsoft.com/en-us/dotnet/standard/base-types/best-practices-regex

- [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]] — a bot that could host share-code cards.
- [[Licence Server and Activation Backend]] — if profile sync joins an existing account backend.

## Sources
- https://raw.githubusercontent.com/juv/vibranceGUI/master/vibrance.GUI/NVIDIA/NvidiaDynamicVibranceProxy.cs
- https://raw.githubusercontent.com/juv/vibranceGUI/master/vibrance.GUI/common/RegistryController.cs
- https://docs.rs/crate/game-detector/0.2.1/source/src/steam.rs
- https://learn.microsoft.com/en-us/dotnet/standard/serialization/system-text-json/source-generation — source-generated JSON (not re-checked 2026-11)

## Related
- [[Game Detection and Per-Game Profiles]] — producing `ForegroundInfo`
- [[Project Walkthrough - Gaming Tray Utility]] — `ProfileEngine` consuming this model
- [[Windows Display Settings Cookbook]] — `DisplayRef` identity and rational refresh
- [[HDR, Monitors and Multi-Monitor]] — when the HDR value applies
- [[Hotkeys, Audio, Input and RGB]] — switching the default audio device the audio module stores
- [[Performance Tweaks - Real vs Placebo]] — applying and journalling the power plan honestly
- [[Launchers, Capture and Integrations]] — Steam/Epic import feeding `SteamAppId` rules
- [[Property-Based Testing and Fuzzing]] — fuzzing the importer
- [[Snapshot Testing with Verify]] — round-trip JSON tests
- [[UI Review Checklist]], [[Accessibility Checklist]]
