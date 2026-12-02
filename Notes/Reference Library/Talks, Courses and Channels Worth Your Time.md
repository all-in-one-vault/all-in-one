---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [reference-library, talks, courses, youtube, learning]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "Must-watch conference talks (GDC, Strange Loop, NDC, .NET Conf, Roblox RDC), the best free courses (CS50, The Odin Project, Full Stack Open, Microsoft Learn, web.dev, GDQuest, Roblox Creator Hub) and YouTube channels for C#/.NET, web, game dev and Roblox, each with why, the best first video or module, and a link."
use-when: ["picking a talk to watch on game feel, netcode or level design", "choosing a free course to learn web, C# or Godot from zero", "deciding which YouTube channels are worth following for C#, web, gamedev or Roblox", "checking whether a channel is still active before recommending it", "planning a weekend of focused video learning"]
stack: [csharp, dotnet, web, typescript, godot, unity, roblox, luau]
level: beginner
---

# Talks, Courses and Channels Worth Your Time

Conference talks, free structured courses and YouTube channels that are worth the hours, with the best first thing to watch for each. Talks age slowly and channels age fast, so each channel has an activity note.

> [!summary] TL;DR: the top 10 overall
> 1. **"Juice It or Lose It"** (Jonasson and Purho, GDC Europe 2012, free on GDC Vault). Thirty minutes that teach game feel better than most books.
> 2. **"'Overwatch' Gameplay Architecture and Netcode"** (Tim Ford, GDC 2017). ECS plus client prediction and server reconciliation, from a shipped AAA shooter. Free on GDC's YouTube.
> 3. **"Level Design Workshop: Designing 'Celeste'"** (Maddy Thorson, GDC 2017). How 300+ hard platforming screens were designed and iterated.
> 4. **CS50x** (Harvard, free). The best general CS foundation if you're self-taught.
> 5. **Full Stack Open** (University of Helsinki, free). Modern React, Node, TypeScript, testing and CI, with real exercises.
> 6. **web.dev Learn courses** (Google, free). Twelve courses on HTML, CSS, JS, accessibility and performance.
> 7. **GDQuest "Learn GDScript From Zero"** (free, open source). A 10-hour interactive intro to programming with Godot.
> 8. **Nick Chapsas** (YouTube). Current C#/.NET features, performance and ASP.NET Core in short videos.
> 9. **Sebastian Lague** (YouTube). "Coding Adventures" in Unity and C#. Still uploading in 2026, and the best inspiration for game and graphics programmers.
> 10. **BrawlDev** (YouTube). The best-structured current Roblox scripting series (Beginner then Advanced).

## Use this note when

- You want a talk or course on a specific topic and don't want to wade through low-quality search results.
- You're deciding which channels to follow, or checking that a channel you were told about is still active.
- You're an AI assistant recommending learning material and need the canonical talk for an idea (juice, rollback, ECS netcode, "simple vs easy").
- **Read instead:** books are in [[Reading List - Books for App and Game Developers]]. Blogs, newsletters and forums are in [[Blogs, Newsletters and Communities]]. Stack-specific mobile courses (SwiftUI, Compose, Expo, Flutter, Next.js Learn) are in [[App Dev Learning Resources]]. Roblox docs and the Roblox learning path are in [[Learning Resources]].

### What's new here compared with the existing learning notes

[[Learning Hubs & Communities]] lists GDC Vault, .NET Conf and several YouTubers by name, but has no specific talks and no "start with this video" picks. [[Learning Resources]] lists Roblox YouTubers but couldn't verify BrawlDev. [[App Dev Learning Resources]] covers official mobile and web courses. This note adds:
- **named, checked talks** with GDC Vault links;
- the **general free courses** (CS50, Odin, Full Stack Open, web.dev Learn, GDQuest's free app) that aren't in those notes;
- a **best entry point** for every channel;
- **activity checks** (Sebastian Lague and Fireship active in 2026; Strange Loop ended in 2023; Code Aesthetic unverified).

## How an AI should use this note

- **Open it when the user wants to learn a topic, not when the AI needs a fact.** For facts, go to [[Official Documentation Directory]]; talks are for ideas and mental models.
- **Pick by the "Why watch" column and the user's current project,** then give at most 2–3 items with a watch order. Never hand over the whole list.
- **Prefer entries with a checked link** (GDC Vault URLs, the RDC playlist, web.dev). Entries marked "from knowledge" or **unverified** need a quick search before you recommend them as current.
- **Check the year against the engine version.** Take ideas from a 2011–2018 talk, but rebuild the code with current APIs (Godot 4, Unity 6, the Roblox `task` library).
- **Pair every talk with a build task** (the 1:2 rule in Pitfalls) and with the matching vault note, e.g. Overwatch netcode → [[Multiplayer Netcode]].
- **Cite like this:** "Tim Ford, 'Overwatch Gameplay Architecture and Netcode', GDC 2017 (link in Talks note, checked 2026-11-28)".

## Conference talks

### GDC: game feel, design and postmortems

GDC Vault (https://gdcvault.com) has thousands of talks. Many are free, and the rest need a paid Vault subscription. GDC also posts many talks free on its YouTube channel (youtube.com/@Gdconf, from knowledge). Search by title.

| Talk | Speaker, event | Why watch | Length / cost | Link |
|---|---|---|---|---|
| **Juice It or Lose It** | Martin Jonasson and Petri Purho, GDC Europe 2012 (Independent Games Summit) | They take a plain Breakout clone and add tweening, squash and stretch, particles, screen shake, sound and colour one step at a time. You see each change land. The talk that named "juice" | About 15 min; free | https://gdcvault.com/play/1016487/Juice-It-or-Lose |
| **Don't Juice It or Lose It** | GDC Vault session (speaker not checked) | The counterpoint: when juice hides weak design or hurts readability. Watch right after the first one | Free/Vault (not checked) | https://gdcvault.com/play/1020861/Don-t-Juice-It-or |
| **The Art of Screenshake** | Jan Willem Nijman (Vlambeer), INDIGO 2013 | About 30 small tweaks that make a shooter feel powerful: bigger bullets, knockback, hit-stop, camera kick, permanence | About 45 min; free on YouTube (from knowledge, link not checked) | https://www.youtube.com/watch?v=AJdEqssNZ-U (confirmed 2026-12-01) |
| **Level Design Workshop: Designing 'Celeste'** | Matt (now Maddy) Thorson, GDC 2017 | How the team designed and iterated 300+ hard platforming screens: teaching through level design, tools, playtesting | Free (Vault + GDC YouTube) | https://gdcvault.com/play/1024307/Level-Design-Workshop-Designing-Celeste |
| **Building a Better Jump** | Kyle Pittman, GDC 2016 (from knowledge) | Maths for a jump you can tune by designer values (height, time to apex) instead of magic gravity numbers | Short; free (from knowledge) | https://www.youtube.com/watch?v=hG9SzQxaCm8 (confirmed 2026-12-01) |
| **Practical Procedural Generation for Everyone** | Kate Compton, GDC 2017 (from knowledge) | A clear mental model of procgen: what it's good at, and the "10,000 bowls of oatmeal" problem | Free on GDC YouTube (from knowledge) | https://www.youtube.com/watch?v=WumyfLEa6bU (confirmed 2026-12-01) |

**Hollow Knight:** no GDC talk by Team Cherry was found on 2026-11-28. The best first-hand material is the Game Informer feature "The Making of Hollow Knight" (2018). Team Cherry say keeping a sense of discovery while still giving players a useful map was their biggest design challenge. PC Gamer's map-design interview covers planning the world around the Crossroads.
- Game Informer: https://www.gameinformer.com/2018/10/16/the-making-of-hollow-knight
- PC Gamer: https://www.pcgamer.com/how-to-design-a-great-metroidvania-map

### GDC: networking and architecture

| Talk | Speaker, event | Why watch | Cost | Link |
|---|---|---|---|---|
| **'Overwatch' Gameplay Architecture and Netcode** | Timothy Ford (Blizzard), GDC 2017 | ECS (entity component system) in a shipped game, then how the same design supports client-side prediction, server reconciliation and mis-prediction rollback. Essential before you write any multiplayer movement | Free (GDC YouTube) | https://gdcvault.com/play/1024001 |
| **Networking Scripted Weapons and Abilities** | Dan Reed (Blizzard), GDC 2017 | The companion talk: how Overwatch's scripted abilities are predicted and replicated | Vault (free status not checked) | https://gdcvault.com/play/1024653/Networking-Scripted-Weapons-and-Abilities |
| **8 Frames in 16ms: Rollback Networking in Mortal Kombat and Injustice 2** | Michael Stallone (NetherRealm), GDC 2018 (from knowledge) | How rollback netcode works in a real fighting game, and what it costs in CPU and engineering | Free on GDC YouTube (from knowledge) | https://www.youtube.com/watch?v=7jb0FOcImdg (confirmed 2026-12-01) |
| **I Shot You First: Networking the Gameplay of Halo: Reach** | David Aldridge (Bungie), GDC 2011 (from knowledge) | Prioritising replication, hiding latency, and what to trust the client with in a fast shooter | Free on GDC YouTube (from knowledge) | https://www.youtube.com/watch?v=h47zZrqjgLc (confirmed 2026-12-01) |

How these map to the vault: [[Multiplayer Netcode]], [[Game Architecture - Loop, Systems and ECS]], [[Remotes and Networking Patterns]] (Roblox), [[Combat, Hitboxes and Server Authority]].

### Software engineering conferences

| Talk / channel | Event | Why | Link |
|---|---|---|---|
| **Simple Made Easy**, Rich Hickey | Strange Loop 2011 (from knowledge) | "Simple" (not intertwined) is not "easy" (familiar). The vocabulary for arguing against needless complexity. Pairs with Ousterhout's book | Search title (InfoQ and YouTube copies exist; not checked) |
| **Strange Loop archive** | Strange Loop, 2009–2023. **2023 was the final edition** | Hundreds of talks on languages, distributed systems and tools. The archive stays on YouTube. Good closing talk: "A Long Strange Loop" by Alex Miller (2023) | https://thestrangeloop.com (archive); YouTube channel "Strange Loop Conference" |
| **NDC Conferences** (London, Oslo, Porto, etc.) | Yearly | The strongest .NET-centric general conference. Talks on C#, architecture, security and the web, posted free on YouTube. Start with Dylan Beattie's **"The Art of Code"** (from knowledge), a fun talk on what code is *for* | YouTube "NDC Conferences" (from knowledge) |
| **.NET Conf** | Microsoft, every November with the new .NET release | Official "what's new" for .NET, C#, ASP.NET Core, MAUI and Aspire. Watch the keynote and the C# language session each year | https://www.youtube.com/@dotnet (listed in [[Learning Hubs & Communities]]) |

### Roblox Developers Conference (RDC)

| Resource | Why | Link |
|---|---|---|
| **RDC 2025 YouTube playlist** (official, linked from the Creator Docs) | Keynotes, talks and Q&As: AI tools, IP licensing, safety, engine and economy changes | https://youtube.com/playlist?list=PLuEQ5BB-Z1PJ8Du1rJ_JaMpW1W_G2T_lm |
| **RDC page in the Creator Docs** | What RDC is and where recordings are posted | https://create.roblox.com/docs/creator-programs/rdc |
| **RDC 2025 newsroom post** | Roblox's own summary of the 2025 announcements | https://about.roblox.com/newsroom/2025/09/roblox-rdc-2025 |
| **RDC26 recap (DevForum)** | What was announced at RDC 2026 | https://devforum.roblox.com/t/rdc26-what-we-announced/4865880 (from [[Learning Hubs & Communities]]) |

**How to watch RDC:** skip the keynote hype and watch the engineering sessions on the systems you use (data stores, Server Authority, the Input Action System, monetisation policy). Then check the matching Creator Docs page, because talk details often change before release.

## Free structured courses

| Course | Provider | What you get | Best entry | Link |
|---|---|---|---|---|
| **CS50x** | Harvard (David Malan) | C, memory, algorithms, data structures, Python, SQL, web basics; weekly problem sets | Week 0 (Scratch) if you're new. Otherwise start at Week 1 (C) and do every problem set | https://cs50.harvard.edu/x/ (from knowledge). Related free tracks: CS50P (Python), CS50W (web), CS50G (games) |
| **The Odin Project** | Open-source community | A full web curriculum: Foundations, then a JavaScript or Ruby on Rails path. Heavy on building projects and using Git, with a big Discord | Foundations → "Full Stack JavaScript" path | https://www.theodinproject.com (from knowledge) |
| **Full Stack Open** | University of Helsinki | React, Node/Express, MongoDB, testing, TypeScript, GraphQL, React Native, CI/CD and containers. University-grade exercises, with optional credits | Parts 0–5, then Part 9 (TypeScript) | https://fullstackopen.com (from knowledge) |
| **web.dev Learn** | Google Chrome team | 12 courses: HTML, CSS, JavaScript, Accessibility, Performance, Images, Design, Forms, PWA, Privacy, Testing, AI | Learn CSS, then Learn Accessibility | https://web.dev/learn |
| **Microsoft Learn training** | Microsoft | Free modules and paths for C#, .NET, ASP.NET Core, Blazor, MAUI, Azure. The C# path is also the route to the free freeCodeCamp + Microsoft "Foundational C#" certification (from knowledge, **unverified** still offered) | "Get started with C#" path → ASP.NET Core or WinUI path | https://learn.microsoft.com/training/ (C#/.NET docs: https://learn.microsoft.com/dotnet/) |
| **GDQuest: Learn GDScript From Zero** | GDQuest | Free, open-source, 10-hour interactive app that teaches programming with GDScript. Runs in the browser or offline on Windows, macOS and Linux. Godot 4. It's the free first module of GDQuest's paid courses | Just start it; no install needed online | https://gdquest.itch.io/learn-godot-gdscript (source: https://github.com/GDQuest/learn-gdscript) |
| **GDQuest tutorials and paid courses** | GDQuest | Hundreds of free Godot tutorials. Paid course bundles (for example "The Great Godot 4 Starter Kit") | Free tutorials first | https://www.gdquest.com |
| **Godot Docs: "Your first 2D game"** | Godot | The official step-by-step "Dodge the Creeps" game | Getting Started → Your first 2D game | https://docs.godotengine.org |
| **Unity Learn** | Unity | Official pathways (Unity Essentials, Junior Programmer) | Unity Essentials → Junior Programmer | https://learn.unity.com |
| **Roblox Creator Hub tutorials** | Roblox | Coding Fundamentals plus single-task use-case tutorials and longer curricula | Coding fundamentals course | https://create.roblox.com/docs/en-us/tutorials (fundamentals: https://create.roblox.com/docs/tutorials/fundamentals/coding-1/coding-fundamentals) |
| **PortSwigger Web Security Academy** | PortSwigger | Free hands-on web security labs (SQLi, XSS, CSRF, access control, OAuth, JWT, request smuggling) | "Server-side topics" → SQL injection → Authentication | https://portswigger.net/web-security (from knowledge) |

**Pick one, not five.** For a C#/.NET developer adding web: Full Stack Open (Parts 0–5) *or* The Odin Project, not both. For Godot: GDQuest's free app, then the Godot Docs 2D tutorial. See [[Godot 4 Crash Course]] and [[Unity 6 Crash Course]] for this vault's own engine notes.

## YouTube channels

Activity was checked on 2026-11-28 where the "Activity" column says **checked**. Otherwise it's from general knowledge, or already noted as unverified in [[Learning Hubs & Communities]].

### C# and .NET

| Channel | Why | Best entry | Activity | Link |
|---|---|---|---|---|
| **Nick Chapsas** | Short, current videos on new C# and .NET features, performance (BenchmarkDotNet), ASP.NET Core and EF Core. He also runs the paid Dometrain courses | Search his channel for the "What's new in .NET" / C# version videos, then the performance ones | Active (general knowledge; **unverified** in this pass) | https://www.youtube.com/@nickchapsas |
| **Milan Jovanović** | Clean architecture, EF Core and ASP.NET Core patterns. Same author as The .NET Weekly newsletter | His newsletter "starter pack" reading path | Newsletter active (**checked**; 200+ issues) | https://www.milanjovanovic.tech |
| **IAmTimCorey** | Long, beginner-friendly C# and .NET walkthroughs | Any "C# from start to finish" style series | **Unverified** | YouTube: search "IAmTimCorey" |
| **dotnet (official)** | .NET Conf, On .NET, release overviews | The latest .NET Conf keynote | Active | https://www.youtube.com/@dotnet |

### Web and TypeScript

| Channel | Why | Best entry | Activity | Link |
|---|---|---|---|---|
| **Fireship** (Jeff Delaney) | "X in 100 seconds" and fast news on new tools. Good for knowing a tool exists; too shallow to learn it from. About 4M subscribers. Pro membership platform | Any "in 100 Seconds" video for a tool you're evaluating | **Checked:** active in 2026. No ownership change found; content has shifted toward AI tools | YouTube: search "Fireship"; https://fireship.io (from knowledge) |
| **Theo (t3.gg)** | Opinionated takes on the TypeScript and React ecosystem, Next.js, hosting and AI tools | His create-t3-app / stack explainer videos | Active (general knowledge; **unverified**) | YouTube: search "Theo - t3.gg" |
| **Kevin Powell** | The best CSS teacher on YouTube: layout, flexbox, grid, container queries, modern CSS | His flexbox and grid series, then "modern CSS" videos | Active (general knowledge) | YouTube: search "Kevin Powell CSS" |
| **Josh W. Comeau** | Mostly a **blog and courses**, not YouTube. Interactive articles on CSS, React and animation | Blog: "An Interactive Guide to Flexbox" (from knowledge); courses page | Courses listed (**checked**) | https://www.joshwcomeau.com |
| **Code Aesthetic** | Animated essays on code style: naming, nesting, comments, inheritance vs composition, dependency injection | Any video; there are only a few | **Unverified.** Couldn't confirm recent uploads. Treat it as a small finished set of videos (from knowledge, 2022–2023) | YouTube: search "Code Aesthetic" |

### Game development (Godot, Unity, general)

| Channel | Why | Best entry | Activity | Link |
|---|---|---|---|---|
| **Sebastian Lague** | "Coding Adventures": building things from scratch in Unity/C# (ray tracing, fluid sim, terrain, Rubik's cube solver, audio). Teaches how to *think* about hard problems | Any Coding Adventure; the fluid simulation and ray-tracing ones are favourites | **Checked:** active in 2026 ("Analyzing Audio" Mar 2026, "Synthesizing Musical Instruments" Apr 2026, a Rubik's Cube solver follow-up Jun 2026, a Vulkan graphics library video Jul 2026) | YouTube: search "Sebastian Lague" |
| **Brackeys** | The classic Unity channel. Returned in 2024 with Godot tutorials | His 2024 Godot beginner video | Back since 2024 (per [[Learning Hubs & Communities]]) | https://www.youtube.com/@Brackeys |
| **GDQuest** | Godot tutorials, from beginner to production patterns (state machines, AI, shaders) | The free Learn GDScript app first, then their YouTube "Godot 4" tutorials | Active (site live, **checked**) | https://www.gdquest.com |
| **Game Maker's Toolkit** (Mark Brown) | Video essays on game design: difficulty, level design, accessibility, game feel. Also his own game-dev diary series and the GMTK Game Jam | "What Makes Celeste's Assist Mode Special" or any "Boss Keys" entry (from knowledge) | Active (general knowledge; **unverified**) | YouTube: search "Game Maker's Toolkit" |
| **GDC (official)** | Hundreds of full talks, free | The talks listed above | Active | YouTube: search "GDC" |

### Roblox

| Channel | Why | Best entry | Activity | Link |
|---|---|---|---|---|
| **BrawlDev** | Structured Beginner and Advanced scripting series (pathfinding, raycasting, physics, DataStores). Patreon has early uploads and place files | Beginner series episode 1, in order | Active (Patreon, per [[Learning Hubs & Communities]]) | https://www.patreon.com/cw/BrawlDev |
| **TheDevKing** | Luau from basics to advanced | His beginner scripting playlist | **Unverified** current activity | YouTube: search "TheDevKing" |
| **AlvinBlox** | The most often recommended beginner channel on the DevForum: game-building series and fundamentals | His beginner scripting series | **Unverified** current activity | YouTube: search "AlvinBlox" |
| **GnomeCode / Suphi Kaner** | Advanced scripting and system design | After BrawlDev Advanced | **Unverified** (listed in [[Learning Resources]]) | YouTube |

**Roblox tutorial age check:** prefer videos from 2024 onward. Older ones use `wait()`, `spawn()`, `Humanoid:LoadAnimation`, legacy body movers or ProfileService. The full "is this tutorial outdated?" table is in [[Learning Resources]].

## Decision guide

| If you want to... | Watch / take |
|---|---|
| Make your game feel better this week | Juice It or Lose It → The Art of Screenshake → [[Game Feel and Juice]] |
| Build multiplayer movement or combat | Overwatch Gameplay Architecture and Netcode → 8 Frames in 16ms (if fighting or rollback) → [[Multiplayer Netcode]] |
| Design better levels | Designing 'Celeste' → GMTK "Boss Keys" / level-design essays |
| Get a CS foundation as a self-taught dev | CS50x |
| Learn modern full-stack web | Full Stack Open (or The Odin Project) + web.dev Learn CSS |
| Learn Godot from zero | GDQuest Learn GDScript From Zero → Godot Docs 2D tutorial → Brackeys Godot video |
| Keep up with C#/.NET | .NET Conf each November + Nick Chapsas |
| Learn Roblox scripting properly | Roblox Coding Fundamentals → BrawlDev Beginner → BrawlDev Advanced |
| Keep up with Roblox platform changes | RDC playlist + DevForum announcements |
| Learn web security by doing | PortSwigger Web Security Academy |
| Argue for simpler code | Simple Made Easy |

## Start here if you only have a weekend

**Saturday: games (about 5 hours)**
1. Juice It or Lose It (15 min), then The Art of Screenshake (45 min). Write down ten juice ideas for your current game.
2. Designing 'Celeste' (about 1 h). Then design three screens of your game that each teach one mechanic.
3. Overwatch Gameplay Architecture and Netcode (about 1 h). If you build on Roblox, read [[Remotes and Networking Patterns]] next and compare: Roblox does replication for you, but prediction and validation are still your job.
4. Implement two juice ideas (2 h). Building beats watching.

**Sunday: code and web (about 5 hours)**
1. Simple Made Easy (1 h).
2. web.dev Learn CSS: the Box Model, Layout, Flexbox and Grid modules (2 h).
3. Pick your track and do one hour: Full Stack Open Part 0–1 (web), GDQuest Learn GDScript lessons 1–10 (Godot), or BrawlDev Beginner episodes 1–3 (Roblox).
4. Watch one Nick Chapsas video on a C# feature you haven't used, and use it in your code (1 h).

## Worked example

**Task:** a 4-week, evenings-only plan to understand netcode well enough to build a server-authoritative Roblox combat game.

| Week | Watch (from this note) | Build (2 hours per hour watched) | Vault note to read alongside |
|---|---|---|---|
| 1 | "Overwatch Gameplay Architecture and Netcode" (Ford, GDC 2017) | A Roblox test place where the client sends inputs only and the server moves the character and replies with state | [[Multiplayer Netcode]], [[Remotes and Networking Patterns]] |
| 2 | "I Shot You First" (Halo: Reach, GDC 2011; search the title, link not checked) | Client-side prediction of a dash ability, with the server correcting the position when it disagrees | [[Combat, Hitboxes and Server Authority]] |
| 3 | "Networking Scripted Weapons and Abilities" (Reed, GDC 2017) | Server hit validation with a latency allowance; log every rejected hit | [[Architecture Case Studies - Games and Roblox]] (Overwatch and Valorant entries) |
| 4 | RDC 2025 playlist: pick the engine/networking sessions only | Stress-test with 2–3 alt clients and network emulation in Studio; write down what broke | [[Testing Roblox Games]] |

Rules for the plan:
- Before week 1, check the Overwatch talk is still free on GDC's YouTube (free-vs-Vault status changes).
- Take the ideas, not the code. Overwatch is C++/ECS; on Roblox the same idea becomes RemoteEvents plus server-owned state.
- Skip BrawlDev's beginner series if the basics are already known; use its Advanced series only for a specific gap.

---

## How to use these references (quality bar)

Talks and courses teach ideas well and APIs badly: the idea lasts, the code on the slides ages. Before a talk shapes a build:

- [ ] **Link checked** (the script below) — talks get re-uploaded, made private or moved behind the GDC Vault.
- [ ] **Year noted next to the idea.** A 2011 networking talk is still right about prioritisation; its engine code is not current.
- [ ] **Idea written as a rule you can test**, e.g. "jump apex gravity is lower than fall gravity" or "replicate what the player is looking at first". If it cannot be tested, it is inspiration, not a requirement.
- [ ] **Tutorial code checked against current APIs** (Godot 4, Unity 6, Luau with `task.*`, discord.js 14, React 19).
- [ ] **One course at a time, finished.** Half of three courses teaches less than one whole one.
- [ ] **What was learned saved in the vault** with the talk link and year.

What great looks like: a design note or ADR that says "camera trauma shake after Eiserloh (GDC 2016)", lists the two or three tunable values it implies, and has a test or playtest checklist that checks them.

## More talks (added 2026-12-01)

Every YouTube link here was confirmed on 2026-12-01 through YouTube's public oEmbed endpoint (title and uploader), so each one points at the talk named.

### Game feel, animation and cameras

| Talk | Speaker, event | Why watch | Link |
|---|---|---|---|
| **Math for Game Programmers: Juicing Your Cameras With Math** | Squirrel Eiserloh, GDC 2016 | Trauma-based screen shake with Perlin noise, smoothing, framing — the standard approach to camera shake | https://www.youtube.com/watch?v=tu-Qe66AvtY |
| **Animation Bootcamp: An Indie Approach to Procedural Animation** | David Rosen (Wolfire), GDC 2014 | Convincing character animation from a handful of poses plus procedural blending — ideal for small teams | https://www.youtube.com/watch?v=LNidsMesxSE |

### Software design and thinking

| Talk | Speaker, event | Why watch | Link |
|---|---|---|---|
| **Inventing on Principle** | Bret Victor, CUSP 2012 | Immediate feedback in tools; the inspiration behind live-reload editors and many "instant preview" features | https://www.youtube.com/watch?v=PUv66718DII (an unofficial re-upload; the official upload was not confirmed) |
| **Hammock Driven Development** | Rich Hickey, Clojure/conj 2010 | How to think about a problem before coding it: state the problem, gather input, sleep on it | https://www.youtube.com/watch?v=f84n5oFoZBc |
| **The Mess We're In** | Joe Armstrong, Strange Loop 2014 | Why software gets complex, from Erlang's creator; good grounding for simplicity arguments | https://www.youtube.com/watch?v=lKXe3HUG2l4 |
| **Boundaries** | Gary Bernhardt, SCNA 2012 | "Functional core, imperative shell": pure logic surrounded by thin I/O — a testable shape for apps, bots and game systems | https://www.destroyallsoftware.com/talks/boundaries |
| **Wat** | Gary Bernhardt, CodeMash 2012 | Five minutes of JavaScript and Ruby type-coercion surprises — useful before trusting `==` anywhere | https://www.destroyallsoftware.com/talks/wat |

### Web runtime

| Talk | Speaker, event | Why watch | Link |
|---|---|---|---|
| **What the heck is the event loop anyway?** | Philip Roberts, JSConf EU 2014 | The clearest explanation of the call stack, task queue and why blocking code freezes UIs — also explains why a Node Discord bot stalls on sync work | https://www.youtube.com/watch?v=8aGhZQkoFbQ |
| **In The Loop** | Jake Archibald, JSConf.Asia 2018 | The follow-up: tasks vs microtasks vs `requestAnimationFrame`; needed for smooth animation | https://www.youtube.com/watch?v=cCOL7MC4Pl0 |

## More free and paid courses (added 2026-12-01)

All links returned HTTP 200 on 2026-12-01.

| Course | Provider | What you get | Cost | Link |
|---|---|---|---|---|
| **The Missing Semester of Your CS Education** | MIT | Shell, Vim, Git, debugging, profiling, security basics — the tooling courses skip | Free | https://missing.csail.mit.edu |
| **CS50's Introduction to 2D Game Development** | Harvard | Classic games rebuilt (Pong, Flappy Bird, Breakout, Mario, Zelda) with state machines and game loops | Free | https://cs50.harvard.edu/games/ |
| **Exercism** | Community | Small exercises with mentor feedback in 70+ languages, including C#, TypeScript, Python, Lua | Free | https://exercism.org |
| **freeCodeCamp** | Community | Certifications for responsive web, JavaScript, APIs | Free | https://www.freecodecamp.org/learn |
| **Nand2Tetris** | Shimon Schocken, Noam Nisan | Build a computer from logic gates to an OS; deep understanding of how code runs | Free (course) | https://www.nand2tetris.org |
| **Anthropic courses** | Anthropic (GitHub) | Notebooks on the Claude API, prompt engineering, tool use | Free | https://github.com/anthropics/courses |
| **Discord: Building your first Discord Bot** | Discord docs | The official quick-start for apps and bots | Free | https://discord.com/developers/docs/quick-start/getting-started |
| **Frontend Masters** | Frontend Masters (site now branded "Master.dev" in its title, 2026-12-01) | Deep paid workshops on JS, TypeScript, React, performance | Paid | https://frontendmasters.com |
| **CSS for JavaScript Developers** | Josh W. Comeau | Interactive CSS course | Paid | https://css-for-js.dev |

## More YouTube channels (added 2026-12-01)

Each handle returned a live channel page on 2026-12-01; current posting frequency was **not** measured.

| Channel | Area | Why | Link |
|---|---|---|---|
| **Zoran Horvat** | C# | Object-oriented and functional design in modern C#, refactoring | https://www.youtube.com/@zoranhorvat |
| **Raw Coding** | C#/.NET | ASP.NET Core internals, auth, middleware | https://www.youtube.com/@RawCoding |
| **Web Dev Simplified** | Web | Clear, short JS/CSS/React explanations | https://www.youtube.com/@WebDevSimplified |
| **Hussein Nasser** | Backend | Databases, proxies, protocols, connection pooling — backend fundamentals | https://www.youtube.com/@hnasr |
| **ThePrimeTime** | General | Opinionated reactions to engineering articles; good for discovering posts, not for learning APIs | https://www.youtube.com/@ThePrimeTimeagen |
| **Freya Holmér** | Game maths | Beautiful explanations of splines, vectors, shaders and the maths behind game tools | https://www.youtube.com/@FreyaHolmer |
| **Acerola** | Graphics | Shader and rendering deep dives (post-processing, water, dithering) | https://www.youtube.com/@Acerola_t |
| **Code Monkey** | Unity | Practical Unity tutorials and full courses | https://www.youtube.com/@CodeMonkeyUnity |
| **git-amend** | Unity | Intermediate-to-advanced Unity architecture (event buses, service locators, state machines) | https://www.youtube.com/@git-amend |
| **Under Ctrl** | Discord bots | discord.js bot tutorials (slash commands, handlers, databases) — check the discord.js version in each video | https://www.youtube.com/@UnderCtrl |
| **Sleitnick** | Roblox | From the author of Knit and RbxUtil: Luau, architecture, tooling | https://www.youtube.com/@Sleitnick |
| **B Ricey** | Roblox | Roblox scripting and game-making tutorials | https://www.youtube.com/@BRicey |

## Code: check that a video link still shows the right talk

Run on 2026-12-01 with three URLs: it returned the title and uploader for a live YouTube video and `HTTP 404` for a removed YouTube ID and for a Vimeo talk whose oEmbed was not available. Uses only the public oEmbed endpoints, no API key.

```python
"""Confirm a YouTube or Vimeo link still points at the talk you think it does.
Usage: python video_check.py URL [URL ...]"""
import json, sys, urllib.parse, urllib.request, urllib.error

ENDPOINTS = {"youtube.com": "https://www.youtube.com/oembed?format=json&url=",
             "youtu.be": "https://www.youtube.com/oembed?format=json&url=",
             "vimeo.com": "https://vimeo.com/api/oembed.json?url="}

def check(url):
    host = urllib.parse.urlparse(url).netloc.removeprefix("www.")
    base = next((v for k, v in ENDPOINTS.items() if host.endswith(k)), None)
    if not base:
        return f"{url}: no oEmbed endpoint known"
    try:
        req = urllib.request.Request(base + urllib.parse.quote(url, safe=""),
                                     headers={"User-Agent": "video-check"})
        with urllib.request.urlopen(req, timeout=15) as r:
            d = json.load(r)
        return f"{url}: '{d['title']}' by {d['author_name']}"
    except urllib.error.HTTPError as e:
        return f"{url}: HTTP {e.code} (removed, private or embedding disabled)"

if __name__ == "__main__":
    for u in sys.argv[1:]:
        print(check(u))
```

Check the uploader as well as the title: an official channel upload is more stable than a re-upload.

## Common AI mistakes when recommending talks and tutorials

| Mistake | Fix |
|---|---|
| Inventing a YouTube ID or quoting one from memory | Confirm with oEmbed or open the page; cite title + uploader |
| Recommending a Unity 2019 / Godot 3 / discord.js v12 tutorial for a new project | Filter by year; check the version shown in the video |
| Roblox tutorials using `wait()`, `spawn()`, `Humanoid:LoadAnimation` | Use `task.wait`, `task.spawn`, `Animator:LoadAnimation` |
| Treating a reaction or news channel as a learning resource | Use it to find articles; learn from docs and structured courses |
| Listing ten courses | Recommend one per goal, with the first module to start |
| Assuming GDC talks are free | Some are only in the paid GDC Vault; check before recommending |

## Second worked example: a two-week ramp-up for a first Discord bot in TypeScript

**Goal:** a developer who knows basic JavaScript wants to ship a moderation bot with slash commands and a small database.

1. **Day 1:** Discord's "Building your first Discord Bot" quick-start, end to end, to understand applications, tokens, intents and interactions.
2. **Day 2:** Philip Roberts' event-loop talk, then Jake Archibald's "In The Loop" — so the bot never blocks on synchronous work.
3. **Days 3–5:** the discord.js guide (check which version it targets) and one or two Under Ctrl videos for command handlers, checking each against discord.js 14 APIs.
4. **Days 6–8:** Gary Bernhardt's "Boundaries" — then structure the bot as a pure moderation core (rules, case logic) with thin Discord and database shells, so the core is unit-testable.
5. **Days 9–12:** build the bot from [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]].
6. **Days 13–14:** Hussein Nasser on connection pooling before adding Postgres; [[Discord Bot Security, Permissions and Abuse Prevention]] before inviting the bot anywhere.

## Pitfalls

- **Tutorial hell.** Watching 40 hours of video and shipping nothing. **Fix:** a 1:2 rule, two hours building for every hour watching. Finish each course module by changing the example into something of your own. See [[Scope Control and Game Jams]] and [[Finishing, Shipping and Killing Projects]].
- **Outdated tutorials.** Unity videos from before Unity 6, Godot 3 videos when you're on Godot 4 (`KinematicBody2D` became `CharacterBody2D`, `yield` became `await`), Roblox videos before the `task` library, .NET Framework-era C# videos. **Fix:** check the upload date and the engine/SDK version in the first minute. Then check the official docs.
- **Hype channels as a source of truth.** Fireship and Theo are great for awareness, but they're fast and opinionated. **Fix:** before you adopt a tool, read its docs and changelog. Don't decide from a 100-second video.
- **Old conference talks with old APIs.** The *ideas* in a 2012 or 2017 GDC talk still hold; the code and engine specifics may not. **Fix:** take the principle, then re-implement it with current APIs.
- **Paying before trying free.** CS50, Odin, Full Stack Open, web.dev, Microsoft Learn, GDQuest's free app and the Roblox tutorials are all free and good. **Fix:** only buy a paid course (Dometrain, GDQuest bundles, Josh Comeau) when a free one has run out for your level.
- **Following too many channels.** **Fix:** subscribe to at most two per area you're actively working in, and turn notifications off. Use the RSS approach in [[Blogs, Newsletters and Communities]].
- **Assuming a talk exists.** For example, there's no Team Cherry GDC postmortem for Hollow Knight. Use the interviews linked above.

## FAQ

**Which single talk best explains screen shake?**
Squirrel Eiserloh's "Juicing Your Cameras With Math" (GDC 2016): trauma value, noise-based shake, smoothing.

**Is there a free course on game programming fundamentals?**
CS50's Introduction to 2D Game Development (Harvard): classic games rebuilt with state machines and game loops.

**How do I know a talk link is still right?**
Run the oEmbed check above and compare the title and uploader with what the note says.

**I only have one evening. What should I watch?**
"Juice It or Lose It" for games (about 15 minutes) or the Overwatch netcode talk for multiplayer. For apps, start any CS50 or web.dev module you have not done.

**Are GDC talks free?**
Many are, on GDC's YouTube channel or free on the Vault. The status changes, so check the link before promising it is free.

**Is an old talk still worth watching?**
For ideas, yes: game feel, prediction and simplicity have not changed. For code and engine APIs, no. Rebuild with current versions.

**Which Roblox channel should a beginner start with?**
BrawlDev's Beginner series in order, then the Advanced one. The Creator Hub "Coding fundamentals" course is the official free alternative.

**Where do I find what Roblox announced this year?**
The RDC playlist and the RDC recap DevForum post listed under Roblox Developers Conference, plus [[Roblox Platform Changes and Roadmap 2025-2027]].

**Should I pay for a course?**
Only after the free ones run out for your level (CS50, Full Stack Open, web.dev, Microsoft Learn, GDQuest's free app). The Pitfalls section explains the order.

**How do I stop tutorials eating all my time?**
Use the 1:2 rule: two hours building for every hour watching, and change each example into something of your own.

**Why are some channels marked unverified?**
YouTube pages could not be fetched on 2026-11-28 (consent redirect), so their recent activity was not confirmed. Check the latest upload date before recommending one.

## Unverified / changes fast

- **Confirmed on 2026-12-01 via YouTube oEmbed (title + uploader):** The Art of Screenshake (Jan Willem Nijman, INDIGO Classes 2013, https://www.youtube.com/watch?v=AJdEqssNZ-U), Juice It or Lose It (https://www.youtube.com/watch?v=Fy0aCDmgnxg), Building a Better Jump (https://www.youtube.com/watch?v=hG9SzQxaCm8), Practical Procedural Generation for Everyone (https://www.youtube.com/watch?v=WumyfLEa6bU), 8 Frames in 16ms (https://www.youtube.com/watch?v=7jb0FOcImdg), I Shot You First (https://www.youtube.com/watch?v=h47zZrqjgLc), Overwatch Gameplay Architecture and Netcode (https://www.youtube.com/watch?v=W3aieHjyNvw), Simple Made Easy (Strange Loop channel, https://www.youtube.com/watch?v=SxdOUGdseq4). The GDC uploads now show the channel name "GDC Festival of Gaming".
- **Previously listed as from general knowledge (kept for the record):** The Art of Screenshake (INDIGO 2013), Building a Better Jump (GDC 2016), Practical Procedural Generation for Everyone (GDC 2017), 8 Frames in 16ms (GDC 2018), I Shot You First (GDC 2011), Simple Made Easy (Strange Loop 2011), The Art of Code (NDC), the CS50/Odin/Full Stack Open URLs, the PortSwigger Academy URL, and the freeCodeCamp + Microsoft Foundational C# certification.
- **Free-vs-Vault status** of each GDC talk changes. Some free talks move to the paid Vault, and some paid ones get posted to YouTube.
- **Channel activity is unverified** for Nick Chapsas, Theo, Kevin Powell, IAmTimCorey, Game Maker's Toolkit, TheDevKing, AlvinBlox, GnomeCode, Suphi Kaner and Code Aesthetic. YouTube pages couldn't be fetched directly (a consent redirect blocked it).
- **Fireship subscriber counts** differ by stats site (3.3M to 4.2M).
- **GDQuest:** the newest Learn GDScript release found was 1.5.2 (Nov 2023). It still works with Godot 4, but check for a newer one. Course bundle prices change.
- **Inventing on Principle:** the working YouTube link is an unofficial re-upload; the Vimeo upload's oEmbed returned 404 on 2026-12-01.
- **Channels added 2026-12-01:** live pages confirmed; posting frequency not measured. A `ByteBlox-Roblox` handle guess returned 404 and was not listed.
- **Frontend Masters** page title read "Master.dev" on 2026-12-01 — a possible rebrand, not confirmed.
- **RDC 2026 playlist:** not checked. Use the Creator Docs RDC page to find the newest one.

## Sources

- 2026-12-01: YouTube oEmbed (`youtube.com/oembed`) for every YouTube link added or confirmed that day; HTTP status checks for course sites, destroyallsoftware.com talk pages and YouTube channel handles.

- Juice It or Lose It: https://gdcvault.com/play/1016487/Juice-It-or-Lose and https://gdcvault.com/play/1016789/Juice-It-or-Lose confirmed GDC Europe 2012, speakers and free video (checked 2026-11)
- Don't Juice It or Lose It: https://gdcvault.com/play/1020861/Don-t-Juice-It-or (listing exists; 2026-11)
- Overwatch: https://gdcvault.com/play/1024001 confirmed the title, Timothy Ford and GDC 2017. Game Developer said it's free on GDC's YouTube (2026-11)
- Networking Scripted Weapons and Abilities: https://gdcvault.com/play/1024653/Networking-Scripted-Weapons-and-Abilities (2026-11)
- Designing 'Celeste': https://gdcvault.com/play/1024307/Level-Design-Workshop-Designing-Celeste confirmed GDC 2017, 300+ stages, free on GDC YouTube (2026-11)
- Hollow Knight: https://www.gameinformer.com/2018/10/16/the-making-of-hollow-knight and https://www.pcgamer.com/how-to-design-a-great-metroidvania-map. No GDC talk found (2026-11)
- Strange Loop ended in 2023: https://thestrangeloop.com , https://blog.testdouble.com/field-reports/the-final-strange-loop/ (2026-11)
- RDC: https://create.roblox.com/docs/creator-programs/rdc (links the RDC 2025 playlist) and https://about.roblox.com/newsroom/2025/09/roblox-rdc-2025 (2026-11)
- web.dev Learn: https://web.dev/learn (12 courses; 2026-11)
- GDQuest: https://gdquest.itch.io/learn-godot-gdscript , https://github.com/GDQuest/learn-gdscript , https://www.gdquest.com confirmed free, open source, 10 hours, Godot 4, offline since 1.1.0 (2026-11)
- Sebastian Lague 2026 uploads: https://rosetta.to/u/sebastianlague and https://gamedev.net/news/3733-coding-adventure-improving-my-rubiks-cube-solver/ (2026-11)
- Fireship activity: https://creatordb.app/creatorstats/fireship/ , https://developereducators.com/channel/fireship/ (aggregators, weak signal; 2026-11)
- Milan Jovanović / The .NET Weekly: https://milanjovanovic.tech/newsletter/starter-pack (2026-11)
- Josh W. Comeau courses: https://www.joshwcomeau.com/courses/ (2026-11)
- BrawlDev, Brackeys, Roblox tutorials and YouTube age caveats: from [[Learning Hubs & Communities]] and [[Learning Resources]] (checked there 2026-11)

## Related

- [[Reading List - Books for App and Game Developers]] · [[Blogs, Newsletters and Communities]]: the rest of the Reference Library
- [[Learning Hubs & Communities]] · [[App Dev Learning Resources]] · [[Learning Resources]]
- Games: [[Game Feel and Juice]] · [[Multiplayer Netcode]] · [[Game Programming Patterns]] · [[Godot 4 Crash Course]] · [[Unity 6 Crash Course]] · [[Scope Control and Game Jams]]
- Roblox: [[Luau Language Essentials]] · [[Remotes and Networking Patterns]]
- Discord: [[Discord Bots Build Guide]] · [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]] · [[Discord Bot Security, Permissions and Abuse Prevention]]
- Code: [[Modern CSharp Cheat Sheet]] · [[Modern HTML and CSS Features]] · [[TypeScript Essentials for Apps]]
