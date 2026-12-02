---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, gaming-utility, input-audio-rgb]
source: claude-chat
cssclasses: [sec-gaming]
type: guide
summary: "Global hotkeys with RegisterHotKey (conflicts, F12, key-capture box), Core Audio per-app volume and the undocumented default-device/per-app routing paths, session-scoped mouse/keyboard SystemParametersInfo tweaks, and RGB via the OpenRGB SDK (port 6742) or Windows Dynamic Lighting; plus per-app level meters, process loopback capture, ducking, controller input, the input features that get tools banned and Tauri global shortcuts."
use-when: ["adding global hotkeys or a panic hotkey to a tray app", "switching audio devices or setting per-app volume when a game starts", "changing pointer speed, acceleration or Sticky Keys prompts for a gaming profile", "adding per-game RGB lighting", "deciding which of these features are documented vs fragile"]
stack: [csharp, dotnet, win32, core-audio, naudio, openrgb]
level: intermediate
verified: 2026-11-27
---

# Hotkeys, Audio, Input and RGB

> [!summary] TL;DR
> - Hotkeys: `RegisterHotKey` + `MOD_NOREPEAT` (0x4000). Fails with `ERROR_HOTKEY_ALREADY_REGISTERED` (1409) on conflicts; never offer F12 or `MOD_WIN` combos. No low-level hooks.
> - Audio: per-app volume via Core Audio sessions is **documented**; changing the system default device or routing one app to another device is **undocumented** (EarTrumpet's `IAudioPolicyConfigFactory` path) — isolate and feature-flag it.
> - Mouse/keyboard: `SystemParametersInfo` with `SPIF_SENDCHANGE` only (no `SPIF_UPDATEINIFILE`) = session-scoped, self-heals on sign-out. Raw-input games ignore it.
> - RGB: OpenRGB SDK server on TCP 6742 (GPL app, talk over the protocol), or Windows **Dynamic Lighting** (`Windows.Devices.Lights.LampArray`) for HID LampArray devices.
> - Journal anything persistent (audio levels, plans) exactly like display values.

## Use this note when
- You are adding "extras" to a gaming utility: hotkeys, audio scenes, input tweaks, lighting.

Read instead: [[Tray Startup Single Instance and Hotkeys]] for tray-app basics; [[Anti-Cheat Compatibility Checklist]] for what input features are off-limits; [[Stream Deck and OBS Plugins Build Guide]] if the hotkeys should come from a Stream Deck.

Smaller features that make a gaming utility feel complete: global hotkeys, audio switching and per-app volume, mouse and keyboard settings, and RGB through OpenRGB. A complete `HotkeyManager` class is Step 9 of [[Project Walkthrough - Gaming Tray Utility]].

## Global hotkeys
- Use `RegisterHotKey(hWnd, id, fsModifiers, vk)`, which delivers `WM_HOTKEY` (0x0312) to the window or thread message queue. With `hWnd = NULL` the hotkey belongs to the calling thread and arrives in its message loop.
  - Modifiers (verified on Learn): `MOD_ALT` 0x1, `MOD_CONTROL` 0x2, `MOD_SHIFT` 0x4, `MOD_WIN` 0x8, and `MOD_NOREPEAT` 0x4000 so auto-repeat doesn't spam.
  - It **fails if the combo is already taken** (Microsoft says "typically"; some OS defaults like PrintScreen can be overridden while your window is in front). Show a "conflict, pick another" message.
  - **F12 is reserved** for debuggers at all times, so don't offer it.
  - App IDs range 0x0000–0xBFFF (shared DLLs use 0xC000–0xFFFF via `GlobalAddAtom`).
  - Registering the same `hWnd` + `id` again keeps *both* hotkeys; call `UnregisterHotKey` before re-binding.
  - It fails if you pass a window created by another thread.
- `MOD_WIN` combos are reserved for the OS, so avoid them.
- **Hotkeys inside games:** `RegisterHotKey` works while a game has focus in most cases. Exclusive fullscreen and raw-input games may still swallow keys (unverified per title).
- Low-level hooks (`WH_KEYBOARD_LL`) see everything, but they are heavier and look more like a keylogger to users and AV. Avoid them unless you need "hold to show" behaviour.
- **UX:** a key-capture box ("Press a combination…"), a reset-to-default button, and a **panic hotkey** that resets the display to defaults.

### Key-capture box (WinForms)

Not run — check before use.
```csharp
public sealed class HotkeyBox : TextBox
{
    public uint Modifiers { get; private set; }   // MOD_* flags
    public Keys Key { get; private set; }
    public event EventHandler? HotkeyChanged;

    public HotkeyBox() { ReadOnly = true; ShortcutsEnabled = false; Text = "Press a combination…"; }

    protected override void OnKeyDown(KeyEventArgs e)
    {
        e.SuppressKeyPress = true;
        if (e.KeyCode is Keys.ControlKey or Keys.ShiftKey or Keys.Menu or Keys.LWin or Keys.RWin) return; // wait for the real key
        if (e.KeyCode == Keys.Back || e.KeyCode == Keys.Escape) { Clear(); return; }
        if (e.KeyCode == Keys.F12) { Text = "F12 is reserved by Windows"; return; }

        uint mods = 0;
        if (e.Control) mods |= 0x2; if (e.Alt) mods |= 0x1; if (e.Shift) mods |= 0x4;
        if (mods == 0 && e.KeyCode is < Keys.F1 or > Keys.F24) { Text = "Add Ctrl, Alt or Shift"; return; }

        Modifiers = mods; Key = e.KeyCode;
        Text = $"{(e.Control ? "Ctrl+" : "")}{(e.Alt ? "Alt+" : "")}{(e.Shift ? "Shift+" : "")}{e.KeyCode}";
        HotkeyChanged?.Invoke(this, EventArgs.Empty);
    }
    private new void Clear() { Modifiers = 0; Key = Keys.None; Text = "None"; HotkeyChanged?.Invoke(this, EventArgs.Empty); }
}
```

Test-register the new combo immediately (register, and if it fails, show "in use by another app"), then save. Alt-only combos can open game menus; prefer Ctrl+Alt+letter.

## Audio: device switching and per-app volume

| Task | API | Status |
|---|---|---|
| List devices, read the default | `IMMDeviceEnumerator` (Core Audio, e.g. NAudio in C#) | Documented |
| Per-app volume / mute | `IAudioSessionManager2` → `IAudioSessionEnumerator` → `IAudioSessionControl2` (gives the PID) → `ISimpleAudioVolume` | Documented, though Microsoft says apps generally *shouldn't* control other apps' sessions. A user-facing mixer is the exception the docs imply (Sndvol) |
| Set the **system default** output device | No public Win32 API. Tools use an undocumented policy-config COM interface | **Undocumented**, and it can break between builds |
| Route **one app** to a different device | Windows Settings → "App volume and device preferences" is the documented route. **Resolved how EarTrumpet does it:** its `AudioPolicyConfigService` sets a *persisted default endpoint per process ID* (both multimedia and console roles) through an internal `IAudioPolicyConfigFactory`, wrapping device IDs in the MMDevice prefix/suffix format | Undocumented internal interface; isolate it and expect breakage |
| Session events (new app starts playing) | `IAudioSessionNotification`, `IAudioSessionEvents` | Documented |

Notes:
- Rendering-session volume and mute **persist across restarts** by default. Your mixer edits stick, which users like, but say so.
- **Reference app:** EarTrumpet (a tray mixer on the Microsoft Store) moves apps between devices, switches the default device, has hotkeys, and supports light/dark mode and accent colours. Its per-app routing code is the best public reference for the undocumented path.
- **Gaming profile idea:** "When Game X starts, switch to Headset, set Discord to 70% and Spotify to 20%. Revert on exit."

Not run — check before use.
```csharp
// NAudio: per-app volume with snapshot + revert (NuGet NAudio / NAudio.Wasapi). Untested sketch.
using NAudio.CoreAudioApi;

public sealed class AudioScene
{
    private readonly Dictionary<uint, float> _original = new();   // pid -> volume before we touched it

    public void Apply(IReadOnlyDictionary<string, float> levelsByProcessName)
    {
        using var en = new MMDeviceEnumerator();
        using var dev = en.GetDefaultAudioEndpoint(DataFlow.Render, Role.Multimedia);
        var sessions = dev.AudioSessionManager.Sessions;
        for (int i = 0; i < sessions.Count; i++)
        {
            var s = sessions[i];
            uint pid = s.GetProcessID;
            if (pid == 0) continue;                                   // system sounds session
            string name;
            try { using var p = System.Diagnostics.Process.GetProcessById((int)pid); name = p.ProcessName; }
            catch (ArgumentException) { continue; }                   // exited
            if (!levelsByProcessName.TryGetValue(name, out var level)) continue;
            _original.TryAdd(pid, s.SimpleAudioVolume.Volume);
            s.SimpleAudioVolume.Volume = Math.Clamp(level, 0f, 1f);
        }
    }

    public void Revert()
    {
        using var en = new MMDeviceEnumerator();
        using var dev = en.GetDefaultAudioEndpoint(DataFlow.Render, Role.Multimedia);
        var sessions = dev.AudioSessionManager.Sessions;
        for (int i = 0; i < sessions.Count; i++)
            if (_original.TryGetValue(sessions[i].GetProcessID, out var v)) sessions[i].SimpleAudioVolume.Volume = v;
        _original.Clear();
    }
}
```

### Following default-device changes (headset unplugged mid-game)

Not run — check before use.
```csharp
using NAudio.CoreAudioApi;
using NAudio.CoreAudioApi.Interfaces;

/// NAudio's IMMNotificationClient: callbacks arrive on a COM thread - marshal to your UI/engine thread.
public sealed class DefaultDeviceWatcher : IMMNotificationClient, IDisposable
{
    private readonly MMDeviceEnumerator _en = new();
    private readonly SynchronizationContext? _ctx = SynchronizationContext.Current;
    public event Action<string>? DefaultRenderChanged;      // device ID

    public DefaultDeviceWatcher() => _en.RegisterEndpointNotificationCallback(this);

    public void OnDefaultDeviceChanged(DataFlow flow, Role role, string defaultDeviceId)
    {
        if (flow != DataFlow.Render || role != Role.Multimedia) return;
        if (_ctx is null) DefaultRenderChanged?.Invoke(defaultDeviceId);
        else _ctx.Post(_ => DefaultRenderChanged?.Invoke(defaultDeviceId), null);
    }
    public void OnDeviceStateChanged(string deviceId, DeviceState newState) { }
    public void OnDeviceAdded(string pwstrDeviceId) { }
    public void OnDeviceRemoved(string deviceId) { }
    public void OnPropertyValueChanged(string pwstrDeviceId, PropertyKey key) { }

    public void Dispose() { _en.UnregisterEndpointNotificationCallback(this); _en.Dispose(); }
}
// On change: re-run AudioScene.Apply for the new device (sessions are per device).
```

Never do slow work inside these callbacks; Core Audio holds locks while calling you (general COM callback guidance; **unverified** for every callback).

Gotchas:
- Sessions only exist once an app has opened an audio stream. Discord that hasn't played a sound yet has no session; subscribe to new-session notifications and apply late.
- Apps with several sessions (browsers) appear multiple times; apply to all with that PID or process name.
- Per-app volume is relative to the device volume; 0.2 on a quiet headset is very quiet.
- Persisting means a crash leaves the scene applied. Journal the originals before changing them (journal pattern: [[Project Walkthrough - Gaming Tray Utility]]).

## Mouse and keyboard settings (honest list)
- **Pointer speed:** `SystemParametersInfo(SPI_SETMOUSESPEED, 0, speed 1–20, SPIF_SENDCHANGE)`. The speed is passed *as the pointer value itself*, not a pointer to it.
- **"Enhance pointer precision" (acceleration):** `SPI_GETMOUSE` / `SPI_SETMOUSE` with the 3-int array `[threshold1, threshold2, acceleration]`. `[0,0,0]` turns it off.
- Games that use **raw input** ignore both settings. Say so in the UI.
- **Keyboard repeat:** `SPI_SETKEYBOARDDELAY` / `SPI_SETKEYBOARDSPEED`. Also offer to disable Sticky/Filter Keys shortcut prompts (`SPI_SETSTICKYKEYS` flags) so Shift-spam doesn't pop dialogs mid-game.
- **Polling rate and DPI** live in mouse firmware and vendor software. There is no generic Windows API, so don't promise it.
- **Avoid:** macro, turbo or recoil features that inject input into games. They break many games' rules and draw anti-cheat attention ([[Overlays, FPS Counters and Anti-Cheat Safety]], [[Anti-Cheat Compatibility Checklist]]).

Not run — check before use.
```csharp
using System.Runtime.InteropServices;

public static class InputTweaks
{
    [DllImport("user32.dll", SetLastError = true)] static extern bool SystemParametersInfo(uint action, uint uParam, IntPtr pv, uint winIni);
    [DllImport("user32.dll", SetLastError = true)] static extern bool SystemParametersInfo(uint action, uint uParam, int[] pv, uint winIni);
    [DllImport("user32.dll", SetLastError = true)] static extern bool SystemParametersInfo(uint action, uint uParam, ref STICKYKEYS pv, uint winIni);

    [StructLayout(LayoutKind.Sequential)] public struct STICKYKEYS { public uint cbSize, dwFlags; }

    const uint SPI_GETMOUSE = 0x0003, SPI_SETMOUSE = 0x0004, SPI_GETMOUSESPEED = 0x0070, SPI_SETMOUSESPEED = 0x0071,
               SPI_GETSTICKYKEYS = 0x003A, SPI_SETSTICKYKEYS = 0x003B;
    const uint SPIF_UPDATEINIFILE = 0x1, SPIF_SENDCHANGE = 0x2;
    const uint SKF_STICKYKEYSON = 0x1, SKF_HOTKEYACTIVE = 0x4;

    // Session-scoped: SPIF_SENDCHANGE without SPIF_UPDATEINIFILE means the change is NOT saved to the
    // user profile, so a crash or sign-out reverts it automatically. Same idea as temporary display modes.
    const uint SessionOnly = SPIF_SENDCHANGE;

    public static int GetMouseSpeed()
    {
        IntPtr p = Marshal.AllocHGlobal(sizeof(int));
        try { return SystemParametersInfo(SPI_GETMOUSESPEED, 0, p, 0) ? Marshal.ReadInt32(p) : 10; }
        finally { Marshal.FreeHGlobal(p); }
    }
    public static bool SetMouseSpeed(int speed) =>
        SystemParametersInfo(SPI_SETMOUSESPEED, 0, (IntPtr)Math.Clamp(speed, 1, 20), SessionOnly);

    public static int[] GetAcceleration() { var a = new int[3]; SystemParametersInfo(SPI_GETMOUSE, 0, a, 0); return a; }
    public static bool SetAccelerationOff() => SystemParametersInfo(SPI_SETMOUSE, 0, new[] { 0, 0, 0 }, SessionOnly);
    public static bool SetAcceleration(int[] original) => SystemParametersInfo(SPI_SETMOUSE, 0, original, SessionOnly);

    /// Stops the "Do you want to turn on Sticky Keys?" prompt after pressing Shift 5 times. Returns the original flags.
    public static uint DisableStickyKeysPrompt()
    {
        var sk = new STICKYKEYS { cbSize = (uint)Marshal.SizeOf<STICKYKEYS>() };
        SystemParametersInfo(SPI_GETSTICKYKEYS, sk.cbSize, ref sk, 0);
        uint original = sk.dwFlags;
        if ((sk.dwFlags & SKF_STICKYKEYSON) == 0)              // don't touch it if the user actually uses Sticky Keys
        {
            sk.dwFlags &= ~SKF_HOTKEYACTIVE;
            SystemParametersInfo(SPI_SETSTICKYKEYS, sk.cbSize, ref sk, SessionOnly);
        }
        return original;
    }
    public static void RestoreStickyKeys(uint originalFlags)
    {
        var sk = new STICKYKEYS { cbSize = (uint)Marshal.SizeOf<STICKYKEYS>(), dwFlags = originalFlags };
        SystemParametersInfo(SPI_SETSTICKYKEYS, sk.cbSize, ref sk, SessionOnly);
    }
}
```

Constants are from `winuser.h` (from memory; Learn's SystemParametersInfo page wasn't fetched in this pass). Filter Keys (`SPI_GET/SETFILTERKEYS`, 0x32/0x33) and Toggle Keys (0x34/0x35) follow the same pattern with their own structs and `..._HOTKEYACTIVE` (0x4) flags.

## RGB via the OpenRGB SDK
- OpenRGB is free, **GPL-2.0**, runs on Windows, Linux and macOS, and controls many vendors' RGB without their bloatware.
- Its **SDK server** is a binary TCP protocol, **default port 6742**, with protocol-version negotiation on connect. The user must run OpenRGB with the SDK server enabled.
- Client libraries:
  - C#: `OpenRGB.NET` (NuGet)
  - Python: `openrgb-python`
  - Others listed on openrgb.org/sdk
- **Licensing:** talking to the server over the network protocol keeps your app separate from OpenRGB's GPL code. That is a common reading, not legal advice, so check the client library's own licence too.
- **Feature ideas:** per-game lighting, health or ammo colours (only from official game integrations or APIs, never memory reads), and "match RGB to the active game profile."

Not run — check before use.
```csharp
// OpenRGB.NET sketch (check the constructor in its README). Fail soft when OpenRGB isn't running.
using OpenRGB.NET;
try
{
    using var client = new OpenRgbClient(name: "MyApp", ip: "127.0.0.1", port: 6742);
    var devices = client.GetAllControllerData();
    for (int i = 0; i < devices.Length; i++)
        client.UpdateLeds(i, Enumerable.Repeat(new Color(255, 0, 64), devices[i].Leds.Length).ToArray());
}
catch (System.Net.Sockets.SocketException) { /* OpenRGB not running or SDK server off: hide RGB features */ }
```

**SDK protocol essentials** (from OpenRGB's protocol documentation from memory — **verify** against the current `Documentation/OpenRGBSDK.md` before writing your own client):

| Item | Value |
|---|---|
| Header | 16 bytes: magic `ORGB` (4 bytes), `device_idx` (uint32), `packet_id` (uint32), `packet_size` (uint32), little-endian |
| `REQUEST_CONTROLLER_COUNT` | 0 |
| `REQUEST_CONTROLLER_DATA` | 1 |
| `REQUEST_PROTOCOL_VERSION` | 40 |
| `SET_CLIENT_NAME` | 50 |
| `DEVICE_LIST_UPDATED` (server → client) | 100 |
| `RGBCONTROLLER_UPDATELEDS` | 1050 |
| `RGBCONTROLLER_UPDATEZONELEDS` | 1051 |
| `RGBCONTROLLER_UPDATESINGLELED` | 1052 |
| `RGBCONTROLLER_SETCUSTOMMODE` | 1100 |

Call `SETCUSTOMMODE` before streaming colours, or the device stays in its hardware effect. Use a library (`OpenRGB.NET`) rather than hand-rolling unless you need a feature it lacks.

### Windows Dynamic Lighting (LampArray)

- Windows 11 (23H2 and later) has **Dynamic Lighting**: devices that implement the HID **LampArray** standard can be controlled without vendor apps, from Settings → Personalisation → Dynamic Lighting.
- Apps use `Windows.Devices.Lights.LampArray` (WinRT; enumerate with `DeviceInformation.FindAllAsync(LampArray.GetDeviceSelector())`, then `SetColor`, `SetColorsForIndices`, `RequestMessageAsync`…). In a .NET desktop app target `net10.0-windows10.0.22621.0` or later to get the projections.
- By default only the **foreground** app can drive lamps; a background "ambient" controller is chosen by the user in Settings (**unverified** exact rules; check `LampArray.IsAvailable` / `AvailabilityChanged`).
- Device coverage is still smaller than OpenRGB's (2026-11, **unverified**): offer LampArray first when available (no extra install), OpenRGB as the power-user path.

Not run — check before use.
```csharp
using Windows.Devices.Enumeration;
using Windows.Devices.Lights;
using Windows.UI;

static async Task SetAllLampsAsync(Color c)
{
    foreach (var info in await DeviceInformation.FindAllAsync(LampArray.GetDeviceSelector()))
    {
        var lamps = await LampArray.FromIdAsync(info.Id);
        if (lamps is null || !lamps.IsAvailable) continue;    // another app has control, or not foreground
        lamps.SetColor(c);
    }
}
```

Note: OpenRGB is itself a hardware-access tool that may use low-level drivers for some devices. Your app only talks to it over TCP, but if a user reports an anti-cheat warning while RGB is on, OpenRGB's own drivers are a suspect, not your app (inference; see the driver section of [[Anti-Cheat Compatibility Checklist]]).

## More WASAPI features gaming tools ask for

### Level meters per app (read-only)

Each audio session exposes `IAudioMeterInformation` (query it from the session control). `GetPeakValue` returns 0.0–1.0 for the last period. That is enough for a "which app is making noise" mixer view or a "game audio is silent — wrong output device?" hint.

Not run — check before use.
```csharp
// NAudio 2.x (MIT). Lists sessions on the default render device with their current peak.
using NAudio.CoreAudioApi;

public static IEnumerable<(int Pid, string Name, float Peak)> SessionPeaks()
{
    using var enumerator = new MMDeviceEnumerator();
    using var device = enumerator.GetDefaultAudioEndpoint(DataFlow.Render, Role.Multimedia);
    var sessions = device.AudioSessionManager.Sessions;
    for (int i = 0; i < sessions.Count; i++)
    {
        var s = sessions[i];
        if (s.State != NAudio.CoreAudioApi.Interfaces.AudioSessionState.AudioSessionStateActive) continue;
        int pid = (int)s.GetProcessID;
        yield return (pid, s.DisplayName, s.AudioMeterInformation.MasterPeakValue);
    }
}
```

Poll at 10–20 Hz only while the mixer window is visible. Peak meters cost almost nothing, but enumerating sessions every frame does.

### Process loopback capture (record one app's audio)

Windows 10 build 20348 / Windows 11 added **application loopback**: `ActivateAudioInterfaceAsync` with `AUDIOCLIENT_ACTIVATION_TYPE_PROCESS_LOOPBACK` and a target pid, in include or exclude mode (`PROCESS_LOOPBACK_MODE_INCLUDE_TARGET_PROCESS_TREE` / `..._EXCLUDE_...`). Microsoft's `ApplicationLoopback` sample shows the flow. Uses for gaming tools:
- Clip recorder that records **game audio only**, without Discord voices or music (privacy-friendly by default).
- "Exclude my own app" capture so notification sounds from your tool never end up in clips.

This reads the audio stream the OS mixes for that process; it does not open or inject into the game. Still, recording other people's voices (voice chat) has consent implications in some places (two-party consent states in the US, GDPR in the UK/EU); default to game-only capture and label any "include voice chat" option clearly.

### Ducking: lower the game while you talk

A common request: drop game volume by 50 % while the mic is active. Read the **capture** endpoint's `AudioMeterInformation.MasterPeakValue` at ~20 Hz, apply a threshold with hold time (300–500 ms) so speech gaps don't pump the volume, and set the game session's `SimpleAudioVolume.Volume`. Journal the original level and restore on exit. Never duck the voice-chat app itself.

## Controller input for your own app

Reading a controller **in your own process** to trigger your own actions (open overlay, save clip, cycle profile) is fine. Sending input **into** the game is not.

| API | Use | Notes |
|---|---|---|
| `Windows.Gaming.Input.Gamepad` / `RawGameController` | WinRT, works from desktop apps | Reads only while your app has a reason; background reading works for desktop apps (**verify** focus rules on your Windows build) |
| XInput (`XInputGetState`) | Xbox-style controllers, simple polling | Up to 4 controllers; no PlayStation buttons natively |
| GameInput (Microsoft) | Newer unified input API now available on PC | Redistributable/SDK packaging changed in 2025 (**unverified** current status) |
| Steam Input | Steam may present a virtual XInput pad and remap the real one | Your app may see Steam's virtual device, not the physical controller; document "add the tool to Steam" or "disable Steam Input for this tool" |

Controller chords (e.g. View + Menu held for 1 s) must not collide with in-game binds: require a hold time, and let users pick the combo.

## Input features that get tools banned

| Feature | Status | Why |
|---|---|---|
| Global hotkeys via `RegisterHotKey` | OK | Registered with Windows, no hook, no injection |
| Reading your own window's raw input (mouse polling-rate tester) | OK | Your process, your window |
| Low-level keyboard/mouse hooks (`WH_KEYBOARD_LL`, `WH_MOUSE_LL`) running during games | Avoid | Anti-cheats and AV watch for them; they also add input latency if the hook is slow |
| `SendInput` / `keybd_event` into a game (macros, rapid fire, anti-recoil, auto-clicker) | **Never** | Input automation is cheating under most games' terms; anti-cheats flag synthetic input (`LLMHF_INJECTED`) |
| Remapping via virtual HID drivers (ViGEm-style) | Never in an anti-cheat-safe product | Driver install, emulated devices, known abuse vector |
| Changing mouse sensitivity per game via `SPI_SETMOUSESPEED` | OK, session-scoped | Windows setting; raw-input games ignore it — say so |

## What great looks like

- [ ] Hotkeys: conflicts detected at registration (error 1409) and shown with a suggested free combo; bindings stored as VK codes and displayed with the current keyboard layout; a panic "reset everything" hotkey that works even when the main window is closed.
- [ ] Audio: device changes (unplugged headset, Bluetooth reconnect, default-device switch) handled without restart; every volume change journalled and restored; nothing touches voice-chat apps unless the user picked them.
- [ ] Input: no low-level hooks or synthetic input during games; any input-related setting says whether raw-input games are affected.
- [ ] RGB: lighting changes are cosmetic only, rate-limited (≤ 30 updates/s), and the app releases control on exit so vendor software takes over again.
- [ ] Every feature degrades cleanly: OpenRGB not running, LampArray not present, no audio session yet for a game that hasn't played sound.

## Second worked example: global shortcuts in a Tauri 2 game companion

Context: a cross-platform companion (Tauri 2, Rust backend, web UI) shows match notes and a timer, and needs two global shortcuts: toggle the window and "mark moment" (writes a timestamp to the notes). The rules are the same as in C#; only the API changes.

Not run — check before use.
```ts
// src/shortcuts.ts — uses @tauri-apps/plugin-global-shortcut (Tauri 2)
import { register, unregisterAll, isRegistered } from '@tauri-apps/plugin-global-shortcut';
import { getCurrentWindow } from '@tauri-apps/api/window';

export async function setupShortcuts(onMark: () => void) {
  const win = getCurrentWindow();
  const binds: Array<[string, () => void]> = [
    ['CommandOrControl+Alt+N', async () => (await win.isVisible()) ? win.hide() : win.show()],
    ['CommandOrControl+Alt+M', onMark],
  ];
  for (const [accel, fn] of binds) {
    try {
      if (await isRegistered(accel)) continue;
      // The handler fires on both press and release in plugin v2; act on press only.
      await register(accel, (e) => { if (e.state === 'Pressed') fn(); });
    } catch (err) {
      console.warn(`Shortcut ${accel} unavailable`, err);   // show it in settings with a "pick another" button
    }
  }
}

export const teardownShortcuts = () => unregisterAll();
```

Notes:
- On Windows the plugin uses `RegisterHotKey` underneath (as far as known; **verify** in the plugin source for your version), so the same 1409 conflict and "no F12 / no Win-key combos" rules apply.
- The plugin must be allowed in the app's capability file (`global-shortcut:allow-register`, `allow-unregister-all`, `allow-is-registered`), or calls fail with a permission error.
- Showing the window from a shortcut must not steal focus from the game; for a note-taking popup that the user will type into, stealing focus is intended, so make it a conscious per-shortcut choice.
- On macOS, global shortcuts may need the Accessibility permission depending on the API used; on Linux Wayland, global shortcuts go through the desktop portal and may be refused. See [[Template - Tauri 2 Desktop App]].

## Common AI mistakes in this area

| Mistake | Fix |
|---|---|
| Implementing hotkeys with `SetWindowsHookEx(WH_KEYBOARD_LL)` | `RegisterHotKey` |
| Using `SendKeys` / `SendInput` to "press" a game's own hotkey | Never send input to the game; use the game's or OBS's own API |
| Changing the default audio device via undocumented COM without a feature flag | Isolate behind a flag with a fallback that opens Sound settings |
| Muting by setting the endpoint master volume to 0 | Per-session mute; leave the device alone |
| Keeping NAudio `MMDevice` objects forever | Dispose and re-enumerate on device-change notifications |
| Writing mouse settings with `SPIF_UPDATEINIFILE` | `SPIF_SENDCHANGE` only, journalled |
| Driving RGB at 60+ updates/s from a timer | Event-driven or ≤ 30/s; many devices drop frames anyway |
| Recording all system audio for clips | Process loopback, game-only by default |

## Edge cases and failure modes

| Feature | Failure | Handling |
|---|---|---|
| Hotkeys | Another app (Discord, GeForce overlay) owns the combo | Detect on register; suggest alternatives |
| Hotkeys | Keyboard layout change (AZERTY) moves letters | Store virtual-key codes, display with the current layout's name |
| Audio | Default device changes mid-game (headset unplugged) | Re-resolve the device on `IMMNotificationClient` default-device change |
| Audio | Undocumented routing API changes in a Windows update | Feature-flag it; catch COM exceptions and disable |
| Mouse | User changed speed in Settings while game profile active | On revert, only restore if the current value is still yours |
| RGB | OpenRGB closed | Treat as optional; reconnect every 30 s at most |

## Testing
- Hotkey conflict test: run Discord/GeForce/Steam with their overlay hotkeys, register the same combos.
- Audio: play audio in two apps, apply a scene, kill your app, check volumes (they persist: journal + revert on next launch).
- Mouse: apply session-only acceleration off, sign out and in, confirm the user's original setting returned.

## Performance notes
- `RegisterHotKey` costs nothing at runtime; low-level hooks add latency to every keystroke system-wide.
- Core Audio enumeration is cheap but COM objects must be disposed (NAudio wrappers implement `IDisposable`).
- OpenRGB updates are network calls; batch LED updates per device, don't send per-LED messages.

## Worked example

**Goal:** a game-session tray app (here `SessionKit`) gets three hotkeys (pause/resume profile switching, cycle profile, panic reset) and a "Game session extras" bundle: when a profiled game starts it turns mouse acceleration off, blocks the Sticky Keys prompt and sets Discord/Spotify volumes; when the game exits, or the app crashes and restarts, everything goes back.

**Step 1 — store bindings as virtual-key codes, not text.** Save `{ "id": 1, "mods": 3, "vk": 71 }` (Ctrl+Alt+G). Display names are built at run time with the current keyboard layout, so AZERTY users see the right letter.

**Step 2 — register on a message-only window owned by the UI thread,** with a fallback list. A message-only window (`HWND_MESSAGE` = -3 as parent) never shows, never takes focus and still receives `WM_HOTKEY`.

**Step 3 — write a journal before changing anything.** The journal holds the original mouse acceleration triple, mouse speed, Sticky Keys flags and per-process volumes. Save it to `%LOCALAPPDATA%\SessionKit\extras-journal.json` *before* applying, then apply.

**Step 4 — revert on game exit, on the panic hotkey, and on next launch** if a journal file is still there (that means the last run crashed while a session was active).

**Step 5 — test**: bind Ctrl+Alt+G while another app (for example a recorder) holds Ctrl+Alt+G. Registration must fail with 1409 and the UI must offer the next free candidate.

Not run — check before use.
```csharp
using System.Runtime.InteropServices;
using System.Text.Json;
using System.Windows.Forms;

public sealed record HotkeyBinding(int Id, uint Mods, uint Vk);

/// Message-only window that owns global hotkeys. Create it on the UI thread.
public sealed class HotkeyHost : NativeWindow, IDisposable
{
    [DllImport("user32.dll", SetLastError = true)] static extern bool RegisterHotKey(IntPtr hWnd, int id, uint mods, uint vk);
    [DllImport("user32.dll", SetLastError = true)] static extern bool UnregisterHotKey(IntPtr hWnd, int id);
    const int WM_HOTKEY = 0x0312, ERROR_HOTKEY_ALREADY_REGISTERED = 1409;
    const uint MOD_NOREPEAT = 0x4000;
    static readonly IntPtr HWND_MESSAGE = new(-3);

    private readonly HashSet<int> _ids = new();
    public event Action<int>? Pressed;

    public HotkeyHost() => CreateHandle(new CreateParams { Parent = HWND_MESSAGE });

    /// Tries the preferred binding, then each fallback. Returns the binding that worked, or null.
    public HotkeyBinding? TryRegister(HotkeyBinding preferred, params HotkeyBinding[] fallbacks)
    {
        foreach (var b in fallbacks.Prepend(preferred))
        {
            if (b.Vk == 0x7B) continue;                               // F12: reserved for debuggers
            if ((b.Mods & 0x8) != 0) continue;                        // MOD_WIN: reserved for the OS
            if (_ids.Contains(b.Id)) { UnregisterHotKey(Handle, b.Id); _ids.Remove(b.Id); }
            if (RegisterHotKey(Handle, b.Id, b.Mods | MOD_NOREPEAT, b.Vk)) { _ids.Add(b.Id); return b; }
            if (Marshal.GetLastWin32Error() != ERROR_HOTKEY_ALREADY_REGISTERED) break; // other error: stop
        }
        return null;
    }

    protected override void WndProc(ref Message m)
    {
        if (m.Msg == WM_HOTKEY) Pressed?.Invoke((int)m.WParam);
        base.WndProc(ref m);
    }

    public void Dispose()
    {
        foreach (var id in _ids) UnregisterHotKey(Handle, id);
        _ids.Clear();
        DestroyHandle();
    }
}

/// What we changed, written to disk BEFORE changing it.
public sealed record ExtrasJournal(int[] MouseAccel, int MouseSpeed, uint StickyFlags,
                                   Dictionary<string, float> VolumesByProcess);

public sealed class GameSessionExtras
{
    private static readonly string JournalPath = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "SessionKit", "extras-journal.json");
    private readonly AudioScene _audio = new();       // class from the audio section above

    public void Begin(IReadOnlyDictionary<string, float> volumes)
    {
        if (File.Exists(JournalPath)) RecoverIfNeeded();             // never stack two sessions
        var journal = new ExtrasJournal(InputTweaks.GetAcceleration(), InputTweaks.GetMouseSpeed(),
                                        InputTweaks.DisableStickyKeysPrompt(),   // returns original flags
                                        CaptureVolumes(volumes.Keys));
        Directory.CreateDirectory(Path.GetDirectoryName(JournalPath)!);
        File.WriteAllText(JournalPath + ".tmp", JsonSerializer.Serialize(journal));
        File.Move(JournalPath + ".tmp", JournalPath, overwrite: true); // atomic replace
        InputTweaks.SetAccelerationOff();
        _audio.Apply(volumes);
    }

    public void End() => RecoverIfNeeded();

    /// Call on startup, on game exit and from the panic hotkey.
    public void RecoverIfNeeded()
    {
        if (!File.Exists(JournalPath)) return;
        try
        {
            var j = JsonSerializer.Deserialize<ExtrasJournal>(File.ReadAllText(JournalPath));
            if (j is null) return;
            InputTweaks.SetAcceleration(j.MouseAccel);
            InputTweaks.SetMouseSpeed(j.MouseSpeed);
            InputTweaks.RestoreStickyKeys(j.StickyFlags);
            _audio.Apply(j.VolumesByProcess);                          // put the old levels back
        }
        finally { File.Delete(JournalPath); }
    }

    private static Dictionary<string, float> CaptureVolumes(IEnumerable<string> names)
    {
        var wanted = new HashSet<string>(names, StringComparer.OrdinalIgnoreCase);
        var result = new Dictionary<string, float>(StringComparer.OrdinalIgnoreCase);
        using var en = new NAudio.CoreAudioApi.MMDeviceEnumerator();
        using var dev = en.GetDefaultAudioEndpoint(NAudio.CoreAudioApi.DataFlow.Render, NAudio.CoreAudioApi.Role.Multimedia);
        var s = dev.AudioSessionManager.Sessions;
        for (int i = 0; i < s.Count; i++)
        {
            try
            {
                using var p = System.Diagnostics.Process.GetProcessById((int)s[i].GetProcessID);
                if (wanted.Contains(p.ProcessName)) result.TryAdd(p.ProcessName, s[i].SimpleAudioVolume.Volume);
            }
            catch (ArgumentException) { }                              // exited between enumerate and open
        }
        return result;
    }
}
```

Wiring in the tray app:

Not run — check before use.
```csharp
var host = new HotkeyHost();
var extras = new GameSessionExtras();
extras.RecoverIfNeeded();                                             // crash recovery first

const uint CTRL = 0x2, ALT = 0x1, SHIFT = 0x4;
var toggle = host.TryRegister(new(1, CTRL | ALT, 0x47),               // Ctrl+Alt+G
                              new(1, CTRL | ALT | SHIFT, 0x47), new(1, CTRL | ALT, 0x42)); // fallbacks
var panic  = host.TryRegister(new(3, CTRL | ALT, 0x30));              // Ctrl+Alt+0
if (toggle is null) tray.ShowBalloon("Ctrl+Alt+G is used by another app. Pick a hotkey in Settings.");

host.Pressed += id =>
{
    switch (id)
    {
        case 1: profiles.TogglePaused(); break;
        case 3: profiles.RestoreDesktop(); extras.RecoverIfNeeded(); break; // every module, every device
    }
};
gameWatcher.GameStarted += profile => extras.Begin(profile.AppVolumes);
gameWatcher.GameExited  += _ => extras.End();
```

What this example deliberately does **not** do: no `SetWindowsHookEx`, no `SendInput` into the game, no reading the game's memory. All three tweaks are user-session settings, applied session-only, so even a power cut leaves nothing permanent except the per-app volumes, which the journal restores on next launch.

## Pitfalls
- **Registering from the wrong thread/window.** `RegisterHotKey` fails for a window created by another thread. Fix: register on the thread that owns the hotkey window.
- **Silent conflicts.** `RegisterHotKey` returns false and `GetLastWin32Error()` = 1409. Fix: show "in use by another app" and suggest alternatives.
- **Re-registering the same id.** Both hotkeys stay registered. Fix: `UnregisterHotKey` first.
- **Alt-only combos.** Open in-game menus. Fix: default to Ctrl+Alt+letter.
- **Persisted session volumes after a crash.** Fix: journal originals; restore on next launch.
- **Saving mouse settings to the profile.** `SPIF_UPDATEINIFILE` makes a crash permanent. Fix: session-only `SPIF_SENDCHANGE`.
- **Assuming the undocumented audio interfaces exist.** GUIDs change between Windows builds. Fix: feature-detect, catch `COMException`/`InvalidCastException`, disable the feature.
- **Hammering OpenRGB.** Per-LED packets flood the server. Fix: one `UPDATELEDS` per device per frame, ≤ 30 Hz.
- **Health/ammo lighting from memory reads.** Cheating territory. Fix: only official game integrations (e.g. a game's published lighting/telemetry API).

## Quick reference

| Item | Value |
|---|---|
| `WM_HOTKEY` | `0x0312` |
| `MOD_ALT` / `CONTROL` / `SHIFT` / `WIN` / `NOREPEAT` | `0x1` / `0x2` / `0x4` / `0x8` / `0x4000` |
| Hotkey id range (apps) | `0x0000–0xBFFF` |
| `ERROR_HOTKEY_ALREADY_REGISTERED` | 1409 |
| Common VK codes | A–Z = `0x41–0x5A`, 0–9 = `0x30–0x39`, F1 = `0x70` … F24 = `0x87`, F12 = `0x7B` (reserved) |
| `SPI_GETMOUSE` / `SETMOUSE` | `0x0003` / `0x0004` |
| `SPI_GETMOUSESPEED` / `SET` | `0x0070` / `0x0071` (1–20, default 10) |
| `SPI_GET/SETSTICKYKEYS` | `0x003A` / `0x003B` |
| `SPI_GET/SETFILTERKEYS` | `0x0032` / `0x0033` |
| `SPI_GET/SETTOGGLEKEYS` | `0x0034` / `0x0035` |
| `SPIF_UPDATEINIFILE` / `SENDCHANGE` | `0x1` / `0x2` |
| Core Audio per-app | `IAudioSessionManager2` → `IAudioSessionControl2` → `ISimpleAudioVolume` |
| OpenRGB SDK | TCP `127.0.0.1:6742` |
| Dynamic Lighting | `Windows.Devices.Lights.LampArray` |

## FAQ

**Will a global hotkey get my users flagged by anti-cheat?**
`RegisterHotKey` is an ordinary user-mode OS call: no hook, no handle to the game, nothing injected. It is the safest way to take input. What draws attention is `WH_KEYBOARD_LL`/`WH_MOUSE_LL` hooks and `SendInput` automation; see [[Anti-Cheat Compatibility Checklist]].

**Why does my hotkey work on the desktop but not in one game?**
Some exclusive-fullscreen or raw-input titles swallow key combos, and some games bind the same combo themselves. Offer a fallback combo and tell users to try borderless mode. Whether an elevated (admin) game blocks your hotkey varies by setup, so treat it as **unverified** and test the titles you list.

**Can I switch the default audio device with a documented API?**
No. The only public routes are the Settings page and user action. The policy-config COM interface EarTrumpet uses is undocumented, so keep it behind a feature flag and turn it off automatically when the cast fails.

**Does the panic hotkey need to handle several monitors?**
Yes. Reset every display that the journal says you touched, not just the primary one. Monitor IDs and the reset path are in [[HDR, Monitors and Multi-Monitor]] and [[Windows Display Settings Cookbook]].

**Does turning off "Enhance pointer precision" help aim in shooters?**
Only in games that read Windows cursor movement. Most modern shooters use raw input and ignore both acceleration and pointer speed, so present it as a desktop and menus comfort setting, not an aim boost ([[Performance Tweaks - Real vs Placebo]]).

**Can I sell an app that controls RGB through OpenRGB?**
Talking to OpenRGB's SDK server over TCP keeps your code separate from its GPL-2.0 code (a common reading, not legal advice). Do not copy OpenRGB source into your app. If you ship the OpenRGB binary with your installer, you take on GPL duties such as offering its source; it is simpler to link users to openrgb.org.

**LampArray or OpenRGB first?**
LampArray (Dynamic Lighting) first when `DeviceInformation.FindAllAsync(LampArray.GetDeviceSelector())` finds devices, because users don't need to install anything. OpenRGB as an opt-in "advanced" path for devices Dynamic Lighting doesn't cover.

**Can a controller button combo trigger a hotkey action (pause profiles, save a clip)?**
A desktop app can poll `XInputGetState` (xinput1_4.dll) about 30 times a second and watch for a combo such as Back+Start held for 1 s. The Guide button is not exposed by the public XInput API. Polling reads the controller state only; it never touches the game. Background behaviour of `Windows.Gaming.Input` in desktop apps is **unverified**, so XInput is the safer choice.

**Do display hotkeys (brightness, colour, night tint) work in HDR mode?**
Not always: many monitors lock DDC brightness in HDR, NVIDIA's digital vibrance behaves differently under HDR on some drivers, and Windows' own SDR content brightness is separate. Check the HDR state first and show a toast when the change will have no visible effect ([[HDR, Monitors and Multi-Monitor]]).

**Can I record only the game's audio, not Discord?**
Yes, on Windows 10 build 20348+ and Windows 11, with process loopback capture targeting the game's process tree. Default to game-only; make "include voice chat" an explicit, labelled option.

**Can my app read the controller while the game is in front?**
Reading a controller in your own process for your own shortcuts is fine. Steam Input may hide the physical pad behind a virtual one, so test with Steam running. Never send controller input to the game.

**Is a mouse polling-rate tester safe?**
Yes, if it reads raw input only in its own window while that window has focus. Don't run it during games.

## Unverified / changes fast
- Undocumented audio policy interfaces (EarTrumpet's approach) — can break with any Windows update.
- Whether raw-input/exclusive games swallow `RegisterHotKey` combos (per title).
- OpenRGB packet IDs (from memory; check the protocol doc).
- Dynamic Lighting background-control rules and device coverage.
- `SystemParametersInfo` constants (from `winuser.h` memory).

- GameInput API redistribution and packaging on PC (changed during 2025).
- Background controller reading rules for desktop apps using `Windows.Gaming.Input`.
- Tauri global-shortcut plugin internals on Windows and event payload shape across 2.x releases.

## Key takeaways
- `RegisterHotKey` plus `MOD_NOREPEAT` covers 95% of hotkey needs. Handle conflicts and skip F12.
- Per-app volume is documented (Core Audio sessions). Default-device and per-app routing are **undocumented**, so isolate them behind an interface.
- Mouse settings are easy, but raw-input games ignore them. Be honest. Apply them session-only so crashes self-heal.
- OpenRGB's SDK on port 6742 gives cross-vendor RGB in a few lines.

## Feature ideas to reuse
- A panic hotkey that restores all display defaults, the single most reassuring feature.
- Game-start audio scenes (device plus per-app levels) with auto-revert.
- "Mic check" tray item: show the default capture device and its mute state.
- A Sticky Keys prompt blocker toggle in the "Gaming" profile.
- RGB scenes per game via OpenRGB, auto-detected only if OpenRGB is running.
- Hotkey cheat-sheet overlay (shown for 3 s when the user holds the modifier keys) using your external overlay window.

## Real-world references
- [[Reference Repos - Windows Desktop Apps]] — EarTrumpet (per-app audio routing, tray mixer), PowerToys (Keyboard Manager and hotkey conflict UX), H.NotifyIcon (tray icon for WPF).
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — OpenRGB entry (read only, GPL) and how other hardware tools expose SDK servers.
- [[Cookbook - Win32 and P-Invoke for Desktop Apps]] — `RegisterHotKey`, message-only windows and `SystemParametersInfo` P/Invoke patterns.
- [[Template - WPF Tray Utility]] — the tray skeleton the `HotkeyHost` and `GameSessionExtras` classes above plug into.
- [[Peripheral and Hardware Suite Teardowns]] — how Razer, Logitech and Corsair suites present lighting and audio scenes.
- SystemParametersInfo reference (all `SPI_*` actions and flags): https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-systemparametersinfow
- `LampArray` class reference (WinRT): https://learn.microsoft.com/en-us/uwp/api/windows.devices.lights.lamparray
- XInput `XInputGetState`: https://learn.microsoft.com/en-us/windows/win32/api/xinput/nf-xinput-xinputgetstate

- Microsoft ApplicationLoopback sample: https://github.com/microsoft/windows-classic-samples/tree/main/Samples/ApplicationLoopback
- NAudio: https://github.com/naudio/NAudio
- [[Template - Tauri 2 Desktop App]] — capability files and plugins.

## Sources
- https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-registerhotkey
- https://learn.microsoft.com/en-us/windows/win32/coreaudio/audio-sessions
- https://learn.microsoft.com/en-sg/WINDOWS-HARDWARE/DRIVERS/audio/default-audio-endpoint-selection
- https://github.com/File-New-Project/EarTrumpet
- https://raw.githubusercontent.com/File-New-Project/EarTrumpet/master/EarTrumpet/DataModel/WindowsAudio/Internal/AudioPolicyConfigService.cs
- https://openrgb.org/
- https://openrgb.org/sdk.html
- https://github.com/diogotr7/OpenRGB.NET
- https://learn.microsoft.com/en-us/windows/uwp/devices-sensors/lighting-dynamic-lamparray — Dynamic Lighting / LampArray (not re-checked 2026-11)
- https://gitlab.com/CalcProgrammer1/OpenRGB/-/blob/master/Documentation/OpenRGBSDK.md — SDK protocol (not re-checked 2026-11)

- https://learn.microsoft.com/en-us/windows/win32/api/audioclientactivationparams/ne-audioclientactivationparams-audioclient_activation_type — process loopback activation type (from memory; not re-fetched 2026-12)
- https://v2.tauri.app/plugin/global-shortcut/ — Tauri 2 global shortcut plugin (from memory; not re-fetched 2026-12)

## Related
- [[Project Walkthrough - Gaming Tray Utility]] — `HotkeyManager` (Step 9)
- [[Tray Startup Single Instance and Hotkeys]] — tray and hotkey basics
- [[Per-Game Profile Data Model and UI]] — `SessionExtras` (audio device, power plan)
- [[Performance Tweaks - Real vs Placebo]] — other per-game session changes
- [[Anti-Cheat Compatibility Checklist]] — input automation is off-limits
- [[Crosshair Overlay Without Injection]] — hotkey-driven overlay toggles
- [[Stream Deck and OBS Plugins Build Guide]] — hardware buttons as triggers
- [[Input Testers - Mouse Polling Rate, Keyboard and Controller]] — measuring polling rate, key chatter and stick drift
- [[Controller Remapping and Virtual Gamepads - Steam Input, HidHide and Anti-Cheat]] — remapping routes, ViGEmBus retirement, desktop controller mode (added 2026-12-01)
- [[Game State Integration and Official Game Data APIs - CS2, Dota 2, League and More]] — game events that drive RGB and audio cues (added 2026-12-01)
