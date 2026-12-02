---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [software, process, shipping]
source: claude-chat
cssclasses: [sec-product]
type: checklist
summary: "How a solo dev defines done, gets through the last 20%, ships, runs the first 72 hours after release, puts a product into maintenance, and decides when to pause, hand over or kill a project — with platform-specific last-20% lists, a ship checklist, kill criteria, a sunset notice and a post-mortem template."
use-when: ["a project is stuck at 'basically finished'", "preparing a first or next release", "deciding whether to continue, pause or kill a project", "moving a product into maintenance mode", "shutting down an app and telling users"]
level: beginner
---

# Finishing, Shipping and Killing Projects

> [!summary] TL;DR
> - Define **done at three levels** — card, release, project — before you start.
> - Put the **last 20%** (installer, signing, first run, store page, error handling, privacy policy) on the board **on day one**.
> - **Ship small and early**: a `0.1.0` to five testers beats a perfect `1.0` that never leaves your machine.
> - Keep **72 hours free after every release** to fix what breaks.
> - **Kill on purpose** with written kill criteria and a post-mortem. Drifting — neither working nor letting go — is the real failure.

## Use this note when
- You're "almost done" and have been for weeks.
- A release is coming and you want a checklist.
- You're wondering whether to keep going.

Read something else if: launch marketing (timeline, channels, budget) → [[Launch Plan Template]]; desktop-specific release steps → [[Desktop App Release Checklist]]; version numbers and notes → [[Versioning, Changelogs and Release Notes]]; scope cutting → [[MVP Scoping and Estimation]].

## 1. Define "done" before you start

Three levels of done, each with its own checklist:

| Level | Meaning |
|---|---|
| **Card done** | Meets its acceptance criterion and is merged |
| **Release done** | A version you'd be happy for a stranger to install |
| **Project done** | You've reached the goal in the spec's success metric — or you've deliberately stopped |

### Card "definition of done"
- [ ] Acceptance criterion from the card/spec passes
- [ ] Ran it myself (not just the AI saying so)
- [ ] No new warnings/errors in the console/log
- [ ] Changelog "Unreleased" line added ([[Versioning, Changelogs and Release Notes]])
- [ ] Docs/help updated if user-visible ([[Documentation for Solo Products]])

## 2. The "last 20%" list

These are what stall solo projects at "basically finished". Put them on the board **at the start**, not the end.

**All products:**
- First-run experience and empty states ([[First-Time User Experience]])
- Error handling for no network, missing files, bad input
- Icon, name, screenshots, store or itch.io page ([[Naming Your App and Brand Basics]])
- Privacy policy, licence file, credits ([[Legal and Ops for Indie Software]])
- Crash reporting / basic logs ([[Analytics Crash Reporting and Experiments]])
- Feedback link and support email ([[User Feedback Loops and Building in Public]])

**Desktop apps:**
- Installer / packaging / code signing ([[Packaging and Installers]], [[Code Signing and SmartScreen]])
- Settings that persist; uninstall that cleans up
- Auto-update path ([[Auto-Update Options]])
- Antivirus false-positive check ([[Antivirus False Positives]])
- Start with Windows, tray behaviour, single instance ([[Tray Startup Single Instance and Hotkeys]])

**Websites / web apps:**
- Domain, HTTPS, favicon, social preview image
- 404 page, mobile layout, basic SEO title/description
- Backups and uptime check ([[Backups and Disaster Recovery]])

**Games (any engine):**
- Pause menu, settings (audio, controls, resolution), save/load, a clear ending or loop
- Controller/touch support you promised
- Performance on the lowest target device ([[Performance and Profiling in Engines]])

**Roblox games:**
- Data saving tested with leave/rejoin and server shutdown ([[DataStores, Session Locking and ProfileStore]])
- Remotes validated server-side ([[Client-Server Architecture and Remote Security]])
- Mobile UI and safe areas, thumbnail and icon, experience questionnaire/maturity settings, monetisation within policy ([[Monetisation Policy, Safety and Age Rules]])

## 3. Shipping checklist (release done)

```markdown
## Ship checklist — <product> <version>
### Build
- [ ] Built from a tagged commit on a clean checkout
- [ ] Version + build number bumped
- [ ] Tested on a clean machine / fresh user profile / lowest supported OS or device
- [ ] Fresh install, upgrade from previous version, and uninstall all tested
- [ ] No debug flags, test keys, or secrets in the build
### Product
- [ ] Core job works end to end (spec §4 stories)
- [ ] All Must items done; Shoulds/Coulds dropped deliberately, not forgotten
- [ ] First run makes sense without you explaining it (test on 1 person)
### Words
- [ ] Release notes + changelog
- [ ] README / store page / help updated
- [ ] Feedback channel live
### Safety net
- [ ] Previous version's build archived (rollback path)
- [ ] Known issues written down
- [ ] You have time in the next 72 h to respond to bugs
```

**Ship small and early.** A `0.1.0` to five testers beats a perfect `1.0` that never leaves your machine. Use the [[Launch Plan Template]] for the public `1.0` launch.

### Release rings (ship to small groups first)

| Ring | Who | How long |
|---|---|---|
| 0 | You, on your own machine daily | 2–3 days |
| 1 | 3–10 testers (friends, Discord beta role) | 1 week ([[Beta Testing and Manual QA]]) |
| 2 | Early-access / beta channel | 1–2 weeks |
| 3 | Everyone | — |

## 4. The first 72 hours after a release

```markdown
## Release watch — <version> — <date>
Day 0: post release notes; watch crash reports and #bugs twice
Day 1: reply to every report; hotfix P0s (data loss, crash on start)
Day 2: patch release if needed (x.y.z+1); thank reporters
Day 3: write 3 lines in the project note: what broke, why, what to add to the checklist
```

Hotfix rule: **fix forward with a PATCH**, don't edit the released build. If the fix is risky, roll back (re-publish the previous version) first.

## 5. Getting unstuck at 90%

When a project stalls near the end:
1. **List what's left** — every item, however small. The list is usually shorter than the dread.
2. **Cut half of it** using [[MVP Scoping and Estimation]] questions (manual? fixed? later?).
3. **Set a ship date 2–3 weeks out** and tell someone.
4. **Do the most boring item first** in your best block.
5. **Ship to a tiny audience first** (friends, a Discord, itch.io "early access").
6. **Lower the bar to "shippable", not "perfect"**: would a stranger get value today? Then ship.

## 6. Maintenance mode

Not every product needs new features. Maintenance mode is a deliberate state:

```markdown
## Maintenance mode — <product> — from <date>
Promise to users: security and crash fixes, compatibility with new OS/driver versions
Not promised: new features
Time budget: 1 session / 2 weeks
Review: quarterly — continue maintenance / sunset
```

Tell users in the README and roadmap ("Maintained, not actively developed").

## 7. Killing projects (on purpose)

Stopping is a legitimate outcome. Killing a project frees your limited hours for a better one. The problem is *drifting* — neither working on it nor letting go.

### Kill criteria (decide them in the spec, check monthly)
- The appetite ran out twice and the remaining work isn't shrinking (Shape Up's "circuit breaker" idea — see [[MVP Scoping and Estimation]]).
- Validation failed: no pre-orders / waitlist below your pass mark ([[Validating App Ideas]]).
- After release, usage or sales are below your success metric for 2–3 months *and* you've tried at least one fix (message, price, audience).
- You dread it for a month+ and the reason is the project, not life ([[Focus, Time and Burnout for Part-Time Devs]]).
- A platform change makes it impossible or pointless (an API removed, an anti-cheat policy, a store rule).

### Kill / pause / continue decision

| Still use it yourself? | Users or sales? | Still curious? | Decision |
|---|---|---|---|
| Yes | Yes | Yes | **Continue** |
| Yes | No | — | **Keep as a personal tool**; stop marketing it |
| No | Yes | No | **Maintenance mode** or hand over / open-source it |
| No | No | No | **Kill** — write the post-mortem |
| — | — | Yes, but no time | **Pause** with a date |

**Sunk cost check:** "If I hadn't spent any time on this yet, would I start it today?" If no, the hours already spent are not a reason to continue.

### A good kill (1–2 hours)
- [ ] Write a short post-mortem (template below).
- [ ] Archive the repo; mark the board and spec `status: killed`.
- [ ] Tell users/testers honestly; offer refunds if anyone paid for future work ([[Customer Support and Refunds Playbook]]).
- [ ] Optionally open-source it ([[Open Source, Closed Source and Licences]]) or release the source as-is.
- [ ] Harvest reusable code, assets and lessons into a "parts bin" note.
- [ ] Move salvageable features to [[Feature Ideas Bank]].
- [ ] If there's a server, keep it running for a stated notice period or ship a final offline build.

### Sunset notice template

```markdown
## <Product> is shutting down on <date>
Thank you to everyone who used <product>. I've decided to stop development because <honest one-line reason>.
- The current version keeps working offline / until <date>.
- Export your data: <how>.
- Paid for <future feature or subscription>? You'll get <refund / prorated refund> by <date>.
- The source is now available at <link> under <licence> (if applicable).
Questions: <email>
```

### Post-mortem template

```markdown
## Post-mortem — <project>
- Started / stopped: 
- Hours spent (approx.): 
- Goal in the spec: 
- What happened: 
- What worked: 
- What I'd do differently (top 3): 
- Reusable parts: 
- Would I revisit? Under what conditions?
```

## 8. How long the last 20% really takes

Rough first-time hours for one person, from indie experience (treat as **unverified** planning numbers; the second time is roughly half). Add them to the estimate on day one.

| Item | Desktop utility | Web app | Roblox game |
|---|---|---|---|
| Installer / packaging | 4–10 h (MSIX or Inno Setup, first time) | — | — |
| Code signing set-up | 2–6 h plus vendor wait (identity checks can take days) | — | — |
| Auto-update | 4–8 h | — (deploys) | — (live updates) |
| First-run / empty states | 3–6 h | 3–6 h | 4–8 h (tutorial) |
| Error handling pass | 4–8 h | 4–8 h | 3–6 h |
| Store/landing page, screenshots, icon | 4–8 h | 4–8 h | 3–6 h (icon, thumbnails) |
| Privacy policy, licence, credits | 1–3 h | 2–4 h (cookies, terms) | 1 h |
| Data save testing | 2 h | 2–4 h (backups) | 4–8 h (leave/rejoin, shutdown) |
| Clean-machine / device testing | 2–4 h | 2–4 h (browsers, phone) | 2–4 h (phone, console, low-end) |
| **Typical total** | **26–55 h** | **19–42 h** | **20–41 h** |

If your MVP estimate is 60 hours and the last 20% isn't in it, the real project is 90–110 hours. That gap is why projects sit at "basically finished".

## 9. Rollback runbook

Write this before the first release, not during an incident.

```markdown
## Rollback — <product>
Trigger: crash on start, data loss, or >5% of new installs failing within 24 h
1. Stop the bleeding: pull the bad version from the download page / store, or
   set the update feed back to <previous version>.
2. Re-publish the previous signed build (archived at <path>). Never rebuild it.
3. Post in #announcements + status note on the download page:
   "1.2.0 had a bug that <effect>. I've rolled back to 1.1.3 while I fix it."
4. If data could be damaged: tell users how to restore (backup folder <path>).
5. Fix forward as 1.2.1; ship through ring 1 (testers) first.
6. Add the cause to the ship checklist so it can't repeat.
```

Roblox: there is no "previous build" button for live servers in the same way — keep the previous place version and use Studio's version history to republish, then shut down servers so players rejoin on the restored version. Test DataStore compatibility both ways before any rollback ([[DataStores, Session Locking and ProfileStore]]).

## 10. Handing a project over

When users still want it but you don't, hand over instead of killing.

| Option | Good when | Watch out for |
|---|---|---|
| Open-source it | Others can build it; no server | Pick a licence; remove secrets from history first |
| Transfer to a maintainer | A keen user or contributor exists | Transfer the name/domain only after a trial period |
| Sell it | It has revenue or users | Small-app marketplaces (Acquire.com, Flippa) exist; prices are low for tiny apps — **unverified** typical multiples |
| Merge into another product | Same audience as your main app | Migrate licences and data carefully |

Handover note template:

```markdown
## Handover — <product> to <person> — <date>
- Repo, domain, store accounts, signing cert: <what transfers, when>
- Build and release steps: docs/RELEASING.md
- Known issues: docs/KNOWN-ISSUES.md
- Users told on: <date>, via <channel>
- I stay available for questions until: <date>
```

## 11. What great looks like (shipped, not just working)

"Working" means the happy path runs on your machine. "Shipped well" means a stranger installs it, succeeds at the core job, hits an error and recovers, updates it, and could leave without losing data. Check each line on a clean machine or account, not your dev setup.

| Area | Quality bar |
|---|---|
| First run | Core job reachable in under 2 minutes with no docs; empty states say what to do next |
| Errors | Every error message says what happened and what to do, in plain words; no stack traces shown to users |
| Data safety | Nothing the user made can be lost by a crash, update or uninstall-reinstall; export exists |
| Performance | Starts and responds within the numbers in the spec on min-spec hardware |
| Accessibility | Keyboard reachable, readable contrast, text scales ([[Accessibility as a Product Requirement]]) |
| Trust | Signed installer/package, privacy text matches real behaviour, no surprise network calls |
| Updates | Upgrade from the previous version tested with real old data; rollback plan written |
| Leaving | Uninstall removes what it installed (and says what it keeps); account deletion works where accounts exist |
| Support | A visible way to get help; you can find a user's issue from their report (version, logs) |
| Words | Store page, README and release notes describe what exists today — nothing promised |

## 12. The polish pass (one session before every 1.0)

Run through the app as a new user with a timer and a notepad. Fix anything that takes under 15 minutes on the spot; card the rest.

- [ ] Every screen has a sensible empty, loading and error state ([[Component State Matrix]]).
- [ ] Copy pass: same word for the same thing everywhere; buttons say what they do ("Save habit", not "OK").
- [ ] Keyboard pass: Tab order, Enter/Escape do the obvious thing, focus is visible.
- [ ] Window/screen pass: smallest supported size, 200% scaling or large text, dark and light theme.
- [ ] Timing pass: anything over 300 ms shows feedback; nothing blocks the UI thread.
- [ ] Settings pass: every setting has a sane default and survives restart.
- [ ] Sound/feel pass for games: feedback on every player action ([[Game Feel and Juice]]).
- [ ] "What would embarrass me in a review?" list — fix the top three.

See [[Delight and Polish Details]] and [[UI Review Checklist]] for deeper lists.

## 13. Ship-checklist additions by product type

Add these to the generic ship checklist above.

| Product | Extra ship checks |
|---|---|
| Desktop app | Signed installer and binaries; SmartScreen behaviour on a clean VM; auto-update from previous version; antivirus false-positive check ([[Desktop App Release Checklist]], [[Antivirus False Positives]]) |
| Mobile app | Store review guidelines re-read; privacy labels match the SDKs actually included; permission prompts at the moment of need; tested on smallest supported screen ([[Shipping to the App Stores]]) |
| Web app / SaaS | Backups restored once for real; rate limits on auth; error tracking; legal pages; status page or contact ([[Backups and Disaster Recovery]]) |
| Discord bot | Minimum permissions in the invite link; behaviour when a permission is missing; slash commands registered globally; privacy policy and terms URLs; hosting restarts on crash ([[Discord Bot Security, Permissions and Abuse Prevention]]) |
| Browser extension | Only the permissions listed in the spec; store listing privacy fields; works after browser restart and service-worker sleep ([[Browser Extensions Build Guide]]) |
| CLI | `--help` and `--version`; exit codes documented; release binaries for each target with checksums; install instructions tested from scratch ([[CLI Tools Build Guide]]) |
| Roblox game | 20 leave/rejoin save tests + BindToClose; server validates every remote; mobile UI on a small phone; maturity/content settings; products tested in Studio ([[Testing Roblox Games]]) |
| Indie game | Settings menu (resolution, volume, controls); save/load across versions; controller support if advertised; store page assets ([[Save Systems and Settings Menus]], [[Publishing Indie Games]]) |

## 14. Release prep with an AI agent

Agents are good at the clerical half of a release. Keep the judgement half (go/no-go, what to cut, what to say) yourself.

```text
We are preparing <product> <version>. Do these in order and stop after each for my OK:
1. Drift check: compare docs/SPEC.md acceptance criteria with tests and code; table of
   AC id → test → passing? List behaviour with no AC.
2. Run the full verify command and paste the summary.
3. Bump the version in the single source of truth only; show the diff.
4. Move CHANGELOG [Unreleased] to [<version>] - <date>; check every line matches a merged change.
5. Draft user-facing release notes from those CHANGELOG lines only (max 6 bullets).
6. Walk docs/SMOKE.md with UI automation where possible; list steps you could not automate.
Do not tag, publish, push or upload anything.
```

Then do the human parts: run the manual smoke steps on a real device, read the release notes aloud, decide go/no-go, publish. Commit and tag conventions: [[Git Conventions and Templates]], [[Versioning, Changelogs and Release Notes]].

## 15. Common AI mistakes at ship time

| Mistake | Prevention |
|---|---|
| Declares "ready to ship" from passing unit tests alone | Require the G3 gate list ([[Roadmaps and Release Planning]]) with evidence per line |
| Release notes mention features that aren't merged | Notes generated only from CHANGELOG lines; you check each |
| Bumps the version in three places inconsistently | One source of truth for the version; agent edits only that |
| "Fixes" a failing check by disabling it in CI | CLAUDE.md rule: never disable checks or skip tests; hook or branch protection |
| Publishes, tags or pushes on its own | Permissions deny publish commands; publishing is a human step |
| Writes a kill/sunset notice with promises you can't keep (refunds, dates) | You write money and date commitments; agent drafts wording only |

## Decision guide

| Situation | Do |
|---|---|
| "Basically done" for 3+ weeks | List what's left, cut half, set a date |
| Release tomorrow, no 72 h free | Move the release |
| Crash on start reported after release | Roll back or hotfix within 24 h |
| Users but you've lost interest | Maintenance mode or hand over |
| No users, no interest | Kill with a post-mortem |
| Users want it, you don't | Hand over (section 10) |
| Bad release, data at risk | Rollback runbook, then fix forward |

## Worked example

### A. Shipping InkShot 1.0 (a hypothetical screenshot-and-annotate tool; release done)

```markdown
## Ship checklist — InkShot 1.0.0
### Build
- [x] Built from tag v1.0.0 on a clean checkout (GitHub Actions)
- [x] Version 1.0.0, build 112
- [x] Tested: clean Windows 11 VM, Windows 10 22H2 laptop, 100% / 150% / 200% scaling, one pen tablet
- [x] Fresh install, upgrade from 0.9.2 beta, uninstall (settings folder kept on request)
- [x] No debug flags; licence server URL points at production
### Product
- [x] Stories 1–4 from the spec pass (capture to clipboard in under 1 s; arrow, text and blur tools)
- [x] Musts done; dropped: scrolling capture (moved to 1.1), GIF recording (1.2)
- [x] First run tested on one non-technical friend: took and shared a screenshot in 40 s
### Words
- [x] Release notes, changelog, store "What's new"
- [x] Website FAQ: SmartScreen, antivirus, Print Screen key conflicts, where files are saved
- [x] Discord #bugs and support email live
### Safety net
- [x] 0.9.2 signed installer archived; rollback runbook in docs/
- [x] Known issues: exclusive full-screen games capture as a black image on some systems
- [x] Release Tuesday 2026-12-01 19:00; Wed–Fri evenings kept free
```

**Release watch — 1.0.0 — 2026-12-01:**

| Day | What happened | Action |
|---|---|---|
| 0 | 140 downloads; 2 SmartScreen questions | Linked the FAQ |
| 1 | Crash on capture for users with a disconnected second monitor (3 reports) | Repro on own PC with HDMI unplugged; fixed null display handle |
| 2 | 1.0.1 shipped to Discord testers first, then everyone 6 h later | Thanked reporters by name |
| 3 | Post-release note: "Test with displays connected/disconnected" added to the ship checklist | — |

### B. Killing a Roblox prototype (project done, on purpose)

Kill criteria in the spec: "If D1 retention < 15% after two updates, or 40 h appetite runs out twice, stop."

```markdown
## Post-mortem — "Merge Mine Tycoon" (Roblox)
- Started / stopped: 2026-09-14 / 2026-11-23
- Hours spent: ~70 (appetite was 40 + 20 extension)
- Goal in the spec: D1 retention ≥ 20%, 200 CCU peak in month 1
- What happened: D1 was 11%, then 13% after a tutorial rework. Peak CCU 34.
  Sponsored ads (small budget) brought players who left in under 3 minutes.
- What worked: merge animation and sound feel; server-authoritative economy;
  ProfileStore setup reused from an earlier project.
- What I'd do differently: test the core loop with 10 players before building
  the tycoon layer; copy a trending loop instead of inventing one; ship in 2 weeks, not 10.
- Reusable parts: merge module, data layer, shop UI → "parts bin" note
- Would I revisit? Only as a feature inside a trending genre game.
```

Kill actions taken: place set to private with a goodbye message for the few regulars; no paid items still promised (all game passes delivered); code archived; merge module filed in the parts bin; lesson added to [[What to Build - Small Dev Takeaways]] as a personal note link.

### C. Shipping a CLI tool 1.0 (release done, different product type)

**imgshrink 1.0.0** (a hypothetical image-resizing CLI in Go), shipped 2026-12-12.

```markdown
## Ship checklist — imgshrink 1.0.0
### Build
- [x] `go vet ./... && go test ./...` green on Windows, macOS, Linux in CI
- [x] Release binaries for windows/amd64, windows/arm64, darwin/arm64, linux/amd64 + SHA-256 checksums
- [x] Binaries signed where the platform expects it (Windows Authenticode; macOS notarisation deferred — Won't for 1.0, README says so)
### Product
- [x] `imgshrink --help` lists every flag with an example; `--version` prints 1.0.0 + commit
- [x] Exit codes documented: 0 ok, 1 some files failed, 2 bad arguments
- [x] Never overwrites originals; `--dry-run` writes nothing (tests)
- [x] Ctrl+C leaves no partial files (temp + rename)
### Words
- [x] README quick start tested from a clean machine by copy-paste
- [x] CHANGELOG 1.0.0; release notes: 4 bullets
### Safety net
- [x] Previous 0.9 binary kept on the releases page
- [x] Issue template asks for OS, version and the exact command
```

**72-hour watch result:** one issue — HEIC files skipped silently on Windows. Fixed in 1.0.1 with a stderr message ("skipped: HEIC not supported, see #14") rather than adding HEIC support, which went to the roadmap's Next column.

## Pitfalls
- **Leaving packaging to the end.** It takes longer than you think, every time.
- **Releasing on a Friday night** before a busy week. Release when you have 72 hours.
- **"1.0 must be perfect".** It must be useful and stable, not complete.
- **Silent abandonment.** Users keep reporting bugs into the void; tell them.
- **Killing without harvesting.** Lose the reusable parts and lessons.

- **Testing the release on your dev machine only.** Your machine has every SDK, font and permission. Use a clean VM, a fresh browser profile, a new phone user or an alt account.
- **Polish forever.** The polish pass is one session with a list, not an open-ended phase. What's left goes on cards.
- **Letting the agent publish.** Publishing, tagging and store submissions stay human steps.

## Checklist
- [ ] Three levels of done written in the spec
- [ ] Last-20% items on the board from day one
- [ ] Ship checklist copied into the release card
- [ ] 72 hours blocked after release
- [ ] Kill criteria written in the spec and checked monthly
- [ ] Rollback runbook written and the previous build archived
- [ ] Last-20% hours added to the estimate

## FAQ

**When is a product "ready" to ship?**
When a stranger can install it, do the core job, and get help if it breaks — and you have 72 hours to respond. Missing features are fine; missing installers, crash handling and a support channel are not.

**Should I ship 1.0 or stay in 0.x for a while?**
Stay in 0.x (or a labelled beta) while the data format or core behaviour may still change. Call it 1.0 when you will support upgrades without breaking users' data ([[Versioning, Changelogs and Release Notes]]).

**What day and time should I release?**
Early in a week when you have the following evenings free; avoid Fridays and the night before a busy period. For Roblox, update before your audience's peak (after school in your players' main time zones, weekends) but not during it.

**How do I know it's time to kill rather than push through?**
Check the kill criteria you wrote in the spec, then the decision table above. If you wouldn't start it today knowing what you know, the hours already spent are not a reason to continue.

**Do I have to refund people when I kill a paid app?**
If they paid for something you're no longer delivering (a subscription, promised features, a server-backed service), refund or pro-rate. A one-time purchase that keeps working offline usually needs no refund, but say so clearly. See [[Customer Support and Refunds Playbook]] and [[Legal and Ops for Indie Software]].

**What's the minimum for maintenance mode on a desktop app?**
Keep it installing and running on current OS versions and drivers, fix crashes and security bugs, and renew the signing certificate. Budget one session every two weeks and review quarterly.

**How do I avoid the "90% done for weeks" trap next time?**
Put the last-20% items on the board on day one with their hours, ship 0.1 to five testers in the first month, and set a public ship date.

**How do I test on a "clean machine" cheaply?**
Windows Sandbox or a VM snapshot for desktop apps; a new browser profile for extensions and web apps; a second Roblox account and a private server for games; a fresh test server for Discord bots; a factory-reset or secondary user profile on Android for mobile.

**What's the minimum for a 0.1 release to testers?**
Installs cleanly, does the core job, doesn't lose data, and has a way to report problems. Signing, auto-update and store pages can wait for 0.5 if testers are told what to expect.

**Should I ship on a Friday?**
Only if your 72-hour watch window is free. Solo developers often ship on a day that's followed by two free days, whatever day that is.

## Unverified / changes fast
- Platform submission rules (Roblox questionnaire, store requirements) change; check current docs.
- Last-20% hour ranges are planning estimates, not measured benchmarks.
- Small-app marketplace availability and pricing for tiny products change; check before planning a sale.

- Product-type ship checks in section 13 summarise other vault notes; platform rules (store review, extension permissions, Discord policies, Roblox content settings) change — check the linked notes' verified dates.

## Real-world references
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — what bad releases look like and how teams recovered.
- [[Postmortems - Supply Chain and Update Failures]] — update and rollback failures to learn from.
- [[Indie Desktop App Case Studies]] — small apps that shipped, went into maintenance or were sold.
- [[Release Readiness Checklist - Any App]] — Build Kit release gate to paste into the ship card.
- [[Definition of Done Checklists per App Type]] — Build Kit "done" lists per platform.
- Shape Up, "Decide when to stop" — https://basecamp.com/shapeup/3.5-chapter-14 (scope hammering and shipping on time).
- Google SRE book, "Postmortem Culture" — https://sre.google/sre-book/postmortem-culture/ (blameless post-mortems).

## Sources
- https://basecamp.com/shapeup/3.7-conclusion — circuit breaker concept
- Checklists otherwise synthesised for this vault; no other web sources used.

## Related
- [[Running a Beta Programme End to End]] — closing a beta and moving testers to stable
- [[Launch Plan Template]] — marketing side of launch
- [[Desktop App Release Checklist]]
- [[Versioning, Changelogs and Release Notes]]
- [[Roadmaps and Release Planning]]
- [[Weekly and Monthly Review Template]] — monthly kill check
- [[Incident Management for Solo Products - Severity, Status Updates and Postmortems]] — when the 72-hour watch finds a real incident
- [[Selling Your App or Software Business - Valuation, Marketplaces and Handover]] — selling instead of killing
- [[Sunsetting a Single Feature - Deprecation Without Losing Users]] — removing one feature instead of the whole product
- [[Product & Process MOC]]

- [[Delight and Polish Details]] · [[UI Review Checklist]] — the polish pass in depth
- [[Testing Roblox Games]] · [[CLI Tools Build Guide]] — product-specific release checks

