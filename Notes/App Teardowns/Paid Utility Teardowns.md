---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [app-building, teardown, utilities]
source: claude-chat
cssclasses: [sec-teardowns]
type: teardown
summary: "Teardowns of small utilities people pay for or love free — CleanShot X/ShareX, 1Password, Bitwarden, Proton Pass, FancyZones/Magnet, f.lux, Lossless Scaling, Bartender/Ice — with 2026 prices, licence models, UI specs (FancyZones toast defaults) and Windows build recipes — plus EarTrumpet, Windhawk, Ente Auth, Rectangle, clipboard managers and utility bots, a 10-point \"worth paying for\" quality bar, an ECDSA offline licence recipe in C#, and the playbook applied to a Discord reminder bot and a Roblox admin tool."
use-when: ["pricing a first paid Windows utility", "building a screenshot, window-manager, night-light or frame-gen style tool", "designing a security issues dashboard like Watchtower", "comparing password manager pricing in 2026", "adding profiles with context triggers"]
level: intermediate
stack: [windows, macos, win32, wpf, steam]
---

# Paid Utility Teardowns

> [!summary] TL;DR
> - Paid utilities win on **one painful job done instantly**, then **polish** (annotation, corner overlays, toasts).
> - **Profiles/presets + hotkeys + automatic triggers** recur in almost every paid utility (FancyZones, Bartender, Lossless Scaling).
> - Pricing that works for a solo dev: **cheap one-time on Steam** ($4.99–$6.99) for gaming tools; **one-time + 1 year of updates + optional renewal** (CleanShot $35 / $19) for desktop tools; **subscription** only where there's an ongoing service (password managers).
> - 2026 password-manager prices moved: 1Password Individual **$47.88/yr** from 27 Mar 2026; Bitwarden Premium **$19.80/yr** (was $10) and Families **$47.88/yr for 6**; Proton Pass Plus about **$1.99/mo yearly**.
> - **Setup mistakes become bad reviews** (Lossless Scaling "does nothing") — put diagnostics in the app.
> - **Escape hatches** (disable for an hour, pause in fullscreen) keep always-on tools installed.

## Use this note when
- You are pricing or designing your first paid utility (especially on Windows or Steam).
- You are building a capture, window-management, display-colour, frame-generation or menu-bar style tool.
- You are building a password manager and want market prices and hook features.
- **Read instead:** [[Password Manager Teardowns]] for deep vault/architecture comparisons; [[Paywalls and Upgrade Prompts in Desktop Apps]] for prompt design; [[Pricing Models for Desktop Utilities]] and [[Free vs Pro Feature Splits]] for strategy; [[Peripheral and Hardware Suite Teardowns]] for MSI Afterburner.

**Block order:** What it is · Who uses it · Business model & price (2026-11) · Core loop · Hook features (with psychology) · Onboarding · UI look · Tech stack · What users say · What to steal · What to avoid. Marks: (v) verified on a vendor page, (gk) general knowledge, (3p) third-party, **unverified**. Prices checked 2026-11-27 (Black Friday week; sale prices flagged). Effort S/M/L as in [[Feature Ideas Bank]].

---

## Comparison table

| App | Job | Price (2026-11) | Licence model | Top hook | Psychology | Trial / risk reversal |
|---|---|---|---|---|---|---|
| CleanShot X | Mac screenshots | $35 one-time ($24.50 sale) + $19/yr renewal (v) | One-time + 1 yr updates | Corner overlay + beautify | Reduced effort; delight | 30-day money-back (v) |
| ShareX | Windows screenshots | Free, open source (v) | Free | After-capture workflows | IKEA effect | — |
| 1Password | Passwords | $3.99/mo yearly ($2.99 first year) (v) | Subscription | Watchtower issues list | Zeigarnik; fear → progress | 14 days, no card (v) |
| Bitwarden | Passwords | Free; Premium $19.80/yr; Families $47.88/yr (3p, 2026) | Freemium + sub | Generous free tier, open source | Trust; fairness | Free tier |
| Proton Pass | Passwords | Free; Plus ~$1.99/mo yearly (v blog / 3p) | Freemium + sub | Hide-my-email aliases | Privacy identity | 30-day money-back (3p) |
| FancyZones | Window zones | Free (v) | Free (PowerToys) | Shift-drag zones | Spatial habit | — |
| Magnet | Mac window snap | $4.99 one-time (v) | One-time store | Drag to edges | Low effort | — |
| f.lux | Night colour | Free personal (v) | Free + corporate | Set-and-forget | Default effect | — |
| Lossless Scaling | Frame gen/upscale | $6.99 one-time on Steam (v) | Cheap one-time | "Download more FPS" | Competence; visible gain | Steam 2-hour refund |
| Bartender 7 / Ice | Mac menu bar | Bartender price **unverified**; Ice free | One-time per version + Pro sub | Context triggers | "It knows me" | 4 weeks (v) |

---

## CleanShot X (macOS) / ShareX (Windows)

**What it is.** Screenshot and screen-recording power tools. CleanShot X is the polished paid Mac app; ShareX is the free, open-source Windows Swiss-army knife.

**Who uses it.** Designers, developers, support teams, writers of docs and tutorials.

**Business model & price (2026-11, cleanshot.com/pricing — v).**

| Plan | Price | Includes |
|---|---|---|
| CleanShot Basic | **$24.50 one-time** during the 30%-off sale (regular **$35**) | Mac app, **1 year of updates**, 1 GB Cloud; optional renewal **$19/year** |
| CleanShot Pro | **$5/user/month billed annually** with 50% off the first year (reference $10/month) | Always-updated app, unlimited Cloud, custom domain/branding, advanced sharing/security, team management, SSO/SCIM |
| Setapp | included in the Setapp subscription (7-day Setapp trial) | — |

No direct trial; **30-day money-back guarantee**; students 30% off. ShareX: free, no account, open source.

**Core loop.** *Trigger:* "I need to show someone this" → *Action:* hotkey, drag a region → *Reward:* the corner overlay appears; one click gives a link or a beautified image → *Investment:* capture history, cloud links others bookmarked, custom presets/workflows.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Capture → instant overlay / task menu (copy, annotate, upload, pin) | Next action is one click away | Reduced effort; Fitts's law |
| Annotation: arrows, numbered steps, blur/pixelate, spotlight, backgrounds ("beautify") | Screenshots look professional instantly | Competence; social image |
| Scrolling capture, OCR (CleanShot on-device), QR read | "Wow, it can do that" | Delight; variable reward |
| CleanShot Cloud: share links, custom domain, comments, transcripts | Lock-in + team spread | Network effect |
| ShareX: **after-capture workflows**, custom uploaders, ~40 tools (colour picker, ruler, hash checker, GIF maker…) | Users build pipelines | IKEA effect; autonomy |
| Capture history; pin screenshots above windows; hide desktop icons | Daily conveniences | Habit |

**Onboarding (gk).** CleanShot: short permission walkthrough (Screen Recording) with a "why" screen, then a hotkey cheat sheet. ShareX: opens straight to the main window; defaults work immediately.

**UI look.** CleanShot: native macOS look, floating thumbnail overlay in a corner after capture, toolbar editor, soft gradients for backgrounds. ShareX: dense WinForms main window with history list and big task menu (gk).

**Tech stack (gk).** CleanShot: native Swift/AppKit. ShareX: C#/.NET WinForms, GPL.

**What users say.** Not re-researched (**unverified**). CleanShot is a frequent "best Mac app" pick (gk); ShareX praised for power, criticised for an intimidating UI (gk).

**What to steal (Windows)**
- Region capture + overlay — **M**: freeze-frame the screen (Windows.Graphics.Capture or `BitBlt`), show a fullscreen dimmed layer for selection, then a borderless ~280×160 corner card with 4 actions that auto-dismisses after ~5 s unless hovered.
- Annotation editor — **M–L**: canvas with shape objects (arrow, rect, text, blur, step number) kept editable in a list; blur with a downscale/upscale pass.
- Share links — **M**: upload to S3-compatible storage (Cloudflare R2/Backblaze) via presigned URL; short IDs.
- **Post-action overlay** after any main action (scan, capture, optimise).
- **"Pay once + 1 year of updates + optional renewal"** — the cleanest solo-dev licence model.

**What to avoid.** ShareX-style density for new users — hide advanced workflows behind a "Power" tab.

---

## 1Password

**What it is.** A password manager with security monitoring, passkeys, SSH agent and family/team sharing.

**Who uses it.** Families, professionals, companies (Business tier); Apple- and cross-platform users.

**Business model & price (2026-11, 1password.com/pricing — v).** Individual **$3.99/month** billed yearly (new customers buying direct get **$2.99/month for the first year**); Families **$5.99/month** regular per the pricing page ($4.49 promo). **14-day trial, no card required.** TidBITS reports renewals from 27 March 2026 moved Individual from $35.88 to **$47.88/year** (+33%) and Families from $59.88 to $71.88/year (+20%) — the Families figure conflicts with the pricing page, so check before quoting. First price change since subscriptions launched in 2016.

**Core loop.** *Trigger:* a login form → *Action:* autofill → *Reward:* logged in without thinking; the Watchtower count drops when you fix things → *Investment:* every saved login, shared vault, passkey.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| **Watchtower** — breached, weak, reused passwords, unsecured (HTTP) sites, expiring items, sites supporting passkeys/2FA; checks run locally, breach data from Have I Been Pwned (v) | Turns security into a to-do list | Zeigarnik effect; fear → progress (goal-gradient) |
| Autofill in browser and apps; Quick Access (name gk) | Daily use makes it indispensable | Habit; reduced effort |
| **Travel Mode** — remove sensitive vaults before border crossings (v) | Signals "serious security" | Identity; trust |
| Passkeys | Future-proof | Competence |
| Family/team sharing (gk) | Social lock-in | Relatedness; switching cost |

**Onboarding (gk).** Create account → **Emergency Kit** PDF with the Secret Key (a deliberate "serious moment") → install browser extension → import → Watchtower shows "N issues" immediately — instant, personal value.

**UI look (gk).** Clean list-detail layout, blue brand (`#0572EC`-ish — **unverified**), favicons as item icons, Watchtower dashboard with category counts.

**Tech stack (gk).** Rust core shared across platforms; Electron desktop UI (1Password 8); native mobile.

**What users say (TidBITS discussion).** Staying — cross-platform apps, Watchtower, SSH agent, reliable sync and support; the rise is ~$12/year. Leaving — Apple Passwords is free and good enough on Apple-only setups; Bitwarden/Proton Pass are cheaper; some resent the move from perpetual licences.

**What to steal.** A Watchtower-style dashboard — **M**: zxcvbn for strength; HIBP Pwned Passwords k-anonymity range API (send only the first 5 SHA-1 hex chars). **Show "X issues, here's how to fix them", computed locally.** Price-rise lesson: **grandfather early users or tie the rise to new features.**

**What to avoid.** An Electron UI in a security app invites memory-hygiene questions — see [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]].

---

## Bitwarden (new)

**What it is.** An open-source password manager with a generous free tier, self-hosting option and business plans.

**Who uses it.** Budget-conscious users, Linux users, privacy enthusiasts, self-hosters, companies wanting auditability.

**Business model & price (2026-11).** Free tier with unlimited passwords on unlimited devices (gk). In **January 2026** Bitwarden "enhanced" Premium and Families with more proactive security features and raised prices: **Premium from $10/year to $19.80/year**; **Families from $40/year to $47.88/year ($3.99/month) for up to 6 users**, each member getting Premium; existing subscribers get a **one-time 25% loyalty discount** on the first renewal at the new rate (3p — AlternativeTo, Thurrott, BusinessWire summary; Bitwarden blog title v).

**Core loop.** *Trigger:* a login form → *Action:* autofill → *Reward:* done, free, everywhere → *Investment:* vault, shared collections, self-hosted server.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Free tier that isn't crippled (gk) | Removes the reason to look elsewhere | Reciprocity; fairness |
| Open source + audits (gk) | Trust you can verify | Trust; autonomy |
| Self-hosting (gk) | Power users own their data | Autonomy; identity |
| Premium security reports, TOTP, file attachments (gk) | Clear, cheap upgrade | Low price anchor |
| Families: 6 Premium accounts for one price (3p) | Group value | Relatedness |

**Onboarding (gk).** Create account with master password → browser extension → import from browser/CSV; a getting-started checklist in the web vault.

**UI look (gk).** Functional, enterprise-blue (`#175DDC`-ish — **unverified**), list-detail; redesigns in 2024–2025 modernised extension UI.

**Tech stack (gk).** C#/.NET server; TypeScript/Angular clients; Electron desktop; native mobile (moving to Swift/Kotlin).

**What to steal.** **A free tier strong enough to win word of mouth, with Premium priced as a no-brainer.** Loyalty discount when raising prices.

**What to avoid.** Doubling a price without a clear new feature list — the 2026 rise drew "doubles price" headlines (3p).

---

## Proton Pass (new)

**What it is.** Proton's end-to-end encrypted password manager with built-in **hide-my-email aliases**, part of the Proton bundle (Mail, VPN, Drive).

**Who uses it.** Privacy-first users, Proton Mail/VPN subscribers, alias fans.

**Business model & price (2026-11).** Free tier; Pass Plus cut from **$3.99 to $1.99/month on the annual plan** for new and existing customers (v, Proton blog — undated). Monthly plan about $4.99 (3p). Black Friday 2026: **$23.88 for the first year** with a 30-day money-back guarantee (3p, Cybernews). Also included in Proton Unlimited bundles (gk).

**Core loop.** *Trigger:* signing up somewhere → *Action:* generate a password *and* an email alias in one step → *Reward:* the site never sees your real email → *Investment:* aliases tied to every account.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Hide-my-email aliases with each login (gk) | Spam protection you can feel | Control; identity as private |
| E2E encryption, Swiss jurisdiction messaging (gk) | Brand trust | Authority; trust |
| Bundle with Proton Mail/VPN (gk) | Cross-sell | Bundling value |
| Low annual price (v) | Price anchor against 1Password | Anchoring |

**Onboarding (gk).** Proton account → extension → import; aliases explained with a short animation.

**UI look (gk).** Dark-first with Proton purple (`#6D4AFF` — Proton brand, gk **unverified**); rounded cards; clean sans.

**Tech stack (gk).** Rust core shared across clients; web tech for desktop/extension.

**What to steal.** **Bundle a second, related privacy feature into every core action** (password + alias). For a file encryptor: encrypt + generate a share link + set an expiry in one flow.

**What to avoid.** Depending on a parent bundle you don't control — an indie needs a standalone value story.

---

## FancyZones (PowerToys) / Magnet-style window managers

**What it is.** Snap windows into custom zones or layouts. FancyZones is free on Windows; Magnet is a paid Mac App Store snapper.

**Who uses it.** Ultrawide and multi-monitor users, developers, streamers.

**Business model & price (2026-11).** FancyZones free (Microsoft). **Magnet $4.99 one-time**, "perpetual licence, no subscription"; v3.0.7 (12 Apr 2025) (v).

**Core loop.** *Trigger:* messy windows at the start of a task → *Action:* Shift-drag or Win+Ctrl+Alt+1 → *Reward:* instant tidy layout with a name toast → *Investment:* custom layouts per monitor and per activity.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Shift+drag shows zones; drop to snap; Ctrl spans zones; hover a shared edge to span both (v) | Spatial habit | Muscle memory; preview reduces error |
| Layout editor (Win+Shift+`), Grid and Canvas layouts, templates (v) | Your desk, your layout | IKEA effect |
| **Quick layout switch** Win+Ctrl+Alt+[number]; mouse-wheel while dragging cycles layouts (off by default); name indicator (v) | Fast context switching | Reduced effort |
| Remember last zone per app; keep windows in zones on resolution change; rotate windows across monitors (Alt+X + arrows) (v) | "It just works" | Trust |
| CLI (`PowerToys.FancyZones.CLI.exe`) with ASCII previews; `custom-layouts.json` export (v) | Automation and sharing | Autonomy |
| Magnet: drag to edges/corners for halves, quarters, thirds; up to six displays; vertical aware (v) | Learned in seconds | Low cognitive load |

**UI look (v, Microsoft Learn).** Semi-transparent zones, **opacity default 50%**, configurable highlight, inactive, border and number colours. **Layout name indicator defaults: top-centre, white text `#FFFFFF` on `#262626`, text size 36, padding 12, shown for 1500 ms (range 300–10,000 ms)**, seven positions. Optional "flash zones when switching layout" and "make dragged window transparent". Canvas editor: arrows move a zone 10 px, Ctrl+arrow 1 px; Shift+arrow resizes 10 px. Known conflicts: ShareX (add to exclusions), RTSS prevents the editor opening.

**Tech stack (gk).** FancyZones: C++ Win32 hooks with a C#/WPF editor.

**What to steal.** Zones overlay — **M**: a layered, click-through topmost window per monitor (`WS_EX_LAYERED | WS_EX_TRANSPARENT | WS_EX_TOOLWINDOW`), hook window moves with `SetWinEventHook(EVENT_SYSTEM_MOVESIZESTART/END)`, `SetWindowPos` on drop; layouts as JSON with relative coordinates. **Presets with number hotkeys + a brief name toast** — copy the indicator defaults.

**What to avoid.** Ignoring other overlays (ShareX, RTSS conflicts are documented) — ship an exclusions list.

---

## f.lux

**What it is.** Warms your screen at night based on location and lighting.

**Who uses it.** Night-time coders, gamers, writers; companies with corporate licences.

**Business model & price (2026-11).** Free for personal use; corporate licences; donations (v).

**Core loop.** Passive: *Trigger:* sunset → *Action:* none → *Reward:* eyes feel better → *Investment:* none — retention through invisibility.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Location + lighting type once; adjusts at sunset/sunrise (v) | Set-and-forget | Default effect |
| Hue/smart-light sync (v) | Extends into the room | Delight |
| Disable for an hour / for fullscreen apps (gk — not on homepage) | Escape hatch prevents uninstall | Autonomy; control |

**Onboarding (gk).** One screen — location → lighting type → done. The fastest onboarding in this section.

**UI look (gk).** Small window with a time-of-day curve and colour-temperature slider; tray icon.

**Tech stack (gk).** Native Win32; gamma ramps.

**What to steal.** **S–M**: `SetDeviceGammaRamp` per monitor (some drivers clamp it), sunrise/sunset from the NOAA solar-position formula — no network. **Automatic schedule + "disable for 1 hour" tray action.** Relevant to any screen-colour or blue-light tool: see [[Display Colour and Vibrance APIs]].

**What to avoid.** Competing with Windows Night Light on features alone — f.lux survives on trust and finer control.

---

## Lossless Scaling

**What it is.** A cheap Steam utility adding frame generation (LSFG 3) and upscaling to any windowed game.

**Who uses it.** Owners of older/mid GPUs, handheld PCs, emulator players.

**Business model & price (2026-11, Steam — v).** **$6.99 US / £5.89 UK** one-time; **93% positive of 17,129 English reviews (Very Positive); 92% of 554 recent.**

**Core loop.** *Trigger:* a game runs badly or is locked at 30/60 → *Action:* open LS, press Scale/hotkey → *Reward:* the FPS counter doubles ("download more FPS" memes) → *Investment:* game profiles.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Frame generation for games without it, old games, emulators | Immediate, measurable wow | Competence; visible gain |
| **Adaptive frame generation** to a target FPS (vs Fixed multiplier) | Easy mental model ("I want 120") | Goal framing |
| Scalers: LS1, FSR, NIS, Integer, XBR (pixel art), Anime4K | Choice per game type | Autonomy |
| **Game Profiles** applied on launch | Set once per game | Reduced effort |
| Dual-GPU offload | Enthusiast bragging | Status |
| Community Linux port (lsfg-vk) | Reach without dev cost | Community |

**Onboarding (gk — unverified).** None to speak of; users learn from YouTube guides — the root of the "does nothing" reviews.

**UI look (gk — unverified).** Compact dark settings window, dropdowns and a big "Scale" button; hotkey to activate.

**What users say (Steam).** Praise — price vs a new GPU, life extension for old GPUs/handhelds, emulators, 60→120 in slower single-player games. Complaints — "it does nothing" (setup), crashes with OBS, cryptic logs, ghosting in fast games, input lag, long gaps between updates.

**What to steal.** Per-game profiles keyed on exe name — **S** (see [[Game Detection and Per-Game Profiles]]); a **first-run checklist** that catches the top setup mistakes (windowed/borderless, cap FPS first) — **S**. **Cheap one-time on Steam + per-game profiles.**

**What to avoid.** Leaving setup to YouTube; cryptic logs instead of a health-check page.

---

## Bartender / Ice (menu bar managers)

**What it is.** Tidy the macOS menu bar by hiding, arranging and styling icons. Bartender is paid; Ice is free/open source.

**Who uses it.** Mac users with many menu-bar apps, especially on notched MacBooks.

**Business model & price (2026-11, macbartender.com — v).** Bartender 7 one-time licence with all v7 updates — **4-week free trial**; Bartender Pro yearly (Top Shelf, future Pro tools, future major upgrades) — **14-day trial**; Mega Supporter lifetime now includes Pro. Exact prices didn't load (**unverified**). Ice: GPL-3.0, sponsorship.

**Core loop.** *Trigger:* cluttered bar / notch hiding icons → *Action:* hover or hotkey → *Reward:* calm bar, items when needed → *Investment:* layout, triggers, profiles.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Hide items; reveal on click/hover/hotkey; always-hidden section; notch handling (v) | Calm UI every day | Reduced cognitive load |
| **Triggers** — show items on battery, unplugging, public Wi-Fi, joining a meeting (v) | Feels magical | Context awareness; delight |
| **Profiles** by hotkey/trigger/display (v) | Different contexts | Autonomy |
| Command Bar search for menu items + clipboard history (v) | Speed | Reduced effort |
| Styling: Liquid Glass (Bartender 7); Ice tint, shadow, border (v) | The bar looks like yours | Identity |
| Works **without Screen Recording permission** in Bartender 7 (v) | Trust after a 2024 ownership change spooked users (gk) | Trust |

**UI look.** Native macOS settings with drag-and-drop layout of menu-bar items.

**What to steal.** Context triggers — **M**: rules engine `{when: [battery<20 | on_battery | wifi_ssid in [...] | process_running("game.exe") | app_focused(...)], then: apply_profile(id)}` on OS events (power, network change, process start via WMI `Win32_ProcessStartTrace`) with hysteresis. **Ask for fewer permissions** as a feature.

**What to avoid.** Silent ownership changes — Bartender's 2024 sale without notice damaged trust (gk). Announce changes and keep code signing continuity.

---

## Price check update (2026-11-28)

| Item | Finding | Mark |
|---|---|---|
| Bitwarden Premium | **$19.80/yr** ($1.65/mo billed annually), one account | (v) bitwarden.com/pricing, checked 2026-11-28 — confirms the third-party figure above |
| Bitwarden Families | **$47.88/yr** ($3.99/mo billed annually), up to 6 users, free trial offered | (v) same page |
| Bitwarden Free | "Always free" basic password management | (v) |
| Taxes | Not included in shown prices | (v) |

## The paid-utility playbook in one table (new)

| Lever | CleanShot | 1Password | Bitwarden | FancyZones | f.lux | Lossless Scaling | Bartender |
|---|---|---|---|---|---|---|---|
| One job, done instantly | Capture + annotate | Fill passwords | Fill passwords | Snap windows | Warm screen at night | Double FPS | Calm menu bar |
| Hotkey | Cmd+Shift+4 replacement | Cmd/Ctrl+\ (gk) | Ctrl+Shift+L (gk) | Shift+drag, Win+Shift+` (v) | Alt+End disable (gk) | Ctrl+Alt+S (gk) | Hotkey to reveal |
| Profiles / presets | Presets for capture | Vaults | Collections | Layouts per monitor | Presets per time | Game profiles | Profiles + triggers |
| Escape hatch | Esc cancels | Lock now | Lock now | Disable per app | Disable for an hour | Hotkey off | Show all |
| Habit/score | — | Watchtower score | Vault health reports | — | — | FPS counter | — |
| Paid line | Licence + renewal | Subscription | Premium extras | — (free) | Corporate | One-time | Version + Pro |

**Reading the table:** every paid utility has a hotkey, a profile concept and an escape hatch; only the password managers add a score. A new always-on tray tool should have all three plus a cheap one-time price.

## More small utilities that earn love (new, 2026-12-01)

Short teardowns of utilities often recommended in "must-have" lists. General knowledge (gk) as of 2026-12-01 unless marked; prices are not quoted.

| Utility | One job | Why people love it (gk) | Steal |
|---|---|---|---|
| **EarTrumpet** (Windows, free, open source) | per-app volume from the tray | looks like part of Windows 11, opens instantly, does nothing else | **native look + tray-first**; feel like the OS, not an add-on |
| **Windhawk** (Windows, free) | install small mods that change Windows behaviour | a catalogue of tiny mods with source shown before install | **show the code/permissions before install** — trust through transparency |
| **Ente Auth** (cross-platform, free, open source) | 2FA codes with end-to-end encrypted sync | open source, export anytime, works offline | **no lock-in**: export in a standard format is a feature |
| **Rectangle** (macOS, free; paid Pro) | window snapping with shortcuts | instant, keyboard-first, no account | a free core with a small paid "pro" for power features |
| **Ditto / clipboard managers** (Windows) | clipboard history | search-as-you-type, pinned items, paste plain text | **paste as plain text** and **pin** are the features users name |
| **Reminder and utility Discord bots** | reminders, polls, timezone conversion | one command, correct timestamps, works in DMs (user-installable apps) | the "utility" mindset applies to bots: one job, instantly, with no setup |

## What makes a paid utility feel worth the money (quality bar)

| # | Check | Pass |
|---|---|---|
| 1 | Starts instantly | hotkey to result under 100–200 ms; tray-resident if it's used often |
| 2 | Looks native | Windows 11: Mica/acrylic, Segoe UI Variable, 8 px radius, follows light/dark; macOS: SF, vibrancy — see [[Sleek Desktop App UI References]] |
| 3 | One escape hatch | disable for an hour / pause / Esc always works |
| 4 | Explains itself | "why did this happen" tooltips; a log users can read |
| 5 | Settings searchable | a search box in Settings once there are more than ~20 options |
| 6 | No surprises | no account, no telemetry by default, no auto-start without asking |
| 7 | Licence is painless | offline activation, works for a year without the server, easy transfer between machines |
| 8 | Leaves cleanly | uninstaller removes everything; export settings first |
| 9 | Changelog shows momentum | dated release notes in the app and on the site |
| 10 | Support is human | a reply within a few working days; known issues page |

## Build recipe: offline licence verification with a signed licence (C#)

Not run — check before use. Uses ECDSA P-256, built into .NET, so no extra package is needed (the Paywalls note mentions Ed25519; either works — Ed25519 needs a library on older .NET). The private key stays on your server; only the public key ships in the app.

```csharp
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

public sealed record Licence(string Email, string Plan, DateOnly UpdatesUntil, string LicenceId);

public static class LicenceVerifier
{
    // PEM of the public key, embedded at build time.
    private const string PublicKeyPem = """
        -----BEGIN PUBLIC KEY-----
        ...your public key...
        -----END PUBLIC KEY-----
        """;

    // A licence file is: base64(json) + "." + base64(signature over the json bytes)
    public static Licence? Verify(string licenceText, DateOnly appBuildDate)
    {
        var parts = licenceText.Trim().Split('.');
        if (parts.Length != 2) return null;
        byte[] json, sig;
        try { json = Convert.FromBase64String(parts[0]); sig = Convert.FromBase64String(parts[1]); }
        catch (FormatException) { return null; }

        using var ecdsa = ECDsa.Create();
        ecdsa.ImportFromPem(PublicKeyPem);
        if (!ecdsa.VerifyData(json, sig, HashAlgorithmName.SHA256)) return null;

        var lic = JsonSerializer.Deserialize<Licence>(json);
        if (lic is null) return null;
        // "One-time + updates" model: the app keeps working; newer builds need a newer UpdatesUntil.
        return appBuildDate <= lic.UpdatesUntil ? lic : lic with { Plan = "updates-expired" };
    }
}
```

```csharp
// Server side (signing), e.g. in your checkout webhook. Keep the private key in a secret store.
static string Sign(Licence lic, ECDsa privateKey)
{
    var json = JsonSerializer.SerializeToUtf8Bytes(lic);
    var sig = privateKey.SignData(json, HashAlgorithmName.SHA256);
    return Convert.ToBase64String(json) + "." + Convert.ToBase64String(sig);
}
```

Notes: a signed licence stops casual sharing of edited files, not determined cracking — keep it friendly and don't punish paying users with heavy DRM ([[Licensing and Anti-Piracy]]). Show "Licensed to a•••@example.com · updates until 2027-12-01" in About, masking the email.

## Worked example 2 — the paid-utility playbook applied to a Discord reminder bot and a Roblox admin tool (new)

**Discord reminder bot (user-installable).**
- One job: `/remind in:"2h" what:"stand-up"` → confirmation with `<t:unix:R>` and a Cancel button.
- Escape hatch: `/reminders` lists all with Delete buttons; reminders survive restarts (database, not memory).
- Paid line: free 10 active reminders; supporter plan for unlimited and recurring reminders — the limit appears only when hit, in an ephemeral reply.
- Polish: natural-language times with a preview ("That's Tue 3 Dec, 09:00 your time — correct?"), time-zone set once.

**Roblox admin tool for game owners (in-experience panel).**
- One job: moderate players fast (kick, mute, teleport, ban with reason).
- Hotkey: a keybind opens a command bar with autocomplete for player names — the launcher pattern applied to moderation.
- Escape hatch and trust: every action logged with who/when/why; ban appeals message shown to banned players; owner-only permissions checked on the server ([[Admin, Moderation and Reporting Tools]]).
- Paid line (if sold as a model/plugin): free core commands; paid for web dashboard and cross-server bans.

## Common AI mistakes when building paid utilities

| Mistake | Fix |
|---|---|
| Online licence check on every launch | verify offline with a signed licence; online refresh occasionally with a long grace period |
| Private signing key in the app or repo | only the public key ships; private key in a server secret store |
| Settings without search or reset | add search past ~20 options and "Reset this section" |
| Custom-drawn UI that ignores the OS theme | follow system light/dark and accent; use platform materials |
| Auto-start enabled silently | ask in onboarding; toggle in Settings |
| No export | settings and data export from v1 |

## Worked example

### Steal-and-adapt: applying 3 hooks from this note to a Discord bot, a clipboard-history tray tool and a screen recorder

**Hook 1 — 1Password Watchtower → "Server Health" issues list (Discord moderation bot dashboard).**
- Dashboard card at the top of the bot's web dashboard (full width, 120 px tall): big score 0–100 (Zeigarnik: an unfinished number), and four chips with counts — *Unprotected channels* (red `#D93025`), *Over-powered roles* (amber `#F29900`), *No verification level* (amber), *Audit log not routed* (blue `#1A73E8`).
- Click a chip → filtered list; each row has the channel or role name, the reason ("@everyone can mention everyone"), and one action button (*Fix* applies the recommended permission overwrite, then *Re-check* re-reads the guild).
- Checks run from the bot's own permission reads on join and weekly; nothing is changed without a click, and the bot only requests the permissions each fix needs.
- Score formula (spec): `100 − 15×unprotected − 5×overpowered − 3×minor`, floored at 0; shown with the date of the last check.

**Hook 2 — f.lux "Disable for an hour" → timed escape hatch (clipboard-history tray tool).**
- Tray right-click menu, second item: `Pause capture for 1 hour` with a submenu `15 min · 1 hour · Until I re-enable · Until this app closes` (useful while a banking site or a remote-desktop session is in focus).
- While paused: tray icon greyed with a small clock badge; tooltip "Clipboard history paused until 21:45"; nothing copied in that window is stored.
- Auto-resume shows a toast "Clipboard history back on". Data: `PauseState { Until: DateTime?, Reason: "user"|"app", ExeName? }` persisted so a restart honours it.

**Hook 3 — Lossless Scaling's missing diagnostics → a health-check page (screen-recorder tray tool).**
- Settings → *Health check* page with rows that each show status, a one-line explanation and a fix button: GPU encoder available (driver version ≥ minimum), HDR on (warn: captures look washed out without tone-mapping), another capture tool holding the hotkey (ShareX, Game Bar, OBS — "Change hotkey"), target app in exclusive fullscreen (info), app running elevated vs target elevated (mismatch breaks hotkeys).
- `Copy report` button copies a plain-text summary for support (no usernames or paths). The same page is linked from every error toast.

## Pitfalls
- **Raising prices without new value or grandfathering** → 1Password and Bitwarden 2026 headlines.
- **No in-app diagnostics** → "does nothing" reviews (Lossless Scaling).
- **Permission-hungry first run** → install drop-off; Bartender 7 made "no Screen Recording needed" a selling point.
- **Hidden prices** (Bartender page) → comparison sites fill the gap with wrong numbers.
- **Overlay conflicts** (FancyZones vs ShareX/RTSS) → document and auto-exclude.
- **Gamma ramps clamped by drivers** (f.lux approach) → test on NVIDIA, AMD and Intel.
- **Silent ownership change** → trust crisis.

## FAQ

**What's the best licence model for a first paid Windows utility?** A cheap one-time price on Steam for gaming tools ($4.99–$6.99), or one-time with a year of updates for general tools. See [[Paywalls and Upgrade Prompts in Desktop Apps]].

**Can a new password manager compete on price?** Barely: Bitwarden is $19.80/yr with a strong free tier. Compete on a different axis — local-only, one-time price, Windows-native speed — see [[Selling a Security App]].

**Why do paid utilities get "it does nothing" reviews?** Setup prerequisites the user didn't meet (Lossless Scaling). An in-app health check with fix buttons prevents most of them.

**Which escape hatch matters most for always-on tools?** A timed disable from the tray (f.lux's "disable for an hour") plus automatic pause in fullscreen or specific apps.

**Are Watchtower-style scores manipulative?** Not when they reflect real risk and every item has a clear fix. Avoid inflating issues to drive upgrades.

**How do I avoid FancyZones-style overlay conflicts?** Detect known overlay/capture tools (RTSS, ShareX, OBS) and exclude their windows or pause; document the list. See [[Overlays, FPS Counters and Anti-Cheat Safety]].

**Should I show prices on my site?** Always, in local currency with tax shown — hidden prices (Bartender) make comparison sites invent numbers.

**Do I need code signing for a paid utility?** Yes; unsigned paid apps trigger SmartScreen warnings that kill conversions. See [[Code Signing and SmartScreen]].

**How do I make a utility feel native on Windows 11?** Mica or acrylic backdrop, Segoe UI Variable, 8 px corners, system light/dark and accent colour, and tray-first behaviour. Compare with [[Sleek Desktop App UI References]].

**Ed25519 or ECDSA for licence signing?** Either. ECDSA P-256 is built into .NET; Ed25519 has smaller keys and signatures but may need a library. What matters is that only the public key ships.

## Unverified / changes fast
- EarTrumpet, Windhawk, Ente Auth, Rectangle and clipboard-manager details are general knowledge as of 2026-12-01. The licence recipe was not run.
- Bitwarden 2026 prices come from third-party summaries of the Jan 2026 announcement; check bitwarden.com/pricing.
- Proton Pass monthly price and promo terms vary by region and season.
- 1Password Families renewal ($71.88 vs pricing page) conflicts.
- Bartender prices; Lossless Scaling UI; brand hexes for 1Password, Bitwarden, Proton.
- Tech stacks marked (gk).
- Default hotkeys in the playbook table marked (gk) vary by version and platform.

## Real-world references
- [[Reference Repos - Security and Password Apps]] — Bitwarden clients, KeePassXC and other vaults to read.
- [[Reference Repos - Windows Desktop Apps]] — ShareX, PowerToys and other Windows utilities.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — how password managers and utilities are structured.
- [[Postmortems - Security Breaches in Password Managers and Auth]] — what went wrong at LastPass and others.
- ShareX source: https://github.com/ShareX/ShareX
- PowerToys source (FancyZones): https://github.com/microsoft/PowerToys
- Bitwarden pricing: https://bitwarden.com/pricing/

## Sources
- https://cleanshot.com/ and https://cleanshot.com/pricing — plans, sale, renewal (checked 2026-11)
- https://getsharex.com/ — ShareX features (2026-11)
- https://1password.com/pricing/password-manager — prices, trial (2026-11)
- https://support.1password.com/watchtower/ and https://support.1password.com/watchtower-privacy/ — Watchtower (v)
- https://tidbits.com/2026/02/25/should-1passwords-price-hike-push-you-to-apples-passwords/ — 2026 rise (3p)
- https://cybernews.com/password-managers/1password-review/1password-pricing/ — pricing (3p)
- https://bitwarden.com/blog/bitwarden-launches-enhanced-premium-plan/ — Jan 2026 plan change (title v)
- https://alternativeto.net/news/2026/1/bitwarden-enhances-premium-and-families-plans-with-more-security-features-and-raises-prices — new prices (3p, checked 2026-11-27)
- https://www.thurrott.com/?p=332249 — "doubles price" (3p)
- https://www.businesswire.com/news/home/20260121289564/en/ — announcement (3p summary)
- https://proton.me/blog/proton-pass-price-change — Pass Plus to $1.99/mo yearly (v, undated)
- https://cybernews.com/deals/proton-pass-black-friday-deal-2026-is-live/ — BF 2026 offer (3p)
- https://www.security.org/password-manager/proton-pass/ — monthly price (3p)
- https://learn.microsoft.com/en-us/windows/powertoys/fancyzones — defaults, shortcuts (v)
- https://magnet.crowdcafe.com/ and https://apps.apple.com/us/app/magnet/id441258766?mt=12 — Magnet (v)
- https://justgetflux.com/ — f.lux (v)
- https://store.steampowered.com/app/993090/Lossless_Scaling/ — price, reviews (2026-11)
- https://steamcommunity.com/app/993090/negativereviews/ and https://steamcommunity.com/app/993090/positivereviews/ — review themes
- https://www.macbartender.com/ — Bartender 7, trials (v)
- https://github.com/jordanbaird/Ice — Ice
- https://bitwarden.com/pricing/ — Premium $19.80/yr, Families $47.88/yr (checked 2026-11-28)

## Related
- [[Sleek Desktop App UI References]] · [[Licensing and Anti-Piracy]] · [[Discord Bot Features That Make a Great Bot]] · [[Admin, Moderation and Reporting Tools]]
- [[App Teardowns MOC]]
- [[Password Manager Teardowns]] · [[Password Manager Features - Generator, Breach Check, TOTP, Passkeys]] · [[Selling a Security App]]
- [[Paywalls and Upgrade Prompts in Desktop Apps]] · [[Pricing Models for Desktop Utilities]] · [[Free vs Pro Feature Splits]]
- [[Display Colour and Vibrance APIs]] · [[Game Detection and Per-Game Profiles]] · [[Screen Capture and Recording Tools Build Guide]]
- [[Feature Ideas Bank]] · [[UI Patterns That Keep Users]] · [[Peripheral and Hardware Suite Teardowns]]
- [[Fintech and Personal Finance App Teardowns]] · [[Design and Creative Tool Teardowns]] · [[Marketplace and E-commerce Teardowns]]
