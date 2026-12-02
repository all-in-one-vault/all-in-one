---
created: 2026-12-01
updated: 2026-12-01
tags: [gaming-utility, input, mouse, keyboard, controller, raw-input, xinput, gameinput]
source: claude-chat
cssclasses: [sec-gaming]
type: guide
summary: "Build input testers gamers trust: measured mouse polling rate and report-interval jitter with Raw Input (incl. 4,000–8,000 Hz mice via GetRawInputBuffer), per-device identification, keyboard rollover, ghosting and key-chatter detection from scan codes, controller deadzone, drift and trigger tests with XInput, Windows.Gaming.Input and GameInput, what software cannot measure (click-to-photon), anti-cheat-safe rules, and a browser version using pointerrawupdate and the Gamepad API."
use-when: ["building a mouse polling rate tester or a 'check my new mouse' feature", "detecting keyboard key chatter, ghosting or rollover limits", "showing controller stick drift and choosing deadzones", "adding an input diagnostics page to a peripheral or gaming utility", "making a web-based input tester"]
stack: [csharp, dotnet, win32, raw-input, xinput, gameinput, typescript, web]
level: intermediate
verified: 2026-12-01
---

# Input Testers - Mouse Polling Rate, Keyboard and Controller

> [!summary] TL;DR
> - Windows has **no API to read or set a mouse's configured polling rate**, but you can **measure** it: count Raw Input reports per second while the mouse moves, and look at the spread of intervals between reports. Above ~2,000 Hz, read reports in batches with **`GetRawInputBuffer`**, or the message loop becomes the bottleneck and the measured rate drops.
> - Keyboards: test with **scan codes from Raw Input** (layout-independent), show every key currently held (rollover/ghosting), and flag **chatter** (a second press of the same key within ~30 ms of release) — the classic failing-switch symptom.
> - Controllers: draw raw stick positions, measure **resting drift** over 5 s, sweep for **outer range** and **circularity**, test triggers end to end, and suggest deadzones. XInput covers Xbox-style pads; PlayStation and others need **Windows.Gaming.Input**, **GameInput** (Microsoft.GameInput NuGet; redistributable must ship with your app), or **SDL3**.
> - Software **cannot** measure click-to-photon latency; that needs a photodiode device (e.g. NVIDIA Reflex Latency Analyzer, LDAT). Do not claim "input lag" numbers you cannot measure.
> - Testers only read input **while their own window is focused**. No background low-level hooks, no input injection, no running during online matches ([[Anti-Cheat Compatibility Checklist]]).

## Use this note when
- You are adding a "Test your mouse / keyboard / controller" page to a gaming utility, a peripheral companion app, or a standalone tester.
- Wrong note? Global hotkeys and reading a controller for your own shortcuts are in [[Hotkeys, Audio, Input and RGB]]. Peripheral suites (DPI, RGB, macros on the device) are discussed in [[Peripheral and Hardware Suite Teardowns]]. Input in your own game engine is in game-engine notes, not here.

Part of [[Gaming Utility Apps MOC]].

---

## What each tester measures (and what it cannot)

| Device | Can measure in software | Cannot measure in software |
|---|---|---|
| Mouse | Report rate (Hz), interval jitter, missed/duplicate-looking reports, counts per inch of motion (with a ruler test), button bounce/double-click faults, side buttons, wheel steps, angle snapping (by drawing) | Configured polling rate setting, sensor latency, click latency to screen, true DPI without a physical distance |
| Keyboard | Rollover (keys held at once), ghosting, chatter, stuck keys, scan codes, Fn-layer keys that send codes | Actuation point, analog travel (unless the keyboard exposes an HID analog interface or SDK), switch latency |
| Controller | Stick position, drift at rest, outer range, circularity, trigger range, button bounce, update rate (approx.), rumble works, gyro (some APIs) | Wireless latency end to end, battery health detail (beyond what the API exposes) |

Put the "cannot" column in your help page. It earns trust and stops arguments in reviews.

---

## Mouse polling rate with Raw Input

### Why Raw Input
- `WM_MOUSEMOVE` is coalesced and ballistics-processed (pointer acceleration); its rate tells you nothing about the mouse.
- `WM_INPUT` (Raw Input) delivers one record per **HID report**, with relative motion straight from the device and a device handle, so you can separate two mice.

### Method
1. Register for mouse raw input for **your window only** (no `RIDEV_INPUTSINK`), so input is only read while the tester is focused.
2. Ask the user to move the mouse in fast circles for 3–5 s.
3. For each report, take a high-resolution timestamp. With high rates, process reports in batches with `GetRawInputBuffer` during `WM_INPUT` and stamp each one; batched reports from one call share an arrival time, so derive the rate from **count per window**, and treat interval statistics as approximate.
4. Ignore windows where the mouse was still (no reports means no movement, not a low polling rate).
5. Report: **median rate over 250 ms windows**, the max sustained rate, and the share of windows under 90 % of the detected tier (125, 250, 500, 1,000, 2,000, 4,000, 8,000 Hz).

### Code: WinForms mouse polling-rate tester (C#)

Not run — check before use. .NET 10 WinForms, x64. Uses `GetRawInputData` per message, which is fine up to ~1,000–2,000 Hz on most PCs; the batched variant follows.

```csharp
// PollingRateForm.cs
using System.Diagnostics;
using System.Runtime.InteropServices;

public sealed class PollingRateForm : Form
{
    private const int WM_INPUT = 0x00FF;
    private const uint RID_INPUT = 0x10000003;
    private const uint RIM_TYPEMOUSE = 0;
    private const uint RIDI_DEVICENAME = 0x20000007;

    [StructLayout(LayoutKind.Sequential)]
    private struct RAWINPUTDEVICE { public ushort usUsagePage, usUsage; public uint dwFlags; public IntPtr hwndTarget; }

    [StructLayout(LayoutKind.Sequential)]
    private struct RAWINPUTHEADER { public uint dwType, dwSize; public IntPtr hDevice, wParam; }

    [StructLayout(LayoutKind.Sequential)]
    private struct RAWMOUSE
    {
        public ushort usFlags;
        public ushort usButtonFlags;   // union with ulButtons: low word flags, high word data
        public ushort usButtonData;
        public uint ulRawButtons;
        public int lLastX, lLastY;
        public uint ulExtraInformation;
    }

    [DllImport("user32.dll", SetLastError = true)]
    private static extern bool RegisterRawInputDevices(RAWINPUTDEVICE[] devices, uint count, uint size);
    [DllImport("user32.dll")]
    private static extern uint GetRawInputData(IntPtr hRawInput, uint command, IntPtr data, ref uint size, uint headerSize);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    private static extern uint GetRawInputDeviceInfo(IntPtr hDevice, uint command, char[]? data, ref uint size);

    private readonly Dictionary<IntPtr, DeviceStats> _devices = new();
    private readonly Label _readout = new() { Dock = DockStyle.Fill, Font = new Font("Segoe UI", 14), TextAlign = ContentAlignment.MiddleCenter };
    private readonly System.Windows.Forms.Timer _uiTimer = new() { Interval = 250 };
    private IntPtr _buffer = Marshal.AllocHGlobal(1024);

    public PollingRateForm()
    {
        Text = "Mouse polling rate tester — move the mouse in fast circles";
        ClientSize = new Size(720, 300);
        Controls.Add(_readout);
        _uiTimer.Tick += (_, _) => Render();
        _uiTimer.Start();
    }

    protected override void OnHandleCreated(EventArgs e)
    {
        base.OnHandleCreated(e);
        var rid = new[] { new RAWINPUTDEVICE { usUsagePage = 0x01, usUsage = 0x02, dwFlags = 0, hwndTarget = Handle } };
        if (!RegisterRawInputDevices(rid, 1, (uint)Marshal.SizeOf<RAWINPUTDEVICE>()))
            throw new System.ComponentModel.Win32Exception();
    }

    protected override void WndProc(ref Message m)
    {
        if (m.Msg == WM_INPUT)
        {
            long now = Stopwatch.GetTimestamp();
            uint size = 1024;
            uint headerSize = (uint)Marshal.SizeOf<RAWINPUTHEADER>();
            if (GetRawInputData(m.LParam, RID_INPUT, _buffer, ref size, headerSize) != unchecked((uint)-1))
            {
                var header = Marshal.PtrToStructure<RAWINPUTHEADER>(_buffer);
                if (header.dwType == RIM_TYPEMOUSE)
                {
                    var mouse = Marshal.PtrToStructure<RAWMOUSE>(_buffer + (int)headerSize);
                    if (mouse.lLastX != 0 || mouse.lLastY != 0)
                    {
                        if (!_devices.TryGetValue(header.hDevice, out var stats))
                            _devices[header.hDevice] = stats = new DeviceStats(DeviceName(header.hDevice));
                        stats.Add(now);
                    }
                }
            }
        }
        base.WndProc(ref m);
    }

    private static string DeviceName(IntPtr hDevice)
    {
        uint size = 0;
        GetRawInputDeviceInfo(hDevice, RIDI_DEVICENAME, null, ref size);
        var chars = new char[size];
        GetRawInputDeviceInfo(hDevice, RIDI_DEVICENAME, chars, ref size);
        string path = new string(chars).TrimEnd('\0');
        // \\?\HID#VID_046D&PID_C547&MI_01... -> "VID_046D PID_C547"
        var vid = System.Text.RegularExpressions.Regex.Match(path, "VID_([0-9A-F]{4})", System.Text.RegularExpressions.RegexOptions.IgnoreCase);
        var pid = System.Text.RegularExpressions.Regex.Match(path, "PID_([0-9A-F]{4})", System.Text.RegularExpressions.RegexOptions.IgnoreCase);
        return vid.Success && pid.Success ? $"VID {vid.Groups[1].Value} PID {pid.Groups[1].Value}" : "Unknown device";
    }

    private void Render()
    {
        if (_devices.Count == 0) { _readout.Text = "Move the mouse…"; return; }
        _readout.Text = string.Join(Environment.NewLine, _devices.Values.Select(d => d.Summary()));
    }

    protected override void OnFormClosed(FormClosedEventArgs e)
    {
        Marshal.FreeHGlobal(_buffer);
        _buffer = IntPtr.Zero;
        base.OnFormClosed(e);
    }
}

public sealed class DeviceStats(string name)
{
    private static readonly int[] Tiers = [125, 250, 500, 1000, 2000, 4000, 8000];
    private readonly Queue<long> _stamps = new();
    private readonly List<double> _windowRates = new();   // rates of recent 250 ms windows with motion
    private long _windowStart;
    private int _windowCount;

    public void Add(long stamp)
    {
        if (_windowStart == 0) _windowStart = stamp;
        _windowCount++;
        double elapsed = (stamp - _windowStart) / (double)Stopwatch.Frequency;
        if (elapsed >= 0.25)
        {
            double rate = _windowCount / elapsed;
            // A window that included a pause is not a polling measurement: skip it.
            if (_windowCount > 10) _windowRates.Add(rate);
            if (_windowRates.Count > 40) _windowRates.RemoveAt(0); // ~10 s history
            _windowStart = stamp;
            _windowCount = 0;
        }
    }

    public string Summary()
    {
        if (_windowRates.Count < 4) return $"{name}: measuring…";
        var sorted = _windowRates.Order().ToArray();
        double median = sorted[sorted.Length / 2];
        double p90 = sorted[(int)(sorted.Length * 0.9)];
        int tier = Tiers.MinBy(t => Math.Abs(t - p90));
        double stableShare = sorted.Count(r => r >= tier * 0.9) / (double)sorted.Length;
        return $"{name}: ~{median:0} Hz median, {p90:0} Hz peak → {tier} Hz class, {stableShare:P0} of windows at full rate";
    }
}
```

**Why "p90 → tier":** users move unevenly, so median under-reports. The near-peak sustained rate matched to the nearest standard tier is what reviewers quote; the "share at full rate" shows whether the PC or wireless link keeps up.

### High rates (4,000–8,000 Hz): batch reads

At 8,000 Hz the window receives 8,000 messages a second; per-message `GetRawInputData` plus WinForms dispatch can miss deadlines and the counter shows ~3,000–5,000 Hz even though the mouse is fine. Use `GetRawInputBuffer` on a **dedicated message-only window on its own thread**.

Not run — check before use. Core loop (x64 layout; on 32-bit processes running on 64-bit Windows the RAWINPUT alignment differs — build x64 only):

```csharp
[DllImport("user32.dll")]
private static extern uint GetRawInputBuffer(IntPtr pData, ref uint pcbSize, uint cbSizeHeader);

private void DrainRawInputBuffer(IntPtr buffer, uint bufferBytes)
{
    uint headerSize = (uint)Marshal.SizeOf<RAWINPUTHEADER>();
    while (true)
    {
        uint size = bufferBytes;
        uint count = GetRawInputBuffer(buffer, ref size, headerSize);
        if (count == 0 || count == unchecked((uint)-1)) break;
        long now = Stopwatch.GetTimestamp();
        IntPtr p = buffer;
        for (uint i = 0; i < count; i++)
        {
            var header = Marshal.PtrToStructure<RAWINPUTHEADER>(p);
            if (header.dwType == RIM_TYPEMOUSE) Record(header.hDevice, now); // same stamp for the batch
            // NEXTRAWINPUTBLOCK: advance by dwSize aligned to pointer size
            p += (int)((header.dwSize + (uint)IntPtr.Size - 1) & ~((uint)IntPtr.Size - 1));
        }
    }
}
```

Call it when `WM_INPUT` arrives (and use `MsgWaitForMultipleObjects` / `PeekMessage` with `QS_RAWINPUT` in the thread's loop). Count reports per 250 ms window as before. Even with batching, a busy system can cap measured rates; show "Your PC or USB port may limit 8,000 Hz" when the rate sits at a lower plateau, and suggest a rear USB port directly on the motherboard.

### Other mouse tests worth adding
| Test | How |
|---|---|
| Double-click fault | Count `RI_MOUSE_LEFT_BUTTON_DOWN` pairs < 40 ms apart without a deliberate double-click prompt → switch bounce |
| Side buttons and wheel | Show `RI_MOUSE_BUTTON_4/5_DOWN`, `RI_MOUSE_WHEEL` with signed `usButtonData` / 120 per notch; horizontal wheel `RI_MOUSE_HWHEEL` |
| Effective CPI | User drags exactly 10 cm along an on-screen ruler (or a physical one): CPI = counts / 3.937 in |
| Angle snapping | User draws slow diagonal lines; plot raw deltas; snapped sensors show stair-steps |
| Lift-off | Not measurable in software reliably; skip |

---

## Keyboard: rollover, ghosting and chatter

Use Raw Input keyboard (`usUsagePage 0x01`, `usUsage 0x06`). Each report has `MakeCode` (scan code), `Flags` (`RI_KEY_BREAK` = 1 for release, `RI_KEY_E0` = 2, `RI_KEY_E1` = 4) and `VKey`. Build the key identity from **scan code + E0/E1 flags**, so the test works on any layout (AZERTY, Dvorak) and distinguishes left/right modifiers and numpad keys.

Not run — check before use. Processing logic (plug into the same `WndProc` pattern as the mouse tester):

```csharp
[StructLayout(LayoutKind.Sequential)]
struct RAWKEYBOARD { public ushort MakeCode, Flags, Reserved, VKey; public uint Message, ExtraInformation; }

public sealed class KeyboardTester
{
    private const ushort RI_KEY_BREAK = 1, RI_KEY_E0 = 2, RI_KEY_E1 = 4;
    private readonly Dictionary<int, long> _down = new();        // key id -> press time
    private readonly Dictionary<int, long> _lastRelease = new();
    public int MaxSimultaneous { get; private set; }
    public List<string> ChatterEvents { get; } = new();
    public HashSet<int> EverPressed { get; } = new();

    public static int KeyId(RAWKEYBOARD k) =>
        k.MakeCode | ((k.Flags & RI_KEY_E0) != 0 ? 0xE000 : 0) | ((k.Flags & RI_KEY_E1) != 0 ? 0xE100 : 0);

    public void OnReport(RAWKEYBOARD k, long stamp)
    {
        if (k.MakeCode == 0 || k.MakeCode == 0xFF) return; // fake/overrun codes some drivers send
        int id = KeyId(k);
        bool release = (k.Flags & RI_KEY_BREAK) != 0;
        if (!release)
        {
            if (_down.ContainsKey(id)) return; // typematic auto-repeat: ignore
            if (_lastRelease.TryGetValue(id, out long rel))
            {
                double gapMs = (stamp - rel) * 1000.0 / Stopwatch.Frequency;
                if (gapMs < 30) ChatterEvents.Add($"Key 0x{id:X4} re-pressed {gapMs:0.0} ms after release");
            }
            _down[id] = stamp;
            EverPressed.Add(id);
            MaxSimultaneous = Math.Max(MaxSimultaneous, _down.Count);
        }
        else
        {
            _down.Remove(id);
            _lastRelease[id] = stamp;
        }
    }

    public IReadOnlyCollection<int> HeldNow => _down.Keys;
}
```

UI rules:
- Draw a **physical layout** (ANSI/ISO/JIS selectable) and light keys by scan code; show the key's label from the user's layout with `MapVirtualKeyEx`/`GetKeyNameText` so the legend matches their keycaps.
- **Rollover test**: "Hold as many keys as you can"; show `MaxSimultaneous`. USB HID boot keyboards are limited to 6 keys + modifiers in boot mode; NKRO boards report more.
- **Ghosting test**: ask for known problem combos (W+A+Shift+Space, and three keys in a square on the matrix such as Q+W+A) and highlight phantom presses — a fourth key lighting up that the user is not pressing.
- **Chatter**: flag any key with 2+ events in a session, explain "may be a worn switch; try compressed air, or a debounce setting in the keyboard's software".
- **Print Screen, Pause, and Fn keys** have odd sequences (Pause sends an E1 sequence; Fn usually sends nothing); document them.
- **Never** log or store typed text. Store only counts and key IDs for the session, cleared on close. Make this explicit; a keyboard tester is one step from a keylogger in users' minds.

---

## Controllers: deadzone, drift and triggers

### API choice

| API | Pads | Notes (2026-12) |
|---|---|---|
| XInput (`xinput1_4.dll`) | Xbox-style (incl. many third-party "XInput mode" pads) | 4 slots, 16-bit sticks (−32768..32767), 8-bit triggers; simple polling; no Guide button in the public API |
| Windows.Gaming.Input (`Gamepad`, `RawGameController`) | Xbox pads; RawGameController exposes others (axes/buttons generically) | WinRT; desktop-app background reading rules vary (**verify**) |
| GameInput (`Microsoft.GameInput` NuGet) | Xbox, many HID gamepads, keyboards, mice; haptics/motion added in 2025 updates | PC needs the **redistributable** (`GameInputRedist.msi` inside the NuGet package) installed by your setup, or `winget install Microsoft.GameInput`; NuGet listings showed versions from 3.5 to 4.1 in 2026 (**verify** current) |
| SDL3 (`SDL_Gamepad`) | Almost everything incl. DualSense/DualShock, Switch Pro, with a mapping database | Cross-platform; C# via bindings (e.g. SDL3-CS); zlib licence |
| Raw HID | Any, if you parse the vendor report | Only for a specific device family; heavy |

For a tester that must handle PlayStation and Switch pads on Windows, **SDL3 or GameInput** beats XInput. For an Xbox-only quick check, XInput is a 50-line job.

### Code: XInput drift and range test (C#)

Not run — check before use.

```csharp
// XInputTester.cs
using System.Runtime.InteropServices;

public static class XInput
{
    [StructLayout(LayoutKind.Sequential)]
    public struct XINPUT_GAMEPAD
    {
        public ushort wButtons;
        public byte bLeftTrigger, bRightTrigger;
        public short sThumbLX, sThumbLY, sThumbRX, sThumbRY;
    }

    [StructLayout(LayoutKind.Sequential)]
    public struct XINPUT_STATE { public uint dwPacketNumber; public XINPUT_GAMEPAD Gamepad; }

    [DllImport("xinput1_4.dll")]
    public static extern uint XInputGetState(uint dwUserIndex, out XINPUT_STATE pState);

    public const uint ERROR_SUCCESS = 0, ERROR_DEVICE_NOT_CONNECTED = 1167;
}

public sealed record DriftReport(double LeftMeanRadius, double LeftMaxRadius, double RightMeanRadius,
    double RightMaxRadius, int SuggestedLeftDeadzonePct, int SuggestedRightDeadzonePct);

public static class ControllerTests
{
    /// Ask the user to let go of the controller, then sample for 5 s at ~250 Hz.
    public static async Task<DriftReport?> MeasureRestingDriftAsync(uint slot, CancellationToken ct)
    {
        var left = new List<double>(); var right = new List<double>();
        using var timer = new PeriodicTimer(TimeSpan.FromMilliseconds(4));
        var end = DateTime.UtcNow.AddSeconds(5);
        while (DateTime.UtcNow < end && await timer.WaitForNextTickAsync(ct))
        {
            if (XInput.XInputGetState(slot, out var s) != XInput.ERROR_SUCCESS) return null;
            left.Add(Radius(s.Gamepad.sThumbLX, s.Gamepad.sThumbLY));
            right.Add(Radius(s.Gamepad.sThumbRX, s.Gamepad.sThumbRY));
        }
        return new DriftReport(left.Average(), left.Max(), right.Average(), right.Max(),
            Suggest(left.Max()), Suggest(right.Max()));
    }

    // Normalised 0..1 distance from centre
    public static double Radius(short x, short y)
    {
        double nx = Math.Max(-1, x / 32767.0), ny = Math.Max(-1, y / 32767.0);
        return Math.Sqrt(nx * nx + ny * ny);
    }

    // Deadzone just above the worst resting value, with 2 % margin; clamp to 3..25 %.
    private static int Suggest(double maxRest) => (int)Math.Clamp(Math.Ceiling((maxRest + 0.02) * 100), 3, 25);

    /// Outer-range sweep: user rotates each stick around its edge 3 times; returns coverage of 36 sectors at >= 0.95.
    public static double Circularity(IEnumerable<(short X, short Y)> samples)
    {
        var maxPerSector = new double[36];
        foreach (var (x, y) in samples)
        {
            double angle = Math.Atan2(y, x) * 180 / Math.PI;
            int sector = (int)(((angle + 360) % 360) / 10);
            maxPerSector[sector] = Math.Max(maxPerSector[sector], Radius(x, y));
        }
        return maxPerSector.Count(r => r >= 0.95) / 36.0;
    }
}
```

Interpretation table for the UI:

| Result | Meaning | Advice |
|---|---|---|
| Resting max radius < 5 % | Healthy | Default deadzones fine |
| 5–15 % | Mild drift | Raise in-game deadzone to the suggestion; clean the stick |
| > 15 % or wanders over time | Significant drift | Warranty/repair; hall-effect or TMR stick replacements |
| Circularity < 80 % | Stick cannot reach full range in some directions | Outer deadzone in game, or worn gate |
| Trigger max < 250/255 | Trigger does not reach full press | Some games will not register full throttle/fire |

Remember **Steam Input** may present a virtual pad and hide the physical one; tell users to close Steam or disable Steam Input for the tester if numbers look odd ([[Hotkeys, Audio, Input and RGB]] covers this).

### Update rate
XInput's `dwPacketNumber` increments when state changes; polling fast while moving a stick and counting distinct packet numbers per second approximates the update rate (wired Xbox pads often ~125–250 Hz, some third-party pads 1,000 Hz; **verify** with your hardware). With GameInput, readings carry timestamps, which give better rate estimates.

---

## Anti-cheat and privacy rules for testers

| Rule | Why |
|---|---|
| Read input only while the tester window is focused (no `RIDEV_INPUTSINK`, no `WH_KEYBOARD_LL`/`WH_MOUSE_LL`) | Background input capture is what macro tools and keyloggers do; anti-cheat and AV notice |
| Never send input (`SendInput`, virtual controllers via drivers) | Input injection = automation/cheat category |
| Close or pause the tester when a profiled online game starts | No reason to run during a match; avoids false flags |
| Store no typed text; aggregate stats only | Privacy; trust |
| No drivers (no filter drivers for "raw" access, no virtual bus drivers) | Kernel components trigger anti-cheat and SmartScreen; ViGEmBus is retired and not to be shipped (from memory, 2023 retirement) |

Full list: [[Anti-Cheat Compatibility Checklist]].

---

## What great looks like (acceptance bar)
- [ ] Mouse rate matches the mouse's configured tier on a quiet PC for 125–1,000 Hz, and the 4,000/8,000 Hz path uses batched reads with an honest "PC-limited" message.
- [ ] Results are per device (two mice, a mouse and a tablet, are not mixed).
- [ ] Keyboard view is layout-correct and scan-code based; chatter and ghosting explained in plain words.
- [ ] Controller tests give a number **and** advice (deadzone suggestion, repair hint).
- [ ] Clear "what software cannot measure" panel.
- [ ] No background capture; nothing typed is stored; works without admin.
- [ ] Results export as a short text/JSON report users can paste into support tickets or a Discord channel.

## What the best testers do (feature benchmark)

| Tool kind | What users like |
|---|---|
| Browser polling-rate testers | Instant, no install, big number + graph |
| Mouse-tester style desktop apps | Interval plots per report, x/y counts, CPI calculation |
| Keyboard testers (web and vendor) | Full layout picture, held-keys count, chatter highlighting |
| Gamepad testers (web Gamepad API sites) | Live stick circles, drift trail, button grid; works with any pad the browser sees |
| Vendor apps (peripheral suites) | Device-specific firmware data (real DPI steps, configured rate) — something generic testers cannot read |

---

## Worked example: "Check my gear" page in a gaming tray utility

1. **Entry points:** tray menu → "Test mouse / keyboard / controller"; also offered when a new HID mouse is connected (`WM_INPUT_DEVICE_CHANGE` with `RIDEV_DEVNOTIFY`).
2. **Mouse tab:** large live Hz number, a 10 s sparkline of window rates, the tier result, and "share at full rate". A "Interval plot" toggle shows per-report intervals for nerds. Batched reading on a background message-only window feeds the UI at 4 Hz.
3. **Keyboard tab:** ANSI/ISO layout picker (default from the input locale), held-key counter, chatter log, "Copy report".
4. **Controller tab:** XInput first; if no XInput pad is found but a HID game controller is present, offer "Enable extended controller support" which installs the GameInput redistributable (with consent; it is a Microsoft component) and switches to GameInput.
5. **Auto-pause:** subscribe to the game watcher ([[Game Detection and Per-Game Profiles]]); if a profiled online game starts, close the tester window and unregister raw input.
6. **Report:** JSON like `{ "mouse": { "device": "VID 046D PID C547", "tierHz": 1000, "fullRateShare": 0.97 }, "keyboard": { "maxRollover": 10, "chatterKeys": [] } }` plus a human sentence.

## Second worked example: browser-based input tester (web/PWA)

A web tester reaches people who will not install software, and doubles as marketing for the desktop app.

**Mouse rate in the browser:** `pointermove` is aligned to frames (60–240 Hz). Two better sources:
- `PointerEvent.getCoalescedEvents()` inside `pointermove` returns all the raw-ish samples merged into that frame.
- The `pointerrawupdate` event (Chromium-based browsers; secure contexts) fires as soon as input arrives, not at frame rate. Not supported in Firefox/Safari as of 2026-12 (**verify**).

Not run — check before use. TypeScript:

```ts
// mouse-rate.ts
type Window = { start: number; count: number };
const rates: number[] = [];
let win: Window = { start: 0, count: 0 };

function onSample(timeStamp: number) {
  if (win.start === 0) win.start = timeStamp;
  win.count++;
  const elapsed = (timeStamp - win.start) / 1000;
  if (elapsed >= 0.25) {
    if (win.count > 10) {
      rates.push(win.count / elapsed);
      if (rates.length > 40) rates.shift();
    }
    win = { start: timeStamp, count: 0 };
  }
}

const target = document.getElementById("pad")!;
if ("onpointerrawupdate" in window) {
  target.addEventListener("pointerrawupdate", (e) => onSample((e as PointerEvent).timeStamp));
} else {
  target.addEventListener("pointermove", (e) => {
    const all = (e as PointerEvent).getCoalescedEvents?.() ?? [e as PointerEvent];
    for (const c of all) onSample(c.timeStamp);
  });
}

// Pointer lock removes OS acceleration and screen-edge limits while testing
target.addEventListener("click", () => target.requestPointerLock({ unadjustedMovement: true }).catch(() => target.requestPointerLock()));

setInterval(() => {
  if (rates.length < 4) return;
  const sorted = [...rates].sort((a, b) => a - b);
  const p90 = sorted[Math.floor(sorted.length * 0.9)];
  const tier = [125, 250, 500, 1000, 2000, 4000, 8000].reduce((a, b) => (Math.abs(b - p90) < Math.abs(a - p90) ? b : a));
  document.getElementById("hz")!.textContent = `${Math.round(p90)} Hz (≈ ${tier} Hz class)`;
}, 250);
```

Browsers may cap or batch events at very high rates; show "browser-limited above ~1,000–2,000 Hz; use the desktop tester for 4K/8K mice".

**Gamepad API:** `navigator.getGamepads()` polled in `requestAnimationFrame`; `gamepad.mapping === "standard"` gives a known layout; axes are −1..1. Drift and deadzone logic is the same as the C# version. Browsers only expose a pad after a button press (privacy); say "press any button".

**Keyboard:** use `KeyboardEvent.code` (physical key, layout-independent) for the layout view and `key` for the label. Browsers swallow some keys (Print Screen, some OS shortcuts) — list them.

**Ship as a PWA** so it works offline at LAN events ([[Web Apps and PWAs Build Guide]]).

---

## Common AI mistakes on input testers

| Mistake | Why it is wrong | Do instead |
|---|---|---|
| Measuring polling rate from `WM_MOUSEMOVE` or `MouseMove` events | Coalesced, accelerated, frame/rate-limited | Raw Input `WM_INPUT` (desktop) or `pointerrawupdate`/coalesced events (web) |
| Claiming to "read the mouse's polling rate setting" | No such Windows API | "Measured rate" wording |
| Reporting the average including pauses | Under-reports badly | 250 ms windows with motion; p90 → tier |
| Per-message `GetRawInputData` for 8 kHz mice | Message loop caps the count | `GetRawInputBuffer` on a dedicated thread |
| `RIDEV_INPUTSINK` or low-level hooks "so it works in the background" | Background input capture; anti-cheat/AV risk | Foreground only |
| Keyboard tester keyed by `VKey` | Layout-dependent, merges left/right and numpad keys | Scan code + E0/E1 |
| Logging typed characters to a file | Keylogger behaviour | Counts and key IDs only, in memory |
| XInput-only controller tester presented as universal | PlayStation/Switch pads are missing | GameInput or SDL3, or say "Xbox-compatible only" |
| Quoting "input lag: 2 ms" from software timestamps | Not end-to-end latency | Explain click-to-photon needs hardware |

## Pitfalls
- **32-bit process on 64-bit Windows.** RAWINPUT alignment differs (WOW64) and `GetRawInputBuffer` parsing breaks. Fix: build x64/ARM64 only.
- **Power-saving USB hubs and front ports** lower sustained high rates. Fix: suggest rear ports and disabling USB selective suspend for testing only.
- **Wireless dongles far from the mouse** drop reports. Fix: tell users to put the dongle on an extension near the pad.
- **Steam Input / DS4Windows-style remappers** present virtual devices. Fix: detect duplicate pads with the same movement and explain.
- **High-DPI screens and pointer acceleration** irrelevant to Raw Input counts, but they confuse CPI tests done with screen rulers. Fix: compute from raw counts and a physical distance.
- **Keyboard firmware debounce** settings change chatter results. Fix: show the firmware/software setting hint per vendor if known.

## Checklist
- [ ] Raw Input registered for the tester window only; unregistered on close.
- [ ] Batched path for ≥ 2,000 Hz; x64 build.
- [ ] Per-device results with VID/PID.
- [ ] Keyboard by scan code; no text stored.
- [ ] Controller API chosen for the pads you claim to support; GameInput redistributable installed with consent if used.
- [ ] Auto-pause when an online game starts.
- [ ] "Cannot measure" panel and export report.

## Quick reference

| Item | Value |
|---|---|
| Mouse raw input | Usage page `0x01`, usage `0x02` |
| Keyboard raw input | Usage page `0x01`, usage `0x06` |
| Gamepad / joystick HID | Usage page `0x01`, usage `0x05` / `0x04` |
| Raw key flags | `RI_KEY_BREAK=1`, `RI_KEY_E0=2`, `RI_KEY_E1=4` |
| Wheel notch | `WHEEL_DELTA = 120` |
| XInput stick range | −32768..32767; triggers 0..255 |
| XInput default deadzones (from the header) | Left 7849, right 8689, trigger 30 |
| Web raw pointer event | `pointerrawupdate` (Chromium) |
| Web gamepad | `navigator.getGamepads()` |

## FAQ
**Why does my 8,000 Hz mouse show 4,000 Hz?** Usually the PC, USB port or the measuring method. Use the batched path, a rear port, close heavy apps; if it still plateaus, the PC is the limit.

**Can I read the DPI setting?** Not generically. Only vendor SDKs or the device's own HID feature reports (vendor-specific) expose it; use the ruler method for effective CPI.

**Is it safe to run the tester with a game open?** It is safe in the sense of not touching the game, but there is no reason to; the tester pauses when a profiled online game starts.

**Does GameInput need admin?** Installing the redistributable needs elevation; using the API does not.

**Can a browser test PS5 controller gyro?** Not through the standard Gamepad API; WebHID with the user's permission can read raw reports in Chromium, but parsing is device-specific.

**Hall-effect sticks never drift?** They avoid wear-based potentiometer drift, but calibration and electrical noise still exist; the same drift test applies.

## Unverified / changes fast
- Current Microsoft.GameInput NuGet version (listings seen: 3.5.268, 4.0.302, 4.1.315 in 2026) and redistributable behaviour.
- `pointerrawupdate` browser support beyond Chromium.
- Windows.Gaming.Input background reading rules for desktop apps.
- Typical controller update rates quoted.
- ViGEmBus retirement date (believed 2023).
- XInput default deadzone constants (from `Xinput.h` memory).

## Real-world references
- Microsoft Learn: Raw Input overview, `GetRawInputBuffer`, `RAWMOUSE`, `RAWKEYBOARD`; XInput `XInputGetState`; GameInput NuGet install page.
- SDL3 gamepad API and the community controller mapping database (zlib licence).
- See [[Reference Repos - Gaming Utilities and Hardware Tools]] and [[Official Documentation Directory]].

## Sources
- Microsoft Learn, "GameInput Installation for PC with NuGet" (redistributable inside the package, must ship with the app, `winget install Microsoft.GameInput`) — https://learn.microsoft.com/en-us/gaming/gdk/_content/gc/input/overviews/input-nuget (checked 2026-12-01 via search summary).
- Microsoft Game Dev blog, "GameInput PC v2.2 adds haptics, motion and more" (2025-09) and "GameInput v3.1 unifies console and PC workflows" (2025-12) — https://developer.microsoft.com/en-us/games/articles/2025/12/gameinput-unifies-your-console-and-pc-workflows/ (via search).
- NuGet gallery, Microsoft.GameInput (conflicting latest versions seen) — https://www.nuget.org/packages/Microsoft.GameInput (via search, 2026-12-01).
- Raw Input and XInput API details from Microsoft Learn (from memory; not re-fetched this session).

## Related
- [[Gaming Utility Apps MOC]] · [[Hotkeys, Audio, Input and RGB]] · [[Anti-Cheat Compatibility Checklist]]
- [[Peripheral and Hardware Suite Teardowns]] · [[Game Detection and Per-Game Profiles]] · [[Project Walkthrough - Gaming Tray Utility]]
- [[Web Apps and PWAs Build Guide]] · [[Cookbook - Win32 and P-Invoke for Desktop Apps]] · [[Accessibility for Desktop Apps]]
- [[Controller Remapping and Virtual Gamepads - Steam Input, HidHide and Anti-Cheat]] — what to do after testing: remapping, virtual pads and their anti-cheat limits (added 2026-12-01)
