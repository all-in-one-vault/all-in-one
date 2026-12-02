---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [build-kit, release, checklist, shipping]
source: claude-chat
cssclasses: [sec-buildkit]
type: checklist
summary: "One go/no-go checklist for shipping any app, site, extension or game: versioning, changelog, signing, installer, update channel, crash reporting, telemetry consent, privacy policy, licence/EULA, support email, store listing, backups, rollback plan and announcement, plus add-ons for Windows desktop, web, browser extensions, mobile and Roblox."
use-when: ["about to ship a first release or a big update", "an AI agent finished a build and you need a go/no-go list", "planning release week for a paid app", "writing a rollback plan before a risky update", "checking store requirements before submitting"]
stack: [csharp, dotnet, wpf, velopack, msix, nextjs, browser-extension, roblox, expo]
level: beginner
---

# Release Readiness Checklist - Any App

Tick this before every public release. The core list applies to everything; then add the block for your platform. Each line links to the deep note if it needs more than a sentence. The Windows-desktop deep version is [[Desktop App Release Checklist]].

> [!summary] TL;DR
> - **Ship gate = 5 things:** signed build from CI with a version tag, changelog written, crash reporting on, a tested rollback path, and a support address that reaches you.
> - **Version** with SemVer (`MAJOR.MINOR.PATCH`), one source of truth (git tag → build), same number in the app's About box, installer, store and changelog.
> - **Legal minimum (check your own country's rules):** privacy policy (GDPR in the EU/UK, CCPA and other state laws in the US), EULA/terms, refund policy, VAT or sales tax handled (merchant of record or registered), plus any local registration — for example the UK ICO data protection fee (**unverified** whether exempt in your case).
> - **Telemetry is opt-in** unless it's strictly necessary crash data you've disclosed; ask once, explain plainly, honour "no".
> - **Rollback plan written before release:** how to pull the update, re-publish the previous version, and tell users. Staged rollout where the channel supports it.
> - **Announce after** the release is live and verified on a clean machine, not before.

## Use this note when

- You're a day or a week from releasing.
- An AI coding agent says "done" and you need an objective go/no-go.
- A store submission needs checking against its rules.

Read something else when:
- You need the full Windows desktop list with signing/SmartScreen detail: [[Desktop App Release Checklist]].
- You need the launch marketing plan: [[Launch Plan Template]].
- You need versioning and changelog style: [[Versioning, Changelogs and Release Notes]].
- You need mobile store submission detail: [[Shipping to the App Stores]].

## Release levels

Not every release needs everything. Pick the level, then do every item tagged at or below it.

| Level | What it is | Needs |
|---|---|---|
| **L1 Patch** | Bug fix, no new data, no new permissions | Core: version, changelog, signed build, smoke test, rollback |
| **L2 Feature** | New features, settings migration, new UI | L1 + upgrade test from last 2 versions, docs/screenshots updated, staged rollout |
| **L3 Launch / major** | First public release, paid launch, new platform, pricing change | Everything in this note |

## 1. Core checklist (every app)

### 1.1 Version and build

- [ ] Version follows SemVer: breaking data/format change or big UI rewrite = major; features = minor; fixes = patch. Pre-releases `1.4.0-beta.2`.
- [ ] **One source of truth.** Git tag `v1.4.0` → CI reads it → stamps assembly/`package.json`/manifest. Tools: MinVer or Nerdbank.GitVersioning (.NET), `npm version`, Changesets (JS). See [[Versioning, Changelogs and Release Notes]].
- [ ] Built by CI from a clean checkout of the tag, with locked dependencies. Never ship a build from your dev folder. See [[Dependency and Supply-Chain Hygiene]].
- [ ] Release configuration: no debug flags, no test endpoints, no verbose logging by default, `DEBUG` code paths compiled out.
- [ ] Version visible in-app (About / Settings footer) and in crash reports.
- [ ] Build artefacts archived (installer, symbols/PDBs or source maps, SBOM, checksums) so you can debug this exact build in six months.

### 1.2 Changelog and release notes

- [ ] `CHANGELOG.md` entry in Keep a Changelog style: Added / Changed / Fixed / Removed / Security, dated `2026-11-28`.
- [ ] User-facing release notes: three to six bullets in plain words, top item is the one users care about.
- [ ] Breaking changes and data migrations called out at the top.
- [ ] "What's new" dialog content prepared (see [[Reusable Feature Blueprints]]).

### 1.3 Quality gates

- [ ] All tests pass in CI; no skipped tests you don't understand. See [[Solo Developer Testing Strategy]].
- [ ] Smoke test on a **clean machine/VM/profile**: install, first run, core task, settings, update, uninstall.
- [ ] Upgrade test: install the previous 1–2 versions, add data, update, check data and settings survive.
- [ ] Performance budgets met. See [[Performance Budgets and Measurement Recipes]].
- [ ] Security quick checks done for anything new that takes input. See [[Secure Coding Quick Checks by Stack]].
- [ ] Accessibility pass: keyboard-only, screen reader labels, contrast, text scaling. See [[Accessibility Checklist]].
- [ ] Offline / no-network behaviour sensible (no crash, clear message).
- [ ] Localisation: no truncated strings in the longest language you ship.
- [ ] Beta testers signed off for L2/L3. See [[Running a Beta Programme End to End]].

### 1.4 Signing and integrity

- [ ] Every executable signed (Authenticode on Windows, notarised on macOS, store signing elsewhere) and timestamped.
- [ ] Checksums file (`SHA256SUMS.txt`) and, ideally, build provenance attestation published with the release.
- [ ] Signing keys not on the build agent in plain files; access reviewed.

### 1.5 Installer / package

- [ ] Installs per-user without admin unless you truly need machine-wide.
- [ ] Uninstall removes program files and shortcuts; asks (or documents) whether user data is kept.
- [ ] Start menu entry, icon at all sizes, correct publisher name, app name consistent everywhere.
- [ ] Antivirus scan on VirusTotal for new installers; false-positive plan ready. See [[Antivirus False Positives]].

### 1.6 Update channel

- [ ] Update feed tested end to end: old version → sees update → downloads → verifies signature → restarts into new version.
- [ ] Updates verified before apply (signature/hash), HTTPS only, downgrade blocked. See [[Secure Auto-Update and Supply-Chain Safety]].
- [ ] Staged rollout configured if possible (e.g. 10% → 50% → 100% over 48 h), or a "beta" channel used first.
- [ ] Update check is polite: on start plus every 12–24 h, never blocks startup, respects metered connections.
- [ ] A kill switch exists: you can stop the rollout by editing the feed/manifest.

### 1.7 Crash reporting and diagnostics

- [ ] Crash reporting enabled in release builds (Sentry, Raygun, Backtrace, or your own endpoint), symbolicated (PDBs/source maps uploaded, not shipped publicly if you don't want to).
- [ ] Crash payload scrubbed: no file contents, no emails, no licence keys, usernames removed from paths.
- [ ] Release/version tag set in the crash SDK so you can see "crashes in 1.4.0".
- [ ] Global handlers wired (`AppDomain.UnhandledException`, `DispatcherUnhandledException`, `TaskScheduler.UnobservedTaskException`, `window.onerror`/`unhandledrejection`).
- [ ] "Export diagnostics" button works (zips logs + system info for support). See [[Reusable Feature Blueprints]].
- [ ] Alerting: email/Discord on a new crash type or crash-free rate dropping under 99%.

### 1.8 Telemetry and consent

- [ ] Telemetry inventory written: every event, every field, why you need it, retention.
- [ ] Opt-in prompt on first run (or in onboarding) with a clear "No thanks" of equal weight. No pre-ticked boxes. See [[Dark Patterns and Ethical Monetization]].
- [ ] Setting to change the choice later, in Settings > Privacy.
- [ ] Telemetry fails silently and never slows the app.
- [ ] Web: cookie banner only if you use non-essential cookies/trackers; consider cookieless analytics. See [[Web Analytics, Privacy and Cookie Consent]].

### 1.9 Legal and policy

- [ ] **Privacy policy** published at a stable URL and linked from the app, website and store listing. Covers: what you collect (including crash data, licence activation data, payment data handled by your payment provider), why, lawful basis, retention, processors (Sentry, Paddle, hosting), user rights, contact.
- [ ] **EULA / terms of service**: licence scope (per user / per machine), restrictions, warranty disclaimer, liability cap, governing law (England and Wales).
- [ ] **Refund policy**, consistent with your payment provider's terms and the consumer law where your buyers are (EU/UK digital-content rules give withdrawal rights; US rules vary by state). See [[Customer Support and Refunds Playbook]].
- [ ] Third-party licences: `THIRD-PARTY-NOTICES.txt` generated from your dependency list; attributions for fonts, icons, sounds. See [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]].
- [ ] Tax: merchant of record (Paddle, Lemon Squeezy, FastSpring, stores) or your own VAT/sales-tax handling. See [[VAT and Sales Tax for Software Sellers]] and [[UK Tax and Business Basics for Selling Software]].
- [ ] Local data-protection registration checked (UK: ICO data protection fee, which most businesses processing personal data must pay unless exempt; other countries have their own rules). **unverified** current tier amounts. See [[Legal and Ops for Indie Software]].
- [ ] Trademark/name check done for the app name. See [[Naming Your App and Brand Basics]].

### 1.10 Licensing and payments (paid apps)

- [ ] Purchase → licence email → activation works end to end with a real (refunded) purchase, in test mode first.
- [ ] Offline grace period behaves; licence server outage doesn't lock paying users out. See [[In-App Licensing Engineering]] and [[Licence Server and Activation Backend]].
- [ ] Deactivate/transfer flow exists (users change PCs).
- [ ] Trial expiry and upgrade prompts are honest and dismissible. See [[Paywalls and Upgrade Prompts in Desktop Apps]].

### 1.11 Support

- [ ] Support email (`support@yourdomain`) that forwards to you and is tested; auto-reply with expected response time and a link to FAQ.
- [ ] FAQ / docs page with the top 10 questions (install, activation, refunds, uninstall, data location, SmartScreen warning).
- [ ] In-app "Help > Contact support" that pre-fills version and OS (no personal data without consent).
- [ ] Canned replies ready for: refund, lost licence key, "Windows protected your PC", antivirus flag, feature request.
- [ ] Bug report template / feedback form. See [[User Feedback Loops and Building in Public]].

### 1.12 Store listing / website

- [ ] Title, short description, long description, keywords; first sentence says what it does and for whom.
- [ ] Screenshots at required sizes showing real UI, light and dark if supported; short video/GIF.
- [ ] Price, trial terms, system requirements (Windows version, .NET runtime if not self-contained, GPU vendor support).
- [ ] Privacy policy URL, support URL, age rating / content questionnaire.
- [ ] Download page shows version, date, size, checksum, signed-by name.
- [ ] Landing page and SEO basics. See [[Landing Pages That Sell an App]] and [[SEO and Metadata]].
- [ ] Gaming utilities: see [[Store Listing and Screenshots for a Gaming Utility]].

### 1.13 Backups and data safety

- [ ] Source pushed to a remote; tag pushed.
- [ ] Signing keys, licence-server database, customer list and payment exports backed up (3-2-1: three copies, two media, one off-site) and a restore tested. See [[Backups and Disaster Recovery]].
- [ ] App migrates user data forward safely: backup copy of the old settings/data file before migration (`settings.v3.bak`).
- [ ] Database migrations reversible or with a tested restore point (backend).

### 1.14 Rollback plan (write it before you ship)

Fill this in for every L2/L3 release:

Not run — check before use.
```markdown
## Rollback plan for v1.5.0 (2026-11-28)
- Trigger: crash-free sessions < 98% in 24 h, OR data-loss report, OR activation failures > 2%.
- Stop rollout: set manifest `rolloutPercent` to 0 / pause staged rollout in store console.
- Revert: publish v1.5.1 = v1.4.3 code with version bumped (users can't auto-downgrade to a lower version).
- Data: v1.5.0 migrated settings to schema 4; v1.5.1 must read schema 4 or restore settings.v3.bak.
- Backend: feature flag `newSync` off; migration 0042 has a down script tested on a copy.
- Comms: pinned Discord post + status line on website + email to affected users if data impacted.
- Owner: <person on call for this release>. Check dashboards at +1 h, +6 h, +24 h, +72 h.
```

Key fact: most auto-updaters won't install a lower version number, so "rollback" means **roll forward** with the old code under a new, higher version. Design data migrations so the previous code (or a hotfix) can still read the new data, or keep the backup.

### 1.15 Announcement

- [ ] Release verified live (download from the public URL on a clean machine) before posting.
- [ ] Release notes posted: GitHub Release, website changelog, Discord/Reddit/X/newsletter as relevant.
- [ ] Store "What's new" field filled.
- [ ] Screenshots/GIF of the headline feature.
- [ ] For launches: timing, communities and wording from [[Launch Plan Template]] and [[Marketing a PC Utility]].
- [ ] Monitor for 72 hours: crash dashboard, support inbox, reviews, social mentions.

### 1.16 After release

- [ ] Tag the release as "current" in docs; close fixed issues with the version.
- [ ] Note anything that went wrong in the project note's decision log.
- [ ] Schedule the next patch window (users expect quick fixes after a big release). See [[Post-Launch Updates and Pricing Changes]].

---

## 2. Platform add-ons

### 2.1 Windows desktop (WPF / WinUI / tray apps)

- [ ] Authenticode signed (Azure Artifact Signing or OV/EV cert) with timestamp; SmartScreen plan for a new publisher name. See [[Code Signing and SmartScreen]].
- [ ] Installer type chosen and tested: Velopack / MSIX / Inno Setup / WiX. See [[Packaging and Installers]] and [[Auto-Update Options]].
- [ ] Self-contained vs framework-dependent decided; if framework-dependent, the runtime check/installer prompt works.
- [ ] Tested on Windows 10 22H2 (if supported) and Windows 11 current, x64 and ARM64 if you ship ARM64. See [[Windows on ARM64 for Desktop Apps]].
- [ ] High-DPI (100/150/200%), multiple monitors, dark/light theme, high-contrast mode.
- [ ] Start with Windows (if offered) is off by default or clearly asked; tray icon behaviour correct; single instance enforced. See [[Tray Startup Single Instance and Hotkeys]].
- [ ] Data in `%LocalAppData%\YourApp` / `%AppData%\YourApp`, not next to the exe. See [[Windows Paths Registry and Protocol Handlers Reference]].
- [ ] Protocol handler / file associations registered and removed on uninstall.
- [ ] Microsoft Store (if used): Partner Center listing, age rating, privacy policy URL, MSIX package identity matches. **unverified** current Store policy version.
- [ ] Gaming utilities: tested alongside popular anti-cheat titles; no injection, no driver unless signed and justified.

### 2.2 Website / web app

- [ ] Production env vars set; no secrets in `NEXT_PUBLIC_`; preview deployments protected.
- [ ] HTTPS, HSTS, security headers, CSP. See [[Web Security - OWASP Top 10 2025, CSP and Headers]].
- [ ] 404/500 pages, `robots.txt`, `sitemap.xml`, Open Graph images, canonical URLs. See [[SEO and Metadata]].
- [ ] Core Web Vitals within budget on mobile. See [[Web Performance and Core Web Vitals]].
- [ ] Forms rate-limited and spam-protected; transactional email (SPF, DKIM, DMARC) passes.
- [ ] Uptime monitor and error tracking on. See [[Observability Logs Metrics Traces and Uptime]].
- [ ] Database backups automated and restore tested; migrations run before traffic switches.
- [ ] Rollback = redeploy previous build (Vercel/Netlify/Cloudflare "instant rollback" or previous container image). Check it works once before you need it. See [[Hosting and Deploying Websites]].
- [ ] Cookie consent only if needed and done properly.

### 2.3 Browser extension

- [ ] Manifest version bumped; permissions unchanged or justified (new permissions disable the extension for existing users until they accept, on Chrome). **unverified** exact behaviour in 2026.
- [ ] Store listing privacy practices / data-use disclosures filled in; single-purpose description matches what it does.
- [ ] No remote code; minified code is allowed but obfuscation is not (Chrome Web Store policy). **unverified** current wording.
- [ ] Tested in Chrome, Edge and Firefox (if shipped), including update from previous version (storage migration).
- [ ] Review time planned for (hours to days; longer for broad host permissions).
- [ ] Rollback: you can't instantly roll back; publish a new higher version with the old code. Keep the previous `.zip`.
- [ ] See [[Browser Extensions Build Guide]] and [[Browser Extension End-to-End Testing]].

### 2.4 Mobile (Expo / Flutter / native)

- [ ] Version name and build number bumped (build number must increase every upload).
- [ ] Privacy nutrition labels (App Store) and Data safety form (Google Play) match what the SDKs actually collect, including crash and analytics SDKs.
- [ ] Account deletion in-app if you have accounts (both stores require it).
- [ ] Phased release (App Store) / staged rollout (Play) on.
- [ ] Over-the-air updates (Expo EAS Update) only for JS/asset changes allowed by store rules; runtime version set so OTA doesn't hit incompatible native builds.
- [ ] See [[Shipping to the App Stores]] and [[Testing Mobile Companion Apps]].

### 2.5 Roblox experience

- [ ] Published to a **test place** first; tested with real servers and several players; then published to the live place.
- [ ] Maturity / content questionnaire up to date; age-gated features follow current rules. See [[Monetisation Policy, Safety and Age Rules]].
- [ ] DataStore schema migration tested on copied data; `BindToClose` saves; session locking on. See [[DataStores, Session Locking and ProfileStore]].
- [ ] `ProcessReceipt` idempotent and tested for every developer product; game pass checks on join.
- [ ] Remote security pass done. See [[Secure Coding Quick Checks by Stack]].
- [ ] Server heartbeat and memory soak within budget. See [[Performance Budgets and Measurement Recipes]].
- [ ] Mobile and console controls checked; UI safe areas.
- [ ] Thumbnails, icon, description, update log (in-game "What's new" board) updated.
- [ ] Rollback: Creator Hub version history lets you revert the place to a previous version; then "Migrate to latest update" / shut down servers as needed. **unverified** exact menu names in 2026. Data written by the new version must still load in the old one, or keep the rollback to code-only changes.
- [ ] Announce via group shout, Discord, social, and time updates for your audience's peak hours (weekends, after school in your main regions — US, UK/EU, Asia-Pacific). See [[Discovery and the Algorithm]] and [[Analytics, Live Ops and Events]].

### 2.6 CLI tools / developer tools

- [ ] `--version` and `--help` correct; exit codes documented.
- [ ] Published to winget / Scoop / Homebrew / npm / NuGet tool feed as relevant, with checksums.
- [ ] See [[CLI Tools Build Guide]].

---

### 2.7 PC indie game (Steam / itch.io)

- [ ] Steam: Steam Direct fee paid and the waiting period between payment and release respected; store page live as "Coming Soon" for the required minimum before launch (about two weeks; **unverified** current rule — check Steamworks docs).
- [ ] Store page review and build review requested early (each takes several working days); release date set in Steamworks.
- [ ] Build uploaded with SteamPipe to the right branch; `default` branch set live only on release day; a `beta` branch for testers.
- [ ] Achievements, cloud saves (Steam Cloud paths), controller support flags and Steam Deck compatibility self-check done if claimed.
- [ ] Save files versioned and migrated ([[Data Formats and Serialisation Cheat Sheet]]); saves survive an update and a Steam Cloud sync conflict.
- [ ] Minimum-spec PC test (frame time, not FPS); settings for resolution, V-Sync, frame cap, key rebinding.
- [ ] itch.io: butler push to the right channel (`windows`, `linux`, `mac`); pricing/"pay what you want" set; page has screenshots and system requirements.
- [ ] Age rating questionnaire (IARC where the store uses it) and content descriptors honest.
- [ ] Crash logs written to a folder users can find, with a "copy log" button; a support channel (Discord or email) in the main menu.

### 2.8 Discord bot

- [ ] Global commands synced deliberately (owner command or deploy script), not on every start; command descriptions final.
- [ ] Only the intents the bot uses; privileged intents approved in the Developer Portal if the bot is (or will be) in 100+ servers and needs them.
- [ ] Token in the host's secret store; rotation runbook written; `AllowedMentions` safe by default.
- [ ] Data on persistent storage with backups; schema migration tested on a copy of production data.
- [ ] Rate limits handled (library default plus your own per-user cooldowns); errors reply ephemerally.
- [ ] Bot listing page, support server invite, privacy policy and terms URLs set in the portal (required for verification).
- [ ] Rollback: previous container image tag kept; command definitions from the previous release kept to re-sync.
- Templates: [[Template - Discord Bot]], [[Template - discord.py Bot]]. Security: [[Discord Bot Security, Permissions and Abuse Prevention]].

### 2.9 API / backend service

- [ ] Migrations run as a release step before the new version takes traffic; each migration is backward compatible with the previous app version (expand → migrate → contract).
- [ ] Health (liveness) and readiness endpoints wired to the platform; readiness checks the database.
- [ ] Secrets from the platform's secret store; `/docs` or OpenAPI UI off or behind auth in production.
- [ ] Rate limits, request size limits and CORS origins set for production.
- [ ] Dashboards and alerts for error rate, p95 latency and saturation exist before the release ([[Observability Logs Metrics Traces and Uptime]]).
- [ ] Backup restored to a scratch database in the last 30 days ([[Backups and Disaster Recovery]]).
- [ ] Rollback: previous image tag; database changes that cannot be rolled back are called out in the release notes.
- Templates: [[Template - ASP.NET Core API]], [[Template - Python FastAPI Service]].

### 2.10 Editor plugin (VS Code, Obsidian)

- [ ] Engine/host minimum version declared and tested; activation is lazy.
- [ ] Marketplace listing: icon, screenshots/GIF, changelog, licence, repository.
- [ ] Publish token is a CI secret with the narrowest scope; pre-release channel used for risky changes.
- [ ] Rollback: unpublish is limited on most marketplaces; ship a fixed patch version instead.

## 2b. Post-release watch (first 72 hours)

| Signal | Healthy | Act when | Action |
|---|---|---|---|
| Crash-free sessions (desktop/mobile) | ≥ 99.5% | Drops 0.5 points below the previous release | Halt staged rollout; hotfix |
| API 5xx rate | < 0.5% | > 1% for 10 minutes | Roll back the image |
| p95 latency | Within budget ([[Performance Budgets and Measurement Recipes]]) | +50% vs previous release | Investigate; roll back if user-visible |
| Support emails / Discord reports | Baseline | 3+ reports of the same issue | Pin a known-issue note; hotfix |
| Store rating (mobile/extension) | Stable | Sudden 1-star cluster mentioning the update | Read reviews; halt rollout |
| Roblox concurrent players / session length | Stable | Sharp drop after update | Check error reports; revert place version |

Numbers are starting points for a small app, not industry standards; tune them to your baseline.

## 2c. Smoke-test scripts for release day

Not run — check before use. Download the public artifact, check the hash and signature, then start it.

```powershell
# smoke-windows.ps1 — run on a clean VM or Windows Sandbox
param([string]$Url, [string]$ExpectedSha256)
$out = Join-Path $env:TEMP (Split-Path $Url -Leaf)
Invoke-WebRequest -Uri $Url -OutFile $out -UseBasicParsing
$hash = (Get-FileHash $out -Algorithm SHA256).Hash
if ($hash -ne $ExpectedSha256.ToUpperInvariant()) { throw "Hash mismatch: $hash" }
$sig = Get-AuthenticodeSignature $out
if ($sig.Status -ne 'Valid') { throw "Signature not valid: $($sig.Status)" }
"OK: $out signed by $($sig.SignerCertificate.Subject)"
```

```bash
# smoke-web.sh — run against production after deploy
set -euo pipefail
BASE="${1:?usage: smoke-web.sh https://example.com}"
curl -fsS "$BASE/healthz" > /dev/null
code=$(curl -s -o /dev/null -w '%{http_code}' "$BASE/")
[ "$code" = "200" ] || { echo "home returned $code"; exit 1; }
curl -fsSI "$BASE/" | grep -qi '^strict-transport-security' || { echo "HSTS missing"; exit 1; }
echo "smoke OK for $BASE"
```

## 2d. Hotfix procedure

1. Branch `hotfix/<version>-<topic>` from the release tag, not from `main` if `main` has moved on.
2. Smallest possible fix plus a regression test; L1 checklist only if no data or permission change.
3. Tag `vX.Y.Z+1`, release through the same pipeline (never a hand-built binary).
4. Merge the fix back into `main`.
5. Update the release notes' known-issues section and tell the users who reported it.

## 3. Release-day runbook (L3)

| When | Do |
|---|---|
| T-7 days | Feature freeze. Beta build to testers. Store listing drafted. Rollback plan written. |
| T-3 days | Release candidate tagged (`v2.0.0-rc.1`). Full checklist pass. Legal pages live. |
| T-1 day | Final build from tag `v2.0.0`. Smoke test on clean VM. Upload to stores (review lead time). Schedule announcement drafts. |
| T-0 morning | Publish to 10% (or beta channel). Watch crashes for 2–4 hours. |
| T-0 midday | If clean: 100% / public download live. Verify download on clean machine. |
| T-0 afternoon | Announce. Answer comments and support within hours. |
| T+1 to T+3 | Monitor daily. Hotfix window open. Collect feedback into the backlog. |
| T+7 | Retro in the project note; update this checklist with anything you missed. |

Timing tip: pick an hour when your biggest audiences overlap — for example 14:00–16:00 UTC catches the European afternoon and the US morning (**unverified** as a best time; test with your own audience).

## Worked example

**Situation:** an example Godot 4 indie game is releasing its free demo on Steam during a festival, then v1.0 three months later. Use the levels to keep the checklist proportional.

1. **Pick the level.** The demo is a first public release → **L3**. The festival date is fixed, so start from the runbook in §3 and count back: store page review and build review requested at least two weeks earlier.
2. **Core list (§1) highlights for a game:** version `0.9.0-demo` in the main menu and the build; changelog/"patch notes" written for players; crash logs to `user://logs` with a "copy log" button; a Discord link in the menu as the support address.
3. **Platform block 2.7:** SteamPipe upload to a `beta` branch, test on a second PC through the Steam client (not the editor), check Steam Deck controls if you tick Deck compatibility, set the demo live on the `default` branch only on the day.
4. **Telemetry:** the demo sends anonymous "level reached" counts. That's opt-in on first launch with a one-line explanation, and listed in the privacy policy linked from the store page.
5. **Rollback plan:** fill in the template — trigger (crash on start for > 2 % of players), action (set the previous build live on `default` in Steamworks, which *is* possible on Steam), comms (Steam announcement + Discord pin).
6. **Release day:** publish in your morning on a Tuesday–Thursday (so you're awake for the first reports), play the public build from the store on a clean account, then announce.
7. **v1.0 later** is L3 again (paid, new pricing); patches after that are L1/L2, which cuts the checklist to the core lines plus the upgrade test (old demo saves → full game, if you promised that).

## Second worked example: discord.py bot's first public release

**Situation:** a moderation and tags bot ([[Template - discord.py Bot]]) moves from 3 test servers to a public listing.

1. **Level:** L3 (first public release, permissions and data involved).
2. **Core list:** version `1.0.0` from the tag; changelog; Sentry-style error reporting with the guild id but no message content; support server invite in `/help`.
3. **Legal:** privacy policy says what is stored (guild ids, user ids for tag owners, tag text), retention, and how a server can delete its data (`/settings delete-data`). UK/EU GDPR and US state privacy laws both considered; no data sold.
4. **Platform add-on 2.8:** global command sync run once from the release job; intents default only; token rotated before launch and stored in the host's secret store.
5. **Rollback written first:** previous image tag `1.0.0-rc.3` kept; command JSON from rc.3 kept; database backup taken before the migration.
6. **Release day:** deploy, run `/ping` and `/tag show` in a fresh test server, check logs for errors for 30 minutes, then post the listing.
7. **First 72 hours:** watch error rate and support server questions; one bug (autocomplete slow in a 20k-tag server) fixed in `1.0.1` via the hotfix procedure with an index added.

## What great looks like
- [ ] The release level (L1/L2/L3) is chosen and written in the release issue.
- [ ] Every core line and the platform block are ticked with evidence or marked N/A with a reason.
- [ ] The build that ships is the CI build from the tag; hashes and signatures verified on a clean machine by the smoke script.
- [ ] Rollback steps are written, and the previous artifact/image is still available.
- [ ] Monitoring is open for the first 72 hours with thresholds decided in advance.
- [ ] Legal pages match what the app actually collects, for UK/EU and US users.
- [ ] Announcement happens only after the public build is verified.
- [ ] Anything that went wrong becomes a new checklist line.

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| Building release artifacts locally "to save time" | Unsigned or unreproducible builds | Only CI builds from tags ship |
| Bumping the version in one place only | About box, installer and store disagree | One source of truth (tag) feeds all |
| Writing release notes from commit hashes | Users cannot tell what changed | User-facing notes, top change first |
| Running database migrations on app start in production | Multi-instance races, long boots | Migration as a release step |
| No rollback plan because "it's a small change" | Long outage when it is not | Write the three-line plan anyway |
| Enabling telemetry by default to "get data" | Consent breach in UK/EU, trust loss | Opt-in, explained, revocable |
| Deleting the previous release to "clean up" | Cannot roll back | Keep at least the last two |
| Announcing before verifying the public download | Users hit a broken link or unsigned file | Smoke test first |

## Decision guide

| Question | If yes | If no |
|---|---|---|
| Does this release migrate user data? | L2 minimum; backup-before-migrate; rollback plan must cover data | L1 may be enough |
| New permissions (extension/mobile/OS)? | Expect store review delay; explain in release notes | — |
| First paid release? | L3; real purchase test; legal pages; support inbox | — |
| Can you stage the rollout? | 10% for 24 h first | Ship to beta channel or testers first |
| Is the crash dashboard empty because nothing crashes or because reporting is broken? | Trigger a test crash in a release build before launch | — |

## Pitfalls

- **Releasing on a Friday evening.** You're away when the crash reports arrive. Fix: release early in the week, in your own morning.
- **"Rollback" assumes you can downgrade.** Most updaters and stores won't. Fix: roll forward with a higher version number; keep data readable by the previous code.
- **Crash reporting configured, never tested.** DSN wrong, symbols missing. Fix: hidden "throw test exception" command in release builds behind a debug menu, used once per release.
- **Changelog written from commit messages.** Users don't care about "refactor DI". Fix: write for users, top item first.
- **Privacy policy copied from a template that lists things you don't do** (or misses Sentry/Paddle). Fix: write it from your telemetry inventory and processor list.
- **Store listing screenshots from an old version.** Reviews say "doesn't look like the pictures". Fix: screenshots are a release task.
- **Testing only the fresh install.** Most users upgrade. Fix: upgrade test from the last two versions.
- **Announcing before verifying the public download.** Broken link on launch day. Fix: verify on a clean machine first.
- **Support email nobody reads.** Fix: send yourself a test from a different account on release day.
- **Assuming every platform can't roll back.** Steam branches and web deploys *can* roll back instantly; desktop auto-updaters and mobile stores usually can't. Fix: write the rollback per channel.

## FAQ

**Which release level is my update?** L1 for bug fixes with no data or permission changes, L2 for features or migrations, L3 for first releases, paid launches, new platforms and pricing changes. See [[#Release levels]].

**Do I need a privacy policy for a free app?** If it collects any personal data (accounts, emails, analytics with identifiers, crash reports with user paths), yes — and stores require one for most apps regardless. Write it from what you actually collect.

**What's the minimum crash reporting?** Something that captures unhandled exceptions in release builds with a version number, and that you've tested by triggering a crash once. Sentry, the platform's own (Play Console, App Store Connect, Steam's minidumps) or a simple log upload all count.

**Is a staged rollout worth it for a small app?** Yes where the channel supports it (Play, App Store phased release, Velopack/MSIX channels, feature flags on the web): 10 % for 24 hours catches most launch-day crashes.

**How do I handle VAT or sales tax?** Easiest anywhere: a merchant of record (Paddle, Lemon Squeezy, the app stores, Steam) that collects and pays VAT and sales tax for you. Selling directly via Stripe means registering and handling the rules yourself (VAT and OSS in the UK/EU, state sales tax nexus in the US). **Not legal or tax advice**; see [[Platform Policies and Guidelines Directory]] and the vault's selling notes.

**What should go in release notes?** What changed for the user, top item first, plus known issues. Internal refactors only if they change behaviour.

**When can I announce?** After you've downloaded and run the public build from the public URL or store on a clean machine.
**How long should I watch after a release?** Actively for the first few hours, then daily for 72 hours with the thresholds in section 2b.

**Do bots and APIs need a release checklist?** Yes: sections 2.8 and 2.9. Their rollback is usually "redeploy the previous image", which only works if you kept it and the database change is backward compatible.

## Unverified / changes fast

- Store policies (Microsoft Store, Chrome Web Store, App Store, Google Play, Roblox) change several times a year; re-check the policy pages before each L3 release.
- UK ICO data protection fee tiers and exemptions: **unverified** for 2026.
- Chrome behaviour when an update adds permissions, and Roblox Creator Hub rollback menu names: **unverified**.
- The best release hour is a rule of thumb, **unverified**.
- This note was written mostly from knowledge on 2026-11-28; web checks were limited.
- Steam Direct waiting periods, "Coming Soon" minimum and review times in §2.7 are **unverified** for 2026-11.
- Discord's verification requirements (privacy policy and terms URLs, 100-server threshold, intent approvals) change; check the Developer Portal before listing.
- The post-release thresholds in 2b are rules of thumb, not published standards.

## Real-world references

- [[Platform Policies and Guidelines Directory]] — current store and platform rules to re-read before an L3 release.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — bad deploys and the rollbacks that worked.
- [[Postmortems - Supply Chain and Update Failures]] — broken updaters and signing incidents.
- Steamworks documentation (store page, builds, release) — https://partner.steamgames.com/doc/home
- itch.io butler docs — https://itch.io/docs/butler/
- Google Play staged rollouts — https://support.google.com/googleplay/android-developer/answer/6346149

## Sources

- Keep a Changelog: https://keepachangelog.com/en/1.1.0/ (from knowledge)
- Semantic Versioning 2.0.0: https://semver.org/ (from knowledge)
- ICO, data protection fee: https://ico.org.uk/for-organisations/data-protection-fee/ (from knowledge)
- Chrome Web Store program policies: https://developer.chrome.com/docs/webstore/program-policies/ (from knowledge)
- Microsoft Store policies: https://learn.microsoft.com/windows/apps/publish/store-policies (from knowledge)
- Apple App Store Review Guidelines (account deletion 5.1.1(v)): https://developer.apple.com/app-store/review/guidelines/ (from knowledge)
- Google Play Data safety: https://support.google.com/googleplay/android-developer/answer/10787469 (from knowledge)
- Roblox Creator Docs, publishing and place versions: https://create.roblox.com/docs/production/publishing (from knowledge)
- [[Template - discord.py Bot]], [[Template - Python FastAPI Service]] (2026-12-01) for the bot and API add-on lines.
- Microsoft Learn: `Get-AuthenticodeSignature`, `Get-FileHash` (knowledge, not fetched 2026-12).

## Related

- [[Secure Coding Quick Checks by Stack]] · [[Dependency and Supply-Chain Hygiene]] · [[Performance Budgets and Measurement Recipes]] · [[Reusable Feature Blueprints]]
- [[Desktop App Release Checklist]] · [[Versioning, Changelogs and Release Notes]] · [[Launch Plan Template]] · [[Code Signing and SmartScreen]]
- [[Packaging and Installers]] · [[Auto-Update Options]] · [[Desktop Testing Crash Reporting and CI]] · [[Logging and Telemetry for Desktop Apps]]
- [[Legal and Ops for Indie Software]] · [[Customer Support and Refunds Playbook]] · [[Backups and Disaster Recovery]] · [[Shipping to the App Stores]]
