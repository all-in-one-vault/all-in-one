---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [app-building, gaming-utility, linux, steam-deck, display-colour]
source: claude-chat
cssclasses: [sec-gaming]
type: guide
summary: "How saturation/vibrance and colour control work on Linux and the Steam Deck (X11 vs Wayland, KMS CTM, nvidia-settings DigitalVibrance, nvibrant, KDE/KWin colour, Gamescope's SDR gamut wideness, vkBasalt/ReShade-style filters, Decky plugins), what a Windows vibrance app can port, and code for a Decky plugin and a C# Linux backend; plus the non-colour Linux/Deck building blocks (MangoHud logs, GameMode, hwmon telemetry, TDP) and a per-game TDP Decky plugin."
use-when: ["deciding whether to port a Windows colour or gaming utility to Linux or Steam Deck", "adding a saturation slider to a Decky Loader plugin", "picking a colour route for NVIDIA vs AMD on X11 vs Wayland", "answering a Linux user who asks for a vibranceGUI equivalent", "checking which Linux post-processing tools are in-process (anti-cheat risk)"]
stack: [linux, steamos, gamescope, kde, x11, wayland, python, typescript, csharp, dotnet]
level: advanced
---

# Linux and Steam Deck Display and Colour Control

> [!summary] TL;DR
> - On **Wayland the compositor owns the display hardware**. An app can't set the colour matrix (KMS `CTM`) itself; it has to go through the compositor (KWin, Gamescope, Hyprland) or a vendor side channel.
> - **NVIDIA:** `nvidia-settings -a DigitalVibrance=…` works on **X11 only**. On Wayland, the open-source `nvibrant` tool talks to `/dev/nvidia-modeset` directly. It is tied to the driver version, so treat it as fragile.
> - **AMD/Intel on X11:** libvibrant/vibrantLinux set the RandR `CTM` output property. On KDE Plasma 6 (Wayland) the nearest built-in control is the **"sRGB colour intensity"** slider in HDR/WCG mode, which has had bugs across 6.x.
> - **Steam Deck / Gamescope:** saturation is the root-window property `GAMESCOPE_COLOR_SDR_GAMUT_WIDENESS`. vibrantDeck sets it with `xprop`, and a Decky plugin can do the same in about 40 lines.
> - **vkBasalt and ReShade-on-Proton load into the game process.** Never ship or automate them; prefer compositor-side colour. For a paid Windows product, the realistic Linux play is a **free Decky plugin or a small open-source companion**, not a full port.

## Use this note when
- A user asks "does it work on Linux / Steam Deck?" and you need an honest technical answer.
- You're building a Decky Loader plugin or a Linux build of your colour tool.
- You need to know which Linux colour tools are out-of-process (safe) and which load into the game.

Read instead: [[Display Colour and Vibrance APIs]] for the Windows routes; [[macOS and Linux Packaging Basics]] for shipping a Linux binary; [[Cross-Platform Desktop Frameworks Compared]] if you're weighing Avalonia or Electron for a full port.

## How colour reaches the screen on Linux

The kernel's DRM/KMS layer gives each CRTC (display pipe) up to three colour stages. The order is the same idea as on Windows:

| Stage | KMS property | What it does | Who may set it |
|---|---|---|---|
| Degamma | `DEGAMMA_LUT` | Linearise the framebuffer | The DRM master (the compositor or X server) |
| Colour matrix | `CTM` (3×3, S31.32 fixed point) | Saturation, channel mixing, gamut mapping | DRM master |
| Gamma | `GAMMA_LUT` | Re-encode for the panel | DRM master |

Only one process at a time holds **DRM master**: the X server on X11, or the Wayland compositor. So:
- **X11:** the X server exposes `CTM` as a RandR output property and gamma through XF86VidMode/RandR. Any X client can change them, which is why vibrantLinux and `xrandr --set CTM` work.
- **Wayland:** clients get no direct path. You need a compositor protocol, a compositor setting, or a vendor channel that bypasses KMS (NVIDIA's `nvidia-modeset` device).

Newer kernels are adding a fuller per-plane **colour pipeline API** (colorop objects) for HDR compositors. Its exact kernel version and how compositors expose it are **unverified**. It is still a compositor feature, not an app API.

### Vendor driver differences

| GPU | X11 route | Wayland route | Notes |
|---|---|---|---|
| NVIDIA (proprietary or open kernel modules) | NV-CONTROL: `nvidia-settings -a "[dpy:DP-0]/DigitalVibrance=512"` | `nvibrant` (ioctl to `/dev/nvidia-modeset`, MIT) | DVC is applied in the display engine, same as on Windows |
| AMD (amdgpu) | RandR `CTM` property (libvibrant, vibrantLinux) | Compositor only (KWin colour settings, Gamescope) | amdgpu exposes CTM per CRTC; the compositor owns it on Wayland |
| Intel (i915/xe) | RandR `CTM` property | Compositor only | Same model as AMD |

The `DigitalVibrance` range is usually quoted as **−1024 to 1023, 0 = default**. That is **unverified** for current drivers, so query it with `nvidia-settings -q DigitalVibrance` before scaling a slider.

## Per-desktop and per-compositor reality (2026-11)

### KDE Plasma 6 / KWin (Wayland)
- KWin has HDR, WCG, ICC profiles, Night Light and an **SDR/sRGB colour intensity** slider. When HDR or WCG is on, that slider widens sRGB content towards the panel's gamut, which acts like a saturation control for desktop and SDR games.
- KDE's bug tracker shows this slider behaving inconsistently between releases. Reports describe it as inverted in 6.5.x, having no effect in some 6.4/6.7 setups, and interacting with the ICC/HDR profile source (bugs 512496, 505971, 521759). Test on the user's exact Plasma version.
- `kscreen-doctor` is the scriptable front end, for example `kscreen-doctor output.DP-1.hdr.enable` and `output.DP-1.wcg.enable`. The option names for SDR brightness and gamut are **unverified**, so run `kscreen-doctor --help` on the target version.
- Plasma's X11 session is being phased out. Reports say 6.8 is Wayland-only, with X11 supported into early 2027. Don't build a KDE product on X11-only tools.

### GNOME (Mutter)
- GNOME has HDR toggles in recent releases but no saturation control that third parties can drive (**unverified**: no public D-Bus API found). Users are left with NVIDIA's `nvibrant` or nothing.

### wlroots compositors (Sway, Hyprland, others)
- `wlr-gamma-control-unstable-v1` lets a client set **gamma ramps only**. It's what gammastep and wlsunset use. A gamma ramp can't do real saturation.
- Hyprland has its own CTM control protocol used by `hyprsunset`, so a client can set a 3×3 matrix there (**unverified** protocol name and stability). That is Hyprland-only.

### Gamescope (Steam Deck, SteamOS, Bazzite, "Steam Big Picture session")
- Gamescope is a micro-compositor that runs games in a nested Xwayland and owns KMS. It applies its own colour pipeline: shaper/3D LUTs, SDR→HDR, gamut mapping.
- **Saturation knob:** the root-window property `GAMESCOPE_COLOR_SDR_GAMUT_WIDENESS` on Gamescope's X display. vibrantDeck's source says it takes **0.0–1.0, 0.5 = sRGB, above 0.5 = boosted**. The float's bit pattern is stored as a 32-bit CARDINAL.
- SteamOS later added a built-in display-colour/saturation control. A SteamDeckHQ preview from 2023-04-28 showed an early four-step version. The exact SteamOS version and current slider names are **unverified**. Check *Settings → Display* on the user's build and say so in your docs; a plugin that duplicates a native setting needs a reason to exist (per-game profiles, finer steps).
- Gamescope can run ReShade FX shaders at **compositor level** (`--reshade-effect`, **unverified** flag names and version). That's out-of-process, unlike vkBasalt.

## Post-processing tools and why they're different

| Tool | Where it runs | Anti-cheat exposure | Your app's stance |
|---|---|---|---|
| vkBasalt | Vulkan **implicit layer loaded into the game** (`ENABLE_VKBASALT=1`) | In-process, like a Windows overlay DLL | Don't bundle, install or toggle it. If users ask, link the upstream docs and warn about online games |
| ReShade under Proton/Wine | Proxy DLL (`dxgi.dll`, `d3d9.dll`) in the game folder | In-process. BattlEye's FAQ says ReShade is blocked in PUBG and Fortnite | Never install it into game folders |
| Gamescope ReShade effects | Compositor | Outside the game | Acceptable to document; still say "visual filter, may give an advantage in competitive games" |
| KWin/Gamescope colour settings | Compositor | Outside the game | Preferred route |
| `nvidia-settings` / `nvibrant` DVC | Display engine | Outside the game | Preferred on NVIDIA |

Proton titles with EAC or BattlEye run their Linux/Proton anti-cheat modules only when the developer opts in. Apply the same rule as on Windows: nothing your app does touches the game process. See [[Anti-Cheat Compatibility Checklist]].

## Decky Loader plugins (Steam Deck)

Decky Loader injects a plugin menu into the **Steam client's** Quick Access UI (the Steam client, not games). Plugins have:

| Part | File | Role |
|---|---|---|
| Metadata | `plugin.json` | Name, author, flags, publish info |
| Backend | `main.py` | `class Plugin` with `async` methods callable from the UI; imports the `decky` module (`decky.logger`, `decky.emit`, settings/runtime dirs) |
| Frontend | `src/index.tsx` | React UI built with `@decky/ui` components and `@decky/api` (`definePlugin`, `callable`) |
| Build | `package.json`, rollup config | `pnpm build` produces `dist/index.js` |

Distribution goes through the community **plugin database**: you open a PR that a Decky team member reviews. There's **no paid plugin store** (**unverified** for 2026; no paid tier found). A Decky plugin is a free channel that markets a paid Windows app, not a revenue source in itself.

Decky depends on Steam client internals, which change. Expect breakage after SteamOS/Steam client updates and pin a "tested on SteamOS x.y" line in your README.

## Decision guide

| Situation | Do this |
|---|---|
| You sell a Windows colour utility and get "Linux?" requests | Publish a short honest FAQ (route per GPU/desktop) and link vibrantLinux/nvibrant. Don't port yet |
| Many Steam Deck users | Ship a free, open-source Decky plugin with per-game saturation profiles, and cross-promote the Windows app |
| NVIDIA + X11 desktop users | `nvidia-settings` backend; per-game switching by polling the focused window (`_NET_ACTIVE_WINDOW` → `_NET_WM_PID`) |
| NVIDIA + Wayland | Offer `nvibrant` as an optional, user-installed helper; detect its absence and explain |
| AMD/Intel + KDE Wayland | Drive KWin settings via `kscreen-doctor`, or tell the user where the slider is. No app-level matrix |
| AMD/Intel + GNOME Wayland | Say "not supported by the desktop". No workaround worth shipping |
| Someone asks you to add vkBasalt or ReShade auto-install | Decline. It loads into games, and online titles may block it |
| Full cross-platform port | Only with real demand: Avalonia UI + per-backend Linux classes (below) + Flatpak/AppImage |

## Code

### Decky plugin backend: Gamescope saturation with per-game memory

Not run — check before use.
```python
# main.py - Decky Loader backend. Sets Gamescope's SDR gamut wideness (saturation) via xprop.
# Value encoding follows vibrantDeck: IEEE-754 float bits stored as a 32-bit CARDINAL on the root window.
import asyncio, json, os, struct, subprocess
import decky

PROP = "GAMESCOPE_COLOR_SDR_GAMUT_WIDENESS"
SETTINGS = os.path.join(decky.DECKY_PLUGIN_SETTINGS_DIR, "profiles.json")  # check attribute name in your decky version

def _display_args():
    # Gamescope's Xwayland is usually :1 on Steam Deck when DISPLAY is not set for the plugin process.
    return [] if os.environ.get("DISPLAY") else ["-display", ":1"]

def _float_to_card(v: float) -> int:
    return struct.unpack("<I", struct.pack("<f", v))[0]

def _card_to_float(c: int) -> float:
    return struct.unpack("<f", struct.pack("<I", c))[0]

class Plugin:
    async def _main(self):
        self.profiles = {}
        try:
            with open(SETTINGS, "r", encoding="utf-8") as f:
                self.profiles = json.load(f)
        except (OSError, ValueError):
            self.profiles = {}
        decky.logger.info("vibrance plugin loaded, %d profiles", len(self.profiles))

    async def _unload(self):
        await self.set_saturation(0.5)            # restore sRGB on unload: never leave the panel boosted

    async def set_saturation(self, value: float) -> bool:
        value = max(0.0, min(1.0, float(value)))
        cmd = ["xprop", *_display_args(), "-root", "-f", PROP, "32c", "-set", PROP, str(_float_to_card(value))]
        r = await asyncio.to_thread(subprocess.run, cmd, capture_output=True, text=True, timeout=3)
        if r.returncode != 0:
            decky.logger.error("xprop failed: %s", r.stderr.strip())
        return r.returncode == 0

    async def get_saturation(self) -> float:
        r = await asyncio.to_thread(subprocess.run, ["xprop", *_display_args(), "-root", PROP],
                                    capture_output=True, text=True, timeout=3)
        if r.returncode != 0 or "=" not in r.stdout:
            return 0.5                             # property absent: Gamescope default
        return round(_card_to_float(int(r.stdout.split("=")[1].strip())), 2)

    async def save_profile(self, app_id: str, value: float) -> None:
        self.profiles[str(app_id)] = float(value)
        tmp = SETTINGS + ".tmp"
        os.makedirs(os.path.dirname(SETTINGS), exist_ok=True)
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(self.profiles, f)
        os.replace(tmp, SETTINGS)                  # atomic write, same rule as the Windows profile store

    async def apply_for_app(self, app_id: str) -> float:
        value = self.profiles.get(str(app_id), self.profiles.get("default", 0.5))
        await self.set_saturation(value)
        return value
```

### Decky plugin frontend: slider plus per-game apply

Not run — check before use.
```tsx
// src/index.tsx - Quick Access panel. Names from @decky/ui and @decky/api; check them against your template version.
import { definePlugin, callable } from "@decky/api";
import { PanelSection, PanelSectionRow, SliderField, ToggleField, Router } from "@decky/ui";
import { useEffect, useState } from "react";

const setSaturation = callable<[number], boolean>("set_saturation");
const getSaturation = callable<[], number>("get_saturation");
const saveProfile   = callable<[string, number], void>("save_profile");
const applyForApp   = callable<[string], number>("apply_for_app");

function runningAppId(): string {
  // Router.MainRunningApp is a Steam client internal exposed by @decky/ui (unverified name; changes with Steam updates).
  const app = (Router as any).MainRunningApp;
  return app?.appid ? String(app.appid) : "default";
}

function Panel() {
  const [value, setValue] = useState(0.5);
  const [perGame, setPerGame] = useState(true);
  useEffect(() => { getSaturation().then(setValue); }, []);

  return (
    <PanelSection title="Saturation">
      <PanelSectionRow>
        <SliderField label="Vibrance" value={Math.round(value * 100)} min={0} max={100} step={5}
          notchCount={3} notchLabels={[{ notchIndex: 0, label: "Muted" }, { notchIndex: 1, label: "sRGB" }, { notchIndex: 2, label: "Boosted" }]}
          onChange={async (v: number) => {
            const f = v / 100; setValue(f); await setSaturation(f);
            if (perGame) await saveProfile(runningAppId(), f);
          }} />
      </PanelSectionRow>
      <PanelSectionRow>
        <ToggleField label="Remember per game" checked={perGame} onChange={setPerGame} />
      </PanelSectionRow>
    </PanelSection>
  );
}

export default definePlugin(() => {
  // Poll the running app every 2 s; cheap, and avoids relying on undocumented Steam event hooks.
  let last = "";
  const timer = setInterval(async () => {
    const id = runningAppId();
    if (id !== last) { last = id; await applyForApp(id); }
  }, 2000);
  return {
    name: "Vibrance Profiles",
    content: <Panel />,
    icon: <span>V</span>,
    onDismount() { clearInterval(timer); setSaturation(0.5); },
  };
});
```

### C# Linux backend for a cross-platform build

Reuses the `IColorBackend` idea from [[GPU Vendor Wrapper Design]]. Each Linux route shells out to a user-installed tool rather than poking driver devices directly.

Not run — check before use.
```csharp
using System.Diagnostics;

public enum LinuxSession { X11, Wayland, Gamescope, Unknown }

public static class LinuxEnv
{
    public static LinuxSession Detect()
    {
        if (!string.IsNullOrEmpty(Environment.GetEnvironmentVariable("GAMESCOPE_WAYLAND_DISPLAY"))) return LinuxSession.Gamescope;
        return Environment.GetEnvironmentVariable("XDG_SESSION_TYPE") switch
        {
            "x11" => LinuxSession.X11,
            "wayland" => LinuxSession.Wayland,
            _ => LinuxSession.Unknown
        };
    }
    public static string Desktop => Environment.GetEnvironmentVariable("XDG_CURRENT_DESKTOP") ?? "";
    public static bool HasTool(string name) =>
        (Environment.GetEnvironmentVariable("PATH") ?? "").Split(':').Any(d => File.Exists(Path.Combine(d, name)));

    /// Runs a tool with a timeout; never throws, returns (exitCode, stdout, stderr).
    public static (int Code, string Out, string Err) Run(string file, params string[] args)
    {
        try
        {
            var psi = new ProcessStartInfo(file) { RedirectStandardOutput = true, RedirectStandardError = true, UseShellExecute = false };
            foreach (var a in args) psi.ArgumentList.Add(a);
            using var p = Process.Start(psi)!;
            if (!p.WaitForExit(3000)) { p.Kill(true); return (-1, "", "timeout"); }
            return (p.ExitCode, p.StandardOutput.ReadToEnd(), p.StandardError.ReadToEnd());
        }
        catch (Exception e) { return (-2, "", e.Message); }
    }
}

public interface ILinuxSaturation
{
    string Name { get; }
    bool IsAvailable(out string reason);
    /// percent: 0 = default, 100 = max boost, negative = desaturate.
    bool Apply(string output, int percent, out string reason);
    void Restore(string output);
}

/// NVIDIA on X11 via nvidia-settings (NV-CONTROL). Query the real range first; ±1024 is the usual quote.
public sealed class NvidiaSettingsSaturation : ILinuxSaturation
{
    public string Name => "nvidia-settings";
    public bool IsAvailable(out string reason)
    {
        if (LinuxEnv.Detect() != LinuxSession.X11) { reason = "nvidia-settings DVC needs an X11 session"; return false; }
        if (!LinuxEnv.HasTool("nvidia-settings")) { reason = "nvidia-settings not installed"; return false; }
        reason = "ok"; return true;
    }
    public bool Apply(string output, int percent, out string reason)
    {
        int v = Math.Clamp((int)Math.Round(percent / 100.0 * 1023), -1024, 1023);
        var r = LinuxEnv.Run("nvidia-settings", "-a", $"[dpy:{output}]/DigitalVibrance={v}");
        reason = r.Code == 0 ? "ok" : $"nvidia-settings failed: {r.Err.Trim()}";
        return r.Code == 0;
    }
    public void Restore(string output) => LinuxEnv.Run("nvidia-settings", "-a", $"[dpy:{output}]/DigitalVibrance=0");
}

/// Gamescope (Steam Deck / gaming sessions): root-window property, float bits as CARDINAL.
public sealed class GamescopeSaturation : ILinuxSaturation
{
    private const string Prop = "GAMESCOPE_COLOR_SDR_GAMUT_WIDENESS";
    public string Name => "gamescope";
    public bool IsAvailable(out string reason)
    {
        bool ok = LinuxEnv.Detect() == LinuxSession.Gamescope && LinuxEnv.HasTool("xprop");
        reason = ok ? "ok" : "not in a Gamescope session or xprop missing"; return ok;
    }
    public bool Apply(string output, int percent, out string reason)
    {
        float value = Math.Clamp(0.5f + percent / 200f, 0f, 1f);          // 0 % -> 0.5 (sRGB), 100 % -> 1.0
        uint bits = BitConverter.SingleToUInt32Bits(value);
        var r = LinuxEnv.Run("xprop", "-root", "-f", Prop, "32c", "-set", Prop, bits.ToString());
        reason = r.Code == 0 ? "ok" : r.Err.Trim();
        return r.Code == 0;
    }
    public void Restore(string output) => Apply(output, 0, out _);
}
```

Per-game switching on X11 uses the same foreground idea as on Windows: read `_NET_ACTIVE_WINDOW`, then `_NET_WM_PID`, then `/proc/<pid>/exe` (a symlink you can read for your own user's processes). Read **metadata only**: no `/proc/<pid>/mem`, no `ptrace`. That is the Linux version of the query-only rule.

### Quick shell recipes for support replies

Not run — check before use.
```bash
# NVIDIA X11: query, then set vibrance on one output (names from `nvidia-settings -q dpys`)
nvidia-settings -q DigitalVibrance
nvidia-settings -a "[dpy:DP-0]/DigitalVibrance=512"

# AMD/Intel X11: see whether the CTM property exists on an output
xrandr --verbose | grep -A2 -i ctm

# Steam Deck (Desktop Mode terminal or Decky backend): read Gamescope saturation
xprop -display :1 -root GAMESCOPE_COLOR_SDR_GAMUT_WIDENESS

# KDE Wayland: list outputs and their colour/HDR options
kscreen-doctor -o
```

## Checklist
- [ ] Detect the session (X11 / Wayland / Gamescope) and desktop before showing any colour control.
- [ ] Every Linux backend restores the default on exit and on plugin unload.
- [ ] Explain "not supported on GNOME Wayland" in the UI instead of failing silently.
- [ ] No vkBasalt/ReShade installation, no `LD_PRELOAD`, no Vulkan layer registration by your app.
- [ ] Only `/proc/<pid>/exe`, `comm` and `cmdline` reads for game detection; never `mem` or `ptrace`.
- [ ] Decky plugin README states the SteamOS and Decky versions it was tested on.
- [ ] Store page for the Windows app doesn't claim Linux support unless it ships.

## Quick reference

| Need | Command / property |
|---|---|
| NVIDIA DVC (X11) | `nvidia-settings -a "[dpy:<name>]/DigitalVibrance=<int>"` |
| NVIDIA DVC (Wayland) | `nvibrant` (third-party, MIT; ioctl on `/dev/nvidia-modeset`) |
| AMD/Intel matrix (X11) | RandR output property `CTM` (libvibrant / vibrantLinux) |
| Gamescope saturation | `GAMESCOPE_COLOR_SDR_GAMUT_WIDENESS` (0–1, 0.5 = sRGB), `xprop -root -f … 32c -set …` |
| KDE outputs | `kscreen-doctor -o`; `output.<name>.hdr.enable` / `.wcg.enable` |
| wlroots gamma | `wlr-gamma-control-unstable-v1` (gamma only) |
| Session type | `XDG_SESSION_TYPE`, `XDG_CURRENT_DESKTOP`, `GAMESCOPE_WAYLAND_DISPLAY` |
| Decky backend module | `import decky` → `decky.logger`, `decky.emit`, settings dirs |

## Worked example

**Goal:** a small open-source Linux companion for a Windows display colour utility, in C#, for the one combination where per-game vibrance works end to end without the compositor: **NVIDIA + X11**. It reuses the backends above, adds a foreground watcher and restores the default on every exit path. On Gamescope it falls back to `GamescopeSaturation`; everywhere else it explains why it can't help.

**Step 1 — pick a backend once at start-up.** Try each `ILinuxSaturation` in order (`NvidiaSettingsSaturation`, `GamescopeSaturation`), keep the first that reports available, and print the reasons for the others. Exit with a clear message on GNOME/KDE Wayland with AMD/Intel.

**Step 2 — find output names.** `nvidia-settings -q dpys` lists names such as `DP-0` and `HDMI-0`; parse lines containing `connected`. Gamescope has one output, so the name is ignored there.

**Step 3 — watch the foreground window.** Every 1 s run `xprop -root _NET_ACTIVE_WINDOW`, then `xprop -id <id> _NET_WM_PID`, then resolve `/proc/<pid>/exe`. For Proton games the exe is a Wine loader (for example `wine64-preloader`), so also check `/proc/<pid>/cmdline` for a `.exe` argument. That is the Linux version of the Windows foreground hook: metadata only.

**Step 4 — apply and restore.** Apply the profile's percent when the match changes; restore 0 when the game loses focus or exits. Register `PosixSignalRegistration` for `SIGTERM`, `SIGINT` and `SIGHUP`, plus `AppDomain.ProcessExit`, so a logout or `systemctl --user stop` resets the panel.

**Step 5 — autostart** with an XDG autostart file (below), not a root service: colour belongs to the user's X session.

Not run — check before use.
```csharp
using System.Runtime.InteropServices;
using System.Text.Json;

public sealed record LinuxProfile(string Match, int Percent);   // Match = exe file name, case-insensitive

public sealed class X11ForegroundWatcher
{
    /// Returns the best name for the focused window's process, or null.
    public static string? FocusedProcessName()
    {
        var w = LinuxEnv.Run("xprop", "-root", "_NET_ACTIVE_WINDOW");      // "_NET_ACTIVE_WINDOW(WINDOW): window id # 0x3a00007"
        var id = w.Out.Split(' ', StringSplitOptions.RemoveEmptyEntries).LastOrDefault();
        if (w.Code != 0 || id is null || id == "0x0") return null;

        var p = LinuxEnv.Run("xprop", "-id", id, "_NET_WM_PID");            // "_NET_WM_PID(CARDINAL) = 12345"
        if (p.Code != 0 || !int.TryParse(p.Out.Split('=').LastOrDefault()?.Trim(), out int pid)) return null;

        // Metadata only: exe symlink and cmdline. Never /proc/<pid>/mem, never ptrace.
        try
        {
            var cmdline = File.ReadAllText($"/proc/{pid}/cmdline").Split('\0', StringSplitOptions.RemoveEmptyEntries);
            var winExe = cmdline.FirstOrDefault(a => a.EndsWith(".exe", StringComparison.OrdinalIgnoreCase));
            if (winExe is not null) return Path.GetFileName(winExe.Replace('\\', '/'));   // Proton / Wine game

            var target = new FileInfo($"/proc/{pid}/exe").ResolveLinkTarget(returnFinalTarget: false);
            return target is null ? null : Path.GetFileName(target.FullName);
        }
        catch (IOException) { return null; }                    // process exited
        catch (UnauthorizedAccessException) { return null; }    // another user's process
    }
}

public static class Program
{
    public static int Main()
    {
        ILinuxSaturation[] candidates = { new NvidiaSettingsSaturation(), new GamescopeSaturation() };
        var backend = candidates.FirstOrDefault(b => b.IsAvailable(out _));
        if (backend is null)
        {
            foreach (var b in candidates) { b.IsAvailable(out var why); Console.Error.WriteLine($"{b.Name}: {why}"); }
            Console.Error.WriteLine("No supported colour route in this session (see the decision guide).");
            return 2;
        }

        var outputs = ListOutputs();
        var profiles = LoadProfiles();
        string? active = "<start>";                               // sentinel: forces a restore on the first loop

        void RestoreAll() { foreach (var o in outputs) backend.Restore(o); }
        AppDomain.CurrentDomain.ProcessExit += (_, _) => RestoreAll();
        using var term = PosixSignalRegistration.Create(PosixSignal.SIGTERM, _ => RestoreAll());
        using var intr = PosixSignalRegistration.Create(PosixSignal.SIGINT,  _ => RestoreAll());
        using var hup  = PosixSignalRegistration.Create(PosixSignal.SIGHUP,  _ => RestoreAll());

        while (true)
        {
            var name = X11ForegroundWatcher.FocusedProcessName();
            var match = profiles.FirstOrDefault(p => string.Equals(p.Match, name, StringComparison.OrdinalIgnoreCase));
            var key = match?.Match;
            if (key != active)
            {
                foreach (var o in outputs)
                {
                    if (match is null) backend.Restore(o);
                    else if (!backend.Apply(o, match.Percent, out var why)) Console.Error.WriteLine(why);
                }
                active = key;
            }
            Thread.Sleep(1000);                                   // 1 Hz is plenty; xprop is ~2 ms per call
        }
    }

    static List<string> ListOutputs()
    {
        var r = LinuxEnv.Run("nvidia-settings", "-q", "dpys");
        // Lines look like: "[0] host:0[dpy:0] (DP-0) (connected, enabled)" - format unverified per driver version.
        var list = r.Out.Split('\n')
            .Where(l => l.Contains("connected", StringComparison.OrdinalIgnoreCase) && !l.Contains("disconnected"))
            .Select(l => { int a = l.IndexOf('('), b = l.IndexOf(')', a + 1); return a >= 0 && b > a ? l[(a + 1)..b] : null; })
            .OfType<string>().ToList();
        return list.Count > 0 ? list : new List<string> { "default" };
    }

    static List<LinuxProfile> LoadProfiles()
    {
        var dir = Environment.GetEnvironmentVariable("XDG_CONFIG_HOME")
                  ?? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), ".config");
        var path = Path.Combine(dir, "vibrance-companion", "profiles.json");
        try { return JsonSerializer.Deserialize<List<LinuxProfile>>(File.ReadAllText(path)) ?? new(); }
        catch (Exception) { return new(); }
    }
}
```

Autostart file, saved as `~/.config/autostart/vibrance-companion.desktop`:

Not run — check before use.
```ini
[Desktop Entry]
Type=Application
Name=Vibrance Companion
Exec=/opt/vibrance-companion/vibrance-companion
X-GNOME-Autostart-enabled=true
NoDisplay=true
```

**Expected results to check by hand:** with `profiles.json` containing `[{"Match":"cs2","Percent":40}]`, focusing CS2 should make `nvidia-settings -q DigitalVibrance` report about 409; alt-tabbing to a terminal should report 0 within a second; `pkill -TERM vibrance-companion` should leave 0. If the panel stays boosted after a crash (`kill -9` can't be caught), the next start restores 0 because `active` starts as a sentinel value, so the first loop always restores every output when no profiled game has focus.

## Beyond colour: Linux and Steam Deck building blocks for other gaming tools

Colour is one tool type. Most Linux/Deck gaming utilities are about frame rate, power and telemetry. The safe and unsafe routes:

| Tool type | Linux route | In-process? | Stance for an anti-cheat-safe tool |
|---|---|---|---|
| FPS / frame-time overlay | **MangoHud** (Vulkan layer / OpenGL `LD_PRELOAD`); Steam's built-in performance overlay on the Deck is MangoHud-based | **Yes** — it loads into the game | Don't inject your own layer. Let users enable MangoHud themselves; read its CSV logs (`MANGOHUD_CONFIG=output_folder=...,log_duration=...`) for benchmarks |
| Frame cap / refresh | Gamescope (`-r`, `--framerate-limit`), Steam Deck QAM frame limit, MangoHud `fps_limit` | Gamescope: no; MangoHud: yes | Prefer Gamescope/QAM settings |
| CPU governor and "game mode" | Feral **GameMode** daemon (`gamemoded`, D-Bus `com.feralinteractive.GameMode`), started per game with `gamemoderun %command%` | No (daemon) | Recommend it; don't reimplement governor switching with root scripts |
| GPU/CPU telemetry | `hwmon` sysfs: `/sys/class/hwmon/hwmon*/temp*_input` (millidegrees °C), `power1_average` (microwatts, amdgpu), `/sys/class/drm/card*/device/gpu_busy_percent` (amdgpu); NVIDIA via NVML or `nvidia-smi` | No | Read-only sysfs needs no root for most sensors |
| Power / TDP on handhelds | amdgpu `power1_cap` in hwmon (microwatts), CPU boost via `/sys/devices/system/cpu/cpufreq/boost`; `ryzenadj` on some devices | No, but needs root | Only from a root-capable backend (Decky backends run as root); clamp to the device's documented range |
| Game detection | Steam sets `SteamAppId`/`SteamGameId` in the game's environment; `/proc/<pid>/environ` is readable for your own user's processes; Proton games run as `wine64-preloader` with the `.exe` in `cmdline` | No | Read metadata only, never `/proc/<pid>/mem` |
| Clips | Steam's built-in game recording (2024+), `gpu-screen-recorder`, OBS with PipeWire capture | No | Point users to these; don't build a capture hook |

Proton anti-cheat note: EAC and BattlEye run under Proton only when the game's developer enables Linux support; when enabled, treat the title as protected exactly as on Windows. `LD_PRELOAD` libraries and Vulkan layers are in-process by definition.

## What great looks like (Linux / Deck)

- [ ] Works on SteamOS Game Mode without the user opening Desktop Mode after install (Decky plugin) or clearly says "Desktop Mode only".
- [ ] Every root-level write (TDP, boost, colour property) is journalled and restored on plugin unload, game exit and reboot.
- [ ] Values are clamped to the device's safe range from its own sysfs limits (`power1_cap_min`/`power1_cap_max` where present), never hard-coded for one handheld.
- [ ] No in-process components; MangoHud or vkBasalt are never installed or enabled automatically.
- [ ] Controller-only navigation in the Quick Access Menu; text readable at 1280×800.
- [ ] Graceful failure on non-Deck hardware (Legion Go, ROG Ally on SteamOS/Bazzite): detect, explain, disable unsupported controls.

## Second worked example: per-game TDP profiles as a Decky plugin

Context: a Steam Deck plugin that remembers a power limit per game (e.g. 8 W for an indie game, 15 W for a heavy one) and applies it when that game starts, restoring the default when it exits. This is a power tool, not a colour tool, but it uses the same Decky structure as the saturation plugin above.

Backend (Python, runs as root under Decky):

Not run — check before use.
```python
# main.py — Decky backend. Finds the amdgpu hwmon node and sets power1_cap (microwatts).
import glob, json, os
import decky  # Decky's Python helper module (logger, settings dir)

SETTINGS = os.path.join(decky.DECKY_PLUGIN_SETTINGS_DIR, "tdp.json")

def _amdgpu_hwmon():
    for name_file in glob.glob("/sys/class/hwmon/hwmon*/name"):
        with open(name_file) as f:
            if f.read().strip() == "amdgpu":
                return os.path.dirname(name_file)
    return None

def _read_int(path):
    try:
        with open(path) as f: return int(f.read().strip())
    except (OSError, ValueError): return None

class Plugin:
    async def get_limits(self):
        hw = _amdgpu_hwmon()
        if not hw: return {"ok": False, "why": "amdgpu hwmon not found"}
        return {"ok": True,
                "minW": (_read_int(f"{hw}/power1_cap_min") or 3_000_000) / 1e6,
                "maxW": (_read_int(f"{hw}/power1_cap_max") or 15_000_000) / 1e6,
                "currentW": (_read_int(f"{hw}/power1_cap") or 0) / 1e6}

    async def set_tdp(self, watts: float):
        hw = _amdgpu_hwmon()
        if not hw: return False
        lo = _read_int(f"{hw}/power1_cap_min") or 3_000_000
        hi = _read_int(f"{hw}/power1_cap_max") or 15_000_000
        value = int(min(max(watts * 1e6, lo), hi))              # clamp to the device's own range
        with open(f"{hw}/power1_cap", "w") as f: f.write(str(value))
        return True

    async def save_profile(self, app_id: int, watts: float):
        data = self._load(); data[str(app_id)] = watts; self._save(data)

    async def profile_for(self, app_id: int):
        return self._load().get(str(app_id))

    async def _main(self):
        data = self._load()
        if "default" not in data:                                 # journal the boot-time value once
            data["default"] = (_read_int(f"{_amdgpu_hwmon()}/power1_cap") or 15_000_000) / 1e6
            self._save(data)

    async def _unload(self):
        default = self._load().get("default")
        if default: await self.set_tdp(default)                   # always restore on unload

    def _load(self):
        try:
            with open(SETTINGS) as f: return json.load(f)
        except (OSError, ValueError): return {}

    def _save(self, data):
        tmp = SETTINGS + ".tmp"
        with open(tmp, "w") as f: json.dump(data, f)
        os.replace(tmp, SETTINGS)                                 # atomic on the same filesystem
```

Frontend outline (TypeScript): register a listener for app lifetime changes (Steam client's `SteamClient.GameSessions.RegisterForAppLifetimeNotifications`, as used by several open-source Decky plugins — **verify** the exact API on the current Steam client), and on `bRunning` call `profile_for(appId)` then `set_tdp`; on exit call `set_tdp(default)`. The QAM panel shows the running game's name (`Router.MainRunningApp` in `@decky/ui`, **verify**), a slider bounded by `get_limits`, and "Save for this game".

Design notes:
- **Clamping and journalling** matter more here than in the colour plugin: power limits affect thermals and battery. Never write a value outside the kernel-reported range.
- **Conflict:** SteamOS's own QAM TDP slider writes the same knob. Detect when the current cap differs from what you set and show "Changed in Steam's performance menu" instead of fighting it.
- **Other handhelds** expose different interfaces; detect the board (`/sys/class/dmi/id/board_name`) and disable the feature where untested.
- Decky plugin structure, packaging and the store submission are in the plugin sections above and in [[Steam Tools Build Guide]].

## Common AI mistakes on Linux and Steam Deck

| Mistake | Fix |
|---|---|
| Writing a Vulkan layer or `LD_PRELOAD` shim for an FPS counter | MangoHud (user-enabled) or Gamescope stats; your tool stays out of process |
| Hard-coding `/sys/class/hwmon/hwmon4` | Find the node by its `name` file |
| Treating sysfs units as °C/W | `temp*_input` is millidegrees, `power*` is microwatts |
| Running a whole desktop app as root to change one setting | Root only in the Decky backend or a minimal polkit-gated helper |
| Using `xprop` on Wayland desktops | Only works under X11/Xwayland and Gamescope's root window; check the session type |
| Ignoring Flatpak sandboxing | A Flatpak can't read most of `/sys` or call host tools without permissions; document `flatpak-spawn --host` limits |
| Assuming the Deck is the only SteamOS device | Detect hardware; disable untested controls |

## Pitfalls
- **Assuming X11 tools work everywhere.** `nvidia-settings` DVC and RandR `CTM` fail silently or error on Wayland. Fix: detect the session first and show the right message.
- **Leaving the Deck boosted after uninstall.** Gamescope keeps the root property until it restarts. Fix: restore 0.5 in `_unload` and `onDismount`.
- **Treating OLED and LCD Decks the same.** Reviewers report the same wideness looks much stronger on the OLED panel. Fix: separate defaults per model and a gentler curve.
- **Wrapping vkBasalt as "our filter".** It's an in-process Vulkan layer. Fix: don't ship it; use compositor colour.
- **Hard-coding display `:1`.** The Gamescope display number can differ (Bazzite, nested sessions). Fix: honour `DISPLAY`, fall back to `:1`, and log what you used.
- **Depending on Steam client internals without a fallback.** `Router.MainRunningApp` and similar names change. Fix: feature-detect and keep a manual "apply" button.
- **Shipping `nvibrant` yourself.** It's built against specific driver headers and could crash or misbehave on a mismatch. Fix: let users install it; call it only if present.

## FAQ

**Does changing colour on Linux risk anti-cheat bans?**
The routes in this note (`nvidia-settings`, `nvibrant`, Gamescope's root property, KWin settings) all act outside the game, like NVIDIA's control panel on Windows. The risk sits with in-process tools: vkBasalt, ReShade DLLs and `LD_PRELOAD` tricks. EAC and BattlEye under Proton only run when the developer enables them, but treat every online title as protected ([[Anti-Cheat Compatibility Checklist]]).

**Can I use NVAPI, ADLX or IGCL on Linux?**
No. NVAPI's DVC call, AMD's ADLX and Intel's IGCL are Windows driver interfaces. On Linux NVIDIA's equivalent is NV-CONTROL (`nvidia-settings`), and NVML has no vibrance control as of 2026-11 (**unverified**). AMD and Intel have no vendor saturation API; it is the KMS `CTM`, which the compositor owns.

**How does multi-monitor work?**
On X11 each output is set separately (`[dpy:DP-0]`, `[dpy:HDMI-0]`), so per-monitor profiles are possible. On Wayland it depends on the compositor's per-output settings. Gamescope normally drives one output, so the Deck plugin has one value.

**What about HDR on the Steam Deck OLED?**
`GAMESCOPE_COLOR_SDR_GAMUT_WIDENESS` changes how SDR content is mapped. HDR games are mapped separately, so the slider may look weaker or do nothing in HDR titles (**unverified** per SteamOS build). Test HDR and SDR games separately and label the slider "SDR saturation".

**Can a Flatpak build run these commands?**
Not directly. `xprop` and `nvidia-settings` live on the host. You need `--socket=x11` and either bundle `xprop` or call host tools with `flatpak-spawn --host`, which needs the `org.freedesktop.Flatpak` talk permission. Flathub reviewers may push back on host-spawn; AppImage is simpler for this tool ([[macOS and Linux Packaging Basics]]).

**Can I sell the Decky plugin?**
There is no paid tier in the Decky store (**unverified** for 2026). Make the plugin free and open source with a link to the Windows app. Don't copy code from vibrantDeck or vibrantLinux unless you accept their licence terms; write your own from the documented property, as above.

**What if a Steam Deck user installs Windows?**
Then the Windows app's AMD route applies, but Valve ships its own APU drivers for the Deck and AMD's Adrenalin and ADLX support on that hardware is **unverified**. Detect "ADLX unavailable" and fall back to the Windows gamma/colour routes in [[Display Colour and Vibrance APIs]].

**Is it worth building a full Avalonia port?**
Only after real demand, such as several hundred Linux requests or Steam Deck sales. Most of the value comes from per-game switching, and on Wayland that depends on each compositor. Start with the free companion above and see [[Cross-Platform Desktop Frameworks Compared]].

**Can I build an FPS counter for Linux without injecting?**
Not a per-game overlay drawn over the game in Game Mode; Gamescope composites only Steam's own overlay. Use MangoHud (enabled by the user) and read its logs, or show stats from Gamescope/Steam's performance overlay. On a desktop session, an external always-on-top window works only where the compositor allows it.

**Is changing TDP on the Steam Deck safe?**
Within the kernel-reported `power1_cap_min`/`power1_cap_max` range, it is the same knob Steam's own slider uses. Clamp, journal and restore on unload.

**How do I know which game is running on the Deck?**
From the Steam client in a Decky frontend (running app id), or from the `SteamAppId` environment variable of the game process in `/proc/<pid>/environ` for your own user's processes. Never read game memory.

## Unverified / changes fast
- `DigitalVibrance` value range on current NVIDIA drivers (±1024 is the common quote).
- `nvibrant` supported driver versions and whether NVML will expose DVC (the author says NVML is the intended future route).
- KDE `kscreen-doctor` option names for SDR brightness and gamut, and slider behaviour per Plasma release (several 6.x bugs).
- Plasma 6.8 being Wayland-only and X11 support "into early 2027" (secondary reporting).
- Hyprland CTM protocol name and stability; any GNOME saturation API (none found).
- The SteamOS version that shipped native saturation controls, and current setting names.
- Gamescope ReShade flag names; the DRM colour-pipeline API kernel version.
- Decky: `DECKY_PLUGIN_SETTINGS_DIR` attribute name, `Router.MainRunningApp`, and whether any paid plugin channel exists.

- Steam client JS APIs used by Decky plugins for app lifetime (`SteamClient.GameSessions...`) and `Router.MainRunningApp` — internal, change with Steam client updates.
- `power1_cap_min`/`max` presence on every amdgpu-based handheld.
- MangoHud log configuration keys across versions.

## Real-world references
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — vibrantLinux (read only, stale), gamescope, MangoHud, and why the injection-based tools are listed under "what not to do".
- [[Reference Repos - Windows Desktop Apps]] — Avalonia samples, if a full cross-platform port ever happens.
- [[Template - WPF Tray Utility]] — the Windows app this companion mirrors (same profile JSON shape).
- [[Cross-Platform Desktop Frameworks Compared]] — Avalonia vs Electron vs Tauri for a Linux build.
- Gamescope source (colour pipeline, root-window properties): https://github.com/ValveSoftware/gamescope
- Decky Loader (plugin host): https://github.com/SteamDeckHomebrew/decky-loader
- Linux kernel DRM KMS documentation (colour management properties `DEGAMMA_LUT`, `CTM`, `GAMMA_LUT`): https://docs.kernel.org/gpu/drm-kms.html
- nvidia-settings source (NV-CONTROL attributes such as `DigitalVibrance`): https://github.com/NVIDIA/nvidia-settings

- Feral GameMode: https://github.com/FeralInteractive/gamemode
- MangoHud (logging options): https://github.com/flightlessmango/MangoHud
- Linux kernel hwmon sysfs interface (units): https://docs.kernel.org/hwmon/sysfs-interface.html
- [[Steam Tools Build Guide]] — Steam-side integration.

## Sources
Checked 2026-11-28:
- https://raw.githubusercontent.com/libvibrant/vibrantDeck/main/main.py — Gamescope property name, 0–1 range with 0.5 = sRGB, `xprop` 32c encoding, `:1` fallback
- https://github.com/SteamDeckHomebrew/decky-plugin-template — backend `Plugin` class shape and `decky` module helpers
- https://github.com/Tremeschin/nvibrant — Wayland DVC via `/dev/nvidia-modeset` ioctls, open-kernel-module headers, MIT licence
- https://steamdeckhq.com/news/valve-might-be-adding-saturation-controls-soon/ — 2023-04-28 preview of SteamOS saturation control
- https://bugs.kde.org/show_bug.cgi?id=512496, https://bugs.kde.org/show_bug.cgi?id=505971, https://bugs.kde.org/show_bug.cgi?id=521759 — sRGB colour intensity slider behaviour per Plasma version
- https://planet.kde.org/xavers-blog-2023-05-18-hdr-and-color-management-in-kwin/ — KWin HDR/colour management background, `kscreen-doctor` toggles
- https://www.battleye.com/support/faq/ — ReShade/SweetFX blocked in some titles
- https://theregister.com/os-platforms/2026/06/18/kde-plasma-67-brings-the-x11-era-to-a-close/5258247 — Plasma X11 phase-out (secondary)
From knowledge, not re-checked: KMS `DEGAMMA_LUT`/`CTM`/`GAMMA_LUT` properties, `wlr-gamma-control-unstable-v1`, vkBasalt's `ENABLE_VKBASALT` layer.

- https://docs.kernel.org/hwmon/sysfs-interface.html — hwmon units (millidegree Celsius, microwatt) (from memory; not re-fetched 2026-12)

## Related
- [[Display Colour and Vibrance APIs]] — the Windows equivalents of every route here
- [[GPU Vendor Wrapper Design]] — the backend/router pattern reused for Linux
- [[Game Detection and Per-Game Profiles]] — foreground detection rules (query-only)
- [[Per-Game Profile Data Model and UI]] — profile model the Decky plugin mirrors
- [[Anti-Cheat Compatibility Checklist]] — why in-process filters are off-limits
- [[macOS and Linux Packaging Basics]] — Flatpak/AppImage if you port
- [[Steam Tools Build Guide]] — Steam-side integration ideas
