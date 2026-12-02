---
created: 2026-12-01
updated: 2026-12-01
tags: [gaming-utility, controller, gamepad, remapping, xinput, gameinput, vigem, anti-cheat]
source: claude-chat
cssclasses: [sec-gaming]
type: guide
summary: "Decide how a controller tool remaps buttons without getting users banned: the routes (Steam Input, controller firmware profiles, in-game remapping, desktop-only mouse mode, virtual gamepad drivers), the state of ViGEmBus (retired 2023) and HidHide, Linux uinput, what anti-cheats treat as cheating (turbo, macros, anti-recoil, input adapters), with a C# XInput desktop-navigation mode and an in-game remapping screen for a browser game."
use-when: ["building a controller remapper, controller-as-mouse tool or controller companion app", "deciding whether to ship a virtual gamepad driver (ViGEmBus, HidHide) in a product", "adding button remapping to your own game", "answering whether turbo, macros or keyboard-to-controller mapping is allowed in a competitive game", "making a Linux or Steam Deck controller tool with uinput"]
stack: [csharp, dotnet, win32, xinput, gameinput, sdl3, typescript, gamepad-api, python, linux]
level: intermediate
verified: 2026-12-01
---

# Controller Remapping and Virtual Gamepads - Steam Input, HidHide and Anti-Cheat

> [!summary] TL;DR
> - **Remapping inside a game needs either the game's own support, Steam Input, the controller's firmware, or a virtual device driver.** Only the last one is something your app ships, and it is the risky one: a kernel driver, signing, uninstall problems, and anti-cheat scrutiny.
> - **ViGEmBus is retired.** Its end-of-life notice says no more updates; the repo is archived; the final release was v1.22.0 (2023-11-02). A proprietary successor exists (VirtualPad, **unverified** licence and terms). Do not build a new commercial product on ViGEmBus. HidHide (hides the physical controller so games don't see double input) came from the same author; its maintenance status in 2026 is **unverified**.
> - **Safe product shapes:** (1) a **desktop-only** controller-as-mouse/keyboard mode that switches off when a game is in front, (2) a **companion** that edits *firmware* profiles via the vendor's documented API or helps users set up **Steam Input**, (3) **remapping built into your own game**, (4) on Linux, **uinput** virtual devices (no kernel driver to ship).
> - **Never ship turbo, macros, anti-recoil, aim assist abuse or "mouse-to-controller" spoofing for competitive games.** Publishers (Call of Duty/Ricochet, Fortnite, Apex, Valorant) treat these, and adapters like Cronus Zen/XIM, as cheating.
> - Read input with **XInput** (Xbox family, 4 slots), **GameInput** (Microsoft's current API), or **SDL3** (widest controller database, cross-platform). Drift and deadzone testing are in [[Input Testers - Mouse Polling Rate, Keyboard and Controller]].

## Use this note when
- You are planning a remapper, a "controller as mouse" helper, an accessibility tool for controllers, or a controller companion for handheld PCs.
- You need to decide whether to bundle ViGEmBus/HidHide or another virtual driver.
- You are adding rebindable controls to your own game (browser, Godot, Unity).
- Wrong note? Testing drift, polling and deadzones is [[Input Testers - Mouse Polling Rate, Keyboard and Controller]]; global keyboard hotkeys and RGB are [[Hotkeys, Audio, Input and RGB]]; Roblox's own input system is [[Cross-Device Input with the Input Action System in Roblox]].

Part of [[Gaming Utility Apps MOC]].

---

## The five routes to a remapped controller

| Route | Who does the mapping | Works in which games | What you ship | Anti-cheat risk | Effort |
|---|---|---|---|---|---|
| **In-game rebinding** | The game | That game | Nothing (or a guide) | None | Low for players, needs dev support |
| **Steam Input** | Steam client | Steam games and non-Steam shortcuts launched through Steam | A guide, shared configs, or a launcher that adds games to Steam | None known; Valve's own layer | Low |
| **Controller firmware profiles** | The controller | All games | A companion app using the vendor's documented API | None (the game sees a normal controller) | Medium; vendor-specific |
| **Virtual gamepad driver** | Your app + a kernel driver | Games that read XInput/DirectInput | A signed driver (or a third-party one) + user-mode feeder | **Medium–high**; some anti-cheats block or flag virtual devices | High |
| **Desktop-only mapping** | Your app with `SendInput` | Not games: desktop, browsers, launchers, media apps | User-mode app | Low if disabled when a game is in front | Low |

**Default recommendation for a new tool:** desktop mode + Steam Input guidance + firmware profiles where available. Add a virtual driver only if the product *is* a remapper, the user base is mostly single-player/offline gamers, and you can maintain a signed driver or license a maintained one.

## Input APIs for reading controllers (Windows)

| API | Controllers | Strengths | Limits |
|---|---|---|---|
| **XInput** (`xinput1_4.dll`) | Xbox and XInput-compatible | Tiny, stable, P/Invoke in 20 lines | 4 slots, no gyro/touchpad, triggers merged only in old DirectInput path, no PlayStation without a wrapper |
| **GameInput** | Xbox, many HID gamepads, keyboards, mice, racing wheels, arcade sticks | Microsoft's current input API on PC and Xbox, low latency, raw reports | C++ COM-style API; redistributable/runtime requirement (**unverified** current packaging); C# needs a shim |
| **Windows.Gaming.Input** | Xbox, wheels, arcade sticks | WinRT, usable from C#, events | Background input rules; less raw access |
| **Raw Input / HID** | Anything HID | Full reports (DualSense touchpad, gyro) | You parse every device yourself |
| **SDL3** (`SDL_gamepad`) | Hundreds via `gamecontrollerdb` mappings; DualSense/DualShock gyro, touchpad, LEDs, rumble | Cross-platform, the de facto standard in games and Steam | Native library; C# bindings vary (**unverified** which binding is current) |

For a companion app, **SDL3** gives the broadest device coverage with the same mapping database games use. For a small Windows-only Xbox-focused tool, **XInput** is enough.

## Virtual gamepads: what exists in 2026

| Option | Platform | Kernel driver? | Status (2026-12) | Notes |
|---|---|---|---|---|
| **ViGEmBus** | Windows | Yes (bus driver) | **Retired** 2023; archived; last v1.22.0 | Still installed on millions of PCs via DS4Windows etc.; no fixes coming |
| **VirtualPad** (ViGEm successor) | Windows | Yes | Proprietary (**unverified** terms) | Check licence before relying on it |
| **HidHide** | Windows | Yes (filter driver) | **Unverified** maintenance | Hides physical device from all apps except an allow-list |
| **vJoy** | Windows | Yes | Old forks; DirectInput only | Many games ignore DirectInput devices |
| **InputInjector** (`Windows.UI.Input.Preview.Injection`) | Windows 10/11 | No | Restricted capability `inputInjectionBrokered`; gamepad injection reaches Windows.Gaming.Input consumers (**unverified** XInput visibility) | Store apps need approval for the restricted capability |
| **uinput** | Linux | No (built into the kernel) | Stable | Needs write access to `/dev/uinput` (udev rule or group) |
| **Steam Input** | Windows, Linux, macOS | Steam's own | Active | Can expose a virtual Xbox pad to games launched through Steam |
| **Writing your own KMDF driver** | Windows | Yes | — | EV certificate + Microsoft attestation signing, HLK for wide distribution, months of work ([[Code Signing and SmartScreen]]) |

### Why shipping a kernel driver is a big decision
- **Signing:** Windows 10/11 64-bit only loads drivers signed through Microsoft's portal (attestation or WHQL) with an EV certificate account.
- **Memory integrity (HVCI):** incompatible drivers are blocked; users are told to remove them. Never ask users to turn HVCI off ([[Performance Tweaks - Real vs Placebo]]).
- **Uninstall:** a bus/filter driver left behind breaks controllers later. HidHide left in "hide" mode makes a controller invisible to everything, which is a common support nightmare.
- **Anti-cheat:** several anti-cheats inspect loaded drivers and device trees; virtual pads used for automation have led to blocks. Expect some competitive games to reject or flag them.
- **Supply chain:** the ViGEm end-of-life notice warned that the old auto-updater talked to domains the author no longer controls. Bundling unmaintained drivers with updaters is a security risk ([[Postmortems - Supply Chain and Update Failures]]).

## What counts as cheating

| Feature | Single-player/offline | Competitive online | Why |
|---|---|---|---|
| Swap buttons, invert axes, change deadzones | Fine | Usually fine *if done through the game, Steam Input or firmware* | Equivalent to built-in options |
| Back-paddle mapping | Fine | Fine (official pro controllers do it) | Hardware equivalent |
| Gyro-to-stick (Steam Input) | Fine | Allowed in most games via Steam Input (**unverified** per game) | Valve feature |
| Keyboard/mouse → virtual controller | Fine | **Not allowed** in many games (gets aim assist on mouse) | Input spoofing; Cronus/XIM class |
| Turbo / rapid fire | Fine for accessibility | **Cheating** | Automation |
| Macros (one press → sequence) | Fine | **Cheating** in most rules | Automation |
| Anti-recoil, "stick scripts" | — | **Cheating** | Automation of aim |
| Accessibility remaps (one-handed layouts, hold-to-toggle) | Fine | Usually fine; say so to the publisher if unsure | Equivalent input, no advantage |
| Co-pilot (two controllers act as one) | Fine | Xbox supports it natively; PC via Steam Input | Accessibility |

Rules for your product:
1. No turbo, macros, recoil control or timing automation in any build that runs while a competitive game is in front.
2. Accessibility features that do not create an advantage are fine; document them.
3. Turn off virtual-device output automatically for games on a block list maintained from [[Anti-Cheat Compatibility Checklist]].

---

## Architecture of a controller companion app

```mermaid
flowchart LR
  IN[Input backend<br/>XInput / SDL3 / GameInput] --> N[Normaliser<br/>deadzones, curves, calibration]
  N --> R[Router]
  GD[Game detection] --> R
  R -->|desktop or launcher in front| D[Desktop mapper<br/>SendInput mouse/keys]
  R -->|game in front| OFF[Pass-through: do nothing]
  R -->|single-player game + user opted in| V[Virtual pad output<br/>optional driver]
  UI[Profile editor + tester] --> N
  UI --> R
```

Key ideas:
- **Normaliser** is shared by everything: radial deadzone, anti-deadzone, response curve, trigger thresholds. Unit-test it.
- **Router** decides output by the foreground window, using the same detection as [[Game Detection and Per-Game Profiles]]. Default for games: **do nothing**.
- **Profiles** follow [[Per-Game Profile Data Model and UI]]: a Default profile plus per-app overrides (browser, media player, launcher).

### Mapping profile model

Not run — check before use.

```json
{
  "schema": 1,
  "id": "desktop-default",
  "appliesTo": { "processNames": ["explorer.exe", "msedge.exe", "chrome.exe", "firefox.exe"] },
  "stick": {
    "left":  { "mode": "mouse", "deadzone": 0.12, "curve": 2.2, "maxSpeedPxPerSec": 1800 },
    "right": { "mode": "scroll", "deadzone": 0.15, "linesPerSec": 18 }
  },
  "buttons": {
    "A": { "action": "mouse", "button": "left" },
    "B": { "action": "mouse", "button": "right" },
    "X": { "action": "key", "key": "Escape" },
    "Y": { "action": "osk" },
    "LB": { "action": "key", "key": "BrowserBack" },
    "RB": { "action": "key", "key": "BrowserForward" },
    "Start": { "action": "key", "key": "LWin" },
    "Back+Start": { "action": "toggleMapper" }
  },
  "triggers": { "LT": { "action": "key", "key": "Shift", "threshold": 0.5 },
                "RT": { "action": "mouse", "button": "left", "threshold": 0.5 } }
}
```

### Deadzone and curve maths
- **Radial deadzone** (not per-axis): `m = |v|`; if `m < dz` → 0; else `v' = v/m * ((m - dz) / (1 - dz))`. Per-axis deadzones snap diagonals to axes.
- **Response curve:** `out = sign(v') * |v'|^γ` with γ 1.5–2.5 for mouse movement: fine control near centre, speed at the edge.
- **Anti-deadzone** (output starts at a minimum) is only useful when feeding a game with its own deadzone; never in desktop mode.
- **Sub-pixel accumulation:** keep fractional pixels between ticks, or slow movements stall.

---

## Worked example: desktop navigation mode in a C# tray app (XInput + SendInput)

Goal: a tray utility lets a couch-PC user drive the desktop, browser and launchers with an Xbox controller. When any game is in the foreground (or any fullscreen app), mapping switches off so the game receives only the real controller.

Not run — check before use.

```csharp
// XInputDesktopMapper.cs - desktop-only controller mouse mode (.NET 10, Windows)
using System.Diagnostics;
using System.Runtime.InteropServices;

internal static partial class Native
{
    [StructLayout(LayoutKind.Sequential)]
    public struct XINPUT_GAMEPAD
    {
        public ushort wButtons; public byte bLeftTrigger; public byte bRightTrigger;
        public short sThumbLX; public short sThumbLY; public short sThumbRX; public short sThumbRY;
    }
    [StructLayout(LayoutKind.Sequential)]
    public struct XINPUT_STATE { public uint dwPacketNumber; public XINPUT_GAMEPAD Gamepad; }

    [LibraryImport("xinput1_4.dll")]
    public static partial uint XInputGetState(uint dwUserIndex, out XINPUT_STATE pState);

    [StructLayout(LayoutKind.Sequential)]
    public struct MOUSEINPUT { public int dx, dy; public uint mouseData, dwFlags, time; public nint dwExtraInfo; }
    [StructLayout(LayoutKind.Sequential)]
    public struct KEYBDINPUT { public ushort wVk, wScan; public uint dwFlags, time; public nint dwExtraInfo; }
    [StructLayout(LayoutKind.Explicit)]
    public struct INPUTUNION { [FieldOffset(0)] public MOUSEINPUT mi; [FieldOffset(0)] public KEYBDINPUT ki; }
    [StructLayout(LayoutKind.Sequential)]
    public struct INPUT { public uint type; public INPUTUNION u; }

    [LibraryImport("user32.dll", SetLastError = true)]
    public static partial uint SendInput(uint nInputs, [In] INPUT[] pInputs, int cbSize);

    public const uint INPUT_MOUSE = 0, INPUT_KEYBOARD = 1;
    public const uint MOUSEEVENTF_MOVE = 0x0001, MOUSEEVENTF_LEFTDOWN = 0x0002, MOUSEEVENTF_LEFTUP = 0x0004,
                      MOUSEEVENTF_RIGHTDOWN = 0x0008, MOUSEEVENTF_RIGHTUP = 0x0010, MOUSEEVENTF_WHEEL = 0x0800;
    public const uint KEYEVENTF_KEYUP = 0x0002;
    public const ushort XINPUT_A = 0x1000, XINPUT_B = 0x2000, XINPUT_X = 0x4000,
                        XINPUT_BACK = 0x0020, XINPUT_START = 0x0010;
}

public sealed class XInputDesktopMapper
{
    private readonly Func<bool> _gameInFront;      // from your game detector
    private double _fracX, _fracY, _fracWheel;
    private ushort _prevButtons;
    public bool Enabled { get; set; } = true;

    public XInputDesktopMapper(Func<bool> gameInFront) => _gameInFront = gameInFront;

    public async Task RunAsync(CancellationToken ct)
    {
        var sw = Stopwatch.StartNew();
        double last = 0;
        using var timer = new PeriodicTimer(TimeSpan.FromMilliseconds(8));   // ~120 Hz
        while (await timer.WaitForNextTickAsync(ct))
        {
            var now = sw.Elapsed.TotalSeconds; var dt = now - last; last = now;
            if (Native.XInputGetState(0, out var st) != 0) { _prevButtons = 0; continue; } // not connected
            var pad = st.Gamepad;

            // Back+Start toggles the mapper even while disabled
            bool combo = (pad.wButtons & (Native.XINPUT_BACK | Native.XINPUT_START)) == (Native.XINPUT_BACK | Native.XINPUT_START);
            bool comboBefore = (_prevButtons & (Native.XINPUT_BACK | Native.XINPUT_START)) == (Native.XINPUT_BACK | Native.XINPUT_START);
            if (combo && !comboBefore) Enabled = !Enabled;

            if (!Enabled || _gameInFront()) { ReleaseHeld(pad.wButtons); _prevButtons = pad.wButtons; continue; }

            var (mx, my) = Stick(pad.sThumbLX, pad.sThumbLY, deadzone: 0.12, curve: 2.2);
            _fracX += mx * 1800 * dt; _fracY += -my * 1800 * dt;
            int dx = (int)_fracX, dy = (int)_fracY; _fracX -= dx; _fracY -= dy;
            if (dx != 0 || dy != 0) Mouse(Native.MOUSEEVENTF_MOVE, dx, dy, 0);

            var (_, sy) = Stick(pad.sThumbRX, pad.sThumbRY, deadzone: 0.15, curve: 1.6);
            _fracWheel += sy * 18 * 120 * dt;                                   // 120 = one notch
            int wheel = (int)_fracWheel; _fracWheel -= wheel;
            if (wheel != 0) Mouse(Native.MOUSEEVENTF_WHEEL, 0, 0, wheel);

            Edge(pad.wButtons, Native.XINPUT_A, Native.MOUSEEVENTF_LEFTDOWN, Native.MOUSEEVENTF_LEFTUP);
            Edge(pad.wButtons, Native.XINPUT_B, Native.MOUSEEVENTF_RIGHTDOWN, Native.MOUSEEVENTF_RIGHTUP);
            if (Pressed(pad.wButtons, Native.XINPUT_X)) Key(0x1B);              // Escape
            _prevButtons = pad.wButtons;
        }
    }

    private static (double x, double y) Stick(short rx, short ry, double deadzone, double curve)
    {
        double x = Math.Max(-1, rx / 32767.0), y = Math.Max(-1, ry / 32767.0);
        double m = Math.Sqrt(x * x + y * y);
        if (m < deadzone) return (0, 0);
        double scaled = Math.Min(1, (m - deadzone) / (1 - deadzone));
        double shaped = Math.Pow(scaled, curve);
        return (x / m * shaped, y / m * shaped);
    }

    private bool Pressed(ushort now, ushort mask) => (now & mask) != 0 && (_prevButtons & mask) == 0;
    private void Edge(ushort now, ushort mask, uint down, uint up)
    {
        if ((now & mask) != 0 && (_prevButtons & mask) == 0) Mouse(down, 0, 0, 0);
        if ((now & mask) == 0 && (_prevButtons & mask) != 0) Mouse(up, 0, 0, 0);
    }
    private void ReleaseHeld(ushort now)
    {   // never leave a mouse button stuck down when switching off
        if ((_prevButtons & Native.XINPUT_A) != 0) Mouse(Native.MOUSEEVENTF_LEFTUP, 0, 0, 0);
        if ((_prevButtons & Native.XINPUT_B) != 0) Mouse(Native.MOUSEEVENTF_RIGHTUP, 0, 0, 0);
    }

    private static void Mouse(uint flags, int dx, int dy, int data)
    {
        var input = new Native.INPUT { type = Native.INPUT_MOUSE };
        input.u.mi = new Native.MOUSEINPUT { dx = dx, dy = dy, dwFlags = flags, mouseData = unchecked((uint)data) };
        Native.SendInput(1, [input], Marshal.SizeOf<Native.INPUT>());
    }
    private static void Key(ushort vk)
    {
        var down = new Native.INPUT { type = Native.INPUT_KEYBOARD }; down.u.ki = new Native.KEYBDINPUT { wVk = vk };
        var up = new Native.INPUT { type = Native.INPUT_KEYBOARD }; up.u.ki = new Native.KEYBDINPUT { wVk = vk, dwFlags = Native.KEYEVENTF_KEYUP };
        Native.SendInput(2, [down, up], Marshal.SizeOf<Native.INPUT>());
    }
}
```

Steps around the code:
1. **Game check** `_gameInFront`: foreground process is in the known-games list, or the foreground window covers the monitor (fullscreen) and is not a browser/video player. Err on "off".
2. **UIPI:** `SendInput` cannot drive elevated windows from a non-elevated app. Show "Can't control admin windows" rather than running the whole app as admin.
3. **Secure desktop** (UAC prompts, lock screen) ignores injected input; expected.
4. **Battery:** 120 Hz polling of XInput is cheap, but drop to 10 Hz when no controller is connected (`XInputGetState` returns `ERROR_DEVICE_NOT_CONNECTED` = 1167).
5. **On-screen keyboard:** launch `osk.exe` or the touch keyboard for text entry (Y button).
6. **Tray toggle + Back+Start chord** so users are never stuck with a hijacked mouse.
7. **Accessibility:** expose speed and curve sliders; save per profile.

What this example deliberately does not do: create a virtual controller, act inside games, or offer turbo. Those belong to a different product with a different risk profile.

## Second worked example: rebindable controls in your own browser game (TypeScript, Gamepad API)

The best remapping is the one the game provides. For a web game (Phaser, three.js or plain canvas, see [[Browser Games with Phaser 4 and HTML5 Canvas]]), add an action map with a remap screen.

Not run — check before use.

```ts
// input-map.ts - action-based input with keyboard + gamepad rebinding and persistence
type Action = "jump" | "attack" | "dash" | "pause" | "moveX" | "moveY";
type Binding =
  | { kind: "key"; code: string }
  | { kind: "button"; index: number }
  | { kind: "axis"; index: number; invert?: boolean };

const DEFAULTS: Record<Action, Binding[]> = {
  jump:   [{ kind: "key", code: "Space" }, { kind: "button", index: 0 }],   // A / Cross (standard mapping)
  attack: [{ kind: "key", code: "KeyJ" },  { kind: "button", index: 2 }],   // X / Square
  dash:   [{ kind: "key", code: "KeyK" },  { kind: "button", index: 5 }],   // RB / R1
  pause:  [{ kind: "key", code: "Escape" },{ kind: "button", index: 9 }],   // Start / Options
  moveX:  [{ kind: "axis", index: 0 }],
  moveY:  [{ kind: "axis", index: 1 }],
};

const STORE_KEY = "input-map-v1";
let map: Record<Action, Binding[]> = load();
const keysDown = new Set<string>();
addEventListener("keydown", e => keysDown.add(e.code));
addEventListener("keyup", e => keysDown.delete(e.code));

function load(): Record<Action, Binding[]> {
  try { const raw = localStorage.getItem(STORE_KEY); if (raw) return { ...DEFAULTS, ...JSON.parse(raw) }; }
  catch { /* storage blocked: use defaults */ }
  return structuredClone(DEFAULTS);
}
function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(map)); } catch { /* ignore */ } }

function pad(): Gamepad | null {
  for (const g of navigator.getGamepads()) if (g && g.connected && g.mapping === "standard") return g;
  for (const g of navigator.getGamepads()) if (g && g.connected) return g;   // non-standard: still usable after remap
  return null;
}

const DZ = 0.15;
export function axis(action: "moveX" | "moveY"): number {
  const g = pad(); let v = 0;
  for (const b of map[action]) if (b.kind === "axis" && g) {
    const raw = g.axes[b.index] ?? 0; const val = b.invert ? -raw : raw;
    if (Math.abs(val) > Math.abs(v)) v = val;
  }
  if (Math.abs(v) < DZ) v = 0;
  // keyboard fallback for movement
  if (action === "moveX") v += (keysDown.has("KeyD") ? 1 : 0) - (keysDown.has("KeyA") ? 1 : 0);
  if (action === "moveY") v += (keysDown.has("KeyS") ? 1 : 0) - (keysDown.has("KeyW") ? 1 : 0);
  return Math.max(-1, Math.min(1, v));
}

export function pressed(action: Exclude<Action, "moveX" | "moveY">): boolean {
  const g = pad();
  return map[action].some(b =>
    (b.kind === "key" && keysDown.has(b.code)) ||
    (b.kind === "button" && !!g?.buttons[b.index]?.pressed));
}

// Remap flow: wait for the next button or key, reject conflicts, persist.
export function captureNext(action: Action, timeoutMs = 5000): Promise<Binding | null> {
  return new Promise(resolve => {
    const start = performance.now();
    const before = pad()?.buttons.map(b => b.pressed) ?? [];
    const onKey = (e: KeyboardEvent) => { e.preventDefault(); done({ kind: "key", code: e.code }); };
    addEventListener("keydown", onKey, { once: true });
    const poll = () => {
      const g = pad();
      if (g) for (let i = 0; i < g.buttons.length; i++)
        if (g.buttons[i].pressed && !before[i]) return done({ kind: "button", index: i });
      if (performance.now() - start > timeoutMs) return done(null);
      requestAnimationFrame(poll);
    };
    const done = (b: Binding | null) => { removeEventListener("keydown", onKey); resolve(b); };
    requestAnimationFrame(poll);
  });
}

export function rebind(action: Action, b: Binding) {
  // swap if another action already uses this binding, so nothing is left unbound
  for (const [other, list] of Object.entries(map) as [Action, Binding[]][]) {
    const i = list.findIndex(x => JSON.stringify(x) === JSON.stringify(b));
    if (i >= 0 && other !== action) list.splice(i, 1, ...map[action].filter(x => x.kind === b.kind));
  }
  map[action] = [...map[action].filter(x => x.kind !== b.kind), b];
  save();
}
export function resetDefaults() { map = structuredClone(DEFAULTS); save(); }
```

UI rules for the remap screen (from [[Game Input and Readability]] and [[Game Accessibility Implementation in Godot, Unity and Unreal]]):
- Show **button glyphs** for the detected controller family (Xbox/PlayStation/Switch/generic) using `Gamepad.id` hints; fall back to "Button 3".
- Let every action be rebound, including on keyboard; show conflicts and swap rather than leave an action unbound.
- Offer hold vs toggle for sprint/aim, and a stick deadzone slider.
- Browsers expose gamepads only after the first button press on the page (privacy); say "Press any button to connect".
- `mapping === "standard"` gives known indices (0 = bottom face button, 9 = Start). Non-standard pads need the remap screen anyway.

The same model ports directly to Godot's `InputMap` (`InputMap.action_erase_events` + `action_add_event`, saved to `user://`) and Unity's Input System (`PerformInteractiveRebinding()` + `SaveBindingOverridesAsJson()`).

---

## Linux and Steam Deck: uinput
On Linux you can create a virtual gamepad from user space with **uinput**, no driver to ship. Typical tools: Steam Input itself, InputPlumber (handheld PCs), `evdev`/`python-evdev`, `libevdev`.

Not run — check before use.

```python
# virtual_pad.py - creates a virtual Xbox-like pad and mirrors a physical one with a swapped A/B (python-evdev)
# Needs: pip install evdev; user in a group with write access to /dev/uinput (udev rule), or run as root for testing.
import evdev
from evdev import ecodes as e, UInput, AbsInfo

src = next(d for d in map(evdev.InputDevice, evdev.list_devices()) if "Controller" in d.name)
caps = {
    e.EV_KEY: [e.BTN_SOUTH, e.BTN_EAST, e.BTN_NORTH, e.BTN_WEST, e.BTN_TL, e.BTN_TR,
               e.BTN_SELECT, e.BTN_START, e.BTN_MODE, e.BTN_THUMBL, e.BTN_THUMBR],
    e.EV_ABS: [(a, AbsInfo(0, -32768, 32767, 16, 128, 0)) for a in (e.ABS_X, e.ABS_Y, e.ABS_RX, e.ABS_RY)]
              + [(a, AbsInfo(0, 0, 255, 0, 0, 0)) for a in (e.ABS_Z, e.ABS_RZ)]
              + [(a, AbsInfo(0, -1, 1, 0, 0, 0)) for a in (e.ABS_HAT0X, e.ABS_HAT0Y)],
}
SWAP = {e.BTN_SOUTH: e.BTN_EAST, e.BTN_EAST: e.BTN_SOUTH}

with UInput(caps, name="Remapped Pad", vendor=0x045E, product=0x028E, version=0x110) as ui:
    src.grab()                       # exclusive: games stop seeing the physical pad (Linux's HidHide equivalent)
    try:
        for ev in src.read_loop():
            if ev.type == e.EV_KEY:
                ui.write(e.EV_KEY, SWAP.get(ev.code, ev.code), ev.value)
            elif ev.type in (e.EV_ABS, e.EV_SYN):
                ui.write(ev.type, ev.code, ev.value)
    finally:
        src.ungrab()
```

Notes: `grab()` is the clean way to hide the physical device; always `ungrab` on exit. Using a Microsoft vendor/product ID makes games treat it as an Xbox pad; some anti-cheats on Linux (Proton) may react to virtual devices (**unverified**). On Steam Deck, prefer a Decky plugin that writes Steam Input layouts or works with Steam rather than fighting it ([[Linux and Steam Deck Display and Colour Control]]).

## Steam Input: helping users instead of replacing it
- Steam Input applies per-game layouts for Steam games and for non-Steam shortcuts launched through Steam (add a shortcut to `shortcuts.vdf` only with consent; see [[Steam Tools Build Guide]]).
- Configs are stored under the Steam folder (`steamapps/common/Steam Controller Configs/<accountid>/config/<appid>/`, **unverified** exact layout in 2026); there is no public API to set them from another app. Editing VDF files while Steam runs is fragile; prefer generating a guide ("Open Steam → Controller → Edit layout → …") or a link to a community layout.
- For your *own* game on Steam, use Steamworks `ISteamInput` with action sets ([[Steamworks Integration - Achievements, Stats, Leaderboards, Rich Presence and Cloud]]).

## Firmware profiles
Pro controllers (Xbox Elite Series 2, DualSense Edge, many third-party pads) store remaps on the device. A companion app can switch or edit them only via the vendor's documented SDK or app; reverse-engineering HID feature reports to write firmware settings risks bricking devices and may breach terms. Usually the right feature is: detect the controller, explain which official app to use, and offer per-game *reminders* ("Switch to profile 2 for this game").

## Decision guide

| If the user wants… | Build… |
|---|---|
| Controller to work on the desktop/browser/couch PC | Desktop mapper (worked example 1), auto-off in games |
| Remap buttons in a Steam game | Steam Input guide or shared layout link |
| Remap buttons in a non-Steam game | Add the game to Steam as a shortcut; or firmware profile |
| Use a PlayStation/Switch pad in an XInput-only game | Steam Input; DS4Windows-style virtual pads only for offline games, with the driver risks explained |
| Accessibility layouts (one-handed, hold-to-toggle) | Steam Input or firmware; in your own game, an action map with toggles |
| Turbo/macros for a single-player grind | Only in single-player, clearly labelled, auto-disabled in a block list of online games; many products skip it entirely |
| Keyboard/mouse as controller in competitive games | Refuse |
| Linux/Deck remapping | uinput + `grab()`, or Steam Input |

## What great looks like (acceptance bar)
- [ ] Default behaviour in games is pass-through; nothing is injected while a known game is in front.
- [ ] A visible toggle (tray + controller chord) and a status indicator; mapping never "sticks" a button down.
- [ ] No bundled unmaintained kernel drivers; if any driver is used, uninstall removes it and HidHide-style hiding is reset.
- [ ] No turbo/macro/anti-recoil features in competitive contexts; FAQ explains refusals.
- [ ] Radial deadzone + curve with tests; sub-pixel accumulation.
- [ ] Profiles per app with a Default; import/export.
- [ ] Glyphs match the controller family; text fallbacks exist.
- [ ] Works when the controller disconnects/reconnects and when Bluetooth sleeps.

## Common AI mistakes on controller tools

| Mistake | Why it is wrong | Do instead |
|---|---|---|
| "Install ViGEmBus and create a virtual Xbox 360 pad" as the default | Retired driver, kernel install, anti-cheat risk | Desktop mode, Steam Input, firmware |
| Shipping HidHide without an un-hide path | Controllers vanish system-wide | Don't ship it, or provide a guaranteed restore |
| Per-axis deadzones | Diagonals snap | Radial deadzone |
| Injecting `SendInput` into the game window | Many games ignore injected input; anti-cheats flag it | Desktop only |
| Adding turbo/anti-recoil "for accessibility" in shooters | It is the classic cheat feature | Real accessibility remaps without automation |
| Running the app elevated to control admin windows | Bigger attack surface | Accept UIPI limits |
| Reading the Gamepad API before a user gesture | Browsers hide pads until a button press | "Press any button" prompt |
| Hard-coding button indices for non-standard pads | Wrong buttons | Remap screen; `mapping === "standard"` check |
| Editing Steam's controller VDF files while Steam runs | Overwritten or corrupted | Guides or Steamworks for your own game |

## Pitfalls
- **Double input.** Physical and virtual pads both visible → characters move twice. Fix: don't create virtual pads; on Linux `grab()`.
- **Xbox Game Bar and Steam Big Picture fighting for the Guide button.** Fix: never bind the Guide/Home button by default.
- **Bluetooth Xbox controllers in XInput.** They appear normally, but trigger rumble and some features differ. Test wired and Bluetooth.
- **Polling too slowly.** 30 Hz feels laggy for mouse mode. 100–125 Hz is fine.
- **Sleep/resume.** XInput handles reconnect; SDL needs device-added events; re-enumerate after resume.
- **Multiple controllers.** Map only player 1 in desktop mode, or the user's chosen one.

## Checklist
- [ ] Route chosen per feature from the decision guide.
- [ ] Game detection gate in front of every output path.
- [ ] Toggle chord + tray toggle + status icon.
- [ ] Normaliser unit tests (deadzone, curve, accumulation).
- [ ] Profile storage with defaults and import/export.
- [ ] Uninstall leaves the system as it was.
- [ ] Anti-cheat block list and FAQ.

## Quick reference

| Item | Value |
|---|---|
| XInput DLL | `xinput1_4.dll` (Windows 8+) |
| XInput not connected | `ERROR_DEVICE_NOT_CONNECTED` (1167) |
| XInput stick range | −32768 … 32767; triggers 0 … 255 |
| XInput default deadzones | Left 7849, right 8689, trigger 30 (SDK constants) |
| Gamepad API standard mapping | 0 A/Cross, 1 B/Circle, 2 X/Square, 3 Y/Triangle, 4 LB, 5 RB, 6 LT, 7 RT, 8 Back, 9 Start, 10 LS, 11 RS, 12–15 D-pad, 16 Home |
| Wheel notch | 120 (`WHEEL_DELTA`) |
| ViGEmBus final release | v1.22.0, 2023-11-02 (archived) |
| Linux virtual input | `/dev/uinput`, `EVIOCGRAB` via `grab()` |

## FAQ
- **Is DS4Windows-style remapping safe for online games?** It uses a virtual pad driver; many games are fine, some anti-cheats block or flag it, and the driver is unmaintained. Users take that risk knowingly; a product should not make it the default.
- **Can I build a remapper without any driver on Windows?** For the desktop, yes (`SendInput`). For games, effectively no; use Steam Input or firmware.
- **Does Steam Input get people banned?** Steam Input is Valve's official layer and is widely used; no general bans are known. Macros inside Steam Input in competitive games are still against those games' rules.
- **What about the Xbox Accessories app?** It remaps Xbox controllers in firmware/at the OS layer for Xbox controllers; point users there.
- **Can I support gyro aiming?** Through Steam Input, yes. In your own game, SDL3 exposes gyro for DualSense/Switch Pro.
- **How do I hide the physical controller without HidHide?** On Windows there is no supported user-mode way; on Linux use `grab()`.
- **Is keyboard-to-controller allowed?** In single-player, yes. In competitive games it is usually banned because it gives mouse precision with controller aim assist.
- **Should my game's remap screen save to the cloud?** Save locally first; sync through the platform's cloud save if available ([[Steamworks Integration - Achievements, Stats, Leaderboards, Rich Presence and Cloud]]).

## Unverified / changes fast
- VirtualPad (ViGEm successor) licence and availability; HidHide maintenance status in 2026.
- GameInput packaging/redistributable details on PC in 2026.
- Whether `InputInjector` gamepad injection is visible to XInput games.
- Steam Input config file location and format.
- Per-game anti-cheat stance on virtual pads, gyro and Steam Input macros.
- Current C# bindings for SDL3.

## Real-world references
- Projects to study (check licences): SDL3 (zlib), `gamecontrollerdb` (zlib), DS4Windows forks (GPL-3.0; study only for a closed product), InputPlumber (GPL), `python-evdev` (BSD). See [[Reference Repos - Gaming Utilities and Hardware Tools]].
- Docs: Microsoft Learn XInput and GameInput references; W3C Gamepad specification; Linux kernel uinput documentation; Steamworks ISteamInput. See [[Official Documentation Directory]].
- Neighbouring: [[Input Testers - Mouse Polling Rate, Keyboard and Controller]], [[Peripheral and Hardware Suite Teardowns]], [[Game Input and Readability]].

## Sources
- docs.nefarius.at "End of Life" page and github.com/nefarius/ViGEmBus (retired, archived, final v1.22.0 2023-11-02, updater domain warning covering ViGEmBus and HidHide; via search summary 2026-12-01).
- github.com/Ryochan7/DS4Windows discussion #3124 (successor described as proprietary; community comment, treat with caution; 2026-12-01).
- W3C Gamepad standard mapping, XInput constants, uinput behaviour: from memory, not re-fetched (2026-12-01).

## Related
- [[Gaming Utility Apps MOC]] · [[Input Testers - Mouse Polling Rate, Keyboard and Controller]] · [[Hotkeys, Audio, Input and RGB]]
- [[Anti-Cheat Compatibility Checklist]] · [[Game Detection and Per-Game Profiles]] · [[Per-Game Profile Data Model and UI]]
- [[Steam Tools Build Guide]] · [[Linux and Steam Deck Display and Colour Control]] · [[Game Accessibility Implementation in Godot, Unity and Unreal]]
- [[Game State Integration and Official Game Data APIs - CS2, Dota 2, League and More]]
