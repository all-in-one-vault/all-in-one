---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [app-building, gaming-utility, store-listing, steam, microsoft-store, marketing]
source: claude-chat
cssclasses: [sec-gaming]
type: guide
summary: "How to list a Windows gaming utility (FPS counter, overlay, profile switcher, display tool) on Steam and the Microsoft Store: Steam's software categories, every capsule and library asset size, screenshot and trailer rules adapted for a non-game, Microsoft Store screenshot/logo/trailer specs and MSI/EXE rules, how to show a colour effect that screenshots can't capture, copy templates, and what reviewers flag; plus direct distribution (website, winget, GitHub, itch.io), signing, and listing a companion browser extension."
use-when: ["preparing a Steam store page for a utility", "making capsule art, screenshots or a trailer for an FPS, overlay or display tool", "submitting a WPF/.NET app to the Microsoft Store as MSIX or MSI/EXE", "writing store copy that won't get flagged for misleading or anti-cheat claims", "checking image sizes before upload"]
stack: [steam, steamworks, microsoft-store, partner-center, msix]
level: beginner
---

# Store Listing and Screenshots for a Gaming Utility

> [!summary] TL;DR
> - **Steam accepts non-games only in listed categories.** An FPS counter, overlay, profile switcher or display tool fits **"Player Tools"**. It costs $100 per app (paid back after $1,000 adjusted gross revenue), and Steam bans ad-funded software and software that changes PCs "in unexpected or harmful ways". So say clearly what you change and that you restore it.
> - **Steam store assets:** header 920×430, small 462×174, main 1232×706, vertical 748×896, **≥5 screenshots at 1920×1080+ (16:9)**. **Library assets:** capsule 600×900, header 920×430, hero 3840×1240 (no text), logo 1280 wide and/or 720 tall transparent PNG. Capsules carry **no text except the product name**.
> - **Build review needs a trailer.** At least one trailer marked gameplay; for a utility, that means the app in real use. Submit the store page **7+ business days** before you want it live.
> - **Microsoft Store:** desktop screenshots are PNG **≥1366×768** (up to 10, ≤50 MB, captions ≤200 chars, no extra logos or marketing text). The 300×300 app tile icon is strongly recommended. Trailers are 1920×1080 MP4/MOV ≤2 GB with a 1920×1080 PNG thumbnail. MSI/EXE submissions need a **versioned HTTPS URL, silent install, and every PE signed** by a Trusted Root Program CA.
> - **Some effects don't show up in screenshots** (driver-level colour is applied after capture). For those, use a clearly labelled *simulated* before/after or a camera shot of the monitor; for every tool, never claim "ban-proof" or "+FPS" without proof.

## Use this note when
- You're about to make store art or upload a build for a gaming utility.
- A store reviewer rejected your page and you need to know what they check.
- You want listing copy that sells without misleading claims.

Read instead: [[Where to Sell Desktop Software]] for fees, payouts, refunds and Steam keys; [[Store Fees and Alternative Distribution 2026]] for channel economics; [[Mockup, Screenshot and Trailer Tools]] for the tools; [[App Store Optimisation]] for keyword work; [[Marketing a PC Utility]] for launch.

## Steam

### Is a utility allowed?

Steam Direct (checked 2026-11-28) says Steam "primarily" accepts games, and takes non-game software only in these categories: Animation & Modeling, Audio/Video Production, Design & Illustration, Photo Editing, Educational & Tutorials, Finance & Accounting, **Player Tools**, and SteamVR Tools (drivers, overlays, utilities). Explicitly prohibited:
- software that modifies customers' computers in unexpected or harmful ways (malware, viruses);
- software that fraudulently gathers sensitive information;
- apps with an **advertising-based business model**;
- blockchain apps that issue or exchange crypto or NFTs.

For a colour utility, the "unexpected or harmful" line is the one to design for. State on the page exactly what changes (GPU colour settings per display), that nothing touches games, and that everything resets on exit. That's the same content as your trust page from [[Anti-Cheat Compatibility Checklist]].

Precedents in the "Utilities" genre: Lossless Scaling, Wallpaper Engine and DisplayFusion (see [[Where to Sell Desktop Software]]). Read their pages before writing yours.

### Store assets (Steamworks "Store Graphical Assets", checked 2026-11-28)

| Asset | Size (px) | Required | Rules |
|---|---|---|---|
| Header capsule | 920 × 430 | Yes | Smaller sizes are generated from it |
| Small capsule | 462 × 174 | Yes | Generates 120×45 and 184×69; the logo should nearly fill it |
| Main capsule | 1232 × 706 | Yes | Home page carousel |
| Vertical capsule | 748 × 896 | Yes | Seasonal sale pages |
| Screenshots | ≥ 1920 × 1080, 16:9 | ≥ 5 | Mark at least 4 "suitable for all ages" or you lose some placements |
| Page background | 1438 × 810 | Optional | Auto-made from the last screenshot if absent |
| Bundle header | 707 × 232 | Bundles only | |

Capsule rules: key art plus logo, **no quotes or text beyond the product name**, legible logo. Capsule art "generally should not change"; use **Artwork Overrides** (they expire automatically) for time-limited text such as a sale or a big update.

### Library assets (checked 2026-11-28)

| Asset | Size (px) | Rules |
|---|---|---|
| Library capsule | 600 × 900 (300×450 generated) | Key art + logo; no text beyond the name |
| Library header | 920 × 430 | Falls back to the store header if unset |
| Library hero | 3840 × 1240 (1920×620 generated) | **No text at all**; keep critical content in the centred **860 × 380** safe area |
| Library logo | 1280 wide and/or 720 tall, transparent PNG | Logotype + optional logomark only; choose a position after upload |

Library assets only show in the client after the store page is published.

### Screenshots for a utility

Steam's rules are written for games: screenshots should "exclusively show the gameplay", with no concept art, awards or marketing copy, and menus only if they're a unique part of the game. For a utility, read "gameplay" as **the product in real use**:

| Slot | Shows | Why |
|---|---|---|
| 1 | The app's main window or tray flyout over a real desktop, profile list visible | Instant "what is this" |
| 2 | Per-game profile editor with a game's icon and the core setting (overlay layout, audio device, colour slider) | The core feature |
| 3 | The benefit: the overlay over a real game, a frametime chart, or (for display tools) a labelled **simulated** before/after | See the capture note below |
| 4 | Multi-monitor view: two displays, different settings | Differentiator |
| 5 | Overlay or HUD over a game (if you have one), or the hotkey/settings page | Breadth |
| 6+ | HDR handling, "restore on crash" status, localisation | Trust details |

Practical rules:
- Capture at **1920×1080** (or 3840×2160 scaled down), 100% scale, a clean desktop and the app in dark mode if that's your default.
- Localised screenshots: drop alternates onto a thumbnail, with a language suffix in the filename (`foo_japanese.jpg`).
- Don't bake headline text into screenshots ("BEST FPS TOOL"). It's against the rules for games and reviewers apply them to software too (**unverified** how strictly). Use the description and the "About" section for words.
- Use games you have rights to show. A neutral approach is your own test scene, a game whose publisher allows media use, or a CC0/licensed scene. Using big-brand game art in screenshots or capsules can raise IP questions (**unverified** Valve stance for utilities; avoid logos of other companies in any case).

### When screenshots can't show the effect (display colour tools)

This only matters if your tool changes display colour. NVAPI DVC, ADLX saturation and IGCL CSC are applied in the **display engine after composition**, so `PrintScreen`, Windows.Graphics.Capture and OBS capture the frame *before* the effect. Same-machine before/after screenshots therefore look identical. This is observed behaviour of driver-level colour (**verify on your hardware**; gamma ramps and ICC/MHC2 may behave differently). HDR captures also look washed out unless tone-mapped (see [[HDR, Monitors and Multi-Monitor]]).

Honest options:
1. **Simulated before/after:** apply an equivalent saturation adjustment to the "after" half in an image editor, and label it on the image ("Simulated preview, actual look depends on your monitor"). One small label like that is a disclosure, not marketing copy.
2. **Camera shot of the monitor:** tripod, manual exposure and white balance, same settings for both shots. It looks "real" but loses quality; good for a trailer segment.
3. **The UI as the hero:** most screenshots show controls and profiles, not the effect.

Never use exaggerated simulations. If the "after" is more saturated than the app can produce, expect refund requests and negative reviews.

### Trailer

| Item | Steam rule / guidance |
|---|---|
| Format | `.mov`, `.wmv`, `.mp4`; H.264 + AAC preferred; audio downmixed to stereo |
| Resolution | Up to 1920×1080; 16:9 preferred, 4:3 accepted |
| Frame rate | 30/29.97 or 60/59.94 |
| Bitrate | 5,000+ kbps |
| Length | No limit stated; viewers may give the Discovery Queue under **10 seconds**, often muted |
| Review | Build review checks at least one trailer is uploaded and marked gameplay |

A 45–60 second utility trailer: 0–5 s the problem (a stutter you can feel but can't see, or a setting you keep changing by hand); 5–20 s install → tray → pick game → the core setting; 20–35 s the automatic part (overlay appears, profile switches on alt-tab); 35–50 s multi-monitor, HDR awareness, "restores everything on exit"; 50–60 s logo and the supported Windows versions and GPUs. Burned-in captions, because many viewers watch without sound.

### Review: what Valve checks and what fails

From the Steamworks review-process page (2026-11-28):
- **Store page review** checks basic info, descriptions, content survey, system requirements, screenshots, capsule and library assets, support info, developer/publisher names, tags, and the anti-cheat disclosure when relevant. Reviewers compare the page against the build.
- **Build review** checks platforms and launch options, a trailer marked gameplay, depots/packages and a default-branch build, clean-machine install with redistributables (include the .NET runtime or ship self-contained), and that listed features and languages work.
- **Common failures:** placeholder or inconsistent names, missing English fields, features or languages listed but absent, missing redistributables or debug builds, unpublished Steamworks changes ("invalid app config"), review prompts or in-app ads.
- **Timing:** submit the store page at least **7 business days** before the target date. The required 5-minute Steam playtest must be within the last 7 days (or since the last build upload).

Utility-specific risks (a reading of the rules, **unverified** as stated reviewer policy):
- Claims you can't show in the build ("+30% FPS", "reduces input lag") read as misleading. Show measured data or cut them (see [[Performance Tweaks - Real vs Placebo]]).
- "Undetectable", "ban-proof" or "works with all anti-cheat" invites trouble from Valve, publishers and users. Use "uses only Windows and GPU-driver settings; doesn't read, modify or inject into games; compatibility is community-tested, not guaranteed."
- A tray app launched from Steam must show a window or a clear first-run notice. A silent tray icon looks like "doesn't launch" to a reviewer.

## Microsoft Store

### Account and package
- Individual developer registration has been **free since 2025-09-10** (Windows Developer blog). Company accounts reportedly became free in May 2026 (**unverified**, secondary report).
- **MSIX** (recommended): free Microsoft signing and CDN hosting, clean updates. It's needed if you also ship the [[Xbox Game Bar Widget Build Guide]] widget.
- **MSI/EXE** (allowed since June 2021). Requirements from Learn (checked 2026-11-28):
  - an HTTPS **versioned download URL** whose binary never changes after submission;
  - the binary and **all PE files signed** with a certificate chaining to a Microsoft Trusted Root Program CA;
  - a **silent install** (a UAC prompt is fine);
  - a standalone offline installer, not a web stub;
  - no bundled unrelated software.

### Listing images (Learn "App screenshots, images, and trailers for MSIX app", page updated 2026-08-24)

| Asset | Spec |
|---|---|
| Desktop screenshots | PNG, landscape or portrait, **≥ 1366 × 768**, up to 3840 × 2160; **1 required, up to 10**; ≤ 50 MB each; caption ≤ 200 chars; Microsoft suggests 4+ (FAQ: 5–8) |
| Screenshot layout | Critical visuals and text in the **top two-thirds** (overlays can cover the bottom third); **no extra logos, icons or marketing messages**; avoid extreme light/dark or high-contrast stripes |
| 1:1 app tile icon | **300 × 300**, strongly recommended for apps; overrides the package icon |
| 2:3 poster art | 720 × 1080 or 1440 × 2160 — **games** (not apps); required on Xbox |
| 1:1 box art | 1080 × 1080 or 2160 × 2160 — games |
| 16:9 super hero art | 1920 × 1080 or 3840 × 2160 PNG, **no text**, avoid showing app UI, key content centred and out of the bottom third; needed for trailers to show at the top |
| Trailers | Up to 15; MP4 (H.264 High, AAC 48 kHz) or MOV (ProRes); **1920 × 1080**; ≤ 2 GB; ≤ 60 s recommended; PNG thumbnail 1920 × 1080; title ≤ 255 chars; optional WebVTT captions (< 50 MB) and MP3 audio description; no age ratings in Store-page trailers |

Screenshots and captions are **per language**: you upload images separately for each listing language, even if they're the same files. Export/import of listings helps once you have several languages.

### Listing text and certification
- The description, short description, features list, search terms, "What's new" and privacy policy URL are all set per language. Current character limits aren't re-checked here (**unverified**); see [[App Store Optimisation]].
- Complete the **age rating questionnaire** honestly. A utility with no user-generated content normally rates low.
- Provide a privacy policy if you collect any data (telemetry, crash reports, licence checks). Microsoft's policies require one when personal information is involved (**unverified** current wording).
- Certification also runs automated security scans. Unsigned helpers, packers or downloader stubs are the usual causes of failure for Win32 submissions ([[Code Signing and SmartScreen]], [[Antivirus False Positives]]).

## Copy that sells without getting flagged

Not run — check before use.
```text
SHORT DESCRIPTION (Steam, aim for ~250 chars):
FPS, 1% lows and frametime for any game, without injecting anything. FrameMeter reads
Windows' own frame events, shows a click-through overlay per game and saves benchmark runs
you can compare. Nothing is injected into games.

ABOUT - first lines:
Stutter you can feel but can't see? FrameMeter shows FPS, 1% lows and a frametime graph
for every game, and remembers your layout per game.

- Per-game overlay profiles, shown when the game is in front, hidden on alt-tab
- FPS, 1% / 0.1% lows and frame-time graph from PresentMon (no injection)
- A/B benchmark mode: compare two settings on the same scene and see if it really helped
- Multi-monitor aware: the overlay follows the game's screen
- Crash-safe: anything the app changes is restored if something goes wrong

WHAT WE TOUCH / NEVER TOUCH:
FrameMeter reads frame timing from Windows event tracing and draws its own window on top.
It never reads, modifies or injects into game processes, installs no drivers, and needs no admin rights.
Anti-cheat compatibility is tested by us and the community on the titles listed on our website;
it is not guaranteed by any anti-cheat vendor.

SYSTEM REQUIREMENTS:
Windows 10 22H2 or Windows 11 · any DirectX 11/12 or Vulkan GPU · overlay not visible in
exclusive-fullscreen games (borderless recommended) · 50 MB disk
```

Words to avoid: *undetectable, bypass, ban-proof, boost FPS, reduces input lag* (unless measured), and competitors' trademarks in the title or capsule.

## Direct distribution next to the stores

Most gaming utilities also ship from their own website, and power users install from winget or GitHub. Each channel has its own trust signals.

| Channel | What users and gatekeepers check | Must-haves |
|---|---|---|
| Own website download | SmartScreen reputation, signature, HTTPS, a real company/person name | Signed installer and every PE, stable download URL per version, SHA-256 shown on the page, changelog, privacy policy |
| **winget** (`microsoft/winget-pkgs`) | Manifest validation, automated malware scan, installer hash | Versioned HTTPS URL that never changes content, silent switches, `InstallerSha256`; a new PR per release (automate with `wingetcreate` or a GitHub Action) |
| GitHub Releases | Signature, release notes, reproducible tags | Signed assets, checksums file, no "latest" URL reuse for different binaries |
| itch.io | Accepts tools and utilities as well as games | Same signing; itch's app and butler for updates are optional |
| Microsoft Store | Covered above | MSIX or MSI/EXE rules above |
| Steam | Covered above | Player Tools category, review rules above |

Example winget manifest (singleton format shown for brevity; current winget-pkgs submissions use the multi-file format, and the schema version moves — **verify** against the repo's current documentation before submitting):

Not run — check before use.
```yaml
# manifests/e/ExampleDev/FrameMeter/1.4.0/ExampleDev.FrameMeter.yaml
PackageIdentifier: ExampleDev.FrameMeter
PackageVersion: 1.4.0
PackageLocale: en-US
Publisher: ExampleDev
PackageName: FrameMeter
License: Proprietary
ShortDescription: FPS and frame-time overlay that never touches the game process.
Installers:
  - Architecture: x64
    InstallerType: inno
    InstallerUrl: https://downloads.example.test/framemeter/1.4.0/FrameMeter-1.4.0-x64.exe
    InstallerSha256: 0000000000000000000000000000000000000000000000000000000000000000
    InstallerSwitches:
      Silent: /VERYSILENT /SUPPRESSMSGBOXES /NORESTART
      SilentWithProgress: /SILENT /SUPPRESSMSGBOXES /NORESTART
    UpgradeBehavior: install
ManifestType: singleton
ManifestVersion: 1.6.0
```

The domain uses the reserved `.test` TLD and the hash is a placeholder. Never re-upload a different binary to the same versioned URL: winget installs fail with a hash mismatch, and users see it as tampering.

Signing in one paragraph: sign every exe, dll and installer with a timestamped Authenticode signature; since 2024 EV certificates no longer bypass SmartScreen reputation, so the cheapest valid option (including Microsoft's cloud signing service where eligible) is usually the right one; MSIX submitted to the Microsoft Store is re-signed by Microsoft. Details and costs: [[Code Signing and SmartScreen]]; AV false positives: [[Antivirus False Positives]]; release pipeline: [[Template - GitHub Actions Release Pipeline for a Windows App]].

## What great looks like

- [ ] The first screenshot shows the tool working **over a real game** within one second of looking at it; captions say the benefit in under 8 words.
- [ ] Every claim on the page is backed by something in the app (a benchmark card, a restore-on-exit setting, a dated compatibility table).
- [ ] The page states what the tool changes on the PC and how it is undone, in plain words, above the fold or in the first description paragraph.
- [ ] No anti-cheat promises; a link to the compatibility page instead.
- [ ] Assets generated from one master file by a script that fails on wrong sizes.
- [ ] The same version number, changelog and screenshots across Steam, Microsoft Store, winget and the website on release day.
- [ ] Download page shows signature publisher name and SHA-256; installer signed; uninstall leaves no drivers, services or changed settings behind.
- [ ] Support link, privacy policy and refund policy reachable from every listing.

## Second worked example: listing a companion browser extension

Context: the same developer ships a small browser extension that adds "Launch with profile" buttons to game store pages and shows the user's saved per-game settings. It talks to the desktop app through native messaging. Browser stores review very differently from Steam.

| Topic | Chrome Web Store / Edge Add-ons / Firefox AMO | What to do |
|---|---|---|
| Single purpose | Chrome's policy requires one narrow, clear purpose | "Adds launch buttons for your desktop profiles to game store pages" — nothing else |
| Permissions | Every permission must be justified in the dashboard; broad host permissions trigger longer reviews | Request only the store domains you modify (`https://store.steampowered.com/*`), plus `nativeMessaging`; no `<all_urls>` |
| Native messaging | The extension talks to a host registered by the desktop installer (registry key per browser) | Validate every message on the desktop side; the extension is untrusted input |
| Data disclosure | Chrome's privacy practices form; Firefox's data-collection rules | Declare "no data collected" only if true; no analytics in the extension |
| Remote code | Manifest V3 forbids remotely hosted code | Bundle all scripts |
| Screenshots | Chrome: 1280×800 or 640×400 (**verify** current sizes) | Show the button on a real store page with your app's tray visible |
| Trademarks | Store names in descriptions are fine for compatibility; logos are not yours | "Works on Steam store pages", no Steam logo in your icon |

The extension's listing should link to the desktop app's page, and the desktop app's listing should mention the extension as optional. Detailed extension rules are in [[Browser Extensions Build Guide]]; security of the native-messaging bridge follows [[App Security Basics]].

## Common AI mistakes with store listings

| Mistake | Fix |
|---|---|
| "Boosts FPS by up to 40 %" | Measured, reproducible claims only, or none |
| "Anti-cheat safe / undetectable" | "Doesn't interact with games; see our tested-games table" |
| Text on Steam capsules beyond the product name | Name only |
| Reusing a desktop screenshot of the app window with no game visible | Show it working over a game |
| GPU vendor logos in the key art | Text names in the description only |
| Submitting MSI/EXE to the Store with unsigned helper DLLs | Sign every PE |
| Changing the binary behind a versioned download URL | New version, new URL |
| Forgetting a privacy policy because "we collect nothing" | Stores still require one; say what you don't collect |

## Decision guide

| Situation | Do this |
|---|---|
| First paid launch of a gaming utility | Steam (Player Tools) + own site via a merchant of record; Microsoft Store as a free listing (see [[Where to Sell Desktop Software]]) |
| You can't show the effect in screenshots | UI-led screenshots + one labelled simulated before/after + a camera segment in the trailer |
| Reviewer flags text in screenshots | Remove headline text; keep only a tiny "Simulated" disclosure where needed |
| Microsoft Store and you already build MSIX | Ship MSIX (free signing, auto-update); add the Game Bar widget later |
| Microsoft Store with a classic WiX/Inno installer | MSI/EXE route: versioned URL, silent switch, sign every PE |
| Planning a big sale or a v2 | Steam Artwork Override, not a permanent capsule edit |
| Users asking "does it work on my setup?" | Put hardware and mode limits (exclusive fullscreen, NVIDIA laptops for colour tools) in requirements and the FAQ before launch, not after reviews |

## Checklist
- [ ] Steam category = Player Tools; page states what changes and that it restores.
- [ ] All 4 store capsules + 4 library assets at exact sizes; no text beyond the name; hero has no text.
- [ ] ≥5 screenshots at 1920×1080, ≥4 marked all ages; no baked-in marketing text.
- [ ] Simulated before/after labelled as simulated; strength matches what the app really does.
- [ ] Trailer uploaded and marked gameplay; captions burned in; first 5 s explains the product muted.
- [ ] Build installs on a clean machine through Steam; self-contained .NET or redistributable selected.
- [ ] Store page submitted ≥7 business days before the target date; playtest done in the last 7 days.
- [ ] Microsoft Store: 1366×768+ PNG screenshots per language, 300×300 tile icon, privacy policy URL, age rating.
- [ ] MSI/EXE: versioned HTTPS URL, silent install, every PE signed, no web stub.
- [ ] No "undetectable/ban-proof/+FPS" claims anywhere (page, trailer, screenshots, tags).

## Quick reference

| Steam asset | Size |
|---|---|
| Header capsule | 920×430 |
| Small capsule | 462×174 |
| Main capsule | 1232×706 |
| Vertical capsule | 748×896 |
| Screenshot | ≥1920×1080, 16:9, ≥5 |
| Page background | 1438×810 (optional) |
| Library capsule | 600×900 |
| Library header | 920×430 |
| Library hero | 3840×1240, safe area 860×380 |
| Library logo | 1280 w and/or 720 h, transparent PNG |
| Trailer | ≤1920×1080, 5,000+ kbps, H.264/AAC |

| Microsoft Store asset | Size |
|---|---|
| Desktop screenshot | ≥1366×768 PNG, ≤50 MB, up to 10 |
| App tile icon | 300×300 |
| Super hero art | 1920×1080 or 3840×2160, no text |
| Trailer + thumbnail | 1920×1080, ≤2 GB, ≤60 s recommended |

## Worked example

**Goal:** take an FPS overlay tool (here `FrameMeter`) from "build works" to "Steam page and Microsoft Store listing submitted", with every asset at the right size, honest screenshots, and copy that passes review. Display colour tools follow the same steps plus the labelled simulated before/after.

**Step 1 — make one master key art.** 3840 × 2160 PNG, the logo on its own layer, nothing important within 10 % of the edges. All capsules are crops of this file, so the brand looks the same everywhere.

**Step 2 — generate and check every asset with a script** (below). It crops the master to each Steam capsule, optionally writes a labelled simulated before/after (display colour tools only), and fails the build if any file in `store-assets/` is the wrong size.

**Step 3 — capture the five screenshots** in this order: the overlay over a real game; the per-game overlay editor; a saved A/B benchmark comparison; two monitors with the overlay on the game's screen only; settings showing "Restore on exit" and the hide-overlay hotkey. 1920 × 1080, 100 % scaling, dark mode, a clean wallpaper.

**Step 4 — fill the page.**

| Field | FrameMeter value |
|---|---|
| Category | Software → Player Tools (genre Utilities) |
| Short description | The 250-character text from the copy template above |
| Supported OS | Windows 10 22H2, Windows 11 (64-bit) |
| Languages | English (interface, full audio: no) — add more only when the build has them |
| Anti-cheat field | "No anti-cheat in FrameMeter; it does not interact with game processes" (wording: **unverified** that Steam's field is meant for this, but reviewers compare the page with the build) |
| Price | Your choice; see [[Pricing Models for Desktop Utilities]] |
| Trailer | 55 s, script from the trailer section, captions burned in |

**Step 5 — Microsoft Store.** Reuse the screenshots (they already meet ≥1366 × 768), export the 300 × 300 tile icon from the master logo, write captions of 200 characters or less, and attach the privacy policy URL from your website.

**Step 6 — submit the Steam page 7+ business days before launch**, then the build, then the 5-minute playtest.

Not run — check before use.
```csharp
// StoreAssets.cs - .NET 10 console tool, Windows only (System.Drawing.Common).
// Usage: StoreAssets <master-keyart.png> <ui-screenshot.png> <out-folder> [saturation, e.g. 1.35: display colour tools only]
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;

static class StoreAssets
{
    static readonly (string Name, int W, int H)[] SteamCapsules =
    {
        ("header_capsule", 920, 430), ("small_capsule", 462, 174), ("main_capsule", 1232, 706),
        ("vertical_capsule", 748, 896), ("library_capsule", 600, 900), ("library_header", 920, 430),
        ("library_hero", 3840, 1240), ("page_background", 1438, 810),
    };

    static int Main(string[] a)
    {
        if (a.Length < 3) { Console.Error.WriteLine("args: master ui-shot out [sat]"); return 1; }
        Directory.CreateDirectory(a[2]);
        using var master = new Bitmap(a[0]);
        foreach (var (name, w, h) in SteamCapsules)
            using (var img = CoverCrop(master, w, h)) img.Save(Path.Combine(a[2], name + ".png"), ImageFormat.Png);

        if (a.Length >= 4)   // only for effects a screenshot can't capture (driver-level colour)
        {
            using var shot = new Bitmap(a[1]);
            using var compare = SimulatedBeforeAfter(shot, float.Parse(a[3], System.Globalization.CultureInfo.InvariantCulture));
            compare.Save(Path.Combine(a[2], "screenshot_03_simulated.png"), ImageFormat.Png);
        }

        return Validate(a[2]) ? 0 : 2;
    }

    /// Scale to cover the target, then centre-crop. Same idea as CSS object-fit: cover.
    static Bitmap CoverCrop(Image src, int w, int h)
    {
        float scale = Math.Max((float)w / src.Width, (float)h / src.Height);
        int sw = (int)Math.Ceiling(w / scale), sh = (int)Math.Ceiling(h / scale);
        var srcRect = new Rectangle((src.Width - sw) / 2, (src.Height - sh) / 2, sw, sh);
        var dst = new Bitmap(w, h, PixelFormat.Format32bppArgb);
        using var g = Graphics.FromImage(dst);
        g.InterpolationMode = InterpolationMode.HighQualityBicubic;
        g.PixelOffsetMode = PixelOffsetMode.HighQuality;
        g.DrawImage(src, new Rectangle(0, 0, w, h), srcRect, GraphicsUnit.Pixel);
        return dst;
    }

    /// Left half untouched, right half saturated with a luminance-preserving matrix, then labelled.
    /// Pick 'sat' by comparing against a camera photo of the real effect: never stronger than the app's maximum.
    static Bitmap SimulatedBeforeAfter(Bitmap src, float sat)
    {
        const float lr = 0.3086f, lg = 0.6094f, lb = 0.0820f;          // Haeberli luminance weights (linear-ish)
        float s = sat, i = 1 - s;
        var cm = new ColorMatrix(new[]
        {
            new[] { i * lr + s, i * lr,     i * lr,     0, 0 },
            new[] { i * lg,     i * lg + s, i * lg,     0, 0 },
            new[] { i * lb,     i * lb,     i * lb + s, 0, 0 },
            new[] { 0f, 0, 0, 1, 0 },
            new[] { 0f, 0, 0, 0, 1 },
        });
        var dst = new Bitmap(src.Width, src.Height, PixelFormat.Format32bppArgb);
        using var g = Graphics.FromImage(dst);
        g.DrawImage(src, 0, 0, src.Width, src.Height);
        using var attrs = new ImageAttributes();
        attrs.SetColorMatrix(cm);
        int half = src.Width / 2;
        g.DrawImage(src, new Rectangle(half, 0, src.Width - half, src.Height),
                    half, 0, src.Width - half, src.Height, GraphicsUnit.Pixel, attrs);

        using var pen = new Pen(Color.White, 3);
        g.DrawLine(pen, half, 0, half, src.Height);                     // split line
        using var font = new Font("Segoe UI", src.Height / 45f, FontStyle.Regular, GraphicsUnit.Pixel);
        using var back = new SolidBrush(Color.FromArgb(160, 0, 0, 0));
        const string label = "Simulated preview - actual look depends on your monitor";
        var size = g.MeasureString(label, font);
        var pos = new PointF(src.Width - size.Width - 24, 24);          // top area: Microsoft overlays cover the bottom third
        g.FillRectangle(back, pos.X - 8, pos.Y - 4, size.Width + 16, size.Height + 8);
        g.DrawString(label, font, Brushes.White, pos);
        return dst;
    }

    /// Fails if any known asset has the wrong size or a screenshot is under 1920x1080 / not 16:9.
    static bool Validate(string folder)
    {
        bool ok = true;
        foreach (var f in Directory.EnumerateFiles(folder, "*.png"))
        {
            using var img = Image.FromFile(f);
            var name = Path.GetFileNameWithoutExtension(f);
            var spec = SteamCapsules.FirstOrDefault(c => c.Name == name);
            if (spec.Name is not null && (img.Width != spec.W || img.Height != spec.H))
            { Console.Error.WriteLine($"{name}: {img.Width}x{img.Height}, want {spec.W}x{spec.H}"); ok = false; }
            if (name.StartsWith("screenshot") &&
                (img.Width < 1920 || img.Height < 1080 || img.Width * 9 != img.Height * 16))
            { Console.Error.WriteLine($"{name}: {img.Width}x{img.Height}, want >=1920x1080 at 16:9"); ok = false; }
        }
        return ok;
    }
}
```

Notes on the script:
- The library hero must have **no text**. If your master has the logo baked in, export a logo-free master for the hero and the page background.
- The Haeberli matrix works on gamma-encoded pixels here, so it only approximates a driver's saturation, which is another reason the label says "simulated".
- The library logo (transparent PNG, 1280 wide and/or 720 tall) and the 300 × 300 Microsoft tile come from the logo file, not the key art; export them from your design tool.

## Pitfalls
- **Before/after screenshots that look identical (display colour tools).** Driver colour isn't captured. Fix: labelled simulation or a camera shot.
- **Over-cooked simulations.** They sell, then they cause refunds. Fix: match the app's real maximum and say "simulated".
- **Headline text in capsules or screenshots.** Against Steam's capsule rules and Microsoft's screenshot guidance. Fix: name only; words go in the description.
- **Forgetting the library assets.** The client shows grey placeholders. Fix: upload all four before release.
- **A silent tray app on review.** The reviewer sees nothing launch. Fix: first run opens the main window with a short "FrameMeter lives in your tray" tip.
- **Framework-dependent .NET build on Steam.** It fails on a clean machine. Fix: self-contained publish, or select the redistributable.
- **Changing the MSI/EXE at the same URL.** That breaks Microsoft's rule. Fix: a new versioned URL for every release.
- **Users buying a tool their setup can't run** (an overlay in exclusive-fullscreen games, a colour tool on an NVIDIA laptop). Fix: state it in requirements, offer a free demo or trial build, and for colour tools point Intel-panel users to the IGCL route ([[Intel Arc Colour Control with IGCL]]).

## FAQ

**What can I honestly say about anti-cheat on the store page?**
Say what the app does and doesn't do ("reads Windows frame events and draws its own window; never touches game processes") and that compatibility is community-tested, not vendor-approved. Never write "undetectable", "safe from bans" or "approved by" unless a vendor has said so in writing ([[Anti-Cheat Compatibility Checklist]]).

**How do I show multi-monitor support when screenshots must be 16:9?**
Don't upload a 3840 × 1080 desktop strip. Compose two scaled-down monitor frames side by side on a 1920 × 1080 canvas, or photograph the real two-monitor desk. Label each screen with the profile it shows.

**My HDR screenshots look grey. What do I do?**
Take store screenshots with HDR off unless the shot is about HDR. For an HDR feature shot, capture FP16 and tone-map to SDR before export ([[Launchers, Capture and Integrations]], [[HDR, Monitors and Multi-Monitor]]).

**Can I use the NVIDIA, AMD and Intel names or logos?**
Plain-text names to state compatibility ("works with NVIDIA, AMD and Intel GPUs") are normal nominative use. Logos usually need a partner programme or permission, so leave them out of capsules and screenshots (a common reading, not legal advice).

**How does Steam's refund rule interact with a tray app?**
Steam refunds within 14 days of purchase and under 2 hours of run time. A tray app launched through Steam counts as "playing" the whole time it runs, so users pass 2 hours on day one. Mention a free demo or trial so people decide before buying, and expect fewer refunds rather than relying on the 2-hour cut-off.

**Should the Steam build use the Steamworks API?**
Only if you need it (achievements and cloud saves don't matter for a utility). Without it, users can launch the exe outside Steam, which suits a tray app that starts at login. If you add DRM through `SteamAPI_RestartAppIfNecessary`, autostart at login will relaunch through Steam, which surprises users.

**Is a Steam demo allowed for software?**
Steam supports separate demo apps, and Player Tools apps have used them (**unverified** that every software category may). A 7-day trial built into the main app via your own licensing is the alternative ([[In-App Licensing Engineering]]).

**What age rating does a gaming utility get on the Microsoft Store?**
The IARC questionnaire usually gives the lowest rating (PEGI 3 / ESRB Everyone) for an app with no user content, chat or purchases of random items. Answer honestly; if the app shows game footage with violence in the trailer, that is judged separately.

**Which Steam tags should a utility use?**
Use the "Utilities" genre and descriptive tags such as Software, Utilities and Customization, plus the hardware you support. Avoid tags for game genres you don't have; they put you in front of the wrong buyers ([[App Store Optimisation]]).

**Should I publish to winget?**
Yes, if you have a signed installer with silent switches and stable versioned URLs; gaming-PC enthusiasts use it, and it costs nothing. Automate the manifest PR in your release pipeline.

**Is itch.io a good place for a utility?**
It accepts tools, has a pay-what-you-want model and no review queue, which makes it good for betas. It brings little discovery for utilities; treat it as an extra channel.

**Does the Microsoft Store re-sign my app?**
MSIX packages submitted to the Store are signed by Microsoft. MSI/EXE submissions are not: you sign every PE yourself.

## Unverified / changes fast
- How strictly Valve applies "gameplay only" screenshot rules and text bans to software.
- Valve's stance on third-party game footage in utility screenshots and trailers.
- Microsoft company-account fee removal (May 2026, secondary source) and current listing text limits.
- Microsoft privacy-policy trigger wording.
- That driver-level colour is never captured by screenshots on every GPU/driver/capture path (test yours).
- Steam rule text and sizes change; re-check the Steamworks pages before each launch.

- Current winget manifest schema version and required file layout.
- Chrome Web Store screenshot sizes and review times.

## Real-world references
- [[Gaming Utility Teardowns]] — how Lossless Scaling, Wallpaper Engine, RTSS and other utilities present themselves.
- [[Paid Utility Teardowns]] — store pages and pricing of paid Windows utilities.
- [[Mockup, Screenshot and Trailer Tools]] — tools to make the capsules, mock-ups and trailer.
- [[Platform Policies and Guidelines Directory]] — Steam and Microsoft Store policy pages in one place.
- [[Template - GitHub Actions Release Pipeline for a Windows App]] — run the asset check above in CI before every store upload.
- Steam refund policy (14 days / 2 hours): https://store.steampowered.com/steam_refunds/
- Steamworks store graphical assets overview: https://partner.steamgames.com/doc/store/assets
- Microsoft Store policies (listing accuracy, privacy policy, restricted capabilities): https://learn.microsoft.com/en-us/windows/apps/publish/store-policies

- winget-pkgs repository and manifest docs: https://github.com/microsoft/winget-pkgs
- [[Template - GitHub Actions Release Pipeline for a Windows App]] — automating signing, hashes and the winget PR.

## Sources
Checked 2026-11-28:
- https://partner.steamgames.com/steamdirect — non-game categories (incl. Player Tools), prohibited software types, $100 fee and $1,000 recoup
- https://partner.steamgames.com/doc/store/assets/standard — store capsule sizes, screenshot minimums and rules, Artwork Overrides
- https://partner.steamgames.com/doc/store/assets/libraryassets — library capsule/header/hero/logo sizes, safe area, text rules
- https://partner.steamgames.com/doc/store/trailer — trailer formats, resolution, bitrate, first-seconds advice
- https://partner.steamgames.com/doc/store/review_process — store and build review checks, common failures, 7-business-day lead time
- https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/screenshots-and-images — Microsoft Store screenshots, logos, trailers, super hero art (updated 2026-08-24)
- https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msi/app-package-requirements — MSI/EXE requirements (updated 2026-08-24)
- https://blogs.windows.com/windowsdeveloper/2025/09/10/free-developer-registration-for-individual-developers-on-microsoft-store/ — free individual accounts

- https://learn.microsoft.com/en-us/windows/package-manager/package/manifest — winget manifest format (from memory; not re-fetched 2026-12)
- https://developer.chrome.com/docs/webstore/program-policies — single purpose and permissions policies (from memory; not re-fetched 2026-12)

## Related
- [[Where to Sell Desktop Software]] — fees, payouts, refunds, Steam keys, channel choice
- [[Mockup, Screenshot and Trailer Tools]] — tools to make the assets
- [[App Store Optimisation]] — titles, keywords, conversion
- [[Marketing a PC Utility]] and [[Landing Pages That Sell an App]] — the rest of the funnel
- [[Gaming Utility Teardowns]] — how competitors present themselves
- [[Anti-Cheat Compatibility Checklist]] — the trust wording the listing reuses
- [[Code Signing and SmartScreen]] — signing every PE for the Store
- [[Xbox Game Bar Widget Build Guide]] — the Store-only widget edition
