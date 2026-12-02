---
created: 2026-11-27
updated: 2026-12-01
tags: [software, testing, beta, manual-qa, feedback]
source: claude-chat
cssclasses: [sec-testing]
type: checklist
summary: "Run small, focused betas (Microsoft Store package flights, a signed beta update channel, Roblox test places, web staging) and do a repeatable manual QA pass per release: a fixed smoke checklist per product type plus timeboxed exploratory charters, with feedback triage, exit criteria and a QA log."
use-when: ["planning a beta for a new feature or version", "getting a release candidate ready and needing a manual QA checklist", "recruiting and managing beta testers", "setting up a beta channel outside the Microsoft Store", "testing a Roblox update with players before publishing it to everyone"]
stack: [windows, msix, microsoft-store, roblox, web]
level: beginner
verified: 2026-11-28
---

# Beta Testing and Manual QA

> [!summary] TL;DR
> - Automated tests prove the code does what you meant; **humans find out whether what you meant is right**, on hardware, games, DPI settings and habits you don't have.
> - Run **focused betas** with **10–30 active testers**, **signed** beta builds, one specific ask per beta, and a **clean way back to stable** (no one-way migrations).
> - Channels: **Microsoft Store package flights** (automatic updates for chosen groups on desktop), a **beta update channel** for direct downloads, a **separate test place** for Roblox, a **staging URL** for web apps.
> - Manual QA per release = **fixed smoke checklist (30–45 min)** + **timeboxed exploratory charters** on the riskiest change. Log results in `qa/` per release.
> - Areas where manual QA keeps finding bugs deserve automated tests next.

## Use this note when

- You're about to ship a release candidate.
- You want testers for a new feature, or to confirm a fix on a reporter's machine.
- You need a beta channel or a Roblox test place.
- **Read instead:** release mechanics (signing, tagging, publishing) → [[Desktop App Release Checklist]]; OS/DPI/locale matrix → [[Desktop Testing Crash Reporting and CI]]; accessibility pass → [[Accessibility Testing for Windows Apps]]; triaging what testers find → [[Bug Triage Repro and Crash Dumps]]; feedback loops in general → [[User Feedback Loops and Building in Public]].

## Part 1: Beta programme

### Who to recruit

| Source | Good for | Watch out for |
|---|---|---|
| Existing paying users who've emailed you | Real workflows, high motivation | Don't break their data. Betas must migrate cleanly back to stable |
| Discord or community members | Fast feedback, varied gaming hardware | Loud voices aren't the majority |
| People who reported a bug | Confirming the fix on *their* machine | One-off. Thank them and invite them to stay |
| Friends and family | Real first-time-user confusion | Too polite. Watch them use it instead of asking |
| Screen-reader or keyboard-only users | Accessibility problems you can't see | Pay them or give a licence; their time is valuable |
| Roblox: your game's group members, top players | Balance, exploits, mobile devices | Younger audience: keep data collection and rewards within Roblox rules |

Size: **10–30 active testers** is plenty for a solo product. More than that and you can't read all the feedback.

Keep a simple tester list (a spreadsheet or a note, no personal data beyond what you need): handle, contact channel, hardware (GPU, monitors, DPI), Windows version, which betas they joined, last active. This tells you who to ask when a bug needs a specific setup ("anyone on AMD with 175% scale?").

### Distribution channels

**Microsoft Store package flights.** After a submission is published, the app's overview page in Partner Center gets a *Package flights* section, where you create flights for chosen groups of testers. You can run several flights for different groups. On desktop, flight members get the flight's packages **automatically** whenever you update them. A flight only contains the packages you put in it, so include the desktop package. Some Store certification (WACK) checks are relaxed while a package is flighting to a limited audience, but those failures still have to be fixed before general release. If you create flight submissions through the Store submission API, keep making changes through the API rather than Partner Center. (Some of these docs date from the UWP era, so confirm the current Partner Center UI and minimum Windows build: **unverified** for 2026-11.)

**Direct download (outside the Store).** Use a **beta update channel** in your updater, plus an in-app toggle: *Settings > Updates > Receive beta versions*. See [[Auto-Update Options]]. Rules:
- Beta builds are **signed** exactly like release builds ([[Code Signing and SmartScreen]]). An unsigned beta trains testers to click through SmartScreen warnings.
- The version number marks it clearly (`2.4.0-beta.3`) and the title bar says *Beta*.
- Leaving the beta must work: either the beta never makes a one-way data migration, or switching back to stable is blocked until stable catches up. Test the "database newer than app" path ([[Integration Tests with SQLite and Testcontainers]]).
- The beta feed is a separate URL or channel name, so a bug in a beta can never reach stable users.

Not run — check before use.
```csharp
// Channel selection in the updater (shape only; adapt to your update library)
public sealed record UpdateChannel(string Name, Uri Feed);

public static UpdateChannel Select(AppSettings s) => s.ReceiveBetas
    ? new("beta",   new Uri("https://updates.example.com/myutility/beta/"))
    : new("stable", new Uri("https://updates.example.com/myutility/stable/"));
```

Velopack and similar updaters support named channels directly (**unverified** current API); check [[Auto-Update Options]].

**Tauri apps:** the same idea with the Tauri updater and a separate update endpoint for the beta channel.

**Web apps:** a staging deployment (`staging.yourapp.example`) with its own database and test payment keys, or feature flags that switch the new feature on for beta accounts only ([[Configuration and Feature Flags]]).

**Roblox games:** publish the update to a **separate test place** (a copy of the game in the same experience or a private experience) and invite testers through a group role or private servers; use Team Test in Studio for quick multi-player checks. Keep DataStores for the test place separate, or use a key prefix, so tests can't damage live player data ([[Testing Roblox Games]], [[DataStores, Session Locking and ProfileStore]]).

### Tester agreement (short and plain)

- Betas can have bugs. Back up your data. For apps that hold important data (notes, habit history, 2FA accounts): **export a backup first**, or use a separate test profile.
- What's collected: crash reports and opt-in diagnostics only (see [[Analytics Crash Reporting and Experiments]]).
- Keep it confidential, or not. Decide before you start.
- What testers get: for example a free licence or upgrade, credit in the release notes, and early access.
- How to leave the beta, and what happens to their data.

### Make feedback easy and structured

1. **An in-app "Send feedback" button** in beta builds: one text box, optional screenshot, optional diagnostics bundle ([[Bug Triage Repro and Crash Dumps]]), plus version info attached automatically.
2. **One place for discussion**, such as a Discord forum channel with a tag per area. Not DMs.
3. **A focused ask for each beta**: "This beta changes hotkey handling. Please test with your games and tell me if any hotkey stops working." Focused asks get far better feedback than "thoughts?".
4. **A short survey at the end of the beta** (3–5 questions):
   - What did you try to do that didn't work?
   - What was confusing?
   - What would make you recommend this?
   - On 1–5, how likely are you to keep using the new feature?

Beta announcement template:

Not run — check before use.
```text
MyUtility 2.4.0-beta.3 is out on the beta channel.

What changed: hotkeys are re-registered after sleep, RDP and fast user switching.
What I need from you (15 min):
  1. Set a hotkey, put the PC to sleep for 2+ minutes, wake it: does the hotkey still work?
  2. Same after locking and unlocking.
  3. Bonus: if you use RDP, connect and disconnect once.
Report in #beta-feedback with your Windows build and whether it worked. Diagnostics bundle if it didn't.
Known issues: overlay may flicker on first launch.
Going back to stable: Settings > Updates > untick "Receive beta versions".
```

### Triage feedback weekly

| Bucket | Action |
|---|---|
| Bug | File it, deduplicate, set severity (see [[Bug Triage Repro and Crash Dumps]]) |
| Confusion | Usually a UX or copy problem, not a bug. Fix the UI before writing docs |
| Feature request | Log it with a count of how many people asked. Don't promise anything |
| Praise | Save it (with permission) for the store listing and release notes. See [[App User Preferences and Reviews]] |

Close the loop publicly: "Fixed in beta.4: overlay now respects 175% DPI (thanks to the tester who reported it)." Testers who see their feedback land keep testing.

### Exit criteria for a beta

- No open S1/S2 bugs in the beta's area.
- Crash-free sessions in the beta at least as good as the current stable release.
- At least N testers (for example 5) confirm the focused ask works on their setups.
- Upgrade from the last stable and a clean install both checked.
- Switching back to stable checked.

## Part 2: Manual QA for each release

Manual QA isn't "click around for a while". Use **two layers**: a fixed smoke checklist that's the same every release, plus **exploratory charters** aimed at what changed.

### Layer 1: release smoke checklist (30–45 min)

Run it on a clean VM snapshot *and* your daily PC, as a **standard user**:

**Install and first run**
- [ ] Fresh install from the real signed installer or Store package. No SmartScreen or Defender surprises ([[Antivirus False Positives]])
- [ ] First run: onboarding, default settings and empty states look right
- [ ] Upgrade from the previous release: settings, profiles and licence preserved
- [ ] Upgrade from a release two or more versions back (skipped versions)
- [ ] Uninstall removes the app and leaves only the user data you documented

**Core flows (per product)**
- [ ] 2FA authenticator / file encryptor: create, add entry, lock, unlock, auto-lock timer, copy code (does the clipboard clear?), import a sample file, export, restore from backup
- [ ] Gaming utility or overlay: launch a real game (borderless *and* exclusive fullscreen), hotkey works, overlay shows, profile auto-switches, no FPS drop you can see, alt-tab and game exit behave
- [ ] Tray tool that changes system settings (audio switcher, focus timer): setting applies per device, **reverts on app exit and after killing the app from Task Manager**, survives sleep, device unplug and replug
- [ ] Discord bot: commands in a test server, permission denials, rate-limit behaviour, restart mid-command
- [ ] Productivity tool: create, edit, save, reopen, undo/redo, search, sync conflict path
- [ ] Tauri app: the same main flow, plus that the window, tray and deep links work

**Commerce**
- [ ] Trial starts, the trial-expired state works (use a test clock or test licence), purchase or activation with a **test** key, deactivation
- [ ] Offline launch with a valid licence
- [ ] Refund/deactivation path leaves the app in a clear state

**System integration**
- [ ] Tray icon and menu, start with Windows, single instance, notifications
- [ ] Sleep and resume with the app running
- [ ] Dark/light switch while running. High contrast. 150% text size ([[Accessibility Testing for Windows Apps]])
- [ ] Second monitor unplugged and replugged while running

**Update**
- [ ] The updater finds and installs this release from the previous one
- [ ] Release notes text is correct

#### Web app version of the smoke checklist

- [ ] Sign up, email verification, sign in, sign out, password reset
- [ ] Main flow on desktop Chrome, Firefox, Safari (or WebKit) and one phone
- [ ] Payment with test card in the provider's test mode; webhook received; plan shown correctly
- [ ] 404 and error pages; offline/slow network on the main page
- [ ] Database migration ran on staging with production-sized data

#### Roblox version of the smoke checklist

- [ ] Join on PC, phone and (if supported) console; UI fits and buttons are tappable
- [ ] New player: tutorial, first rewards, first save; rejoin keeps progress
- [ ] Existing player data from the live game loads (test place with a copy of a test account's data)
- [ ] Each developer product and game pass in Studio test purchase mode: grants once, rejoin keeps it
- [ ] Two players in a server: trading, leaderboards, shared events
- [ ] Server shutdown (`BindToClose`) saves everyone

### Layer 2: exploratory charters (timeboxed)

A charter is a 30–60 minute mission focused on the release's riskiest change:

Not run — check before use.
```text
CHARTER:  Explore hotkey registration after sleep/resume and RDP sessions
          to discover lost or duplicated hotkeys.
SETUP:    Build 2.4.0-rc.1, VM snapshot "win11-std-user", 2 monitors at 100%/150%
TIMEBOX:  45 min
NOTES:    10:05 sleep 2 min → resume: Ctrl+Shift+F9 works ✓
          10:12 RDP in, RDP out: hotkey dead ✗  → BUG-231
          10:20 change hotkey while game fullscreen: dialog behind game ✗ → BUG-232
QUESTIONS: Should we re-register on WM_WTSSESSION_CHANGE?
RESULT:   2 bugs, 1 question. Area needs another charter after fix.
```

Useful attack ideas for charters:
- **Interrupt it**: kill the process mid-save, pull the network during activation, put the PC to sleep during an update.
- **Abuse inputs**: paste 10 MB into a field, emoji and RTL text, drag in a huge file.
- **Change the environment while it runs**: unplug a monitor, change DPI, switch user, start a game, turn on Focus Assist / Do Not Disturb.
- **Be a new user**: skip onboarding, press Escape everywhere, use only the keyboard.
- **Be an exploiter (Roblox, web)**: fire remotes with nonsense values, double-click purchase buttons, open two tabs and act in both.
- **Be impatient**: click everything twice, quickly; cancel halfway.

### Record results

Keep a `qa/` folder in the repo with one Markdown file per release: the checklist ticked off, the charter notes, and the bugs found. Over time, this shows which areas break most often, and those areas deserve more automated tests ([[Solo Developer Testing Strategy]]).

`qa/2.4.0.md` template:

Not run — check before use.
```markdown
# QA 2.4.0 — rc.1 — 2026-11-28

## Builds tested
- Installer: MyUtility-2.4.0-rc.1-x64.exe (signed, SHA-256: <hash>)
- Machines: VM win11-std-user (24H2), daily PC (RTX, 2 monitors 100/150%)

## Smoke checklist
- [x] Fresh install ...
- [ ] Upgrade from 2.2.4 — FAILED, see BUG-240

## Charters
- Hotkeys after sleep/RDP — 45 min — 2 bugs (BUG-231, BUG-232)

## Decision
- [ ] Ship   [x] Fix and re-test BUG-231, BUG-240, then rc.2
```

### Release-candidate loop

1. Tag `x.y.z-rc.1`, build exactly like a release (signed).
2. Smoke checklist + charters. Beta testers get the RC.
3. Any S1/S2 → fix → `rc.2` → re-run the checklist sections that the fix touched, plus install/upgrade.
4. When an RC passes, **ship that exact binary** (rename the version only if your pipeline rebuilds; better, promote the same artefact).

## Beta channels for the other product types

| Product | Beta channel | Watch out for |
|---|---|---|
| iOS app | TestFlight: internal testers (team members) get builds straight away; external testers need a beta review of the first build of a version; builds expire after 90 days | External groups can be joined by public link; keep the link out of public channels if the beta isn't ready for strangers |
| Android app | Google Play testing tracks: internal (small group, fast), closed (email lists or Google Groups), open (anyone can join from the listing) | New personal developer accounts must run a closed test with a minimum number of testers opted in for a continuous period before production access (12 testers for 14 days per Google's policy as last read, **unverified** for 2026-12) |
| Expo app | EAS Update channels (`preview`, `production`) for JS-only changes, plus store tracks for native changes | An OTA update must match the native runtime version; test the update on the exact store build |
| Discord bot | A **separate bot application** ("MyBot Beta") with its own token, invited only to a test guild and a few opt-in community guilds; register commands **per guild** while iterating (guild commands update immediately, global ones are slower to propagate) | Never point the beta bot at the production database; give it its own schema or database |
| Browser extension | Chrome Web Store: a separate unlisted or private "beta" listing, or the trusted-testers visibility option; Firefox: a self-distributed signed beta (**unverified** current options per store) | Extension IDs differ per listing, so native messaging hosts and OAuth redirect URIs need both IDs |
| Unity / Godot game on Steam | Steam beta branches (password-protected or public opt-in) | Save format: the beta must not write saves the stable branch can't read |
| itch.io game | Separate channel or a hidden "beta" upload, butler `--userversion` | Testers on the itch app update automatically; others need a reminder |
| CLI tool | Prerelease versions (`2.0.0-beta.1`) on npm (`--tag beta`), PyPI (pre-releases are skipped by `pip` unless `--pre`), NuGet (`-beta` suffix), or a `beta` Homebrew/winget manifest | `npm publish` without `--tag` moves `latest` to the beta; always pass the tag |
| Web app / SaaS | Feature flags for beta accounts on production, or a staging URL with its own database | Flags must default to **off** when the flag service is unreachable |

## Crash and error reporting during a beta

A beta without crash reporting relies on testers noticing and bothering to report. Turn reporting on for beta builds (opt-in where the law or your privacy policy needs it, see [[Analytics Crash Reporting and Experiments]]), tag every event with the channel and version, and make the crash numbers part of the exit criteria.

Not run — check before use.
```ts
// Node / Discord bot — @sentry/node (11.x on npm as of 2026-12-01)
import * as Sentry from "@sentry/node";

Sentry.init({
  dsn: process.env.SENTRY_DSN,                       // from the environment, never committed
  release: `mybot@${process.env.APP_VERSION}`,       // same string as the git tag
  environment: process.env.APP_CHANNEL ?? "beta",    // "beta" | "production"
  sendDefaultPii: false,
  beforeSend(event) {
    delete event.user?.ip_address;                    // keep beta telemetry minimal
    return event;
  },
});

process.on("unhandledRejection", (err) => Sentry.captureException(err));
```

What to read from the dashboard each beta week:

| Signal | Meaning | Exit criterion example |
|---|---|---|
| Crash-free sessions (or users) per release | How often the app dies | At or above the stable release's rate, and no single crash group affecting more than a few percent of beta users |
| New issue groups since the last beta build | Regressions | Every new group triaged (fixed, accepted with a reason, or not reproducible) |
| Errors per command / screen | Where it breaks | No top-10 error group in the release's changed code |
| Release adoption | Whether testers updated | Most active testers on the newest beta build before judging it |

Upload symbols or source maps for every beta build (PDBs for .NET, dSYMs for iOS, ProGuard/R8 mapping for Android, source maps for web and Electron), or stack traces will be unreadable. Details per stack: [[Desktop Testing Crash Reporting and CI]] and [[Bug Triage Repro and Crash Dumps]].

## Making an AI-run QA pass trustworthy

An AI agent with browser, Studio or device tools can run parts of the smoke checklist. Treat its pass as a tester's pass: each checklist line needs evidence.

- **Each line gets an artefact:** a screenshot path, a log excerpt, a Playwright trace, a Studio console capture, or the exact command and its output.
- **"Could not check" is an allowed answer.** Lines that need real hardware, a screen reader by ear, a payment with real money, or a human judgement of feel stay with a human and are marked as such.
- **The agent doesn't fix during the pass.** Findings go into the QA log first; fixes come in a separate change with a regression test, then the affected lines are re-run.
- **Same build:** record the build ID or commit SHA at the top of the log and confirm the running app reports it.

Not run — check before use.
```markdown
| # | Check | Result | Evidence | By |
|---|---|---|---|---|
| 1 | Fresh install on clean VM, app starts | Pass | qa/2.4.0-rc.1/01-install.png | agent |
| 2 | Settings survive restart | Pass | qa/2.4.0-rc.1/02-settings.log | agent |
| 3 | Narrator reads the tray menu | Not checked (needs listening) | — | human |
| 4 | Purchase with a real card | Not checked (real money) | — | human |
```

## Decision guide

| Situation | Do |
|---|---|
| Small bug-fix release | Smoke checklist only |
| New feature | Beta with a focused ask + one charter on the feature |
| Risky change (storage, updater, licensing, DataStore schema) | Beta + two charters + upgrade from several old versions |
| Fix for one user's bug | Send that user a beta build; ask them to confirm |
| Roblox update with new purchases or data fields | Test place with testers before publishing |

## Worked example

**Target: a two-week public beta of a balance update for an indie roguelike on Steam.** The update reworks the upgrade economy and adds a new save field for "meta unlocks". Risks: the economy is boring or broken at higher difficulty, old saves fail to load, and players who opt out of the beta lose progress.

**Step 1 — the channel.** Steamworks lets you publish a build to a named **beta branch** (optionally password-protected) that players opt into from the game's Properties → Betas; the default branch stays on stable. (Exact Steamworks UI labels change; **unverified** for 2026-11.) itch.io players get a separate `beta` channel through the butler tool. Both builds identify themselves on the title screen: `v0.9.0-beta.2 (BETA)`.

**Step 2 — make leaving safe.** The beta writes saves with `version: 4`; stable reads up to `version: 3`. Two options, decided before the beta starts:
- the beta writes to a separate save slot (`save_beta.json`) and imports the stable save on first launch, or
- stable 0.8.x gets a small patch first that can read v4 and ignore unknown fields.
The worked example picks the separate slot — simplest, and it's tested by the save-fixture tests in [[Testing in Game Engines]].

**Step 3 — one focused ask, posted on the Steam community hub and Discord:**

Not run — check before use.
```text
Beta 0.9.0-beta.2 is on the "balance-beta" branch (Properties → Betas).

What changed: upgrade costs rebalanced; new meta-unlock tree.
What I need (20–30 min):
  1. Play two runs on Hard or higher. Did any build feel unbeatable or useless by floor 5?
  2. Did your old save import? (Title screen says "Imported from 0.8")
Report in #beta-balance: difficulty, floor reached, the build you used, and a screenshot of the end screen.
Known issues: tooltip overlaps on 4:3 screens.
Leaving the beta: switch back to "None"; your 0.8 save is untouched.
```

**Step 4 — measure, don't just read.** The beta build records an opt-in, anonymous end-of-run summary (difficulty, floor, cause of death, top three upgrades) — disclosed in the beta notes and the privacy policy ([[Analytics Crash Reporting and Experiments]]). After a week: if 70% of Hard runs that took upgrade X reach floor 8 and every other build stalls at floor 4, X is overtuned. Players' comments say *why*; the numbers say *how much*.

**Step 5 — an exploratory charter by you, the developer, on the riskiest change:**

Not run — check before use.
```text
CHARTER:  Explore save import from 0.6, 0.7 and 0.8 saves to discover lost unlocks or crashes.
SETUP:    0.9.0-beta.2, fixture saves from test/fixtures/saves, Steam Deck + Windows PC
TIMEBOX:  40 min
NOTES:    0.8 save → imported, 12 unlocks ✓
          0.6 save (pre-unlock tree) → imported but "best floor" shows 0 ✗ → BUG-88
          Deck: import prompt needs touch/controller focus ✗ → BUG-89
RESULT:   2 bugs; add 0.6 fixture to automated tests.
```

**Step 6 — exit criteria for promoting the beta:** no S1/S2 open in saves or economy; crash-free sessions at least as good as 0.8.x (Steam's crash reports or your own crash reporter); at least 15 testers confirmed their save imported; the end-of-run data shows no single build dominating Hard; switching back to stable confirmed by two testers.

**Step 7 — close the loop.** Patch notes credit the beta: "Upgrade X nerfed (thanks to everyone on balance-beta — 1,200 runs reported)". Players who see their feedback land join the next beta.

The same shape works for other products: a SaaS uses a staging URL or feature flag instead of a branch; a Discord bot runs a second "beta" bot account in a test server; a Roblox game uses a separate test place ([[Testing Roblox Games]]); a mobile app uses TestFlight and Play internal testing tracks ([[Testing Mobile Companion Apps]]).

### Second worked example: a two-week beta for a Discord bot's economy rework

**Target:** a community bot is replacing its flat daily reward with streaks and a shop. Risks: economy exploits (double claims, negative balances), a migration that resets balances, and commands that time out under load.

1. **Setup.** A separate "Beta" bot application with its own token and database copy (balances copied from production, then anonymised: user IDs kept, nothing else personal), invited to the bot's own test guild and three opt-in community guilds. Commands registered per guild so changes appear immediately. Sentry environment `beta`.
2. **The ask (one focused task).** "For two weeks, use `/daily`, `/shop` and `/give` as you normally would. Try to end up with more coins than you should. Report with `/feedback` or in #beta-bugs." A known-issues list and "how to leave" (just stop using the beta bot) are pinned.
3. **Automated guard while it runs.** A nightly job compares the sum of all balances with the sum of logged transactions and alerts on any difference (an invariant check, the production cousin of a property test, see [[Property-Based Testing and Fuzzing]]).
4. **Week 1 findings.** Testers find that `/give` to yourself works and that two `/daily` clicks within 100 ms both pay. Both get regression tests (the atomic claim from [[Solo Developer Testing Strategy]]); the beta bot is redeployed; the testers who found them get a role.
5. **Exit criteria.** Zero open exploit reports, the balance invariant held for 7 nights, no new Sentry issue groups for 5 days, p95 interaction response time under 1 second during the busiest hour ([[Load and Soak Testing for Backends]]), and a dry run of the production migration on a fresh copy produced identical balances.
6. **Ship.** Migration runs, production bot switches over, the beta bot is kept for the next rework.

See [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]] for the bot itself and [[Discord Bot Monetisation and Growth]] for economy design.

## Pitfalls

- **Unsigned betas.** Train testers to ignore SmartScreen. Fix: sign everything.
- **One-way migrations in a beta.** Testers can't go back. Fix: no destructive migrations in betas, or block downgrade with a clear message.
- **"Any thoughts?" asks.** Vague feedback. Fix: one focused task per beta.
- **Testing only on your dev PC as admin.** Misses permission and DPI bugs. Fix: clean VM, standard user.
- **Roblox test place sharing live DataStores.** Tests corrupt real progress. Fix: separate place/keys.
- **No QA log.** Same bugs, every release. Fix: `qa/<version>.md`.
- **Shipping a rebuilt binary instead of the tested RC.** Fix: promote the tested artefact.

- **Beta bot or staging app pointed at the production database.** One bad migration hits real users. Fix: separate database per channel, always.
- **No symbols or source maps for beta builds.** Crash reports are unreadable exactly when you need them. Fix: upload them in the build job.
- **`npm publish` of a beta without `--tag beta`.** Every user gets the beta. Fix: always pass the tag; test with `npm view <pkg> dist-tags`.
- **Accepting an AI QA pass with no evidence per line.** Fix: artefact per line, and "not checked" lines handed to a human.

### Common AI mistakes

| Mistake | Fix |
|---|---|
| Writing a beta announcement with five asks | One focused task per beta |
| Marking manual checks as passed after reading the code | Only running the app counts; otherwise "not checked" |
| Fixing bugs mid-QA-pass and continuing the same pass | Log, fix separately, re-run affected lines on the new build |
| Suggesting a public beta link in a busy community | Small, chosen group first; public later |

## Checklist

- [ ] Beta channel separate from stable; beta builds signed and labelled
- [ ] Tester list with hardware info
- [ ] Focused ask and known issues in every beta announcement
- [ ] Exit criteria met before promoting a beta
- [ ] Smoke checklist run on a clean VM as a standard user
- [ ] At least one exploratory charter on the riskiest change
- [ ] QA log committed for this version

- [ ] Crash reporting on for beta builds, tagged with channel and version; symbols/source maps uploaded
- [ ] Beta uses its own database / bot application / listing, never production data stores
- [ ] Every QA-log line has evidence or is marked "not checked" with who will check it

### What great looks like

- Each beta has one question, a named group of 10–30 testers, a start and end date, and exit criteria written before it starts.
- Crash-free rate and new issue groups are read weekly; every new group is triaged.
- The release ships the exact artefact that passed the RC smoke checklist, and the QA log links to it.
- Testers hear back: what was fixed, and credit for what they found.

## FAQ

**How many beta testers do I need?** 10–30 active testers is enough for most indie products; more than you can read is wasted feedback.

**Where do I find testers?** Paying users who've emailed you, your Discord or community, people who reported bugs, and — for accessibility — screen-reader and keyboard-only users you pay or give a licence to.

**How do I distribute a beta?** Store package flights or a beta update channel for desktop apps, Steam beta branches or itch channels for games, TestFlight / Play testing tracks for mobile, staging URLs or feature flags for web apps, a test place for Roblox.

**How do I stop a beta damaging users' data?** No one-way migrations: use a separate save/data slot, or make stable able to read the beta's format first. Test switching back.

**What should a beta announcement ask?** One focused task with steps and a time estimate, how to report, known issues and how to leave the beta.

**Is manual QA still needed if I have good automated tests?** Yes: a fixed 30–45 minute smoke checklist plus a timeboxed exploratory charter on the riskiest change, every release.

**What's an exploratory charter?** A 30–60 minute mission ("explore X with Y to discover Z") with notes, bugs and questions recorded — not random clicking.

**Should I ship the RC binary or rebuild?** Ship the exact tested artefact; promote it rather than rebuilding.

**How do I use beta telemetry ethically?** Opt-in, anonymous, disclosed in the beta notes and privacy policy, and limited to what answers the beta's question.

**How do I beta-test a Discord bot?** A separate bot application with its own token and database, invited to a test guild and a few opt-in guilds, with commands registered per guild while iterating.

**What crash numbers should block a release?** Compare with the current stable release: if the beta's crash-free rate is lower, or a new crash group hits more than a few percent of beta users, it isn't ready.

**Can an AI agent do the manual QA pass?** Parts of it, if every line it marks has an artefact (screenshot, log, trace) and lines that need ears, real hardware or real money stay with a human.

**How do mobile betas differ?** TestFlight external builds need a beta review and expire after 90 days; Google Play has internal, closed and open tracks, and new personal accounts have a closed-testing requirement before production.

## Unverified / changes fast

- Current Partner Center package-flight UI and minimum Windows build (docs date from the UWP era).
- Velopack channel API.
- Roblox test-place and private-server options change; check the Creator Hub before planning a Roblox beta.
- Steamworks beta-branch UI labels and itch.io butler channel behaviour (worked example, from knowledge).

- Google Play's closed-testing requirement for new personal accounts (12 testers for 14 days as last read); TestFlight limits and 90-day expiry; Chrome Web Store and Firefox beta distribution options.
- `@sentry/node` 11.21.0 was the latest on npm on 2026-12-01; `Sentry.init` option names may differ by major.

## Real-world references

- [[Release Readiness Checklist - Any App]] and [[Definition of Done Checklists per App Type]] — what must be true before an RC goes to testers.
- [[Template - GitHub Actions Release Pipeline for a Windows App]] — building signed beta and RC artefacts the same way as releases.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — releases that a beta or smoke pass would have caught.
- [[Platform Policies and Guidelines Directory]] — store testing-track and flight policies.
- Steamworks documentation (branches) — https://partner.steamgames.com/doc/store/application/branches
- itch.io butler — https://itch.io/docs/butler/
- TestFlight — https://developer.apple.com/testflight/

## Sources

- https://learn.microsoft.com/windows/uwp/publish/package-flights — flights, automatic updates, relaxed WACK checks
- https://learn.microsoft.com/cs-cz/windows/apps/publish/package-flights
- https://learn.microsoft.com/en-us/windows/uwp/monetize/manage-flight-submissions — API vs Partner Center
- https://msdn.microsoft.com/en-us/library/Mt185377
- https://blogs.windows.com/windowsdeveloper/2016/05/16/package-flighting-dev-center-tip-2/

- https://registry.npmjs.org/@sentry/node — 11.21.0 latest (checked 2026-12-01)
- https://developer.apple.com/testflight/ — internal/external testers, beta review, 90-day builds (from memory, not re-fetched 2026-12-01)
- https://support.google.com/googleplay/android-developer/answer/9845334 — testing tracks; closed-testing requirement for new personal accounts (from memory, not re-fetched 2026-12-01)
- https://discord.com/developers/docs/interactions/application-commands — guild vs global command registration (from memory, not re-fetched 2026-12-01)
- https://docs.npmjs.com/cli/commands/npm-publish — `--tag` (from memory, not re-fetched 2026-12-01)

## Related

- [[Testing & Quality MOC]] · [[Desktop App Release Checklist]] · [[Desktop Testing Crash Reporting and CI]]
- [[Bug Triage Repro and Crash Dumps]] · [[Accessibility Testing for Windows Apps]]
- [[Auto-Update Options]] · [[Code Signing and SmartScreen]] · [[Configuration and Feature Flags]]
- [[Testing Roblox Games]] · [[End-to-End Web Testing with Playwright]] · [[User Feedback Loops and Building in Public]]

- [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]] · [[Analytics Crash Reporting and Experiments]] · [[Mobile Companion Apps Build Guide]] · [[Release Readiness Checklist - Any App]]
