---
created: 2026-11-27
updated: 2026-12-01
tags: [tools, learning]
source: claude-chat
cssclasses: [sec-tools]
type: reference
summary: "Where to learn, ask questions, hire people and follow news for Roblox, Windows/.NET desktop apps, web, Godot/Unity gamedev and mobile, plus indie-business newsletters and podcasts, with which sources to trust and how to avoid hiring scams."
use-when: ["looking for tutorials or docs for Roblox, WPF/WinUI, Godot, Unity or web", "asking for help or hiring a developer or artist", "following game-industry and indie-business news", "deciding which YouTube channels or courses are worth time"]
stack: [roblox, luau, csharp, dotnet, wpf, winui, godot, unity, web, mobile]
level: beginner
verified: 2026-11-28
---

# Learning Hubs & Communities

Where to learn, ask questions, hire people and keep up with news for Roblox, Windows desktop apps, web, games in general, and mobile apps. Discord member counts change often and come from third-party listings.

> [!summary] TL;DR
> - **Official docs first:** Roblox Creator Hub + DevForum, Microsoft Learn (WPF, WinUI, .NET), Godot Docs, Unity Learn, MDN/web.dev. Tools and policies point back to these.
> - **Roblox community:** **HiddenDevs** (learning, about 287k listed) and **RoDevs** (hiring, about 160k listed). **BrawlDev** is the best-documented current scripting series.
> - **Desktop .NET:** WinUI Gallery app, Microsoft Learn, Nick Chapsas / IAmTimCorey / Milan Jovanović (C#), CommunityToolkit samples.
> - **Gamedev:** GDQuest (Godot), Brackeys (back in 2024 with Godot), Game Programming Patterns (free book), Red Blob Games (maths/maps), r/gamedev.
> - **Business:** GameDiscoverCo (discovery data), How To Market A Game (Steam marketing), Deconstructor of Fun (F2P), Indie Hackers (selling software).
> - **Hiring safety:** milestone payments, written scope, never run "test" places, plugins or `.exe` files from strangers.

## Use this note when
- You need a tutorial, reference or answer and want a trusted source.
- You want to hire (or get hired) for scripting, building, UI, art or audio.
- You want to stay current on platform changes and the market.
- Wrong note? Roblox-specific learning paths are in [[Learning Resources]]; app-dev courses and books in [[App Dev Learning Resources]]; UI inspiration sites in [[UI Inspiration Galleries]].

## Official Roblox hubs

| Name | What it's for | Free/Paid | Link |
|---|---|---|---|
| Roblox Creator Hub docs | API reference, guides, tutorials, curricula (including Luau basics) | Free | https://create.roblox.com/docs/ |
| Creator Hub tutorials | Single-task use-case tutorials plus longer courses | Free | https://create.roblox.com/docs/en-us/tutorials |
| Coding fundamentals course | Roblox's beginner scripting track | Free | https://create.roblox.com/docs/tutorials/fundamentals/coding-1/coding-fundamentals |
| Roblox DevForum | Official announcements (roadmap, RDC), bug reports, community tutorials and resources | Free (posting needs trust level) | https://devforum.roblox.com/t/creator-roadmap-2026-spring-update/4625473 |
| RDC26 recap | What Roblox announced at its 2026 developer conference | Free | https://devforum.roblox.com/t/rdc26-what-we-announced/4865880 |
| Luau site | Language reference, type system, playground | Free | https://luau.org |
| DevForum scripting mega-list | Community-curated list of scripting resources | Free | https://devforum.roblox.com/t/scripting-resources-mega-list/664453 |
| Creator Analytics docs | Retention, monetisation and funnel metrics | Free | https://create.roblox.com/docs/production/analytics |

## Roblox Discord servers

| Name | What it's for | Free/Paid | Link |
|---|---|---|---|
| HiddenDevs | Large public Roblox dev community (about 287k listed). Learning, networking, hiring | Free, with optional paid perks | https://discord.com/servers/hiddendevs-roblox-211228845771063296 |
| RoDevs | Hiring, getting hired, buying and selling dev work (about 160k listed) | Free | https://discord.com/servers/rodevs-roblox-developers-601117178896580608 |
| Roblox Developers Server (RDS) | Help with problems, hiring | Free | https://discord.com/servers/roblox-developers-server-1080384423083659274 |
| BrawlDev's Hideout | Community around BrawlDev's scripting tutorials | Free | https://discord.com/servers/brawldevs-hideout-1162762428342358158 |
| Redon Tech | Free and open-source Roblox projects | Free | https://discord.com/servers/redon-tech-536555061510144020 |
| Roblox OSS / Rojo community | Rojo, Wally, Selene, luau-lsp tooling help (**unverified** current invite) | Free | Linked from the Rojo GitHub README |

Watch out for scams on hiring channels: use milestone payments and never run "test" places or plugins from strangers.

## YouTube (Roblox scripting)

| Channel | Focus | Evidence |
|---|---|---|
| BrawlDev | Beginner and Advanced scripting series (pathfinding, raycasting, physics, DataStores...). Patreon has early uploads and place files | https://www.patreon.com/cw/BrawlDev/sitemap |
| TheDevKing | Luau from basics to advanced | https://www.creation.dev/tools/youtube-channels (weak source) |
| AlvinBlox | Game-building series and fundamentals | https://www.creation.dev/tools/youtube-channels |
| GnomeCode, PeasFactory | System design and advanced scripting | https://www.creation.dev/tools/youtube-channels |

Search YouTube for current uploads: channel activity wasn't checked directly in this pass. Prefer videos from 2024 onward — older tutorials use deprecated APIs (`wait()`, `spawn()`, Gotham fonts, old audio IDs that no longer play after the 2022 audio privacy change).

## Windows desktop and .NET

| Name | What it's for | Free/Paid | Link |
|---|---|---|---|
| Microsoft Learn — Windows apps | WinUI 3, Windows App SDK, WPF, packaging, design guidance | Free | https://learn.microsoft.com/windows/apps/ |
| Microsoft Learn — .NET | C#, .NET runtime, ASP.NET Core, training paths | Free | https://learn.microsoft.com/dotnet/ |
| WinUI 3 Gallery (Store app + GitHub) | Every control with live XAML | Free | https://github.com/microsoft/WinUI-Gallery |
| CommunityToolkit (MVVM, Windows) | Samples and docs for the MVVM Toolkit and WinUI controls | Free | https://learn.microsoft.com/dotnet/communitytoolkit/ |
| .NET YouTube / .NET Conf | Official talks, release overviews | Free | https://www.youtube.com/@dotnet |
| Nick Chapsas, IAmTimCorey, Milan Jovanović, Zoran Horvat | C# practices, performance, architecture (**unverified** current activity) | Free + paid courses | YouTube |
| r/dotnet, r/csharp, r/WPF | Q&A and news | Free | https://reddit.com/r/dotnet |
| C# Discord | Large community for C# help (**unverified** size) | Free | https://discord.gg/csharp |
| Stack Overflow | Searchable answers (traffic fell sharply after 2023; still good for older APIs) | Free | https://stackoverflow.com |

## Web and Electron

| Name | What it's for | Free/Paid | Link |
|---|---|---|---|
| MDN Web Docs | The reference for HTML, CSS, JS, Web APIs | Free | https://developer.mozilla.org |
| web.dev / Chrome for Developers | Performance, Core Web Vitals, accessibility | Free | https://web.dev |
| Electron docs + Fiddle | Electron APIs, security checklist | Free | https://www.electronjs.org/docs |
| Josh W. Comeau, Kevin Powell | CSS and React deep dives | Free + paid courses | https://www.joshwcomeau.com |
| Frontend Masters | Paid in-depth courses | Paid subscription | https://frontendmasters.com |
| Fireship | Fast overviews of new tools | Free | YouTube |

## Game development (Godot, Unity, general)

| Name | What it's for | Free/Paid | Link |
|---|---|---|---|
| Godot Docs | Official manual, tutorials, class reference | Free | https://docs.godotengine.org |
| GDQuest | Godot tutorials, free and paid courses | Free + paid | https://www.gdquest.com |
| Brackeys | Returned in 2024 with Godot tutorials | Free | https://www.youtube.com/@Brackeys |
| Unity Learn | Official Unity pathways (Junior Programmer etc.) | Free | https://learn.unity.com |
| Game Programming Patterns (Robert Nystrom) | Free online book: game loop, component, state, observer… | Free | https://gameprogrammingpatterns.com |
| Red Blob Games (Amit Patel) | Interactive articles on hex grids, pathfinding, procedural maps | Free | https://www.redblobgames.com |
| GDC Vault | Conference talks (many free) | Free + paid | https://gdcvault.com |
| r/gamedev, r/godot, r/Unity3D, r/robloxgamedev | Community Q&A, feedback, showcases | Free | https://reddit.com/r/gamedev |
| itch.io game jams / Ludum Dare / GMTK Jam | Practice shipping small games | Free | https://itch.io/jams |

## Game-industry newsletters and podcasts

| Name | What it's for | Free/Paid | Link |
|---|---|---|---|
| GameDiscoverCo newsletter (Simon Carless) | How players discover and buy games. Steam and console data. Free weekly issue, paid Plus tier with a Discord | Free plus paid | https://newsletter.gamediscover.co/about |
| The GameDiscoverCo Show | Companion podcast | Free | https://podcasts.apple.com/us/podcast/id1617654665 |
| Game Developer (ex-Gamasutra) | Industry news, postmortems, a daily newsletter, the GDC Side Quest podcast | Free | https://marketingkit.gamedeveloper.com/ |
| Deconstructor of Fun | Free-to-play and mobile game design and business podcast | Free | https://creators.spotify.com/pod/profile/deconstructoroffun/episodes/Playtest-to-Success-with-Christian-Ress--CEO-of-PlaytestCloud-e1fnag4 |
| How To Market A Game (Chris Zukowski) | Indie and Steam marketing analysis (Carless cites it often) | Free | Not checked directly, so search the name |
| Naavik | Games business and Roblox/UGC analysis (**unverified** Roblox coverage depth) | Free + paid | https://naavik.co |

## App-dev and indie-business newsletters

| Name | What it's for | Free/Paid | Link |
|---|---|---|---|
| iOS Dev Weekly (Dave Verwer) | Curated iOS links every Friday since 2011 | Free | https://daily.dev/sources/iosdevweekly |
| Android Weekly | Android news, tutorials, libraries, jobs | Free | https://fritz.ai/newsletters-for-mobile-development/ |
| React Native Newsletter | Twice-monthly React Native roundup | Free | https://www.github.com/ReactNativeNews/react-native-newsletter |
| Packt MobilePro | Flutter, React Native, Swift, Kotlin and AI dev | Free | https://packtmobilepro.substack.com |
| Indie Hackers | Founders sharing revenue numbers, launch stories | Free | https://www.indiehackers.com |
| Hacker News (Show HN) / Product Hunt | Launch venues for dev tools and utilities | Free | https://news.ycombinator.com , https://www.producthunt.com |

## Learning asset skills (modelling, UI art, pixel art, audio)

| Name | What it's for | Free/Paid | Link |
|---|---|---|---|
| Blender manual + Blender Studio | Official manual (free); Blender Studio subscription with courses and production files (price **unverified**, around €10–12/month) | Free + paid | https://docs.blender.org/manual/ , https://studio.blender.org |
| Blender Guru (Andrew Price) | The "donut" beginner series, updated per major Blender version | Free | YouTube |
| Grant Abbitt | Low-poly game asset modelling, very beginner-friendly | Free + paid courses | YouTube |
| CG Cookie | Structured Blender courses incl. game assets | Paid subscription (**unverified** price) | https://cgcookie.com |
| Roblox Creator Hub — art docs | Modelling specs, avatar and layered-clothing guides, export settings | Free | https://create.roblox.com/docs/art |
| Kenney's YouTube/Discord | Asset-making livestreams and the CC0 community | Free | https://kenney.nl |
| Lospec | Pixel-art palettes and tutorials list | Free | https://lospec.com |
| Figma Learn / Config talks | Figma components, variables, auto layout | Free | https://help.figma.com |
| Sound design: Marshall McGee, Akash Thakkar | Game sound design videos | Free | YouTube |
| r/blender, r/PixelArt, r/GameAudio, r/gameassets | Feedback and finds | Free | Reddit |

## Commissioning art and audio: rights first, price second

Most asset disputes in the Roblox scene are about **who owns the work** and **whether it can be reused**, not the price. Put these in writing (Discord DM is weak evidence; a shared doc or invoice with terms is better).

| Term | What to write | Why |
|---|---|---|
| Ownership | "All rights in the delivered work are assigned to [you/your group] on full payment" (UK and US: a copyright **assignment/transfer** must be in writing and signed; EU rules vary by country, and some moral rights can't be transferred at all) | Without it, the artist keeps copyright and you only have an implied licence |
| Exclusivity | "The artist will not resell or reuse the delivered work or close variants" | Stops your icons turning up in another simulator |
| Source files | ".fig / .psd / .blend / .wav masters included" | You'll need them for updates |
| Third-party content | "No third-party assets, fonts or AI output unless listed with their licence" | You inherit their licence problems |
| AI use | "State whether any AI tools were used and on which plan" | Free-tier AI output may not be commercial (see [[AI Tools for Devs & Artists]]) |
| Credit | Whether the artist may show it in a portfolio, and whether you credit them | Common ask; agree after release date |
| Payment | Milestones (e.g. 30% sketch, 40% first set, 30% final) via a platform with disputes, or Robux via group payout | Protects both sides |

Rates vary enormously by experience and region; posted ranges in Roblox hiring servers are anecdotal (**unverified**). Ask for a quote per icon or per set, not per hour, for UI work.

## How to ask for help (gets faster answers)
1. Search docs and the forum first; paste what you tried.
2. Give a **minimal repro**: 10–30 lines, the exact error text, versions (Studio version, .NET version, Godot version).
3. Say what you expected vs what happened.
4. Never paste API keys, Open Cloud keys, cookies or `.ROBLOSECURITY` values — use `YOUR_API_KEY`.

## Hiring and getting hired safely

| Do | Don't |
|---|---|
| Written scope, milestones, deliverables per milestone | Pay 100% up front to someone new |
| Pay through platforms with dispute options, or in Robux via group payouts with clear terms | Run a "test place", plugin or `.exe` a stranger sends (account-stealing malware is common) |
| Ask for a portfolio with verifiable games/places | Accept "I'll do it for % of revenue" without a contract |
| Agree who owns the code/art (work-for-hire) in writing | Share your main account password; use group roles and Team Create permissions |
| Check references in the server's vouch channels | Assume a big server vets its members |

See [[Legal and Ops for Indie Software]] for contracts and IP assignment.

## Decision guide

| You want… | Go to |
|---|---|
| The correct API behaviour | Official docs (Creator Hub, Microsoft Learn, Godot Docs, MDN) |
| A guided beginner path | Roblox Coding Fundamentals, Unity Learn, GDQuest, BrawlDev |
| Help with a bug | DevForum / r/robloxgamedev / C# Discord with a minimal repro |
| To hire a scripter or builder | RoDevs, HiddenDevs (with milestones) |
| Market data before building | GameDiscoverCo, Roblox Creator Analytics, [[Trending Genres and Top Games 2025-2026]] |
| Selling-software advice | Indie Hackers, [[Selling Apps MOC]] |

## Worked example — commissioning a 30-icon Roblox UI set through a hiring server

Goal: a unique, ownable set of 30 HUD and shop icons for a simulator, at quality the free sets can't reach.

1. **Brief** (one shared doc): list of 30 icons with names, display size (64 px on phone), style references (two screenshots of your own mock-ups, not another game's icons), palette tokens (`#FFC800` coins, `#2B8CFF` gems, outline `#1B1B2F`), file spec: PNG 256×256 transparent plus layered source (.fig or .psd), deadline.
2. **Post** in RoDevs' or HiddenDevs' hiring channel with the brief link, budget range, and "milestone payments, rights assigned on payment".
3. **Vet** two or three artists: portfolio with verifiable published games, vouches in the server, no requests to run files or "test places".
4. **Agree terms in writing** using the table above: assignment of copyright to you on full payment, exclusivity, sources included, no third-party or free-tier AI content, portfolio use allowed after launch.
5. **Milestones:** 3 sample icons (30%) → remaining 27 first pass (40%) → revisions and source files (30%). Pay via a method with dispute options, or Robux through a group payout with the terms pinned in the thread.
6. **Licence check on delivery:** open the source file and look for embedded stock elements, fonts, or text layers in a non-OFL font. Ask "any AI used?" again if strokes look generated.
7. **Ship:** pack into a sheet and upload under the group (see [[Icon Libraries]]). Store the signed assignment and invoice in `licence-proof/commissions/`.
8. **Credit:** optional; many artists appreciate a line in the Credits panel. Record it in `CREDITS.md` as "Commissioned, rights assigned 2026-11-28".

## What great looks like (using these sources well)

An AI or developer using this note well should be able to show:

- [ ] **Every API claim traced to an official page** (Creator Hub, Microsoft Learn, Godot/Unity docs, MDN, Discord Developer docs) with the date checked — community posts only as supporting evidence.
- [ ] **Tutorial date and engine version checked** before copying code (Roblox: post-2023; Godot: 4.x not 3.x; Unity: 6.x; discord.js: v14; React: 19; .NET: 8/9/10).
- [ ] **Questions asked with a minimal repro** (template below) and the answer linked back into the project notes.
- [ ] **Hiring done with a written brief, milestones and rights assignment**, never by running a stranger's files.
- [ ] **A "changes" feed** followed for each platform in use (DevForum announcements, Godot blog, Unity blog, .NET blog, Discord developer changelog), so breaking changes are seen before users report them.

## Source trust ladder

| Rank | Source type | Trust for… | Typical failure |
|---|---|---|---|
| 1 | Official reference docs and changelogs | Limits, API signatures, policies | Lags new betas; examples minimal |
| 2 | Official announcement threads (DevForum, Godot/Unity/.NET blogs, Discord changelog) | What changed and when | Beta details change before release |
| 3 | Maintainer READMEs and release notes (Rojo, discord.js, Tailwind) | Tool usage and breaking changes | Assume latest version |
| 4 | Well-known educators (GDQuest, BrawlDev, Josh Comeau, Microsoft MVPs) | Patterns and walkthroughs | Outdated after major versions |
| 5 | Forum/Reddit/Discord answers | Workarounds, real-world gotchas | Unreviewed, often version-specific |
| 6 | AI chat answers without citations | Starting points only | Plausible but invented APIs and limits |

If two sources disagree, the higher rank wins unless the lower one is newer and cites a change.

## Discord bot and community-tool developers

| Name | What it's for | Free/Paid | Link |
|---|---|---|---|
| Discord Developer Portal docs + changelog | API reference, interactions, Components V2, Activities, monetisation (App Subscriptions) | Free | https://discord.com/developers/docs |
| Discord Developers server | Official server for API announcements and help | Free | Linked from the developer docs |
| discord.js guide + server | Node bot library (v14), slash commands, collectors, sharding | Free | https://discordjs.guide |
| discord.py docs + server | Python bot library, `app_commands` | Free | https://discordpy.readthedocs.io |
| Discord.Net / DSharpPlus | C# bot libraries | Free | https://docs.discordnet.dev , https://dsharpplus.github.io |
| Sapphire framework | Opinionated discord.js framework | Free | https://sapphirejs.dev |
| r/Discord_Bots | Community Q&A and showcases | Free | https://reddit.com/r/Discord_Bots |

Build guides in this vault: [[Discord Bots Build Guide]], [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]], [[Discord Bot Architecture and Scaling]], [[Discord Bot Security, Permissions and Abuse Prevention]].

## Mobile (Expo, Flutter, native)

| Name | What it's for | Free/Paid | Link |
|---|---|---|---|
| Expo docs + blog (SDK release notes) | React Native with Expo, EAS Build/Submit/Update | Free | https://docs.expo.dev |
| React Native docs + "This Week in React" newsletter | Core RN and ecosystem news | Free | https://reactnative.dev , https://thisweekinreact.com |
| Flutter docs + Flutter YouTube ("Widget of the Week", "Decoding Flutter") | Flutter widgets and architecture | Free | https://docs.flutter.dev |
| Apple Developer docs, HIG, WWDC videos | iOS APIs, design, review rules | Free | https://developer.apple.com |
| Android Developers + Now in Android | Kotlin/Compose, Play policies | Free | https://developer.android.com |
| r/reactnative, r/FlutterDev, r/iOSProgramming, r/androiddev | Community Q&A | Free | Reddit |

Vault paths: [[Mobile App Build Walkthrough with Expo]], [[Mobile App Build Walkthrough with Flutter]], [[App Dev Learning Resources]].

## Platform change feeds (subscribe once)

| Platform | Feed | Why it matters |
|---|---|---|
| Roblox | DevForum **Announcements** category (RSS), Creator Roadmap threads | Policy (age, monetisation), API deprecations, Studio features |
| Godot | godotengine.org blog (release, RC, maintenance posts) | Upgrades can change scene files (4.6 added unique node IDs) |
| Unity | Unity blog + release notes; LTS list | LTS choice, licensing/terms changes (e.g. AI-training and agent rules in the Unity Terms) |
| .NET / Windows | .NET blog, Windows App SDK release notes | Yearly .NET releases (LTS every other year), WinUI changes |
| Web | web.dev "Baseline" posts, Chrome/Firefox/Safari release notes, State of CSS/JS | When a feature is safe to use without polyfills |
| Discord | Developer changelog | Intents, rate limits, components, monetisation rules |
| Stores | Apple News & Updates, Google Play policy updates, Steamworks news | Review rule changes, deadlines |

Tip: send all feeds into one RSS reader or a private Discord channel via a webhook; skim weekly.

## Question template (copy this)

~~~text
**Goal:** what I'm trying to do (one sentence)
**Environment:** Roblox Studio 0.7xx / Godot 4.6.2 / Unity 6000.3.x / discord.js 14.x / .NET 9 — OS
**What I tried:** links to docs read + the code below
**Minimal repro (10–30 lines):**
```lua
-- smallest code that shows the problem
```
**Expected:** …
**Actual (exact error text / screenshot):** …
**Already ruled out:** …
~~~

Never include keys, cookies, tokens or `.ROBLOSECURITY` — replace with `YOUR_API_KEY`.

## Using AI assistants as a learning tool (without learning wrong things)

| Do | Don't |
|---|---|
| Ask for an explanation **plus the official doc link**, then open the link | Accept API names or limits without a citation |
| Paste the exact error and versions | Ask "why doesn't it work" with no code |
| Ask it to write tests for the behaviour you expect, then run them | Trust code that was "not run" — run it |
| Use it to compare two approaches, then read both docs | Let it pick deprecated APIs (`wait()`, discord.js v12 syntax, Godot 3 `yield`) |
| Give it context files ([[Giving AI the Right Context]]) | Paste secrets or private user data |

Vault paths for AI-assisted work: [[Agentic Coding Workflow - Plan, Build, Verify]], [[Reviewing AI-Generated Code Checklist]].

## 30-day learning plans (pick one, ship at the end)

| Goal | Week 1 | Week 2 | Week 3 | Week 4 (ship) |
|---|---|---|---|---|
| First Roblox game | Coding Fundamentals + BrawlDev beginner | Remotes, DataStores basics ([[Your First Roblox Game in a Weekend]]) | UI + monetisation basics | Publish an obby or tycoon to friends |
| First Godot game | GDQuest/Brackeys basics, Godot docs "Your first 2D game" | Scenes, signals, tilemaps | Juice and audio ([[Game Feel and Juice]]) | itch.io release + jam entry |
| First Discord bot | discord.js guide: slash commands, embeds | Buttons, modals, database | Permissions, rate limits, hosting | Invite to 2–3 servers, collect feedback |
| First WinUI utility | Microsoft Learn WinUI tutorial, WinUI Gallery | MVVM Toolkit, settings, tray | Packaging (MSIX/Velopack) | Release on GitHub/Store |
| First Expo app | Expo tutorial, navigation | State + storage + API | Push notifications, accessibility | TestFlight/Play internal testing |

## Second worked example — a developer new to Discord bots gets from zero to a reviewed bot in two weeks

1. **Day 1–2:** read Discord's "Getting started" and the discord.js guide's slash-command chapters; create the application, invite with the minimum scopes (`bot`, `applications.commands`).
2. **Day 3:** ask the first question in the discord.js server using the template above (Node and discord.js versions included) — answered in an hour because the repro was 20 lines.
3. **Day 4–7:** build features from [[Discord Bot Features That Make a Great Bot]]; compare against [[Discord Bot Teardowns - What the Top Bots Do Right]].
4. **Day 8:** security pass with [[Discord Bot Security, Permissions and Abuse Prevention]] — token in env vars, privileged intents only if needed.
5. **Day 9–10:** hire a designer for an avatar and banner through a community hiring channel; written brief, two milestones, rights assigned on payment (same rules as the icon commission above).
6. **Day 11–13:** post in r/Discord_Bots "feedback" thread and a small server; fix the top three complaints.
7. **Day 14:** subscribe to the Discord developer changelog feed so API changes don't break the bot silently.

## Common AI mistakes when recommending learning resources

| Mistake | Fix |
|---|---|
| Recommending tutorials for old versions (Godot 3, discord.js v12, Unity 2019) | State the version and prefer 2024+ material |
| Citing Discord member counts or prices as current | Mark them as listings that change; date them |
| Sending beginners to Stack Overflow for platform limits | Official docs first |
| Recommending "free" courses that are pirated uploads | Only official channels and storefronts |
| Inventing YouTube channels or Discord invites | Link only verified pages; otherwise say "search for…" |
| Ignoring the hiring-scam risk on Discord | Always include the safety rules |

## Pitfalls
- **Old tutorials** using deprecated APIs or removed assets — check upload date and API docs.
- **Copy-pasting free scripts** from Discord with `require(assetId)` backdoors.
- **Learning only from YouTube** without reading the docs — you miss limits (DataStore quotas, rate limits).
- **Hiring scams** (fake portfolios, malware "test" files, chargebacks).
- **Spending months in tutorials** — ship a tiny project after every course ([[Scope Control and Game Jams]]).
- **Commissioned art with no written rights** — the artist keeps copyright by default; get a signed assignment.
- **Artists reusing your commission** in another game — add an exclusivity line.
- **Hidden third-party content** (stock textures, free-tier AI, personal-use fonts) inside commissioned files — ask and inspect sources.

## FAQ

**Where do I find someone to make Roblox UI or models?** RoDevs and HiddenDevs hiring channels, the DevForum's collaboration category, or artists whose published games you can verify.

**Do I own art I paid for?** Not automatically — in the UK, US and most of the EU, copyright stays with a freelance creator unless it's assigned (in the UK and US, in signed writing); employees are different from freelancers, and US "work made for hire" covers commissioned art only in narrow cases with a written agreement. Get an assignment. See [[Legal and Ops for Indie Software]].

**Which source is most trustworthy for API questions?** Official docs (Creator Hub, Microsoft Learn, Godot Docs, MDN), then the DevForum's official announcement threads. YouTube is good for walkthroughs, not for limits.

**Are old Roblox tutorials still useful?** For ideas, yes; for code, check dates. Pre-2023 videos often use deprecated `wait()`, removed fonts and audio IDs that stopped working after the 2022 audio privacy change.

**Where can I learn Blender for Roblox assets for free?** Blender Guru's donut series for basics, Grant Abbitt for low-poly game assets, and Roblox's own art docs for export specs.

**Is it safe to open a place file someone sends me?** Treat it as untrusted: open it in a separate Studio session with no other places open, don't enable plugins it asks for, and inspect every script. Never run `.exe` files from strangers.

**How do I follow what changed on Roblox this month?** The DevForum announcements category and the roadmap/RDC threads linked above.

**What's the fastest way to keep up with platform changes?** One RSS reader (or a Discord webhook channel) fed by the official announcement feeds in the table above, skimmed weekly.

**Is it fine to learn mostly from AI assistants?** As a tutor, yes, if every API name and limit is checked against official docs and code is actually run. AI answers are rank 6 on the trust ladder.

**Where do Discord bot developers get help?** The library's own server and guide first (discord.js, discord.py), then the Discord Developers server for API questions.

## Unverified / changes fast
- Discord member counts and invite links; channel activity for listed YouTubers.
- Discord library doc URLs (Discord.Net, DSharpPlus, Sapphire) and the "This Week in React" newsletter — from knowledge, not re-checked 2026-12.
- Naavik's Roblox coverage; C# Discord size; Rojo community invite.

## Real-world references
- [[Blogs, Newsletters and Communities]] — the Reference Library's wider list of blogs and communities.
- [[Talks, Courses and Channels Worth Your Time]] — curated talks and channels across stacks.
- [[Reading List - Books for App and Game Developers]] — books to go deeper than tutorials.
- [[Official Documentation Directory]] — official doc entry points for every platform here.
- UK government copyright guidance (ownership, licensing and selling copyright): https://www.gov.uk/copyright
- Roblox DevForum: https://devforum.roblox.com
- Blender manual: https://docs.blender.org/manual/

## Sources
- UK copyright assignment needing writing and signature (Copyright, Designs and Patents Act 1988 s.90): from knowledge, not re-checked 2026-11-28
- US transfer needing a signed writing (17 U.S.C. §204(a)) and work-made-for-hire categories (§101): from knowledge, not re-checked 2026-11-30
- Learning-asset channels (Blender Guru, Grant Abbitt, CG Cookie, Blender Studio prices): from knowledge, **unverified** 2026-11
- Roblox docs and tutorials: https://create.roblox.com/docs/ , https://create.roblox.com/docs/en-us/tutorials , https://create.roblox.com/docs/tutorials/fundamentals/coding-1/coding-fundamentals , https://create.roblox.com/docs/tutorials/curriculums/curriculum-overview.md
- DevForum: https://devforum.roblox.com/t/creator-roadmap-2026-spring-update/4625473 , https://devforum.roblox.com/t/rdc26-what-we-announced/4865880 , https://devforum.roblox.com/t/scripting-resources-mega-list/664453
- Luau: https://luau.org
- Discord listings: https://discord.com/servers/hiddendevs-roblox-211228845771063296 , https://discord.com/servers/rodevs-roblox-developers-601117178896580608 , https://discord.com/servers/roblox-developers-server-1080384423083659274 , https://discord.com/servers/brawldevs-hideout-1162762428342358158 , https://discord.com/servers/redon-tech-536555061510144020 , https://thehiveindex.com/communities/hiddendevs-roblox/
- YouTube references: https://www.patreon.com/cw/BrawlDev/sitemap , https://www.creation.dev/tools/youtube-channels
- GameDiscoverCo: https://newsletter.gamediscover.co/about , https://podcasts.apple.com/us/podcast/id1617654665
- Game Developer: https://marketingkit.gamedeveloper.com/ , https://gdconf.com/article/gdc-side-quest-interview-finji-ceo-rebekah-saltsman-on-game-marketing/
- App newsletters: https://daily.dev/sources/iosdevweekly , https://fritz.ai/newsletters-for-mobile-development/ , https://www.github.com/ReactNativeNews/react-native-newsletter , https://packtmobilepro.substack.com
- Microsoft Learn, WinUI Gallery, Godot Docs, GDQuest, Brackeys, Unity Learn, Game Programming Patterns, Red Blob Games, Indie Hackers: from knowledge, not re-checked 2026-11

## Related
- [[Learning Resources]] · [[App Dev Learning Resources]] · [[UI Inspiration Galleries]]
- [[Roblox Dev Tooling]] · [[AI Tools for Devs & Artists]] · [[Godot 4 Crash Course]] · [[Unity 6 Crash Course]]
- [[Legal and Ops for Indie Software]] · [[Scope Control and Game Jams]] · [[Tools & Assets MOC]]
- [[Discord Bots Build Guide]] · [[Giving AI the Right Context]] · [[Agentic Coding Workflow - Plan, Build, Verify]] · [[Mobile App Build Walkthrough with Expo]]
