---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, gaming-utility, integrations]
source: claude-chat
cssclasses: [sec-gaming]
type: guide
summary: "Reading installed games from Steam (VDF/ACF), Epic (.item JSON) and other launchers, capturing windows with Windows.Graphics.Capture (HDR, borderless consent), driving OBS over obs-websocket 5.x (port 4455) for clips, and opt-in Discord Rich Presence; plus a replay-buffer design (encoded ring buffer, keyframes, A/V sync, codec licensing) and a clip-sharing web service."
use-when: ["auto-importing a user's installed games to create profiles", "launching a game by store URI from a tray menu", "taking a screenshot of one game window, including HDR", "saving a replay clip without writing a recorder", "showing the app's status on Discord"]
stack: [csharp, dotnet, winrt, wgc, obs-websocket, steam, epic]
level: intermediate
verified: 2026-11-27
---

# Launchers, Capture and Integrations

> [!summary] TL;DR
> - **Steam:** root = `SteamPath` under `HKCU\Software\Valve\Steam` (HKLM fallback); libraries in `libraryfolders.vdf`; one `appmanifest_<appid>.acf` per game; launch `steam://rungameid/<appid>`.
> - **Epic:** `C:\ProgramData\Epic\EpicGamesLauncher\Data\Manifests\*.item` JSON (`InstallLocation`, `LaunchExecutable`, `DisplayName`, `AppName`, `CatalogNamespace`, `CatalogItemId`); the folder may not exist.
> - **Capture:** Windows.Graphics.Capture (per window, HDR with FP16, border removal needs packaged-app consent); DXGI duplication is per monitor only.
> - **Clips:** don't build a recorder first — drive OBS via obs-websocket 5.x (`ws://127.0.0.1:4455`, `SaveReplayBuffer`).
> - **Discord presence** is public — opt-in only, never more than "Playing X with profile Y".

## Use this note when
- Onboarding should fill profiles from installed games automatically.
- You want screenshots/clips or Discord status as features.

Read instead: [[Screen Capture and Recording Tools Build Guide]] for a full recorder; [[Steam Tools Build Guide]] for Steam-specific tools; [[Discord Bots Build Guide]] for bots (not presence).

Reading game libraries (Steam, Epic), capturing and clipping gameplay (Windows.Graphics.Capture, OBS websocket), and Discord Rich Presence. Library scans feed the profile model in [[Per-Game Profile Data Model and UI]].

## Reading installed games

| Store | Where | Format | Launch |
|---|---|---|---|
| Steam | Library roots are listed in `libraryfolders.vdf`. The Rust `game-detector` crate reads `<Steam>\config\libraryfolders.vdf`; other parsers read `<Steam>\steamapps\libraryfolders.vdf`, so try both. Each root's `steamapps\appmanifest_<appid>.acf` describes one game | Valve KeyValues (VDF/ACF). Fields include `appid`, `name`, `installdir`, `StateFlags`, `SizeOnDisk`, `LastUpdated`, `buildid`, `LauncherPath` | `steam://rungameid/<appid>` (Valve's wiki: same as `run` but also supports mods and non-Steam shortcuts) or `steam://run/<appid>` (listed on Valve's App IDs page) |
| Epic | `C:\ProgramData\Epic\EpicGamesLauncher\Data\Manifests\*.item` | JSON. **Resolved field names** (from game-detector's serde model): `InstallLocation`, `LaunchExecutable`, `DisplayName`, `AppName`, `CatalogNamespace`, `CatalogItemId`, plus flags like `bIsIncompleteInstall`, `bIsApplication`, `bCanRunOffline` | `com.epicgames.launcher://apps/<CatalogNamespace>%3A<CatalogItemId>%3A<AppName>?action=launch&silent=true` (pattern from an Epic forum document found via search; a bare AppName works for some titles only) |
| Others (GOG, Battle.net, Ubisoft, EA, Xbox) | Varies | Varies | Study **Playnite's** MIT-licensed library plugins as a reference |

- **Resolved:** the Steam path is the `SteamPath` value under `Software\Valve\Steam`, read from `HKEY_CURRENT_USER` first with `HKEY_LOCAL_MACHINE` as fallback (how game-detector does it). Default install: `C:\Program Files (x86)\Steam`. `SteamPath` uses forward slashes; normalise it.
- The Epic `Manifests` folder is hidden and **may not exist** on fresh installs. Handle a missing directory.
- Parsers to borrow or learn from:
  - Rust: `steamlocate`, `game-detector` (handles Steam and Epic)
  - Python: `steamfiles`
  - JavaScript: `get-installed-steam-apps`
- **Why it matters:** auto-filling per-game profiles with real exe paths, names and icons removes the most tedious onboarding step. See [[Game Detection and Per-Game Profiles]].

### Minimal VDF/ACF parser (C#)

Not run — check before use.
```csharp
/// Parses Valve KeyValues text ("key" "value" / "key" { ... }) into nested dictionaries.
/// Enough for libraryfolders.vdf and appmanifest_*.acf. Escapes: \" \\ \n \t.
public static class Vdf
{
    public static Dictionary<string, object> Parse(string text)
    {
        int i = 0; return ParseObject(text, ref i, topLevel: true);
    }

    private static Dictionary<string, object> ParseObject(string s, ref int i, bool topLevel)
    {
        var d = new Dictionary<string, object>(StringComparer.OrdinalIgnoreCase);
        while (true)
        {
            SkipWs(s, ref i);
            if (i >= s.Length) { if (topLevel) return d; throw new FormatException("Unexpected end of VDF"); }
            if (s[i] == '}') { i++; return d; }
            string key = ReadString(s, ref i);
            SkipWs(s, ref i);
            if (i < s.Length && s[i] == '{') { i++; d[key] = ParseObject(s, ref i, topLevel: false); }
            else d[key] = ReadString(s, ref i);
        }
    }

    private static void SkipWs(string s, ref int i)
    {
        while (i < s.Length)
        {
            if (char.IsWhiteSpace(s[i])) { i++; continue; }
            if (s[i] == '/' && i + 1 < s.Length && s[i + 1] == '/') { while (i < s.Length && s[i] != '\n') i++; continue; }
            break;
        }
    }

    private static string ReadString(string s, ref int i)
    {
        if (s[i] != '"') { int start = i; while (i < s.Length && !char.IsWhiteSpace(s[i]) && s[i] is not '{' and not '}') i++; return s[start..i]; }
        var sb = new System.Text.StringBuilder(); i++;
        while (i < s.Length && s[i] != '"')
        {
            if (s[i] == '\\' && i + 1 < s.Length)
            { i++; sb.Append(s[i] switch { 'n' => '\n', 't' => '\t', _ => s[i] }); i++; continue; }
            sb.Append(s[i++]);
        }
        i++; return sb.ToString();
    }
}
```

### Steam and Epic scanners

Not run — check before use.
```csharp
using Microsoft.Win32;
using System.Text.Json;

public sealed record InstalledGame(string Store, string Id, string Name, string InstallDir, string? LaunchUri, string? MainExe);

public static class LibraryScanner
{
    public static string? FindSteamRoot()
    {
        foreach (var hive in new[] { Registry.CurrentUser, Registry.LocalMachine })
        {
            using var k = hive.OpenSubKey(@"Software\Valve\Steam");
            if (k?.GetValue("SteamPath") is string p && Directory.Exists(p)) return Path.GetFullPath(p.Replace('/', '\\'));
        }
        var def = @"C:\Program Files (x86)\Steam";
        return Directory.Exists(def) ? def : null;
    }

    public static IEnumerable<InstalledGame> ScanSteam()
    {
        var root = FindSteamRoot(); if (root is null) yield break;
        var vdfPath = new[] { Path.Combine(root, "steamapps", "libraryfolders.vdf"), Path.Combine(root, "config", "libraryfolders.vdf") }
                      .FirstOrDefault(File.Exists);
        var libraries = new List<string> { root };
        if (vdfPath is not null)
        {
            Dictionary<string, object> data;
            try { data = Vdf.Parse(File.ReadAllText(vdfPath)); } catch (FormatException) { data = new(); }
            if (data.TryGetValue("libraryfolders", out var lf) && lf is Dictionary<string, object> folders)
                foreach (var entry in folders.Values.OfType<Dictionary<string, object>>())
                    if (entry.TryGetValue("path", out var p) && p is string path) libraries.Add(path.Replace(@"\\", @"\"));
        }
        foreach (var lib in libraries.Distinct(StringComparer.OrdinalIgnoreCase))
        {
            var apps = Path.Combine(lib, "steamapps");
            if (!Directory.Exists(apps)) continue;
            foreach (var acf in Directory.EnumerateFiles(apps, "appmanifest_*.acf"))
            {
                Dictionary<string, object> m;
                try { m = Vdf.Parse(File.ReadAllText(acf)); } catch (Exception) { continue; }
                if (m.GetValueOrDefault("AppState") is not Dictionary<string, object> st) continue;
                var id = st.GetValueOrDefault("appid") as string ?? "";
                var name = st.GetValueOrDefault("name") as string ?? id;
                var dir = Path.Combine(apps, "common", st.GetValueOrDefault("installdir") as string ?? "");
                if (id is "228980") continue;                            // Steamworks Common Redistributables
                yield return new InstalledGame("Steam", id, name, dir, $"steam://rungameid/{id}", GuessMainExe(dir));
            }
        }
    }

    public static IEnumerable<InstalledGame> ScanEpic()
    {
        var dir = @"C:\ProgramData\Epic\EpicGamesLauncher\Data\Manifests";
        if (!Directory.Exists(dir)) yield break;                        // fresh installs may not have it
        foreach (var f in Directory.EnumerateFiles(dir, "*.item"))
        {
            JsonElement r;
            try { r = JsonDocument.Parse(File.ReadAllText(f)).RootElement; } catch (JsonException) { continue; }
            string Get(string n) => r.TryGetProperty(n, out var v) && v.ValueKind == JsonValueKind.String ? v.GetString()! : "";
            if (r.TryGetProperty("bIsIncompleteInstall", out var inc) && inc.ValueKind == JsonValueKind.True) continue;
            var install = Get("InstallLocation");
            var exe = Get("LaunchExecutable");
            var uri = $"com.epicgames.launcher://apps/{Uri.EscapeDataString(Get("CatalogNamespace"))}%3A" +
                      $"{Uri.EscapeDataString(Get("CatalogItemId"))}%3A{Uri.EscapeDataString(Get("AppName"))}?action=launch&silent=true";
            yield return new InstalledGame("Epic", Get("AppName"), Get("DisplayName"), install, uri,
                                           string.IsNullOrEmpty(exe) ? null : Path.Combine(install, exe));
        }
    }

    /// Steam manifests don't name the exe. Heuristic: largest .exe in the top two levels that isn't a known helper.
    private static string? GuessMainExe(string dir)
    {
        if (!Directory.Exists(dir)) return null;
        string[] skip = { "unins", "crash", "redist", "setup", "launcher", "vc_redist", "dxsetup", "easyanticheat", "battleye" };
        return Directory.EnumerateFiles(dir, "*.exe", new EnumerationOptions { RecurseSubdirectories = true, MaxRecursionDepth = 3, IgnoreInaccessible = true })
                        .Where(p => !skip.Any(s => Path.GetFileName(p).Contains(s, StringComparison.OrdinalIgnoreCase)))
                        .OrderByDescending(p => new FileInfo(p).Length)
                        .FirstOrDefault();
    }
}
```

- The exe guess is a heuristic; show it to the user and let them correct it. Store the Steam app ID as a separate match rule so a wrong exe guess still matches by install folder.
- Launch with `Process.Start(new ProcessStartInfo(uri) { UseShellExecute = true })`. Never build the URI from untrusted text without escaping.
- Icons: `Icon.ExtractAssociatedIcon(exePath)` gives a 32 px icon; Steam's `appcache\librarycache` folder has artwork (layout changes between Steam versions; unverified).

### Steam details worth knowing

| Item | Detail | Status |
|---|---|---|
| `StateFlags` | Bit field; `4` = fully installed is the common case, other bits mean update required/running/downloading (e.g. `1026`, `1542` seen in the wild) | Community-documented, **unverified** |
| `shortcuts.vdf` | Non-Steam games added by the user, in `<Steam>\userdata\<id>\config\shortcuts.vdf`, **binary** VDF (not the text format above) | Known format, parser not included here |
| `LastPlayed` | In `localconfig.vdf` per user | **Unverified** location |
| Running game | Registry `HKCU\Software\Valve\Steam\RunningAppID` (0 when none) | Community-known, **unverified**; handy to confirm a Steam game is running without touching it |
| App ID 228980 | Steamworks Common Redistributables — skip | Valve's App IDs page |

**`StateFlags` bits** as listed in SteamKit2's `EAppState` enum (community reverse-engineering of the Steam client, **unverified** against anything Valve publishes):

| Bit | Value | Meaning |
|---|---|---|
| 1 | 2 | UpdateRequired |
| 2 | 4 | FullyInstalled |
| 3 | 8 | Encrypted |
| 4 | 16 | Locked |
| 5 | 32 | FilesMissing |
| 6 | 64 | AppRunning |
| 7 | 128 | FilesCorrupt |
| 8 | 256 | UpdateRunning |
| 9 | 512 | UpdatePaused |
| 10 | 1024 | UpdateStarted |
| 11 | 2048 | Uninstalling |
| 20 | 1048576 | Downloading |

So `1026` = UpdateStarted + UpdateRequired, and `1542` = UpdateStarted + UpdatePaused + FullyInstalled + UpdateRequired. Practical rule: treat a game as playable when `(StateFlags & 4) != 0` and `(StateFlags & 2048) == 0`; show anything else greyed out with "Updating in Steam".

### Other launchers (starting points, all **unverified** — check on a real install)

| Launcher | Where installs are recorded | Notes |
|---|---|---|
| GOG Galaxy | `HKLM\SOFTWARE\WOW6432Node\GOG.com\Games\<gameId>` with `path`, `exe`, `gameName` | Galaxy also has a SQLite DB; registry is simpler |
| Ubisoft Connect | `HKLM\SOFTWARE\WOW6432Node\Ubisoft\Launcher\Installs\<id>` → `InstallDir` | Exe not recorded; use the heuristic |
| EA app | `C:\ProgramData\EA Desktop\...` install data; older Origin used `HKLM\SOFTWARE\WOW6432Node\Origin Games` | Format changed with the EA app |
| Battle.net | `C:\ProgramData\Battle.net\Agent\product.db` (protobuf) | Use Playnite's plugin as a reference |
| Xbox / Microsoft Store (GDK) | `Windows.Management.Deployment.PackageManager.FindPackagesForUser("")` and `XboxGames` folders | Many GDK games are Win32 exes inside a package folder |

Playnite's MIT library plugins are the best maintained reference for all of these.

## Capture: Windows.Graphics.Capture (WGC)
- **Flow:**
  1. `GraphicsCaptureSession.IsSupported()`.
  2. Get an item: `GraphicsCapturePicker` (system UI, user consent) or the programmatic `IGraphicsCaptureItemInterop::CreateForWindow` / `CreateForMonitor` from HWND/HMONITOR.
  3. `Direct3D11CaptureFramePool.Create(device, B8G8R8A8, buffers, size)`. Use `CreateFreeThreaded` if you don't have a dispatcher queue (typical for a tray app).
  4. `CreateCaptureSession(item)` → `StartCapture()`.
  5. Read frames from `FrameArrived` or `TryGetNextFrame`.
- **Frame handling:**
  - Frames carry `ContentSize`, `Surface` and a QPC `SystemRelativeTime`.
  - **Dispose frames quickly** to return buffers.
  - Call `Recreate` on resize or device loss.
- **HDR:** use `R16G16B16A16Float` throughout, or captures look washed out, then tone-map for SDR sharing.
- **Yellow border (resolved):** `GraphicsCaptureSession.IsBorderRequired` exists from Windows 10.0.20348 (UniversalApiContract v12). Setting it to false only takes effect after the user grants consent via `GraphicsCaptureAccess.RequestAccessAsync(GraphicsCaptureAccessKind.Borderless)`, which needs the `graphicsCaptureWithoutBorder` capability in the **package manifest** (so in practice a packaged/MSIX app). If consent is denied, setting false "succeeds" but the border still shows, and any other app requiring the border for the same window wins. The cursor can be included or excluded (`IsCursorCaptureEnabled`).
- **WGC vs DXGI Desktop Duplication:**
  - DXGI captures whole monitors only, and you draw the cursor yourself.
  - WGC captures single windows and occluded or moved windows correctly. A community FAQ for Lossless Scaling recommends WGC, notes DXGI doesn't recompose MPO layers properly, and says both give black frames for DRM content.

Not run — check before use.
```csharp
// Screenshot one window with WGC from a .NET 8 desktop app. Untested sketch.
// csproj: <TargetFramework>net8.0-windows10.0.20348.0</TargetFramework> (gives the Windows SDK projections)
using System.Runtime.InteropServices;
using Windows.Graphics.Capture;
using Windows.Graphics.DirectX;
using WinRT;

[ComImport, Guid("3628E81B-3CAC-4C60-B7F4-23CE0E0C3356"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IGraphicsCaptureItemInterop
{
    IntPtr CreateForWindow(IntPtr window, ref Guid iid);
    IntPtr CreateForMonitor(IntPtr monitor, ref Guid iid);
}

static GraphicsCaptureItem CreateItemForWindow(IntPtr hwnd)
{
    var factory = ActivationFactory.Get("Windows.Graphics.Capture.GraphicsCaptureItem");
    var interop = factory.AsInterface<IGraphicsCaptureItemInterop>();
    var iid = typeof(GraphicsCaptureItem).GUID;      // check: CsWinRT may need GuidGenerator.GetIID(typeof(GraphicsCaptureItem))
    var ptr = interop.CreateForWindow(hwnd, ref iid);
    var item = GraphicsCaptureItem.FromAbi(ptr);
    Marshal.Release(ptr);
    return item;
}
// Then: create an IDirect3DDevice from a D3D11 device (CreateDirect3D11DeviceFromDXGIDevice),
// Direct3D11CaptureFramePool.CreateFreeThreaded(device, DirectXPixelFormat.B8G8R8A8UIntNormalized, 1, item.Size),
// session = pool.CreateCaptureSession(item); session.IsCursorCaptureEnabled = false; session.StartCapture();
// take the first frame from FrameArrived, copy to a staging texture, encode PNG, Dispose everything.
```

**WGC version checkpoints** (from memory of the API reference metadata; **verify**): `GraphicsCaptureSession` arrived in Windows 10 1803; `IGraphicsCaptureItemInterop::CreateForWindow`/`CreateForMonitor` work from 1903; `IsCursorCaptureEnabled` from 2004; `IsBorderRequired` from build 20348; `GraphicsCaptureSession.MinUpdateInterval` (frame-rate cap) on Windows 11 (**unverified** build). Feature-detect with `ApiInformation.IsPropertyPresent`.

**Target framework (2026-11-28):** the sketch above says .NET 8; on the current .NET 10 SDK use `<TargetFramework>net10.0-windows10.0.20348.0</TargetFramework>` (or `...10.0.22621.0` if you also use Windows 11 APIs such as LampArray). The Windows SDK projection package is pulled in automatically by the TFM suffix. .NET 8 reaches end of support in November 2026, so new builds should not target it.

The D3D11 plumbing (device creation, staging copy) is long; Microsoft's screen-capture docs and the Windows.UI.Composition samples show it. For a screenshot hotkey or a before/after comparison you only need one frame.

## Clipping / instant replay
- **Build-your-own replay buffer:** WGC frames → hardware encoder (Media Foundation H.264/HEVC, NVENC/AMF/QSV via FFmpeg) → a ring buffer of the last N seconds → mux to MP4 on hotkey. Add audio with WASAPI loopback. This is a big job: encoder quirks, A/V sync, HDR.
- **Drive OBS instead:** obs-websocket is **bundled with OBS 28+**. The 5.x protocol uses **default port 4455**, with an auto-generated password. Requests such as starting or stopping recording, saving the replay buffer and switching scenes are listed in the protocol doc (`docs/generated/protocol.md`).
  - Clients: Python `simpleobsws` / `obsws-python`, JS `obs-websocket-js`, Rust `obws`, Go `goobs`, Java, Dart. **Resolved for C#:** `obs-websocket-dotnet` (NuGet of the same name, MIT) says its 5.7.0 release targets the obs-websocket 5.7.0 protocol.

Not run — check before use.
```csharp
// Raw obs-websocket 5.x client: connect, authenticate, SaveReplayBuffer. Untested sketch;
// op codes and auth scheme are from memory of the 5.x protocol doc - verify against protocol.md.
using System.Net.WebSockets;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;

static async Task SaveReplayAsync(string password, CancellationToken ct)
{
    using var ws = new ClientWebSocket();
    await ws.ConnectAsync(new Uri("ws://127.0.0.1:4455"), ct);

    var hello = await ReceiveJson(ws, ct);                       // op 0 Hello
    var auth = hello["d"]?["authentication"];
    var identify = new JsonObject { ["op"] = 1, ["d"] = new JsonObject { ["rpcVersion"] = 1 } };
    if (auth is not null)
    {
        string salt = auth["salt"]!.GetValue<string>(), challenge = auth["challenge"]!.GetValue<string>();
        string secret = B64Sha256(password + salt);
        identify["d"]!["authentication"] = B64Sha256(secret + challenge);
    }
    await SendJson(ws, identify, ct);
    var identified = await ReceiveJson(ws, ct);                  // op 2 Identified
    if (identified["op"]?.GetValue<int>() != 2) throw new InvalidOperationException("OBS auth failed");

    await SendJson(ws, new JsonObject { ["op"] = 6, ["d"] = new JsonObject {
        ["requestType"] = "SaveReplayBuffer", ["requestId"] = Guid.NewGuid().ToString() } }, ct);
    var resp = await ReceiveJson(ws, ct);                        // op 7 RequestResponse
    bool ok = resp["d"]?["requestStatus"]?["result"]?.GetValue<bool>() == true;
    if (!ok) throw new InvalidOperationException($"OBS: {resp["d"]?["requestStatus"]?["comment"]}");  // e.g. replay buffer not active
    await ws.CloseAsync(WebSocketCloseStatus.NormalClosure, "bye", ct);
}

static string B64Sha256(string s) => Convert.ToBase64String(SHA256.HashData(Encoding.UTF8.GetBytes(s)));
static Task SendJson(ClientWebSocket ws, JsonNode n, CancellationToken ct) =>
    ws.SendAsync(Encoding.UTF8.GetBytes(n.ToJsonString()), WebSocketMessageType.Text, true, ct);
static async Task<JsonNode> ReceiveJson(ClientWebSocket ws, CancellationToken ct)
{
    var buf = new byte[64 * 1024]; using var ms = new MemoryStream();
    WebSocketReceiveResult r;
    do { r = await ws.ReceiveAsync(buf, ct); ms.Write(buf, 0, r.Count); } while (!r.EndOfMessage);
    return JsonNode.Parse(ms.ToArray())!;
}
```

- **Benchmarks for UX:**
  - Medal: **F8 saves the last 30 s**, auto-clips highlights in supported games, up to 4K144 with AV1.
  - NVIDIA App: Instant Replay of the last 30 s, Highlights.
  - Razer Cortex: Game Clips of the last 30 s.

## Discord Rich Presence
- Current official path: the **Discord Social SDK**, for native game and app integrations, including off-platform ones. The docs mention custom text fields, timestamps (elapsed session), party size, uploaded art assets and a "Join" button. The overview page says it's for "your game or app" but doesn't explicitly confirm non-game utilities.
- The Embedded App SDK is for Activities inside Discord, so it isn't relevant here.
- Many existing tools use community IPC libraries (for example discord-rpc-csharp). Their status relative to the Social SDK is **still unverified** (the overview page doesn't mention the legacy Game SDK or RPC), so check Discord's docs before shipping.
- Rich Presence is **public on the user's profile** (Discord recommends a test account during development). Make it opt-in, and never broadcast more than "Playing X with Profile Y."
- **Idea:** "Using GameShelf · CS2 Competitive profile" as a status line gives free word-of-mouth marketing.

## Designing your own replay buffer (when OBS isn't an option)

Driving OBS is the right first step. Build your own only when clipping is the product. The design that every serious recorder converges on:

```mermaid
flowchart LR
  WGC[WGC frame pool: GPU texture] --> CONV[GPU colour convert: BGRA/FP16 to NV12 or P010]
  CONV --> ENC[Hardware encoder: MF H.264/HEVC/AV1 or NVENC/AMF/QSV]
  ENC --> RB[Ring buffer of encoded packets, last N seconds]
  AUD[WASAPI process loopback + mic] --> AENC[AAC/Opus encoder] --> RB
  HK[Save hotkey] --> MUX[Cut at keyframe, mux to MP4/MKV on a worker]
  RB --> MUX
```

Rules that decide quality:

| Decision | Recommendation | Why |
|---|---|---|
| What to buffer | **Encoded packets**, never raw frames | 30 s of raw 1440p BGRA at 60 FPS is ~26 GB; encoded at 20 Mbit/s it's ~75 MB |
| Memory budget | `seconds × bitrate / 8` + 10 % | 60 s × 30 Mbit/s ≈ 225 MB; show the number next to the length slider |
| Keyframe interval | 1–2 s (GOP) | A clip must start on a keyframe; the save drops packets before the first keyframe in range, so the clip may be up to one GOP longer |
| Encoder | Hardware only (Media Foundation hardware MFT, or vendor SDKs via FFmpeg) | Software x264 at 1440p60 costs the game CPU time |
| Copy path | Keep frames on the GPU (texture → encoder) | CPU readback of every frame destroys the "no FPS cost" promise |
| Rate control | VBR with a max bitrate, or CQP for quality-first | Constant bitrate wastes space on static scenes |
| Timestamps | Use the WGC frame `SystemRelativeTime` and the audio device clock, both mapped to QPC | A/V drift is the most common bug in home-made recorders |
| HDR | Encode HEVC/AV1 10-bit (P010) with PQ metadata, or tone-map to SDR | Encoding FP16 HDR as 8-bit SDR looks washed out |
| Save | Mux on a background thread; write to a temp file, then rename | The game must not hitch when the user presses save |
| Disk | Default folder under `Videos\<App>\<Game>`, show free space, auto-delete oldest above a quota | Clip folders silently fill drives |

Licensing and codecs:
- Using the **OS or GPU-driver encoders** (Media Foundation, NVENC, AMF, QSV) means you don't ship a codec implementation. Shipping your own H.264/HEVC encoder brings patent-pool questions; ask a lawyer before doing that commercially.
- FFmpeg is LGPL-2.1+ by default and GPL when built with GPL parts (x264, x265). An LGPL build linked dynamically is the usual choice for closed-source apps; keep its licence text and offer the source of the exact FFmpeg build you ship. See [[Open Source, Closed Source and Licences]].
- AV1 hardware encode needs recent GPUs (roughly RTX 40-series, RX 7000-series, Arc and newer); feature-detect and fall back to HEVC/H.264.

Anti-cheat stance: WGC capture plus a hardware encoder is the same path Game Bar and OBS's window/display capture use; nothing loads into the game. OBS's **game capture** source, by contrast, hooks the game's graphics API — never copy that approach into an anti-cheat-safe tool.

## What great looks like

- [ ] Library import finds Steam, Epic, GOG and Xbox installs on a fresh machine in under 5 s, never blocks the UI, and merges without overwriting user settings.
- [ ] Every launcher scanner tolerates a missing folder, malformed manifest, moved library and non-ASCII paths; each failure is logged and shown as "couldn't read Epic library", never a crash.
- [ ] Capture: the right window on the right monitor, HDR handled (FP16 + tone map or 10-bit encode), no yellow border where the OS allows removing it, cursor optional.
- [ ] Clips: saving never drops a game frame (verify with PresentMon during a save); the audio is in sync after 10 minutes of buffering; disk quota enforced.
- [ ] Integrations (OBS, Discord RPC) are opt-in, show connection state, reconnect after the other app restarts, and store secrets in the Windows Credential Manager / DPAPI, not in settings JSON.
- [ ] Privacy: clips and screenshots stay local unless the user shares one; nothing about installed games leaves the PC without consent.

## Second worked example: a clip-sharing web service

Context: the desktop tool saves clips; users want a "Share" button that uploads a clip and returns a link, like Medal or Outplayed. The backend is a small web/SaaS service. The desktop side stays simple; the hard parts are upload, processing, abuse and cost.

Flow:
1. **Desktop:** user clicks Share → app asks the API for an upload slot: `POST /clips` with size, duration, game, resolution. The API checks quota and returns a short-lived **pre-signed upload URL** (S3-compatible object storage) and a clip id.
2. **Desktop:** uploads the MP4 directly to storage with progress and resume (multipart upload for files > 100 MB). The API never proxies video bytes.
3. **Server worker:** on the storage "object created" event, validates the file (`ffprobe`: container, codecs, duration ≤ limit, resolution ≤ limit), transcodes a web-friendly rendition (H.264 + AAC MP4 or HLS) and a thumbnail, then marks the clip `ready`.
4. **Web page:** `/c/<id>` serves a player, Open Graph video tags so the link previews in Discord, and a report button.

Not run — check before use.
```ts
// api/clips.ts — Node 22 + Fastify 5 + @aws-sdk/client-s3 v3 (S3-compatible storage)
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "node:crypto";
import { z } from "zod";

const s3 = new S3Client({ region: process.env.S3_REGION, endpoint: process.env.S3_ENDPOINT });
const NewClip = z.object({
  bytes: z.number().int().positive().max(500 * 1024 * 1024),     // 500 MB cap
  durationS: z.number().positive().max(180),                      // 3 min cap
  game: z.string().max(100),
  width: z.number().int().max(3840), height: z.number().int().max(2160),
});

export async function createClip(req: any, reply: any) {
  const user = req.user;                                         // from your auth middleware
  const body = NewClip.parse(req.body);
  if (!(await quotaAllows(user.id, body.bytes))) return reply.code(429).send({ error: "quota" });

  const id = randomUUID();
  const key = `incoming/${user.id}/${id}.mp4`;
  const url = await getSignedUrl(s3, new PutObjectCommand({
    Bucket: process.env.S3_BUCKET, Key: key, ContentType: "video/mp4", ContentLength: body.bytes,
  }), { expiresIn: 900 });                                       // 15 min

  await db.clips.insert({ id, userId: user.id, key, status: "uploading", ...body });
  return { id, uploadUrl: url };
}
// quotaAllows and db are your own modules.
```

Design rules:
- **Never trust the client's metadata.** The worker re-reads duration, codecs and size from the file and rejects mismatches.
- **Abuse:** clips are user-generated content. You need a report flow, takedown handling (DMCA in the US, the notice-and-action duties of the EU Digital Services Act, and the UK Online Safety Act duties for user-to-user services), and rate limits per account. Game footage itself is usually allowed by publishers' video policies, but music in clips can trigger claims.
- **Cost:** storage + egress dominate. Transcode once, cap resolution for free users, expire unviewed clips after N days, and put a CDN in front.
- **Desktop UX:** upload in the background with a tray progress toast; copy the link when done; "Delete from server" in the app.
- Related: [[Discord Bot Features That Make a Great Bot]] (auto-posting clips to a channel) and [[API Security Hardening Checklist]].

## Common AI mistakes with launchers and capture

| Mistake | Fix |
|---|---|
| Hard-coding `C:\Program Files (x86)\Steam` | Read `SteamPath` from the registry; parse `libraryfolders.vdf` for every library |
| Parsing VDF with regex | Small tokenizer that handles nesting, escapes and quotes |
| Launching games with `Process.Start(exePath)` directly | Use the store URI so DRM, overlays and cloud saves work |
| Capturing with `BitBlt`/`CopyFromScreen` | Fails or goes black on DX games and HDR; use WGC |
| Buffering raw frames for instant replay | Buffer encoded packets |
| Software encoding for a "lightweight" recorder | Hardware encoder |
| Storing the OBS websocket password in plain JSON | Credential Manager or DPAPI |
| Using OBS "game capture" hooking techniques in your own recorder | Window/display capture only (WGC) |
| Setting Discord Rich Presence by default | Opt-in, and never show more than the game and profile name |

## Edge cases and failure modes

| Area | Case | Handling |
|---|---|---|
| Steam | Multiple Steam libraries on removable drives | Skip roots that don't exist right now; don't delete their profiles |
| Steam | Game "installed" but mid-download (`StateFlags` not fully installed) | Show greyed out; Steam's flag values aren't documented here (unverified) |
| Epic | `.item` JSON with BOM or partial write while the launcher updates | Retry once after 1 s; skip on failure |
| Epic | `bIsIncompleteInstall: true` | Skip |
| WGC | Capturing an exclusive-fullscreen game | May return black or stale frames; recommend borderless |
| WGC | DRM/protected content | Black frames by design |
| OBS | Replay buffer not started | OBS returns a failure status; tell the user to start it or send `StartReplayBuffer` first |
| OBS | Password changed | Auth fails: prompt for the new password; store it with DPAPI (`ProtectedData`) |
| Discord | Discord not running | Silently skip; retry when its process appears |

## Testing
- Keep sample `libraryfolders.vdf`, `appmanifest_*.acf` and Epic `.item` files in `tests/fixtures` (anonymise paths) and unit-test the parsers.
- Test a Steam library on a second drive and an Epic game moved with "Verify/Move".
- OBS: test with authentication on and off, and with OBS closed.

## Performance notes
- Library scans touch hundreds of small files: run them on a background thread at startup and on demand, not on every launch of the settings window.
- `GuessMainExe` walks game folders; cap recursion depth (3) and cache results by `installdir` + `LastUpdated`.
- WGC with `CreateFreeThreaded` raises frames on a worker thread; never block it.

## Decision guide

| You want | Use | Not |
|---|---|---|
| A list of installed games | Steam/Epic file scans; registry for GOG/Ubisoft | Scanning every drive for `.exe` |
| A one-frame screenshot of the game | WGC `CreateForWindow`, then tone-map if HDR | `BitBlt` from the game's DC (black/stale for DX games) |
| Whole-monitor capture at high FPS | DXGI Desktop Duplication or WGC `CreateForMonitor` | GDI |
| Instant replay | OBS replay buffer via websocket, or the user's NVIDIA/AMD recorder | Your own encoder in v1 |
| Status on Discord | Discord Social SDK / Rich Presence, opt-in | Posting via a bot account |

## Worked example

**Goal:** first-run "Import my games" for a game-library launcher companion (here `GameShelf`). It scans Steam, Epic and GOG, creates one entry per game with the user's chosen per-game defaults (audio device, FPS overlay), lets the user launch a game from the tray with its profile already applied, and adds a screenshot hotkey that files captures per game.

**Step 1 — scan on a background thread.** Call `LibraryScanner.ScanSteam()`, `ScanEpic()` and the GOG scanner below, inside `Task.Run`, with a 10 s overall timeout. Show a progress ring, not a frozen settings window.

**Step 2 — merge, never overwrite.** Key each import by `Store:Id` (for example `Steam:730`). If a profile with that key exists, only update `InstallDir` and `MainExe` (the user may have moved the library); keep the user's per-game settings.

**Step 3 — default values.** New entries take the "gaming defaults" the user picked on the first-run screen (for example: headset as the audio device, FPS overlay off). Never switch on a feature the user didn't choose: an overlay that suddenly appears in 40 games is the fastest way to an uninstall.

**Step 4 — launch from tray.** Apply the profile, *then* start the store URI, then let the normal game watcher take over. If the game never appears within 120 s (launcher update, login prompt), revert.

**Step 5 — screenshot hotkey.** While a profiled game is running, a hotkey captures the game window with WGC and saves a PNG to `Pictures\GameShelf\<game name>\` (a per-game screenshot organiser). For HDR, capture FP16 and tone-map before saving (see the WGC section).

Not run — check before use.
```csharp
using Microsoft.Win32;
using System.Diagnostics;

public static class GogScanner
{
    /// GOG Galaxy and offline installers write one key per game. Paths per the table above (unverified).
    public static IEnumerable<InstalledGame> Scan()
    {
        using var root = Registry.LocalMachine.OpenSubKey(@"SOFTWARE\WOW6432Node\GOG.com\Games");
        if (root is null) yield break;
        foreach (var id in root.GetSubKeyNames())
        {
            using var k = root.OpenSubKey(id);
            if (k?.GetValue("path") is not string path || !Directory.Exists(path)) continue;
            var exe  = k.GetValue("exe") as string;
            var name = k.GetValue("gameName") as string ?? id;
            yield return new InstalledGame("GOG", id, name, path, LaunchUri: null,
                                           MainExe: exe is not null && File.Exists(exe) ? exe : null);
        }
    }
}

public sealed record GameProfile(string Key, string Name, string InstallDir, string? MainExe,
                                 string? LaunchUri, string? AudioDevice, bool FpsOverlay, bool UserEdited);

public sealed record ProfileDefaults(string? AudioDevice, bool FpsOverlay);   // chosen on the first-run screen

public sealed class ProfileImporter(IDictionary<string, GameProfile> store, ProfileDefaults defaults)
{
    public async Task<(int added, int updated)> ImportAsync(CancellationToken ct)
    {
        var found = await Task.Run(() =>
            LibraryScanner.ScanSteam().Concat(LibraryScanner.ScanEpic()).Concat(GogScanner.Scan()).ToList(), ct);

        int added = 0, updated = 0;
        foreach (var g in found)
        {
            var key = $"{g.Store}:{g.Id}";
            if (store.TryGetValue(key, out var existing))
            {
                // Keep the user's per-game settings; refresh paths only.
                store[key] = existing with { InstallDir = g.InstallDir, MainExe = g.MainExe ?? existing.MainExe,
                                             LaunchUri = g.LaunchUri ?? existing.LaunchUri };
                updated++;
            }
            else
            {
                store[key] = new GameProfile(key, g.Name, g.InstallDir, g.MainExe, g.LaunchUri,
                                             defaults.AudioDevice, defaults.FpsOverlay, UserEdited: false);   // only what the user chose
                added++;
            }
        }
        return (added, updated);
    }
}

public sealed class TrayLauncher(IProfileEngine engine, IGameWatcher watcher)
{
    public async Task LaunchAsync(GameProfile p, CancellationToken ct)
    {
        engine.ApplyProfile(p);                                   // journalled by the engine
        var target = p.LaunchUri ?? p.MainExe ?? throw new InvalidOperationException("Nothing to launch");
        Process.Start(new ProcessStartInfo(target) { UseShellExecute = true });

        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
        timeout.CancelAfter(TimeSpan.FromSeconds(120));
        try { await watcher.WaitForStartAsync(p, timeout.Token); } // the normal watcher reverts on exit
        catch (OperationCanceledException) { engine.RevertToDesktop(); }  // launcher login, update, user gave up
    }
}
```

`IProfileEngine` stands for the profile engine in [[Project Walkthrough - Gaming Tray Utility]] and `IGameWatcher` for the tracker in [[Game Detection and Per-Game Profiles]]; the profile record is a cut-down version of the model in [[Per-Game Profile Data Model and UI]].

**What to show the user after import:** "Found 42 games (31 Steam, 9 Epic, 2 GOG). 3 need you to pick the game's .exe." List the three with a file picker. Never silently guess for games where `GuessMainExe` found several large executables of similar size (within 10 %).

## Pitfalls
- **Trusting `SteamPath` slashes.** Forward slashes and lowercase. Fix: normalise.
- **Assuming one library.** Multiple drives. Fix: parse `libraryfolders.vdf`; skip missing roots without deleting profiles.
- **Reading manifests during a Steam/Epic update.** Partial files. Fix: retry once after 1 s, skip on failure.
- **Building launch URIs from text.** Injection into `Process.Start`. Fix: escape (as shown) and only use IDs from manifests.
- **Capturing protected content.** Black frames by design (DRM). Fix: explain it; never try to defeat it.
- **SDR screenshots of HDR games.** Washed out. Fix: FP16 capture + tone-map.
- **Storing the OBS password in plain text.** Fix: DPAPI (`ProtectedData.Protect`, CurrentUser).
- **Broadcasting titles on Discord by default.** Privacy. Fix: off by default.

## Quick reference

| Item | Value |
|---|---|
| Steam registry | `HKCU\Software\Valve\Steam` → `SteamPath` |
| Steam libraries | `<Steam>\steamapps\libraryfolders.vdf` (or `config\`) |
| Steam manifest | `<lib>\steamapps\appmanifest_<appid>.acf` → `AppState.appid/name/installdir/StateFlags` |
| Steam launch | `steam://rungameid/<appid>` |
| Epic manifests | `C:\ProgramData\Epic\EpicGamesLauncher\Data\Manifests\*.item` |
| Epic launch | `com.epicgames.launcher://apps/<ns>%3A<item>%3A<app>?action=launch&silent=true` |
| WGC interop IID | `3628E81B-3CAC-4C60-B7F4-23CE0E0C3356` |
| HDR capture format | `R16G16B16A16Float` |
| obs-websocket | v5.x, `ws://127.0.0.1:4455`, ops 0 Hello, 1 Identify, 2 Identified, 6 Request, 7 RequestResponse |
| OBS requests | `SaveReplayBuffer`, `StartReplayBuffer`, `StartRecord`, `StopRecord`, `SetCurrentProgramScene` |

## FAQ

**Is reading Steam and Epic manifests safe with anti-cheat running?**
Yes. They are plain files in the launchers' own folders; you never open the game process. Reading `RunningAppID` from the registry is also passive. Avoid anything that opens a handle to the game itself ([[Anti-Cheat Compatibility Checklist]]).

**Is capturing the game window with WGC an injection?**
No. WGC asks the Windows compositor (DWM) for the window's image; nothing is loaded into the game. That is different from OBS "Game Capture", which hooks the game's swapchain. Your app should only use WGC or DXGI duplication, never a capture hook.

**How do I screenshot the right monitor on a multi-monitor setup?**
Use `CreateForWindow(gameHwnd)` and you get the game no matter which monitor it is on. If you need the whole screen, get the monitor with `MonitorFromWindow(hwnd, MONITOR_DEFAULTTONEAREST)` and pass it to `CreateForMonitor`. Monitor identity rules are in [[HDR, Monitors and Multi-Monitor]].

**Why are my HDR screenshots washed out or blown out?**
You captured in `B8G8R8A8` while the desktop was HDR, or saved FP16 values as 8-bit without tone-mapping. Capture `R16G16B16A16Float`, convert scRGB to SDR with a tone-map (for example a simple Reinhard curve on luminance), then encode PNG; or save JPEG XR to keep HDR.

**Does the import work for Xbox app / Game Pass games?**
Partly. Many GDK games are packaged, so they show up through `PackageManager.FindPackagesForUser("")`, but their exe often sits under a protected `WindowsApps` folder. Match them by package family name or by process name at runtime instead of by full path (**unverified** for every title).

**Can I put Steam or Epic logos in my store screenshots?**
Avoid it. Say "Imports your Steam and Epic libraries" in text and show your own UI. Trademark rules for logos differ per company; see [[Platform Policies and Guidelines Directory]] and [[Store Listing and Screenshots for a Gaming Utility]].

**Should the paid app bundle OBS or a recorder?**
No. Detect OBS, offer "Save clip" when obs-websocket answers on 4455, and keep a link to the OBS download. A recorder is a separate product ([[Screen Capture and Recording Tools Build Guide]]).

**Where should the OBS websocket password live?**
Encrypted with DPAPI (`ProtectedData.Protect(bytes, null, DataProtectionScope.CurrentUser)`) in the app's settings folder. Never in plain JSON, never in logs, never in crash reports.

**Is Discord Rich Presence worth it for a gaming utility?**
As an opt-in extra, yes: it is free word-of-mouth. Keep it off by default, show a preview of exactly what friends will see, and stop updating it when Discord isn't running.

**How much RAM does an instant-replay buffer need?**
About `seconds × bitrate ÷ 8`. 60 s at 30 Mbit/s is roughly 225 MB of encoded packets. Raw frames would be tens of gigabytes, which is why every recorder buffers encoded video.

**Can I build clip sharing without running a video server?**
Use object storage with pre-signed uploads, a transcoding worker and a CDN; the API only hands out upload slots and metadata. Plan moderation and takedown handling before launch.

**Does recording add input lag?**
A hardware-encoded WGC pipeline adds GPU work but no input path. Test with PresentMon while recording; frame-time SD should not change meaningfully.

## Unverified / changes fast
- Steam `StateFlags` meanings, `RunningAppID`, `localconfig.vdf` fields.
- Other launchers' install records (GOG, Ubisoft, EA, Battle.net) — formats change.
- WGC per-feature minimum builds.
- Discord Social SDK coverage of non-game utilities, and the status of legacy RPC libraries.
- obs-websocket op codes/auth (from the 5.x protocol doc as remembered; verify `protocol.md`).

- AV1 hardware-encode availability per GPU generation and driver.
- Exact duties for small clip-hosting services under the UK Online Safety Act and EU DSA (size thresholds and guidance change).

## Key takeaways
- Steam (VDF/ACF) and Epic (`.item` JSON) libraries are plain files. Parse them to auto-create profiles; Steam's root is `SteamPath` under `Software\Valve\Steam` (HKCU, then HKLM).
- WGC is the modern capture API (windows, monitors, HDR-capable). Desktop Duplication is monitor-only. Borderless capture needs user consent and a packaged-app capability.
- Don't build a recorder at first. Control OBS over websocket (port 4455), or integrate with a recorder later.
- Discord presence is cheap marketing but public. Make it opt-in.

## Feature ideas to reuse
- "Import my games" in one click (Steam and Epic), with icons and suggested profiles.
- A launch-from-tray menu of recent games, applying the profile before launch.
- "Save clip" via OBS integration, plus a screenshot hotkey using WGC with an SDR tone-map.
- Before/after screenshot comparison for display tools (WGC capture with a colour or HDR profile off and on). Great for store pages.
- Per-game screenshot folders and a "last 10 captures" tray submenu.
- Discord status: "Using <App> – <Profile>" (opt-in).
- Profile packs keyed by Steam app ID so imports pre-fill community-tuned values.

## Real-world references
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — Playnite (MIT library plugins for Steam, Epic, GOG, Battle.net, Xbox), OBS Studio (read only), Sunshine (read only, capture pipeline).
- [[Reference Repos - Windows Desktop Apps]] — ShareX (read only) for capture UX and hotkey-driven screenshots.
- [[Template - WPF Tray Utility]] — where the import command and tray launch menu live.
- [[Cookbook - CSharp Everyday Tasks]] — background tasks with timeouts, atomic JSON saves, DPAPI.
- [[Gaming Companion and Creator Economy Teardowns]] — how Medal and Overwolf frame clip features.
- Windows.Graphics.Capture namespace reference: https://learn.microsoft.com/en-us/uwp/api/windows.graphics.capture
- obs-websocket 5.x protocol (op codes, auth, request list): https://github.com/obsproject/obs-websocket/blob/master/docs/generated/protocol.md
- Playnite source (library plugin patterns): https://github.com/JosefNemec/Playnite

- [[API Security Hardening Checklist]] — upload endpoints and rate limits for clip sharing.
- [[Discord Bot Features That Make a Great Bot]] — posting shared clips to a server.
- Microsoft Media Foundation hardware encoders: https://learn.microsoft.com/en-us/windows/win32/medfound/hardware-mfts

## Sources
- https://docs.rs/crate/game-detector/0.2.1/source/src/steam.rs
- https://docs.rs/crate/game-detector/0.2.1/source/src/epic_games.rs
- https://jayd.ml/games/2020/05/16/epic-games-store-steam-libraries.html
- https://forums.unrealengine.com/t/file-association-fix-failing-data-manifests-missing/2856274
- https://forums.unrealengine.com/uploads/short-url/zZCqxYBGzOWYaNnFfBCpfwWHjmE.pdf
- https://developer.valvesoftware.com/wiki/Steam_browser_protocol
- https://developer.valvesoftware.com/wiki/Steam_Application_IDs
- https://www.github.com/davispuh/ACF-Manager
- https://playnite.link/
- https://learn.microsoft.com/en-us/windows/uwp/audio-video-camera/screen-capture
- https://learn.microsoft.com/en-us/uwp/api/windows.graphics.capture.graphicscapturesession.isborderrequired
- https://learn.microsoft.com/en-us/windows/win32/direct3darticles/high-dynamic-range
- https://sageinfinity.github.io/docs/FAQ/dxgiwgc
- https://learn.microsoft.com/en-us/windows/desktop/api/DXGI1_2/nn-dxgi1_2-idxgioutputduplication
- https://github.com/obsproject/obs-websocket
- https://github.com/BarRaider/obs-websocket-dotnet
- https://medal.tv/
- https://www.nvidia.com/en-us/software/nvidia-app/
- https://www.razer.com/cortex
- https://docs.discord.com/developers/rich-presence/overview

- https://ffmpeg.org/legal.html — FFmpeg LGPL/GPL licensing summary (from memory; not re-fetched 2026-12)
- https://learn.microsoft.com/en-us/windows/win32/medfound/hardware-mfts — hardware MFTs (from memory; not re-fetched 2026-12)

## Related
- [[Per-Game Profile Data Model and UI]] — `SteamAppId` rules from the scan
- [[Game Detection and Per-Game Profiles]] — matching the scanned exe at runtime
- [[HDR, Monitors and Multi-Monitor]] — why HDR captures need FP16
- [[Screen Capture and Recording Tools Build Guide]] — building a real recorder
- [[Steam Tools Build Guide]] — Steam-focused tools
- [[Stream Deck and OBS Plugins Build Guide]] — OBS integration patterns
- [[Gaming Companion and Creator Economy Teardowns]] — Medal, Overwolf, clip-sharing economics
- [[Game Storage Manager - Install Sizes, Moving Games and Shader Caches]] — sizes on disk, moving games, cache cleaning
- [[Game State Integration and Official Game Data APIs - CS2, Dota 2, League and More]] — official live game events (GSI, Riot Live Client Data) for clip, OBS and lighting triggers (added 2026-12-01)
- [[Game Deals, Wishlist and Free-Game Notifier]] — wishlist price alerts and free-game feeds next to the library (added 2026-12-01)
