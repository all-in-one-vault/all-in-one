---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [product, beta, testing, community, discord]
source: claude-chat
cssclasses: [sec-product]
type: walkthrough
summary: "The whole life of a solo beta programme as a project: goals and phases, recruiting and over-inviting, a sign-up form with screening, NDA or open beta, builds and channels per platform (Store flights, direct beta channel, TestFlight, Play closed testing, Steam Playtest, Roblox test places), a weekly feedback cadence, a ready Discord server layout, closing the beta and thanking testers, with message templates."
use-when: ["planning a closed or open beta for an app, tool or game", "writing a beta sign-up form and choosing testers", "deciding whether testers need an NDA", "setting up a Discord server for beta testers", "running weekly beta builds and feedback rounds", "ending a beta and rewarding testers"]
level: intermediate
---

# Running a Beta Programme End to End

> [!summary] TL;DR
> - A beta is a **project with a goal, an end date and exit criteria**, not "early access forever". Write a one-paragraph beta brief first.
> - Aim for **10–30 active testers**; invite about **3×** that, because most sign-ups never install or go quiet after week one.
> - Screen with a short **sign-up form** (hardware, use case, how they'll give feedback), collect the minimum personal data and delete it after the beta.
> - Default to **no NDA** for utilities and small games (word of mouth helps); use a short **confidentiality request** only for unannounced features or security-sensitive builds.
> - Run a **weekly rhythm**: build on Monday, focused ask, triage on Friday, public "what changed" post. Surveys at start, middle and end.
> - Close on purpose: freeze, final survey, ship stable, move testers off beta builds, **thank them with something real** (licence, credit, Discord role).

## Use this note when
- You are about to put a pre-release build in front of people outside yourself.
- A beta has drifted and you need a structure to finish it.

Read something else if: release QA checklists, tester agreement wording, beta update-channel code and exit criteria → [[Beta Testing and Manual QA]]; ongoing feedback after launch → [[User Feedback Loops and Building in Public]]; growing a waitlist before you need testers → [[Building an Audience Before Launch]]; building a Discord bot for the server → [[Discord Bots Build Guide]].

## 1. The beta brief (write this first)

```text
Beta name:        InkShot 1.0 closed beta (a hypothetical screenshot-and-annotate tool)
Goal:             Confirm capture and mark-up work at 100–200% display scaling, on 1–3 monitors
                  and with pen input, and that first-run setup takes under 2 minutes without help.
Not the goal:     New feature ideas (log them, don't build them).
Phase:            Closed beta, invite only.
Dates:            2027-01-11 → 2027-02-21 (6 weeks), extend once by 2 weeks max.
Testers wanted:   20 active (invite 60). Must include ≥4 on 150%+ scaling, ≥3 pen/touch devices, ≥5 multi-monitor.
Builds:           Weekly, signed, beta update channel, version 1.0.0-beta.N.
Confidentiality:  None. Screenshots and videos welcome; known bugs listed in #known-issues.
Feedback:         Discord forum + in-app "Send feedback". Surveys in weeks 1, 3, 6.
Exit criteria:    See Beta Testing and Manual QA, plus setup median < 2 min in survey.
Rewards:          Free lifetime licence for anyone who files ≥2 useful reports; credits page for all.
Data:             Discord handle, email, hardware. Deleted 30 days after the beta ends.
```

## 2. Phases

| Phase | Who | Size | Lasts | Purpose |
|---|---|---|---|---|
| Friends alpha | People you know, watched in person or on a call | 3–5 | 1–2 weeks | Find the "can't even start it" problems |
| Closed beta | Invited, screened testers | 10–30 active | 4–8 weeks | Hardware coverage, real workflows, onboarding |
| Open beta (optional) | Anyone who opts in | Hundreds+ | 2–6 weeks | Scale, rare setups, marketing; you will **not** read everything |
| Release candidate | Same as closed beta | All | 1 week | Confirm the build you'll ship. No new features |

Small utilities often skip the open beta. Games and Roblox experiences often use an open playtest because it doubles as marketing ([[Marketing an Indie Game]]).

## 3. Recruiting

### Where to find testers

| Source | Good for | Note |
|---|---|---|
| Waitlist from your landing page | Motivated, already want it | Email them first; see [[Building an Audience Before Launch]] |
| Your Discord or a relevant community (with mod permission) | Fast, varied hardware | Read each community's self-promotion rules |
| Subreddits for the niche | Specific setups | Post once, with a clear form link; don't spam |
| Existing users of your other apps | Trust, real workflows | Best source once you have one product out |
| Roblox group members, top players | Balance, exploits, mobile | Keep everything on-platform for under-13s |
| Accessibility testers (paid) | Things you can't see | Pay or give a licence; see [[Accessibility as a Product Requirement]] |

### Over-invite
Rule of thumb from practice (**unverified** as a statistic): of people who sign up, about half install, and about a third of those are still active by week three. To get 20 active testers, accept about 60. Invite in **waves** of 15–20 so early bugs don't burn everyone's first impression.

### Sign-up form (Tally, Google Forms or a Discord bot)

```text
InkShot closed beta — sign-up (2 minutes)

1. Discord username (required)                    [ ]
2. Email for build links (required)                [ ]
3. Pen or touch screen? (device model, or "none")  [ ]
4. Number of monitors and their scaling (e.g. 2 × 150%)   [ ]
5. Windows version (Settings > System > About)     [ ] 
6. Which apps do you paste screenshots into?      [ ]
7. How much time could you give per week?          ( ) <15 min  ( ) 15–60 min  ( ) 1h+
8. Have you tested software before? (optional)     [ ]
9. Anything we should know (accessibility needs, unusual setup)?  [ ]
[ ] I'm 16 or over.
[ ] I understand beta builds can have bugs and I'll keep backups of anything important.
[ ] I agree my answers are used only to run this beta and deleted 30 days after it ends.
```

Rules:
- Ask only for what you'll use. No dates of birth, addresses or phone numbers. Data protection basics in [[GDPR and Data Protection for Small Apps]].
- Choose an age floor that matches the platform: Discord's own minimum age is 13 in many countries and higher in some (**verify** for your testers' countries); a higher floor (16+) avoids parental-consent questions for off-platform contact.
- For Roblox games, recruit and test **inside Roblox** (group roles, private servers) rather than collecting emails from players.

### Screening and selection
Sort accepted testers to fill a **coverage matrix** rather than first-come, first-served:

```text
| Need | Target | Accepted |
|---|---|---|
| 100% scaling | 8 | |
| 150%+ scaling | 4 | |
| Pen / touch device | 3 | |
| 2+ monitors | 5 | |
| Mixed scaling across monitors | 3 | |
| Windows 10 | 3 | |
| Screen reader / keyboard-only | 1–2 | |
```

## 4. NDA or not?

| Situation | Choice |
|---|---|
| Small utility, announced product, no secrets | **No NDA.** Ask testers to mention it's a beta when sharing |
| Unannounced feature or a launch date you want to control | **Confidentiality request** (plain-English, in the welcome message and form) |
| Security product pre-audit (authenticator, file encryptor) | Ask testers to report vulnerabilities **privately** (SECURITY.md process) and not to store real secrets; still no NDA needed |
| Work with a publisher, platform feature, or paid client project | Formal NDA, usually their template |
| Roblox game | No NDA; minors can't meaningfully sign one. Use test places and leak-tolerant plans |

Why not default to an NDA: nobody reads them, they put off testers, they're hard to enforce against people abroad, and free word of mouth is the main marketing a solo product gets. A leak of an honest beta is rarely a disaster. If you use one, keep it to one page and say what is confidential, for how long, and what isn't (anything you've made public). Not legal advice; see [[Legal and Ops for Indie Software]].

Confidentiality request wording:

```text
This beta includes features I haven't announced yet. Please don't post screenshots or videos
of the "Blur" tool until the public release (planned for February 2027). Everything else
is fine to talk about. If in doubt, ask in #ask-the-dev.
```

## 5. Builds and channels by platform

| Platform | Channel | Key facts | Detail |
|---|---|---|---|
| Windows direct download | Beta update channel + in-app toggle, signed builds, `x.y.z-beta.N` | Beta feed must never reach stable users | [[Beta Testing and Manual QA]], [[Auto-Update Options]], [[Code Signing and SmartScreen]] |
| Microsoft Store | Package flights in Partner Center | Flight groups get updates automatically after the app is published | [[Beta Testing and Manual QA]] |
| iOS | TestFlight | Up to 100 internal and 10,000 external testers; builds expire after 90 days; external builds need Beta App Review (**verify**) | [[Shipping to the App Stores]] |
| Android | Play Console internal / closed / open testing | Personal developer accounts created after 2023-11-13 must run a closed test with at least 12 testers opted in continuously for the 14 days before applying for production; organisation accounts exempt (Google help page, checked 2026-12-01; was 20 testers before late 2024) | [[Shipping to the App Stores]] |
| Steam | Steam Playtest (separate free app) or a beta branch with a password | Playtest lets players request access from your store page and you admit them in batches (**verify** current rules) | [[Publishing Indie Games]] |
| Web app | Staging deploy or feature flags for beta accounts | Separate database and test payment keys | [[Configuration and Feature Flags]] |
| Roblox | Separate test place or private experience, group-role access | Separate DataStores or key prefix | [[Testing Roblox Games]] |

Build hygiene for every beta:
- **Every build has a number and a changelog**, even a three-line one ([[Versioning, Changelogs and Release Notes]]).
- **Licences:** give testers a free beta key or skip licence checks in beta builds; don't make testers buy to test.
- **Expiry:** desktop beta builds can show "This beta expires on 2027-03-01, update to the release" after the end date. Warn, don't brick, and never lock users out of their own data.
- **Diagnostics:** opt-in crash reports and a one-click diagnostics bundle ([[Bug Triage Repro and Crash Dumps]]).
- **Way back:** testers can always return to the latest stable build.

## 6. Feedback cadence

### The weekly loop

| Day | You do | Testers see |
|---|---|---|
| Monday | Ship `beta.N`, post the announcement with **one focused ask** | "What changed, what I need from you (15 min), known issues" |
| Tuesday–Thursday | Answer questions daily (10 min), tag and merge duplicate reports | Replies within a day |
| Friday | Triage: bug / confusion / request / praise ([[Beta Testing and Manual QA]]) | A short "fixed this week, next week" post |
| Weekend | Nothing. Betas don't get weekend support | Pinned "back Monday" note |

The focused-ask template is in [[Beta Testing and Manual QA]]. One ask per week beats "any thoughts?".

### Surveys
- **Week 1 (first-run):** How long did setup take? Where did you get stuck? Did it do what you expected? (3 questions)
- **Middle:** Which feature do you use most? What's still annoying? How would you feel if you could no longer use it (very / somewhat / not disappointed)? — the Sean Ellis question, see [[Product Metrics for Solo Builders]]
- **End:** What did you try that didn't work? What would make you recommend it? Would you pay <price>? Can I quote you?

### Measure the beta itself

| Metric | Healthy for a 20-person closed beta |
|---|---|
| Testers who installed / accepted | > 50% |
| Testers active in the last 7 days | > 40% |
| Useful reports per active tester per week | ≥ 1 |
| Median time from report to first reply | < 24 hours |
| S1/S2 bugs open | Trending to zero by the RC week |

If activity drops below a third, send a short "still with me?" message, invite the next wave, or cut the beta shorter.

## 7. Discord server setup

Use a **separate server** for the beta, or a gated category in your main server that only a `Beta Tester` role can see. A separate server keeps it focused and is easy to archive.

```text
Server: InkShot Beta
Roles:  @Dev (you), @Beta Tester, @Wave 1, @Wave 2, @Pen, @HiDPI, @Multi-monitor, @Alumni

[START HERE]
  #welcome            read-only: what the beta is, dates, rules, how to leave
  #rules-and-privacy  read-only: confidentiality (if any), data use, code of conduct
  #get-roles          hardware self-roles (buttons via a bot or Onboarding)
[BETA]
  #announcements      read-only: new builds, focused asks, surveys
  #known-issues       read-only: kept current, so people don't re-report
  #download           read-only: links, install and "go back to stable" steps
[FEEDBACK]
  #bug-reports        FORUM channel, tags: crash, capture, annotate, hotkeys, UI, install, needs-info, fixed
  #ideas              FORUM channel, tags: planned, maybe, not-planned
  #general            chat
  #ask-the-dev        questions
[DEV - private]
  #triage-log         private: your notes
```

Settings worth turning on:
- **Community** features so you can use Onboarding, rules screening and forum channels (**verify** current menu names).
- A bug-report **forum post guideline** in the channel itself: version, Windows build, display setup, steps, expected vs actual, diagnostics file.
- **AutoMod** keyword filters for invite spam; slow mode on `#general` if it gets busy.
- Roles mentionable only by you, so you can ping `@Pen` when a pen fix lands.
- **No DMs for bug reports**: ask people to post in the forum so others can confirm.

A small bot (optional) can post new builds from your CI, add a "fixed" reaction workflow for "fixed in beta.N", and hand out hardware roles. See [[Discord Bots Build Guide]].

## 8. Closing the beta

1. **Announce the end date two weeks ahead** in `#announcements`.
2. **Feature freeze** at the release-candidate build; only S1/S2 fixes after that.
3. **Final survey** (end-of-beta questions above), open for one week.
4. **Check exit criteria** ([[Beta Testing and Manual QA]]) and decide: ship, extend once, or stop ([[Finishing, Shipping and Killing Projects]]).
5. **Move testers to stable**: the beta channel offers the release build; Store flights point at the release; TestFlight testers are told to install from the store.
6. **Retire beta keys** and expire beta builds with a friendly message.
7. **Archive the server**: make channels read-only, move `@Beta Tester` to `@Alumni`, keep it for the next beta.
8. **Delete the sign-up data** on the date you promised, except contact details for people who opted in to future betas.
9. **Write a short post-mortem** in the project note: what the beta found, what you'd change.

## 9. Thanking testers

| Reward | Cost to you | Notes |
|---|---|---|
| Credits page in the app and on the website | Free | Ask permission and the name they want shown |
| Discord `@Alumni` or `@Founding Tester` role | Free | Status matters to communities |
| Free licence or lifetime Pro | Lost sale per tester | Tie to "≥ 2 useful reports" to reward effort, not sign-ups |
| Early access to the next beta | Free | Your best testers become a standing panel |
| Name an in-game item (Roblox, games) | Free | Check moderation rules for names |
| Personal thank-you message | 10 minutes | Name the specific bug they found |

Avoid cash prizes for "most bugs" (people file junk) and anything that needs testers' bank details. If you give paid licences, record them as promotional in your sales records ([[Legal and Ops for Indie Software]]; UK specifics in [[UK Tax and Business Basics for Selling Software]]).

## Templates

### Invite

```text
You're in! InkShot closed beta, wave 1.

1. Join the beta server: [invite link] (expires in 7 days)
2. Read #welcome, then grab your hardware roles in #get-roles.
3. Download beta.1 from #download. It's signed; Windows may still ask once.
This week's ask: install it, then take and mark up one screenshot. Tell me how long it took.
The beta runs until 2027-02-21. You can leave any time.
```

### Weekly update

```text
beta.4 is out.
Fixed: blurry captures on 150% displays (thanks to the 3 HiDPI testers who reported it).
Changed: first-run now offers the Print Screen key automatically.
This week's ask: capture a region that spans two monitors with different scaling. Does it line up?
Known issues: pen pressure is ignored on some tablets.
Next week: tray menu and hotkeys.
```

### Closing message

```text
The beta ends on 2027-02-21. Thank you: 23 of you filed 141 reports, and 38 bugs are fixed
because of it. The release (1.0.0) goes out on 2027-02-24.
- Your beta build will offer the update automatically.
- Everyone who filed 2+ reports gets a lifetime licence by email this week.
- You're on the credits page unless you told me otherwise.
- The server goes read-only on 2027-03-01. @Alumni keeps access for the next beta.
Final survey (2 minutes): [link]
```

## Worked examples

1. **Screenshot tool closed beta.** 60 accepted in three waves, 22 active by week three. Coverage matrix exposed only one pen-device tester, so a targeted Reddit post filled it. Two focused asks found the mixed-scaling and sleep/resume bugs. Shipped after six weeks; 14 testers earned licences.
2. **2FA authenticator security beta.** No NDA, but testers told: never add real accounts, use the bundled test secrets, report security issues privately through the SECURITY.md address. Builds expire after 60 days because the backup format may change. See [[TOTP Authenticator Build Guide]].
3. **Roblox simulator update.** Test place in the same experience, access via group rank "Tester", separate DataStore key prefix, two 30-minute scheduled playtests per week announced in the group. Rewards: a tester-only cosmetic in the live game after release. See [[Testing Roblox Games]].

### Filled example — ClipNest 1.1 "Collections" open beta (2026-12-06 to 2026-12-24)

A short feature beta for existing users, not a pre-launch closed beta, so it reuses the Discord server and the update feed's beta channel.

**Brief (filled):**

```text
Beta name:        ClipNest 1.1 collections beta (a hypothetical clipboard-history tray tool)
Goal:             Pinned collections work on Windows 10, Windows 11 and ARM64, with long histories
Dates:            2026-12-06 → 2026-12-24 (freeze 2026-12-20)
Size:             target 40 opted-in, 20 active; existing licence holders only
Channel:          Settings → Updates → "Beta builds" (signed, 1.1.0-beta.N)
Exit criteria:    0 open P0/P1; ≥ 15 testers with 10+ pins report "works"; pins survive
                  restart and Remote Desktop reconnect; downgrade to 1.0.4 keeps pins
Rewards:          name in credits (opt-in); 3 best reporters get a founder licence for the next app
Data:             Discord handle + Windows version only; deleted 2027-01-31
```

**Coverage matrix after week 1:**

| | Windows 11 | Windows 10 | ARM64 |
|---|---|---|---|
| Default setup | 9 | 4 | 1 |
| Windows clipboard history (Win+V) on | 6 | 3 | 0 → targeted ask |
| Another clipboard manager installed | 3 | 1 | 0 |
| Remote Desktop user | 4 | 2 | 1 |

**Weekly loop and focused asks:**

| Build | Date | Focused ask | Found |
|---|---|---|---|
| beta.1 | 12-06 | "Pin 5 items into two collections, then restart the PC" | Collection order lost after restart on 2 Windows 10 PCs (P1) |
| beta.2 | 12-13 | "Copy over Remote Desktop, disconnect, reconnect, check your pins" | Tray menu shows stale collections after reconnect (P2) |
| rc.1 | 12-20 | "Downgrade to 1.0.4, then upgrade again" | 1.0.4 ignored the v3 file → fell back to empty pins (P1); fixed by writing a v2 copy alongside |

**Funnel:** 52 opted in → 37 installed a beta build → 24 sent at least one report or survey → 17 with 10+ pins confirmed "works". Exit criteria met on 2026-12-23; 1.1.0 shipped 2026-12-27 ([[Versioning, Changelogs and Release Notes]]).

**Close-out message:**

```text
Beta's done — thank you! 1.1 ships on 27 December with everything you tested.
You'll move to stable automatically (or untick "Beta builds" now).
Top reporters (founder licences on the way): kai, Rook, mintfrost.
Final 2-minute survey: [link]. Your beta data is deleted on 31 January.
```

## 10. Exit criteria that make the beta a release gate

A beta ends when numbers say so, not when the calendar does. Write these in the beta brief and check them every Friday; when all pass, the release goes to the G3 gate ([[Roadmaps and Release Planning]]).

| Criterion | Typical bar for a small product | Where the number comes from |
|---|---|---|
| Active testers | ≥ 10 used it in the last 7 days | Telemetry (opt-in) or check-in survey |
| Crash-free sessions | ≥ 99.5% (desktop/mobile), error rate < 1% (bots, web) | Crash reporter, logs |
| Open P0 / P1 | 0 / 0 | Issue tracker |
| Core flow success | ≥ 90% of testers completed the core job | Mission responses, events |
| Install/upgrade | Clean install and upgrade from previous build reported OK on each target OS/device class | Mission checklist |
| Satisfaction | ≥ 60% "very disappointed" or ≥ 8/10 "would recommend" in the closing survey (small n — direction only) | Survey |
| Data safety | No data-loss reports in the last 2 builds | Tracker |

If the end date arrives and criteria fail: extend once by a fixed period with a reduced scope, or ship the subset that passes. Never "rolling beta forever".

## 11. Weekly missions (focused asks)

Testers give much better feedback when each week has one mission with exact steps than when asked "any feedback?".

```markdown
## Mission W2 — Collections (10 minutes)
Build: 1.1.0-beta.2 (update from the tray menu → Check for updates)
1. Create two collections and drag 5 clips into each.
2. Restart the app. Are your collections and clips still there?
3. Try to delete a collection that has clips. What happened? What did you expect?
Report in #beta-feedback using the form: device · what happened · screenshot if odd.
Bonus: anything that felt slow (> 1 s)?
```

Rotate missions across risk areas: install/upgrade, core flow, edge cases (offline, big data), performance, accessibility (keyboard only, large text), and "free play" in the last week.

## 12. Product-specific betas

| Product | Beta mechanism | Watch-outs |
|---|---|---|
| Discord bot | A second "canary" bot application invited to the support server and volunteer servers; slash commands registered per guild for fast updates | Use a separate token and database; never let canary write to production data ([[Discord Bot Architecture and Scaling]]) |
| Browser extension | Unlisted store listing or trusted-tester distribution; or an unpacked zip for a handful of technical testers | Store review still applies to unlisted items; permissions changes trigger re-review ([[Browser Extensions Build Guide]]) |
| CLI | Pre-release tags (`1.2.0-beta.1`) on GitHub Releases or a package manager's pre-release channel | Installers must not upgrade stable users to pre-releases by default |
| Roblox game | Private test place, group-role gating or private servers; separate DataStore key prefix | Reset beta data before launch; testers' purchases in a test place must not carry over ([[Testing Roblox Games]]) |
| Indie game | Steam Playtest or a password beta branch; itch.io restricted page | Keep saves compatible or warn loudly ([[Game Testing and QA]]) |
| Mobile app | TestFlight; Play closed testing track | Play's closed-test requirement for new personal accounts makes the beta mandatory (section 5) |

## 13. Using an AI assistant during the beta

Good uses: deduplicating reports, turning messy reports into repro steps, grouping themes, drafting the weekly update. Keep go/no-go and replies to individuals human.

```text
Here are this week's beta reports (tester handle removed, build, device, text).
1. Merge duplicates; for each unique issue give: title, build, devices, count of
   distinct testers, repro steps (mark GUESSED steps), suspected severity P0–P3.
2. List reports that are confusion rather than bugs.
3. Draft the Friday update: fixed this week, known issues, next mission.
Do not promise dates or fixes; do not include tester names.
```

Check every merged duplicate yourself the first few weeks — models over-merge reports that share words but have different causes.

## 14. What great looks like (a beta programme)

- [ ] Beta brief with goal, dates, platforms, exit criteria, data handling.
- [ ] 3× over-invite; 10–30 active testers by week 2.
- [ ] Every build numbered, with a 3-line changelog and a mission.
- [ ] Reports arrive with build, device and steps (form or template).
- [ ] Friday triage and public update every week of the beta.
- [ ] Exit criteria checked weekly; the beta ends on purpose.
- [ ] Testers moved back to stable; beta data deleted or migrated as promised; thanks delivered.

## 15. Worked example 2 — Roblox private test ("Steal a Fish", 2 weeks)

**Brief:** prove saves never lose data and that new players catch a fish within 30 s; 30 players from the group's tester role; test place with DataStore key prefix `beta1_`; ends 2027-01-10.

| Week | Mission | Finding | Action |
|---|---|---|---|
| 1 | "Play 10 minutes, leave, rejoin twice. Is your aquarium the same?" | 2 of 27 players lost their last fish after a server shut down during an update | BindToClose now saves with retries; 20 forced-shutdown tests added to the release gate |
| 1 | "Time how long until your first catch" | Median 48 s — tutorial arrow hidden behind the mobile HUD | Moved arrow; median 21 s in week 2 |
| 2 | "Steal from someone, then try to get your fish back" | Lock timer showed on the thief's screen, not the victim's | UI fix; server logic unchanged |
| 2 | Free play + survey | 63% would be "very disappointed" (n = 19, direction only) | Exit criteria met except active testers (9 of 10) — accepted with a note |

**Close:** beta DataStore prefix retired, testers got a "Founding Angler" title via group role, credits on the game page ([[Building a Roblox Community - Groups, Discord and Update Cadence]]).

## 16. Common AI mistakes with betas

| Mistake | Fix |
|---|---|
| Writes a beta plan with no end date or exit criteria | "Beta brief must include end date and measurable exit criteria" |
| Asks testers "any feedback?" | Weekly missions with steps |
| Over-merges bug reports | Check merges; keep different causes separate |
| Drafts updates that promise fixes or dates | "Known issues, no dates" |
| Points beta builds at production data or payment keys | Separate data store, key prefix and test keys |

## Checklist
- [ ] Beta brief written: goal, dates, size, exit criteria, rewards, data deletion date.
- [ ] Sign-up form live, minimum data, age floor, consent lines.
- [ ] Coverage matrix filled; waves planned (3× over-invite).
- [ ] NDA decision made and written in `#rules-and-privacy`.
- [ ] Beta channel set up per platform; builds signed and numbered.
- [ ] Discord server or gated category with forum channels, tags, roles and known-issues.
- [ ] Weekly loop booked in the calendar; surveys scheduled for weeks 1, middle, end.
- [ ] End date announced two weeks ahead; freeze and final survey done.
- [ ] Testers moved to stable; beta keys retired; server archived.
- [ ] Rewards sent; credits page updated; sign-up data deleted on the promised date.

## Pitfalls
- **No end date.** The beta becomes free early access and feedback dries up. Fix the dates in the brief.
- **Inviting everyone at once.** A crash on day one burns the whole group. Use waves.
- **Asking "thoughts?"** You get nothing useful. One focused ask per build.
- **Bug reports in DMs.** Nobody can confirm or deduplicate. Forum channel only.
- **Unsigned beta builds.** Trains testers to click past SmartScreen. Sign everything.
- **Testers can't go back.** One-way data migrations in a beta destroy trust. Test the downgrade path.
- **Collecting too much personal data.** You then have to protect it. Handle, email and hardware only.
- **Building every feature request.** Log requests with counts; the beta's goal is quality, not scope.
- **Silence after a report.** Reply within a day, even "seen, will look Friday".
- **Forgetting to thank people.** It's the cheapest way to keep your best testers for next time.

- **Beta builds sharing production data.** One bad migration in a beta can damage real users' data. Separate stores, prefixes and keys.
- **No missions.** Unfocused betas produce praise and noise, not bugs.

## FAQ

**How many beta testers do I need?**
For a small utility, 20–40 *active* testers covering your hardware matrix is plenty; invite about three times that because many never install. Coverage (display setups, input devices, OS versions) matters more than headcount.

**Closed beta, open beta or early access?**
Closed for the first public builds (you control who joins and can fix crashes quietly); open beta for features in an existing product; paid early access only when the product is useful today and you can support buyers ([[Validating App Ideas]]).

**Should beta testers get the product free?**
A free licence for active testers is a fair and common reward; tie it to taking part (for example two reports or surveys), not just signing up.

**How long should a beta run?**
Long enough to hit the exit criteria — usually 3–6 weeks for a pre-launch beta, 2–3 weeks for a feature beta. Always set an end date in the brief.

**Do I need an NDA?**
Rarely for a small utility; most indie betas are open about existence and ask testers not to share builds. Use an NDA only if a partner or platform requires it.

**How do I run a beta for a Roblox game?**
Use a separate test place or a gated version in the same experience with its own DataStore key prefix, scheduled group playtests and a tester role. Never let test progress leak into live data ([[Testing Roblox Games]]).

**What if testers stop responding after week one?**
Normal. Send one focused ask per build, keep surveys under two minutes, reply to every report within a day, and recruit a second wave to fill matrix gaps.

**Can minors join my beta?**
Set an age floor in the sign-up form that matches the platforms you use (Discord's minimum age, your data-protection approach). For Roblox, rely on Roblox's own systems and don't collect personal data from players.

**Do I need the Google Play closed test even if I already have testers elsewhere?**
For a personal developer account created after 2023-11-13, yes: the Play Console help page requires a closed test with at least 12 testers opted in continuously for the 14 days before you apply for production access. Organisation accounts are exempt. Sources disagree on what resets the 14-day clock; follow the official page.

**How do I beta-test a Discord bot without disturbing real servers?**
Run a separate canary bot application with its own token and database, invite it to a test server and volunteer servers, and promote changes to the main bot only after the canary runs clean for a few days.

## Unverified / changes fast
- TestFlight limits (100 internal, 10,000 external, 90-day expiry) and Beta App Review rules.
- Google Play closed-testing requirement — confirmed 2026-12-01 (see below), but Google has changed it before.
- Steam Playtest access rules and Discord Community/Onboarding feature names.
- Discord's minimum age by country.
- Beta conversion funnel (half install, a third of those stay active) is a practitioner rule of thumb, not measured data.

- Google Play's closed-testing rule was re-checked via search of the official help page on 2026-12-01: 12 testers opted in for the preceding 14 days, personal accounts created after 2023-11-13, organisation accounts exempt. Third-party 2026 guides mention engagement checks and disagree on what resets the clock — not confirmed by Google.

## Real-world references
- [[Beta Testing and Manual QA]] — Testing & Quality: test scripts, triage buckets, update-channel code.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — Reference Library: what betas are meant to catch.
- [[Indie Desktop App Case Studies]] — how small apps ran betas and early access.
- [[Template - Discord Bot]] — Build Kit: a bot for roles, build announcements and bug-forum tags.
- [[Release Readiness Checklist - Any App]] — Build Kit: the gate after the beta.
- Apple TestFlight — https://developer.apple.com/testflight/
- Steamworks Playtest — https://partner.steamgames.com/doc/features/playtest

## Sources
- Written from the existing vault notes [[Beta Testing and Manual QA]] and [[User Feedback Loops and Building in Public]] plus general practice; platform limits above are **unverified** for 2026-11 and should be checked against Apple's TestFlight documentation (https://developer.apple.com/testflight/), Google Play Console Help on testing requirements (https://support.google.com/googleplay/android-developer/answer/14151465), Steamworks Playtest documentation (https://partner.steamgames.com/doc/features/playtest) and Discord's Community server help (https://support.discord.com/). URLs not fetched in this session.

- https://support.google.com/googleplay/android-developer/answer/14151465 — closed-testing requirement for new personal accounts: 12 testers, 14 days continuous, accounts after 2023-11-13 (checked via search 2026-12-01)

## Related
- [[Beta Testing and Manual QA]] — tester agreement, update-channel code, triage buckets, exit criteria
- [[User Feedback Loops and Building in Public]] — feedback after launch
- [[Discord Bots Build Guide]] — automating builds and roles in the server
- [[Versioning, Changelogs and Release Notes]] — beta version numbers and notes
- [[Finishing, Shipping and Killing Projects]] — the ship/extend/stop call at the end
- [[Building an Audience Before Launch]] — the waitlist your testers come from
- [[Product & Process MOC]]

- [[Game Testing and QA]] — playtests and QA for engine games
- [[Discord Bot Architecture and Scaling]] — canary bots and deploys

