---
created: 2026-11-27
updated: 2026-12-01
tags: [tools, app-dev]
source: claude-chat
cssclasses: [sec-tools]
type: reference
summary: "The core IDEs, build services, inspectors, API clients and installer tools for Windows desktop (WPF/WinUI), Electron, web and mobile apps, plus the store fees and the store-listing asset sizes for Microsoft Store, Steam, App Store, Google Play and Roblox."
use-when: ["setting up tools for a new desktop, web or mobile app", "choosing between Visual Studio, Rider and VS Code", "building iOS apps from Windows", "picking an API client", "preparing store listing images and icons", "budgeting store fees"]
stack: [csharp, dotnet, wpf, winui, electron, react-native, expo, android, ios, web]
level: beginner
verified: 2026-11-28
---

# App Dev Tools & Store Assets

The core tools for building, debugging, testing and listing apps — Windows desktop first, then web/Electron and mobile — plus the store fees you can't avoid and the image sizes each store wants.

> [!summary] TL;DR
> - **Windows desktop (WPF/WinUI):** **Visual Studio 2026 Community** (free for individuals and small teams) or **JetBrains Rider** (free for non-commercial use; paid for commercial). Add **Snoop** (WPF inspector), **WinUI Gallery**, **Accessibility Insights**.
> - **Electron/web:** VS Code + Chrome DevTools + Vite; package with **Electron Forge** or **electron-builder**.
> - **Mobile:** **Expo + EAS** builds iOS without a Mac (free: 15 Android + 15 iOS builds/month).
> - **API client:** **Bruno** (MIT, collections in Git). Postman free is single-user since 2026-03.
> - **Fees:** Apple **$99/year**, Google Play **$25 once** (+ ID verification), Microsoft Store **free for individual and company accounts** via storedeveloper.microsoft.com (confirmed 2026-11-28), Steam **$100 per app** (recoupable).
> - Store art sizes are in the Quick reference below; screenshot tools are in [[Mockup, Screenshot and Trailer Tools]].

## Use this note when
- Setting up a dev machine or picking an IDE for a new project.
- You need a debugging/inspection tool for XAML, Electron or mobile.
- Preparing a store listing.
- Wrong note? Framework choice is in [[Choosing an App Stack]], [[Windows Desktop Stack Picks]] and [[Web and Desktop Frameworks]]. Installers in depth: [[Packaging and Installers]], [[Code Signing and SmartScreen]], [[Auto-Update Options]]. Store submission: [[Shipping to the App Stores]], [[Where to Sell Desktop Software]]. Editor setup: [[Editors and IDE Setup]].

## Windows desktop (WPF / WinUI 3 / .NET)

| Name | What it's for | Free/Paid (2026-11) | Licence / terms | Link |
|---|---|---|---|---|
| **Visual Studio 2026 Community** | Full IDE for C#/.NET, XAML designer and Hot Reload, profiler, WinUI/WPF templates, MSIX packaging | Free for individuals, open source, academic, and orgs up to 5 users (non-enterprise) | Microsoft licence; Professional/Enterprise paid for larger companies | https://visualstudio.microsoft.com/vs/community/ |
| **JetBrains Rider** | Cross-platform .NET IDE, strong refactoring, WPF/Avalonia previews | **Free for non-commercial use** (since 2024-10); paid individual licence for commercial (~$150/yr first year, **unverified**) | Commercial | https://www.jetbrains.com/rider/ |
| **VS Code + C# Dev Kit** | Lightweight C# editing | VS Code free; C# Dev Kit uses VS Community licence terms | MIT (Code OSS); Dev Kit proprietary | https://code.visualstudio.com |
| **.NET SDK (9/10)** | Runtime + CLI (`dotnet new wpf`, `dotnet publish -r win-x64 --self-contained`) | Free | MIT | https://dotnet.microsoft.com |
| **Windows App SDK** | WinUI 3 and modern Windows APIs for desktop apps | Free | MIT | https://learn.microsoft.com/windows/apps/windows-app-sdk/ |
| **WinUI 3 Gallery** | Live demos + XAML for every WinUI control and Fluent style (Store app, open source) | Free | MIT | https://github.com/microsoft/WinUI-Gallery |
| **Snoop** | Inspect and live-edit a running WPF app's visual tree, bindings and events | Free | MS-PL | https://github.com/snoopwpf/snoopwpf |
| **XAML Styler** | Formats XAML consistently (VS extension / dotnet tool) | Free | Apache 2.0 (**unverified**) | https://github.com/Xavalon/XamlStyler |
| **Accessibility Insights for Windows** | Automated and guided accessibility checks for WPF/WinUI | Free | MIT | https://accessibilityinsights.io |
| **PerfView / dotnet-trace / dotnet-counters** | CPU, GC and allocation profiling | Free | MIT | https://github.com/microsoft/perfview |
| **WinDbg** | Crash dump and native debugging | Free | Microsoft | https://learn.microsoft.com/windows-hardware/drivers/debugger/ |
| **Sysinternals (Process Monitor, Process Explorer, Autoruns)** | See what your app touches (files, registry), startup entries | Free | Microsoft | https://learn.microsoft.com/sysinternals/ |
| **Inno Setup / WiX / Velopack / MSIX Packaging Tool** | Installers and updaters | Free | Various | See [[Packaging and Installers]] |
| **signtool + Azure Trusted Signing** | Code signing | Trusted Signing ~$9.99/month (**unverified**) | Microsoft | See [[Code Signing and SmartScreen]] |

## Web and Electron

| Name | What it's for | Free/Paid | Licence | Link |
|---|---|---|---|---|
| **VS Code** | Editor for React Native, Expo, web, Electron and Luau work | Free | MIT-licensed source, Microsoft build | https://code.visualstudio.com |
| **Vite** | Dev server + bundler for web and Electron renderers | Free | MIT | https://vite.dev |
| **Electron Forge / electron-builder** | Package, sign and publish Electron apps; auto-update | Free | MIT | https://www.electronforge.io , https://www.electron.build |
| **Tauri** | Lighter Rust-based alternative to Electron (WebView2 on Windows) | Free | MIT/Apache | https://tauri.app |
| **Chrome DevTools / Lighthouse** | Debugging, performance, accessibility audits (also inside Electron) | Free | — | https://developer.chrome.com/docs/devtools |
| **Playwright** | End-to-end tests for web and Electron | Free | Apache 2.0 | https://playwright.dev |
| **Sentry** | Crash and error reporting (desktop, web, mobile) | Free developer tier + paid | BSL/FSL SDKs open | See [[Analytics Crash Reporting and Experiments]] |

## Mobile

| Name | What it's for | Free/Paid | Licence / terms | Link |
|---|---|---|---|---|
| **Expo + EAS** | React Native framework plus cloud build, submit and update services. Lets you build iOS apps without owning a Mac (EAS Build) | Expo is free. EAS Free: **up to 15 Android + 15 iOS builds a month** (resets monthly). Starter $19/month + usage. Production $199/month + usage | Expo SDK is open source. EAS is a paid SaaS | https://expo.dev/pricing.md |
| **Android Studio** | Google's official IDE for Android (Kotlin, Compose, emulators, profilers). Recent 2026 releases are named Panda, Quail and Rabbit | Free | Free from Google | https://developer.android.com/studio/releases/past-releases |
| **Xcode** | Apple's IDE for iOS and macOS (Swift, SwiftUI, simulators, Instruments). Needs a Mac, and recent versions need Apple silicon | Free (Mac App Store) | Free. Publishing needs the Apple Developer Program | https://developer.apple.com/get-started |
| **Flutter** | Cross-platform UI toolkit | Free | BSD | https://flutter.dev |

**Store fees:** Apple Developer Program costs **US$99/year** (needed for TestFlight and the App Store, with fee waivers for some non-profits and schools). Google Play registration is a **US$25 one-time** fee, and new accounts now need ID verification. Microsoft Store: **no registration fee for individual or company accounts** when you sign up through https://storedeveloper.microsoft.com (confirmed on Microsoft Learn, page dated 2026-10-29; other entry points show the legacy flow). Individual accounts need ID + selfie verification and are meant for distribution **not in relation to a business, trade or profession**; if you sell apps as a sole trader, Microsoft's wording points to a **company** account (business documents or DUNS; manual review 2–5 business days). Steam Direct: **US$100 per app**, recouped after $1,000 gross revenue. itch.io: free, you set the revenue share.

### VS Code extensions worth having

| Extension | Use |
|---|---|
| Luau Language Server, Rojo, Selene, StyLua | Roblox work. See [[Roblox Dev Tooling]] |
| ESLint and Prettier | JS/TS lint and format for Expo, React Native, Electron |
| C# Dev Kit, XAML (Microsoft) | .NET in VS Code |
| GitHub Copilot (or Cursor or Claude Code instead) | AI help. See [[AI Tools for Devs & Artists]] |
| Error Lens, GitLens | Inline errors, Git blame/history |
| Expo Tools / React Native Tools | Config autocomplete and debugging (not checked in this pass, so look them up in the Marketplace) |
| Tailwind CSS IntelliSense | Class autocomplete |

## API testing

| Name | What it's for | Free/Paid | Licence | Link |
|---|---|---|---|---|
| Postman | API client, collections, mocks and tests | Free plan is **limited to 1 user since March 2026**. Solo, Team and Enterprise are paid | Proprietary | https://learning.postman.com/docs/billing/about-plans |
| **Bruno** | Offline, Git-friendly API client. Collections are plain-text `.bru` files in your repo, with a CLI for CI | Free (optional paid "Golden" edition) | MIT | https://github.com/usebruno/bruno |
| Hoppscotch | Browser/desktop API client, self-hostable | Free + paid cloud | MIT | https://hoppscotch.io |
| `.http` files (VS / Rider / VS Code REST Client) | Requests stored next to code | Free | — | Built into Visual Studio and Rider |

## Store screenshots and mock-ups (summary)

| Name | What it's for | Free/Paid | Notes | Link |
|---|---|---|---|---|
| AppLaunchpad | Store screenshot templates, resizing to every device size, localisation | Free plan plus paid | Good all-round starting point | https://theapplaunchpad.com/blog/best-app-store-screenshot-generator/ |
| Previewed | 3D device mock-ups and promo videos | Free (720p, attribution) plus paid | The free licence isn't suited to commercial store listings | https://studio.adalo.com/blog/best-app-store-screenshot-generators |
| Rotato | Animated 3D device mock-up videos (Mac) | Paid, about $69–99 one-time | Best for trailers and social, less so for screenshot sets | https://studio.adalo.com/blog/best-app-store-screenshot-generators |
| Screenhance / MockUPhone | Quick free device frames | Free options | Fine for simple listings | https://screenhance.com/blog/best-app-store-screenshot-generators-2026 |
| Figma / Canva | Build your own screenshot templates | Free tiers | See [[Design & Prototyping Tools]] | https://www.figma.com/pricing/ |

Full list (ShareX, Shots, CleanShot X, OBS, ScreenToGif, trailer editors): [[Mockup, Screenshot and Trailer Tools]].

For Roblox games, the "store listing" is the game icon, thumbnails and video on the game page. Make them in Photopea, Canva or Figma at Roblox's required sizes.

## Quick reference — store art sizes

Sizes change; values marked **unverified** are from memory and must be checked against the console before upload.

| Store | Asset | Size |
|---|---|---|
| **Apple App Store** | App icon | 1024×1024 PNG, no transparency |
| | iPhone screenshots | 6.9" display set (e.g. 1320×2868 portrait) is the main required size; others scale (**unverified** exact) |
| **Google Play** | App icon | 512×512 PNG (32-bit) |
| | Feature graphic | 1024×500 JPG/PNG |
| | Screenshots | 2–8 per device type; min 320 px, max 3840 px side (**unverified**) |
| **Microsoft Store** (confirmed 2026-11-28, Microsoft Learn) | Screenshots | PNG, ≤ 50 MB each. **Desktop: 1366×768 or larger, up to 3840×2160**. 1 required, up to 10 desktop (8 for other device families); 4+ recommended. Caption ≤ 200 chars. Keep key content in the top two-thirds |
| | 1:1 App tile icon | **300×300** PNG (strongly recommended for apps; overrides the package icon) |
| | 2:3 Poster art (games) | **720×1080 or 1440×2160** PNG; required for Xbox, must include the title in the top two-thirds |
| | 1:1 Box art (games) | **1080×1080 or 2160×2160** PNG |
| | 16:9 Super hero art | **1920×1080 or 3840×2160** PNG, **no text**; needed for trailers to show at the top of the listing |
| | Trailers | MP4/MOV, **1920×1080**, ≤ 2 GB (≤ 60 s recommended), thumbnail 1920×1080 PNG, up to 15 |
| | Xbox extras | Branded key art 584×800, Titled hero 1920×1080, Featured promo square 1080×1080 |
| **Steam** (confirmed 2026-11-28, Steamworks docs) | Header capsule | **920×430** (smaller sizes generated) |
| | Small capsule | **462×174** (120×45 and 184×69 generated) |
| | Main capsule | **1232×706** |
| | Vertical capsule | **748×896** |
| | Page background (optional) | **1438×810** |
| | Screenshots | **1920×1080 minimum, 16:9**, at least 5 |
| | Library capsule | **600×900** |
| | Library header | **920×430** (falls back to header capsule) |
| | Library hero | **3840×1240**, key content inside the central 860×380 |
| | Library logo | PNG with transparency, **1280 px wide and/or 720 px tall** |
| | Shortcut icon / app icon | **256×256 or 512×512** ICO/PNG; app icon **184×184** JPG |
| | Bundle header | 707×232 |
| **Roblox** | Experience icon | 512×512 |
| | Thumbnails | 1920×1080 (16:9), up to 10 |
| **Windows app icon (.ico)** | Multi-size ICO | 16, 20, 24, 32, 40, 48, 64, 256 px layers |

### Store asset export script (ImageMagick 7)

One master icon (`icon-1024.png`, square, transparent background) and one master screenshot folder produce every size above. ImageMagick is free (Apache-2.0-style ImageMagick licence) and installs with `winget install ImageMagick.ImageMagick`.

Not run — check before use.

```powershell
# Run from the folder holding icon-1024.png and screenshots\*.png
$out = "store-out"; New-Item -ItemType Directory -Force $out | Out-Null

# Windows multi-size ICO (16..256) for the exe and installer
magick icon-1024.png -define icon:auto-resize=256,64,48,40,32,24,20,16 "$out\app.ico"

# Microsoft Store 1:1 tile icon and Google Play icon
magick icon-1024.png -resize 300x300 "$out\ms-tile-300.png"
magick icon-1024.png -resize 512x512 "$out\play-icon-512.png"

# Apple icon must have NO alpha: flatten onto the brand background
magick icon-1024.png -background "#101018" -alpha remove -alpha off "$out\apple-icon-1024.png"

# Roblox experience icon
magick icon-1024.png -resize 512x512 "$out\roblox-icon-512.png"

# Screenshots: fit into 1920x1080 (MS Store and Steam minimums met), pad with brand colour
Get-ChildItem screenshots\*.png | ForEach-Object {
  magick $_.FullName -resize 1920x1080 -background "#101018" -gravity center -extent 1920x1080 "$out\shot-$($_.BaseName).png"
}
```

Brand background `#101018` is a placeholder; use the app's own token.

### Store listing text limits (for the same submission)

| Store | Field | Limit |
|---|---|---|
| Microsoft Store | Screenshot caption | 200 characters |
| Microsoft Store | Trailer title | 255 characters |
| Microsoft Store | Short description / description | Short description up to 1,000 chars, description up to 10,000 (**unverified**, check Partner Center) |
| Google Play | Short description / full description | 80 / 4,000 characters |
| Apple | Subtitle / promotional text / description | 30 / 170 / 4,000 characters |
| Steam | Short description | About 300 characters (**unverified**) |
| Roblox | Experience description | 1,000 characters (**unverified**) |

## Decision guide

| You are building | Tools |
|---|---|
| WPF/WinUI tray utility (clipboard history, audio switcher) | Visual Studio Community, WinUI Gallery, Snoop (WPF), PerfView, Inno Setup/Velopack, Trusted Signing |
| Notes app (desktop + web-clipper extension + mobile) | VS/Rider for desktop, VS Code + Vite for extension, Expo for mobile, Bruno for sync API, Playwright for extension tests |
| Electron tool | VS Code, Vite, Electron Forge, Playwright, Sentry |
| Roblox game | VS Code + Roblox toolchain ([[Roblox Dev Tooling]]) |
| Mobile app on Windows only | Expo + EAS (iOS cloud builds), Android Studio emulator |

## Worked example — Microsoft Store listing for an audio-switcher tray tool

Product: a WinUI 3 tray tool that switches the default audio output with a hotkey, sold as a paid MSIX on the Microsoft Store and as a direct download.

**1. Account and fee.** Open a **company** developer account at storedeveloper.microsoft.com (free; Microsoft's wording says individual accounts are for distribution not in relation to a trade, and selling apps as a sole trader / sole proprietor is a trade). Expect 2–5 business days of manual verification.

**2. Licence checks for everything that appears in the listing.**
- Icon: drawn in Figma using geometry inspired by a Lucide-style 24 px grid, no copied glyph — own work. If a Lucide glyph were used directly, Lucide's ISC licence allows it in a commercial icon, but keep the licence text in `THIRD-PARTY-NOTICES.txt`.
- Font in screenshots: Segoe UI Variable is the system font and fine to show in screenshots of a Windows app. Title text on marketing art: Inter (SIL OFL 1.1) — OFL allows embedding in images and bundling in the app; it only forbids selling the font file alone. See [[Fonts & Typography]].
- Hero background: generated with Firefly's own model, recorded in `AI-PROVENANCE.md`. See [[AI Tools for Devs & Artists]].
- Third-party imagery: **none**. Screenshots showing someone else's game or app behind yours would put their copyrighted art and trademarks in your listing; use a neutral desktop wallpaper or your own CC0 scene.

**3. Capture.** Set the display to 1920×1080, 100% scale, light and dark theme passes. Capture with ShareX (window only, no shadow), 5 shots: device list, per-app output rules, hotkeys, tray menu, quick-switch flyout. Desktop minimum is 1366×768; PNG; keep critical content in the top two-thirds because text overlays may cover the bottom third. Microsoft says don't add extra logos or marketing text on screenshots — so captions go in the 200-character caption field, not baked into the image.

**4. Export.** Run the ImageMagick script above. Output: `app.ico`, `ms-tile-300.png`, five 1920×1080 screenshots, and the 1920×1080 super hero art PNG (no text). Check each file is under 50 MB (they'll be under 1 MB).

**5. Package assets.** The MSIX manifest needs its own tile and splash images at several scales (see [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]]). Run the Windows App Certification Kit to catch missing images before submitting.

**6. Submit and localise.** Create the en-GB and en-US listings; screenshots must be uploaded per language even if identical (or use listing import/export). For other languages see [[Localising the Store Page and Pricing]].

**7. Re-use.** The same masters feed the direct-download site's hero, a Steam page later (920×430 header etc.) and Gumroad/Lemon Squeezy product images.

## What great looks like (acceptance checklist for a store submission)

- [ ] **Accounts ready early:** developer accounts verified weeks before launch (Apple/Google ID checks and Microsoft company review take days; Google Play's new personal accounts also need closed testing before production — **unverified** current tester count/duration).
- [ ] **One master per asset type** (1024 icon, 3840×2160 key art, raw screenshots) and a script that regenerates every store size.
- [ ] **Every required asset present per store and per locale**; optional high-impact ones too (Microsoft super hero art, Steam library assets, Play feature graphic).
- [ ] **Icon variants correct:** Apple no alpha (and dark/tinted variants if supported), Android adaptive + monochrome layers, Windows `.ico` with hand-tuned small sizes.
- [ ] **Listing copy within limits** and keyword-aware ([[App Store Optimisation]]), with privacy policy URL, support URL and age rating questionnaire done.
- [ ] **Truthful media** — no features that aren't in the build, no mock-ups of unsupported devices.
- [ ] **Licences for every visible third-party element** recorded (fonts in art, music in trailers, device frames).
- [ ] **AI disclosure** where the store asks (Steam content survey; others vary).
- [ ] **Release checklist** run: [[Release Readiness Checklist - Any App]] and [[Definition of Done Checklists per App Type]].

## Mobile icon configuration in code

### Expo `app.json` (not run — check before use)

```json
{
  "expo": {
    "name": "Habit Streak",
    "icon": "./assets/icon-1024.png",
    "ios": {
      "icon": {
        "light": "./assets/ios-icon-light.png",
        "dark": "./assets/ios-icon-dark.png",
        "tinted": "./assets/ios-icon-tinted.png"
      }
    },
    "android": {
      "adaptiveIcon": {
        "foregroundImage": "./assets/adaptive-foreground.png",
        "backgroundColor": "#101018",
        "monochromeImage": "./assets/adaptive-monochrome.png"
      }
    },
    "splash": { "image": "./assets/splash.png", "resizeMode": "contain", "backgroundColor": "#101018" }
  }
}
```

The `ios.icon` light/dark/tinted object form and the newer splash plugin (`expo-splash-screen` config plugin) depend on the SDK version (**unverified** for the current SDK) — check the Expo app config reference. Apple's **Icon Composer** (2025) produces layered `.icon` files for the iOS 26 design; Expo/Flutter support for it varies (**unverified**).

### Flutter `flutter_launcher_icons` (not run — check before use)

```yaml
# pubspec.yaml
dev_dependencies:
  flutter_launcher_icons: ^0.14.0

flutter_launcher_icons:
  image_path: "assets/icon-1024.png"
  android: true
  ios: true
  remove_alpha_ios: true
  adaptive_icon_background: "#101018"
  adaptive_icon_foreground: "assets/adaptive-foreground.png"
  adaptive_icon_monochrome: "assets/adaptive-monochrome.png"
  windows:
    generate: true
    image_path: "assets/icon-1024.png"
    icon_size: 256
```

Run `dart run flutter_launcher_icons`. Version number is an example — use the latest.

## Other stores and listings (asset quick reference, check each before upload)

| Store / directory | Key assets |
|---|---|
| **Chrome Web Store** | 128×128 icon (96×96 artwork + transparent padding), 1280×800 or 640×400 screenshots (1–5), 440×280 small promo tile, 1400×560 marquee (optional) |
| **Firefox Add-ons (AMO)** | 128×128 icon (SVG or PNG), screenshots ~1280×800 recommended |
| **Microsoft Edge Add-ons** | 300×300 logo, 1280×800 / 640×480 screenshots (**unverified**) |
| **itch.io** | Cover image 630×500 (min 315×250), screenshots any size, optional banner and background |
| **Epic Games Store** | Several key-art crops (landscape, portrait, logo) defined in the Epic Developer Portal (**unverified** sizes) |
| **Discord App Directory** | App icon, cover/banner and screenshots for the directory listing; requires a verified app (**unverified** current sizes) — see [[Discord Bot Monetisation and Growth]] |
| **Roblox** | 512×512 icon, 1920×1080 thumbnails; video thumbnails supported |
| **GitHub releases / README** | Social preview 1280×640, README GIF ≤ ~5 MB |

## Tool versions to start a new project with (2026-12)

| Area | Pick | Notes |
|---|---|---|
| .NET | **.NET 10 LTS** (released 2025-11) for new desktop/back-end work | .NET 9 is STS; check support dates |
| IDE | Visual Studio 2026 / Rider / VS Code | Match the team |
| Unity | **Unity 6.3 LTS** (2025-12-04, two-year support) | See [[Template - Unity 6 Project]] |
| Godot | **4.6.x** stable (4.7 in beta at 2026-12) | Re-save scenes after upgrading to 4.6 |
| Node | Current **LTS** line | Pin in `.nvmrc`/`engines` |
| Expo | Latest SDK (new architecture default) | Check the SDK changelog for removed APIs |

## Second worked example — App Store and Google Play listing for a habit-tracker (Expo)

1. **Accounts:** Apple Developer Program (US$99/year) and Google Play (US$25 once, identity verification); for a business, register as an organisation (Apple needs a D-U-N-S number for organisations).
2. **Masters:** `icon-1024.png` (own design; no alpha for iOS), adaptive foreground/monochrome layers for Android, raw screenshots captured from the iOS Simulator (iPhone 6.9″) and an Android emulator (Pixel, 1080×2400) with demo data.
3. **Screenshot set:** 6 per platform, captioned, built in one Figma file with frames at 1320×2868 (iOS) and 1080×1920 (Play) — or automated with fastlane snapshot/screengrab + frameit ([[Mockup, Screenshot and Trailer Tools]]).
4. **Play feature graphic** 1024×500 with no essential text near the edges (it gets cropped in places).
5. **Copy:** Apple subtitle (30), promo text (170), keywords field (100 chars); Play short description (80). Keyword research per [[App Store Optimisation]].
6. **Privacy:** Apple privacy "nutrition label" and Google Play Data safety form match what the app's analytics SDK actually collects ([[Analytics Crash Reporting and Experiments]]).
7. **Builds:** EAS Build → EAS Submit to TestFlight and Play internal testing; closed testing on Play before production if the account requires it.
8. **Review prep:** demo account credentials in the review notes (test values only), no placeholder content, restore-purchases button if there are IAPs ([[In-app Purchases and Subscriptions]]).
9. **Ship:** phased release on both stores; watch crash-free rate before 100%.

## Common AI mistakes with store tooling and assets

| Mistake | Fix |
|---|---|
| Quoting the old Microsoft Store individual fee (~$19) | Free via storedeveloper.microsoft.com (confirmed 2026-11) |
| Steam header capsule 460×215 | 920×430 since the 2024 asset update |
| Apple icon with transparency | Flatten (no alpha) |
| One Android icon PNG only | Adaptive icon layers + monochrome |
| Using Rider's free licence for a paid app | Commercial licence or VS Community within its limits |
| Recommending Postman free for a team | Free is single-user since 2026-03; Bruno/Hoppscotch |
| Building iOS "on Windows" locally | EAS Build or a cloud Mac |
| Forgetting per-locale screenshots | Upload per listing or import/export |

## Pitfalls
- **Using VS Community in a company over the limits** (more than 5 users or "enterprise" size) — licence breach.
- **Rider free licence for a paid product** — the non-commercial licence doesn't cover selling the app.
- **Building iOS locally without a Mac** — impossible; use EAS or a cloud Mac.
- **Screenshots that show features you don't have** — store rejection and refunds.
- **Upload limits ignored** (Apple icon with alpha channel gets rejected).
- **Forgetting the ICO 256 px layer** → blurry icon in Explorer at large sizes.
- **Postman workspaces holding real API keys** synced to the cloud — use environment variables and placeholders.
- **Marketing text baked into Microsoft Store screenshots** — the guidance says no extra logos or marketing messages; use captions.
- **Third-party game footage in screenshots or trailers** of a gaming utility — use your own scenes or games whose publishers allow it, and never show their logos as if endorsed.
- **Uploading screenshots for one language only** — other language listings show none; upload per listing or import/export.

## FAQ

**Is the Microsoft Store really free to publish on?** Yes for individual and company accounts opened through storedeveloper.microsoft.com (confirmed 2026-11-28). Microsoft takes its revenue share on sales instead; see [[Payment Providers Compared - Fees Table]].

**Can I build and sell a WPF app with Visual Studio Community?** Yes, as an individual or a small organisation (up to 5 users, non-enterprise). Commercial use is allowed within those limits.

**Can I use Rider's free licence for my paid app?** No. Rider's free licence is non-commercial; buy the commercial licence or use Visual Studio Community.

**Do I need a Mac to ship an iOS companion app?** No for building (Expo EAS builds in the cloud, 15 free iOS builds a month), but you still need the US$99/year Apple Developer Program to publish.

**What size should my master icon be?** 1024×1024 PNG with transparency, then generate every other size from it (and a flattened no-alpha copy for Apple).

**Can I show a game running in a gaming utility's screenshots (an FPS overlay, say)?** It's risky: it puts someone else's copyrighted art and trademarks in your marketing. Use a scene you made or a CC0 environment, or blur the game.

**How many screenshots should I upload?** Microsoft recommends at least four (5–8 in its FAQ) per device family; Steam requires at least five; Google Play needs at least two.

**Which .NET version should a new desktop app target in 2026-12?** .NET 10 (LTS, released 2025-11) unless a dependency needs otherwise.

**Do browser extensions have store asset rules too?** Yes: Chrome Web Store wants a 128×128 icon, 1280×800 screenshots and a 440×280 promo tile; see the table above and [[Browser Extensions Build Guide]].

**What's the minimum set of Android icon files?** An adaptive icon (foreground + background, optionally monochrome for themed icons) plus the 512×512 Play Store icon. Expo and `flutter_launcher_icons` generate the density variants.

## Unverified / changes fast
- Expo `ios.icon` light/dark/tinted config shape and Apple Icon Composer support in Expo/Flutter; `flutter_launcher_icons` monochrome key.
- Chrome Web Store, Edge, Epic and Discord App Directory asset sizes in the "Other stores" table (from knowledge, 2026-12).
- Google Play closed-testing requirement details for new personal accounts.
- Google Play and Apple screenshot sizes (Steam and Microsoft Store sizes and the Microsoft Store fee were confirmed 2026-11-28).
- Whether a sole trader (UK) or sole proprietor (US) selling apps must use a Microsoft Store company account (Microsoft's wording suggests yes; **unverified** in practice).
- Rider commercial price; Azure Trusted Signing price; XAML Styler licence.
- Android Studio release names beyond Quail.

## Real-world references
- [[Reference Repos - Windows Desktop Apps]] — open-source WPF/WinUI apps with real packaging and store asset folders.
- [[Platform Policies and Guidelines Directory]] — store policies that decide what screenshots and descriptions may claim.
- [[Official Documentation Directory]] — Microsoft Learn, Steamworks, Apple and Google console docs.
- [[Desktop and Tray App UI References]] — what good tray-app screenshots look like.
- Microsoft Store screenshots, images and trailers: https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/screenshots-and-images
- Steamworks graphical assets: https://partner.steamgames.com/doc/store/assets/standard
- ImageMagick command-line docs: https://imagemagick.org/script/command-line-processing.php

## Sources
- Expo pricing: https://expo.dev/pricing.md , https://docs.expo.dev/billing/plans/
- Android Studio releases: https://developer.android.com/studio/releases/past-releases , https://androidstudio.googleblog.com/2026/07/android-studio-quail-2-now-available.html?m=1
- Xcode and Apple Developer Program: https://developer.apple.com/get-started , https://developer.apple.com/support/compare-memberships
- Google Play fee: https://support.google.com/googleplay/android-developer/answer/6112435?hl=en
- Postman plans: https://learning.postman.com/docs/billing/about-plans , https://learning.postman.com/docs/billing/resource-usage
- Bruno: https://github.com/usebruno/bruno
- Screenshot tools: https://studio.adalo.com/blog/best-app-store-screenshot-generators , https://theapplaunchpad.com/blog/best-app-store-screenshot-generator/ , https://screenhance.com/blog/best-app-store-screenshot-generators-2026
- VS Code: https://code.visualstudio.com (link corrected 2026-12-01; it previously pointed to a Roblox page)
- Unity 6.3 LTS (2025-12-04): https://unity.com/blog/unity-6-3-lts-is-now-available ; Godot 4.6: https://godotengine.org/releases/4.6/ (searched 2026-12-01)
- Expo app config: https://docs.expo.dev/versions/latest/config/app/ ; flutter_launcher_icons: https://pub.dev/packages/flutter_launcher_icons ; Chrome Web Store images: https://developer.chrome.com/docs/webstore/images (from knowledge, 2026-12)
- Steamworks store graphical assets: https://partner.steamgames.com/doc/store/assets/standard — header, small, main, vertical capsules, page background, screenshots, bundle header (checked 2026-11-28)
- Steamworks library assets: https://partner.steamgames.com/doc/store/assets/libraryassets — library capsule, header, hero (safe area), logo (2026-11-28)
- Steamworks community and client icons: https://partner.steamgames.com/doc/store/assets/community — shortcut icon, app icon (2026-11-28)
- Microsoft Store screenshots, images and trailers (MSIX): https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msix/screenshots-and-images — all sizes in the table (page updated 2026-08-24, checked 2026-11-28)
- Microsoft Store developer account: https://learn.microsoft.com/en-us/windows/apps/publish/partner-center/open-a-developer-account — no fees, individual vs company rules (page dated 2026-10-29, checked 2026-11-28)
- Visual Studio Community licence, Rider non-commercial licence, Snoop, WinUI Gallery, Steam Direct fee: from knowledge, not re-checked 2026-11

## Related
- [[Choosing an App Stack]] · [[Windows Desktop Stack Picks]] · [[Desktop Starter Template]] · [[Editors and IDE Setup]]
- [[Packaging and Installers]] · [[Code Signing and SmartScreen]] · [[Auto-Update Options]] · [[Desktop App Release Checklist]]
- [[Shipping to the App Stores]] · [[App Store Optimisation]] · [[Where to Sell Desktop Software]]
- [[Mockup, Screenshot and Trailer Tools]] · [[Photo and Illustration Libraries]] · [[Localisation and Translation Tools]] · [[Tools & Assets MOC]]
- [[Release Readiness Checklist - Any App]] · [[Mobile App Build Walkthrough with Expo]] · [[Browser Extensions Build Guide]] · [[Discord Bot Monetisation and Growth]]
