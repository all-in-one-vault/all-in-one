---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [buildkit, glossary, reference, terms]
source: claude-chat
cssclasses: [sec-buildkit]
type: reference
summary: "An A-Z glossary of 630+ software terms across architecture, testing, web, backend, security, desktop, games, Roblox and AI, each in one or two plain-English lines with a link to the vault note that covers it."
use-when: ["a note, doc or AI answer uses a term you don't know", "explaining a concept in plain English to someone else", "finding which vault note covers a topic", "checking two similar terms (authentication vs authorisation, mock vs stub)"]
stack: [general, csharp, typescript, luau, roblox, web, dotnet]
level: beginner
---

# Software Development Glossary

Plain-English definitions, one or two lines each. The **See** column links the vault note that covers the term in depth; a dash means no dedicated note yet. Terms are sorted A-Z; acronyms are listed under their letters (e.g. "CSRF" under C).

> [!summary] TL;DR
> - 630+ terms (636 on 2026-11-28: 521 plus 115 added from terms used across the vault), A-Z, grouped by first letter. Use Ctrl+F (or Obsidian search) for a term.
> - Each entry: what it is, and when it matters for the stacks this vault covers (C#/.NET, TypeScript, Roblox/Luau, small teams and solo developers).
> - Follow the **See** link for code, numbers and decisions; this note only defines.
> - Similar terms are cross-referenced in the text ("compare: stub").

## Use this note when

- A word in a note, error message, doc or AI answer is unclear.
- You want the vault note that covers a topic, starting from its name.

Read instead: [[AI Reference Guide]] to find where to start a build; the section MOCs (for example [[Software Architecture MOC]], [[Testing & Quality MOC]], [[Roblox Development MOC]]) for reading order.

## A

| Term | Meaning | See |
|---|---|---|
| A/B test | Show two versions to random groups of users and compare a metric to see which is better. | [[Pricing Experiments and A-B Tests for a Solo Product]] |
| Abstraction | Hiding details behind a simpler interface so callers don't need to know how something works. | [[SOLID and Clean Code in CSharp]] |
| Acceptance test | A test that checks a feature does what the user asked for, written from the user's point of view. | [[Solo Developer Testing Strategy]] |
| Access token | A short-lived credential an app sends with API calls to prove who it is acting for. | [[Auth Protocols OAuth OIDC JWT and Passkeys]] |
| Accessibility (a11y) | Making software usable by people with disabilities: screen readers, keyboard use, contrast, captions. | [[Web Accessibility WCAG 2.2 AA]] |
| ACID | Atomicity, Consistency, Isolation, Durability: the guarantees a database transaction gives. | [[Databases SQL Engines and NoSQL]] |
| Actor (Parallel Luau) | An `Actor` instance that lets the scripts under it run in parallel on other CPU cores; code must `task.synchronize()` before touching the game world. | [[Errors and Fixes - Roblox and Luau]] |
| ADR | Architecture Decision Record: a short note recording a technical decision, the options and why. | [[Architecture Decision Records]] |
| AES-GCM | Authenticated encryption: AES with a built-in integrity tag, so tampering is detected. Needs a unique nonce per message. | [[Cookbook - CSharp Everyday Tasks]] |
| Agent (AI) | An LLM that calls tools in a loop, deciding the next step from each result, until a task is done. | [[Building Agents - Tool Loop vs Managed Agents vs Agent SDK]] |
| AGENTS.md / CLAUDE.md | Files in a repo that tell AI coding assistants the project's rules, commands and layout. | [[CLAUDE.md and AGENTS.md Templates per Project Type]] |
| Aggregate (DDD) | A cluster of objects treated as one unit for changes, with one root that guards its rules. | [[Domain Modelling for Apps]] |
| Ahead-of-time (AOT) compilation | Compiling to machine code at build time instead of at run time; faster start, smaller memory. | [[Native Interop - P-Invoke, C++ and Native AOT]] |
| Analytics event | A named record of something a user did ("level_completed") sent for later counting. | [[Analytics Crash Reporting and Experiments]] |
| Anti-cheat | Software in games that detects cheating; often blocks overlays and injected code. | [[Anti-Cheat Compatibility Checklist]] |
| Anti-pattern | A common solution that looks right but causes problems later. | [[Architecture Anti-Patterns Checklist]] |
| API | Application Programming Interface: the functions, endpoints or messages one piece of software offers another. | [[Designing APIs and SDKs]] |
| API key | A secret string that identifies the calling app to a service; never ship it in client code. | [[Keys, Cost Control and Abuse Prevention for Paid Apps]] |
| Argon2id | The recommended password-hashing algorithm; deliberately slow and memory-hungry to resist cracking. | [[Crypto Libraries - Don't Roll Your Own]] |
| ARM64 | The 64-bit Arm CPU architecture used by Windows on Arm laptops, phones and Apple Silicon; native builds run faster than emulated x64. | [[Windows on ARM64 for Desktop Apps]] |
| Arrange-Act-Assert | Test layout: set up, do the thing, check the result. | [[Unit Testing in .NET]] |
| Artifact (build) | A file produced by a build, such as an installer, zip or package. | [[Git and GitHub Workflow for a Solo Dev]] |
| Assertion | A check in a test or code that fails loudly if a condition is false. | [[Unit Testing in .NET]] |
| Asset pipeline | The steps that turn source art and audio into the files a game or app ships. | [[Asset Pipelines for WPF, WinUI, Electron, Web, Roblox, Godot and Unity]] |
| async / await | Language features for writing non-blocking code that reads like normal step-by-step code. | [[Concurrency Models - .NET, TypeScript, Python and Luau]] |
| Atomic write | Saving a file so readers see either the old or the new version, never half; done with temp file + rename. | [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] |
| Attack surface | Every place an attacker can send input or reach your system. | [[Security Mistakes, Incidents and Threat Model]] |
| Attestation (build provenance) | A signed statement of how and where a file was built (repo, commit, workflow), so users can verify a download came from your CI. | [[Dependency and Supply-Chain Hygiene]] |
| Attribute (Roblox) | A named value (number, string, `Vector3`…) stored on any Instance with `SetAttribute`; replicates and fires change events. | [[Cookbook - Luau and Roblox Recipes]] |
| Authentication (authn) | Proving who someone is (password, passkey, OAuth). Compare: authorisation. | [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]] |
| Authorisation (authz) | Deciding what an authenticated user is allowed to do. | [[Multi-Tenant and Team Accounts]] |
| Autosave | Saving progress on a timer as well as on exit, so a crash loses minutes, not hours. In Roblox, usually every few minutes per player. | [[DataStores, Session Locking and ProfileStore]] |
| Auto-update | An app checking for, downloading and installing new versions itself. | [[Auto-Update Options]] |
| Avalonia | A cross-platform .NET UI framework with XAML, similar to WPF. | [[Cross-Platform Desktop Frameworks Compared]] |

## B

| Term | Meaning | See |
|---|---|---|
| Backend | The server-side part of an app: APIs, databases, jobs. | [[Choosing a Backend as a Solo Dev]] |
| Backoff (exponential) | Waiting longer after each failed retry (1 s, 2 s, 4 s...), usually with random jitter. | [[Error Handling Result Types and Resilience]] |
| Backpressure | A way for a slow consumer to tell a fast producer to slow down, so queues don't explode. | [[Background Jobs and Queues]] |
| Backup (3-2-1 rule) | Three copies, two kinds of media, one off-site. | [[Backups and Disaster Recovery]] |
| Barrel file | An `index.ts` that re-exports a folder's modules; handy but slows builds and causes cycles. | [[Coding Conventions - CSharp, TypeScript and Luau]] |
| Baseline (performance) | A stored measurement from a known-good build that later builds are compared against, with a tolerance. | [[Performance Budgets and Measurement Recipes]] |
| bcrypt | An older password hash; still acceptable for legacy systems but limited to 72 bytes of input. | [[Numbers Every Developer Should Know]] |
| Behaviour tree | A tree of tasks and conditions used to drive game AI decisions. | [[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]] |
| Benchmark | A repeatable measurement of how fast some code runs. | [[Benchmarks and Performance Tests]] |
| Beta | A pre-release version given to real users to find problems. | [[Running a Beta Programme End to End]] |
| BFF (backend for frontend) | A small server that a specific front end talks to, which holds secrets and calls other APIs on its behalf. | [[Choosing a Backend as a Solo Dev]] |
| Big-O notation | A way to describe how work grows with input size: O(1) constant, O(n) linear, O(n²) quadratic. | - |
| BindToClose | Roblox callback that runs when a server shuts down, used to save player data in time. | [[DataStores, Session Locking and ProfileStore]] |
| Bloom filter | A compact data structure that answers "definitely not in the set" or "probably in the set"; used for fast pre-checks like breached-password lists. | [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] |
| Blue-green deployment | Run the new version alongside the old one, then switch traffic over; switch back if it breaks. | [[Deploying Backends Docker PaaS and VPS]] |
| BOM (byte order mark) | Invisible bytes at the start of a text file marking its encoding; can break parsers. | [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] |
| Bootstrapper (Windows App SDK) | The start-up code that finds and loads the Windows App Runtime for an unpackaged WinUI 3 app. | [[Errors and Fixes - WPF and WinUI]] |
| Bounded context | A part of a system where words have one clear meaning; a boundary in domain-driven design. | [[Domain Modelling for Apps]] |
| Branch (Git) | A movable pointer to a line of commits, used to work on a change in isolation. | [[Git Conventions and Templates]] |
| Breaking change | A change that makes existing users, data or callers stop working; bumps the major version. | [[Versioning, Changelogs and Release Notes]] |
| Breakpoint | A marker that pauses a running program in the debugger at a line. | [[Debugging Techniques]] |
| Brotli | A compression format (better ratio than gzip) used for web assets and supported by .NET's `BrotliStream`. | [[Cookbook - CSharp Everyday Tasks]] |
| Buffer (Luau) | A fixed-size block of raw bytes in Luau for compact binary data. | [[Data Formats and Serialisation Cheat Sheet]] |
| Bug triage | Sorting incoming bugs by severity and deciding what to fix first. | [[Bug Triage Repro and Crash Dumps]] |
| Build | Turning source code into something runnable (compile, bundle, package). | [[Package Managers and Build Tools]] |
| Bun | A fast JavaScript runtime, bundler and package manager in one tool. | [[JavaScript Runtimes - Node, Bun and Deno]] |
| Bundler | A tool that combines JS/CSS modules into fewer files for the browser (Vite, esbuild, Rollup). | [[Package Managers and Build Tools]] |
| Bus factor | How many people would have to disappear before a project stalls; for a solo project it's 1, so write things down. | [[Giving AI the Right Context]] |
| Business logic | The rules specific to your product (prices, rewards, permissions), as opposed to plumbing. | [[Domain Modelling for Apps]] |
| Bytecode | An intermediate instruction format run by a virtual machine (.NET IL, Luau bytecode, Java). | - |

## C

| Term | Meaning | See |
|---|---|---|
| Cache | A fast copy of data kept nearby so you don't fetch or compute it again. | [[Caching and Scaling Just Enough]] |
| Cache invalidation | Deciding when cached data is stale and must be refreshed; famously hard. | [[Caching Architecture for Desktop Apps]] |
| Callback | A function passed to another function to be called later. | - |
| Canary release | Shipping a change to a small share of users first and watching for problems. | [[Configuration and Feature Flags]] |
| CCU | Concurrent users: how many people are in a game or app at the same moment. | [[Analytics, Live Ops and Events]] |
| CDN | Content Delivery Network: servers worldwide that cache and serve your files close to users. | [[File Storage and CDNs]] |
| CFrame | Roblox data type holding a position and rotation in 3D. | [[Luau Language Essentials]] |
| Changelog | A human-readable list of what changed in each version. | [[Versioning, Changelogs and Release Notes]] |
| Characterisation test | A test that records what existing code does today (right or wrong) so a refactor can prove it changed nothing. | [[AI Task Brief and Acceptance Criteria Templates]] |
| Checksum | A short value computed from a file (often SHA-256) to check it downloaded intact; published as `SHA256SUMS.txt` with releases. | [[Git Conventions and Templates]] |
| Churn | The share of users who stop using or paying for a product in a period; the opposite of retention. | [[Analytics, Live Ops and Events]] |
| CI / CD | Continuous Integration (build and test every change) / Continuous Delivery or Deployment (ship automatically). | [[Git and GitHub Workflow for a Solo Dev]] |
| Circuit breaker | Stops calling a failing service for a while so it can recover and your app fails fast. | [[Error Handling Result Types and Resilience]] |
| Clean Architecture | Layering where business rules sit in the middle and depend on nothing external. | [[Architecture Styles for Small Apps]] |
| CLI | Command-Line Interface: a program you use by typing commands. | [[CLI Tools Build Guide]] |
| Client-server model | Clients (players, browsers) request; the server holds the truth and decides. | [[Client-Server Architecture and Remote Security]] |
| Closure | A function that remembers variables from where it was created. | [[Luau Language Essentials]] |
| Code review | Reading a change before merging it to catch bugs and keep quality. | [[Code Review for a Solo Developer]] |
| Code signing | Signing an executable with a certificate so Windows and users can trust who made it. | [[Code Signing and SmartScreen]] |
| CODEOWNERS | GitHub file mapping paths to people who must review changes there. | [[Git Conventions and Templates]] |
| Code smell | A pattern in code that hints at a deeper design problem (long method, god object, duplicated logic), not a bug by itself. | [[Reviewing AI-Generated Code Checklist]] |
| Cohesion | How closely the parts of a module belong together; high cohesion is good. | [[Modularity and Dependency Management]] |
| Cold start | The time from launching an app (or serverless function) with nothing cached until it's usable. | [[Performance and Startup Time for Desktop Apps]] |
| CollectionService (Roblox) | The service for tagging Instances and reacting when tagged objects appear or disappear; good for "all doors" or "all coins". | [[Cookbook - Luau and Roblox Recipes]] |
| Collision group | Roblox/engine setting that decides which objects can bump into each other. | [[Physics and Collision Basics]] |
| Command palette | A searchable list of every app command opened with a shortcut (Ctrl+Shift+P, Ctrl+K). | [[Reusable Feature Blueprints]] |
| Command pattern | Wrapping an action as an object so it can be queued, logged or undone. | [[Undo Redo and Command History]] |
| Commit (Git) | A saved snapshot of changes with a message, author and parent. | [[Git Conventions and Templates]] |
| Composition over inheritance | Build behaviour by combining small objects rather than deep class hierarchies. | [[Design Patterns That Matter in Apps]] |
| Composition root | The one place at startup where all dependencies are created and wired. | [[Composition Roots and Dependency Injection Design]] |
| Concurrency | Several tasks in progress at once (not necessarily at the same instant). Compare: parallelism. | [[Concurrency Models - .NET, TypeScript, Python and Luau]] |
| Configuration | Settings that change behaviour without changing code. | [[Configuration and Feature Flags]] |
| Connection pool | A set of open database or HTTP connections reused instead of opened per request. | [[Caching and Scaling Just Enough]] |
| Context window | The maximum amount of text (tokens) an LLM can consider at once. | [[Prompt Engineering for App Features]] |
| Continuous Native Generation (CNG) | Expo's approach of generating the `ios/` and `android/` folders from config at build time instead of editing them by hand. | [[CLAUDE.md and AGENTS.md Templates per Project Type]] |
| Contract test | A test checking that a client and an API agree on request and response shapes. | [[Contract Testing Between App and Your Own API]] |
| Conventional Commits | A commit message format: `type(scope): summary`, used to automate versions and changelogs. | [[Git Conventions and Templates]] |
| Conversion rate | The share of visitors or users who complete a goal (sign up, buy, upgrade). | [[Landing Pages That Sell an App]] |
| Cookie | A small piece of data a site stores in the browser and gets back on each request; used for sessions. Mark auth cookies `HttpOnly`, `Secure`, `SameSite`. | [[Web Security - OWASP Top 10 2025, CSP and Headers]] |
| Core loop | The repeated cycle of actions at the heart of a game or app (play, earn, upgrade). | [[Core Loops, Progression and Rewards]] |
| Corepack | A Node tool that installs the package manager version pinned in `package.json` (`packageManager`). | [[Errors and Fixes - TypeScript, Node and Web Builds]] |
| Core Web Vitals | Google's user-experience metrics: LCP, INP, CLS. | [[Web Performance and Core Web Vitals]] |
| Coroutine | A function that can pause and resume later; Luau's basis for yielding. | [[Luau Language Essentials]] |
| CORS | Cross-Origin Resource Sharing: browser rules for which websites may call your API. | [[Web Security - OWASP Top 10 2025, CSP and Headers]] |
| Coupling | How much one module depends on another's details; low coupling is good. | [[Modularity and Dependency Management]] |
| Coverage (code) | The share of code run by tests; useful signal, poor target. | [[Mutation Testing and Code Coverage]] |
| CQRS | Command Query Responsibility Segregation: separate models for writing and reading data. | [[Architecture Styles for Small Apps]] |
| Crash dump | A file capturing a program's memory and state when it crashed, for later debugging. | [[Bug Triage Repro and Crash Dumps]] |
| CRDT | Conflict-free Replicated Data Type: data that merges edits from many devices without conflicts. | [[Sync and Conflict Resolution as Architecture]] |
| Cron | A schedule format (and tool) for running jobs at set times. | [[Background Jobs and Queues]] |
| Cross-platform | Running on more than one OS from one codebase. | [[Cross-Platform Desktop Frameworks Compared]] |
| CrUX | The Chrome User Experience Report: Google's public field data of real Chrome users' Core Web Vitals per site. | [[Performance Budgets and Measurement Recipes]] |
| CSharpier | An opinionated code formatter for C# (the C# equivalent of Prettier). | [[Coding Conventions - CSharp, TypeScript and Luau]] |
| CSP | Content Security Policy: a header that limits what scripts and resources a web page may load. | [[Web Security - OWASP Top 10 2025, CSP and Headers]] |
| CSPRNG | Cryptographically secure random number generator; use it for tokens, keys and salts. | [[Crypto Libraries - Don't Roll Your Own]] |
| CSRF | Cross-Site Request Forgery: tricking a logged-in browser into sending an unwanted request. | [[Web Security - OWASP Top 10 2025, CSP and Headers]] |
| CSS | The language that styles web pages. | [[Modern HTML and CSS Features]] |
| CSV | Comma-separated values: a simple table text format with many pitfalls. | [[Data Formats and Serialisation Cheat Sheet]] |
| Culture (locale) | The language and region settings that change number, date and sort formats. | [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] |
| CVE | A public ID for a known security vulnerability. | [[Dependency and Supply-Chain Hygiene]] |
| Cyclomatic complexity | A count of independent paths through a function; high means hard to test. | [[Static Analysis and Nullable Reference Types]] |

## D

| Term | Meaning | See |
|---|---|---|
| Dark pattern | A UI trick that pushes users into choices against their interest. | [[Dark Patterns and Ethical Monetization]] |
| Data binding | Linking UI controls to data so changes flow automatically between them. | [[MVVM and Dependency Injection]] |
| Data race | Two threads access the same memory at the same time and at least one writes, without synchronisation; results depend on timing. | [[Concurrency Models - .NET, TypeScript, Python and Luau]] |
| DataStore | Roblox's persistent key-value storage for player and game data. | [[DataStores, Session Locking and ProfileStore]] |
| DAU / MAU | Daily / monthly active users. | [[Product Metrics for Solo Builders]] |
| DDC/CI | A protocol for controlling monitor settings (brightness, input) over the display cable. | [[DDC-CI Monitor Control from CSharp]] |
| Dead-letter queue | A holding queue for messages that failed processing too many times, so they can be inspected instead of retried forever. | [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] |
| Deadlock | Two tasks each waiting for the other forever. | [[Concurrency Models - .NET, TypeScript, Python and Luau]] |
| Debounce | Wait until input stops for a moment before acting (search box). Compare: throttle. | [[Motion and Micro-interactions]] |
| Debugger | A tool to pause, step through and inspect a running program. | [[Debugging Techniques]] |
| Decorator pattern | Wrapping an object to add behaviour without changing it (logging, caching, retry). | [[Design Patterns That Matter in Apps]] |
| Deep link | A URL or URI that opens a specific screen inside an app. | [[Push Notifications and Deep Links]] |
| Deferred events (Roblox) | Signal mode where event handlers run later in the frame instead of immediately; the default for new places. | [[Errors and Fixes - Roblox and Luau]] |
| Definition of Done (DoD) | An agreed checklist a task, feature or release must meet before it counts as finished. | [[Definition of Done Checklists per App Type]] |
| Delta time | Time since the last frame; multiply movement by it so speed doesn't depend on fps. | [[Game Architecture - Loop, Systems and ECS]] |
| Dependabot | GitHub's bot that opens pull requests to update dependencies and raises security alerts. | [[Dependency and Supply-Chain Hygiene]] |
| Dependency | A library or service your code relies on. | [[Dependency and Supply-Chain Hygiene]] |
| Dependency confusion | An attack where a public package with the same name as your private one gets installed instead. | [[Dependency and Supply-Chain Hygiene]] |
| Dependency injection (DI) | Giving an object what it needs from outside instead of it creating them itself. | [[MVVM and Dependency Injection]] |
| Dependency inversion | High-level code depends on abstractions, not concrete low-level classes (the D in SOLID). | [[SOLID and Clean Code in CSharp]] |
| Deprecation | Marking something as "will be removed; stop using it". | [[Versioning, Changelogs and Release Notes]] |
| Deserialisation | Turning bytes or text (JSON) back into objects; unsafe deserialisers are a security risk. | [[Data Formats and Serialisation Cheat Sheet]] |
| Design system | A shared set of components, tokens and rules for consistent UI. | [[Design Systems and Tokens]] |
| Design token | A named design value (colour, spacing, radius) used in code and design tools. | [[Design Tokens Starter Kit - CSS, Tailwind and XAML]] |
| Deterministic build | The same source always produces byte-identical output; helps verify releases. | [[Secure Auto-Update and Supply-Chain Safety]] |
| Dev container | A Docker-based development environment defined in the repo. | [[Docker and Dev Containers for Local Development]] |
| Developer Console (Roblox) | The F9 in-game console showing logs, memory, network and server stats for a live server. | [[Errors and Fixes - Roblox and Luau]] |
| Developer product (Roblox) | An item players can buy many times with Robux (currency packs, boosts); granted in `ProcessReceipt`. | [[Monetisation]] |
| Diff | The line-by-line difference between two versions of a file. | [[Git and GitHub Workflow for a Solo Dev]] |
| Discriminated union | A type that is one of several shapes, told apart by a tag field (`kind: "ok"`). | [[TypeScript Essentials for Apps]] |
| DNS | Domain Name System: turns names like example.com into IP addresses. | [[Hosting and Deploying Websites]] |
| Docker | A tool that packages an app and its dependencies into a container image. | [[Docker and Dev Containers for Local Development]] |
| Dogfooding | Using your own product daily so you hit its bugs before customers do. | [[Release Readiness Checklist - Any App]] |
| DOM | Document Object Model: the browser's tree of page elements that JavaScript changes. | [[Modern HTML and CSS Features]] |
| Domain model | Code that represents the real concepts and rules of your problem area. | [[Domain Modelling for Apps]] |
| DPAPI | Windows Data Protection API: encrypts small secrets so only the same Windows user (or machine) can decrypt them. | [[Local Data Storage and Encryption]] |
| DPI scaling | Making UI the right physical size on high-resolution screens (125 %, 150 %...). | [[Window Management for Desktop Apps]] |
| Draw call | One request from the CPU to the GPU to draw something; too many hurts frame rate. | [[Performance and Profiling in Engines]] |
| DRY | Don't Repeat Yourself: keep one source of truth for each piece of knowledge. | [[SOLID and Clean Code in CSharp]] |
| DST | Daylight saving time: clocks shift by an hour, so local days can have 23 or 25 hours. | [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] |
| DTO | Data Transfer Object: a plain object for moving data across a boundary (API, file). | [[Designing APIs and SDKs]] |
| Duck typing | "If it has the right methods, it fits": typing by shape rather than declared type. | [[TypeScript Essentials for Apps]] |
| DWM | Desktop Window Manager: the Windows compositor that draws windows; DWM attributes control dark title bars, Mica and corners. | [[Cookbook - Win32 and P-Invoke for Desktop Apps]] |

## E

| Term | Meaning | See |
|---|---|---|
| EARS | Easy Approach to Requirements Syntax: sentence patterns like "When X, the system shall Y" for clear requirements. | [[AI Task Brief and Acceptance Criteria Templates]] |
| ECS | Entity Component System: game architecture where entities are IDs, components data, systems logic. | [[Game Architecture - Loop, Systems and ECS]] |
| Ed25519 | A fast, modern digital-signature algorithm; good for signing licence keys and update manifests. | [[Cookbook - TypeScript and Node Everyday Tasks]] |
| Edge function | Code that runs on CDN servers close to the user. | [[Hosting and Deploying Websites]] |
| .editorconfig | A file that sets indentation, line endings and code-style rules for editors and analyzers. | [[Coding Conventions - CSharp, TypeScript and Luau]] |
| EF Core | Entity Framework Core: Microsoft's ORM for .NET. | [[Schema Design Indexes and Migrations]] |
| Electron | Framework for desktop apps built with web tech and a bundled Chromium. | [[Cross-Platform Desktop Frameworks Compared]] |
| Embedding (AI) | A list of numbers representing the meaning of text, used for similarity search. | [[RAG - Embeddings, Chunking and Vector Stores]] |
| Encapsulation | Keeping an object's data private and changing it only through its methods. | [[SOLID and Clean Code in CSharp]] |
| Encryption at rest | Data encrypted while stored on disk. | [[Local Data Storage and Encryption]] |
| End-to-end encryption (E2EE) | Only the users' devices can decrypt; the server stores ciphertext it can't read. | [[Server Sync Design for End-to-End Encrypted Apps]] |
| End-to-end test (E2E) | A test that drives the whole app like a user (clicks, pages, real backend). | [[End-to-End Web Testing with Playwright]] |
| Endpoint | One URL + method of an API (`POST /api/orders`). | [[Designing APIs and SDKs]] |
| Enum | A type with a fixed set of named values. | [[Modern CSharp Cheat Sheet]] |
| Environment variable | A named value set outside the program, often for config and secrets. | [[Configuration and Feature Flags]] |
| Epoch (Unix) | The reference instant 1970-01-01T00:00:00Z that Unix time counts from. | [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] |
| ETW | Event Tracing for Windows: the OS-level, low-overhead event logging system used by profilers and process watchers. | [[Cookbook - Win32 and P-Invoke for Desktop Apps]] |
| Eval (AI) | A repeatable test set that scores an AI feature's outputs. | [[Evaluating AI Features - Evals and Golden Sets]] |
| Event loop | The loop in JS runtimes that runs queued callbacks one at a time. | [[JavaScript Runtimes - Node, Bun and Deno]] |
| Event sourcing | Storing every change as an event and rebuilding state by replaying them. | [[Event-Driven Design Inside an App]] |
| Event-driven design | Parts of a system react to published events instead of calling each other directly. | [[Event-Driven Design Inside an App]] |
| Eventual consistency | Copies of data may differ briefly but will agree once updates spread. | [[Sync and Conflict Resolution as Architecture]] |
| Exception | An error object that interrupts normal flow until something catches it. | [[Error Handling Result Types and Resilience]] |
| Exploit (Roblox) | A cheat client that runs its own code and fires your remotes with any values. | [[Client-Server Architecture and Remote Security]] |
| Expo | A framework and toolchain on top of React Native for building, updating and shipping iOS and Android apps. | [[Mobile App Build Walkthrough with Expo]] |
| Extension method | C# feature to add methods to an existing type without changing it. | [[Modern CSharp Cheat Sheet]] |

## F

| Term | Meaning | See |
|---|---|---|
| Factory | A function or class whose job is to create objects. | [[Design Patterns That Matter in Apps]] |
| Feature flag | A switch that turns a feature on or off without redeploying. | [[Configuration and Feature Flags]] |
| Fine-tuning | Training an existing model further on your own examples. | [[Fine-Tuning and Distilling Small Local Models]] |
| Fixture | Prepared test data or setup shared by tests. | [[Unit Testing in .NET]] |
| Flaky test | A test that sometimes passes and sometimes fails without code changes. | [[Solo Developer Testing Strategy]] |
| Flame graph | A chart of profiler samples where width shows time spent per function, used to find hot paths. | [[Profiling CPU and Memory]] |
| Floating point | Binary number format (`double`, `float`) that can't represent most decimals exactly. | [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] |
| Fluent Design | Microsoft's design language for Windows 11 (Mica, rounded corners, motion). | [[Modern Windows Look and Fluent Design]] |
| Fork | Your own copy of someone else's repository. | [[Open Source, Closed Source and Licences]] |
| Formatter | A tool that rewrites code layout automatically (CSharpier, Biome, StyLua). | [[Coding Conventions - CSharp, TypeScript and Luau]] |
| Frame budget | The time available to produce one frame (16.7 ms at 60 Hz). | [[Numbers Every Developer Should Know]] |
| Frametime | How long each frame actually took; spikes cause stutter. | [[FPS Counter and Frametime Capture with PresentMon]] |
| Framework | A library that calls your code and dictates structure (ASP.NET Core, React, Knit). | - |
| Free model (Roblox) | A model from the Creator Store anyone can insert; can contain hidden backdoor scripts, so inspect before use. | [[Client-Server Architecture and Remote Security]] |
| FTUE | First-Time User Experience: what a new user sees and does in the first minutes. | [[First-Time User Experience]] |
| Full-stack | Working on both frontend and backend. | [[Full-stack Starter Template for a Solo Dev]] |
| Functional programming | Style built on pure functions, immutable data and composing functions. | - |
| Funnel | A sequence of steps users go through (visit → sign up → first action → pay) measured for drop-off at each step. | [[Analytics, Live Ops and Events]] |
| Fuzzing | Feeding random or mutated input to code to find crashes and bugs. | [[Property-Based Testing and Fuzzing]] |

## G

| Term | Meaning | See |
|---|---|---|
| Game loop | The repeating cycle of input, update and render every frame. | [[Game Architecture - Loop, Systems and ECS]] |
| Game pass | A one-time Roblox purchase that grants a permanent perk. | [[Monetisation]] |
| Gamma ramp | A per-monitor lookup table that remaps colour output; used for software brightness, contrast and colour tweaks. | [[Cookbook - Win32 and P-Invoke for Desktop Apps]] |
| Garbage collection (GC) | The runtime automatically frees memory you no longer use; can cause pauses. | [[Profiling CPU and Memory]] |
| GDPR | EU/UK data protection law covering personal data. | [[GDPR and Data Protection for Small Apps]] |
| Generic | Code that works with any type, given as a parameter (`List<T>`). | [[Modern CSharp Cheat Sheet]] |
| Git | The version control system that tracks changes to files. | [[Git and GitHub Workflow for a Solo Dev]] |
| Git LFS | Large File Storage: keeps big binaries outside normal Git history. | [[Git Conventions and Templates]] |
| GitHub Actions | GitHub's built-in CI/CD that runs workflows on events. | [[Git and GitHub Workflow for a Solo Dev]] |
| Given / When / Then | A format for acceptance criteria and tests: starting state, action, expected result (from Gherkin/BDD). | [[AI Task Brief and Acceptance Criteria Templates]] |
| God object | One class that knows and does too much. | [[Architecture Anti-Patterns Checklist]] |
| Godot | A free, open-source game engine (GDScript, C#). | [[Godot 4 Crash Course]] |
| Golden set | A curated set of inputs and expected outputs used to test AI features. | [[Evaluating AI Features - Evals and Golden Sets]] |
| Grace period (licence) | Time an app keeps working with a last-known-good licence when the licence server can't be reached. | [[Licence Server and Activation Backend]] |
| Grapheme cluster | What a user sees as one character, possibly several code points. | [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] |
| GraphQL | An API style where the client asks for exactly the fields it wants. | [[API Styles and Realtime]] |
| gRPC | A fast RPC framework using Protobuf over HTTP/2. | [[API Styles and Realtime]] |
| Guard clause | An early `return`/`throw` at the start of a function for invalid input. | [[SOLID and Clean Code in CSharp]] |
| GUID / UUID | A 128-bit identifier that is unique without a central counter. | - |

## H

| Term | Meaning | See |
|---|---|---|
| Hallucination | When an AI model states something false with confidence. | [[Prompt Engineering for App Features]] |
| Handoff file | A short file (often `NEXT.md`) written at the end of a coding session saying what's done, what's left and how to resume. | [[Giving AI the Right Context]] |
| Hash function | Turns data into a fixed-size fingerprint; the same input always gives the same output. | [[Crypto Libraries - Don't Roll Your Own]] |
| Hash map / dictionary | A key-to-value lookup structure with fast average access. | - |
| HDR | High Dynamic Range: displays and content with brighter highlights and wider colour. | [[HDR, Monitors and Multi-Monitor]] |
| Headless | Running without a visible UI (headless browser, headless CMS). | [[UI Automation for Desktop and Web]] |
| Health check | An endpoint or probe (`/healthz`) that reports whether a service is up and its dependencies reachable. | [[Observability Logs Metrics Traces and Uptime]] |
| Heap / stack (memory) | Stack: short-lived local values per call; heap: objects that live longer, managed by GC. | [[Profiling CPU and Memory]] |
| Heartbeat (Roblox) | `RunService.Heartbeat`: an event fired every frame after physics. | [[Performance, Streaming and Mobile]] |
| Hexagonal architecture | Ports and adapters: core logic talks to the outside world only through interfaces. | [[Architecture Styles for Small Apps]] |
| Hitbox | The invisible shape used to detect hits in a game. | [[Combat, Hitboxes and Server Authority]] |
| HMAC | A keyed hash that proves a message came from someone with the secret (webhook signatures). | [[Webhooks Receiving and Sending Reliably]] |
| Hook (React) | A function like `useState` that adds state or effects to a component. | [[TypeScript and React Patterns for Websites]] |
| Hot path | Code that runs very often, where performance matters most. | [[Profiling CPU and Memory]] |
| Hot reload | Applying code changes to a running app without restarting it. | [[Editors and IDE Setup]] |
| Hotfix | An urgent fix released outside the normal schedule. | [[Git Conventions and Templates]] |
| Hotkey | A global keyboard shortcut that works even when the app isn't focused. | [[Tray Startup Single Instance and Hotkeys]] |
| HSM | Hardware security module: a device or cloud service that holds private keys so they can be used but never exported. | [[Code Signing and SmartScreen]] |
| HTTP status code | Three-digit result of a request: 2xx ok, 3xx redirect, 4xx client error, 5xx server error. | [[Designing APIs and SDKs]] |
| HTTPS / TLS | HTTP over an encrypted TLS connection. | [[Web Security - OWASP Top 10 2025, CSP and Headers]] |
| HWND | A Win32 window handle; WPF and WinUI windows have one, needed for most native window calls. | [[Cookbook - Win32 and P-Invoke for Desktop Apps]] |
| Hydration | Attaching JavaScript behaviour to HTML that was rendered on the server. | [[TypeScript and React Patterns for Websites]] |

## I

| Term | Meaning | See |
|---|---|---|
| IANA time zone | A zone ID from the tz database such as `Europe/London`; the right thing to store for future local times. | [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] |
| IAP | In-app purchase. | [[In-app Purchases and Subscriptions]] |
| Idempotency | Doing an operation twice has the same effect as once; vital for retries and webhooks. | [[Webhooks Receiving and Sending Reliably]] |
| IDE | Integrated Development Environment: editor + debugger + build tools (Visual Studio, Rider). | [[Editors and IDE Setup]] |
| IDOR | Insecure direct object reference: a user accesses another user's record by changing an ID, because the server didn't check ownership. | [[Secure Coding Quick Checks by Stack]] |
| IL | Intermediate Language: the bytecode .NET compilers produce. | [[Native Interop - P-Invoke, C++ and Native AOT]] |
| Immutability | Data that can't change after creation; changes make a new copy. | [[Coding Conventions - CSharp, TypeScript and Luau]] |
| Incident | An unplanned outage or serious bug affecting users, handled with triage, a fix, communication and a postmortem. | [[Postmortems - Outages, Data Loss and Bad Deploys]] |
| Index (database) | A lookup structure that makes queries on a column fast, at a write cost. | [[Schema Design Indexes and Migrations]] |
| IndexedDB | The browser's built-in database for larger structured data and offline storage. | [[Data Fetching and State on the Web]] |
| Inheritance | A class reusing and extending another class. | [[SOLID and Clean Code in CSharp]] |
| Inline script metadata (PEP 723) | A comment block at the top of a Python script listing its Python version and dependencies, read by `uv run`. | [[Cookbook - Python Automation Recipes]] |
| INP | Interaction to Next Paint: how fast a page responds to clicks and taps. | [[Web Performance and Core Web Vitals]] |
| Input validation | Checking data from outside is the right type, size and range before using it. | [[Forms and Validation with React Hook Form and Zod]] |
| Installer | A program that puts an app on a machine (MSIX, Inno Setup, WiX). | [[Packaging and Installers]] |
| Integration test | A test of several real parts working together (code + database). | [[Integration Tests with SQLite and Testcontainers]] |
| Interface | A contract listing members a type must have, without the code. | [[SOLID and Clean Code in CSharp]] |
| Interface segregation | Many small interfaces beat one big one (the I in SOLID). | [[SOLID and Clean Code in CSharp]] |
| Interpolation (netcode) | Smoothly showing other players between received network updates. | [[Multiplayer Netcode]] |
| Invariant | A rule that must always hold (balance never negative). | [[Domain Modelling for Apps]] |
| Invariant culture | A fixed, culture-neutral format for numbers and dates in machine data. | [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] |
| IPC | Inter-Process Communication: processes talking via pipes, sockets or shared memory. | [[IPC and Background Workers]] |

## J

| Term | Meaning | See |
|---|---|---|
| JIT | Just-In-Time compilation: turning bytecode into machine code while the program runs. | [[Performance and Startup Time for Desktop Apps]] |
| Job queue | A list of background tasks processed by workers. | [[Background Jobs and Queues]] |
| JSON | JavaScript Object Notation: the common text format for data. | [[Data Formats and Serialisation Cheat Sheet]] |
| JSON Schema | A JSON document describing what valid JSON looks like; used for AI tool inputs too. | [[Structured Outputs and Tool Use]] |
| JSX / TSX | HTML-like syntax inside JavaScript/TypeScript for React components. | [[TypeScript and React Patterns for Websites]] |
| JWT | JSON Web Token: a signed token carrying claims; easy to misuse for sessions. | [[Auth Protocols OAuth OIDC JWT and Passkeys]] |

## K

| Term | Meaning | See |
|---|---|---|
| k-anonymity | Sending only part of a hash so a service can't tell exactly what you looked up. | [[Breach Checking with HIBP k-Anonymity]] |
| Kanban | A board of columns (To do, Doing, Done) with limits on work in progress. | [[Solo Planning and Task Management]] |
| KDF | Key derivation function: turns a password or secret into an encryption key (Argon2id, HKDF). | [[Crypto Libraries - Don't Roll Your Own]] |
| Kestrel | The web server built into ASP.NET Core. | [[ASP.NET Core Minimal API Zero to Deployed]] |
| Keyframe | A pose or value at a point in time; animation fills the gaps between them. | [[Animation in Engines]] |
| Knit | A Roblox framework of services and controllers (no longer actively developed). | [[Frameworks and Libraries]] |
| KPI | Key Performance Indicator: a metric you track to judge progress. | [[Product Metrics for Solo Builders]] |

## L

| Term | Meaning | See |
|---|---|---|
| Lag compensation | Server rewinds time to judge hits as the shooter saw them. | [[Multiplayer Netcode]] |
| Lambda | A small anonymous function (`x => x * 2`). | [[Modern CSharp Cheat Sheet]] |
| Latency | Delay between asking and getting an answer. Compare: throughput. | [[Numbers Every Developer Should Know]] |
| Layered architecture | UI on top of application logic on top of data access. | [[Architecture Styles for Small Apps]] |
| Lazy loading | Loading something only when it is first needed. | [[Performance and App Size]] |
| LCP | Largest Contentful Paint: when the main content of a page appears. | [[Web Performance and Core Web Vitals]] |
| Leaky abstraction | An abstraction whose hidden details still affect you. | [[Architecture Anti-Patterns Checklist]] |
| Leap second | An extra second occasionally added to UTC; most software ignores it. | [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] |
| LibraryImport | The .NET source-generated way to declare P/Invoke calls; trim- and AOT-friendly replacement for `DllImport`. | [[Cookbook - Win32 and P-Invoke for Desktop Apps]] |
| Licence (software) | The legal terms for using code or an app (MIT, GPL, commercial EULA). | [[Open Source, Closed Source and Licences]] |
| Licence key | A code that unlocks a paid app, checked locally or online. | [[In-App Licensing Engineering]] |
| Linter | A tool that flags suspicious or non-standard code. | [[Static Analysis and Nullable Reference Types]] |
| Liskov substitution | A subtype must work anywhere its base type is expected (the L in SOLID). | [[SOLID and Clean Code in CSharp]] |
| Live ops | Running a live game with events, updates and offers after launch. | [[Analytics, Live Ops and Events]] |
| LLM | Large Language Model, such as Claude. | [[Choosing Models and Providers]] |
| Load balancer | Spreads incoming requests across several servers. | [[Caching and Scaling Just Enough]] |
| Load test | Sending heavy traffic to see how a system copes. | [[Load and Soak Testing for Backends]] |
| Local-first | Apps that keep data on the device and sync when they can. | [[Offline-first and Sync]] |
| LocalScript | A Roblox script that runs on the player's device. | [[Client-Server Architecture and Remote Security]] |
| Localisation (l10n) | Adapting an app's text and formats to languages and regions. Internationalisation (i18n) is preparing for it. | [[Localisation for Desktop Apps]] |
| Lock / mutex | A guard that lets only one thread at a time into a section of code. | [[Concurrency Models - .NET, TypeScript, Python and Luau]] |
| Lockfile | A file pinning exact dependency versions (`pnpm-lock.yaml`, `packages.lock.json`). | [[Dependency and Supply-Chain Hygiene]] |
| Logging | Writing records of what the program did, for debugging and support. | [[Logging and Telemetry for Desktop Apps]] |
| Long polling | Client keeps a request open until the server has news, then repeats. | [[API Styles and Realtime]] |
| LTS | Long-Term Support: a release maintained for years (.NET 10, Node 24). | [[Package Managers and Build Tools]] |
| LTV (lifetime value) | The total revenue a customer brings over their time as a customer; compared with acquisition cost. | [[Analytics, Live Ops and Events]] |
| Luau | Roblox's typed, fast dialect of Lua. | [[Luau Language Essentials]] |
| Lune | A standalone Luau runtime for scripts, tooling and tests outside Roblox. | [[Luau Beyond Roblox - Lune and Standalone Tooling]] |

## M

| Term | Meaning | See |
|---|---|---|
| Machine fingerprint | A hash of hardware/OS identifiers used to count licence activations per PC; must avoid collecting personal data. | [[Licence Server and Activation Backend]] |
| Magic number | An unexplained literal in code (`if (x > 37)`); give it a name. | [[SOLID and Clean Code in CSharp]] |
| Main thread / UI thread | The one thread allowed to touch UI; blocking it freezes the app. | [[Concurrency Models - .NET, TypeScript, Python and Luau]] |
| MCP | Model Context Protocol: a standard for giving AI assistants tools and data. | [[MCP for App Developers]] |
| Memoisation | Caching a function's result for given inputs. | [[App State Management and Unidirectional Data Flow]] |
| Memory leak | Memory that is never freed because something still references it. | [[Profiling CPU and Memory]] |
| MemoryStore | Roblox's fast, temporary cross-server storage (queues, sorted maps). | [[MemoryStore and MessagingService]] |
| Merchant of record | A reseller (Paddle, Lemon Squeezy, app stores, Steam) that legally sells your product and handles sales tax/VAT for you. | [[Release Readiness Checklist - Any App]] |
| Merge | Combining changes from one branch into another. | [[Git and GitHub Workflow for a Solo Dev]] |
| Merge conflict | Git can't combine two changes to the same lines automatically. | [[Git and GitHub Workflow for a Solo Dev]] |
| Message-only window | A hidden Win32 window that receives messages (hotkeys, notifications) but never appears; doesn't get broadcast messages. | [[Cookbook - Win32 and P-Invoke for Desktop Apps]] |
| MessagingService | Roblox service for sending small messages between servers. | [[MemoryStore and MessagingService]] |
| Metrics | Numbers measured over time (requests/s, error rate, memory). | [[Observability Logs Metrics Traces and Uptime]] |
| Mica | The Windows 11 material that tints a window background with the desktop wallpaper colour. | [[Modern Windows Look and Fluent Design]] |
| MicroProfiler | Roblox's per-frame timing profiler for finding which scripts or engine systems are slow. | [[Performance Budgets and Measurement Recipes]] |
| Microservices | Many small, separately deployed services; usually overkill for a solo dev. | [[Architecture Styles for Small Apps]] |
| Middleware | Code that runs on every request in a pipeline (auth, logging). | [[Node and TypeScript APIs with Hono and Fastify]] |
| Migration (database) | A scripted, versioned change to a database schema. | [[Schema Design Indexes and Migrations]] |
| Minification | Shrinking code by removing spaces and shortening names. | [[Web Performance and Core Web Vitals]] |
| Mipmap | Smaller pre-scaled copies of a texture used at a distance. | [[Shaders and VFX Basics]] |
| Mixed content | An HTTPS page loading resources over HTTP; browsers block or warn about it. | [[Errors and Fixes - TypeScript, Node and Web Builds]] |
| Mock | A fake that records calls so a test can check how it was used. Compare: stub. | [[Test Doubles Mocking and OS Seams]] |
| Modular monolith | One deployable app split into well-separated modules. | [[Architecture Styles for Small Apps]] |
| ModuleScript | A Roblox script that returns a table other scripts `require`. | [[Luau Language Essentials]] |
| Monetisation | How a product makes money (purchases, subscriptions, ads). | [[Monetisation and Payments]] |
| Monorepo | Several projects in one repository. | [[Modularity and Dependency Management]] |
| Monotonic clock | A clock that only moves forward; use it to measure durations. | [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] |
| MSIX | Microsoft's modern Windows app package format. | [[Packaging and Installers]] |
| Multi-tenancy | One app instance serving many separate customers or teams. | [[Multi-Tenant and Team Accounts]] |
| Mutation (TanStack Query) | A write operation (create, update, delete) with built-in loading, error and cache-refresh handling. | [[Cookbook - React and Frontend Recipes]] |
| Mutation testing | Changing code on purpose to see if tests notice. | [[Mutation Testing and Code Coverage]] |
| MVP | Minimum Viable Product: the smallest version that tests the idea with real users. | [[MVP Scoping and Estimation]] |
| MVVM | Model-View-ViewModel: UI pattern separating views from logic via binding. | [[MVVM and Dependency Injection]] |

## N

| Term | Meaning | See |
|---|---|---|
| N+1 query | Fetching a list then one query per item; slow. Load related data in one query. | [[Schema Design Indexes and Migrations]] |
| Namespace | A named grouping that avoids type name clashes. | [[Template - .NET Solution Conventions]] |
| NaN | "Not a Number": float result of invalid maths; not equal to itself. | [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] |
| Native AOT | .NET compiled straight to a native executable, no JIT or runtime install. | [[Native Interop - P-Invoke, C++ and Native AOT]] |
| Navmesh | A map of walkable areas used for pathfinding. | [[Game AI - State Machines, Behaviour Trees, Utility AI and Pathfinding]] |
| Netcode | The networking code that keeps multiplayer games in sync. | [[Multiplayer Netcode]] |
| Network ownership | Roblox: which machine simulates physics for a part (server or a player's client). | [[Vehicles and Physics Constraints]] |
| Node.js | A JavaScript runtime for servers and tools. | [[JavaScript Runtimes - Node, Bun and Deno]] |
| Nonce | A number used once: a unique value for each encryption or request, so repeats can be detected or keys stay safe. | [[Secure Coding Quick Checks by Stack]] |
| Normalisation (database) | Splitting data into tables so each fact is stored once. | [[Schema Design Indexes and Migrations]] |
| Normalisation (Unicode) | Converting text to a standard form (NFC) so equal-looking strings compare equal. | [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] |
| NoSQL | Databases that aren't relational tables (document, key-value, graph). | [[Databases SQL Engines and NoSQL]] |
| npm / pnpm | JavaScript package managers; pnpm is faster and stricter. | [[Package Managers and Build Tools]] |
| NuGet | The .NET package manager and registry. | [[Package Managers and Build Tools]] |
| NuGetAudit | The .NET restore feature that warns (NU1901–NU1904) about packages with known vulnerabilities. | [[Errors and Fixes - .NET Build and Runtime]] |
| Nullable reference types | C# feature that warns when a possibly-null value is used unsafely. | [[Static Analysis and Nullable Reference Types]] |
| NVAPI / ADL | NVIDIA's and AMD's native driver APIs, used for vendor features like digital vibrance or saturation. | [[Display Colour and Vibrance APIs]] |

## O

| Term | Meaning | See |
|---|---|---|
| OAuth 2.0 | A standard for letting an app act on a user's behalf at another service without their password. | [[Auth Protocols OAuth OIDC JWT and Passkeys]] |
| Obfuscation | Making code hard to read to slow down reverse engineering; not security. | [[Licensing and Anti-Piracy]] |
| Object pooling | Reusing objects instead of creating and destroying them, to avoid GC and lag. | [[Game Programming Patterns]] |
| Observability | Being able to understand what a running system is doing from logs, metrics and traces. | [[Observability Logs Metrics Traces and Uptime]] |
| Observer pattern | Objects subscribe to be told when something changes (events). | [[Design Patterns That Matter in Apps]] |
| Off-by-one error | A loop or index that is one too many or too few. | [[Debugging Techniques]] |
| Offline-first | Designing an app to work fully without a connection. | [[Offline-first and Sync]] |
| OIDC | OpenID Connect: login built on OAuth 2.0 that tells you who the user is. | [[Auth Protocols OAuth OIDC JWT and Passkeys]] |
| Onboarding | The first steps that teach a new user the app. | [[Onboarding Patterns That Work]] |
| Open Cloud | Roblox's web APIs for DataStores, publishing and more from outside the game. | [[Roblox Dev Tooling]] |
| Open-closed principle | Open for extension, closed for modification (the O in SOLID). | [[SOLID and Clean Code in CSharp]] |
| OpenTelemetry | A vendor-neutral standard for traces, metrics and logs. | [[Observability Logs Metrics Traces and Uptime]] |
| Optimistic concurrency | Allow edits, then reject a save if someone else changed the data first (version check). | [[Sync and Conflict Resolution as Architecture]] |
| Optimistic UI | Showing the result of an action before the server confirms it. | [[Data Fetching and State on the Web]] |
| Ordinal comparison | Comparing strings by raw character codes, ignoring culture; right for identifiers. | [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] |
| ORM | Object-Relational Mapper: maps database rows to objects (EF Core, Drizzle, Prisma). | [[Schema Design Indexes and Migrations]] |
| OTA update | Over-the-air update: shipping JavaScript/asset changes to a mobile app without a store release (e.g. EAS Update). | [[Shipping to the App Stores]] |
| Overlay | A window drawn on top of games or other apps. | [[Overlays, FPS Counters and Anti-Cheat Safety]] |
| OWASP Top 10 | A list of the most common web application security risks. | [[Web Security - OWASP Top 10 2025, CSP and Headers]] |

## P

| Term | Meaning | See |
|---|---|---|
| p95 / p99 latency | The time under which 95 % (or 99 %) of requests finish; better than averages for spotting slow tails. | [[Performance Budgets and Measurement Recipes]] |
| Partial property (C#) | A property declared in one part of a partial class and implemented in another, often by a source generator (C# 13+). | [[Cookbook - WPF and WinUI UI Recipes]] |
| PerMonitorV2 | The Windows DPI-awareness mode where an app redraws crisply at each monitor's scaling; set in the app manifest. | [[Cookbook - Win32 and P-Invoke for Desktop Apps]] |
| Phantom dependency | Code importing a package it doesn't list in `package.json`, which works only because something else installed it; pnpm exposes these. | [[Errors and Fixes - TypeScript, Node and Web Builds]] |
| P/Invoke | Calling native Windows/C functions from .NET. | [[Native Interop - P-Invoke, C++ and Native AOT]] |
| Package manager | A tool that downloads and tracks libraries (NuGet, pnpm, Wally). | [[Package Managers and Build Tools]] |
| Pagination | Returning results in pages (limit + cursor) instead of all at once. | [[Designing APIs and SDKs]] |
| Parallelism | Doing several things at the same instant on multiple cores. | [[Concurrency Models - .NET, TypeScript, Python and Luau]] |
| Passkey | A phishing-resistant login using a device-held key pair (WebAuthn). | [[Auth Protocols OAuth OIDC JWT and Passkeys]] |
| Pathfinding | Finding a route for an NPC around obstacles. | [[NPCs, Pathfinding and AI Behaviour]] |
| Payload | The data carried by a request, message or remote. | [[Remotes and Networking Patterns]] |
| Paywall | The screen that asks a user to pay to continue or unlock. | [[Paywalls and Upgrade Prompts in Desktop Apps]] |
| Penetration test | An attempt to break into a system to find real weaknesses. | [[Security Audit Worked Example]] |
| Persistence | Keeping data after the program stops. | [[Local Data Storage and Encryption]] |
| Pipeline (CI) | The ordered steps CI runs: restore, build, test, package, publish. | [[Git and GitHub Workflow for a Solo Dev]] |
| Plan mode | A Claude Code mode where the agent explores and proposes a plan without editing files until you approve. | [[Agentic Coding Workflow - Plan, Build, Verify]] |
| Plugin architecture | Letting others add features through a defined extension API. | [[Plugin and Extension Architectures]] |
| Polling | Asking repeatedly "anything new?" on a timer. | [[API Styles and Realtime]] |
| Polyfill | Code that adds a missing platform feature to older browsers or runtimes. | [[Cookbook - React and Frontend Recipes]] |
| Polymorphism | One interface, many implementations, chosen at run time. | [[SOLID and Clean Code in CSharp]] |
| Postmortem | A blameless write-up of an incident: what happened, why, what changes. | [[Bug Triage Repro and Crash Dumps]] |
| Prefab | Unity's reusable template object. | [[Unity 6 Crash Course]] |
| Preflight request | The `OPTIONS` request a browser sends before some cross-origin requests to ask the server's CORS permission. | [[Errors and Fixes - TypeScript, Node and Web Builds]] |
| Premature optimisation | Speeding up code before measuring that it matters. | [[Profiling CPU and Memory]] |
| Primary key | The column(s) that uniquely identify a row. | [[Schema Design Indexes and Migrations]] |
| Private bytes | Memory a process has committed for itself only; a more honest measure of app memory use than working set. | [[Performance Budgets and Measurement Recipes]] |
| Problem Details (RFC 9457) | A standard JSON shape for HTTP API errors (`type`, `title`, `status`, `detail`). | [[Coding Conventions - CSharp, TypeScript and Luau]] |
| Process vs thread | A process has its own memory; threads share their process's memory. | [[Multi-Process Desktop Architecture]] |
| ProcessReceipt | Roblox callback that must grant developer-product purchases and confirm them. | [[Monetisation]] |
| ProfileStore | A popular Roblox module for session-locked player data. | [[DataStores, Session Locking and ProfileStore]] |
| Profiler | A tool showing where time or memory goes. | [[Profiling CPU and Memory]] |
| Promise | A JS object for a value that arrives later (or an error). | [[TypeScript Essentials for Apps]] |
| Prompt | The instructions and context sent to an LLM. | [[Prompt Engineering for App Features]] |
| Prompt caching | Reusing a processed prompt prefix to cut cost and latency. | [[Prompt Caching, Batches and Token Counting]] |
| Prompt injection | Malicious text in data that tries to make an AI ignore its instructions. | [[Privacy, Safety and Prompt Injection Defences]] |
| Property-based testing | Tests that check a rule holds for many generated inputs. | [[Property-Based Testing and Fuzzing]] |
| Protobuf | Protocol Buffers: a compact binary format with a schema file. | [[Data Formats and Serialisation Cheat Sheet]] |
| Protocol handler | A custom URI scheme (`myapp://`) that opens your app. | [[Windows Paths Registry and Protocol Handlers Reference]] |
| Proxy | A server that forwards requests for clients (forward) or for servers (reverse). | [[Deploying Backends Docker PaaS and VPS]] |
| Public-key cryptography | Key pairs: public to encrypt or verify, private to decrypt or sign. | [[Crypto Libraries - Don't Roll Your Own]] |
| Pull request (PR) | A request to merge a branch, with review and CI checks. | [[Git Conventions and Templates]] |
| Pure function | Same inputs always give the same output, with no side effects. | [[App State Management and Unidirectional Data Flow]] |
| Push notification | A message sent by a server to a device even when the app is closed. | [[Push Notifications and Deep Links]] |
| PWA | Progressive Web App: a website that installs and works offline like an app. | [[PWAs and Installable Web Apps]] |

## Q

| Term | Meaning | See |
|---|---|---|
| QA | Quality assurance: checking software works before users see it. | [[Beta Testing and Manual QA]] |
| Quaternion | A four-number way to store 3D rotations without gimbal lock. | [[Game Maths Essentials]] |
| Query string | The `?key=value` part of a URL; never put secrets or personal data there. | [[API Security Hardening Checklist]] |
| Queue | First-in, first-out list of work or messages. | [[Background Jobs and Queues]] |

## R

| Term | Meaning | See |
|---|---|---|
| Race condition | A bug where the result depends on which thread or request runs first. | [[Concurrency Models - .NET, TypeScript, Python and Luau]] |
| RAG | Retrieval-Augmented Generation: fetch relevant documents and give them to the LLM with the question. | [[RAG - Embeddings, Chunking and Vector Stores]] |
| Rate limiting | Capping how many requests a client can make in a time window. | [[API Security Hardening Checklist]] |
| Raycast | Shooting an invisible line to see what it hits. | [[Physics and Collision Basics]] |
| RBAC | Role-Based Access Control: permissions granted through roles (admin, editor). | [[Multi-Tenant and Team Accounts]] |
| React | A JavaScript library for building UIs from components. | [[TypeScript and React Patterns for Websites]] |
| Reactive programming | Code that reacts to streams of values or state changes automatically. | [[App State Management and Unidirectional Data Flow]] |
| Real-user monitoring (RUM) | Collecting performance data from real visitors' browsers or devices, as opposed to lab tests. | [[Performance Budgets and Measurement Recipes]] |
| Rebase | Replaying your commits on top of another branch to keep history linear. | [[Git and GitHub Workflow for a Solo Dev]] |
| Reconcile (data) | Filling missing fields in loaded data from a default template after a schema change. | [[Cookbook - Luau and Roblox Recipes]] |
| Record (C#) | A concise type with value equality, good for immutable data. | [[Modern CSharp Cheat Sheet]] |
| Recursion | A function calling itself on a smaller problem. | - |
| Refactoring | Changing code structure without changing behaviour. | [[Refactoring Legacy Code Safely]] |
| Reflection | Code inspecting types and members at run time; breaks with trimming and AOT. | [[Native Interop - P-Invoke, C++ and Native AOT]] |
| Refresh token | A long-lived token used only to get new access tokens. | [[Auth Protocols OAuth OIDC JWT and Passkeys]] |
| Regex | Regular expression: a pattern language for matching text. | [[Regex and Text Processing Cheat Sheet]] |
| Regression | Something that used to work and broke. A regression test stops it happening again. | [[Solo Developer Testing Strategy]] |
| Release candidate (RC) | A build that becomes the release unless a serious bug is found. | [[Versioning, Changelogs and Release Notes]] |
| RemoteEvent / RemoteFunction | Roblox objects for sending messages between client and server. | [[Remotes and Networking Patterns]] |
| Rendering modes (SSR / CSR / SSG) | Server-side, client-side or static (build-time) generation of web pages. | [[Choosing a Web Stack in 2026]] |
| Replication (Roblox) | The engine copying server changes to clients automatically. | [[Client-Server Architecture and Remote Security]] |
| Repository (Git) | A project folder with its full version history. | [[Git and GitHub Workflow for a Solo Dev]] |
| Repository pattern | A class that hides how data is stored behind collection-like methods. | [[Design Patterns That Matter in Apps]] |
| REST | An API style using URLs for resources and HTTP methods for actions. | [[API Styles and Realtime]] |
| Result type | A return value that is either success with a value or failure with a reason. | [[Error Handling Result Types and Resilience]] |
| Retention | The share of users who come back after N days. | [[Retention Mechanics That Work]] |
| Retry | Trying a failed operation again, with backoff and a limit. | [[Error Handling Result Types and Resilience]] |
| Retry-After | An HTTP header telling the client how long to wait before retrying (seconds or a date), sent with 429 and 503. | [[Cookbook - TypeScript and Node Everyday Tasks]] |
| Reverse proxy | A server in front of your app handling TLS, routing and caching (Caddy, nginx). | [[Deploying Backends Docker PaaS and VPS]] |
| Rewind (checkpoint) | Claude Code's ability to restore code and conversation to an earlier point in a session. | [[Agentic Coding Workflow - Plan, Build, Verify]] |
| Rojo | Tool that syncs Roblox projects between files on disk and Studio. | [[Roblox Dev Tooling]] |
| Rokit | A toolchain manager for Roblox CLI tools (Rojo, StyLua, selene) pinned per project in `rokit.toml`. | [[Roblox Dev Tooling]] |
| Rollback | Returning to the previous version after a bad release or migration. | [[Deploying Backends Docker PaaS and VPS]] |
| Roslyn analyzer | A plug-in to the C# compiler that reports and fixes code issues. | [[Static Analysis and Nullable Reference Types]] |
| Row-level security (RLS) | Database rules that limit which rows each user or tenant can read or write, enforced by the database itself. | [[Secure Coding Quick Checks by Stack]] |
| RTT | Round-trip time: how long a message takes to go and come back. | [[Numbers Every Developer Should Know]] |
| Rubber duck debugging | Explaining code line by line (to a duck, or an AI) until you spot the bug. | [[Debugging Techniques]] |
| Ruleset (GitHub) | Branch and tag protection rules (require PR, block force push). | [[Git and GitHub Workflow for a Solo Dev]] |
| Runtime | The software that runs your code (.NET runtime, Node, Roblox engine). | [[JavaScript Runtimes - Node, Bun and Deno]] |
| Rust | A fast, memory-safe systems language. | [[Rust for App Developers]] |

## S

| Term | Meaning | See |
|---|---|---|
| Salt | Random data added before hashing a password so equal passwords hash differently. | [[Crypto Libraries - Don't Roll Your Own]] |
| Sandbox | A restricted environment that limits what code can access. | [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]] |
| SBOM | Software Bill of Materials: a list of every component in a build. | [[Dependency and Supply-Chain Hygiene]] |
| Scaffolding | Generated starter code or project structure. | [[Desktop Starter Template]] |
| Schema | The defined shape of data: tables and columns, or JSON fields and types. | [[Schema Design Indexes and Migrations]] |
| Schema versioning | Tagging saved data with a version and migrating old versions on load. | [[Data Formats and Serialisation Cheat Sheet]] |
| Scope creep | A project growing beyond its plan, one "small" feature at a time. | [[Scope Control and Game Jams]] |
| SDK | Software Development Kit: libraries and tools for building on a platform. | [[Designing APIs and SDKs]] |
| Seam | A place where you can swap behaviour for testing without editing the code. | [[Test Doubles Mocking and OS Seams]] |
| Secret | A password, key or token that must not be shared or committed. | [[Secure Coding Quick Checks by Stack]] |
| Secret scanning | Automatic search of commits for leaked keys. | [[Dependency and Supply-Chain Hygiene]] |
| Selene | A linter for Lua and Luau with a Roblox standard library. | [[Coding Conventions - CSharp, TypeScript and Luau]] |
| Semantic versioning (SemVer) | MAJOR.MINOR.PATCH: breaking, feature, fix. | [[Versioning, Changelogs and Release Notes]] |
| Serialisation | Turning objects into bytes or text to store or send. | [[Data Formats and Serialisation Cheat Sheet]] |
| Server action (Next.js) | A server function called directly from a form or component; must check auth and validate input itself. | [[Secure Coding Quick Checks by Stack]] |
| Server authority | The server decides outcomes; clients only send requests. | [[Combat, Hitboxes and Server Authority]] |
| Serverless | Running code as functions on a provider's servers, billed per use. | [[Choosing a Backend as a Solo Dev]] |
| Service worker | A browser script that can cache files and work offline. | [[PWAs and Installable Web Apps]] |
| Session | Server-side record of a logged-in user, usually tied to a cookie. | [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]] |
| Session locking | Making sure only one Roblox server edits a player's data at a time. | [[DataStores, Session Locking and ProfileStore]] |
| Shader | A small program running on the GPU that draws pixels or vertices. | [[Shader Languages - HLSL, GLSL, WGSL and Godot Shading]] |
| Sharding | Splitting data across several databases or keys by a rule. | [[Search and Analytics at Scale]] |
| Side effect | Anything a function does besides returning a value (writes a file, changes state). | [[App State Management and Unidirectional Data Flow]] |
| Signal | An event object you can connect handlers to (Roblox, Luau libraries, UI frameworks). | [[Event-Driven Design Inside an App]] |
| Single instance | Making sure only one copy of a desktop app runs. | [[Tray Startup Single Instance and Hotkeys]] |
| Single responsibility | A module should have one reason to change (the S in SOLID). | [[SOLID and Clean Code in CSharp]] |
| Singleton | One shared instance of a class for the whole app; use via DI, not static globals. | [[Design Patterns That Matter in Apps]] |
| Skill (Claude Code) | A packaged set of instructions (and optional scripts) an agent loads only when its description matches the task. | [[Agentic Coding Workflow - Plan, Build, Verify]] |
| Slopsquatting | Registering package names that AI assistants hallucinate, so anyone who installs the suggestion gets malware. | [[Reviewing AI-Generated Code Checklist]] |
| SmartScreen | Windows reputation check that warns about unknown downloads. | [[Code Signing and SmartScreen]] |
| Smoke test | A quick check that the main paths work at all after a build. | [[Desktop App Release Checklist]] |
| Snapshot test | Saving an output once and failing when it changes unexpectedly. | [[Snapshot Testing with Verify]] |
| Snowflake ID | A 64-bit, time-ordered ID format (used by Discord and others); exceeds JavaScript's safe integer range, so send as a string. | [[Data Formats and Serialisation Cheat Sheet]] |
| Soak test | Running a system under load for hours to find leaks and slow decay. | [[Load and Soak Testing for Backends]] |
| Soft shutdown (Roblox) | Moving players to a temporary server and back during an update so they rejoin the new version instead of being kicked. | [[Cookbook - Luau and Roblox Recipes]] |
| SOLID | Five object-oriented design principles: SRP, OCP, LSP, ISP, DIP. | [[SOLID and Clean Code in CSharp]] |
| Solution (.NET) | A `.sln`/`.slnx` file grouping several projects. | [[Template - .NET Solution Conventions]] |
| Source generator | C# compile-time code that writes more code (JSON, logging, regex). | [[Modern CSharp Cheat Sheet]] |
| Source map | A file mapping minified code back to the original source for debugging. | [[Debugging Techniques]] |
| Sourcemap (Rojo) | A `sourcemap.json` mapping Roblox instances to files so luau-lsp can resolve requires and types. | [[Roblox Dev Tooling]] |
| Spec | A written description of what to build and how to know it's done. | [[Writing Specs for AI Coding Agents]] |
| Spike | A short, throwaway experiment to answer a technical question. | [[MVP Scoping and Estimation]] |
| SQL | The language for querying relational databases. | [[SQL as a Language Cheat Sheet]] |
| SQL injection | Attacker text becoming part of a SQL query; prevented with parameters. | [[Secure Coding Quick Checks by Stack]] |
| SQLite | A small, file-based SQL database embedded in your app. | [[Databases SQL Engines and NoSQL]] |
| Squash merge | Combining all commits of a PR into one commit on `main`. | [[Git Conventions and Templates]] |
| SRI (Subresource Integrity) | An `integrity` hash on a `<script>` or `<link>` tag so the browser refuses a tampered CDN file. | [[Web Security - OWASP Top 10 2025, CSP and Headers]] |
| SSO | Single sign-on: one login for many apps (often via OIDC or SAML). | [[Selling to Businesses]] |
| Stack trace | The list of function calls active when an error happened. | [[Debugging Techniques]] |
| Staged rollout | Releasing an update to a small percentage of users first and widening it if crash rates stay healthy. | [[Release Readiness Checklist - Any App]] |
| State machine | A model with named states and allowed transitions between them. | [[State Machines for Apps and Games]] |
| State management | How an app stores and updates the data its UI shows. | [[App State Management and Unidirectional Data Flow]] |
| Static analysis | Checking code without running it. | [[Static Analysis and Nullable Reference Types]] |
| Stowed exception | A WinUI error re-thrown by the XAML framework, shown as crash code `0xc000027b` in Event Viewer. | [[Errors and Fixes - WPF and WinUI]] |
| Strategy pattern | Swappable algorithms behind one interface. | [[Design Patterns That Matter in Apps]] |
| Streaming (LLM) | Showing the model's answer as it is generated. | [[UX Patterns for AI Features]] |
| StreamingEnabled | Roblox loading only the parts of the map near each player. | [[Performance, Streaming and Mobile]] |
| Structured logging | Logs as named fields (JSON) rather than plain sentences, so you can query them. | [[Observability Logs Metrics Traces and Uptime]] |
| Structured output | Forcing an LLM to answer in a defined JSON shape. | [[Structured Outputs and Tool Use]] |
| Stub | A fake that returns fixed answers. Compare: mock. | [[Test Doubles Mocking and OS Seams]] |
| StyLua | A code formatter for Lua and Luau. | [[Coding Conventions - CSharp, TypeScript and Luau]] |
| Subagent | A separate AI agent with its own context that a main agent delegates a focused task to (research, review). | [[Agentic Coding Workflow - Plan, Build, Verify]] |
| Supply-chain attack | Compromising a dependency, build tool or update channel to reach users. | [[Secure Auto-Update and Supply-Chain Safety]] |
| Surrogate pair | Two UTF-16 code units that together encode one character outside the basic plane (most emoji). | [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] |
| Suspense (React) | A component that shows a fallback while children wait for data or code to load. | [[Cookbook - React and Frontend Recipes]] |
| System prompt | Standing instructions to an LLM that set its role and rules. | [[Prompt Engineering for App Features]] |

## T

| Term | Meaning | See |
|---|---|---|
| Tag (Git) | A permanent name for a commit, used for releases (`v1.4.0`). | [[Git Conventions and Templates]] |
| TanStack Query | A library for fetching, caching and updating server data in React and other frameworks. | [[Data Fetching and State on the Web]] |
| Tauri | Framework for small desktop apps with a Rust backend and the system web view. | [[Cross-Platform Desktop Frameworks Compared]] |
| TDD | Test-Driven Development: write a failing test, make it pass, then refactor. | [[Solo Developer Testing Strategy]] |
| Technical debt | Shortcuts that save time now and cost more later. | [[Refactoring Legacy Code Safely]] |
| Telemetry | Data an app sends home about usage, errors and performance. | [[Logging and Telemetry for Desktop Apps]] |
| Temperature (LLM) | A setting for how random a model's output is. | [[Prompt Engineering for App Features]] |
| Temporal (JavaScript) | The modern JavaScript date/time API with time zones, plain dates and durations; replaces most uses of `Date`. | [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] |
| Test double | Any fake used in a test: dummy, stub, spy, mock, fake. | [[Test Doubles Mocking and OS Seams]] |
| Testcontainers | A library that starts real databases in Docker for integration tests. | [[Integration Tests with SQLite and Testcontainers]] |
| Thread pool | A shared set of worker threads that run queued tasks. | [[Concurrency Models - .NET, TypeScript, Python and Luau]] |
| Threat model | A list of what you protect, from whom, and how they could attack. | [[Security Mistakes, Incidents and Threat Model]] |
| Throttle | Allow an action at most once per interval. Compare: debounce. | [[Remotes and Networking Patterns]] |
| Throughput | How much work gets done per second. Compare: latency. | [[Numbers Every Developer Should Know]] |
| Tick rate | How many times per second a game server updates the simulation. | [[Multiplayer Netcode]] |
| Tilemap | A grid of reusable tiles used to build 2D levels. | [[Tilemaps and Level Design Workflow]] |
| TimeProvider | The .NET 8+ abstraction for the current time and timers, so tests can control time with `FakeTimeProvider`. | [[Cookbook - CSharp Everyday Tasks]] |
| Time zone | A region's rules for offset from UTC, including DST; use IANA IDs. | [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] |
| Token bucket | A rate-limit algorithm: tokens refill at a steady rate, each request spends one, bursts allowed up to the bucket size. | [[Cookbook - Luau and Roblox Recipes]] |
| Token (LLM) | A chunk of text (about 3-4 characters of English) that models read and bill by. | [[Prompt Caching, Batches and Token Counting]] |
| Tool use | An LLM asking your code to run a named function with JSON arguments. | [[Structured Outputs and Tool Use]] |
| TOTP | Time-based one-time password: the 6-digit 2FA codes. | [[TOTP Authenticator Build Guide]] |
| Trace (distributed) | The path of one request through services, with timing per step. | [[Observability Logs Metrics Traces and Uptime]] |
| Transaction | A group of database changes that all succeed or all fail. | [[Databases SQL Engines and NoSQL]] |
| Tray app | A desktop app that lives in the notification area. | [[Tray Utilities and Background Helpers Build Guide]] |
| Tree shaking | A bundler dropping code that is never imported. | [[Web Performance and Core Web Vitals]] |
| Trimming (.NET) | Removing unused code from a published app to shrink it. | [[Native Interop - P-Invoke, C++ and Native AOT]] |
| Trunk-based development | Everyone merges small changes into `main` often; short branches. | [[Git and GitHub Workflow for a Solo Dev]] |
| TTFB | Time to First Byte: how long until the first byte of a response arrives; a server and network health metric. | [[Web Performance and Core Web Vitals]] |
| TTL (time to live) | How long a cached value or record stays valid before it expires. | [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] |
| Tween | Animating a value smoothly from A to B over time (Roblox `TweenService`). | [[UI Development]] |
| Two-factor authentication (2FA) | Login needing a second proof (code, key) besides a password. | [[Password Manager Features - Generator, Breach Check, TOTP, Passkeys]] |
| Type inference | The compiler working out a type you didn't write (`var`, `const x = 1`). | [[TypeScript Essentials for Apps]] |
| Type safety | The compiler stopping you from using a value as the wrong type. | [[Luau Strict Typing and the New Type Solver]] |
| TypeScript | JavaScript with static types. | [[TypeScript Essentials for Apps]] |
| Type stripping | Running TypeScript by deleting type annotations without type-checking (Node's `node file.ts`); TS-only runtime syntax like `enum` isn't allowed. | [[Cookbook - TypeScript and Node Everyday Tasks]] |
| Typosquatting | Publishing a package with a name one typo away from a popular one to catch mistaken installs. | [[Dependency and Supply-Chain Hygiene]] |

## U

| Term | Meaning | See |
|---|---|---|
| UAC | User Account Control: Windows prompt for admin rights. | [[Windows Paths Registry and Protocol Handlers Reference]] |
| UGC | User-generated content (Roblox avatar items, mods, levels). | [[UGC Item Creation and Selling]] |
| Undo stack | A list of reversible commands that undo and redo walk through. | [[Undo Redo and Command History]] |
| Unicode | The universal character set; encoded as UTF-8, UTF-16 or UTF-32. | [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] |
| Unidirectional data flow | State flows down to UI, actions flow up; one source of truth. | [[App State Management and Unidirectional Data Flow]] |
| Unit test | A fast test of one small piece of logic in isolation. | [[Unit Testing in .NET]] |
| Unity | A widely used commercial game engine (C#). | [[Unity 6 Crash Course]] |
| Unreal Engine | Epic's game engine (C++ and Blueprints). | [[Unreal Engine 5 Overview]] |
| UnreliableRemoteEvent | A Roblox remote that may drop or reorder messages, for frequent cosmetic updates where the latest value is all that matters. | [[Remotes and Networking Patterns]] |
| UpdateAsync | The DataStore call that reads and writes a key in one transform, so concurrent servers don't overwrite each other. | [[DataStores, Session Locking and ProfileStore]] |
| Upsert | Insert a row, or update it if it already exists. | [[SQL as a Language Cheat Sheet]] |
| Upstream (Git) | The remote branch a local branch tracks for push and pull (`git push -u` sets it). | [[Errors and Fixes - Git, CI and Windows Packaging]] |
| Uptime monitoring | An outside service checking your site or API is responding. | [[Observability Logs Metrics Traces and Uptime]] |
| UTC | Coordinated Universal Time: the reference clock with no time zone or DST. | [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] |
| UTF-8 / UTF-16 | Byte encodings of Unicode: UTF-8 (1-4 bytes per character, web standard), UTF-16 (2 or 4 bytes; .NET and JS strings). | [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] |
| UX | User experience: how using a product feels and works. | [[Laws of UX]] |

## V

| Term | Meaning | See |
|---|---|---|
| Validation | Checking input or data against rules before trusting it. | [[Forms and Validation UX]] |
| Value object | A small immutable type defined by its value (Money, Email). | [[Domain Modelling for Apps]] |
| VAT | Value Added Tax, charged on digital sales in the UK and EU. | [[VAT and Sales Tax for Software Sellers]] |
| Vector store | A database that searches embeddings by similarity. | [[RAG - Embeddings, Chunking and Vector Stores]] |
| Velopack | An installer and auto-update framework for desktop apps (successor to Squirrel), with delta updates and channels. | [[Auto-Update Options]] |
| Version control | Tracking changes to files over time (Git). | [[Git and GitHub Workflow for a Solo Dev]] |
| View model | The MVVM class that holds UI state and commands for a view. | [[Testing MVVM View Models]] |
| View Transitions | A browser API that animates between two DOM states (or pages) with a cross-fade or custom animation. | [[Cookbook - React and Frontend Recipes]] |
| Virtual DOM | React's in-memory copy of the UI that it diffs to update the real DOM. | [[TypeScript and React Patterns for Websites]] |
| Virtualisation (UI) | Only creating UI for the list items on screen. | [[Performance and Startup Time for Desktop Apps]] |
| Vite | A fast front-end dev server and build tool used by most modern React, Vue and Svelte projects. | [[Template - Vite React SPA]] |
| Vitest | A fast test runner for JavaScript and TypeScript with a Jest-compatible API, built on Vite. | [[Cookbook - TypeScript and Node Everyday Tasks]] |
| VPS | Virtual Private Server: a rented Linux machine. | [[Deploying Backends Docker PaaS and VPS]] |
| VSync | Syncing frames to the monitor's refresh to avoid tearing. | [[HDR, Monitors and Multi-Monitor]] |
| Vulnerability | A weakness that an attacker can use. | [[Security Mistakes, Incidents and Threat Model]] |

## W

| Term | Meaning | See |
|---|---|---|
| WAI-ARIA | The W3C spec of roles and attributes (`role`, `aria-*`) that make custom widgets understandable to assistive technology. | [[UI Component Behaviour Specs - Inputs and Selection]] |
| WAL | Write-Ahead Log: SQLite mode where changes go to a log first; better concurrency. | [[Data Formats and Serialisation Cheat Sheet]] |
| Wally | Package manager for Roblox Luau. | [[Roblox Dev Tooling]] |
| WebAssembly (Wasm) | A portable binary format that runs fast code in browsers and elsewhere. | [[WebAssembly for App Developers]] |
| WCAG | Web Content Accessibility Guidelines; 2.2 AA is the usual target. | [[Web Accessibility WCAG 2.2 AA]] |
| Webhook | An HTTP request a service sends you when something happens. | [[Webhooks Receiving and Sending Reliably]] |
| WebSocket | A two-way, always-open connection between browser and server. | [[API Styles and Realtime]] |
| WebView2 | Microsoft's embeddable Chromium-based browser control for Windows apps. | [[Windows Desktop Stack Picks]] |
| Windows service | A background program Windows starts and manages without a logged-in user. | [[Windows Services Build Guide]] |
| winget | The Windows Package Manager; apps are listed via manifests submitted to the `winget-pkgs` repository. | [[Errors and Fixes - Git, CI and Windows Packaging]] |
| WinUI 3 / WPF | Microsoft's modern and classic .NET desktop UI frameworks for Windows. | [[Windows Desktop Stack Picks]] |
| Wireframe | A rough layout sketch with no styling. | [[Design & Prototyping Tools]] |
| Worker (background) | A process or thread that handles jobs off the main path. | [[IPC and Background Workers]] |
| Working set | The memory pages of a process currently in RAM; Windows trims it when minimised, so it can look smaller than real usage. | [[Performance Budgets and Measurement Recipes]] |
| Worktree (Git) | A second working folder for the same repo on another branch. | [[Git and GitHub Workflow for a Solo Dev]] |

## X

| Term | Meaning | See |
|---|---|---|
| XAML | XML markup for .NET UIs (WPF, WinUI, Avalonia, MAUI). | [[Windows Desktop Stack Picks]] |
| x:Bind | WinUI's compile-time binding: faster and type-checked, but defaults to one-time binding. | [[Cookbook - WPF and WinUI UI Recipes]] |
| XML | Extensible Markup Language: tagged text format used by `.csproj`, XAML and SVG. | [[Data Formats and Serialisation Cheat Sheet]] |
| XSS | Cross-Site Scripting: attacker script running in your web page. | [[Web Security - OWASP Top 10 2025, CSP and Headers]] |
| xUnit | A popular .NET test framework. | [[Unit Testing in .NET]] |
| XXE | XML External Entity attack: a parser reading files or URLs named inside XML. | [[Data Formats and Serialisation Cheat Sheet]] |

## Y

| Term | Meaning | See |
|---|---|---|
| YAGNI | "You Aren't Gonna Need It": don't build for imagined future needs. | [[MVP Scoping and Estimation]] |
| YAML | Indentation-based config format with surprising type conversions. | [[Data Formats and Serialisation Cheat Sheet]] |
| Yield (Luau) | Pausing a script until something finishes (`task.wait`, `DataStore:GetAsync`). | [[Luau Language Essentials]] |

## Z

| Term | Meaning | See |
|---|---|---|
| Zero-day | A vulnerability attackers use before a fix exists. | [[Security Mistakes, Incidents and Threat Model]] |
| Zero-downtime deploy | Releasing a new server version without users seeing an outage. | [[Deploying Backends Docker PaaS and VPS]] |
| Zero-knowledge architecture | The service can't read user data because only the user holds the key. | [[Password Manager Architecture]] |
| Zod | A TypeScript library that validates data at run time and infers types. | [[Forms and Validation with React Hook Form and Zod]] |

## What great looks like
Added 2026-12-01. How an AI (or a person) should use this glossary well:

- [ ] A term in a brief, error or review comment is looked up here before guessing; the linked note is opened for anything that affects the design.
- [ ] Code and docs use the same term the glossary uses for the same concept (one name per idea across the codebase).
- [ ] When a new term enters the project's vocabulary, it is added here with a one-line definition and a link to the note that covers it.
- [ ] Ambiguous terms (for example "token", "session", "migration", "build") are qualified in briefs ("session cookie", "database migration").
- [ ] Definitions stay short; the depth lives in the linked notes.

## Common AI mistakes

| Mistake | Example | Do instead |
|---|---|---|
| Using a term from a different ecosystem with a different meaning | "Service" in Angular vs ASP.NET DI vs Windows Services | Name the stack: "ASP.NET Core DI service" |
| Confusing similar terms | Authentication vs authorization; encryption vs hashing; idempotent vs pure | Check both entries; use the precise one in code names |
| Inventing jargon in user-facing text | "Sync conflict resolution failed" | Plain words in UI copy; jargon only in code and docs |
| Treating marketing names as technical terms | "Serverless" meaning "no servers" | Use the glossary definition and the trade-offs in the linked note |
| Mixing version names | "Svelte runes in SvelteKit 1", "WinUI in UWP" | Check the template notes for current versions ([[Template - SvelteKit 3 App]], [[Template - WinUI 3 App]]) |

## Pitfalls

| Mistake | Fix |
|---|---|
| Using two similar terms as if they were the same (authentication vs authorisation, mock vs stub, concurrency vs parallelism, latency vs throughput, debounce vs throttle) | Check the "Compare" hints above; pick the precise word in specs for AI agents |
| Treating a glossary line as enough to build from | Follow the **See** link; definitions skip the edge cases |
| Adding a term here without a note to link | Use a dash in **See**, and add a note later if the term keeps coming up |

## Unverified / changes fast

- Product facts in definitions (for example "Knit is no longer actively developed", LTS version examples) are from knowledge up to mid-2026 and may change.
- Definitions are plain-English simplifications, not formal standards wording.

## Real-world references

- [[Standards, RFCs and Specs Every App Developer Meets]] — the specs behind many terms here (HTTP, JSON, OAuth, Unicode).
- [[Official Documentation Directory]] — where each platform defines its own terms.
- [[Reading List - Books for App and Game Developers]] — books that explain the design and architecture terms in depth.
- MDN Web Docs glossary — https://developer.mozilla.org/en-US/docs/Glossary
- Microsoft .NET glossary — https://learn.microsoft.com/en-us/dotnet/standard/glossary
- Martin Fowler's bliki (design and architecture terms) — https://martinfowler.com/bliki/
- OWASP glossary of security terms (via the Cheat Sheet Series) — https://cheatsheetseries.owasp.org/

## Sources

- Written from knowledge and the linked vault notes (2026-11-28); no external pages were needed for the definitions.
- https://martinfowler.com/bliki/ - common software design terms (knowledge).
- https://developer.mozilla.org/docs/Glossary - web terms (knowledge).
- https://create.roblox.com/docs - Roblox terms (knowledge).

## Related

- [[AI Reference Guide]] · [[App Building Hub]]
- [[Coding Conventions - CSharp, TypeScript and Luau]] · [[Git Conventions and Templates]]
- [[Data Formats and Serialisation Cheat Sheet]] · [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] · [[Numbers Every Developer Should Know]]
- [[Software Architecture MOC]] · [[Testing & Quality MOC]] · [[Web Development MOC]] · [[Backend & Data MOC]] · [[Security Apps MOC]] · [[Desktop App Engineering MOC]] · [[Game Engines & Gamedev MOC]] · [[Roblox Development MOC]] · [[AI-Powered Apps MOC]]
