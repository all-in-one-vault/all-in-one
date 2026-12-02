---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [software, app-types, streaming-plugins]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "Build Elgato Stream Deck plugins with the TypeScript SDK (3.x current, Stream Deck 7.1+, Node 24) and Maker Console rules, OBS Lua/Python scripts, OBS native C plugins from obs-plugintemplate, and controlling OBS from your own app over obs-websocket v5."
use-when: ["building a Stream Deck plugin", "writing an OBS Lua or Python script", "controlling OBS scenes or the replay buffer from a desktop app", "deciding between an OBS script, native plugin and obs-websocket", "publishing to the Elgato Marketplace"]
stack: [typescript, nodejs, elgato-streamdeck-sdk, lua, python, c, obs-websocket, csharp]
level: intermediate
---

# Stream Deck and OBS Plugins Build Guide

> [!summary] TL;DR
> - **Stream Deck:** official SDK `@elgato/streamdeck` + CLI `@elgato/cli`. Docs show **SDK 3.x** as current (3.0.6), requiring **Stream Deck 7.1+** (`Software.MinimumVersion: "7.1"`) and supporting **Node.js 24** (added in Stream Deck 7.1). In 3.x, `Action` is a union: narrow with `isKey()` / `isDial()` before `setTitle`.
> - Publish through **Maker Console** (maker.elgato.com) to the Elgato Marketplace. Its rules from **2026-01-19**: new plugins must be **DRM compatible**, require **Stream Deck 6.9+** and use **manifest SDK version 3+** (as recorded earlier; the newer 7.1 floor of SDK 3 is stricter).
> - **OBS scripts** (Lua preferred, or Python) are tiny and live-reload. **Native plugins** (C/C++ via `obs-plugintemplate`) only for new sources, filters or encoders.
> - Often best: **don't live inside OBS at all**. Your desktop app controls OBS over **obs-websocket v5** (built into OBS 28+, default port **4455**).
> - Release every OBS object you acquire; never block OBS callbacks with network calls.

## Use this note when
- You want a physical button or dial that triggers or shows something in your app.
- You want to automate OBS (scenes, sources, text, replay buffer) or add a new OBS source/filter.
- Wrong note? Chat bots and browser-source overlays are in [[Streamer Tools Build Guide - Twitch and YouTube]]. Recording your own screen is [[Screen Capture and Recording Tools Build Guide]].

Part of [[App Types Playbook MOC]].

---

## Compare

| | **Stream Deck plugin** | **OBS script** | **OBS native plugin** | **obs-websocket client** |
|---|---|---|---|---|
| Language | TypeScript/Node (`@elgato/streamdeck`) | Lua (LuaJIT) or Python 3, loaded from Tools > Scripts | C/C++ against libobs | Any (JS, C#, Python) |
| Effort | Low to medium | Very low | High (per-OS builds, ABI tied to OBS versions) | Low |
| Use for | Keys, dials, touch strips that trigger or show things | Automating scenes/sources, timers, text updates | New sources, filters, outputs, encoders | Your app switching scenes, starting recording, reading stats |
| Lives | In the Stream Deck app (Node runtime) | Inside OBS | Inside OBS | In your own process |

## Decision guide
| If... | Do |
|---|---|
| You want a button for your desktop app | Stream Deck plugin that talks to the app (named pipe or localhost HTTP) |
| You want OBS to react to your app | obs-websocket from your app |
| A small OBS automation for yourself or to share | Lua script |
| You need GPU shaders, a new source type, an encoder | Native plugin |
| You need to show live data on stream | Browser source page served by your app ([[Streamer Tools Build Guide - Twitch and YouTube]]) |

---

## Stream Deck plugin

### Set up and layout
```powershell
npm install -g @elgato/cli
streamdeck create        # wizard scaffolds the plugin folder
npm run watch            # rebuilds and restarts the plugin on change
```
```text
counter/
  src/plugin.ts
  src/actions/increment-counter.ts
  com.you.counter.sdPlugin/
    manifest.json
    bin/plugin.js           # build output
    imgs/                   # plugin + action icons (and @2x)
    ui/increment.html       # property inspector (settings UI), optional
  rollup.config.mjs  package.json  tsconfig.json
```
Node version history: SDK 1.x READMEs say Node 20; SDK 2.1 README says **Node 24+ and Stream Deck 7.1+**; the 3.x upgrade guide says require Stream Deck 7.1. Match what you target. Upgrade with `npm i @elgato/streamdeck@latest @elgato/cli@latest`.

### Minimal working example: a counter key (SDK 3.x style)
**`src/actions/increment-counter.ts`**

Not run — check before use.
```ts
import { action, KeyDownEvent, SingletonAction, WillAppearEvent } from "@elgato/streamdeck";

type Settings = { count?: number };

@action({ UUID: "com.you.counter.increment" })
export class IncrementCounter extends SingletonAction<Settings> {
  override onWillAppear(ev: WillAppearEvent<Settings>): void | Promise<void> {
    // In SDK 3.x ev.action is a union (key, dial, Neo infobar); narrow before setTitle.
    if (ev.action.isKey()) return ev.action.setTitle(`${ev.payload.settings.count ?? 0}`);
  }

  override async onKeyDown(ev: KeyDownEvent<Settings>): Promise<void> {
    const count = (ev.payload.settings.count ?? 0) + 1;
    await ev.action.setSettings({ count });   // persisted per key instance
    await ev.action.setTitle(`${count}`);
  }
}
```
**`src/plugin.ts`**

Not run — check before use.
```ts
import streamDeck from "@elgato/streamdeck";
import { IncrementCounter } from "./actions/increment-counter";

streamDeck.actions.registerAction(new IncrementCounter());
streamDeck.connect();
```

**`com.you.counter.sdPlugin/manifest.json`** (shape from the schema; let `streamdeck create` generate yours)

Not run — check before use.
```json
{
  "$schema": "https://schemas.elgato.com/streamdeck/plugins/manifest.json",
  "Name": "Counter",
  "Version": "1.0.0.0",
  "Author": "You",
  "Description": "Counts key presses.",
  "UUID": "com.you.counter",
  "Icon": "imgs/plugin/marketplace",
  "Category": "Counter",
  "CodePath": "bin/plugin.js",
  "SDKVersion": 3,
  "Software": { "MinimumVersion": "7.1" },
  "OS": [
    { "Platform": "windows", "MinimumVersion": "10" },
    { "Platform": "mac", "MinimumVersion": "12" }
  ],
  "Nodejs": { "Version": "24", "Debug": "enabled" },
  "Actions": [
    {
      "Name": "Increment",
      "UUID": "com.you.counter.increment",
      "Icon": "imgs/actions/counter/icon",
      "Controllers": ["Keypad"],
      "States": [{ "Image": "imgs/actions/counter/key", "TitleAlignment": "middle" }]
    }
  ]
}
```
`SDKVersion`: use `3`. A manifest with `"SDKVersion": 3` and `Software.MinimumVersion: "7.1"` passed `streamdeck validate` and `pack` (CLI 1.10.6, SDK 3.0.7) on 2026-12-01; see [[Template - Stream Deck Plugin]]. Icons are referenced without extension; supply `.png` and `@2x.png` (or `.svg`).

### SDK 3.x changes to know
- `onDidReceiveSettings` / `onDidReceiveGlobalSettings` now fire **only when the property inspector changes settings**, not after `getSettings`. Old behaviour: set `streamDeck.settings.useLegacySettingsBehavior = true` before `connect()`.
- `getSettings` / `setSettings` no longer take a method generic; they use the `SingletonAction<Settings>` type.
- `Action` = `KeyAction | DialAction | NeoInfobarAction`; references need the settings type (`KeyAction<Settings>`).
- `streamDeck.system.getSecrets` was **removed**.
- New **Neo Infobar** actions: `"Controllers": ["Neo"]`, `isNeoInfobar()`, `setFeedbackLayout()`, `setFeedback()` (needs Stream Deck 7.6+).

### Key Stream Deck APIs
| Need | API |
|---|---|
| Events | `onWillAppear`, `onWillDisappear`, `onKeyDown`, `onKeyUp`, `onDialRotate`, `onDialDown`, `onTouchTap`, `onSendToPlugin` |
| Key visuals | `setTitle`, `setImage` (data URL or path), `setState`, `showOk`, `showAlert` |
| Dials (Stream Deck +) | `setFeedback`, `setFeedbackLayout` |
| Settings | Per key: `ev.action.setSettings` / `getSettings`; plugin-wide: `streamDeck.settings.setGlobalSettings` |
| Property inspector | HTML page (`PropertyInspectorPath`) using Elgato's sdpi-components (from memory) |
| Logging | `streamDeck.logger.info(...)`, logs folder inside the plugin |
| App monitoring | Manifest `ApplicationsToMonitor` + `streamDeck.system.onApplicationDidLaunch` |
| Deep links | `streamDeck.system.onDidReceiveDeepLink` (from memory) |

Debug by attaching VS Code to the Node inspector; restart with `streamdeck restart <plugin-uuid>`.

### Package and publish
1. `streamdeck validate` checks the manifest schema and layout. `streamdeck pack` validates and builds the `.streamDeckPlugin` file (`--dry-run` gives only a report).
2. Submit and manage the plugin in **Maker Console** (maker.elgato.com) for the Elgato Marketplace. An older docs page also describes submitting by email.
3. **Rules (per Maker Console, from 2026-01-19):** new plugins must be **DRM compatible**, require **Stream Deck 6.9+**, and use **manifest SDK version 3+**.
4. Assets: docs disagree on icon size (288x288 on the distribution page, 256x256 and 512x512 @2x in the style guide). The Marketplace gallery image is 1920x960. Use what Maker Console asks for at upload.

### Updates
Marketplace installs update through the Stream Deck app when you publish a new version in Maker Console. Bump `Version` (four-part) every release.

---

## OBS script

### Minimal working example (Lua): clock into a text source
Add via **Tools > Scripts > +**, then type the name of a Text (GDI+) source.

Not run — check before use.
```lua
obs = obslua
local source_name = ""

function script_description()
  return "Writes the current time into a text source every second."
end

function script_properties()
  local props = obs.obs_properties_create()
  obs.obs_properties_add_text(props, "source", "Text source name", obs.OBS_TEXT_DEFAULT)
  return props
end

function script_update(settings)
  source_name = obs.obs_data_get_string(settings, "source")
end

local function tick()
  local src = obs.obs_get_source_by_name(source_name)
  if src ~= nil then
    local data = obs.obs_data_create()
    obs.obs_data_set_string(data, "text", os.date("%H:%M:%S"))
    obs.obs_source_update(src, data)
    obs.obs_data_release(data)
    obs.obs_source_release(src)   -- always release what you get
  end
end

function script_load(settings)
  obs.timer_add(tick, 1000)
end

function script_unload()
  obs.timer_remove(tick)
end
```
Notes:
- Script exports OBS looks for: `script_description`, `script_load`, `script_unload`, `script_save`, `script_defaults`, `script_update`, `script_properties`, `script_tick`. Scripts can register hotkeys with `obs_hotkey_register_frontend`.
- Lua pre-imports `obslua`. Python must `import obspython`, and on Windows and macOS the Python install's architecture must match OBS. Set its path in the Python Settings tab.
- Lua is simpler and better integrated; Python has a bigger ecosystem. Both reload live.

### Same idea in Python (shape only)
Not run — check before use.
```python
import obspython as obs
import time

source_name = ""

def script_description():
    return "Writes the current time into a text source every second."

def script_properties():
    props = obs.obs_properties_create()
    obs.obs_properties_add_text(props, "source", "Text source name", obs.OBS_TEXT_DEFAULT)
    return props

def script_update(settings):
    global source_name
    source_name = obs.obs_data_get_string(settings, "source")

def tick():
    src = obs.obs_get_source_by_name(source_name)
    if src is not None:
        data = obs.obs_data_create()
        obs.obs_data_set_string(data, "text", time.strftime("%H:%M:%S"))
        obs.obs_source_update(src, data)
        obs.obs_data_release(data)
        obs.obs_source_release(src)

def script_load(settings):
    obs.timer_add(tick, 1000)

def script_unload():
    obs.timer_remove(tick)
```

---

## Controlling OBS from your app: obs-websocket v5
- Built into OBS since 28 (the obs-websocket project joined OBS). Enable in **Tools > WebSocket Server Settings**, set a password, default port **4455**.
- Protocol: JSON over WebSocket with `Hello` / `Identify` (SHA-256 challenge auth) / `Request` / `Event` messages, documented in `PROTOCOL.md` in the obs-websocket repo.
- Libraries: `obs-websocket-js` (Node), `obs-websocket-dotnet` (C#, from memory), `obsws-python` (Python, from memory).

Not run — check before use.
```js
// npm i obs-websocket-js   (v5 API)
import OBSWebSocket from "obs-websocket-js";

const obs = new OBSWebSocket();
await obs.connect("ws://127.0.0.1:4455", process.env.OBS_PASSWORD);

const { currentProgramSceneName } = await obs.call("GetCurrentProgramScene");
console.log("Live scene:", currentProgramSceneName);

obs.on("CurrentProgramSceneChanged", (e) => console.log("Switched to", e.sceneName));

await obs.call("SetCurrentProgramScene", { sceneName: "BRB" });
await obs.call("SaveReplayBuffer");            // replay buffer must be running
const stats = await obs.call("GetStats");      // cpu, fps, render/output skipped frames
console.log(stats.activeFps, stats.outputSkippedFrames);
```
Never hard-code the password; read it from your app's settings (protected with DPAPI, see [[Local Data Storage and Encryption]]).

---

## OBS native plugin (only if a script can't do it)
- Start from the official **obs-plugintemplate**: boilerplate source, a CMake project, CMake **presets** (e.g. `windows-x64`), GitHub Actions workflows, optional **Qt6** UI support (off by default). `buildspec.json` pins the OBS version you build against.
- A guide written against **OBS 32.0.4** warns the template's fetched OBS source doesn't always match the 32 series, and plugins built for a newer OBS may **not load in an older one**.
- Expect per-OS builds, code signing on Windows ([[Code Signing and SmartScreen]]) and rebuilds when OBS bumps its API.

Not run — check before use.
```c
// src/plugin-main.c - the smallest module OBS will load
#include <obs-module.h>

OBS_DECLARE_MODULE()
OBS_MODULE_USE_DEFAULT_LOCALE("my-plugin", "en-US")

bool obs_module_load(void)
{
    blog(LOG_INFO, "[my-plugin] loaded");
    // obs_register_source(&my_source_info);  // add a source/filter here
    return true;
}

void obs_module_unload(void)
{
    blog(LOG_INFO, "[my-plugin] unloaded");
}
```
```powershell
cmake --preset windows-x64
cmake --build --preset windows-x64 --config RelWithDebInfo
```
Install location on Windows (from memory, **unverified** for OBS 32): `C:\ProgramData\obs-studio\plugins\<name>\bin\64bit\` and `data\`.

### Distribute
Scripts are single files shared via GitHub or the OBS forums' Resources section. Native plugins ship an installer or zip per OS. Sign them on Windows.

---

## Monetise
- **Elgato Marketplace:** the DRM requirement suggests paid plugins are supported, but revenue share and payout terms weren't read (**unverified**).
- **Free plugin, paid app.** The Stream Deck key controls your paid desktop utility. Most reliable for a solo dev.
- **OBS:** mostly free and open source. OBS is GPL, and native plugins linking libobs are generally expected to be GPL-compatible (an inference; check with a licence expert, see [[Open Source, Closed Source and Licences]]). Monetise via donations, a paid companion app, or overlays and assets. An obs-websocket client in your own closed-source app doesn't link libobs.

---

## Feature ideas for this type
1. **Audio profile key**: shows the current output profile ("Speakers", "Headset", "Stream mix") and switches it on press, talking to your tray app.
2. **Match timer**: a dial sets a countdown, the key shows it, an OBS text source mirrors it.
3. **Replay-buffer clipper**: one key saves the replay buffer (obs-websocket `SaveReplayBuffer`) and renames the clip with the game name ([[Game Detection and Per-Game Profiles]]).
4. **"BRB" automation**: switches scene, mutes the mic, starts a break timer; same key undoes.
5. **Chat poll key**: starts a Twitch poll from a preset ([[Streamer Tools Build Guide - Twitch and YouTube]]).
6. **Stream health key**: turns red when OBS reports skipped frames (`GetStats`).
7. **Privacy key**: one press locks the PC, mutes the mic and switches OBS to a "Be right back" scene.
8. **Audio device dial**: rotate to pick output, press to apply.
9. **Roblox Studio key**: play/stop test session via Studio's shortcuts or your plugin bridge ([[Roblox Dev Tooling]]).
10. **OBS scene auto-switcher script**: switches scene when a chosen game window gains focus.

## Good existing examples to study
- Elgato's official sample plugins on GitHub (`elgatosf`), including the SDK's own examples.
- **Advanced Scene Switcher** (OBS plugin): automation at scale.
- **Move** transition plugin and **StreamFX** history: native plugin build/maintenance lessons.
- **Touch Portal** and **Loupedeck/Logitech** plugin SDKs: same idea, other hardware.

## Worked example
**Build a small real one end to end: an "Audio profile" Stream Deck key for an audio-switcher tray app.** The key shows the active output profile name, cycles to the next profile on press, and turns into an alert icon if the tray app is not running. It talks to the tray app over the same named pipe the Command Palette extension uses (`\\.\pipe\AudioSwitcherTray`), with one extra `status` command.

1. `streamdeck create` with UUID `com.yourname.audioprofile`, one action `com.yourname.audioprofile.cycle`.
2. Tray app: extend its pipe server to answer `status` (current profile + list) and `next`. One line in, one JSON line out.
3. Plugin: a tiny pipe client using Node's `net` module (named pipes are supported on Windows), polled every 3 s only while a key is visible.
4. Manifest: `"OS": [{ "Platform": "windows", "MinimumVersion": "10" }]` only, since the tray app is Windows-only.
5. `streamdeck validate`, `streamdeck pack com.yourname.audioprofile.sdPlugin`, upload to Maker Console with the note "requires the audio switcher app for Windows".

Not run — check before use.
```csharp
// Tray app side: line-based pipe server (one client at a time is enough for a key)
using System.IO.Pipes;
using System.Text.Json;

public sealed class ProfilePipeServer(ProfileService profiles)
{
    public async Task RunAsync(CancellationToken ct)
    {
        while (!ct.IsCancellationRequested)
        {
            await using var pipe = new NamedPipeServerStream("AudioSwitcherTray", PipeDirection.InOut, 4,
                PipeTransmissionMode.Byte, PipeOptions.Asynchronous | PipeOptions.CurrentUserOnly);
            await pipe.WaitForConnectionAsync(ct);
            using var reader = new StreamReader(pipe);
            await using var writer = new StreamWriter(pipe) { AutoFlush = true };
            var line = (await reader.ReadLineAsync(ct))?.Trim() ?? "";
            object reply = line switch
            {
                "status" => new { ok = true, current = profiles.Current, all = profiles.Names },
                "next"   => new { ok = true, current = profiles.ApplyNext() },
                _ when line.StartsWith("apply ") => new { ok = profiles.TryApply(line[6..]), current = profiles.Current },
                _ => new { ok = false, error = "unknown command" },
            };
            await writer.WriteLineAsync(JsonSerializer.Serialize(reply));
        }
    }
}
```
`PipeOptions.CurrentUserOnly` stops other accounts on the PC connecting. Older clients that only send `apply X` and close keep working, so the Command Palette extension does not break.

Not run — check before use.
```ts
// src/tray-client.ts
import net from "node:net";

export type Status = { ok: boolean; current?: string; all?: string[]; error?: string };

export function ask(command: string, timeoutMs = 800): Promise<Status> {
  return new Promise((resolve, reject) => {
    const sock = net.connect("\\\\.\\pipe\\AudioSwitcherTray");
    let buf = "";
    const timer = setTimeout(() => { sock.destroy(); reject(new Error("timeout")); }, timeoutMs);
    sock.on("connect", () => sock.write(command + "\n"));
    sock.on("data", (d) => {
      buf += d.toString("utf8");
      const nl = buf.indexOf("\n");
      if (nl >= 0) { clearTimeout(timer); sock.end(); resolve(JSON.parse(buf.slice(0, nl))); }
    });
    sock.on("error", (e) => { clearTimeout(timer); reject(e); });   // ENOENT = tray app not running
  });
}
```

Not run — check before use.
```ts
// src/actions/cycle-profile.ts
import streamDeck, { action, KeyDownEvent, SingletonAction, WillAppearEvent, WillDisappearEvent } from "@elgato/streamdeck";
import { ask } from "../tray-client";

@action({ UUID: "com.yourname.audioprofile.cycle" })
export class CycleProfile extends SingletonAction {
  private timer: NodeJS.Timeout | undefined;

  override onWillAppear(_ev: WillAppearEvent): void {
    this.refresh();
    this.timer ??= setInterval(() => this.refresh(), 3000);      // poll only while visible
  }

  override onWillDisappear(_ev: WillDisappearEvent): void {
    if ([...this.actions].length === 0 && this.timer) { clearInterval(this.timer); this.timer = undefined; }
  }

  override async onKeyDown(ev: KeyDownEvent): Promise<void> {
    try {
      const s = await ask("next");
      if (ev.action.isKey()) { await ev.action.setTitle(s.current ?? "?"); await ev.action.showOk(); }
    } catch {
      await ev.action.showAlert();                               // tray app not running
    }
  }

  private async refresh(): Promise<void> {
    let title = "Off";
    try { title = (await ask("status")).current ?? "?"; }
    catch (e) { streamDeck.logger.debug(`tray not reachable: ${(e as Error).message}`); }
    for (const a of this.actions) if (a.isKey()) await a.setTitle(title);
  }
}
```
Register it in `plugin.ts` as in the counter example. `this.actions` lists every visible instance of the action in SDK 2+/3 (**unverified** exact behaviour at disappear time; test with two keys on two pages). Profile names longer than about 8 characters wrap badly on a key; set `TitleAlignment` to `bottom` and draw an icon per profile with `setImage` later.

## What great looks like (acceptance bar)
| Area | Stream Deck plugin | OBS script / plugin / websocket client |
|---|---|---|
| Feedback | Every key shows live state (title or image) within 300 ms of a change; `showOk`/`showAlert` on success/failure | Status visible in OBS (log lines, a dock, or a text source); errors in the script log, never silent |
| Offline | Clear "app not running" / "OBS not connected" icon state, automatic reconnect with back-off | Reconnects to obs-websocket after OBS restarts; never crashes OBS |
| Settings | Property inspector with labels, defaults, validation and a "Test" button; global settings for shared connection info | Script properties with defaults (`script_defaults`), descriptions, and sensible ranges |
| Cost | Polls only while keys are visible (`onWillAppear`/`onWillDisappear`); no busy loops | Timer callbacks under 1 ms; no network or disk I/O on the graphics thread |
| Visuals | 144×144 key images (or SVG), @2x icons, readable at arm's length, dark and light key art | Text sources use outline/shadow for readability on stream |
| Multi-device | Works on Stream Deck, XL, Mini, +, Neo, mobile (where controllers apply) | Works on Windows, macOS and Linux OBS builds (scripts) |
| Security | Secrets (OBS password, API tokens) in plugin global settings, never logged | obs-websocket password required; your client binds only to `127.0.0.1` unless the user opts in |
| Listing | Clear category, screenshots of keys in use, changelog, support link | README with GIF, tested OBS versions listed |

## What the best plugins of this type do (feature benchmark)
| Feature | Seen in | Lesson |
|---|---|---|
| Live state on the key (album art, mute state, scene name) | Spotify, Discord, OBS Studio official Stream Deck plugins | A key that shows state replaces a glance at another app |
| Multi-actions and toggles with two states | Elgato built-ins (Multi Action, Multi Action Switch) | Design actions that compose well |
| Dials with live feedback layouts | Elgato Volume Controller, Wave Link | Stream Deck + dials need fine, visible control |
| Rule-based automation | OBS Advanced Scene Switcher | Conditions + actions is the power-user pattern |
| Animated, eased transitions | Move transition plugin | Polish on stream is a feature |
| Per-source recording / extra outputs | Source Record, Aitum Multistream | Creators pay attention to output flexibility |
| Browser docks for custom control panels | OBS custom browser docks, Streamer.bot docks | A web UI inside OBS is cheap to build |
| One plugin bridging many apps | Touch Portal, Streamer.bot | Integration breadth wins over depth for many users |

## Property inspector with sdpi-components
Elgato's **sdpi-components** give native-looking settings with automatic two-way binding to action settings (library and attribute names from memory, **unverified** current version).

Not run — check before use.
```html
<!-- com.you.counter.sdPlugin/ui/increment.html -->
<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <script src="sdpi-components.js"></script>   <!-- vendor the file into the plugin; no remote scripts -->
</head>
<body>
  <sdpi-item label="Step">
    <sdpi-range setting="step" min="1" max="10" default="1" showlabels></sdpi-range>
  </sdpi-item>
  <sdpi-item label="Label">
    <sdpi-textfield setting="label" placeholder="Deaths"></sdpi-textfield>
  </sdpi-item>
  <sdpi-item label="OBS password">
    <sdpi-password setting="obsPassword" global></sdpi-password>   <!-- global = shared by all keys -->
  </sdpi-item>
  <sdpi-item label="">
    <sdpi-button onclick="SDPIComponents.streamDeckClient.send('sendToPlugin', { event: 'test' })">Test connection</sdpi-button>
  </sdpi-item>
</body>
</html>
```
Add `"PropertyInspectorPath": "ui/increment.html"` to the action in `manifest.json`, and handle the button in the action's `onSendToPlugin`.

## Drawing dynamic key images (SVG data URLs)
Not run — check before use.
```ts
function keySvg(title: string, value: string, colour = "#22C55E") {
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 144 144">
    <rect width="144" height="144" rx="16" fill="#111827"/>
    <rect x="8" y="112" width="128" height="24" rx="6" fill="${colour}"/>
    <text x="72" y="44" font-family="Segoe UI, Arial" font-size="22" fill="#9CA3AF" text-anchor="middle">${esc(title)}</text>
    <text x="72" y="92" font-family="Segoe UI, Arial" font-size="44" font-weight="700" fill="#F9FAFB" text-anchor="middle">${esc(value)}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf8,${encodeURIComponent(svg)}`;
}
// in an action: if (ev.action.isKey()) await ev.action.setImage(keySvg("Deaths", String(count)));
```
Throttle `setImage` to a few updates per second per key; each call is sent over the Stream Deck socket.

## Dials and touch strip (Stream Deck +)
Not run — check before use.
```ts
import { action, DialRotateEvent, DialDownEvent, SingletonAction, WillAppearEvent } from "@elgato/streamdeck";
type S = { volume?: number };

@action({ UUID: "com.you.mixer.volume" })
export class VolumeDial extends SingletonAction<S> {
  override async onWillAppear(ev: WillAppearEvent<S>) {
    if (!ev.action.isDial()) return;
    await ev.action.setFeedbackLayout("$B1");                 // built-in layout: title, value, bar (from memory)
    await ev.action.setFeedback({ title: "Music", value: `${ev.payload.settings.volume ?? 50}%`, indicator: { value: ev.payload.settings.volume ?? 50 } });
  }
  override async onDialRotate(ev: DialRotateEvent<S>) {
    const v = Math.min(100, Math.max(0, (ev.payload.settings.volume ?? 50) + ev.payload.ticks * 2));
    await ev.action.setSettings({ volume: v });
    await ev.action.setFeedback({ value: `${v}%`, indicator: { value: v } });
    await setAppVolume(v);                                    // talk to your app; debounce in real code
  }
  override async onDialDown(ev: DialDownEvent<S>) { await toggleMute(); }
}
declare function setAppVolume(v: number): Promise<void>;
declare function toggleMute(): Promise<void>;
```
Manifest action: `"Controllers": ["Encoder"]` and an `"Encoder": { "layout": "$B1", "TriggerDescription": { "Rotate": "Volume", "Push": "Mute" } }` block (names from memory; let `streamdeck create` or the schema guide you).

## OBS scripts reacting to OBS events
Not run — check before use.
```lua
obs = obslua

local function on_event(event)
  if event == obs.OBS_FRONTEND_EVENT_RECORDING_STARTED then
    obs.script_log(obs.LOG_INFO, "Recording started")
  elseif event == obs.OBS_FRONTEND_EVENT_REPLAY_BUFFER_SAVED then
    local path = obs.obs_frontend_get_last_replay()          -- OBS 27+ (from memory)
    obs.script_log(obs.LOG_INFO, "Replay saved: " .. tostring(path))
  elseif event == obs.OBS_FRONTEND_EVENT_SCENE_CHANGED then
    local scene = obs.obs_frontend_get_current_scene()
    obs.script_log(obs.LOG_INFO, "Scene: " .. obs.obs_source_get_name(scene))
    obs.obs_source_release(scene)
  end
end

function script_load(settings)
  obs.obs_frontend_add_event_callback(on_event)
end
```
Frontend callbacks run on the UI thread; keep them fast and hand anything slow (HTTP, file moves) to your companion app via obs-websocket events instead.

## obs-websocket from C# (desktop apps)
Not run — check before use.
```csharp
// Minimal v5 client without a library: Hello -> Identify (auth) -> Request
using System.Net.WebSockets;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;

static async Task<ClientWebSocket> ConnectObsAsync(string password, CancellationToken ct)
{
    var ws = new ClientWebSocket();
    ws.Options.AddSubProtocol("obswebsocket.json");
    await ws.ConnectAsync(new Uri("ws://127.0.0.1:4455"), ct);
    var hello = await ReceiveAsync(ws, ct);                                  // op 0
    var identify = new JsonObject { ["op"] = 1, ["d"] = new JsonObject { ["rpcVersion"] = 1, ["eventSubscriptions"] = 0 } };
    if (hello["d"]?["authentication"] is JsonObject auth)
    {
        string B64Sha(string s) => Convert.ToBase64String(SHA256.HashData(Encoding.UTF8.GetBytes(s)));
        var secret = B64Sha(password + auth["salt"]!.GetValue<string>());
        identify["d"]!["authentication"] = B64Sha(secret + auth["challenge"]!.GetValue<string>());
    }
    await SendAsync(ws, identify, ct);
    var identified = await ReceiveAsync(ws, ct);                             // op 2, or the socket closes on bad auth
    if (identified["op"]?.GetValue<int>() != 2) throw new InvalidOperationException("OBS auth failed");
    return ws;
}

static Task SendAsync(ClientWebSocket ws, JsonNode msg, CancellationToken ct) =>
    ws.SendAsync(Encoding.UTF8.GetBytes(msg.ToJsonString()), WebSocketMessageType.Text, true, ct);

static async Task<JsonNode> ReceiveAsync(ClientWebSocket ws, CancellationToken ct)
{
    var buf = new byte[64 * 1024]; using var ms = new MemoryStream();
    WebSocketReceiveResult r;
    do { r = await ws.ReceiveAsync(buf, ct); ms.Write(buf, 0, r.Count); } while (!r.EndOfMessage);
    return JsonNode.Parse(ms.ToArray())!;
}
// Request: { "op": 6, "d": { "requestType": "SaveReplayBuffer", "requestId": "<guid>" } } -> response op 7 with the same requestId.
```
The auth formula (base64 SHA-256 of password+salt, then of that+challenge) is from obs-websocket `PROTOCOL.md` as remembered; check it. Libraries save time, but this shows exactly what crosses the wire.

## Second worked example: a Discord bot that clips the stream (`/clip`)
A different kind of project: a small Discord bot running on the streamer's PC. A moderator types `/clip` in the community server; the bot tells OBS to save the replay buffer, waits for the file, and posts it to a `#clips` channel (if under the upload limit) or posts the file name and a link to where the streamer will upload it. It uses obs-websocket from Node and discord.js.

Not run — check before use.
```ts
// clipbot.ts — npm i discord.js obs-websocket-js ; Node 22+
import { Client, GatewayIntentBits, AttachmentBuilder, SlashCommandBuilder, REST, Routes, PermissionFlagsBits } from "discord.js";
import OBSWebSocket from "obs-websocket-js";
import { stat } from "node:fs/promises";
import { basename } from "node:path";

const obs = new OBSWebSocket();
async function ensureObs() {
  if (obs.identified) return;
  await obs.connect("ws://127.0.0.1:4455", process.env.OBS_PASSWORD);
}

const cmd = new SlashCommandBuilder().setName("clip").setDescription("Save the last moments of the stream")
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages);       // mods only by default
await new REST().setToken(process.env.DISCORD_TOKEN!)
  .put(Routes.applicationGuildCommands(process.env.APP_ID!, process.env.GUILD_ID!), { body: [cmd.toJSON()] });

const client = new Client({ intents: [GatewayIntentBits.Guilds] });
let lastClip = 0;

client.on("interactionCreate", async (i) => {
  if (!i.isChatInputCommand() || i.commandName !== "clip") return;
  if (Date.now() - lastClip < 30_000) return i.reply({ content: "Clip cooldown: try again in a few seconds.", ephemeral: true });
  lastClip = Date.now();
  await i.deferReply();                                                  // OBS + file write take longer than 3 s
  try {
    await ensureObs();
    const { outputActive } = await obs.call("GetReplayBufferStatus");
    if (!outputActive) return i.editReply("Replay buffer is not running in OBS.");
    const saved = new Promise<string>((resolve, reject) => {
      const t = setTimeout(() => reject(new Error("timeout")), 15_000);
      obs.once("ReplayBufferSaved", (e) => { clearTimeout(t); resolve(e.savedReplayPath); });
    });
    await obs.call("SaveReplayBuffer");
    const path = await saved;
    const { size } = await stat(path);
    if (size < 10 * 1024 * 1024) {                                        // conservative: check your server's upload limit
      await i.editReply({ content: `Clip by ${i.user}`, files: [new AttachmentBuilder(path, { name: basename(path) })] });
    } else {
      await i.editReply(`Saved \`${basename(path)}\` (${(size / 1048576).toFixed(0)} MB): too large to upload here.`);
    }
  } catch (e) {
    await i.editReply("Could not reach OBS. Is it open with the WebSocket server enabled?");
  }
});
await client.login(process.env.DISCORD_TOKEN);
```
Production notes: the `ReplayBufferSaved` event and `savedReplayPath` field are from obs-websocket v5 as remembered (**unverified**); run the bot as a tray app alongside OBS; never expose obs-websocket to the internet. Discord-side design (permissions, cooldowns, ephemeral replies) follows [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] and [[Discord Bot Security, Permissions and Abuse Prevention]].

## Common AI mistakes on Stream Deck and OBS work
1. **Writing Stream Deck SDK 1.x/2.x code** (`ev.action.setTitle` without `isKey()` narrowing) against SDK 3.x.
2. **Inventing manifest fields** instead of generating with `streamdeck create` and running `streamdeck validate`.
3. **Polling the app every 100 ms for every key** even when not visible.
4. **Loading remote scripts in a property inspector.** Vendor them.
5. **Forgetting `obs_source_release` / `obs_data_release`** in scripts, leaking memory every tick.
6. **Doing HTTP calls inside OBS callbacks**, freezing OBS's UI or render thread.
7. **Using obs-websocket v4 request names** (`SetCurrentScene`) with a v5 server (`SetCurrentProgramScene`).
8. **Shipping an OBS native plugin built against a newer OBS** than users run.
9. **Binding obs-websocket to all interfaces without a password.**
10. **Assuming the Marketplace accepts any SDK version**; check Maker Console's current floor.

---

## Pitfalls
- **Stream Deck:** settings are per key instance; global settings are separate. Don't hold state in module globals when users place several keys. Keep plugin start-up light; it runs whenever Stream Deck runs.
- **SDK 3 upgrade** breaks code that called `setTitle` on an un-narrowed `Action` or relied on `onDidReceiveSettings` after `getSettings`.
- **OBS:** every `obs_get_source_by_name` needs `obs_source_release`, or you leak references and OBS can hang on exit. Never block timer/tick callbacks with network calls.
- **Python in OBS** is a common support headache (version and architecture mismatch). Prefer Lua for public scripts.
- **obs-websocket disabled by default** on fresh installs; your app must explain how to enable it and enter the password.
- **Native plugin ABI**: built against OBS 32 may fail on 31.
- **v4 vs v5 obs-websocket** request names differ; OBS 28+ ships v5 only.
- **Property inspector remote scripts** may be rejected and break offline; vendor libraries.
- **`setImage` flooding**: throttle per key.
- **Replay buffer not started**: `SaveReplayBuffer` fails; check `GetReplayBufferStatus` first.

## Checklist
- [ ] Stream Deck: `streamdeck validate` and `pack` clean; icons @1x/@2x; `Software.MinimumVersion` set
- [ ] Stream Deck: DRM-compatible build for Maker Console; version bumped
- [ ] OBS script: all acquired objects released; timers removed in `script_unload`
- [ ] obs-websocket client: reconnect with backoff; password stored encrypted
- [ ] Native plugin: built per OS against the OBS version you support; signed on Windows
- [ ] Keys show live state and an offline state; polling only while visible
- [ ] Property inspector validates input and has a test button
- [ ] OBS scripts release every acquired object; no I/O in callbacks
- [ ] obs-websocket client handles reconnects and v5 auth

## Quick reference
| Task | Command / value |
|---|---|
| Scaffold Stream Deck plugin | `streamdeck create` |
| Dev loop | `npm run watch` |
| Validate / pack | `streamdeck validate`, `streamdeck pack <dir>.sdPlugin` |
| Restart plugin | `streamdeck restart <uuid>` |
| OBS scripts | Tools > Scripts |
| obs-websocket port | 4455 |
| Build OBS plugin | `cmake --preset windows-x64` |

## FAQ
**What does it cost to publish on the Elgato Marketplace?**
Maker Console account setup is free as far as checked; revenue share and payout terms for paid plugins were not confirmed (**unverified**). Many makers keep the plugin free and sell the desktop app.

**Which SDK version should a new plugin target?**
SDK 3.x with `SDKVersion: 3` and `Software.MinimumVersion: "7.1"`, Node 24. Maker Console rules from 2026-01-19 require SDK 3+ and DRM-compatible builds.

**Can a Stream Deck plugin talk to my desktop app?**
Yes: named pipes on Windows (as in the worked example), localhost HTTP, or WebSocket. Keep it local and authenticated, or limited to the current user.

**OBS script, native plugin or obs-websocket?**
Script for small automations, obs-websocket when your own app drives OBS, native plugin only for new sources, filters or encoders.

**Is obs-websocket on by default?**
No on fresh installs. Your app must explain Tools > WebSocket Server Settings, the port (4455) and the password.

**Can I sell an OBS plugin?**
Native plugins link libobs (GPL), so closed-source paid plugins are legally risky. Sell an external app that uses obs-websocket instead.

**Does the Stream Deck plugin run all the time?**
Yes, whenever the Stream Deck app runs, so keep start-up light and stop polling when no keys are visible.

**Does it work on Mac?**
Only if your plugin and anything it talks to work there. List only the OSes you test in the manifest.
**How do I make a key show an image that changes?**
Build an SVG (or PNG via a canvas library) and pass a data URL to `setImage`; throttle updates. Use `setTitle` for plain text.

**Can I add a custom panel inside OBS without a native plugin?**
Yes: a custom browser dock (View > Docks > Custom Browser Docks) pointing at a local page your app serves, which talks to OBS through obs-websocket.

**Do Stream Deck plugins work on the Stream Deck mobile app?**
Keypad actions generally do; dials and Neo infobars only apply to hardware that has them. Test each controller type you declare.

---

## Unverified / changes fast
- Maker Console rules (dated 2026-01-19) were recorded in the earlier version of this note and not re-fetched this session.
- Marketplace revenue share; icon sizes.
- obs-websocket .NET/Python library names; OBS 32 plugin install path.
- sdpi-components element names and version; built-in feedback layout IDs (`$B1`); Encoder manifest block names.
- obs-websocket v5 auth formula, `ReplayBufferSaved` field names; `obs_frontend_get_last_replay` availability.

## Real-world references
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — OBS and streaming-hardware projects to study.
- [[Platform Policies and Guidelines Directory]] — Elgato and OBS distribution rules.
- [[Cookbook - TypeScript and Node Everyday Tasks]] — Node patterns used by Stream Deck plugins.
- [[Template - TypeScript Monorepo]] — if the plugin shares code with other TS shells.
- Stream Deck SDK docs: https://docs.elgato.com/streamdeck/sdk/
- obs-websocket protocol: https://github.com/obsproject/obs-websocket/blob/master/docs/generated/protocol.md
- OBS scripting docs: https://docs.obsproject.com/scripting

## Sources
- https://github.com/elgatosf/streamdeck — SDK repo (README still says Node 20; likely stale).
- https://cdn.jsdelivr.net/npm/@elgato/streamdeck@2.1.0/README.md — Node 24+, Stream Deck 7.1+.
- https://docs.elgato.com/streamdeck/sdk/references/changelog — SDK docs 3.0.6 current; Node 24 support added in Stream Deck 7.1 (checked 2026-11).
- https://docs.elgato.com/streamdeck/sdk/releases/upgrading/v3 — 3.x breaking changes, `Software.MinimumVersion` 7.1, Neo Infobar (checked 2026-11).
- https://docs.elgato.com/streamdeck/sdk/releases/upgrading/v2 — 2.x upgrade guide.
- https://schemas.elgato.com/streamdeck/plugins/manifest.json — manifest schema.
- https://docs.elgato.com/streamdeck/sdk/guides/actions — actions guide.
- https://docs.elgato.com/streamdeck/cli/commands/validate and https://docs.elgato.com/streamdeck/cli/commands/pack — CLI.
- https://docs.elgato.com/sdk/plugins/distribution and https://docs.elgato.com/guidelines/stream-deck/plugins — distribution and assets.
- https://maker.elgato.com/ — Maker Console rules (2026-01-19 requirements).
- https://docs.obsproject.com/scripting and https://obsproject.com/kb/scripting-guide — OBS scripting.
- https://obsproject.com/wiki/Scripting-Tutorial-Source-Shake — scripting tutorial.
- https://obsproject.com/es/blog/obs-studio-and-obs-websocket-join-forces — obs-websocket bundled with OBS.
- https://qiita.com/AllegroMoltoV/items/bdb672f2b8d33acdd20e — obs-plugintemplate on OBS 32.0.4, presets, version mismatch warning.
- https://github.com/aj1126/obs-plugintemplate — template contents (CMake, Actions, optional Qt6).
- https://github.com/elgatosf/sdpi-components — property inspector components (from memory, not re-fetched 2026-12-01).
- https://docs.elgato.com/streamdeck/sdk/ — dials, feedback layouts, actions (from memory).
- https://github.com/obsproject/obs-websocket/blob/master/docs/generated/protocol.md — v5 protocol, auth, requests and events (from memory).
- https://docs.obsproject.com/reference-frontend-api — frontend events for scripts (from memory).

## Related
- [[Streamer Tools Build Guide - Twitch and YouTube]] · [[Screen Capture and Recording Tools Build Guide]]
- [[IPC and Background Workers]] — key to tray-app bridge
- [[Gaming Companion and Creator Economy Teardowns]] · [[Affiliate and Creator Partnerships]]
- [[Open Source, Closed Source and Licences]]
- [[App Types Playbook MOC]]
