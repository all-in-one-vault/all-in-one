---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [app-building, teardown, streaming, creators]
source: claude-chat
cssclasses: [sec-teardowns]
type: teardown
summary: "Teardowns of the tools streamers and clip-makers use — OBS Studio, Streamlabs Desktop, Elgato Stream Deck + Marketplace, Overwolf/CurseForge, Descript and Opus Clip — with 2026 prices, plugin/marketplace models and what an indie can build on top of them — plus platform-side hooks (Twitch channel points, Hype Train, drops, chat bots, Streamer.bot), a creator-tool quality bar, an OBS browser-source alert widget and obs-websocket scene switcher, and go-live companions for Discord bots and Roblox games."
use-when: ["building a streamer tool, OBS plugin or Stream Deck plugin", "designing a free vs paid split for creators", "planning an in-game overlay app platform", "adding AI clipping or text-based editing", "choosing which creator ecosystem to integrate with first"]
level: intermediate
stack: [obs, stream-deck-sdk, overwolf, ffmpeg, windows]
---

# Creator and Streaming Tool Teardowns

> [!summary] TL;DR
> - **OBS Studio (33.0.3) is the free, open standard**; most paid creator tools are either OBS forks (Streamlabs), add-ons to it (plugins, Stream Deck), or services around it (alerts, clipping).
> - **Streamlabs Ultra (from $15.75/mo)** sells convenience and reach — multistreaming, themes, cloud storage, more automations — on top of a generous free desktop app.
> - **Hardware + marketplace** (Stream Deck + Elgato Marketplace of plugins, icons, profiles) turns a device into a platform; plugins for Discord, OBS and Teams are the flagship items.
> - **Overwolf** shows the in-game-app platform model: developers build overlay apps, earn mainly from ads, and the company also runs CurseForge mods.
> - **AI is eating editing:** Descript (edit video by editing text) and Opus Clip (auto-cut long streams into shorts) remove the most-hated chores.
> - Indie opportunity: **small, reliable plugins** for OBS/Stream Deck/Streamlabs reach creators where they already are — see [[Stream Deck and OBS Plugins Build Guide]].

## Use this note when
- You want to build something for streamers or clip-makers (plugin, overlay, alert tool, clipper, editor).
- You need price points and free/paid splits that creators accept.
- You're deciding between a standalone app and a plugin for an existing ecosystem.
- **Read instead:** [[Streamer Tools Build Guide - Twitch and YouTube]] for APIs; [[Screen Capture and Recording Tools Build Guide]] for capture code; [[Gaming and Social App Teardowns]] for Medal.tv; [[Affiliate and Creator Partnerships]] for marketing through creators.

**Block order:** What it is · Who uses it · Business model & price (2026-11) · Core loop · Hook features (with psychology) · Onboarding · UI look · Tech stack · What to steal · What to avoid. Marks: (v) verified on the vendor page on 2026-11-27, (gk) general knowledge, (3p) third-party, **unverified**.

---

## Comparison table

| App | Category | Price (2026-11) | Top hook | Main psychology | Extensibility | Watch-out |
|---|---|---|---|---|---|---|
| OBS Studio | Streaming/recording | Free, open source (v) | Scenes + sources, total control | Autonomy; competence | Plugin API, Lua/Python scripts (v) | Steep for beginners |
| Streamlabs Desktop | Streaming suite | Free; Ultra from $15.75/mo (v) | Themes + widgets in one app | Reduced effort; identity | App Store (v) | Upsell density |
| Stream Deck + Marketplace | Hardware control | Device price; Marketplace items free/paid (v partly) | One button = one action | Fitts's law; tactile reward | Plugins, icons, profiles (v) | Revenue share **unverified** |
| Overwolf | In-game app platform | Free for users (gk) | Game-aware overlays | Context; competence | App SDK (gk) | Ads and performance (gk) |
| Descript | Video/podcast editor | Freemium (price **unverified**) | Edit by editing the transcript | Reduced effort | — | Cloud dependency |
| Opus Clip | AI clipping | Freemium (price **unverified**) | Long video → shorts automatically | Labour saved; virality hope | — | Over-promised "virality" |

---

## OBS Studio

**What it is.** Free, open-source software for live streaming and recording on Windows, macOS and Linux (v).

**Who uses it.** Most streamers, YouTubers, teachers and anyone recording a screen; it's also the base for Streamlabs Desktop (gk).

**Business model & price (2026-11).** Free (GPL); funded by sponsors and donations (gk). Latest Windows installer **33.0.3** (v). Platforms: Windows 10/11, macOS 13+ (Intel and Apple silicon), Linux (v).

**Core loop.** *Trigger:* going live or recording → *Action:* pick a scene, press Start → *Reward:* a professional-looking stream → *Investment:* scene collections, profiles, plugins, hotkeys.

**Hook features (v unless marked)**

| Feature | Why it works | Psychology |
|---|---|---|
| Scenes made of sources (windows, images, text, browser, webcams, capture cards); unlimited scenes with custom transitions | Total creative control | Autonomy; IKEA effect |
| Audio mixer with per-source filters (noise gate, suppression, gain) and VST support | Sounds pro without hardware | Competence |
| **Studio Mode** — preview and adjust before going live | Safety net for live mistakes | Loss aversion addressed |
| **Multiview** — monitor up to 8 scenes | Broadcast-room feel | Mastery; identity |
| Hotkeys for scenes, start/stop, push-to-talk | Fast live control | Reduced effort |
| Dock-based UI, docks pop out to windows | Your own layout | Personalisation |
| Plugin API (native) + Lua/Python scripts | A huge ecosystem | Ecosystem lock-in |

**Onboarding (gk).** An **Auto-Configuration Wizard** runs a bandwidth/encoder test and picks settings; otherwise you start from a blank scene — beginners find this hard.

**UI look (gk).** Dark Qt interface ("Yami" theme); preview on top, docks for Scenes, Sources, Audio Mixer, Scene Transitions and Controls along the bottom.

**Tech stack (gk).** C/C++ with Qt; libobs core; FFmpeg and hardware encoders (NVENC, AMF, QuickSync); browser source via CEF.

**What to steal.** **Studio Mode** (preview before apply) for any risky change — e.g. preview a display profile before committing. **Auto-config wizard** that measures the machine. **Scriptability** (Lua/Python) for power users.

**What to avoid.** A blank first screen for beginners — seed a starter scene or template.

---

## Streamlabs Desktop

**What it is.** A streaming app built on OBS with built-in themes, alerts, widgets, chat bot and an app store, plus web services (tips, merch) (v, gk for OBS base). Owned by Logitech (gk).

**Who uses it.** Beginner and mid-size streamers who want everything in one app.

**Business model & price (2026-11, streamlabs.com/ultra — v).** Free desktop app; **Ultra "starting at $15.75/mo"**, with Black Friday codes (20% off the first year until 30 Nov 2026) and a **50% student discount for up to two years**.

| Free | Ultra adds |
|---|---|
| Streaming to popular platforms; **Dual Output** (one vertical + one horizontal stream); hundreds of free overlays/widget themes; Alert Box, Chat Box; limited App Store; **5 automations**; **100 lifetime Sidekick interactions**; **1 GB** cloud; Collab Cam for 1 guest; Cloudbot with moderation; tip page | **Multistreaming**; full overlay library incl. Reactive Overlays; custom tip page and named Cloudbot; full App Store; higher merch margins; Xbox console streaming; **10 automations**; **1,000 Sidekick interactions/month**; Stream Shift (switch devices mid-stream); **10 GB** cloud; Collab Cam up to 11; priority support |

**Core loop.** *Trigger:* stream time → *Action:* go live with a theme → *Reward:* alerts pop for follows/tips; chat reacts → *Investment:* themes, widgets, bot commands, tip history.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| One-click overlay themes | Look pro on day one | Identity; reduced effort |
| Alerts for follows/tips | Every viewer action is celebrated on stream | Social reward; reciprocity |
| Dual Output free (vertical + horizontal) | Reach TikTok/Shorts while streaming | Growth hope |
| Limits on automations, AI "Sidekick" and storage | Clear upgrade path | Limit-based gating |
| Student discount | Cheap goodwill | Reciprocity |

**UI look (gk).** Dark UI with Streamlabs mint/teal accents (`#80F5D2`-ish — **unverified**); editor similar to OBS with a theme library.

**What to steal.** **Gate quantities (automations, AI interactions, storage) and reach (multistream)**, keep the core free. Celebrate the *user's* audience actions (alerts), not just your app's.

**What to avoid.** Upsell density — many prompts and promo codes make a free tool feel like a store (inference from the page).

---

## Elgato Stream Deck + Marketplace

**What it is.** Programmable LCD-key controllers with the Stream Deck app, plus **Elgato Marketplace**, "the virtual marketplace made for creators", selling and giving away **plugins, icons and profiles** (v).

**Who uses it.** Streamers, video editors, developers and office users who want one-press actions.

**Business model & price (2026-11).** Hardware sales; Marketplace items (free and paid — split **unverified**); Black Friday 2026: 30% off selected Marketplace items (v). Creator revenue share not stated (**unverified**).

**Core loop.** *Trigger:* a repeated action (switch scene, mute, open app) → *Action:* press a key → *Reward:* instant, tactile, visible (the key icon changes) → *Investment:* profiles per app, plugins, custom icons.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Physical keys with live icons | Big target, instant feedback | Fitts's law; tactile reward |
| Plugins for Discord, OBS Studio, Microsoft Teams and more (v) | Controls apps you already use | Default effect |
| Icon packs (e.g. Figma, Luminous) and profiles (Notion, Photoshop) (v) | Setup looks and works great instantly | Identity; reduced effort |
| Profiles that switch with the active app (gk) | Right keys at the right time | Context automation |
| Multi-actions (gk) | One key, many steps | Competence |

**UI look (gk).** Dark app showing a virtual grid of keys; drag actions from a right-hand list onto keys; icon editor.

**Tech stack (gk).** Plugins use a WebSocket SDK with JavaScript/TypeScript (Node) or any language; manifest + property inspector HTML.

**What to steal.** **Ship a Stream Deck plugin for your app** (**S–M**) — it gives you a listing in a creator marketplace. **Icons and profiles as content** — cheap to make, sold or given away.

**What to avoid.** Plugins that poll your app constantly; use events over a local socket.

---

## Overwolf (and CurseForge)

**What it is.** A platform for in-game apps and overlays (stats trackers, build guides, recorders) with an SDK for developers; the company also runs **CurseForge** for game mods (gk). The fetched creators page returned 404, so details here are general knowledge.

**Who uses it.** Players of League of Legends, Fortnite, Valorant, Minecraft, WoW and others (gk); indie app developers.

**Business model & price (2026-11).** Free for users; developers earn mainly from **in-app ads** and optional subscriptions, with Overwolf taking a share (gk — share **unverified**). Overwolf has published large creator-payout totals in the past (gk — figure **unverified**).

**Core loop.** *Trigger:* a match starts → *Action:* the app reads game events and shows an overlay → *Reward:* better builds, stats, auto-recorded highlights → *Investment:* match history, settings, account link.

**Hook features (gk)**

| Feature | Why it works | Psychology |
|---|---|---|
| Game Events API (kills, deaths, match state) for approved games | Apps react to what happens | Context; competence |
| Overlay rendering approved with game studios | Lower ban risk than random injection | Trust |
| App store inside the client | Discovery | Social proof |
| Ad-funded free apps | No paywall for players | Reciprocity |

**What to steal.** If you want in-game overlays for big titles, **an approved platform reduces anti-cheat risk** compared with your own injection. Game-event-driven features (auto-clip on a kill) are the strongest gamer hooks.

**What to avoid.** Ads and extra processes in a performance-sensitive context — Overwolf apps get the same CPU/FPS complaints as Medal (gk).

---

## Descript

**What it is.** A video/podcast editor where you **edit the media by editing its transcript**, with AI tools (filler-word removal, Studio Sound, an AI assistant called Underlord — gk).

**Who uses it.** Podcasters, YouTubers, marketers, educators.

**Business model & price (2026-11).** Freemium with tiered subscriptions; prices **unverified** (not fetched).

**Price update (descript.com/pricing, checked 2026-11-28 — v; which figure is annual vs monthly is inferred from the "save up to 35%" note):**

| Plan | Price per person/month (annual / monthly) | Media minutes | AI credits | Export |
|---|---|---|---|---|
| Free | $0 | 60 min | 100 one-time | 720p, watermark |
| Hobbyist | $16 / $24 | 600 min (10 h) | 400/month | 1080p, no watermark |
| Creator | $24 / $35 | 1,800 min (30 h) | 800/month | 4K |
| Business | $50 / $65 | 2,400 min (40 h) | 1,500/month | 4K |
| Enterprise | Custom | Custom | Custom | — |

**Pricing mechanics worth copying.** Two meters, not one: *media minutes* (the cost of transcription and storage) and *AI credits* (the cost of model calls). Each meter is in a unit the buyer understands, and the free tier gives a one-time credit pot rather than a monthly one, so free users taste AI features without becoming a running cost. Export resolution and watermark are the visible gates.

**Core loop.** *Trigger:* raw recording → *Action:* delete words in the transcript → *Reward:* the video cuts itself → *Investment:* projects, voice clones, templates.

**Hook features (gk)**

| Feature | Why it works | Psychology |
|---|---|---|
| Text-based editing | Editing becomes word processing | Reduced effort; familiar mental model |
| One-click filler-word removal | Removes the most tedious job | Relief; competence |
| Studio Sound | Bad mic sounds good | Competence |

**What to steal.** **Map a hard task onto a familiar interaction** (text editing). For a gaming tool: edit a profile by editing a plain list, not a nested dialog.

**What to avoid.** Requiring cloud upload for every edit — offline users churn (inference).

---

## Opus Clip

**What it is.** An AI service that cuts long videos and streams into short vertical clips with captions and a predicted "virality score" (gk).

**Who uses it.** Streamers and podcasters who want Shorts/TikToks without editing.

**Business model & price (2026-11).** Freemium with credits (minutes of video processed); prices **unverified**.

**Price update (opus.pro/pricing, checked 2026-11-28 — v; page lists monthly prices only, credit amounts not shown):**

| Plan | Monthly | Notable gates |
|---|---|---|
| Free | $0 | Watermark on animated caption templates; exports kept 3 days; up to 1080p; 1 brand template; no virality score |
| Starter | $15 | Watermark-free; virality score; 1 brand template |
| Pro | $29 | Up to 4 brand templates; multi-platform scheduler; API (editing, scheduler, MCP connector); Zapier capped at 300 credits/month |
| Business | Custom | CMS integration; custom brand setup |

**Gating mechanics.** The *virality score* itself is a paid feature — the free tier gets the clips but not the ranking. Exports that expire after 3 days on Free create gentle urgency without deleting anything the user saved locally. The Pro tier sells **automation surface** (scheduler, API, MCP connector) rather than more AI quality — the same "reach and automation" logic as Streamlabs Ultra.

**Core loop.** *Trigger:* a finished stream → *Action:* paste the link → *Reward:* a dozen ready clips → *Investment:* brand templates, scheduled posts.

**Hook features (gk)**

| Feature | Why it works | Psychology |
|---|---|---|
| Auto-clips with captions | Hours of work in minutes | Labour saved |
| Virality score | Hope and ranking | Variable reward; optimism bias |
| Brand templates | Consistent look | Identity |

**What to steal.** **Credits measured in a unit creators understand** (minutes processed). Auto-detect highlights (same family as Medal auto-clipping).

**What to avoid.** Scores that imply guarantees ("viral") — users feel misled when clips flop.

---

## Platform-side hooks: Twitch, YouTube and chat bots (new, 2026-12-01)

The tools above sit on the streamer's PC; the hooks below live on the platforms and in chat. Indie tools win by **plugging into these loops**, not replacing them. Details are general knowledge (gk) as of 2026-12-01 and change often — check the platform docs before building.

| Hook | Platform | How it works (gk) | Psychology | What to steal |
|---|---|---|---|---|
| **Channel points** | Twitch | viewers earn points by watching; spend on custom rewards the streamer defines | endowed progress; reciprocity; viewer agency | earn-only currency spent on *interactions* (pick the next map, a sound) rather than items |
| **Hype Train** | Twitch | a burst of subs/bits fills levels with a visible countdown | collective goal; urgency; social proof | **shared progress bars with a timer** for any community goal (Discord server goals, Roblox server events) |
| **Predictions and polls** | Twitch | viewers bet channel points on outcomes or vote | involvement; low-stakes risk | low-stakes votes that change what happens next |
| **Drops** | Twitch | watching a stream unlocks an in-game item | variable reward; cross-promotion | link watch time or community activity to cosmetic rewards — see [[Gaming Companion and Creator Economy Teardowns]] |
| **Clips** | Twitch/YouTube | any viewer cuts a short clip | user-generated marketing | let *users* make the shareable moment |
| **Shorts from long video** | YouTube | creators cut vertical shorts from streams | reach | auto-suggested highlight timestamps (Opus Clip model) |
| **Chat commands and timers** | Nightbot, StreamElements, Streamer.bot (gk) | `!commands`, timed messages, loyalty points, mini-games | ritual; inside jokes | the same command vocabulary in a companion Discord bot ([[Discord Bot Features That Make a Great Bot]]) |
| **Alerts with personality** | Streamlabs/StreamElements | follow/sub/raid alerts with sound, animation and the viewer's name | recognition; status | a queue, a name, a sound — and a mute for the streamer |

**Streamer.bot (gk).** A free Windows app that turns events (chat, follows, rewards, OBS state) into actions (scene changes, sounds, HTTP calls) with a visual action editor. **Steal:** *trigger → condition → action* lists that power users chain themselves — the same shape as Discord automod rules and Roblox admin commands. Effort M.

## What great looks like for a creator tool (quality bar)

| Check | Pass looks like |
|---|---|
| Never breaks a live stream | crashes are isolated (plugin errors logged, not thrown into OBS); no blocking calls on the render thread |
| Zero-setup demo | a "Send test alert" button that works before any account is connected |
| Stream-safe by default | no personal info, file paths or notifications captured; a visible "live" state in the tool |
| Low resource use | measured CPU/GPU cost published; browser sources under ~5% CPU at idle (spec) |
| Recoverable | auto-reconnect to OBS WebSocket and platform APIs with backoff; state survives a restart |
| Streamer controls | one mute-all, one pause-alerts, per-alert volume |
| Works in the browser source | transparent background, fixed size (e.g. 1920×1080 canvas), no scrollbars |

## Build recipes (new)

### Alert widget as an OBS browser source (queue, sound, reduced motion)

Not run — check before use. Add the page as a Browser Source sized 1920×1080 with a transparent background.

```html
<!doctype html>
<meta charset="utf-8">
<style>
  html, body { margin: 0; background: transparent; overflow: hidden; font-family: system-ui, sans-serif; }
  #alert { position: absolute; left: 50%; top: 12%; transform: translate(-50%, -20px) scale(0.96);
           opacity: 0; padding: 18px 28px; border-radius: 14px; background: rgba(20,20,28,.88);
           color: #fff; font-size: 34px; font-weight: 800; box-shadow: 0 10px 30px rgba(0,0,0,.35);
           transition: opacity 167ms cubic-bezier(0,0,0,1), transform 250ms cubic-bezier(.2,0,0,1); }
  #alert.show { opacity: 1; transform: translate(-50%, 0) scale(1); }
  #alert small { display: block; font-size: 20px; font-weight: 600; opacity: .8; }
</style>
<div id="alert"></div>
<audio id="ding" src="ding.ogg" preload="auto"></audio>
<script>
  const queue = [];
  let busy = false;
  const el = document.getElementById('alert');
  const ding = document.getElementById('ding');
  const params = new URLSearchParams(location.search);
  const volume = Math.min(1, Math.max(0, Number(params.get('vol') ?? 0.5)));

  function esc(s) { return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

  async function next() {
    if (busy || queue.length === 0) return;
    busy = true;
    const a = queue.shift();
    el.innerHTML = `${esc(a.title)}<small>${esc(a.detail ?? '')}</small>`;   // never inject raw chat text
    ding.volume = volume; ding.currentTime = 0; ding.play().catch(() => {});
    el.classList.add('show');
    await new Promise(r => setTimeout(r, a.ms ?? 4000));
    el.classList.remove('show');
    await new Promise(r => setTimeout(r, 300));
    busy = false; next();
  }
  // Events arrive from your local tool over a WebSocket (or BroadcastChannel in testing).
  const ws = new WebSocket(params.get('ws') ?? 'ws://127.0.0.1:8765');
  ws.onmessage = e => { try { queue.push(JSON.parse(e.data)); next(); } catch {} };
</script>
```

Key details: escape every viewer-supplied string (names and messages are untrusted), queue alerts instead of overlapping them, and expose volume as a URL parameter so streamers tune it in OBS.

### Switch OBS scenes when a game starts (obs-websocket v5)

Not run — check before use. OBS 28+ ships obs-websocket v5 built in (gk); default port 4455.

```js
// npm i obs-websocket-js   (v5 client)
import OBSWebSocket from 'obs-websocket-js';

const obs = new OBSWebSocket();
await obs.connect('ws://127.0.0.1:4455', process.env.OBS_WS_PASSWORD);   // password from the user's OBS settings

export async function onGameStarted(gameName) {
  const { scenes } = await obs.call('GetSceneList');
  const target = scenes.find(s => s.sceneName === `Game - ${gameName}`) ?? scenes.find(s => s.sceneName === 'Gaming');
  if (target) await obs.call('SetCurrentProgramScene', { sceneName: target.sceneName });
}

obs.on('StreamStateChanged', ({ outputActive }) => {
  // turn on stream-safe mode in your tool while live
  setStreamSafe(outputActive);
});
obs.on('ConnectionClosed', () => setTimeout(() => obs.connect().catch(() => {}), 3000)); // simple retry
```

Never store the OBS password in plain text in a shared config; keep it in the OS credential store (see [[Security Code Review Checklist - Apps That Hold Secrets]]).

## Worked example 2 — a go-live companion for a Discord server and a Roblox game (new)

**Discord bot: "live now" announcements done well.**
- Trigger: the platform's stream-online event (Twitch EventSub or YouTube polling — see [[Streamer Tools Build Guide - Twitch and YouTube]]).
- Message: one embed in the server's accent colour with the stream title, game, thumbnail and a **Watch** link button; role ping only for an opt-in "Live alerts" role (button roles — [[Discord Bot UX - Commands, Components V2, Modals and Embeds]]).
- Polish: edit the same message to "Ended · 2 h 14 m · 3 clips" when the stream ends instead of posting again; rate-limit to one announcement per stream; let admins preview the message with `/live test`.
- Hype-train idea for servers: a weekly server goal ("1,000 messages in #general → everyone gets a cosmetic role colour") with a progress bar edited every few minutes.

**Roblox game: streamer-friendly features.**
- A **Streamer mode** toggle that hides player names above heads and in chat bubbles (privacy and anti-stream-sniping), and hides private-server codes.
- A **creator code** field in the shop that credits a creator for purchases in-game (check current Roblox rules on creator codes and affiliate programmes before building — unverified).
- **Clip moments:** rare drops trigger a 1-second slow-motion and a banner, which is what ends up in TikTok clips ([[Marketing a Roblox Game - TikTok, YouTubers, Ads and Sponsors]]).

## Common AI mistakes when building creator tools

| Mistake | Fix |
|---|---|
| Polling OBS or platform APIs every second | use obs-websocket events and EventSub/webhooks; poll only as a fallback with backoff |
| Rendering chat text as HTML in overlays | escape everything; treat names and messages as untrusted |
| Opaque background in browser sources | `background: transparent` on `html, body` |
| Overlapping alerts | queue with a minimum display time |
| Hard-coding scene names | let users map events to scenes in settings |
| Showing personal data while live | stream-safe mode on when OBS reports the stream as active |
| Assuming platform payouts or APIs are stable | check current docs; Twitch and YouTube change policies and endpoints often |

## Where an indie fits

| Opportunity | Ecosystem | Effort | Notes |
|---|---|---|---|
| OBS plugin (filter, source, dock) | OBS | M | C/C++ or Lua/Python scripts; see [[Stream Deck and OBS Plugins Build Guide]] |
| Stream Deck plugin for your app | Elgato Marketplace | S–M | JS/TS WebSocket SDK |
| Browser-source widget (alerts, stats) | OBS/Streamlabs | S | Plain HTML page users add as a source |
| Auto-clip on game events | Standalone or Overwolf | L | Replay buffer + event detection |
| Profile/scene switcher tied to games | OBS WebSocket | S–M | Switch scenes when a game starts |
| Vertical-format helper | Any | M | Dual output is now free in Streamlabs — compete elsewhere |

## Worked example

### Steal-and-adapt: applying 3 hooks from this note to an indie game and a screen-capture tray tool

Targets: a Godot/Unity indie game's settings menu (hook 1) and an example C#/.NET screenshot-and-recording tray tool (hooks 2–3). Each hook has a spec an AI can build from.

**Hook 1 — OBS Studio Mode → "Preview before apply" for an indie game's graphics settings.**
- Where: Settings → Graphics in the game's pause menu. Top bar has a segmented control `Live | Preview` (default `Preview` for display-mode and resolution changes, `Live` for everything else).
- In Preview, changes (resolution, window mode, render scale 50–100%, brightness 0.5–2.0) apply to the screen immediately but are flagged as uncommitted: a 4 px amber (`#F5A623`) strip runs along the top of the menu.
- Buttons: `Apply` (primary, Enter / gamepad A) and `Revert` (Esc / gamepad B). If the player does nothing for **15 s** after a change, auto-revert with a banner "Reverted to 1920×1080 — nothing saved" (copies Windows' "Keep these display settings?" safety net — a black screen at an unsupported mode can't trap the player).
- Data: `SettingsDraft { Values, StartedUtc, IsCommitted }` held in memory only; on Apply copy to `Settings` and write the config file.

**Hook 2 — Stream Deck plugin as a distribution channel (screen-capture tool).**
- Ship `com.example.capture.sdPlugin` with four actions: *Capture region*, *Capture active window*, *Start/stop recording*, *Hold to record* (key down = start, key up = stop and save).
- The plugin talks to the tray app over a local named pipe or `ws://127.0.0.1:PORT` with a per-install token (no polling — the app pushes `recordingChanged` events so the key icon updates within 50 ms).
- Key icons: 144×144 PNG at 2×, state label in 18 px bold, red dot while recording. Listing assets: 3 icons + 1 profile file, free on the Marketplace, with a "Get the app" link — the plugin is marketing.

**Hook 3 — Descript/Opus two-meter thinking → honest Pro limits (screen-capture tool).**
- Free: unlimited screenshots and local recordings, **3 upload destinations**. Pro (one-time, about $12–15 with regional prices set per store, see [[Pricing Models for Desktop Utilities]]): unlimited destinations, scheduled captures, Stream Deck "Hold to record", OBS link.
- Settings → *Plan* page shows a meter: "Upload destinations: 3 of 3 used" with a 6 px bar that turns amber at 100%; the upgrade link sits next to the meter, never in the capture path.
- OBS integration (Pro): when `obs-websocket` reports `StreamStarted`, switch to **stream-safe mode** (capture toasts hidden, notification area blurred in recordings) and show the tray tooltip "Stream-safe mode on (OBS live)". Never touch OBS scenes without an explicit toggle.

For a 2FA authenticator, the same Stream Deck trick works as a *Lock app* key and a *Copy code for the focused site* key, but only over an authenticated local channel — see [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]].

## Pitfalls
- **Competing with OBS head-on** — build on it instead.
- **Plugins that break on host updates** — pin SDK versions, test betas.
- **Encoding on the CPU** — creators notice dropped frames immediately; use NVENC/AMF/QuickSync.
- **Ads or heavy processes during streams** — any FPS drop is visible to an audience.
- **Over-promised AI** ("guaranteed viral").
- **Upsell clutter** in a live-production tool — keep prompts out of the go-live path.

## FAQ

**Should I build a standalone streamer app or a plugin?** Start with a plugin (OBS, Stream Deck or a browser-source widget): creators already run those hosts and the marketplace listing is free discovery. Go standalone only once the plugin proves demand. See [[Stream Deck and OBS Plugins Build Guide]].

**How do I talk to OBS from a C# app?** OBS 28+ ships `obs-websocket` v5 built in; connect to the local WebSocket (default port 4455, password in OBS Tools → WebSocket Server Settings) and subscribe to events such as `StreamStateChanged`. Never ship a hard-coded password.

**What can creators be charged for?** Reach (multistream), automation (more rules, scheduler, API), storage and AI minutes — all seen in Streamlabs Ultra, Descript and Opus Clip. The basic go-live path stays free everywhere.

**Is Overwolf worth targeting?** Only if you want in-game overlays for the big titles it supports and accept an ad-funded model. For a utility that doesn't draw in games (an audio switcher, a capture tool), it adds little. **Unverified:** current revenue share.

**How should a stream-time tool behave on performance?** Zero visible frame impact: no CPU encoding, no polling loops, no overlays unless asked. Publish idle CPU/RAM numbers ([[Delight and Polish Details]]).

**Do Stream Deck plugins need signing or review?** Marketplace listings go through Elgato's submission process; local sideloaded `.streamDeckPlugin` files install without it. Review rules and revenue share are **unverified** — check the developer portal.

**How do AI clippers price fairly?** In a unit creators understand (minutes processed), with a one-time free pot and a visible meter. Avoid promising virality; Opus Clip calls it a "score", not a guarantee.

**What's the fastest win for a gaming utility here?** A free Stream Deck plugin plus an "OBS live → streaming profile" toggle: both are S–M effort and put your app in front of creators.

**Should a creator tool be a Discord bot, an OBS plugin or a desktop app?** Follow where the action happens: alerts and widgets → browser source; scene control → obs-websocket; community announcements and loyalty → Discord bot; capture → desktop app. Many good tools are two of these sharing one backend.

**How do I keep an overlay safe from malicious chat names?** Escape every string before inserting it into HTML, cap lengths, and filter a blocklist; never use `innerHTML` with raw chat text.

**What is the most-copied platform hook?** A shared progress bar with a timer (Twitch Hype Train). It works for Discord server goals and Roblox server events too.

## Unverified / changes fast
- Twitch channel points, Hype Train, predictions and drops mechanics, Streamer.bot features and obs-websocket defaults (v5 built into OBS 28+, port 4455) are general knowledge as of 2026-12-01 — check the platform docs.
- Roblox creator-code and affiliate rules were not checked.
- Overwolf business details (creators page returned 404); CurseForge relationship details.
- Elgato Marketplace revenue share and free/paid split.
- Descript and Opus Clip prices and feature names.
- Streamlabs ownership and accent colour.
- OBS version moves several times a year.
- Descript annual vs monthly labelling is inferred; Opus Clip credit amounts per plan were not listed (checked 2026-11-28).

## Real-world references
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — open-source overlay, capture and hardware-control projects to read before building a plugin.
- [[Reference Repos - Windows Desktop Apps]] — tray apps and WPF/WinUI projects for the host side of a plugin bridge.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — how plugin hosts and editors structure extension APIs.
- OBS Studio source: https://github.com/obsproject/obs-studio — libobs, plugin and frontend layout.
- obs-websocket protocol: https://github.com/obsproject/obs-websocket — v5 protocol docs and event list.
- Stream Deck SDK docs: https://docs.elgato.com/streamdeck/sdk/ — plugin manifest, actions, property inspector.
- Descript pricing: https://www.descript.com/pricing · Opus Clip pricing: https://www.opus.pro/pricing

## Sources
- https://obsproject.com/ — version 33.0.3, platforms, features (checked 2026-11-27)
- https://streamlabs.com/ultra — Ultra price, free vs Ultra features (checked 2026-11-27)
- https://www.elgato.com/us/en/s/marketplace — item types, Black Friday offers (checked 2026-11-27)
- https://www.logitechg.com/en-us/innovation/g-hub.html — Streamlabs promoted by Logitech (checked 2026-11-27)
- https://www.overwolf.com/creators — returned 404 on 2026-11-27 (no facts taken)
- https://www.descript.com/pricing — plans, minutes, AI credits, export limits (checked 2026-11-28)
- https://www.opus.pro/pricing — plans, monthly prices, gated features (checked 2026-11-28)
- https://github.com/obsproject/obs-websocket/blob/master/docs/generated/protocol.md — obs-websocket v5 requests and events (not re-checked 2026-12-01)
- https://github.com/obs-websocket-community-projects/obs-websocket-js — JS client
- https://dev.twitch.tv/docs/eventsub/ — Twitch EventSub (stream online/offline, channel points)

## Related
- [[Discord Bot Features That Make a Great Bot]] · [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] · [[Marketing a Roblox Game - TikTok, YouTubers, Ads and Sponsors]] · [[Delight and Polish Details]]
- [[App Teardowns MOC]]
- [[Stream Deck and OBS Plugins Build Guide]] · [[Streamer Tools Build Guide - Twitch and YouTube]] · [[Screen Capture and Recording Tools Build Guide]]
- [[Gaming and Social App Teardowns]] · [[Gaming Companion and Creator Economy Teardowns]] · [[Peripheral and Hardware Suite Teardowns]]
- [[Affiliate and Creator Partnerships]] · [[Plugin and Extension Architectures]] · [[Feature Ideas Bank]]
