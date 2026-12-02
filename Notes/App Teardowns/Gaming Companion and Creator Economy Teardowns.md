---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [app-building, teardown, gaming-companions]
source: claude-chat
cssclasses: [sec-teardowns]
type: teardown
summary: "Teardowns of the gaming companion layer (NVIDIA App overlay, Xbox Game Bar widgets, Steam Deck Quick Access Menu + Decky Loader) and the creator economies behind customisation apps (Wallpaper Engine Workshop, Rainmeter skins, Discord shop), with overlay specs, hotkeys to avoid and payout models — plus platform creator economies (Roblox, Fortnite UEFN, Discord apps, Workshop, Minecraft Marketplace), an engagement payout-pool snippet, in-game and in-chat companions (Discord Activities, Rich Presence) and a quality bar."
use-when: ["designing an in-game overlay or stats HUD", "choosing hotkeys that don't clash with NVIDIA, Game Bar, Steam or Medal", "planning a Game Bar widget or Decky plugin as a second channel", "designing a preset/skin sharing format or creator economy", "deciding whether to run payments for creators"]
level: intermediate
stack: [windows, xbox-game-bar, steamos, decky, presentmon, nvml]
---

# Gaming Companion and Creator Economy Teardowns

> [!summary] TL;DR
> - **Overlay baseline = one hotkey + a hotkey per feature + customisable stats placement** (NVIDIA Alt+Z; Game Bar Win+G). Panels are for discovery; hotkeys are for use.
> - **Pinned, click-through widgets** are the most-wanted overlay behaviour (Game Bar). Build them as external windows — never inject into games.
> - **Meet users where they already are:** Game Bar widgets, the Steam Deck Quick Access Menu (Decky), Discord profiles. An integration can be cheaper than a new standalone UI.
> - **Login only for things that need a server** — NVIDIA App made login optional except for rewards, fixing GeForce Experience's hated login wall.
> - Creator economies run on **identity and attribution** (subscriber counts, credits, licence fields, Patreon links) more than direct sales — Wallpaper Engine doesn't sell wallpapers at all.
> - **One-file, verified packages** (`.rmskin`) make sharing safe on any website; **default every gallery to safe content**.

## Use this note when
- You are building an overlay, FPS/stats HUD, capture hotkey or handheld-friendly mode.
- You want a second distribution channel (Game Bar widget, Decky plugin).
- You are designing a preset/skin format or deciding how creators get rewarded.
- **Read instead:** [[Overlays, FPS Counters and Anti-Cheat Safety]] for safe overlay code; [[Peripheral and Hardware Suite Teardowns]] for Razer, Logitech, Corsair and MSI Afterburner; [[Creator and Streaming Tool Teardowns]] for Overwolf, OBS and Stream Deck; [[Gaming and Social App Teardowns]] for Discord, Steam, Medal and Wallpaper Engine as products.

**Block order:** What it is · Who uses it · Business model & price (2026-11) · Core loop · Hook features (with psychology) · Onboarding · UI look · Tech stack · What to steal · What to avoid. Marks: (v) verified on an official page, (gk) general knowledge, (3p) third-party only, **unverified**. Effort S/M/L as in [[Feature Ideas Bank]].

---

## Comparison table — companions

| App | Entry point | Price | Top hook | Psychology | Extensibility | Watch-out |
|---|---|---|---|---|---|---|
| NVIDIA App | Alt+Z overlay | Free with NVIDIA GPUs (v) | Free performance (DLSS Override, Smooth Motion) + Instant Replay | Competence; peak moments | None for third parties | Hotkey conflicts; replay hotkey varies by build (3p) |
| Xbox Game Bar | Win+G | Built into Windows (v) | Pinned click-through widgets | Ambient presence | Widget Store via Microsoft Store (v) | SDK status after 2020 **unverified** |
| Steam Deck QAM + Decky | "…" button | Free / open source (v) | Tools where handheld users already are | Reduced effort | Plugin Browser (v) | Homebrew; SteamOS updates (survives — v) |

## Comparison table — creator economies

| Economy | Who pays | How creators earn | Platform cut | Moderation | Lesson |
|---|---|---|---|---|---|
| Wallpaper Engine Workshop | Users pay $4.99 once for the app (v) | Off-platform: Patreon, Ko-fi, commissions (3p) | No in-Workshop sales (3p) | Steam + ratings; weak NSFW filter (v) | Sell the tool, give away content |
| Rainmeter skins | Nobody (free) | Donations/Patreon (gk) | n/a | Galleries (DeviantArt) | Verified one-file package |
| Discord Shop + Orbs | Users (cash) and sponsors (Quests) | Discord keeps it; no creator share (gk) | 100% Discord | Discord-made items | Identity sells; earn-only path |
| Steam Workshop (paid, some games) | Users per item | Revenue share set per game (gk) | Valve + developer | Developer curated | Paid mods need community buy-in |
| Notion Marketplace | Users per template | Creator sets price; Notion is merchant of record (v) | ~10% (**unverified**) | Notion review | Merchant-of-record handles tax |
| Elgato Marketplace | Users per item | Plugins, icons, profiles (v); share **unverified** | **unverified** | Elgato | See [[Creator and Streaming Tool Teardowns]] |
| Roblox UGC / DevEx | Players (Robux) | Robux → cash via DevEx (gk) | Large platform share (gk) | Roblox moderation | See [[Monetisation]] |

---

## NVIDIA App (overlay focus)

**What it is.** NVIDIA's replacement for GeForce Experience and much of the old Control Panel: drivers, game settings, recording, filters and a redesigned in-game overlay.

**Who uses it.** Owners of NVIDIA GPUs — the majority of Steam's hardware survey (gk).

**Business model & price (2026-11).** Free with NVIDIA GPUs; it sells GPUs and promotes GeForce NOW and partner bundles through a **Redeem** tab (v). AV1 recording up to 4K 120 / 8K 60 on RTX 40 (8th-gen NVENC) (v).

**Core loop.** *Trigger:* a driver update notification or a great moment in-game → *Action:* Alt+Z / the replay hotkey → *Reward:* a clip, a higher frame rate, a nicer HDR image → *Investment:* gallery, per-game optimal settings, filters.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| **Overlay on Alt+Z** (or a button in the app) covering video, screenshots, filters and stats; most features also have their own hotkey (v) | Zero alt-tab | Reduced effort; flow preservation |
| **Instant Replay** — rolling buffer, save with Alt+Shift+F10 per NVIDIA's post; clip length in overlay settings (v). Many guides say Alt+Shift+F10 toggles and Alt+F10 saves — check the installed build (3p conflict) | "Save the last 30 s" habit, same hook as Medal | Peak-end; loss aversion (don't miss it) |
| **Statistics overlay** — choose metrics (GPU/CPU use, FPS, 1% lows, PC and system latency, Reflex Analyzer) and their **position, colour and size**; show on desktop too (v) | Gamers love numbers | Self-monitoring; autonomy |
| **Freestyle filters** incl. RTX HDR and RTX Dynamic Vibrance (1,200+ games) (v) | Visible "wow" change | Immediate feedback |
| **DLSS Override** and **Smooth Motion** frame-rate boost (RTX 40/50) (v) | Free performance — the strongest gamer hook | Competence; perceived gain |
| Gallery sorted by game (v) | Collection of memories | Collection |
| **Login optional** — account only to claim rewards (v) | Fixes the old login wall | Autonomy; trust |
| Vendor claims: installs in **half the time** of GeForce Experience, UI **50% more responsive** (v, vendor claim) | Speed messaging | Doherty threshold |
| Opt-in configuration/performance/usage/crash data sharing (v) | Trust | Control |

**Onboarding (gk).** Installs with the driver; first run lands on Home with driver status and detected games — no account step.

**UI look (gk).** Dark app with NVIDIA green accent (`#76B900` — brand colour, gk); left nav (Home, Drivers, Graphics, System, Redeem); the overlay is a translucent full-screen layer with a top toolbar and widget panels.

**Tech stack (gk — unverified).** Native shell with a web-tech UI (CEF/Qt) over NVAPI, NVENC and driver services.

**What to steal**
1. **Every overlay feature needs its own hotkey.**
2. **Customisable stats position/colour/size** — **S**; users expect it.
3. Never put a login in front of a local feature.
4. **Stats overlay — M:** frame times via PresentMon's ETW provider (no injection); GPU stats via NVML/ADLX or LibreHardwareMonitor; draw in an external topmost, click-through, layered window over the game's monitor; refresh numbers 2–4× per second; graph at 60 Hz only if asked. See [[Overlays, FPS Counters and Anti-Cheat Safety]].

**What to avoid.** Hotkeys that collide with NVIDIA's (Alt+Z, the Alt+F9/F10 family) or Game Bar's (Win+G). Shipping a GPU-vendor feature that NVIDIA already gives away free — [[App Idea Evaluator]] scores this as platform risk.

---

## Xbox Game Bar (Windows)

**What it is.** Windows' built-in gaming overlay (Win+G) with first-party widgets (capture, audio, performance, Xbox social) and a **Widget Store** for third-party widgets.

**Who uses it.** Every Windows 10/11 gamer by default; hardware brands that publish widgets.

**Business model & price (2026-11).** Free, part of Windows; supports Xbox/Game Pass engagement (gk).

**Core loop.** *Trigger:* need FPS, chat, audio or a recording → *Action:* Win+G → *Reward:* instant panel → *Investment:* pinned widget layout.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Built into Windows; Win+G anywhere (v) | Zero install | Default effect |
| **Widget Store** (widget menu next to the clock → store at the bottom); a widget app can contain several widgets and must be published through the Microsoft Store (v) | Third parties extend it | Ecosystem / network effect |
| Widgets can be moved, resized, **pinned**, made **transparent** and **click-through** (v) | Info visible without breaking play | Ambient awareness |
| Launch partners (2020): XSplit, Razer, Corsair, Intel Graphics Command Center, a YouTube overlay, THX Spatial Audio (3p) | Brands bring their users | Social proof |

**Onboarding (gk).** First Win+G shows a short "Get started" tip and the home bar; capture permissions explained on first recording.

**UI look (gk).** Translucent full-screen dim layer; a top "home bar" of widget toggles and a clock; widgets are Fluent-style cards (8 px radius) with pin icon in the title bar; acrylic surfaces.

**Tech stack (v/gk).** Widgets are UWP apps using the Xbox Game Bar SDK, published through the Microsoft Store (v); the overlay is a system UWP app (gk).

**What to steal.** A **widget SDK + store inside an overlay** is the model for letting others build on your gaming utility — **L**. Cheaper: **ship your app as a Game Bar widget** so you inherit Win+G distribution; validate that the SDK is still maintained before committing (most coverage is from 2020 — **unverified** current status).

**What to avoid.** UWP-only SDKs lock you into the Store and older tooling; keep your core logic in a separate service so a widget is just a thin UI.

---

## Steam Deck Quick Access Menu + Decky Loader

**What it is.** On Steam Deck (and SteamOS handhelds) the Quick Access Menu (the "…" button) is the always-available side panel for performance, brightness, notifications and friends (gk). **Decky Loader** is the homebrew plugin loader that adds a plugin tab and store to that menu (v).

**Who uses it.** Handheld PC gamers who tune battery and frame rate per game; theme fans.

**Business model & price (2026-11).** Decky is free and open source, ~7.5k GitHub stars (v). Plugins are free.

**Core loop.** *Trigger:* battery anxiety or a game running hot/slow → *Action:* press "…", open PowerTools → *Reward:* longer battery or smoother frame rate → *Investment:* plugin set, per-game settings, themes.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Plugins live in the **Quick Access Menu**: plug icon opens Decky; store icon opens the Plugin Browser with one-click Install; gear icon updates/uninstalls/reloads (v) | No mode switch — tools appear where users already are | Reduced effort (Fogg ability) |
| Plugins **survive SteamOS updates and reboots** (v) | Fixes the main pain with handheld mods | Trust |
| **Python backend + TypeScript React frontend**; call Python from React; CORS-free fetches (v) | Easy for web devs → big catalogue | Ecosystem |
| Notable plugins: CSS Loader (theme Steam UI), Audio Loader (system sounds), vibrantDeck (saturation), PowerTools (CPU/GPU) (v) | Personalisation + performance | Identity; competence |
| Install from Desktop Mode via installer file or one-line command; URL installs discouraged for untrusted sources (v) | One-time friction | Commitment |

**Onboarding.** One-time Desktop Mode install; afterwards everything happens in Game Mode (v).

**UI look (gk).** Right-side, single-column panel; large rows and sliders navigable with the D-pad; A to confirm, B to go back; tabs as an icon column. Pattern 37 in [[UI Patterns That Keep Users]].

**Tech stack (v).** Python backend, React/TypeScript frontend injected into Steam's CEF-based UI.

**What to steal**
- If your utility makes sense on handhelds (performance, display colour, per-game profiles), a **Decky plugin is a cheap second channel** (**M**: React UI + Python backend). vibrantDeck proves the display-colour niche.
- On Windows handhelds (ROG Ally, Legion Go), design a **controller-navigable compact mode** from the start: every control reachable by D-pad, 40+ px targets, no hover-only UI.
- Lossless Scaling's Linux port (lsfg-vk) shows the community will port popular tools if you don't — consider an official path.

**What to avoid.** Relying on UI injection that Valve can break in any client update; keep the backend separate and the UI thin.

---

## Wallpaper Engine Workshop economy

**What it is.** Wallpaper Engine ($4.99) is the paid entry ticket; the content is free on the Steam Workshop — "hundreds of thousands" of wallpapers made with the built-in editor (Scene, Web and Video types) (v).

**How creators get paid (or don't).**
- **No sales through Steam.** A developer said in 2022 that selling wallpapers isn't possible through Steam, but creators may use Patreon or similar; a sell-your-own-wallpaper model was tried early and didn't work (forum posts, 3p/dated).
- Creators monetise **off-platform**: Patreon tiers with exclusive or early wallpapers, Ko-fi/PayPal links, commissions (3p).
- Known abuse: effects applied to other artists' images with a Patreon link — copyright is the creator's responsibility (3p).
- Steam required creators to link a valid payment/bank account to use Workshop features in 2022, which users complained about (3p).

**Why the model works for the app.** The developer earns once per user; endless free content drives word of mouth and recent-review positivity (96% of 6,487 in the last 30 days — v); Steam hosts and moderates files. **Its main cost is content quality** — the top recent negative theme is NSFW-heavy content and a weak filter (v).

**Psychology.** Creators are paid in **status** (subscriber counts, trending placement) — Self-Determination Theory's competence and relatedness. Users get a **variable reward** feed.

**What to steal.** (1) **Sell the tool, give away the content.** (2) Let creators link their own Patreon rather than running payments. (3) Default the filter to safe; make ratings mandatory on upload. (4) Give creators **subscriber counts and trending lists**.

**What to avoid.** Letting reposts of others' art earn money; add a report-for-copyright flow from day one.

---

## Rainmeter skin economy

**What it is.** A free GPL engine whose entire value is community skins.

**How sharing works (Rainmeter manual — v).**
- Skins ship as **`.rmskin`** files built with the **Skin Packager** (Manage → "Create .rmskin package…"): a modified zip with metadata Rainmeter verifies — a plain zip renamed to `.rmskin` won't install.
- Packages can include layouts and plugins (32- and 64-bit builds required), set a skin/layout to load after install, require minimum Rainmeter/Windows versions, and show a **400×60 BMP header image** in the installer.
- Licence goes in the `[Metadata]` License field (Creative Commons, GPL and MIT are common); credit every asset; the rule is that if you weren't explicitly given permission, you don't have it.
- Distribution: public galleries like **DeviantArt**; many sites require the official `.rmskin` format.
- The manual says nothing about selling skins; the culture is free exchange; creators who earn use donations/Patreon (gk).

**Why it works.** A verified one-file package makes sharing safe on any site; the desktop screenshot *is* the advert (gk).

**What to steal.** Design your preset/skin format with **metadata (name, author, version, licence, min app version, preview image)** from v1 and verify packages on install. Add a **"Share screenshot"** button that captures the user's setup for posting.

**What to avoid.** Plugins shipped as raw DLLs inside packages are a malware vector — sign or sandbox them, or allow only declarative content (inference).

---

## Discord cosmetic shop and Nitro perks

**What it is.** Discord's revenue sits on identity: Nitro plus a Shop of avatar decorations, profile effects and nameplates, with **Orbs** earned from sponsored **Quests** as a free path into the shop.

| Perk / mechanic | Detail | Source |
|---|---|---|
| Nitro Basic $2.99/mo | custom emoji anywhere, 50 MB uploads, custom app icons | discord.com/nitro (v) |
| Nitro $9.99/mo | 1 GB uploads, HD streaming, colour app themes, custom profiles, 2 Boosts + 30% off extra, Xbox Game Pass Starter Edition (some regions) | discord.com/nitro (v) |
| Orbs | earned from Quests (accept, meet requirement, Claim Reward); spent in Orbs Exclusives on decorations, nameplates, effects, an Orb badge, Nitro credit; don't expire; can't buy partner-branded items, gifts or recurring Nitro | Discord blog (v) |
| Nitro × Orbs | Nitro members earn 20% more Orbs | discord.com/nitro (v) |
| Nitro Rewards | partner perks from gaming/lifestyle brands, May 2026 | press release (title v; date 3p) |
| Backlash | 2026 age-verification plans and a perceived monetisation push prompted cancellation calls | TechRadar, GamingHQ (3p) |

**The economy loop.** Sponsors pay for Quests → users spend attention to earn Orbs → Orbs buy cosmetics that advertise the Shop to friends → some users upgrade to Nitro for more Orbs and perks.

**Psychology.** Endowed progress (free Orbs start you in the shop), signalling (others see your decoration), and a premium multiplier (20% more) that makes Nitro feel like it "pays back".

**What to steal.** Copy the shape without sponsors: **earn cosmetic points through useful in-app actions** (complete a health check, share a preset, hit a streak) and spend them on themes/badges; sell a **cosmetic supporter tier** that never affects function.

**What to avoid.** Monetisation visually mixed into the core tool ("too much shop"); any tradeable or buyable currency (gambling and regulatory risk — see [[Dark Patterns and Ethical Monetization]]).

---

## Platform creator economies: Roblox, Fortnite and Discord apps (new, 2026-12-01)

The economies above pay people who make *skins and wallpapers*. The biggest creator economies in games pay people who make *whole experiences*, and Discord pays people who make *bots and activities*. Figures and rules change often; everything here is general knowledge (gk) unless marked — check the official pages before planning revenue.

| Economy | Who earns | How they earn (gk) | Lesson for a small product |
|---|---|---|---|
| **Roblox** | experience developers, UGC item creators | Robux from passes, dev products and subscriptions; engagement-based payouts for Premium players' time; UGC item sales; Robux converted to cash through DevEx | a platform pays for **engagement and purchases**; design for both ([[Pricing Robux Products and DevEx Maths]]) |
| **Fortnite (UEFN / Creative)** | island creators | engagement payouts from a pool funded by a share of Fortnite's net revenue; Epic stated **40%** when it launched "Creator Economy 2.0" in 2023 (gk — check current terms) | **pool-based payouts** reward time spent, not just sales |
| **Discord apps** | bot and Activity developers | premium app subscriptions and one-time purchases sold inside Discord where available; external payments otherwise (gk) | sell **per-server or per-user premium** with clear limits ([[Discord Bot Monetisation and Growth]]) |
| **Steam Workshop (curated games)** | item creators for some games | revenue share on items accepted into in-game stores (gk) | curation turns fan content into a store |
| **Minecraft Marketplace** | approved partners | sales of maps, skins, packs (gk) | a gated partner programme keeps quality high |

### What the winners get right

| Pattern | Seen in | Why it works | Build note |
|---|---|---|---|
| **Creator dashboard with daily numbers** | Roblox Creator Hub analytics, Fortnite island analytics (gk) | creators come back daily to check — a habit loop for the *supply side* | daily aggregates: visits, average session, day-1/day-7 retention, revenue |
| **Clear payout maths** | Fortnite pool, Roblox DevEx rate (gk) | trust; creators plan around it | publish the formula and an example; show estimated vs final |
| **Discovery tied to quality metrics** | Roblox and Fortnite discovery (gk) | good content rises; creators optimise for retention, not clickbait | rank by retention and satisfaction, not raw clicks |
| **Templates and starter kits** | Roblox templates, UEFN templates (gk) | lowers the first-creation barrier | ship 3–5 complete templates |
| **Creator codes / support-a-creator** | Fortnite Support-A-Creator (gk) | creators promote the platform for a cut | an attribution code stored on purchase |

### Payout pool maths (engagement-based, simplified)

Not run — check before use. A small product (a Discord bot with community-made commands, a game with player-made levels) can reward creators from a pool.

```js
// Split a monthly pool by engagement, with a floor and a cap to avoid gaming.
export function splitPool(poolCents, creators, { minMinutes = 600, capShare = 0.15 } = {}) {
  // creators: [{ id, engagedMinutes, flagged }]
  const eligible = creators.filter(c => !c.flagged && c.engagedMinutes >= minMinutes);
  const total = eligible.reduce((s, c) => s + c.engagedMinutes, 0);
  if (total === 0) return [];
  let payouts = eligible.map(c => ({ id: c.id, share: c.engagedMinutes / total }));
  // cap any single creator, redistribute the excess proportionally
  for (let i = 0; i < 5; i++) {
    const over = payouts.filter(p => p.share > capShare);
    if (over.length === 0) break;
    const excess = over.reduce((s, p) => s + (p.share - capShare), 0);
    over.forEach(p => { p.share = capShare; });
    const under = payouts.filter(p => p.share < capShare);
    const underTotal = under.reduce((s, p) => s + p.share, 0);
    under.forEach(p => { p.share += excess * (p.share / underTotal); });
  }
  return payouts.map(p => ({ id: p.id, cents: Math.floor(poolCents * p.share) }));
}
```

Rules if real money is involved: tax forms and thresholds differ by country (UK, EU and US each have their own reporting rules — see [[VAT and Sales Tax for Software Sellers]] and [[Legal and Ops for Indie Software]]); fraud checks on engagement (bots, alt accounts); and a published policy before the first payout.

## Companion experiences inside games and chat (new)

| Companion | Where it lives | Hook (gk) | Steal |
|---|---|---|---|
| **Discord Activities** | games and apps inside a Discord voice call | play together without leaving the call; launches from the call UI | build small group games where friends already are — [[Discord Activities, User Apps and the Embedded App SDK]] |
| **Discord Rich Presence** | user profile | "Playing X — in a match, 3 of 5" visible to friends | show what the user is doing in your app (opt-in) as a passive invite |
| **Roblox Party / friends join** | Roblox app | join a friend's server in one tap (gk) | "Join friend" buttons and friend-in-server bonuses |
| **Second-screen companion apps** | phone next to the PC | maps, build guides, stats while playing (gk) | a read-only web view of the game state behind a pairing code |
| **Bots that read game APIs** | Discord | match history, stats cards, leaderboards (gk) | stats cards rendered as images; respect each game's API terms |

## What great looks like for a companion or creator-economy feature

- [ ] The companion never slows the game (measured overhead; overlays obey [[Overlays, FPS Counters and Anti-Cheat Safety]]).
- [ ] Creator-facing numbers update at least daily and match payouts.
- [ ] Payout or ranking formulas are written down publicly with an example.
- [ ] Moderation exists before content goes public (report, hide, review queue).
- [ ] Creators can leave with their work (export) — trust grows supply.
- [ ] Cosmetic rewards only; no pay-to-win from creator content.

## Common AI mistakes here

| Mistake | Fix |
|---|---|
| Promising creators a revenue share before checking tax and payment rules | start with non-cash rewards (roles, featured slots), add cash with a payment provider that handles payouts |
| Ranking content by raw plays | rank by retention/satisfaction and decay old content |
| Copying platform payout percentages as if they apply to you | platform numbers come from platform-scale revenue; model your own margins |
| Rich Presence or activity sharing on by default | opt-in, with a preview of what friends will see |
| Building a marketplace before there are creators | seed content yourself and invite 10 creators by hand |

## Worked example

### Steal-and-adapt: applying 3 hooks from this note to an example game/voice mix tray tool

The example: a small Windows tray tool that balances game audio against voice chat per game (built on the Windows per-app volume APIs — see [[Hotkeys, Audio, Input and RGB]]).

**Hook 1 — NVIDIA Alt+Z → one summon hotkey + per-feature hotkeys, with a compact overlay panel.**
- Summon: `Ctrl+Alt+M` opens a **borderless, topmost, non-activating** panel (`WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE`, so the game keeps focus) anchored top-right, 360×220 px, 12 px margin from the work area, Mica/acrylic backdrop at 85% opacity.
- Contents: current game name + profile chip; one big slider *Game ↔ Chat* (0–100, arrow keys ±5, PgUp/PgDn ±10); three preset buttons (*Balanced / Hear footsteps / Chat first*); a `Pin` toggle. Auto-hides after 4 s without input unless pinned.
- Per-feature hotkeys (default off, rebindable): `Ctrl+Alt+1…5` quick slots, `Ctrl+Alt+0` reset all apps to 100%. Settings shows a clash checker listing Alt+Z, Alt+F10, Win+G, Shift+Tab and F8 as "taken by other apps".
- In exclusive-fullscreen or anti-cheat titles, the panel does **not** appear; the hotkey still works and a short rumble/toast confirms (see [[Delight and Polish Details]]).

**Hook 2 — Xbox Game Bar widget → a second distribution channel.**
- A Game Bar widget (UWP/WinUI widget per [[Xbox Game Bar Widget Build Guide]]) titled *Game/Chat mix*, default size 320×160, resizable, supports **pin** and **click-through**.
- It talks to the tray app over an app service or local socket; shows the active profile and the slider. If the tray app isn't running: "Start GameChatMix to use this widget" with a launch button via protocol `gamechatmix://start`.
- Store listing: widget appears in the Game Bar Widget Store through the Microsoft Store package — discovery inside Win+G without a new marketing channel.

**Hook 3 — Decky Loader + Rainmeter `.rmskin` → handheld mode and a verified preset package.**
- Handheld: a `Handheld` profile type for ROG Ally/Legion Go (Windows) with 48 px touch targets and controller navigation; Steam Deck users get a pointer to existing Decky audio plugins rather than a port.
- Package format `.mixpack` = zip with `manifest.json` (`{name, author, version, games[], minAppVersion, sha256}`) + presets; importer verifies the hash, rejects path traversal (zip-slip) and shows "3 presets for CS2, Valorant, Apex by `author` — Install". The same structure suits level packs in a Godot or Unity indie game, or theme packs in any desktop tool.

## Pitfalls
- **Injection-based overlays** near anti-cheat games → bans. Use external click-through windows only.
- **Default hotkeys that clash:** Alt+Z, Alt+Shift+F10/Alt+F10 (NVIDIA), Win+G (Game Bar), Shift+Tab (Steam), F8 (Medal) — test on a machine with all of them installed.
- **Stats refreshed every frame** → the overlay itself costs FPS. Refresh numbers 2–4× per second.
- **Login walls** for local features.
- **Running creator payouts yourself** → you become a merchant of record with tax and fraud work ([[Legal and Ops for Indie Software]]).
- **Unverified packages** → broken installs and malware. Validate manifest + checksum; reject renamed zips; guard against zip-slip.
- **Galleries without a safe default** → NSFW complaints and stream-unsafe content.

## FAQ

**Overlay window or Game Bar widget?** Both, if you can: the external overlay works everywhere, while the widget gives Store discovery inside Win+G. Start with the overlay (fewer moving parts), add the widget once the core is stable.

**How do I show an overlay without injecting?** A separate topmost, layered, click-through window over borderless-windowed games; it won't draw over exclusive fullscreen. See [[Crosshair Overlay Without Injection]] and [[Overlays, FPS Counters and Anti-Cheat Safety]].

**Is the Xbox Game Bar SDK still supported?** Widgets still run and the Widget Store exists (v), but SDK activity after 2020 is **unverified** — test on current Windows 11 builds before investing heavily.

**Should my app target Steam Deck?** Only through a Decky plugin or a Linux build; Windows-only APIs (display, audio sessions, Game Bar) don't apply there.

**How should creators be rewarded if I add a preset gallery?** With attribution first (author name, install count, links to Ko-fi/Patreon) — Wallpaper Engine shows this is enough. Avoid paying creators yourself until a merchant-of-record platform can handle payouts.

**Can I copy Discord's Orbs?** Copy the shape — earn-only points for useful actions, spent on cosmetics — without sponsors, purchase or trading. See [[Dark Patterns and Ethical Monetization]].

**How often should overlay stats refresh?** 2–4 times per second; per-frame updates cost FPS and nobody can read them.

**What hotkeys are safe defaults?** `Ctrl+Alt+<letter>` combos away from Alt+Z, Alt+F10, Win+G, Shift+Tab and F8; let users rebind and test in onboarding.

## FAQ (additions, 2026-12-01)

**Can a small game or bot run a creator payout pool?** Yes, but start with non-cash rewards (featured slots, roles, cosmetics). Add cash only with a payout provider that handles tax forms, and publish the formula first.

**Which is the better companion for a game community: a Discord bot or a Discord Activity?** A bot for persistent features (stats, roles, events); an Activity for playing together during a call. Many communities use both.

## Unverified / changes fast
- Roblox, Fortnite, Discord app, Workshop and Minecraft Marketplace payout mechanics are general knowledge as of 2026-12-01; the Fortnite 40% figure is Epic's 2023 launch statement — check current terms.
- The payout-pool snippet was not run.
- NVIDIA Instant Replay hotkeys (official post vs guides disagree).
- Xbox Game Bar widget SDK maintenance status after 2020.
- NVIDIA App internal stack.
- Wallpaper Engine creator policy (forum posts from 2022).
- Notion Marketplace fee; Elgato Marketplace revenue share; Roblox DevEx rates (see the Roblox notes).
- Discord Nitro perks rotate regionally (Game Pass Starter Edition only in some regions).
- Worked-example sizes, window styles and the `.vibpack` format are recommendations (spec).

## Real-world references
- [[Reference Repos - Gaming Utilities and Hardware Tools]] — overlay, FPS and display tools to study.
- [[Reference Repos - Windows Desktop Apps]] — topmost/tray window examples in C#.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — extension and package architectures.
- Decky Loader: https://github.com/SteamDeckHomebrew/decky-loader
- Xbox Game Bar Widget Store docs: https://learn.microsoft.com/en-us/gaming/game-bar/guide/widget-store
- NVIDIA App: https://www.nvidia.com/en-us/software/nvidia-app/
- Rainmeter skin distribution: https://docs.rainmeter.net/manual/distributing-skins/

## Sources
- https://create.roblox.com/docs/production/earning-on-roblox — Roblox earning overview (not re-checked 2026-12-01)
- https://create.fortnite.com/news/introducing-the-creator-economy-2-0 — Fortnite Creator Economy 2.0 (2023, not re-checked)
- https://discord.com/developers/docs/activities/overview — Discord Activities
- https://www.nvidia.com/en-us/software/nvidia-app/ — features (checked 2026-11)
- https://nvidia.com/en-us/geforce/news/nvidia-app-download-and-features — overlay, replay hotkey, login optional, AV1 (2026-11)
- https://www.slashgear.com/1764589/how-to-open-nvidia-overlay-pc-windows-also-remove — overlay how-to (3p)
- https://www.technobezz.com/how-to-fix-nvidia-instant-replay-not-working — hotkey conflict (3p)
- https://learn.microsoft.com/en-us/gaming/game-bar/guide/widget-store — Widget Store, pin, click-through (2026-11)
- https://www.windowscentral.com/xbox-game-bar-widget-store-now-live-along-game-bar-update, https://www.thurrott.com/games/xbox/237320/xbox-game-bar-update-gets-a-widget-store-new-widgets, https://www.windowscentral.com/how-install-third-party-widgets-xbox-game-bar — launch partners (3p)
- https://github.com/SteamDeckHomebrew/decky-loader — Decky architecture, stars (2026-11)
- https://store.steampowered.com/app/431960/Wallpaper_Engine/ and https://steamcommunity.com/app/431960/negativereviews/ — reviews (2026-11)
- https://steamcommunity.com/app/431960/discussions/2/2987539784423151072 and https://steamcommunity.com/app/431960/discussions/2/5561388294343384772 — creator monetisation posts (3p)
- https://docs.wallpaperengine.io/en/workshop/guidelines.html — Workshop rules
- https://docs.rainmeter.net/manual/distributing-skins/ and https://www.rainmeter.net/ — .rmskin
- https://discord.com/nitro, https://discord.com/blog/discord-orbs, https://discord.com/press-releases/discord-launches-nitro-rewards — Discord economy
- https://global.techradar.com/sv-se/computing/social-media/discord-forsoker-fortydliga-sina-planer-pa-aldersverifiering-men-det-hjalper-inte and https://gaminghq.eu/2026/05/07/discord-users-slam-growing-monetization-nitro-push/ — backlash (3p)
- https://www.notion.com/help/selling-on-marketplace — Notion as merchant of record
- https://www.elgato.com/us/en/s/marketplace — Elgato Marketplace item types (checked 2026-11-27)
- https://store.steampowered.com/app/993090/Lossless_Scaling/ — lsfg-vk context

## Related
- [[Discord Bot Monetisation and Growth]] · [[Discord Activities, User Apps and the Embedded App SDK]] · [[UGC Item Creation and Selling]] · [[Pricing Robux Products and DevEx Maths]]
- [[App Teardowns MOC]]
- [[Gaming and Social App Teardowns]] · [[Peripheral and Hardware Suite Teardowns]] · [[Creator and Streaming Tool Teardowns]]
- [[Gaming Utility Teardowns]] · [[Overlays, FPS Counters and Anti-Cheat Safety]] · [[Anti-Cheat Compatibility Checklist]]
- [[Overlays, Widgets and Desktop Skins Build Guide]] · [[Game-Adjacent Tools Build Guide]]
- [[Feature Ideas Bank]] · [[UI Patterns That Keep Users]] · [[Monetisation]]
