---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [reference-library, books, learning]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "Curated books for a solo C#/.NET, web, Roblox and Godot/Unity developer who sells apps and games: software design, C#/.NET, web and CSS, security, game development, product and indie business, and UX, each with why, who it's for, free or paid, current edition and a link."
use-when: ["choosing the next technical book to read", "checking whether a famous book is outdated or has a new edition", "pointing an AI assistant at the canonical book behind a design idea", "building a reading plan for one area such as security or game feel", "deciding between a free online book and a paid one"]
stack: [csharp, dotnet, web, css, godot, unity, roblox]
level: intermediate
---

# Reading List - Books for App and Game Developers

Books that are still worth the time in late 2026, sorted by area. Each entry says why it matters, who it suits, whether it's free, which edition to get, and where to find it. Editions and dates were checked on 2026-11-28 where the Sources section says so; the rest is from general knowledge and is marked.

> [!summary] TL;DR: the top 10 overall
> 1. **A Philosophy of Software Design** (Ousterhout, 2nd ed. 2021). The best short book on keeping code simple: deep modules, hiding information, fighting complexity.
> 2. **Designing Data-Intensive Applications, 2nd ed.** (Kleppmann and Riccomini, O'Reilly, early 2026). The data and backend book. Get the 2nd edition, not the 2017 one.
> 3. **Game Programming Patterns** (Nystrom, free online). Game loop, update method, component, state, event queue, object pool. Free and short.
> 4. **The Mom Test** (Fitzpatrick, 2013). How to talk to customers without them lying to you. Read it before you build anything you plan to sell.
> 5. **Refactoring UI** (Wathan and Schoger, 2018). Practical visual design for developers: spacing, hierarchy, colour, depth.
> 6. **Concurrency in C# Cookbook, 2nd ed.** (Cleary, O'Reilly 2019). async/await, cancellation, channels and Rx done right. Still the clearest C# concurrency book.
> 7. **Working Effectively with Legacy Code** (Feathers, 2004). How to get tests around code you're scared to touch. Old, but the techniques haven't aged.
> 8. **Serious Cryptography, 2nd ed.** (Aumasson, No Starch 2024). Modern crypto for people who build things, including post-quantum.
> 9. **Shape Up** (Singer, Basecamp, free online). Fixed time, variable scope: a planning method that suits a solo dev better than Scrum.
> 10. **Don't Make Me Think, Revisited** (Krug, 3rd ed. 2014). A two-hour read that fixes most usability mistakes.

## Use this note when

- You want one book on a topic and need to know which one is still current.
- You're about to buy a famous title and want to check whether it has a newer edition, or has aged badly.
- You're an AI assistant and want the book behind a concept (deep modules, seams, "juice", positioning) so you can cite the idea correctly.
- **Read instead:** talks, video courses and YouTube are in [[Talks, Courses and Channels Worth Your Time]]. Blogs, newsletters and forums are in [[Blogs, Newsletters and Communities]]. Stack-specific starter courses (SwiftUI, Compose, Expo, Next.js) are in [[App Dev Learning Resources]]. Roblox learning is in [[Learning Resources]]. Broad communities and hiring are in [[Learning Hubs & Communities]].

### What's new here compared with the existing learning notes

[[Learning Hubs & Communities]], [[App Dev Learning Resources]] and [[Learning Resources]] list docs, courses and communities per platform. Only one book (Game Programming Patterns) appears in them. This note is **books only**, across every area the vault covers. It adds edition checks: DDIA 2nd ed. (2026), Clean Code 2nd ed. (2025), Game Engine Architecture 4th ed. (2026) and Every Layout 3rd ed. It also adds "this one is old, read X instead" caveats.

## How an AI should use this note

- **Open it when you are asked what to read, or when a recurring mistake points to a known book** (tangled code → Ousterhout; scared to touch old code → Feathers; async bugs → Cleary).
- **Recommend one book at a time, tied to the current project,** with the chapter to start on if the note gives one. A list of ten is not a recommendation.
- **Check the edition.** Several books have newer editions (DDIA 2nd ed. 2026, Serious Cryptography 2nd ed. 2024); name the edition from this note.
- **Prefer the free ones when they cover the need** (Game Programming Patterns, Shape Up and the other free resources marked here).
- **Use books for principles, docs for APIs.** A 2004 or 2019 book is fine for ideas, but code samples may use old APIs.
- **Cite like this:** "Ousterhout, A Philosophy of Software Design, 2nd ed. (2021), via Reading List (checked 2026-11-28)". Summarise ideas in your own words; never reproduce passages.

## How to read this list

| Column | Meaning |
|---|---|
| **Why** | The one idea or skill you get from it |
| **For** | Beginner / intermediate / advanced, and which kind of project |
| **Cost** | Free (online), Paid (book), or Free + paid |
| **Edition** | Which edition to get, and its year |
| **Link** | Publisher or author page. "Search title" means the link was not checked in this pass |

Reading tip: you don't have to finish a book. For most of these, read the first third, apply it to a real project, then come back for the rest when you hit the problem it solves.

## Software design and architecture

| Book | Why | For | Cost | Edition | Link |
|---|---|---|---|---|---|
| **A Philosophy of Software Design**, John Ousterhout | Complexity is the enemy. Make modules **deep** (simple interface, lots of hidden work), hide information, define errors out of existence, and comment the *why*. Short (about 190 pages) and it changes how you write classes | Intermediate; anyone writing code other people (or future you, or an AI) will read | Paid | **2nd ed., 2021**. Adds a chapter questioning parts of Clean Code | Search title (author's Stanford page; link not checked) |
| **Designing Data-Intensive Applications**, Martin Kleppmann and Chris Riccomini | How databases, replication, partitioning, transactions, streams and consistency really work. The book behind most system-design answers | Intermediate to advanced; anyone choosing a database, building sync, or running a backend | Paid | **2nd ed., O'Reilly, published late Feb / early Mar 2026** (retailers differ on the day). Riccomini joined as co-author. The 2017 1st edition is now dated (cloud, object storage, newer consensus work) | https://www.oreilly.com/library/view/designing-data-intensive-applications/9781098119058/ ; author's post: https://martin.kleppmann.com/2026/03/24/designing-data-intensive-applications-2e.html |
| **Domain-Driven Design**, Eric Evans | Ubiquitous language, bounded contexts, aggregates. The original "blue book" | Advanced; dense. Only worth it if your domain is complex (accounting, logistics, game economies with many rules) | Paid | 1st ed., 2003. No newer edition | Search title |
| **Learning Domain-Driven Design**, Vlad Khononov | The friendlier modern way in to DDD: strategic design first, then tactical patterns, with event sourcing and microservices context | Intermediate; read this *before* (or instead of) Evans | Paid | 1st ed., O'Reilly, 2021 (from knowledge) | Search title |
| **Refactoring**, Martin Fowler | A catalogue of small, safe code changes (Extract Function, Replace Conditional with Polymorphism...) and the habit of refactoring in tiny tested steps | Beginner to intermediate; daily use | Paid (catalogue summaries free online) | **2nd ed., 2018**. Examples in JavaScript. The 1999 Java edition is superseded | https://refactoring.com |
| **Working Effectively with Legacy Code**, Michael Feathers | "Legacy code is code without tests." Seams, characterisation tests, sprout and wrap methods: how to get untested code under test before you change it | Intermediate; anyone inheriting an old WinForms/WPF app or an AI-generated codebase | Paid | 1st ed., 2004. Examples are C++/Java/C#, but the techniques haven't aged | Search title |
| **The Pragmatic Programmer**, David Thomas and Andrew Hunt | Habits: DRY (properly understood), tracer bullets, orthogonality, "don't live with broken windows", owning your career | Beginner to intermediate; a good first "craft" book | Paid | **20th Anniversary Edition, 2019**. Get this one, not the 1999 original | https://pragprog.com (search title) |
| **Clean Architecture**, Robert C. Martin | Dependency rule, boundaries, keeping frameworks and databases at the edge | Intermediate. **Read with caveats** (below) | Paid | 1st ed., 2017 | Search title |
| **Clean Code**, Robert C. Martin | Naming, small functions, tests | Beginner. **Read with caveats** (below) | Paid | **2nd ed., Addison-Wesley, Sept/Oct 2025**. Adds more languages (including C#, Go, Python) and a chapter on AI and LLM coding tools | https://www.pearson.com/en-us/subject-catalog/p/clean-code-a-handbook-of-agile-software-craftsmanship-2nd-edition/P200000013239 |

**Caveats on the Uncle Bob books.** Clean Code and Clean Architecture are useful, but they're often applied too literally. Very small functions, an interface for every class, and four-layer "onion" projects make a small solo app *harder* to change. Ousterhout's book argues against several Clean Code rules ("shallow" classes, comment avoidance). Read both and keep what fits. For a small desktop or web app, this vault's [[Architecture Styles for Small Apps]] and [[Architecture Anti-Patterns Checklist]] are the house view. [[SOLID and Clean Code in CSharp]] has the C# version of the useful parts.

**If you only read one in this section:** A Philosophy of Software Design. If you build anything with a server or sync, add DDIA 2nd ed.

## C# and .NET

| Book | Why | For | Cost | Edition | Link |
|---|---|---|---|---|---|
| **C# in Depth**, Jon Skeet | How C# features really work: generics, nullable, LINQ, async state machines, tuples, and why each was designed that way | Intermediate C# devs who want to stop guessing | Paid | **4th ed., Manning, 2019**. Covers C# 5–7 (plus a look at 8). **Age caveat:** nothing on records, init-only, pattern-matching upgrades, raw strings, primary constructors, collection expressions or `field`. No 5th edition was found on 2026-11-28 | https://www.oreilly.com/library/view/c-in-depth-fourth/9781617294532/ |
| **CLR via C#**, Jeffrey Richter | The runtime underneath: type system, GC, threading, assembly loading | Advanced; for deep debugging and performance | Paid | 4th ed., 2012. **Age caveat:** written for .NET Framework 4.5. Nothing on .NET Core/.NET 5+, Span, AOT or the modern GC modes. Read the GC, type and threading chapters; skip AppDomains, CAS and deployment | Search title |
| **Concurrency in C# Cookbook**, Stephen Cleary | 85+ recipes: async basics, cancellation, `IAsyncEnumerable`, channels, dataflow, Rx, testing async code, adapting old async styles | Intermediate; everyone writing WPF/WinUI or ASP.NET Core | Paid | **2nd ed., O'Reilly, Aug 2019** (C# 8). Still accurate for the core patterns | https://oreilly.com/library/view/concurrency-in-c/9781492054498 |
| **Dependency Injection Principles, Practices, and Patterns**, Mark Seemann and Steven van Deursen | Composition root, lifetimes, the anti-patterns (Service Locator, Ambient Context, Control Freak), and how `Microsoft.Extensions.DependencyInjection` fits in | Intermediate; anyone with a growing app and a messy `Program.cs` | Paid | **Manning, March 2019** (the revised "2nd edition" of *Dependency Injection in .NET*) | https://www.manning.com/books/dependency-injection-principles-practices-patterns |
| **C# in a Nutshell**, Joseph and Ben Albahari | Desk reference for the language and BCL: LINQ, threading, reflection, spans, regex | All levels; a reference, not a read-through | Paid | A new edition usually follows each C# version. **Check the latest edition and C# version** before buying (**unverified** for 2026) | Search title |

**Pairing with vault notes:** Cleary pairs with [[Concurrency Models - .NET, TypeScript, Python and Luau]]. Seemann pairs with [[Composition Roots and Dependency Injection Design]] and [[MVVM and Dependency Injection]]. For "what's new in C# 13/14", the free Microsoft Learn "What's new in C#" pages beat any book. See [[Modern CSharp Cheat Sheet]].

**If you only read one:** Concurrency in C# Cookbook. Async bugs cause more desktop app freezes and lost data than anything else.

## Web, CSS and front-end

Most of the best web learning material is now online and free, not in printed books.

| Resource | Why | For | Cost | Edition / status | Link |
|---|---|---|---|---|---|
| **web.dev Learn courses** (Google Chrome team) | Twelve structured courses: Learn HTML, CSS, JavaScript, Accessibility, Performance, Images, Design (responsive), Forms, PWA, Privacy, Testing and AI | Beginner to intermediate; the best free "textbook" for the modern web platform | Free | Online, updated in place | https://web.dev/learn |
| **Refactoring UI**, Adam Wathan and Steve Schoger | Visual design rules for developers: start with too much white space, build hierarchy with weight and colour (not just size), use a spacing and type scale, add depth with shadows | Beginner+; anyone whose apps "look like a developer made them" | Paid (book + screencasts + component gallery) | 2018 (from knowledge). Same authors as Tailwind CSS | https://www.refactoringui.com (link not re-checked) |
| **Every Layout**, Heydon Pickering and Andy Bell | Layout "primitives" (Stack, Box, Center, Cluster, Sidebar, Switcher, Grid, Cover) built with algorithmic CSS that adapts without media queries | Intermediate CSS | Paid (many articles free on the site) | **3rd edition** per the site (2026-11-28) | https://every-layout.dev |
| **CSS for JavaScript Developers**, Josh W. Comeau | Interactive course on how CSS really works: the layout modes (flow, flexbox, grid, positioned), stacking contexts, responsive design, animation | Intermediate; JS/TS devs who fight CSS | Paid course | Listed as available on 2026-11-28. Same author: **The Joy of React** (open) and **Whimsical Animations** (in development, expected 2026) | https://www.joshwcomeau.com/courses/ |
| **MDN Web Docs** | The reference for HTML, CSS, JS and Web APIs, with learning guides | All levels | Free | Online | https://developer.mozilla.org |

**Pairing with vault notes:** [[Modern HTML and CSS Features]], [[Tailwind CSS v4 and Component Libraries]], [[Visual Design Fundamentals]], [[Web Accessibility WCAG 2.2 AA]], [[Web Performance and Core Web Vitals]].

**If you only read one:** Refactoring UI. It pays off on every app, desktop or web, from day one. Then work through web.dev Learn CSS for free.

## Security

| Book | Why | For | Cost | Edition | Link |
|---|---|---|---|---|---|
| **Serious Cryptography**, Jean-Philippe Aumasson | What block ciphers, AEAD, hashes, MACs, key exchange, RSA/ECC and TLS really guarantee, how they fail, and which to pick | Intermediate; essential before building a file encryptor, 2FA app, licence system or anything with "encrypt" in the spec | Paid | **2nd ed., No Starch, 2024** (Aug–Nov depending on listing). Adds post-quantum crypto (ch. 14) and a new cryptocurrency-protocols chapter (ch. 15) | https://nostarch.com/seriouscrypto |
| **The Web Application Hacker's Handbook**, Dafydd Stuttard and Marcus Pinto | The classic on how web apps get attacked: auth, sessions, access control, injection, logic flaws | Intermediate | Paid | 2nd ed., 2011. **Age caveat:** written before SPAs, OAuth/OIDC everywhere, JWT, CSP, SameSite cookies and cloud metadata attacks. The authors' company (PortSwigger) now puts its effort into the free **Web Security Academy**, which is the better starting point | Book: search title. Academy: https://portswigger.net/web-security |
| **Threat Modeling: Designing for Security**, Adam Shostack | The four-question framework (What are we working on? What can go wrong? What are we going to do about it? Did we do a good job?), STRIDE, attack trees, data-flow diagrams | Intermediate; anyone shipping an app that holds user data or money | Paid | 1st ed., Wiley, 2014 (from knowledge) | Search title |
| **Threats: What Every Engineer Should Learn from Star Wars**, Adam Shostack | A lighter, jargon-free tour of the STRIDE threats, then attack trees and kill chains, using Star Wars examples | Beginner to intermediate; a quicker way in than the 2014 book | Paid | Wiley, Jan 2023 | https://shostack.org/books/threats-book.html |

Free security references that do the job of a book: **OWASP Top 10**, **OWASP ASVS** (web requirements) and **OWASP MASVS/MASTG** (mobile), already listed in [[App Dev Learning Resources]].

**Pairing with vault notes:** [[Security Mistakes, Incidents and Threat Model]], [[Crypto Libraries - Don't Roll Your Own]], [[Post-Quantum Crypto for App Developers]], [[API Security Hardening Checklist]], [[Auth Protocols OAuth OIDC JWT and Passkeys]].

**If you only read one:** Serious Cryptography 2nd ed. if you touch encryption. Otherwise, do the Web Security Academy labs (free) rather than reading WAHH cover to cover.

## Game development

| Book | Why | For | Cost | Edition | Link |
|---|---|---|---|---|---|
| **Game Programming Patterns**, Robert Nystrom | Design patterns as they apply to games: Command, Flyweight, Observer, Prototype, Singleton (and why to avoid it), State, Game Loop, Update Method, Bytecode, Component, Event Queue, Service Locator, Data Locality, Dirty Flag, Object Pool, Spatial Partition | Beginner to intermediate; every engine, including Roblox, Godot and Unity | **Free online** (paid print/ebook too) | 2014. Still current: the patterns don't depend on an engine version | https://gameprogrammingpatterns.com |
| **The Art of Game Design: A Book of Lenses**, Jesse Schell | 100+ "lenses" (questions) for looking at a design: the player, the experience, the loop, balance, story, the business | Beginner to intermediate designers; great for Roblox and mobile game design | Paid (plus a companion card deck and app) | **3rd ed., 2019** (from knowledge) | Search title |
| **Game Feel**, Steve Swink | The theory behind "juice": real-time control, simulated space, polish, and why a jump feels good or bad. Breaks down Mario, Asteroids and more | Intermediate; anyone tuning movement or combat | Paid | 1st ed., 2008 (Morgan Kaufmann). No newer edition known. The examples are old but the model is still the standard reference | Search title |
| **Real-Time Collision Detection**, Christer Ericson | Bounding volumes, BVHs, spatial partitioning, GJK, SAT, numeric robustness. The book physics and engine programmers keep on the desk | Advanced; only if you write your own collision, physics or spatial queries (custom Godot/C# engines, tools) | Paid | 1st ed., 2004/2005. Still the reference | Author site (link not checked): search "realtimecollisiondetection.net" |
| **Game Engine Architecture**, Jason Gregory | How a full engine fits together: memory, resources, the game loop, rendering, animation, collision, audio, gameplay systems. Written by a Naughty Dog engine programmer | Intermediate to advanced; for understanding *why* Unity/Godot/Unreal work the way they do | Paid (expensive) | **4th ed., CRC Press, 2026, now two volumes**: Vol. I Foundations and Core Engine Systems, Vol. II Graphics, Motion and Sound. About 1,400 pages. Adds new rendering and lighting chapters, motion matching, and C++ up to C++23. Release dates differ by listing (Jan–Apr 2026) | https://www.routledge.com/Game-Engine-Architecture-Two-Volume-Set/Gregory/p/book/9781041162605 |

**Pairing with vault notes:** [[Game Programming Patterns]] (the vault's own summary), [[Game Feel and Juice]], [[Physics and Collision Basics]], [[Game Architecture - Loop, Systems and ECS]], [[State Machines for Apps and Games]], [[Multiplayer Netcode]].

**If you only read one:** Game Programming Patterns. It's free, and you can read one chapter a night. For Roblox or mobile *design* (not code), read Schell.

## Product, indie business and selling

| Book | Why | For | Cost | Edition | Link |
|---|---|---|---|---|---|
| **The Mom Test**, Rob Fitzpatrick | Ask about people's past behaviour and real problems, not "would you use my app?". Compliments are noise, commitments are signal | Everyone before building something to sell. About 130 pages | Paid | 2013 | https://www.momtestbook.com (link not re-checked) |
| **Shape Up**, Ryan Singer (Basecamp) | Fixed time, variable scope. Shaping work before betting on it, appetite instead of estimates, hill charts, six-week cycles plus cool-down | Solo devs and small teams who find Scrum too heavy | **Free online** (and a free PDF) | 2019 | https://basecamp.com/shapeup |
| **Obviously Awesome**, April Dunford | Positioning: who your best customers are, what you compare against, which market frame makes your product's value obvious | Anyone writing a store page or landing page | Paid | 2019. Her follow-up **Sales Pitch** (2023) turns positioning into a pitch (from knowledge) | Search title |
| **Start Small, Stay Small**, Rob Walling | The "micropreneur" playbook: find a niche, validate, build a small software product without investors, market it | Solo devs selling utilities and small SaaS | Paid | 2010. **Age caveat:** the marketing tactics (SEO, AdWords) are dated. The niche-picking and "build an audience first" advice still holds | Search title |
| **$100M Offers**, Alex Hormozi | Make an offer so good people feel stupid saying no: the value equation (dream outcome × likelihood ÷ time × effort), bonuses, guarantees, scarcity | Useful for pricing and bundling ideas | Paid (cheap ebook; the author's free courses cover the same ground) | 2021 | Search title |

**Caveat on $100M Offers.** It's written for service businesses and coaching, and parts of it lean on hype, urgency and scarcity. Fake scarcity and pressure tactics are **dark patterns** in an app or game, and may be illegal under UK and EU consumer law for in-app offers. Keep the value equation and the bundling ideas, and drop the manipulation. See [[Dark Patterns and Ethical Monetization]] and [[Dark Patterns and the Law - Regulation Tracker]].

**Pairing with vault notes:** [[Finding App Ideas]], [[Validating App Ideas]], [[MVP Scoping and Estimation]], [[Indie Dev Playbook]], [[Pricing Models for Desktop Utilities]], [[Marketing a PC Utility]], [[Marketing an Indie Game]].

**If you only read one:** The Mom Test, before you start your next app. Read Shape Up (free) for planning.

## UX and interaction design

| Book | Why | For | Cost | Edition | Link |
|---|---|---|---|---|---|
| **Don't Make Me Think, Revisited**, Steve Krug | People scan, satisfice and muddle through. Make the obvious thing obvious, and run cheap "hallway" usability tests | Everyone; about two hours | Paid | **3rd ed., 2014** (from knowledge). Krug's *Rocket Surgery Made Easy* covers DIY usability testing | Search title |
| **Laws of UX**, Jon Yablonski | Psychology heuristics turned into design rules: Jakob's Law, Fitts's Law, Hick's Law, Miller's Law, Peak-End Rule, Aesthetic-Usability Effect, Doherty Threshold and more | Beginner to intermediate; quick reference | **Free website** + paid book | **2nd ed., O'Reilly, 2024** (digital Jan 2024, print spring 2024). Deeper psychology and refreshed examples | https://lawsofux.com ; book: https://lawsofux.com/book/ |
| **The Design of Everyday Things**, Don Norman | Affordances, signifiers, mapping, feedback, conceptual models, and why "user error" is usually design error | Everyone; the foundation book | Paid | **Revised and expanded ed., 2013** (from knowledge). Get this, not the 1988 *Psychology of Everyday Things* | Search title |

**Pairing with vault notes:** [[Laws of UX]] (the vault's own summary of the laws), [[UI Patterns That Keep Users]], [[Behavioural Science Cheat Sheet for Product Design]], [[First-Time User Experience]], [[UI Review Checklist]].

**If you only read one:** Don't Make Me Think. Then keep lawsofux.com open while you design.

## Decision guide

| If you... | Read |
|---|---|
| Write classes that keep growing and are hard to change | A Philosophy of Software Design |
| Are adding a backend, sync, or a second database | DDIA 2nd ed. |
| Inherited code with no tests (or an AI wrote it) | Working Effectively with Legacy Code, then Refactoring |
| Have UI freezes or async bugs in WPF/WinUI | Concurrency in C# Cookbook |
| Have a `Program.cs` with 200 registrations | Dependency Injection Principles, Practices, and Patterns |
| Want to know what C# really compiles to | C# in Depth (4th), then the free Microsoft Learn "What's new" pages for C# 8+ |
| Make apps that look amateur | Refactoring UI |
| Fight CSS layout | Every Layout, or CSS for JavaScript Developers |
| Are encrypting user data | Serious Cryptography 2nd ed. |
| Need a security review process | Threats (2023), then Threat Modeling (2014) |
| Are making your first game architecture | Game Programming Patterns |
| Have movement or combat that feels "floaty" | Game Feel, plus [[Game Feel and Juice]] |
| Are designing a Roblox or mobile game loop | The Art of Game Design |
| Are writing your own physics or spatial queries | Real-Time Collision Detection |
| Have an idea and are about to build it | The Mom Test |
| Can't explain why someone should buy it | Obviously Awesome |
| Are drowning in tasks | Shape Up |

## Start here if you only have a weekend

A two-day plan that gives the most return per hour. Everything on Saturday is free.

**Saturday (free, about 7 hours)**
1. **Morning (3 h): Game Programming Patterns.** Read "Game Loop", "Update Method", "State", "Observer", "Component" and "Object Pool". Map each to your current Roblox, Godot or Unity project, and write down one place you'd use it.
2. **Afternoon (2 h): Shape Up, Part 1 ("Shaping").** Then write a one-page "pitch" for your next feature with an appetite (for example, "two weeks"), using [[One-Page Spec Template]].
3. **Evening (2 h): lawsofux.com.** Read every law card. Open your app and find one violation of Hick's, Fitts's or Jakob's Law. Fix it.

**Sunday (two cheap paid books, about 6 hours)**
1. **Morning (2–3 h): The Mom Test.** It's short. Write five interview questions for your next app idea that ask about past behaviour, not opinions.
2. **Afternoon (3 h): A Philosophy of Software Design**, chapters 1–10 (complexity, deep modules, information hiding, general-purpose modules). Pick your shallowest class and make it deeper.

**Next weekend:** Refactoring UI for the look, or Concurrency in C# Cookbook chapters 1–2 and 10 (async basics and cancellation) for the code.

## Worked example

**Task:** a desktop file-encryption tool's codebase is growing messy and async bugs keep appearing; plan the next three months of reading so each book fixes a real problem.

1. **Month 1: Concurrency in C# Cookbook, 2nd ed. (Cleary).** Read the async basics, cancellation and channels recipes first. Apply each one: replace any `async void` handlers, thread `CancellationToken` through the folder-encryption service, and move the background file queue onto a channel. Cross-check with [[Concurrency Models - .NET, TypeScript, Python and Luau]].
2. **Month 2: A Philosophy of Software Design (Ousterhout).** Use the "deep modules" idea on the container layer: one `EncryptedArchive` with a small interface instead of five shallow helper classes. Record the decision in an ADR ([[Architecture Decision Records]]).
3. **Month 3: Serious Cryptography, 2nd ed. (Aumasson).** Read the authenticated encryption and password hashing chapters, then review the encrypted file format against them. The book explains why; [[Crypto Libraries - Don't Roll Your Own]] says which library to call.
4. **Throughout:** when a change feels risky, use one technique from Working Effectively with Legacy Code (characterisation tests before refactoring), alongside [[Refactoring Legacy Code Safely]].
5. **Write back:** after each book, add 3–5 lessons to the relevant vault note rather than a separate book summary.

---

## How to use these references (quality bar)

A book is only worth reading if it changes code or decisions. Before an AI recommends one or cites it in a design:

- [ ] **Edition checked** on the publisher's page. Code-heavy books age with their language version; principle books age slowly.
- [ ] **Free online edition preferred for AI use.** An agent can read Crafting Interpreters, Game Programming Patterns, Eloquent JavaScript or the Google SRE book directly; it cannot read a paid PDF. Cite chapter URLs.
- [ ] **One book per real problem.** Match the book to a pain the project has now (see the worked examples).
- [ ] **Lessons written back into the vault** as 3–5 rules in the matching note, with the book and chapter.
- [ ] **No long quotes.** Summarise in your own words and cite; book text is copyrighted.
- [ ] **Old code samples translated**, not copied: a 2018 example in JavaScript or C# needs current APIs.

What great looks like: each architectural choice in a project has a one-line "why" that names a book chapter or talk, and each book read has left at least one concrete rule in a vault note.

## More books (added 2026-12-01)

Links returned HTTP 200 on 2026-12-01 unless marked. Editions marked *(from knowledge)* were not confirmed on a publisher page in this pass.

### Free to read online (best for AI agents)

| Book | Author | Why | Link |
|---|---|---|---|
| **Crafting Interpreters** | Robert Nystrom | Build a scripting language twice (tree-walker in Java, bytecode VM in C). Teaches parsing, scopes, closures and GC — useful for command languages in bots, modding systems and config DSLs | https://craftinginterpreters.com |
| **Eloquent JavaScript** (4th edition, confirmed on the site) | Marijn Haverbeke | Modern JavaScript from the ground up, with exercises in the browser | https://eloquentjavascript.net |
| **The Rust Programming Language** | Klabnik, Nichols (and community) | The official Rust book | https://doc.rust-lang.org/book/ |
| **Software Engineering at Google** | Winters, Manshreck, Wright (eds.) | Code review, testing at scale, dependency management, deprecation — the "how teams keep code healthy for years" book | https://abseil.io/resources/swe-book |
| **Site Reliability Engineering** | Google (Beyer et al., eds.) | SLOs, error budgets, postmortem culture, on-call | https://sre.google/sre-book/table-of-contents/ |
| **High Performance Browser Networking** | Ilya Grigorik | TCP, TLS, HTTP/2, WebSocket and WebRTC performance; still the clearest network primer for web and realtime apps (some HTTP/3 material is newer than the book) | https://hpbn.co |
| **Inclusive Components** | Heydon Pickering | Accessible patterns for toggles, menus, tabs, cards, notifications | https://inclusive-components.design |
| **Resilient Web Design** | Jeremy Keith | Progressive enhancement and the history behind it; short | https://resilientwebdesign.com |

### Engineering and reliability

| Book | Author | Why | Edition | Link |
|---|---|---|---|---|
| **Unit Testing Principles, Practices, and Patterns** | Vladimir Khorikov | The best testing book for C# developers: what to mock (and not), output vs state vs communication tests | 1st, 2020 *(from knowledge)* | https://www.manning.com/books/unit-testing |
| **Release It!** | Michael Nygard | Stability patterns: timeouts, circuit breakers, bulkheads, steady state. Directly relevant to bots and backends that call flaky APIs | 2nd edition (confirmed on pragprog.com) | https://pragprog.com/titles/mnee2/release-it-second-edition/ |
| **Understanding Distributed Systems** | Roberto Vitillo | A short, practical tour of replication, consistency, scaling and resilience | 2nd, 2022 *(from knowledge)* | https://understandingdistributed.systems |
| **Database Internals** | Alex Petrov | How storage engines (B-trees, LSM trees) and distributed databases work | 1st, 2019 *(from knowledge)* | https://www.databass.dev |
| **Grokking Algorithms** | Aditya Bhargava | Illustrated algorithms for beginners: search, sort, graphs, dynamic programming | 2nd edition (confirmed on manning.com) | https://www.manning.com/books/grokking-algorithms-second-edition |
| **Effective TypeScript** | Dan Vanderkam | 80+ specific items on using TypeScript's type system well | 2nd edition (confirmed on the site) | https://effectivetypescript.com |

### Security

| Book | Author | Why | Link |
|---|---|---|---|
| **Hacking APIs** | Corey Ball | Testing REST and GraphQL APIs the way attackers do (BOLA, mass assignment, rate limits) — the checklist a bot dashboard or game backend API should survive | https://nostarch.com/hacking-apis |
| **Alice and Bob Learn Application Security** | Tanya Janca | Secure SDLC for developers new to security | Publisher link not confirmed (the guessed No Starch URL returned 404); search the title |

### Game design and production

| Book | Author | Why | Link |
|---|---|---|---|
| **Blood, Sweat, and Pixels** | Jason Schreier | Ten real game productions (including Stardew Valley, Shovel Knight, Destiny and The Witcher 3) — what crunch, scope and pivots look like | Search title *(from knowledge, 2017)* |
| **A Theory of Fun for Game Design** | Raph Koster | Why games are fun (learning patterns) and why they get boring | https://www.theoryoffun.com (returned 406 to the automated check — **unverified**) |
| **Designing Games** | Tynan Sylvester | From the creator of RimWorld: emergence, elegance, decision-making in design | Search title *(from knowledge, 2013)* |

## Common AI mistakes when recommending books

| Mistake | Fix |
|---|---|
| Recommending an old edition (DDIA 1st, Refactoring 1st, Game Engine Architecture 3rd) | Check the publisher page; the vault lists current editions above |
| Citing a chapter or quote from memory | Link the free online chapter or say "see chapter on X" without quoting |
| Recommending ten books for one problem | One book, one chapter, one change to make |
| Copying sample code from a book into production | Book code teaches; rewrite with current APIs, tests and error handling |
| Recommending paid books when a free, equally good one exists | Prefer the free online books for first reading |
| Treating Clean Code rules as laws | Weigh them against A Philosophy of Software Design and the project's conventions |

## Second worked example: reading plan for a Discord bot that keeps falling over

**Situation:** a community Discord bot crashes when an external API is slow, loses scheduled reminders on restart, and has no tests.

1. **Week 1–2: Release It! (2nd ed.), stability patterns.** Add timeouts to every outbound call, a circuit breaker around the slow API, and a bulkhead (separate queue) for slow commands so `/ping` never waits behind them. Record the patterns in [[Discord Bot Architecture and Scaling]].
2. **Week 3: Site Reliability Engineering, chapters on SLOs and postmortems (free online).** Set one SLO ("99% of commands answered within 3 seconds") and write a short postmortem for the last outage ([[Postmortems - Outages, Data Loss and Bad Deploys]]).
3. **Week 4: Unit Testing Principles, Practices, and Patterns.** Split the bot into a pure core and thin Discord/database adapters; test the core with output-based tests. (The same idea as Gary Bernhardt's "Boundaries" talk in [[Talks, Courses and Channels Worth Your Time]].)
4. **Week 5: Database Internals, only the chapters on durability.** Move reminders from in-memory timers to a persisted job table polled on startup ([[Background Jobs and Queues]]).
5. **Week 6: Hacking APIs, the authorisation chapters,** then audit the bot's dashboard API for broken object-level authorisation ([[Discord Bot Security, Permissions and Abuse Prevention]]).
6. **Write back:** 3–5 rules per book into the bot's architecture note.

## Pitfalls

- **Reading the old edition.** DDIA (2017 → 2026), Clean Code (2008 → 2025), Game Engine Architecture (3rd 2018 → 4th 2026), The Pragmatic Programmer (1999 → 2019) and Laws of UX (2020 → 2024) all have newer editions. Second-hand bookshops and old PDFs are usually the old one. **Fix:** check the year on the copyright page.
- **Learning current APIs from old books.** C# in Depth 4th stops at C# 7/8, CLR via C# at .NET Framework 4.5, and WAHH at 2011-era web apps. **Fix:** use old books for *concepts*, and official docs (Microsoft Learn, MDN, PortSwigger Academy) for current APIs.
- **Applying Clean Code / Clean Architecture dogmatically.** Lots of tiny classes and layers make a solo project slower. **Fix:** read Ousterhout alongside it, and use [[Architecture Anti-Patterns Checklist]].
- **Reading instead of building ("tutorial hell" for books).** Ten books read and nothing shipped is worse than one book and one app. **Fix:** one book at a time, and apply each chapter to a real project within a week. See [[Finishing, Shipping and Killing Projects]] and [[Scope Control and Game Jams]].
- **Buying the encyclopaedia first.** Game Engine Architecture (about 1,400 pages) and Real-Time Collision Detection are reference books. You don't need them to ship a Roblox or Godot game. **Fix:** start with Game Programming Patterns and the engine docs.
- **Taking business books as rules.** Hormozi's urgency and scarcity tactics become dark patterns in apps, and Walling's 2010 marketing chapters are dated. **Fix:** keep the frameworks and check tactics against [[Dark Patterns and Ethical Monetization]].
- **Pirated PDFs.** They're often old editions, sometimes carry malware, and they don't pay the authors. Several of the best books here are free legally (Game Programming Patterns, Shape Up, web.dev, lawsofux.com).

## FAQ

**Which books can an AI agent read directly?**
The free online ones: Crafting Interpreters, Game Programming Patterns, Eloquent JavaScript, The Rust Programming Language, Software Engineering at Google, the Google SRE book, High Performance Browser Networking, Inclusive Components, Resilient Web Design.

**Best book for making a bot or backend survive flaky APIs?**
Release It! (2nd edition, Nygard): timeouts, circuit breakers, bulkheads.

**Best testing book for C#?**
Unit Testing Principles, Practices, and Patterns (Khorikov).

**I can read one book this year. Which one?**
A Philosophy of Software Design for code quality, or The Mom Test if the bigger risk is building something nobody buys.

**Is the first edition of Designing Data-Intensive Applications still worth it?**
The ideas are, but get the 2nd edition (Kleppmann and Riccomini, early 2026) if you are buying. It covers newer systems.

**Are there good free books?**
Yes: Game Programming Patterns and Shape Up are free online, and the note marks other free resources.

**Is a 2004 book like Working Effectively with Legacy Code out of date?**
The techniques (seams, characterisation tests) still apply. The examples are old Java/C++; translate them to C#.

**Which book helps most with selling apps?**
The Mom Test for customer conversations, then the books in the "Product, indie business and selling" section.

**Should I read Refactoring UI as a developer?**
Yes, if your UIs look "programmer-made". It is practical spacing, hierarchy and colour advice. Pair it with [[Visual Design Fundamentals]].

**How do I avoid reading instead of building?**
Read one chapter, apply it to the current project the same week, and write the lesson into the vault.

## Unverified / changes fast

- **Not re-checked in this pass (from general knowledge):** editions and years for A Philosophy of Software Design (2nd, 2021), Refactoring (2nd, 2018), Working Effectively with Legacy Code (2004), The Pragmatic Programmer (20th Anniversary, 2019), Domain-Driven Design (2003), Learning Domain-Driven Design (2021), Clean Architecture (2017), CLR via C# (4th, 2012), Refactoring UI (2018), Threat Modeling (2014), The Art of Game Design (3rd, 2019), Game Feel (2008), Real-Time Collision Detection (2004/05), The Mom Test (2013), Shape Up (2019), Obviously Awesome (2019), Sales Pitch (2023), Start Small Stay Small (2010), $100M Offers (2021), Don't Make Me Think Revisited (2014), The Design of Everyday Things (2013).
- **Links re-checked 2026-12-01:** refactoringui.com, momtestbook.com, pragprog.com and refactoring.com load; realtimecollisiondetection.net returned HTTP 406 to the automated check (site may block scripts) — still **unverified**. Entries marked "Search title" have no link on purpose.
- **C# in a Nutshell:** latest edition and C# version not checked.
- **Books added 2026-12-01 marked *(from knowledge)*:** editions and years for Unit Testing Principles (1st, 2020), Understanding Distributed Systems (2nd, 2022), Database Internals (1st, 2019), Blood, Sweat, and Pixels (2017), Designing Games (2013) were not confirmed on a publisher page.
- **Alice and Bob Learn Application Security:** publisher URL not found; A Theory of Fun site returned 406.
- **Exact release days** for DDIA 2nd ed. (27 Feb to 3 Mar 2026) and Game Engine Architecture 4th ed. (Jan to Apr 2026) differ between retailers.
- **Course availability and prices** (CSS for JavaScript Developers, Whimsical Animations, Every Layout) change. Whimsical Animations was "in development, expected 2026" on 2026-11-28.
- A **C# in Depth 5th edition** wasn't found on 2026-11-28. If one appears, it replaces the age caveat above.

## Sources

- 2026-12-01: HTTP status and page titles for every link in "More books"; edition confirmed on-page for Eloquent JavaScript (4th), Effective TypeScript (2nd), Release It! (2nd, pragprog URL `mnee2`) and Grokking Algorithms (2nd, Manning URL).

- DDIA 2nd ed.: O'Reilly listing https://www.oreilly.com/library/view/designing-data-intensive-applications/9781098119058/ and Kleppmann's post https://martin.kleppmann.com/2026/03/24/designing-data-intensive-applications-2e.html confirmed the edition, co-author and early-2026 release (checked 2026-11)
- Clean Code 2nd ed.: Pearson https://www.pearson.com/en-us/subject-catalog/p/clean-code-a-handbook-of-agile-software-craftsmanship-2nd-edition/P200000013239 and O'Reilly https://www.oreilly.com/library/view/clean-code-a/9780135398586/ confirmed Sept/Oct 2025, more languages and an AI chapter (2026-11)
- C# in Depth 4th ed.: https://www.oreilly.com/library/view/c-in-depth-fourth/9781617294532/ confirmed 2019, C# 5–7. No 5th edition found (2026-11)
- Concurrency in C# Cookbook 2nd ed.: https://oreilly.com/library/view/concurrency-in-c/9781492054498 confirmed Aug 2019, 85+ recipes, C# 8 (2026-11)
- DI Principles, Practices, and Patterns: https://www.manning.com/books/dependency-injection-principles-practices-patterns confirmed Manning, March 2019, Seemann and van Deursen (2026-11)
- web.dev Learn: https://web.dev/learn confirmed the 12-course list (2026-11)
- Every Layout: https://every-layout.dev confirmed "3rd edition" (2026-11)
- Josh W. Comeau courses: https://www.joshwcomeau.com/courses/ confirmed CSS for JavaScript Developers, The Joy of React and Whimsical Animations (2026-11)
- Serious Cryptography 2nd ed.: https://nostarch.com/seriouscrypto and the IEEE Cipher review https://www.ieee-security.org/Cipher/BookReviews/2024/Aumasson-by-dietrich.html confirmed the 2024 edition and the post-quantum and crypto-protocol chapters (2026-11)
- Threats (Shostack): https://shostack.org/books/threats-book.html and https://oreilly.com/library/view/threats/9781119895169 confirmed Wiley, Jan 2023 (2026-11)
- Game Engine Architecture 4th ed.: https://www.routledge.com/Game-Engine-Architecture-Two-Volume-Set/Gregory/p/book/9781041162605 and the Vol. I page https://www.routledge.com/Game-Engine-Architecture-Volume-I-Foundations-and-Core-Engine-Systems/Gregory/p/book/9781032443089 confirmed two volumes, new chapters and C++23 (2026-11)
- Laws of UX 2nd ed.: https://oreilly.com/library/view/laws-of-ux/9781098146955 and https://lawsofux.com/book/ confirmed the 2024 edition (2026-11)
- Game Programming Patterns: https://gameprogrammingpatterns.com (free online; general knowledge, also cited in [[Learning Hubs & Communities]])
- Shape Up: https://basecamp.com/shapeup (free online; general knowledge)
- PortSwigger Web Security Academy: https://portswigger.net/web-security (general knowledge)

## Related

- [[Talks, Courses and Channels Worth Your Time]] · [[Blogs, Newsletters and Communities]]: the rest of the Reference Library
- [[Learning Hubs & Communities]] · [[App Dev Learning Resources]] · [[Learning Resources]]: platform docs, courses and communities
- [[Note Standard - AI Reference Format]] · [[App Building Hub]] · [[AI Reference Guide]]
- Design: [[Architecture Styles for Small Apps]] · [[Refactoring Legacy Code Safely]] · [[Domain Modelling for Apps]] · [[Design Patterns That Matter in Apps]]
- Reliability and bots: [[Discord Bot Architecture and Scaling]] · [[Background Jobs and Queues]] · [[Postmortems - Outages, Data Loss and Bad Deploys]]
- Games: [[Game Programming Patterns]] · [[Game Feel and Juice]] · [[Game Engine Picker]]
- Product: [[Validating App Ideas]] · [[Indie Dev Playbook]] · [[Laws of UX]]
