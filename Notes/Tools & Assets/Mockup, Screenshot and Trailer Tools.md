---
created: 2026-11-27
updated: 2026-12-01
tags: [tools, marketing, screenshots]
source: claude-chat
cssclasses: [sec-tools]
type: reference
summary: "Tools for capturing clean screenshots and GIFs of a Windows app, framing them in device or window mock-ups, building store screenshot sets, and recording/editing trailers (ShareX, Snipping Tool, ScreenToGif, Shots, CleanShot X, AppLaunchpad, Rotato, OBS, DaVinci Resolve, Clipchamp), with prices, licences and a capture checklist."
use-when: ["making store screenshots for a desktop or mobile app", "recording a GIF or video of a Windows utility", "framing screenshots in a device or browser mock-up", "cutting a trailer for Steam, Roblox or a landing page", "making Roblox thumbnails"]
stack: [windows, wpf, winui, electron, web, roblox, steam]
level: beginner
verified: 2026-11-28
---

# Mockup, Screenshot and Trailer Tools

Your store page and landing page sell the app before anyone installs it. These are the tools for capturing, framing and animating your UI, plus a checklist so screenshots look pro.

> [!summary] TL;DR
> - **Capture on Windows:** **ShareX** (free, GPL — region capture, scrolling capture, GIF, annotations) or the built-in **Snipping Tool** (Win+Shift+S; also records video). **ScreenToGif** (free) for short GIFs of a tray app or setting toggle.
> - **Frame it:** **Shots.so** (browser mock-ups, free tier + paid), Figma device frames, **MockUPhone** (free device frames). Mac users: **CleanShot X** (~$35 one-time Basic, 2026 prices disputed).
> - **Store screenshot sets:** **AppLaunchpad** (templates + every device size) or your own Figma template at the exact store sizes ([[App Dev Tools & Store Assets]] has the size table).
> - **Trailers:** record with **OBS Studio** (free, GPL), edit with **DaVinci Resolve** (free) or **Clipchamp** (built into Windows). 3D device animations: **Rotato** (Mac, paid).
> - Use **real UI with realistic data** (no lorem ipsum, no fake features), 100% or 200% scaling, a clean desktop, and consistent window size.
> - Music in trailers must be cleared for YouTube Content ID — see [[Sound Effects and Music Sources and Licences]].

## Use this note when
- Preparing Microsoft Store, Steam, App Store, Google Play or Roblox listing images.
- Making a GIF for a README, Product Hunt or Reddit post.
- Cutting a 30–60 s trailer.
- Wrong note? Store size requirements: [[App Dev Tools & Store Assets]]. What to say on the store page: [[App Store Optimisation]], [[Marketing a PC Utility]], [[Marketing an Indie Game]]. Building your own capture app: [[Screen Capture and Recording Tools Build Guide]].

## Capture tools

| Name | Platform | What it's for | Price (2026-11) | Licence | Link |
|---|---|---|---|---|---|
| **ShareX** | Windows | Region/window/scrolling capture, OCR, annotations, GIF/video recording, auto-upload, hotkeys, workflows | Free | GPL-3.0 | https://getsharex.com |
| **Snipping Tool** | Windows 11 | Win+Shift+S screenshots, built-in screen recording, text extraction | Free (built in) | Microsoft | — |
| **Xbox Game Bar** | Windows | Win+Alt+R recording of games/apps | Free (built in) | Microsoft | — |
| **ScreenToGif** | Windows | Record, edit frame-by-frame, export GIF/APNG/WebP/MP4 | Free | MS-PL (**unverified**) | https://www.screentogif.com |
| **PowerToys** | Windows | Color Picker (grab hex from screen), Screen Ruler, Text Extractor, Crop And Lock | Free | MIT | https://learn.microsoft.com/windows/powertoys/ |
| **OBS Studio** | Win/Mac/Linux | Pro recording and streaming; scenes for trailers and devlogs | Free | GPL-2.0 | https://obsproject.com |
| **CleanShot X** | macOS | Polished screenshots, scrolling capture, annotations, cloud links | Basic ~$35 one-time (1 yr updates) or Pro ~$10/user/mo annual — sources disagree (older $29) | Commercial | https://cleanshot.com/pricing |
| **Kap / Cap** | macOS (Cap also Windows) | Open-source screen recorders | Free (Cap has paid cloud) | MIT / AGPL (**unverified**) | https://cap.so |
| **Roblox Studio** | — | Screenshots/video with the Studio camera; hide UI and selection outlines (exact shortcut **unverified**) or use a free-camera plugin | Free | — | — |
| **NVIDIA ShadowPlay / AMD ReLive** | Windows | Low-overhead gameplay capture | Free with drivers | — | — |

## Mock-up and framing tools

| Name | What it's for | Price (2026-11) | Licence / output terms | Link |
|---|---|---|---|---|
| **Shots.so** | Drop a screenshot, get browser/device mock-ups with backgrounds, shadows, 3D tilt | Free + Basic/Pro plans (prices **unverified**); custom watermark on paid | Check free-tier watermark/commercial terms | https://shots.so |
| **Screely / Screenzy / Pika** | Browser-window frames with gradient backgrounds | Free / freemium (**unverified**) | Proprietary | https://screely.com |
| **MockUPhone** | Free device frames (phones, tablets, laptops) | Free | Proprietary; device images are trademarked — fine for screenshots | https://mockuphone.com |
| **Figma device frames / Community mock-up kits** | Full control; reusable templates | Free | Check each community file's licence | https://www.figma.com/community |
| **AppLaunchpad** | Store screenshot templates, resizing to every device size, localisation | Free plan plus paid | Good all-round starting point | https://theapplaunchpad.com |
| **Previewed** | 3D device mock-ups and promo videos | Free (720p, attribution) plus paid | The free licence isn't suited to commercial store listings | https://previewed.app |
| **Rotato** | Animated 3D device mock-up videos (Mac) | Paid, about $69–99 one-time | Best for trailers and social | https://rotato.app |
| **Screenhance** | Store screenshot generator | Free options | Fine for simple listings | https://screenhance.com |
| **Canva** | Thumbnails, social cards, store art templates | Free / Pro | Content licence limits — see [[Design & Prototyping Tools]] | https://www.canva.com |
| **Placeit / Smartmockups** | Photo-real mock-ups (laptop on a desk) | Paid subscriptions (**unverified**) | Proprietary | — |

## Trailer and video editing

| Name | What it's for | Price | Licence | Link |
|---|---|---|---|---|
| **DaVinci Resolve** | Pro editing, colour, audio (Fairlight) | Free; Studio ~$295 one-time (**unverified**) | Proprietary | https://www.blackmagicdesign.com/products/davinciresolve |
| **Clipchamp** | Quick edits, captions, templates; built into Windows 11 | Free + Premium | Microsoft; stock content has its own licence | https://clipchamp.com |
| **Shotcut / Kdenlive** | Open-source editors | Free | GPL | https://shotcut.org , https://kdenlive.org |
| **CapCut** | Fast social edits | Free + Pro | Check commercial terms for templates/music (**unverified**) | — |
| **Screen Studio** | Auto-zoom, smooth cursor product demos (Mac) | Paid (**unverified** price) | Commercial | https://screen.studio |
| **ffmpeg** | Convert, trim, make GIF/WebM, batch resize | Free | LGPL/GPL | https://ffmpeg.org |

### Code: turn an MP4 clip into a small, sharp GIF and WebM (ffmpeg, not run)

```bash
# 2-pass palette GIF, 15 fps, 800 px wide
ffmpeg -i demo.mp4 -vf "fps=15,scale=800:-1:flags=lanczos,palettegen" -y palette.png
ffmpeg -i demo.mp4 -i palette.png -lavfi "fps=15,scale=800:-1:flags=lanczos[x];[x][1:v]paletteuse" -y demo.gif

# Much smaller WebM for websites
ffmpeg -i demo.mp4 -c:v libvpx-vp9 -b:v 0 -crf 35 -an demo.webm
```

## Capture checklist (desktop apps)
- [ ] Clean Windows profile: default wallpaper or solid colour, no personal files, no notification badges.
- [ ] Display scaling 100% or 200% so pixels map cleanly; capture at 200% for crisp retina-style art and downscale.
- [ ] Consistent window size across all shots (e.g. 1280×800 client area).
- [ ] Realistic demo data — believable names, no real customer data, no real passwords or emails (use obviously fake entries like `demo@example.com`).
- [ ] Light and dark theme versions if you support both.
- [ ] Hide debug overlays, FPS counters, dev tools.
- [ ] Show the **outcome** (annotated screenshot saved, habit streak filled in, game detected) not just settings panels.
- [ ] Add one-line captions on store images ("Copy once, paste anything from your history").
- [ ] Localise captions for your top markets.
- [ ] For utilities that change the display (colour filters, night light, HDR): screenshots **can't show the effect** — use side-by-side photos or a simulated before/after, labelled as simulated.

> [!note] Microsoft Store exception (re-checked 2026-11-28)
> Microsoft's screenshot guidance says **don't add additional logos, icons or marketing messages** to Store screenshots, and that text overlays may appear on the bottom third. For the Microsoft Store, put the one-line caption in the **caption field (≤ 200 characters)** instead of baking it into the image. Baked-in captions remain fine for Steam, your website and Google Play feature graphics.

## Store media specs (re-checked 2026-11-28)

**Microsoft Store (MSIX listing):**

| Item | Spec |
|---|---|
| Screenshots | PNG, ≤ 50 MB each; desktop **1366×768 or larger**, 4K (3840×2160) supported; 1 required, up to **10** desktop; 4+ recommended (Microsoft's FAQ says 5–8) |
| Screenshot placement | Keep critical visuals and text in the **top two-thirds**; avoid extreme light/dark or high-contrast stripes that fight the overlay |
| Captions | ≤ 200 characters per screenshot, per language |
| Trailers | Up to **15**; MP4 or MOV; **1920×1080**; ≤ 2 GB; ≤ 60 s recommended; title ≤ 255 chars; **thumbnail 1920×1080 PNG**; no age ratings inside Store-page trailers |
| MP4 encoding | H.264 (AVC1) High Profile, progressive, 2 consecutive B-frames, closed GOP (half the frame rate), CABAC, 50 Mbps, 4:2:0; audio AAC-LC stereo/surround, 48 kHz, 384 kbps stereo; `moov` atom at the front (fast start) |
| MOV encoding | 1080p ProRes (HQ where appropriate), native frame rate (29.97 preferred), stereo, about −16 LUFS |
| Captions/audio description | WebVTT `.vtt` < 50 MB; audio description MP3 < 500 MB |
| Trailer at top of listing | Needs the **16:9 Super hero art** (1920×1080 or 3840×2160 PNG, **no text**, no UI, no device imagery) |

**Steam** (from [[App Dev Tools & Store Assets]]): screenshots 1920×1080 minimum, 16:9, at least 5; header capsule 920×430 (the old 460×215 is no longer accepted per Steamworks).

**Steam trailers (Steamworks trailer page, re-checked 2026-12-01):**

| Item | Spec |
|---|---|
| Resolution | Highest you have, up to 1920×1080; 1920×1080 or 1280×720 avoid processing problems; 16:9 preferred (4:3 accepted) |
| Frame rate | 30 (29.97) or 60 (59.94) fps |
| Video | H.264 preferred, **5,000+ kbps**; containers `.mp4`, `.mov`, `.wmv` |
| Audio | AAC preferred, **44.1 or 48 kHz** (an unsupported sample rate is a common upload failure); downmixed to stereo |
| Placement | The **first two** trailers appear before screenshots; the rest go after the screenshot list. Make the first one gameplay, ideally with HUD visible |
| Poster / thumbnail | Steam generates a 600×380 poster and 232×130 thumbnail; a custom one must be a 1920×1080 JPG/PNG **frame from the video** |
| Microtrailer | Steam auto-cuts six 1-second clips from the first visible video — so every part of trailer 1 must look good out of context |
| Category | Each trailer gets one: General/Cinematic, Teaser, Gameplay, Interview/Dev Diary |

**Roblox:** experience icon 512×512; thumbnails 1920×1080; video thumbnails supported (limits **unverified**).

### Code: export a Microsoft-Store-ready MP4 from an edit (ffmpeg)

Not run — check before use.

```bash
ffmpeg -i trailer_master.mov \
  -vf "scale=1920:1080:flags=lanczos,format=yuv420p" -r 30 \
  -c:v libx264 -profile:v high -preset slow -b:v 50M -maxrate 50M -bufsize 100M \
  -x264-params "bframes=2:open-gop=0:keyint=15:min-keyint=15:cabac=1" \
  -c:a aac -b:a 384k -ar 48000 -ac 2 \
  -af "loudnorm=I=-16:TP=-1.5:LRA=11" \
  -movflags +faststart trailer_msstore_1080p30.mp4

# Thumbnail: grab a frame at 4 s as a 1920x1080 PNG
ffmpeg -ss 4 -i trailer_msstore_1080p30.mp4 -frames:v 1 trailer_thumb_1920x1080.png
```

`keyint=15` gives a GOP of half the frame rate at 30 fps, matching Microsoft's "GOP of half the frame rate" note.

## Showing other people's games in a gaming utility's media

An FPS-overlay, game-launcher or macro utility naturally wants to show games. That puts someone else's copyrighted art and trademarks in your marketing.

| Option | Risk | Notes |
|---|---|---|
| Your own scene (Blender/Unity/Godot demo, CC0 assets) | Lowest | Full control of what is on screen |
| Games whose publisher video policy allows commercial use | Low–medium | Many policies allow streaming/videos but **exclude** advertising for another product (**unverified** per publisher — read each policy) |
| Blurred or heavily cropped game footage | Medium | Still recognisable trade dress |
| Big-name game footage with logos | High | Implies endorsement; store reviewers may reject; publishers can issue takedowns |

The safest pattern: a CC0 scene in the screenshots and trailer, plus a line in the description like "Works with games such as …" (naming is descriptive use; showing their art is not).

## Roblox thumbnails and icons
- Icon 512×512, thumbnails 1920×1080 (16:9). Big readable text, 1–3 characters, bright saturated colours, a clear action.
- Capture in Studio with a camera plugin and post-process in Photopea/Canva; avoid using other games' IP.
- Test at phone size (the icon is often seen ~100 px wide).
- Thumbnails/icons go through moderation; misleading thumbnails can be removed.

## Trailer recipe (30–60 s)
1. First 3 seconds: the hook — the best visual moment or the problem solved.
2. 3–5 short clips of core features, each 3–6 s, cursor movements smooth (Screen Studio-style zooms, or OBS + editor zoom keyframes).
3. Captions on screen (many people watch muted).
4. Logo + call to action (Wishlist on Steam / Download / Play) at the end.
5. Export 1080p60 (Steam), 1080p30 (web), plus a 9:16 cut for Shorts/TikTok.

## Decision guide

| Need | Pick |
|---|---|
| Quick, annotated screenshots for docs | ShareX |
| GIF of a toggle in a tray app | ScreenToGif |
| Pretty browser/device framed hero image | Shots.so or Figma template |
| Full store screenshot set in many sizes | AppLaunchpad or a Figma template with frames at exact sizes |
| Gameplay or app trailer | OBS → DaVinci Resolve |
| Very quick social clip | Clipchamp or CapCut |
| Mac product demo with auto-zoom | Screen Studio or CleanShot X |

## Worked example — screenshots and a 45-second trailer for a focus-timer tray app

**Deliverables:** 5 Microsoft Store screenshots, 1 Store trailer + thumbnail, a website hero GIF/WebM, a 9:16 Short.

1. **Prepare the machine.** New Windows user profile, solid dark wallpaper, notifications off (Do Not Disturb), taskbar clean, display at 1920×1080 and 100% scaling for Store shots.
2. **Prepare the content.** Believable demo data: a short task list ("Write chapter 3", "Review pull request"), a week of finished sessions on the stats page, a neutral app (a text editor with lorem ipsum) behind the timer — no real names, files or third-party game footage.
3. **Capture screenshots** with ShareX (window capture, no shadow, PNG). Five: timer running, weekly stats, hotkeys page, tray menu (use ShareX region capture), break-reminder notification.
4. **Captions** go in the Store's caption field, ≤ 200 chars each, translated per listing. No logos or marketing text on the images (Microsoft guidance).
5. **Record the trailer** in OBS: 1920×1080, 60 fps, CQP 16 or similar high quality, separate audio track for the mic (none needed — music only).
6. **Music.** A track on an active Epidemic Sound plan with the channel safelisted, or a Pixabay track with its licence certificate saved; check the plan covers **product advertising** (entry plans are for your own channels — business use may need a higher tier, **unverified** 2026 tier names). See [[Sound Effects and Music Sources and Licences]].
7. **Edit** in DaVinci Resolve: hook in 3 s (one hotkey starts a session and the tray countdown appears), four feature beats of 5–7 s with on-screen captions, end card with logo and "Get it on the Microsoft Store" text (the official badge has its own usage rules — use Microsoft's badge kit as provided).
8. **Export** a ProRes/DNxHR master, then run the ffmpeg command above for the Store MP4 and thumbnail. Check: 1920×1080, ≤ 2 GB, ≤ 60 s, AAC 48 kHz.
9. **Website and social.** ffmpeg WebM (VP9, `-crf 35`) for the hero; a 9:16 crop for Shorts with captions burnt in.
10. **Record** what was used in `CREDITS.md`: music track ID and licence, CC0 scene sources, font licences for the end card.

## What great looks like (acceptance checklist)

Run this against any finished media set before uploading. Every line is checkable by looking at the files.

- [ ] **Sizes are exact** for each store (open the PNG and read the pixel size; no "close enough" 1918×1080).
- [ ] **One visual system:** same window size, theme, background, caption font, caption position and corner radius in every image of a set.
- [ ] **First image sells the core outcome** in under 2 seconds at thumbnail size (shrink it to 300 px wide and look again).
- [ ] **Text is readable on a phone:** captions ≥ about 4% of image height (≈ 44 px on a 1080 px tall image); UI text in the capture is not smaller than ~14 px after framing.
- [ ] **No private or third-party data:** fake names/emails (`example.com`), no real tokens, no browser tabs, no other companies' logos except as clearly descriptive mentions.
- [ ] **Truthful:** every feature shown ships in the build being listed; "simulated" effects are labelled; no mock-up of a platform the app doesn't support (Apple and Google both reject this).
- [ ] **PNG for UI shots**, sRGB colour profile embedded or stripped consistently (a Display-P3 PNG from a Mac can look washed out after store conversion).
- [ ] **Trailer:** hook ≤ 3 s, total ≤ 60 s for stores, captions burnt in, loudness about −16 LUFS (web/Store) with true peak ≤ −1 dBTP, H.264 + AAC 48 kHz, fast start.
- [ ] **Every third-party element logged** in `CREDITS.md`: music track ID + licence/certificate, fonts, device frames, stock footage, mock-up template licence.
- [ ] **Localised sets** for the top markets have the same layout with translated captions (watch text expansion — German and Finnish run ~30% longer; see [[Localisation Layout - RTL and Text Expansion]]).
- [ ] **Accessibility:** captions contrast at least 4.5:1 against their background; a WebVTT file for Store trailers where supported.

## Store screenshot sizes at a glance (cross-store)

The full tables live in [[App Dev Tools & Store Assets]]; this is the shortlist used when building one Figma template with every frame.

| Store | Size(s) to build | Count | Notes |
|---|---|---|---|
| Microsoft Store (desktop) | 1920×1080 (or 3840×2160) | 4–10 | Captions in the caption field, not baked in |
| Steam | 1920×1080 | ≥ 5 | Baked captions fine; avoid mock-up frames — Steam wants in-game shots |
| Apple App Store (iPhone) | 1320×2868 or 1290×2796 (6.9″ / 6.7″) | 1–10 | Apple scales down for smaller devices if only the largest is supplied (**unverified** for every device class in 2026) |
| Apple App Store (iPad) | 2064×2752 or 2048×2732 (13″ / 12.9″) | 1–10 | Required only if the app runs on iPad |
| Google Play (phone) | 1080×1920 to 3840×3840, 9:16 or 16:9 | 2–8 | Feature graphic 1024×500 is separate |
| Roblox | 1920×1080 thumbnails, 512×512 icon | up to 10 thumbnails (**unverified**) | Moderated; text must not be misleading |
| itch.io | Cover 630×500; screenshots any size (≥ 3 recommended) | — | GIFs allowed on the page body |
| Chrome Web Store | 1280×800 (or 640×400); promo tile 440×280 | 1–5 | See [[Browser Extensions Build Guide]] |

## Picking a capture resolution and scale (desktop apps)

| Goal | Display setting | Why |
|---|---|---|
| Microsoft Store / Steam 1920×1080 shots | Monitor 1920×1080 at 100% or 3840×2160 at 200% | Integer scaling keeps text pixels sharp; 200% gives crisper text when downscaled |
| Website hero (shown at ~1200 px wide) | 200% capture, export at 2× | Looks sharp on high-DPI laptops |
| README GIF | 100%, small window (~800 px wide) | Keeps the GIF under ~5 MB |
| Mac app (Retina) | Default Retina, CleanShot "Retina" off for 1× web use | Avoid 2880 px images on a 1200 px page without `srcset` |

Avoid 125% and 150% scaling for captures: fractional scaling blurs 1 px lines and makes the text rendering differ from what most reviewers see.

## Automating screenshots (repeatable sets)

Hand-captured sets drift the moment the UI changes. For apps with a web or WebView UI, script it; for native apps, at least script the window size.

### Playwright: store screenshots of a web app at exact sizes (not run — check before use)

```ts
// scripts/store-shots.ts — run with: npx tsx scripts/store-shots.ts
import { chromium } from "playwright";

const shots = [
  { name: "01-dashboard", path: "/dashboard?demo=1" },
  { name: "02-reports", path: "/reports?demo=1" },
  { name: "03-settings", path: "/settings?demo=1" },
];
const sizes = [
  { tag: "desktop-1920x1080", width: 1920, height: 1080, scale: 1 },
  { tag: "web-hero-2x", width: 1200, height: 750, scale: 2 },
];

const browser = await chromium.launch();
for (const size of sizes) {
  for (const theme of ["light", "dark"] as const) {
    const page = await browser.newPage({
      viewport: { width: size.width, height: size.height },
      deviceScaleFactor: size.scale,
      colorScheme: theme,
      locale: "en-GB",
    });
    for (const s of shots) {
      await page.goto(`http://localhost:5173${s.path}`, { waitUntil: "networkidle" });
      await page.addStyleTag({ content: "*{caret-color:transparent!important;animation:none!important;transition:none!important}" });
      await page.screenshot({ path: `media/${size.tag}/${theme}/${s.name}.png` });
    }
    await page.close();
  }
}
await browser.close();
```

- Seed a `demo=1` mode with believable, fixed data (fixed dates too, so "3 days ago" doesn't change between runs).
- Loop `locale` over the top markets to produce localised sets from the same script.
- Same idea works for Electron with Playwright's `_electron.launch()`.

### PowerShell: force a native window to an exact client size before capture (not run — check before use)

```powershell
# Resize a window (by process name) so screenshots are always the same size.
Add-Type @"
using System; using System.Runtime.InteropServices;
public static class W {
  [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr h, int x, int y, int w, int hgt, bool r);
}
"@
$p = Get-Process -Name "FocusTimer" | Select-Object -First 1
[W]::MoveWindow($p.MainWindowHandle, 100, 100, 1296, 839, $true)  # outer size; tune once so the client area is 1280x800
```

### Mobile (Expo/Flutter)

- **fastlane snapshot** (iOS) and **fastlane screengrab** (Android) drive UI tests to capture every device and language; **fastlane frameit** adds device frames and captions. See [[Mobile App Build Walkthrough with Expo]] and [[Mobile App Build Walkthrough with Flutter]].
- Maestro flows can also take screenshots at fixed steps (**unverified** best practice for store sets).

## Trailer production details

### Recording settings that survive editing

| Setting | OBS value | Why |
|---|---|---|
| Base/output resolution | 1920×1080 (or 2560×1440 if you plan to punch in/zoom) | Zoom-ins need spare pixels |
| FPS | 60 | Smooth cursor and gameplay; downconvert later if needed |
| Encoder | NVENC/AMF/QuickSync H.264 or HEVC, **CQP 14–18** (or x264 CRF 16) | Near-lossless master; file size doesn't matter yet |
| Container | **MKV** (remux to MP4 after) | A crash doesn't destroy the whole recording |
| Audio | 48 kHz, separate tracks for game/app, mic, music | Mix in the editor |
| Cursor | Enlarge the system cursor one step; hide it for gameplay shots | Visible but not distracting |

### Edit structure that works (gameplay and apps)

| Seconds | Game trailer | App/utility trailer |
|---|---|---|
| 0–3 | Strongest moment of play, no logo | The outcome ("1 hotkey → clipboard history appears") |
| 3–15 | Core loop in 3–4 quick cuts | Problem → solution beat |
| 15–40 | Variety: enemies, biomes, upgrades, co-op | 3–4 feature beats, one per caption |
| 40–55 | Escalation / boss / best spectacle | Social proof, platform badges, price/free tier |
| 55–60 | Logo, release date, "Wishlist now" | Logo, "Download free" / store badge |

- Cut on action; each beat 1.5–4 s for games, 4–7 s for apps.
- Caption every beat for muted autoplay (Steam, social, Microsoft Store all autoplay muted in places).
- Make a **6–15 s cutdown** and a **9:16 vertical** version from the same edit (reframe, don't letterbox).

### Captions file (WebVTT) example

```text
WEBVTT

00:00:00.000 --> 00:00:03.000
Press Ctrl+Shift+V. Your whole clipboard history, instantly.

00:00:03.000 --> 00:00:08.000
Pin what you reuse. Search everything you copied today.
```

### ffmpeg recipes for the cutdowns (not run — check before use)

```bash
# 9:16 vertical from a 16:9 master: crop the centre and scale to 1080x1920
ffmpeg -i master.mp4 -vf "crop=ih*9/16:ih,scale=1080:1920:flags=lanczos" -c:v libx264 -crf 18 -c:a aac -b:a 192k -movflags +faststart vertical.mp4

# Steam-friendly 1080p60 upload (H.264 high bitrate, AAC 48 kHz)
ffmpeg -i master.mov -vf "scale=1920:1080:flags=lanczos,format=yuv420p" -r 60 -c:v libx264 -preset slow -crf 16 -c:a aac -b:a 320k -ar 48000 -movflags +faststart steam_trailer_1080p60.mp4

# Burn captions from a .srt for social cuts
ffmpeg -i vertical.mp4 -vf "subtitles=captions.srt:force_style='FontName=Inter,FontSize=14,Outline=2'" -c:a copy vertical_captioned.mp4
```

## Mock-up licence quick check

| Source | Commercial store listing OK? | Watch-out |
|---|---|---|
| Your own Figma frame (rectangle + shadow) | Yes | None |
| Apple Design Resources device bezels | For showing your app on Apple platforms, under Apple's terms | Don't alter the device, don't use in super hero art or ads implying endorsement (**unverified** exact wording 2026) |
| Figma Community mock-up files | Depends: many are CC BY 4.0 (credit) or "free for personal use" | Read the file's licence field before using |
| Shots.so / Previewed / Rotato exports | Paid plans generally yes; free tiers may watermark or limit | Keep the plan receipt with the media |
| Placeit / Envato mock-ups | Yes under their licence while subscribed at download | Licence is per project for Envato Elements |
| AI-generated "laptop on a desk" scenes | Usually allowed by the tool's terms on paid plans | No real brand logos on the devices; see [[AI Tools for Devs & Artists]] |

## Second worked example — Steam page media for a small roguelite (indie game)

**Deliverables:** capsule art set, 6 screenshots, gameplay trailer (60 s), announcement teaser (20 s), 2 GIFs for social.

1. **Build a capture build.** A debug flag that hides dev overlays, locks the seed, unlocks a late-game save, and adds a free-camera key. No placeholder art visible anywhere.
2. **Screenshots in engine, not by screen-grab.** Godot: `get_viewport().get_texture().get_image().save_png("user://shot_%d.png" % n)`; Unity: `ScreenCapture.CaptureScreenshot(path, 2)` for 2× supersampling. Capture at 3840×2160 and downscale to 1920×1080 for clean edges.
3. **Pick six moments:** core combat, a build/upgrade screen, a boss, a biome contrast, co-op or a meme-worthy combo, and a readable UI shot. HUD on in at least three (Steam reviewers and players want to see the real game).
4. **Record** 20 minutes of seeded runs in OBS (MKV, CQP 16, 60 fps), game audio on track 1, no mic.
5. **Music.** Own soundtrack stem, or a track licensed for trailers with Content ID safelisting arranged — announce trailers get re-uploaded by press and creators, so claims multiply. See [[Sound Effects and Music Sources and Licences]].
6. **Edit** to the table above; first trailer = gameplay (Steam's own advice), the cinematic teaser goes second.
7. **Export** with the Steam ffmpeg recipe; check 48 kHz audio; upload; then pick a custom 1920×1080 thumbnail frame from the video.
8. **Check the microtrailer** Steam generates from trailer 1 — if it shows a menu or black frames, re-order or re-cut the opening.
9. **Capsules** (header 920×430, small 462×174, main 1232×706, vertical 748×896, library assets) come from [[App Dev Tools & Store Assets]]; logo must be readable at the small capsule size.
10. **Credits file** lists the music, fonts in the logo and any CC0 assets visible in screenshots.

## Common AI mistakes with store media

| Mistake | Fix |
|---|---|
| Inventing store sizes from memory (e.g. Steam header 460×215) | Use the tables here and re-check the store's live page; sizes change |
| Generating a "screenshot" with an image model | Store rules require real UI/gameplay; use real captures, AI only for backgrounds |
| Adding device frames to Steam or Microsoft Store shots | Steam wants in-game shots; Microsoft forbids extra logos/marketing on screenshots |
| Choosing royalty-free music without checking Content ID / advertising scope | Confirm the licence names advertising and the platform; keep the certificate |
| Recording at 125%/150% scaling | Capture at 100% or 200% |
| GIFs at 60 fps / full width | 12–15 fps, ≤ 800 px, palette pass, or use WebM/MP4 instead |
| Forgetting a dark-theme set when the app defaults to dark | Capture both, lead with the default theme |
| Text over busy UI with no backing | Caption band or blurred panel behind the text |

## Pitfalls
- **Lossy JPG screenshots** of UI — text artefacts. Use PNG (or high-quality WebP for web).
- **Different window sizes and themes** between screenshots — looks amateur.
- **Free-tier watermarks or attribution** (Previewed free, some mock-up sites) on commercial listings.
- **Trailer music with Content ID** claims on your own video.
- **Showing real email addresses, tokens or saved secrets** in screenshots — blur or use fake data.
- **Mock-ups with a competitor's device or OS skin misused** — device frames are fine for showing your app, not for implying endorsement.
- **Overusing 3D tilted mock-ups** — store reviewers and users prefer clear, flat UI.
- **Baking marketing text into Microsoft Store screenshots** — against Microsoft's guidance; use captions.
- **Trailer without super hero art** on the Microsoft Store — the trailer won't show at the top of the listing.
- **MP4 encoded with a non-AVC1 codec** — Microsoft warns audio may not play; export H.264 + AAC-LC.
- **Capturing a display-colour effect with a screenshot tool** — the effect often isn't in the capture; photograph the screen or simulate and label it.

## FAQ

**Can I use device frames (iPhone, Surface) in my store images?** Device frames to show your app are common and generally accepted, but Microsoft says not to use device-specific imagery in super hero art, and Apple has its own marketing guidelines. Flat screenshots are safest.

**Is ShareX free for commercial use?** Yes. It's GPL-3.0 software; screenshots you take with it are yours.

**Can I put a big game's footage in my utility's trailer?** Risky. Publisher video policies usually cover let's-plays and streams, not ads for another product. Use your own or CC0 scenes.

**What music can go in a store trailer?** Your own, a licence that names advertising/commercial use, or CC0. Check whether your music subscription tier covers product ads, not just your own channel. See [[Sound Effects and Music Sources and Licences]].

**How long should the trailer be?** 30–60 seconds; Microsoft recommends 60 s or less for Store trailers.

**Do Microsoft Store trailers need captions?** Not required, but you can upload WebVTT captions (< 50 MB), and many viewers watch muted, so burn short captions into the video too.

**What resolution should I record at?** 1920×1080 for Store trailers (required), 60 fps if motion matters, then downsample to 30 fps for the Store file if you want.

**Can I use AI to make store screenshots?** Not the screenshots themselves — stores require them to show the real product. AI-generated backgrounds, key art and capsule illustrations are generally allowed if the tool's licence permits commercial use, and Steam requires disclosure of AI-generated content in the content survey.

**Why did my Steam trailer upload fail?** The most common cause in Valve's own docs is an unsupported audio sample rate; re-export with 48 kHz AAC.

**How many trailers should a Steam page have?** One great gameplay trailer is enough. Only the first two show before screenshots, so don't stack teasers ahead of gameplay.

**GIF or video on a landing page?** Video (MP4/WebM, `autoplay muted loop playsinline`) is 5–20× smaller than an equivalent GIF. Keep GIFs for READMEs and places that don't play video.

**Should captions be baked into screenshots?** Yes for Steam, Google Play, the App Store and websites; no for the Microsoft Store (use the caption field).

## Unverified / changes fast
- Shots.so, Screely, Screen Studio, Placeit, DaVinci Resolve Studio prices; CleanShot X price (sources from 2026-10 disagree: $29 vs $35 Basic, $8–10 Pro).
- ScreenToGif and Cap licences; Studio hide-UI shortcut; Roblox thumbnail limit of 10.
- Apple and Google screenshot sizes in the cross-store table (from knowledge, 2026-12; Apple adds device classes most years); Chrome Web Store promo sizes.
- Apple Design Resources bezel terms; Maestro screenshot workflow.
- Steam trailer specs re-checked 2026-12-01; Steam capsule sizes from the sibling note.

## Real-world references
- [[Marketing a PC Utility]] — how utility screenshots and trailers fit the launch.
- [[Paid Utility Teardowns]] and [[Gaming Utility Teardowns]] — store pages of shipped utilities to compare against.
- [[Platform Policies and Guidelines Directory]] — store media and content policies.
- [[Indie Desktop App Case Studies]] — what worked for other solo sellers.
- Microsoft Store screenshots, images and trailers: https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/screenshots-and-images
- Steamworks graphical assets: https://partner.steamgames.com/doc/store/assets
- OBS Studio: https://obsproject.com
- ffmpeg documentation: https://ffmpeg.org/documentation.html

## Sources
- Microsoft Store screenshot, trailer, encoding and super hero art rules (page updated 2026-08-24, re-checked 2026-11-28): https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/screenshots-and-images
- Steam header capsule size change (920×430, old size no longer accepted): https://partner.steamgames.com/doc/store/assets/standard (via search, 2026-11-28)
- CleanShot X pricing (Basic ~$35, Pro ~$10/user/mo; conflicting): https://toolradar.com/tools/cleanshot/pricing , https://www.trustradius.com/products/cleanshot-x/pricing , https://setapp.com/uk/apps/cleanshot (2026-11)
- Shots.so plans (Free/Basic/Pro, custom watermark): https://www.spotsaas.com/product/shots/pricing (2026-11)
- Screenshot generator roundups: https://studio.adalo.com/blog/best-app-store-screenshot-generators , https://theapplaunchpad.com/blog/best-app-store-screenshot-generator/ , https://screenhance.com/blog/best-app-store-screenshot-generators-2026
- ShareX, ScreenToGif, PowerToys, OBS, DaVinci Resolve, Clipchamp, ffmpeg: from knowledge, not re-checked 2026-11
- Steam trailer specs (resolution, 5,000+ kbps H.264, AAC 44.1/48 kHz, first two trailers before screenshots, 1920×1080 custom thumbnail from a video frame), fetched 2026-12-01: https://partner.steamgames.com/doc/store/trailer
- Playwright screenshot API: https://playwright.dev/docs/screenshots ; fastlane snapshot/screengrab/frameit: https://docs.fastlane.tools (from knowledge, 2026-12)
- WebVTT format: https://www.w3.org/TR/webvtt1/

## Related
- [[App Dev Tools & Store Assets]] · [[App Store Optimisation]] · [[Shipping to the App Stores]]
- [[Marketing a PC Utility]] · [[Marketing an Indie Game]] · [[Building an Audience Before Launch]]
- [[Sound Effects and Music Sources and Licences]] · [[Design & Prototyping Tools]] · [[Screen Capture and Recording Tools Build Guide]]
- [[Tools & Assets MOC]]
