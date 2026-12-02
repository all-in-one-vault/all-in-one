---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [reference-library, blogs, newsletters, communities, learning]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "The engineering blogs (Cloudflare, Stripe, Figma, Discord, Roblox, .NET, The Old New Thing, Andrew Lock, Steve Gordon, Julia Evans, Dan Luu, Simon Willison, Josh Comeau, web.dev), newsletters (TLDR, Bytes, JavaScript Weekly, The .NET Weekly, Pointer, Indie Hackers) and communities (Reddit, DevForum, C# Discord, Godot Forum, Indie Hackers, Hacker News) worth following, rated for signal-to-noise, with best first posts, links and etiquette."
use-when: ["setting up an RSS or newsletter diet that keeps you current without drowning", "finding a real-world engineering write-up on storage, multiplayer, outages or performance", "choosing where to ask a C#, web, Godot, Unity or Roblox question", "posting a launch or Show HN without breaking community rules", "checking whether a newsletter is still running and how sponsor-heavy it is"]
stack: [csharp, dotnet, web, typescript, godot, unity, roblox]
level: beginner
---

# Blogs, Newsletters and Communities

Where to read real engineering write-ups, which newsletters are worth the inbox space, and where to ask questions or launch. Each entry has a **signal-to-noise** rating:

| Rating | Meaning |
|---|---|
| **High** | Nearly every post is worth reading; follow everything |
| **Medium** | Good posts mixed with marketing, news or beginner churn; skim titles |
| **Low** | Mostly noise; use search, not a feed |

> [!summary] TL;DR: the top 10 overall
> 1. **Cloudflare Blog.** Deep, honest outage postmortems and networking and security internals. High signal.
> 2. **.NET Blog** (devblogs.microsoft.com/dotnet). Release notes, and Stephen Toub's yearly "Performance Improvements in .NET" mega-posts.
> 3. **Andrew Lock (andrewlock.net).** The best ASP.NET Core and .NET internals blog. Long series that go deep.
> 4. **The Old New Thing** (Raymond Chen). Why Windows and Win32 behave the way they do. Essential for desktop devs.
> 5. **Julia Evans (jvns.ca).** Clear, friendly explanations of DNS, HTTP, Git, the terminal and debugging.
> 6. **Simon Willison (simonwillison.net).** The most reliable daily source on LLMs and AI tools for developers.
> 7. **Figma and Discord engineering posts.** "How Figma's multiplayer technology works" and "How Discord Stores Trillions of Messages" are textbook system-design reads.
> 8. **JavaScript Weekly** and **The .NET Weekly.** One weekly email each for the two main stacks.
> 9. **Roblox DevForum** (announcements and release notes). The only reliable source for Roblox platform changes.
> 10. **Hacker News, read with the guidelines.** The best launch venue for dev tools. Read the guidelines and the Show HN rules before you post.

## Use this note when

- You want to stay current without spending hours a day.
- You need a real-world write-up (outage, storage migration, multiplayer sync, performance work) to learn from or to point an AI at.
- You need to ask a question and want the community most likely to give a good answer.
- You're about to launch on Hacker News, Reddit or Indie Hackers.
- **Read instead:** books are in [[Reading List - Books for App and Game Developers]]. Talks, courses and YouTube are in [[Talks, Courses and Channels Worth Your Time]]. Roblox Discords (HiddenDevs, RoDevs), hiring safety and game-industry newsletters (GameDiscoverCo, Game Developer, Deconstructor of Fun) are in [[Learning Hubs & Communities]]. Mobile release-note feeds are in [[App Dev Learning Resources]].

### What's new here compared with the existing learning notes

[[Learning Hubs & Communities]] lists communities and game-industry newsletters, and [[App Dev Learning Resources]] lists mobile release-note feeds. Neither covers **company engineering blogs** or **individual expert blogs**, **general dev newsletters** (TLDR, Bytes, JavaScript Weekly, Pointer, The .NET Weekly), **signal-to-noise ratings**, **Hacker News and Reddit etiquette** for launches, or a **reading routine**. This note adds those, and doesn't repeat the Roblox Discord and hiring material.

## How an AI should use this note

- **Open it when the user wants to keep up with a stack, research how a company solved something, or pick where to launch or ask for help.**
- **For a design question, search the company engineering blogs first** (Cloudflare, Figma, Discord, Stripe-style posts), then the matching case study in [[Architecture Case Studies - Web, Backend and SaaS]] or [[Architecture Case Studies - Desktop, Editors and Security Apps]].
- **Treat blogs as dated evidence.** Note the post date; a 2019 performance post may describe a runtime that has since changed. Confirm API details in the official docs.
- **For community launches, read the etiquette subsections before drafting any post** (Hacker News, Reddit). Never post on the user's behalf; draft only.
- **Pick at most one blog and one newsletter per active stack** for the example feed; the RSS section shows how.
- **Cite like this:** "Author, 'Post title', Blog, date (via Blogs note, checked 2026-11-28)". Quote no more than a short line.

## Company engineering blogs

Company blogs are partly marketing, but the best engineering posts are detailed write-ups of real systems at scale, often with numbers.

| Blog | Why read it | Best first posts | Signal | Link |
|---|---|---|---|---|
| **Cloudflare Blog** | Networking, TLS, DDoS, Workers, Rust. **Public incident postmortems** that show minute-by-minute what failed and why | Any post-incident report; their posts on post-quantum TLS | High (skip product launch posts) | https://blog.cloudflare.com |
| **Stripe Engineering** | API design, idempotency, reliability, payments infrastructure. The idempotency-key pattern is widely copied | Their posts on idempotency and API versioning (from knowledge) | High, but posts are rare | https://stripe.dev/blog/topic/engineering (stripe.com/blog/engineering redirected here on 2026-12-01) (from knowledge, not re-checked) |
| **Figma Blog (engineering posts)** | Multiplayer editing, real-time sync, autosave, WebAssembly and rendering. The best public material on building a collaborative editor | "Multiplayer editing in Figma", "Realtime editing of ordered sequences", "Behind the feature: the hidden challenges of autosave". The classic "How Figma's multiplayer technology works" (2019, Evan Wallace) is mirrored on his site | High for engineering posts, Medium overall | https://www.figma.com/blog/multiplayer-editing-in-figma/ ; https://madebyevan.com/figma/ |
| **Discord Blog (engineering)** | Storage at huge scale (MongoDB → Cassandra → ScyllaDB), Elixir, Rust, real-time voice and gateways | "How Discord Stores Trillions of Messages" (2023): moved to ScyllaDB, wrote its own data layer to coalesce queries, went from 177 to 72 nodes | High for engineering posts; most of the blog is product news | https://discord.com/blog/how-discord-stores-trillions-of-messages |
| **Roblox engineering / newsroom** | How Roblox runs its own infrastructure: capacity planning, cellular architecture, chaos testing, analytics pipelines. Explains platform behaviour you see as a creator | "The Infrastructure Supporting Record-Breaking Experiences" (June 2025): peak concurrent users went from 13.9M (April) to 30.6M (June) during Grow a Garden and Dress to Impress | Medium (mixed with corporate news) | https://about.roblox.com/engineering/infrastructure ; https://about.roblox.com/newsroom/2025/06/roblox-infrastructure-supporting-record-breaking-games |
| **.NET Blog** (Microsoft) | Release announcements, C# language posts, ASP.NET Core, EF Core, MAUI, Aspire. Stephen Toub's yearly **"Performance Improvements in .NET N"** is a free book-length read on the runtime | The latest "Performance Improvements in .NET" post; the release post for each .NET version | High | https://devblogs.microsoft.com/dotnet |
| **The Old New Thing** (Raymond Chen, Microsoft) | Daily posts on Win32, COM, the shell, window messages, and the history behind odd Windows behaviour. If your WPF/WinUI app does something strange with focus, DPI, the clipboard or shutdown, the answer is often here | Search the archive for your exact API (`SetForegroundWindow`, `WM_QUERYENDSESSION`...) | High (very niche) | https://devblogs.microsoft.com/oldnewthing |
| **web.dev / Chrome for Developers** | Core Web Vitals, new CSS and HTML platform features, Baseline status, accessibility | The "Baseline" posts and the Learn courses | High | https://web.dev |

## Individual expert blogs

| Blog | Why read it | Best first posts | Signal | Link |
|---|---|---|---|---|
| **Andrew Lock** (".NET Escapades") | ASP.NET Core internals, configuration, hosting, source generators, Native AOT, and the "behind the scenes" of new .NET features. Long, careful, multi-part series. He also wrote *ASP.NET Core in Action* | His series on the latest .NET version's features, or source generators | High | https://andrewlock.net (from knowledge) |
| **Steve Gordon** | High-performance .NET: `Span<T>`, `System.IO.Pipelines`, `HttpClient` and `IHttpClientFactory`, Elasticsearch .NET client internals | His `HttpClient` / `IHttpClientFactory` posts | High, but infrequent | https://www.stevejgordon.co.uk (from knowledge) |
| **Julia Evans** | Explains systems topics (DNS, HTTP, Git, Linux, terminals, debugging) clearly and without condescension. Her paid "wizard zines" are excellent | Her posts on DNS and on Git internals; "Bite Size" zines | High | https://jvns.ca ; zines: https://wizardzines.com (from knowledge) |
| **Dan Luu** | Long, data-heavy essays on latency, hardware, bugs, testing, productivity myths and the industry | "Computer latency: 1977–2017" and his essays on testing and bugs (from knowledge) | High (long, plain pages) | https://danluu.com |
| **Simon Willison** | Near-daily notes on LLMs, prompt injection, AI coding tools, SQLite and Datasette. Clear about what's hype and what works, and he coined "prompt injection" as a term (from knowledge). His link blog is a good filter for AI news | His "prompt injection" tag and yearly LLM review posts | High | https://simonwillison.net |
| **Josh W. Comeau** | Interactive CSS, React and animation articles. You can play with the examples in the page | "An Interactive Guide to Flexbox", "...to CSS Grid", "The Surprising Truth About Pixels and Accessibility" (from knowledge) | High (infrequent, every post is good) | https://www.joshwcomeau.com |

**For Roblox:** there's no single expert blog that matches these. Use DevForum Community Resources and the people behind the libraries in [[Learning Resources]] (Sleitnick, loleris). **For gamedev:** Red Blob Games (Amit Patel) is the standout, already listed in [[Learning Hubs & Communities]].

## Newsletters

| Newsletter | What it is | Cadence | Signal | Link |
|---|---|---|---|---|
| **TLDR** | Short summaries of tech, programming and AI news. Separate editions (Web Dev, AI, InfoSec, DevOps...) (from knowledge) | Daily on weekdays | Medium. Broad and quick, with ads. Pick one edition, not all | https://tldr.tech (from knowledge) |
| **Bytes** (ui.dev) | A funny, conversational JavaScript ecosystem roundup, with a "Cool Bits" section | Weekly (Mondays), free | Medium-high. The most enjoyable JS newsletter; light on depth | https://bytes.dev (from knowledge) |
| **JavaScript Weekly** (Cooperpress) | The long-running curated JS digest: releases, articles, tools. Sister newsletters include Frontend Focus and Node Weekly (from knowledge) | Weekly; still publishing (issue 772 in 2026) | High | https://javascriptweekly.com |
| **The .NET Weekly** (Milan Jovanović) | One practical .NET or architecture tip per issue (EF Core, ASP.NET Core, clean architecture). 200+ issues | Weekly (Saturdays per a third-party guide; **unverified**) | Medium-high. Practical; some upsell to his paid courses | https://www.milanjovanovic.tech |
| **Pointer** | Curated reading for engineering leaders and senior engineers: one featured article with a short summary, plus a reading list. 780+ issues | About twice a week | Medium. Good articles, but sponsor-heavy and aimed at managers. Optional for a solo dev | https://www.pointer.io (archive: https://pointerio.beehiiv.com) |
| **Indie Hackers** (newsletter and site) | Founder interviews, revenue numbers, launch stories, and a forum | Varies | Medium. Real numbers mixed with self-promotion. Some content is paywalled | https://www.indiehackers.com |

Also strong, already listed elsewhere in the vault: **GameDiscoverCo** (game discovery and Steam data) and **Game Developer** in [[Learning Hubs & Communities]], and the mobile release-note feeds in [[App Dev Learning Resources]].

**Inbox rule:** at most **three** newsletters. A sensible set for a C# and Roblox developer who sells games: **The .NET Weekly** (C#), **JavaScript Weekly** or **Bytes** (web, not both), and **GameDiscoverCo** (selling games). Read everything else through RSS (below).

## Communities

| Community | Best for | Signal | Etiquette that gets answers | Link |
|---|---|---|---|---|
| **r/csharp** | C# language questions, learning, code review | Medium (lots of beginner questions) | Post code as text (not screenshots), with your .NET version and the exact error | https://www.reddit.com/r/csharp |
| **r/dotnet** | .NET ecosystem news, ASP.NET Core, EF Core, architecture debates | Medium | News and discussion more than help. Ask beginner questions in r/csharp | https://www.reddit.com/r/dotnet |
| **r/webdev** | General web dev discussion, career, showcases | Low-medium (lots of career and meme posts) | Showcase posts need a write-up of *how* you built it, not just a link. Check the sidebar's self-promotion rules | https://www.reddit.com/r/webdev |
| **r/gamedev** | Game dev business, marketing, postmortems, general questions | Medium (the best posts are postmortems with sales numbers) | Read the FAQ and sidebar; self-promotion is restricted to set threads. Engine-specific help goes to r/godot, r/Unity3D | https://www.reddit.com/r/gamedev |
| **r/robloxgamedev** | Roblox feedback, help and showcases | Low-medium (young audience, many beginner posts) | Include the script and the Output window error. Never paste cookies or keys | https://www.reddit.com/r/robloxgamedev |
| **Roblox DevForum** | Official announcements, release notes, bug reports, Community Resources (libraries), Code Review | High in Announcements and Resources; Medium in help categories | Search first. Posting needs a trust level. Bug reports need repro steps and a place file | https://devforum.roblox.com |
| **C# Discord** | Fast real-time help with C# and .NET, including WPF and ASP.NET | Medium-high (good helpers, busy) | Use the help-channel system, post a minimal repro, and say what you tried | https://discord.gg/csharp (from [[Learning Hubs & Communities]]; size **unverified**) |
| **Godot Forum** | Official Godot Q&A (replaced the old Godot Q&A site) | Medium-high | Give your Godot version (4.x) and a minimal scene or script. Mark the solution when solved | https://forum.godotengine.org (from knowledge) |
| **Indie Hackers forum** | Selling software: pricing, launches, growth, milestones | Medium | Share numbers and lessons, not just links. Pure promo posts get ignored | https://www.indiehackers.com |
| **Hacker News** | Tech news and discussion. **Show HN** is a strong launch venue for dev tools and utilities | High (strict moderation) | See the HN etiquette section below | https://news.ycombinator.com |

### Hacker News etiquette (read before you post)

HN has written rules: the guidelines and the Show HN rules (https://news.ycombinator.com/newsguidelines.html and https://news.ycombinator.com/showhn.html, from knowledge). The main points:

- **Show HN is for something people can try now**: a working app, tool, site or library. Not sign-up pages, landing pages, fundraising or blog posts. Title format: `Show HN: Name – what it does in plain words`.
- **Be there to answer comments** for the first few hours. Reply calmly to criticism, and never argue about votes.
- **Don't ask friends to upvote or comment.** HN detects voting rings, and it can bury or ban the post.
- **Don't editorialise titles.** For links, use the original article title. No ALL CAPS, no "!!!", no clickbait.
- **Comments:** be kind, no snark, respond to the strongest form of the other person's point, and don't complain about downvotes.
- **Repost carefully.** A post that got no traction can be tried again later. Don't spam reposts.
- **Free trial or free tier helps.** HN readers won't pay to try something unknown.

Launch planning around this is in [[Marketing a PC Utility]] and [[User Feedback Loops and Building in Public]].

### Reddit etiquette for launches

- Each subreddit has its own self-promotion rules in the sidebar. Many use a rough "9 parts contribution to 1 part self-promotion" guideline. Read the sidebar first.
- Post a **story** ("I built X in 3 months as a solo dev: what worked and what didn't, with numbers"), not an ad. The product link goes at the end.
- Post once per relevant subreddit, days apart, adjusted to each audience. Cross-posting the same text everywhere gets flagged as spam.

## Build your feed (an RSS setup that takes 15 minutes)

Most blogs above publish RSS or Atom. Reading them in a feed reader beats checking sites or social media.

1. **Pick a reader:** Feedly or Inoreader (web, free tiers), NetNewsWire (Mac and iOS, free), or Thunderbird's built-in feeds on Windows. These are general knowledge; check current free-tier limits.
2. **Make three folders:**
   - **Must read** (High signal, low volume): The Old New Thing, Andrew Lock, Josh Comeau, Julia Evans, Dan Luu, Cloudflare, the .NET Blog.
   - **Skim titles** (Medium signal): Figma, Discord, Roblox newsroom, web.dev, Simon Willison (high volume).
   - **Release notes:** the feeds in [[App Dev Learning Resources]], plus DevForum Announcements.
3. **Time-box it:** 20 minutes, twice a week. "Mark all as read" on Fridays without guilt.
4. **Save, then apply:** when a post is useful, save the core idea into the right vault note (for example a Cloudflare postmortem lesson into [[Observability Logs Metrics Traces and Uptime]]), not just as a bookmark.

## Decision guide

| You want to... | Go to |
|---|---|
| Understand how a real system was built at scale | Discord (storage), Figma (multiplayer sync), Cloudflare (networking and outages), Roblox (game infrastructure) |
| Fix a strange Windows or Win32 behaviour | The Old New Thing (search the API name) |
| Understand a new ASP.NET Core or .NET feature in depth | Andrew Lock, then the .NET Blog |
| Speed up .NET code | Toub's "Performance Improvements" posts, Steve Gordon |
| Understand DNS, HTTP or Git properly | Julia Evans |
| Keep up with AI tools without the hype | Simon Willison |
| Learn a CSS concept properly | Josh Comeau, then web.dev Learn CSS |
| Get one weekly email per stack | The .NET Weekly + JavaScript Weekly (or Bytes) |
| Ask a C# question quickly | C# Discord; r/csharp for a slower, searchable answer |
| Ask a Godot question | Godot Forum |
| Ask a Roblox question | DevForum (search first), then r/robloxgamedev |
| Launch a dev tool | Show HN, with the etiquette above |
| Launch a paid utility or SaaS | Indie Hackers milestone post, plus relevant subreddits |
| Learn game-business numbers | r/gamedev postmortems + GameDiscoverCo ([[Learning Hubs & Communities]]) |

## Start here if you only have a weekend

**Saturday: read the classics (about 4 hours)**
1. "How Discord Stores Trillions of Messages" (Discord Blog), then "How Figma's multiplayer technology works" (madebyevan.com/figma). Write five lines on what you'd copy for your own sync or storage. Compare with [[Sync and Conflict Resolution as Architecture]].
2. One Cloudflare incident postmortem. Note what they monitored, how they rolled back, and how they wrote it up. Use that format for your own incidents ([[Observability Logs Metrics Traces and Uptime]]).
3. Julia Evans on DNS, or one of her zines.
4. Skim the most recent "Performance Improvements in .NET" post. Read just the sections on collections, LINQ and `async`.

**Sunday: set up your system (about 2 hours)**
1. Set up the RSS reader with the three folders above (15 min).
2. Subscribe to at most three newsletters (5 min).
3. Join the C# Discord and the Godot Forum, or the DevForum if you build on Roblox. Read the rules and lurk for a week before posting.
4. Read the HN guidelines and the Show HN rules. Draft your future `Show HN:` title and first comment for your next tool (30 min).
5. Do one useful thing in a community: answer a beginner question you know the answer to. Helping is the fastest way to build a name before you launch.

## Worked example

**Task:** set up a 20-minutes-a-week reading routine for a developer working across C#/Windows, AI tools and Roblox, and plan where to announce a new clipboard-history tray tool.

1. **Feed (see "Build your feed"):** one RSS reader with five feeds: .NET Blog, The Old New Thing, Andrew Lock (C#/Windows); Simon Willison (AI tools); the Roblox DevForum announcements category (Roblox platform changes). Add Cloudflare's blog for postmortems.
2. **Newsletters:** The .NET Weekly and JavaScript Weekly only. Unsubscribe from anything unread for three weeks.
3. **Weekly habit:** skim titles on Sunday, open at most three posts, and save anything reusable as a vault note (e.g. a Raymond Chen post on tray icons → a line in [[Tray Startup Single Instance and Hotkeys]]).
4. **Launch plan:** a clipboard-history tool is a consumer productivity utility, not a dev tool, so Hacker News is a weak fit unless the post is about something technical. Prefer a build-in-public post on the Indie Hackers forum and, for the technical story (how the clipboard listener and history storage work), r/csharp or r/dotnet, after reading the "Reddit etiquette for launches" rules. This note lists no general-user productivity communities, so find those through [[Marketing a PC Utility]]. Draft posts for the user to publish; follow [[Launch Plan Template]] and [[Marketing a PC Utility]].
5. **Ask for help:** Roblox questions go to the DevForum; .NET questions to r/csharp, r/dotnet or the C# Discord, with a minimal repro.

---

## How to use these references (quality bar)

A blog post is a snapshot of one team's situation on one date. Before an AI turns a post into a design decision:

- [ ] **Date and version noted.** "Discord moved to ScyllaDB (2023)" is history; check whether the same team has written a follow-up. Framework advice older than two major versions is a hint only.
- [ ] **Primary source preferred.** Cite the company's own engineering post or postmortem, not a summary of it on a newsletter or social site.
- [ ] **Scale matched.** A pattern for millions of requests per second is usually wrong for a solo product. Ask "what problem did they have that I do not?"
- [ ] **Claim separated from context.** Write down the claim, the evidence (numbers, graphs), and the conditions. Discard claims with no evidence.
- [ ] **Two sources for anything load-bearing.** Pair a blog post with official docs or a standard ([[Official Documentation Directory]], [[Standards, RFCs and Specs Every App Developer Meets]]).
- [ ] **Link and date stored in the note that uses it.**

What great looks like: every architecture note or ADR that leans on outside reading cites one primary post with its date, one official doc, and says in one sentence why the situation is comparable.

## More blogs worth following (added 2026-12-01)

All links and feeds were fetched on 2026-12-01 and returned a working page or feed (Netflix's blog blocked the automated check with HTTP 403; it is listed as **unverified**).

| Blog | Why read it | Feed | Link |
|---|---|---|---|
| **GitHub Engineering** | Git at scale, CI, MySQL operations, availability reports, code search | `github.blog/engineering/feed/` | https://github.blog/engineering/ |
| **Shopify Engineering** | Rails monolith at scale, flash-sale load, React Native at a large company | `shopify.engineering/blog.atom` | https://shopify.engineering |
| **Slack Engineering** | Real-time messaging, incident write-ups, desktop app performance | `slack.engineering/feed/` | https://slack.engineering |
| **Tailscale Blog** | Networking explained clearly (NAT traversal, WireGuard), Go engineering | `tailscale.com/blog/index.xml` | https://tailscale.com/blog |
| **Fly.io Blog** | Infrastructure stories, candid outage posts, SQLite and edge deploys | `fly.io/blog/feed.xml` | https://fly.io/blog/ |
| **Godot Engine Blog** | Release notes, engine architecture decisions, roadmap | `godotengine.org/rss.xml` | https://godotengine.org/blog/ |
| **Discord Blog** (whole site, not just engineering) | Platform changes for bot and Activity developers, plus engineering posts | `discord.com/blog/rss.xml` | https://discord.com/blog |
| **Netflix TechBlog** | Resilience (chaos engineering), streaming, data platforms | — | https://netflixtechblog.com (**unverified**: returned 403 to the check) |

| Individual | Why read them | Feed | Link |
|---|---|---|---|
| **Martin Fowler** | Refactoring, architecture vocabulary (strangler fig, feature toggles, microservice trade-offs) | `martinfowler.com/feed.atom` | https://martinfowler.com |
| **Gergely Orosz — The Pragmatic Engineer** | How real engineering teams work; outage deep dives; industry data | `newsletter.pragmaticengineer.com/feed` | https://newsletter.pragmaticengineer.com |
| **Charity Majors** | Observability, on-call, deploying safely | — | https://charity.wtf |
| **Brandur Leach** | Postgres, idempotency, API design (ex-Stripe, ex-Heroku) | `brandur.org/articles.atom` | https://brandur.org |
| **Marc Brooker** | Distributed systems from an AWS engineer: retries, backoff, queues, formal methods | `brooker.co.za/blog/rss.xml` | https://brooker.co.za/blog/ |
| **Hillel Wayne** | Formal methods, software history, testing | `hillelwayne.com/index.xml` | https://www.hillelwayne.com |
| **Bob Nystrom** | Author of *Game Programming Patterns* and *Crafting Interpreters*; language and game design | `journal.stuffwithstuff.com/rss.xml` | https://journal.stuffwithstuff.com |
| **Red Blob Games (Amit Patel)** | Interactive explanations of pathfinding, hex grids, procedural maps — the reference for game algorithms | `redblobgames.com/blog/posts.xml` | https://www.redblobgames.com |
| **Jake Archibald** | Browser internals, service workers, image formats, web performance | `jakearchibald.com/posts.rss` | https://jakearchibald.com |
| **Dan Abramov — overreacted** | React mental models; server components | `overreacted.io/rss.xml` | https://overreacted.io |
| **Eli Bendersky** | Go, compilers, systems programming with runnable code | — | https://eli.thegreenplace.net |
| **Kent C. Dodds** | React testing philosophy (Testing Library), web app patterns | — | https://kentcdodds.com/blog |

## More newsletters (added 2026-12-01)

| Newsletter | What it is | Link |
|---|---|---|
| **The Pragmatic Engineer** | Weekly deep dives on engineering teams; partly paid | https://newsletter.pragmaticengineer.com |
| **This Week In React** | React and React Native news, weekly | https://thisweekinreact.com |
| **Frontend Focus** / **Node Weekly** | Cooperpress sister newsletters to JavaScript Weekly | https://frontendfoc.us · https://nodeweekly.com |
| **This Week in Rust** | Weekly Rust ecosystem digest | https://this-week-in-rust.org |
| **Game Dev Digest** | Weekly Unity/game dev link roundup | https://gamedevdigest.com |

Keep the three-newsletter inbox rule above: swap, do not add.

## More communities (added 2026-12-01)

| Community | Best for | Etiquette that gets answers | Link |
|---|---|---|---|
| **Discord Developers server** (official) | Bot, app, Activity and API questions; announcements | Read the pinned FAQ and docs first; include the API route, payload and error code | https://discord.gg/discord-developers |
| **discord.js server** | discord.js-specific help | State your discord.js and Node versions; post code as text | https://discord.gg/djs |
| **Python Discord** | Python help, including discord.py bots | Use the help-post system; say what you expected vs what happened | https://www.pythondiscord.com |
| **Roblox Open Source Community (OSS) Discord** | Rojo, Wally, Luau tooling, open-source Roblox libraries | Say which tool and version; share a minimal place or project file | https://discord.gg/roblox-oss |
| **Lobsters** | Invite-only, higher-signal tech link discussion | Read the about page; tag posts correctly; no marketing | https://lobste.rs |
| **Roblox DevForum Community Resources** | Open-source Roblox libraries and tools | Check the post's last update and the linked repo before using | https://devforum.roblox.com/c/resources/community-resources/74 |

Discord invite links change; if one fails, use the link from the project's official website or README.

## Postmortem and case-study collections

- **danluu/post-mortems** (GitHub; last push 2026-08-31) — a categorised list of public postmortems (config errors, hardware, time, database). https://github.com/danluu/post-mortems
- **icco/postmortems** (GitHub) — another indexed collection with categories. https://github.com/icco/postmortems
- **Google SRE books** (free online): *Site Reliability Engineering*, *The Site Reliability Workbook*, *Building Secure and Reliable Systems*. https://sre.google/books/
- This vault's own write-ups: [[Postmortems - Outages, Data Loss and Bad Deploys]], [[Postmortems - Supply Chain and Update Failures]], [[Postmortems - Security Breaches in Password Managers and Auth]].

## Code: an OPML starter feed list

Every feed URL below returned a valid RSS/Atom document on 2026-12-01. Import the file into any RSS reader (Feedly, Inoreader, NetNewsWire, Thunderbird, FreshRSS). Trim it to the groups you need.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<opml version="2.0">
  <head><title>App and game dev reading (checked 2026-12-01)</title></head>
  <body>
    <outline text="Platforms">
      <outline type="rss" text=".NET Blog" xmlUrl="https://devblogs.microsoft.com/dotnet/feed/"/>
      <outline type="rss" text="The Old New Thing" xmlUrl="https://devblogs.microsoft.com/oldnewthing/feed"/>
      <outline type="rss" text="Godot Engine" xmlUrl="https://godotengine.org/rss.xml"/>
      <outline type="rss" text="Roblox DevForum Announcements" xmlUrl="https://devforum.roblox.com/c/updates/announcements/36.rss"/>
      <outline type="rss" text="Discord Blog" xmlUrl="https://discord.com/blog/rss.xml"/>
    </outline>
    <outline text="Engineering at scale">
      <outline type="rss" text="Cloudflare" xmlUrl="https://blog.cloudflare.com/rss/"/>
      <outline type="rss" text="GitHub Engineering" xmlUrl="https://github.blog/engineering/feed/"/>
      <outline type="rss" text="Slack Engineering" xmlUrl="https://slack.engineering/feed/"/>
      <outline type="rss" text="Fly.io" xmlUrl="https://fly.io/blog/feed.xml"/>
    </outline>
    <outline text="People">
      <outline type="rss" text="Andrew Lock" xmlUrl="https://andrewlock.net/rss.xml"/>
      <outline type="rss" text="Simon Willison" xmlUrl="https://simonwillison.net/atom/everything/"/>
      <outline type="rss" text="Dan Luu" xmlUrl="https://danluu.com/atom.xml"/>
      <outline type="rss" text="Marc Brooker" xmlUrl="https://brooker.co.za/blog/rss.xml"/>
      <outline type="rss" text="Red Blob Games" xmlUrl="https://www.redblobgames.com/blog/posts.xml"/>
      <outline type="rss" text="Jake Archibald" xmlUrl="https://jakearchibald.com/posts.rss"/>
      <outline type="rss" text="Martin Fowler" xmlUrl="https://martinfowler.com/feed.atom"/>
    </outline>
  </body>
</opml>
```

## Common AI mistakes when citing blogs and communities

| Mistake | Fix |
|---|---|
| Citing a famous post as if it were current practice (e.g. an architecture from 2017) | Give the date and check for a follow-up post from the same team |
| Linking an old URL (Stripe's engineering blog moved to stripe.dev by 2026-12-01) | Fetch the link before citing it |
| Copying code from a blog post without checking its licence | Blog code often has no licence or a restrictive one; treat as "read only" unless stated |
| Quoting long passages | Summarise in your own words; quote at most a sentence with attribution |
| Treating a newsletter summary as the source | Open and cite the original post |
| Recommending a Discord or Reddit community without checking its rules | Read the rules/sidebar; many ban self-promotion or DMs |
| Using one viral post as proof | Look for data, a second source, or official docs |

## Second worked example: a Discord bot developer's reading and help plan

**Task:** a developer is building a feature-rich Discord bot in TypeScript and wants to stay current without drowning.

1. **Platform changes (must read):** the Discord Blog feed and announcements in the Discord Developers server — API deprecations, new components and monetisation rules arrive there first ([[Discord Bot UX - Commands, Components V2, Modals and Embeds]], [[Discord Bot Monetisation and Growth]]).
2. **Library changes:** watch releases of `discordjs/discord.js` on GitHub (Watch → Custom → Releases) instead of following social media.
3. **Engineering depth (one feed):** Marc Brooker for retries and backoff, which matter for rate limits and gateway reconnects ([[Discord Bot Architecture and Scaling]]).
4. **Newsletter:** Node Weekly or This Week In React (only if the dashboard is React), not both.
5. **Help:** discord.js server for library questions, Discord Developers server for API behaviour; post the payload and error code, never the token.
6. **Postmortems:** skim danluu/post-mortems once, then read Discord's own engineering posts on gateway and storage outages.

## Pitfalls

- **Newsletter overload.** Twelve subscriptions means none get read. **Fix:** a three-newsletter cap, with everything else in RSS. Unsubscribe from anything you skipped three issues in a row.
- **Reading news instead of building.** Feeds feel productive but aren't. **Fix:** two 20-minute reading slots a week, and apply one idea per week to a real project.
- **Outdated posts.** Engineering posts from 2017–2020 may describe systems that have since been replaced (Discord's 2017 Cassandra post was superseded by the 2023 ScyllaDB post). Old .NET posts assume .NET Framework. **Fix:** check the date, and look for a "part 2" or follow-up before copying an approach.
- **Copying big-company architecture.** Discord and Figma solve problems at a scale you don't have. **Fix:** take the *principle* (coalescing requests, last-writer-wins per property, idempotency keys) and implement the smallest version. See [[Caching and Scaling Just Enough]].
- **Self-promotion that gets you banned.** Posting only your own links on Reddit or HN, voting rings, or the same text cross-posted everywhere. **Fix:** contribute first, follow each sidebar, and post a story with numbers.
- **Asking without a repro.** "It doesn't work" gets ignored on every forum. **Fix:** minimal code, the exact error text, versions, and what you expected. The checklist is in [[Learning Hubs & Communities]].
- **Leaking secrets when asking for help.** API keys, connection strings, Roblox cookies (`.ROBLOSECURITY`) and Open Cloud keys pasted into Discord or Reddit. **Fix:** replace them with `YOUR_API_KEY` before you paste, and rotate any key you leaked.
- **Treating community opinion as fact.** Reddit and Discord upvotes reward confident answers, not correct ones. **Fix:** check against the official docs before shipping.

## FAQ

**Which single blog is best for game algorithms?**
Red Blob Games (Amit Patel): interactive pathfinding, grids and map generation. Pair with [[Algorithms for Games - Movement, Space and AI]].

**Where do Discord API changes get announced?**
The Discord Blog, the developer docs changelog and the official Discord Developers server. Library changes appear in each library's GitHub releases.

**Is there a list of public postmortems to learn from?**
Yes: `danluu/post-mortems` and `icco/postmortems` on GitHub, plus Google's free SRE books.

**What is the single most useful blog for a Windows desktop dev?**
The Old New Thing (Raymond Chen). It explains why Win32 behaves as it does, which saves hours on tray, focus and window bugs.

**Where do Roblox platform changes get announced first?**
The Roblox DevForum announcements and release notes. Treat videos and Discord rumours as second-hand until a DevForum post confirms them.

**Is Hacker News a good place to launch a paid app?**
It suits dev tools and technical products. Read the guidelines and Show HN rules first, and don't use it for a consumer gaming utility unless the post is about something technical.

**Can I post my own app on Reddit?**
Often yes, but every subreddit has its own self-promotion rules. Read them, take part first, and post once with a clear description and price.

**How many newsletters should I follow?**
One per active stack. More than that turns into unread email.

**Are company engineering blogs reliable?**
They are first-hand, but they describe what worked at that company's scale on that date. Take the idea and scale it down.

**How do I keep this from eating time?**
RSS plus a fixed weekly slot (the "Build your feed" section). Save what matters into the vault instead of re-reading.

## Unverified / changes fast

- **Re-checked 2026-12-01 (all reachable):** andrewlock.net, stevejgordon.co.uk, jvns.ca, wizardzines.com, tldr.tech, bytes.dev (ui.dev/bytes redirects there), forum.godotengine.org; stripe.com/blog/engineering now redirects to stripe.dev/blog/topic/engineering. **Still not re-checked:** the HN guidelines and Show HN URLs. blog.cloudflare.com, devblogs.microsoft.com/dotnet, devblogs.microsoft.com/oldnewthing, danluu.com and joshwcomeau.com are well-established but weren't fetched in this pass either.
- **Bytes publisher:** described as weekly on Mondays and free (Product Hunt and a 2026 roundup). The ui.dev link wasn't confirmed directly.
- **The .NET Weekly cadence** (Saturdays) comes from one third-party guide.
- **Pointer cadence** differs between sources (weekly vs twice weekly).
- **Activity:** every blog was active in general knowledge, but individual posting rates (especially Steve Gordon and Stripe Engineering) weren't checked.
- **Netflix TechBlog** link not verified (403 to automated fetch on 2026-12-01).
- **Posting rates** of the blogs added on 2026-12-01 were not measured; feeds exist but a blog can go quiet.
- **Discord invite links** (discord-developers, djs, roblox-oss) resolved on 2026-12-01; invites can be revoked.
- **Reddit and Discord rules** change, so check each sidebar before posting. Community sizes aren't given on purpose.
- **Specific post titles from knowledge:** Toub's "Performance Improvements in .NET" series, Dan Luu's "Computer latency: 1977–2017", Josh Comeau's interactive guides.

## Sources

- 2026-12-01: every link and feed URL in the "added 2026-12-01" sections fetched by script (HTTP status, and for feeds the XML prolog); netflixtechblog.com returned 403 to the script.
- 2026-12-01: GitHub `danluu/post-mortems` (last push 2026-08-31) and `icco/postmortems` pages.

- Discord: https://discord.com/blog/how-discord-stores-trillions-of-messages and the ScyllaDB summary https://resources.scylladb.com/discord-scylladb confirmed the migration and the 177 → 72 node figure (checked 2026-11)
- Figma: https://www.figma.com/blog/multiplayer-editing-in-figma/ , https://www.figma.com/blog/realtime-editing-of-ordered-sequences/ , https://www.figma.com/blog/behind-the-feature-autosave/ , https://madebyevan.com/figma/how-figmas-multiplayer-technology-works/ (2026-11)
- Roblox: https://about.roblox.com/newsroom/2025/06/roblox-infrastructure-supporting-record-breaking-games (CCU 13.9M → 30.6M) and https://about.roblox.com/engineering/infrastructure (2026-11)
- Simon Willison's link blog exists and is active: https://simonwillison.net/2023/Mar/8/how-discord-stores-trillions-of-messages/ (2026-11)
- Bytes: https://www.producthunt.com/products/bytes (weekly, Mondays, free) and https://daily.dev/blog/best-javascript-newsletters/ (2026-11)
- JavaScript Weekly: https://javascriptweekly.com/issues/772 (still publishing in 2026; 2026-11)
- The .NET Weekly: https://milanjovanovic.tech/newsletter/starter-pack and https://www.milanjovanovic.tech/about (200+ issues; 2026-11)
- Pointer: https://pointerio.beehiiv.com/p/issue-747 and https://reletter.com/publications/pointer (audience, format, sponsors; 2026-11)
- C# Discord, DevForum, subreddits and Indie Hackers: from [[Learning Hubs & Communities]] (2026-11)

## Related

- [[Reading List - Books for App and Game Developers]] · [[Talks, Courses and Channels Worth Your Time]]: the rest of the Reference Library
- [[Learning Hubs & Communities]] · [[App Dev Learning Resources]] · [[Learning Resources]]
- Architecture: [[Sync and Conflict Resolution as Architecture]] · [[Caching and Scaling Just Enough]] · [[Observability Logs Metrics Traces and Uptime]] · [[Databases SQL Engines and NoSQL]]
- Launching: [[Marketing a PC Utility]] · [[Marketing an Indie Game]] · [[User Feedback Loops and Building in Public]] · [[Indie Dev Playbook]]
- AI: [[Working with AI Coding Assistants]] · [[AI Tools for Devs & Artists]]
- Discord: [[Discord Bots Build Guide]] · [[Discord Bot Architecture and Scaling]] · [[Discord Bot Monetisation and Growth]]
- Postmortems and docs: [[Postmortems - Outages, Data Loss and Bad Deploys]] · [[Official Documentation Directory]] · [[Standards, RFCs and Specs Every App Developer Meets]]
