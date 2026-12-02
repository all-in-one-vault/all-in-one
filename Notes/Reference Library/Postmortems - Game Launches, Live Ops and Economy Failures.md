---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [reference-library, postmortems, games, launches, live-ops, economy, exploits, roblox]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "17 game launch, patch, economy and live-service failures with public records (Diablo III Error 37, SimCity 2013, Fortnite's 3.4M CCU postmortem, Helldivers 2 player caps, Halo MCC, Final Fantasy XIV 1.0 and the Endwalker sales pause, EVE Online's boot.ini patch, Cyberpunk 2077, Fallout 76, New World's gold dupes, Diablo III's auction house, Corrupted Blood, CS:GO trade holds, Unity's Runtime Fee, Concord, No Man's Sky), each with what happened, root cause, recovery and concrete lessons for Roblox, indie, mobile and web games."
use-when: ["planning server capacity and a launch-day degrade plan for an online game", "designing a trading system or in-game economy that can survive dupes and exploits", "writing patch and update procedures for a game client or launcher", "deciding how to communicate and compensate players after a bad launch", "reviewing a live-service game or Roblox experience before a big update"]
stack: [roblox, luau, unity, godot, backend, live-ops]
level: intermediate
---

# Postmortems - Game Launches, Live Ops and Economy Failures

> [!summary] TL;DR
> - **Launch-day traffic beats every forecast.** Fortnite hit 3.4M concurrent players and broke MongoDB, Memcached and load-balancer limits (Epic's own postmortem, 2018-02-08); Helldivers 2 had to cap concurrent players at 450,000, then 700,000, then 800,000 within a week (2024-02). Build a **queue + degrade plan** before launch, not during it.
> - **Always-online without capacity is a self-inflicted outage** (Diablo III Error 37 in 2012, SimCity 2013). If the game needs a server, the login path must shed load gracefully.
> - **Economies fail at the seams:** New World switched off all wealth transfers in 2021 to stop a gold dupe (and the restriction itself enabled a new dupe); Diablo III's real-money auction house was closed in 2014 because it undermined the game. Server-authoritative transactions, atomic trades and an **economy kill switch** are mandatory.
> - **Patches can damage players' machines or trust:** EVE Online's 2007 installer deleted Windows XP's `boot.ini` because a delete command resolved the wrong path (CCP dev blog). Cyberpunk 2077 was pulled from the PlayStation Store for months in 2020–2021. Test installers on clean machines; don't ship platforms you haven't tested.
> - **Business decisions are outages too:** Unity's Runtime Fee (announced 2023-09, cancelled 2024-09) and Concord's shutdown about two weeks after launch (2024) show that pricing, platform dependence and audience fit fail as hard as servers do.

## Use this note when
- An online game, Roblox experience or live-service update is about to launch.
- You're designing trading, currencies, auction houses, gacha or daily rewards.
- You're writing a patcher, launcher or installer.
- Something went wrong and you need a recovery and communication playbook.

Read something else when:
- General outages, data loss and bad deploys (Roblox 2021, GitLab 2017, Pokémon GO launch) → [[Postmortems - Outages, Data Loss and Bad Deploys]].
- Update/supply-chain incidents (CrowdStrike, xz, compromised updaters) → [[Postmortems - Supply Chain and Update Failures]].
- Security breaches → [[Postmortems - Security Breaches in Password Managers and Auth]].
- How to run your own incident response → [[Incident Management for Solo Products - Severity, Status Updates and Postmortems]].
- Roblox-specific exploit defence → [[Common Roblox Exploits and How to Stop Them]] and [[Trading System Walkthrough]].

## How an AI should use this note
- **Before launch or a big update:** run the checklist at the end; each item names the incident it comes from.
- **When designing an economy:** read Part C and apply the code pattern (economy guard) and the trade rules in [[Trading System Walkthrough]].
- **Cite carefully:** some entries rely on the company's own postmortem (strongest), others on news coverage. The "Sources" line on each says which, and what was confirmed on 2026-12-01.
- **Scale it down:** a solo dev doesn't need Fortnite's infrastructure. Take the failure mode and the cheapest guard against it.

## Contents
- Part A — Launch capacity and server failures (A1–A6)
- Part B — Patch, client and platform failures (B1–B3)
- Part C — Economy, exploits and trading (C1–C5)
- Part D — Business, policy and live-service failures (D1–D3)
- Patterns, checklist, code, worked examples

---

## Part A — Launch capacity and server failures

### A1. Diablo III launch and "Error 37" (2012)
- **Date:** launch day 2012-05-15.
- **What happened:** the game required an online Battle.net connection even for solo play. At launch, login and authentication servers were overwhelmed and players saw "Error 37: The servers are busy at this time" for hours; further outages followed over the first days.
- **Root cause (public statements):** demand above the capacity planned for the authentication and game services, combined with an always-online design that put every single-player session behind the same servers.
- **Recovery:** emergency maintenance and capacity increases over the following days; the error became a meme that outlived the outage.
- **Lessons:**
  - If single-player content needs a server, the login path is a single point of failure. Offer offline play or a **cached session** for solo modes where possible.
  - A clear, honest busy message with a **queue position** beats a generic error code.
  - Expect launch traffic far beyond pre-orders: digital launches start everywhere at once.
- **Sources:** contemporaneous coverage and Blizzard forum statements; summarised from knowledge, **not re-fetched on 2026-12-01**.

### A2. SimCity (2013)
- **Date:** launch 2013-03-05 (North America).
- **What happened:** always-online design with server-side simulation features. Servers were overloaded; players lost cities and progress, faced long waits, and some features (such as the fastest simulation speed) were disabled to reduce load. Some retailers paused digital sales; EA offered affected players a free game from a list.
- **Root cause:** capacity planned below demand for a design that made servers mandatory for a mostly single-player game.
- **Recovery:** more servers, features re-enabled; an **offline mode** arrived in a 2014 update after the always-online requirement was widely criticised.
- **Lessons:**
  - Server-side features in a single-player game must justify the cost in risk. If you add cloud saves or social features, make them **optional and asynchronous**.
  - Disabling non-essential features under load (a **degrade switch**) was the right move; have those switches ready before launch.
  - Compensation (free content) helps, but only after the service works.
- **Sources:** summarised from knowledge (EA/Maxis statements and 2013–2014 coverage), **not re-fetched**.

### A3. Fortnite: "Postmortem of Service Outage at 3.4M CCU" (2018)
- **Date:** outages on 2018-02-03 and 2018-02-04; postmortem published 2018-02-08.
- **What happened:** a new peak of **3.4 million concurrent users** caused **six separate incidents** over the weekend, with partial and total disruptions. Coverage of the postmortem notes the account service's Nginx front end was saturated (so JVM-level protections didn't help) and sign-in was largely blocked for a period on 2018-02-04 (18:30–20:20 UTC). The main game-data database was a **MongoDB cluster of 9 shards** (each with a writer, two read replicas and a hidden replica), and datastore (MongoDB, Memcached) and load-balancer limits were exceeded.
- **Recovery:** emergency tuning, capacity work and process changes; Epic stated that service availability was its primary focus and that it was hiring database expertise and scaling infrastructure.
- **Lessons:**
  - Publish a **real postmortem** (timeline, causes, fixes). Epic's post rebuilt trust with a huge, angry audience.
  - **Every layer has a ceiling:** proxies, connection pools, caches, databases. Load test the whole path, not just the game server ([[Load and Soak Testing for Backends]]).
  - Protect sign-in first; if accounts are down, nothing else matters. Rate-limit and queue at the edge.
- **Sources:** Epic/Fortnite news post https://www.fortnite.com/news/postmortem-of-service-outage-at-3-4m-ccu (dated 2018-02-08; page not fetched directly), details via coverage and mirrors found by search on 2026-12-01 (GameSpot, devtrackers mirror). Figures above are as reported there.

### A4. Helldivers 2 player caps (2024)
- **Date:** 2024-02 (launch 2024-02-08).
- **What happened:** far larger demand than expected for a co-op live-service game. Arrowhead raised a concurrent-player cap in steps: **250,000 → 360,000 → 450,000**, then **700,000** (patch 1.000.12, announced by CEO Johan Pilestedt), then **800,000** on 2024-02-24. Players waited in queues; an Arrowhead Discord message said they were "still struggling to keep up with the scaling".
- **Root cause:** backend services sized for a fraction of actual demand; caps protected stability while scaling.
- **Recovery:** repeated backend fixes and cap increases over about two weeks; public, frequent updates from the CEO and community team.
- **Lessons:**
  - A **hard cap with a queue** is better than letting everyone in and crashing for all. Build the cap and queue before launch.
  - Over-communicate during scaling: numbers, what's being fixed, when the next update is.
  - Live-service progression (war maps, rewards) should tolerate partial outages without losing players' rewards.
- **Sources:** coverage found by search on 2026-12-01 (PC Gamer, GameSpot, GamesRadar, TechRadar, NME, Tom's Guide) quoting Pilestedt's posts and Arrowhead's Discord.

### A5. Halo: The Master Chief Collection matchmaking (2014)
- **Date:** launch 2014-11-11.
- **What happened:** matchmaking failed or took very long for months after launch; parties split, games didn't start. Multiple large patches followed.
- **Recovery:** 343 Industries apologised publicly and gave owners extra content (the Halo 3: ODST campaign) as compensation; the collection was substantially reworked years later, including the PC release.
- **Lessons:**
  - Matchmaking is a product, not a library call. Test with realistic party sizes, regions and skill spreads before launch.
  - **Compensation should be meaningful and come with a fix plan**, not instead of one.
- **Sources:** summarised from knowledge (343 Industries statements, 2014–2015), **not re-fetched**.

### A6. Final Fantasy XIV: 1.0 relaunch (2010–2013) and the Endwalker sales pause (2021–2022)
- **What happened (1.0):** the original 2010 release was poorly received for performance and design; Square Enix replaced the director/producer (Naoki Yoshida), kept the servers running while rebuilding the game, shut 1.0 down in 2012 and relaunched it as *A Realm Reborn* in 2013. Yoshida described the rebuild in a GDC 2014 talk.
- **What happened (Endwalker):** at the 2021 expansion's launch, login congestion was so severe that Square Enix **temporarily stopped selling the game** and paused free-trial access, and gave subscribers free game time, until congestion eased in early 2022.
- **Lessons:**
  - **Stop selling what you can't serve.** Pausing sales and new sign-ups protects existing players and your reputation.
  - A failed launch can be recovered with a transparent, long-term plan and visible leadership ownership.
  - Free time/currency compensation works when it's automatic and proportionate.
- **Sources:** summarised from knowledge (Square Enix producer letters, GDC 2014 "Rebuilding a Fantasy" talk), **not re-fetched**; check exact dates before citing.

---

## Part B — Patch, client and platform failures

### B1. EVE Online deletes Windows XP's boot.ini (2007)
- **Date:** the Trinity expansion's "Classic to Premium" graphics upgrade, 2007-12-05; CCP dev blog "About the boot.ini issue" dated 2007-12-11.
- **What happened:** the installer for the upgrade deleted a file named `boot.ini`, which the EVE client had used since 2001. On Windows XP the command resolved to the **root of the system drive**, deleting the operating system's own `boot.ini`, so some PCs could not boot.
- **Root cause (CCP):** the installer's delete step relied on the working directory/path being the EVE folder; when it wasn't, it hit `C:\boot.ini`. Some reports describe it as a missing full path.
- **Recovery:** the upgrade was pulled within hours; a corrected installer followed on 2007-12-06; CCP published recovery instructions; fewer than 215 users contacted support. CCP said it would rename files that clash with Windows system file names.
- **Lessons:**
  - Installers and updaters must use **absolute, verified paths**, and never delete outside their own install directory. Refuse to run if the resolved path is outside it.
  - Avoid file names that collide with OS files.
  - Test installers on **clean VMs** of every supported OS version ([[Packaging and Installers]], [[Secure Auto-Update and Supply-Chain Safety]]).
- **Sources:** CCP dev blog https://www.eveonline.com/news/view/about-the-boot.ini-issue (found by search 2026-12-01; content summarised from search results), Slashdot and Shacknews coverage.

### B2. Cyberpunk 2077 on last-generation consoles (2020–2021)
- **Date:** release 2020-12-10.
- **What happened:** the PlayStation 4 and Xbox One versions performed poorly and crashed frequently. Sony removed the game from the PlayStation Store and offered refunds about a week after launch; CD Projekt offered refunds and apologised. The game returned to the PlayStation Store in 2021-06. Years of patches and an expansion later rebuilt its reputation.
- **Lessons:**
  - **Don't ship on a platform you haven't tested to your quality bar.** Platform holders can delist you, and store refunds follow.
  - Review-copy restrictions that hide a platform's state backfire.
  - Recovery is possible, but it takes a public roadmap and sustained patches.
- **Sources:** summarised from knowledge (CD Projekt statements, Sony announcement 2020-12), **not re-fetched**.

### B3. Fallout 76 support-ticket exposure (2018)
- **Date:** 2018-12.
- **What happened:** during a refund/support process, a flaw in Bethesda's support site briefly let some customers view other customers' support tickets, exposing personal details. Bethesda confirmed the issue and notified affected users. This came during a troubled launch already criticised for bugs and a merchandise controversy.
- **Lessons:**
  - Support tooling is part of the attack surface; test authorisation on **every** ticket/order endpoint (insecure direct object references are classic, see [[Web Security - OWASP Top 10 2025, CSP and Headers]]).
  - Bad launches increase support volume, which stresses exactly these systems.
- **Sources:** summarised from knowledge (Bethesda statement, 2018-12 coverage), **not re-fetched**.

---

## Part C — Economy, exploits and trading

### C1. New World gold duplication and the wealth-transfer shutdown (2021)
- **Date:** 2021-10 to 2021-11.
- **What happened:** players found a gold duplication exploit. Amazon Games temporarily **disabled all player-to-player wealth transfers** (sending currency, guild treasuries, trading posts) across the game, warned that exploiters would be banned and gains removed. Reports say the restriction itself opened a **new** duplication method within hours. Trading was reported re-enabled around 2021-11-02.
- **Root cause (reported):** client-influenced transactions and edge cases in item/currency movement between systems; an exploit reportedly dated back to the open beta.
- **Lessons:**
  - Every currency/item movement must be a **single server-side atomic transaction**: validate, debit, credit, log — or nothing.
  - Have a **per-system kill switch** (trading, mail, auction) that doesn't require a client patch, and test the "disabled" path too.
  - **Log every transfer** with IDs so you can roll back exploiters precisely.
- **Sources:** PC Gamer, NME, WCCFtech, SlashGear coverage (found by search 2026-12-01). No Amazon primary source confirmed for the restoration date.

### C2. Diablo III's Real-Money Auction House (2012–2014)
- **What happened:** Diablo III launched with an auction house where players could buy and sell items for real money (with Blizzard taking fees). It shifted play from finding loot to buying it, hurt the loot loop, and attracted fraud and botting. Blizzard announced in 2013-09 that both auction houses would close; they shut on **2014-03-18**, alongside a loot overhaul ("Loot 2.0"), and the game's reputation recovered.
- **Lessons:**
  - Monetising trading can **destroy the core loop** it monetises. Model sources and sinks before adding marketplaces ([[Core Loops, Progression and Rewards]]).
  - Real-money trading attracts fraud, account theft and legal/regulatory attention ([[Monetisation Policy, Safety and Age Rules]]).
  - It's fine to remove a feature that harms the game; explain why.
- **Sources:** summarised from knowledge (Blizzard announcements 2013-09 and 2014-03), **not re-fetched**.

### C3. World of Warcraft's "Corrupted Blood" incident (2005)
- **What happened:** a debuff from a raid boss was meant to stay inside the raid, but pets and minions carried it into cities, where it spread among players and wiped out low-level characters. Blizzard eventually fixed it with patches and server resets. Epidemiologists later studied it as a model of disease spread.
- **Lessons:**
  - Systems leak through **interactions you didn't test** (pets, teleports, summons). Scope effects explicitly and expire them.
  - Players will weaponise any spreading mechanic; design kill switches for effects, not just economies.
- **Sources:** summarised from knowledge (2005 coverage; later academic papers), **not re-fetched**.

### C4. CS:GO trade holds against account theft (2015)
- **What happened:** valuable cosmetic items made Steam accounts a target for phishing and session theft; stolen items were traded away instantly. Valve introduced **trade holds** (items held for up to several days) unless both parties used the Steam Guard Mobile Authenticator (announced 2015-12).
- **Lessons:**
  - If items have real-world value, add **friction** to high-value transfers: holds, confirmations, two-factor, new-device cooldowns.
  - Trade confirmations should show exactly what's being traded on a trusted device.
  - The same applies to Roblox limiteds and trading games: cooldowns on new accounts and high-value trades reduce scams ([[Trading System Walkthrough]]).
- **Sources:** summarised from knowledge (Steam announcement, 2015-12), **not re-fetched**; check exact hold durations before citing.

### C5. EVE Online's "Monoclegate" (2011)
- **What happened:** CCP introduced very expensive virtual items and leaked internal discussion suggested more aggressive monetisation. Players protested in-game and out; subscriptions fell and CCP later laid off staff. The CEO published an apology and CCP refocused on core gameplay.
- **Lessons:**
  - Pricing virtual items far above perceived value signals contempt; test prices and explain value ([[Dark Patterns and Ethical Monetization]], [[Pricing Robux Products and DevEx Maths]]).
  - Internal plans leak; assume players will read them.
- **Sources:** summarised from knowledge (CCP statements 2011), **not re-fetched**.

---

## Part D — Business, policy and live-service failures

### D1. Unity's Runtime Fee (2023–2024)
- **What happened:** on 2023-09-12 Unity announced a per-install "Runtime Fee" for games above revenue and install thresholds, applying to existing games. Developers protested; some studios paused Unity work or announced moves to other engines. Unity revised the plan within weeks (exempting Personal tier and offering a revenue-share alternative), leadership changed, and on **2024-09-12** Unity cancelled the Runtime Fee entirely and returned to seat-based pricing changes.
- **Lessons for indies:**
  - **Engine and platform terms can change**; keep the game's core logic portable where practical and know your exit path ([[Game Engine Picker]]).
  - Pin the engine version and keep copies of the terms in force when you started.
  - For your own products: retroactive pricing changes destroy trust ([[Post-Launch Updates and Pricing Changes]]).
- **Sources:** summarised from knowledge (Unity blog posts 2023-09 and 2024-09), **not re-fetched**. The vault's [[Version Control and Storage for Large Binary Assets - Git LFS, Perforce, Unity Version Control and Diversion]] notes Unity's 2026 DevOps pricing changes.

### D2. Concord shutdown (2024)
- **What happened:** Sony's paid hero shooter launched on 2024-08-23 with very low player numbers and was taken offline on 2024-09-06, with full refunds; the studio was later closed.
- **Lessons:**
  - A paid entry price in a genre dominated by free-to-play leaders needs a sharp reason to exist; validate demand early ([[Validating App Ideas]], [[Trending Genres and Top Games 2025-2026]]).
  - Live-service games need a minimum population for matchmaking; plan for low-population modes (bots, cross-play, fewer queues).
  - Have a **sunset plan**: refunds, communication, data deletion.
- **Sources:** summarised from knowledge (Sony/Firewalk statements 2024-09), **not re-fetched**.

### D3. No Man's Sky launch and recovery (2016–)
- **What happened:** pre-launch interviews and trailers set expectations (notably multiplayer) that the 2016-08 release didn't meet. Refund requests and complaints followed; the UK Advertising Standards Authority investigated the Steam store page and, in 2016-11, did not uphold the complaints. Hello Games stayed largely silent for months, then shipped years of free updates (Foundation, NEXT, and many more) that turned the game's reputation around.
- **Lessons:**
  - Store pages and trailers must show **the shipped game**; advertising regulators (UK ASA, US FTC, EU consumer law) treat them as advertising ([[Platform Policies and Guidelines Directory]]).
  - Silence after a bad launch reads as indifference; even a short, honest update helps.
  - Sustained free updates can rebuild trust, but most small teams can't afford that recovery; under-promise instead.
- **Sources:** summarised from knowledge (ASA ruling 2016-11, Hello Games updates), **not re-fetched**.

---

## Patterns across all of these

| Pattern | Incidents | Cheapest guard for a small team |
|---|---|---|
| Demand ≫ forecast | A1–A6 | Hard concurrency cap + queue; staged launch; load test at 10× |
| Mandatory online for solo play | A1, A2 | Offline/cached mode or async cloud features |
| No degrade switches | A2, C1 | Server-side feature flags per system ([[Configuration and Feature Flags]]) |
| Non-atomic value transfers | C1 | Server-only, atomic, logged transactions; idempotency keys |
| Unscoped effects/interactions | C3 | Explicit scopes, expiry, test matrix of interactions |
| Real-value items without friction | C2, C4 | Holds, confirmations, 2FA, new-account limits |
| Installer path assumptions | B1 | Absolute paths, refuse to touch files outside install dir, clean-VM tests |
| Shipping untested platforms | B2 | Platform-specific QA gates; delay a platform rather than ship it broken |
| Support tooling as an attack surface | B3 | Authorisation tests on every support/order endpoint |
| Trust-breaking business changes | C5, D1, D3 | No retroactive terms; honest marketing; communicate early |
| No sunset plan | D2 | Refund + data plan written before launch |

## Lessons mapped to vault notes

| Lesson | Read |
|---|---|
| Queue, caps and load tests | [[Load and Soak Testing for Backends]] · [[Caching and Scaling Just Enough]] |
| Feature flags and kill switches | [[Configuration and Feature Flags]] · [[Analytics, Live Ops and Events]] |
| Atomic trades and session-locked data (Roblox) | [[Trading System Walkthrough]] · [[DataStores, Session Locking and ProfileStore]] |
| Exploit defence | [[Common Roblox Exploits and How to Stop Them]] · [[Client-Server Architecture and Remote Security]] |
| Installers and updaters | [[Packaging and Installers]] · [[Secure Auto-Update and Supply-Chain Safety]] |
| Monetisation ethics and law | [[Dark Patterns and Ethical Monetization]] · [[Monetisation Policy, Safety and Age Rules]] |
| Incident comms and postmortems | [[Incident Management for Solo Products - Severity, Status Updates and Postmortems]] |
| Launch planning | [[Launch Plan Template]] · [[Publishing Indie Games]] · [[Game Testing and QA]] |

## Code: an economy guard with a kill switch (Roblox, Luau)

Not run — check before use. Server-only ModuleScript. Pairs with session-locked profiles ([[DataStores, Session Locking and ProfileStore]]); the flag store can be an attribute set from a MessagingService admin command or a MemoryStore value ([[MemoryStore and MessagingService]]).

```lua
--!strict
-- ServerScriptService/EconomyGuard.lua
-- Every currency/item change goes through here: validate, rate-check, log, apply.
local HttpService = game:GetService("HttpService")

export type Change = { userId: number, currency: string, delta: number, reason: string, txId: string? }

local EconomyGuard = {}

-- Kill switches (server-side; flip without a client update)
local disabled: { [string]: boolean } = { trading = false, mail = false, codes = false }
function EconomyGuard.setDisabled(system: string, value: boolean)
	disabled[system] = value
	warn(("[Economy] %s %s"):format(system, value and "DISABLED" or "enabled"))
end
function EconomyGuard.isDisabled(system: string): boolean
	return disabled[system] == true
end

-- Simple per-player rate budget: max gain per currency per minute
local MAX_GAIN_PER_MIN: { [string]: number } = { Coins = 50_000, Gems = 200 }
local window: { [number]: { [string]: { t: number, sum: number } } } = {}
local seenTx: { [string]: boolean } = {} -- idempotency within this server

local function withinBudget(c: Change): boolean
	if c.delta <= 0 then return true end
	local now = os.clock()
	window[c.userId] = window[c.userId] or {}
	local w = window[c.userId][c.currency]
	if not w or now - w.t > 60 then
		w = { t = now, sum = 0 }
		window[c.userId][c.currency] = w
	end
	local cap = MAX_GAIN_PER_MIN[c.currency] or math.huge
	if w.sum + c.delta > cap then return false end
	w.sum += c.delta
	return true
end

-- apply(profileData, change) -> ok, err ; profileData is the session-locked table
function EconomyGuard.apply(data: { [string]: any }, c: Change): (boolean, string?)
	local txId = c.txId or HttpService:GenerateGUID(false)
	if seenTx[txId] then return true, "duplicate-ignored" end
	if typeof(c.delta) ~= "number" or c.delta ~= c.delta or math.abs(c.delta) > 1e9 then
		return false, "invalid-delta" -- NaN or absurd values
	end
	if not withinBudget(c) then
		warn(("[Economy] budget exceeded user=%d %s +%d (%s)"):format(c.userId, c.currency, c.delta, c.reason))
		return false, "rate-limited"
	end
	local balance = (data.Currencies and data.Currencies[c.currency]) or 0
	if balance + c.delta < 0 then return false, "insufficient" end
	data.Currencies = data.Currencies or {}
	data.Currencies[c.currency] = balance + c.delta
	seenTx[txId] = true
	-- append to a bounded audit log stored with the profile (or send to your analytics)
	data.Ledger = data.Ledger or {}
	table.insert(data.Ledger, { tx = txId, c = c.currency, d = c.delta, r = c.reason, t = os.time() })
	if #data.Ledger > 200 then table.remove(data.Ledger, 1) end
	return true, nil
end

return EconomyGuard
```

Trades must debit and credit **both** players inside one server-side step with both profiles loaded and locked; if either write can fail, design the trade as escrow (items move to a pending state first) as in [[Trading System Walkthrough]].

## Code: a login queue that sheds load (TypeScript, Node)

Not run — check before use. Concept for a game backend's sign-in or matchmaking entry; production versions keep the queue in Redis.

```ts
// loginQueue.ts — admit at most N concurrent sessions; everyone else gets a position and ETA.
type Ticket = { id: string; enqueuedAt: number };

export class LoginQueue {
  private active = new Set<string>();
  private waiting: Ticket[] = [];
  constructor(private maxActive: number, private admitPerSecond: number) {
    setInterval(() => this.admit(), 1000);
  }
  join(id: string): { admitted: boolean; position?: number; etaSeconds?: number } {
    if (this.active.has(id)) return { admitted: true };
    if (this.active.size < this.maxActive && this.waiting.length === 0) {
      this.active.add(id);
      return { admitted: true };
    }
    if (!this.waiting.some((t) => t.id === id)) this.waiting.push({ id, enqueuedAt: Date.now() });
    const position = this.waiting.findIndex((t) => t.id === id) + 1;
    return { admitted: false, position, etaSeconds: Math.ceil(position / this.admitPerSecond) };
  }
  leave(id: string) { this.active.delete(id); this.waiting = this.waiting.filter((t) => t.id !== id); }
  setCap(n: number) { this.maxActive = n; } // raise as you scale (the Helldivers 2 pattern)
  private admit() {
    let slots = Math.min(this.admitPerSecond, this.maxActive - this.active.size);
    while (slots-- > 0 && this.waiting.length) this.active.add(this.waiting.shift()!.id);
  }
}
```

Clients poll with jitter (not every 100 ms), and the queue screen shows position and ETA ([[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] for backoff with jitter).

## Checklist distilled from these incidents
- [ ] Concurrency cap and queue screen exist and were tested. (A3, A4, A6)
- [ ] Load test at 10× expected peak through the whole path: edge, auth, DB, cache. (A3)
- [ ] Solo modes work if online services are down, or the dependency is justified. (A1, A2)
- [ ] Server-side kill switches for trading, mail, codes, events, shop; the "disabled" path tested. (A2, C1)
- [ ] All value transfers atomic, server-authoritative, idempotent and logged. (C1)
- [ ] High-value trades have friction: holds, confirmations, new-account limits. (C4)
- [ ] Spreading or persistent effects have explicit scope and expiry. (C3)
- [ ] Installer/updater only touches its own directory; tested on clean VMs of every OS version. (B1)
- [ ] Each platform passes its own QA gate before release. (B2)
- [ ] Support and order endpoints have authorisation tests. (B3)
- [ ] Store page and trailer show the shipped game. (D3)
- [ ] Pricing changes are never retroactive; terms of engines/platforms archived. (C5, D1)
- [ ] Sunset and refund plan written. (D2)
- [ ] Postmortem template ready; status channel (Discord, X, Roblox group) ready. (A3, A4)

## What great looks like (a launch that survives)
- Players see a queue with position and ETA instead of an error code.
- Non-essential features switch off under load and come back without a client update.
- An exploit is contained by disabling one system and rolled back from logs within hours.
- Communication is frequent, honest and specific; a written postmortem follows within a week.
- Compensation is automatic and proportionate, and the fix ships first.

## Worked example: Roblox simulator update weekend
**Project:** a Roblox pet simulator expecting a 10× spike from a front-page placement and a YouTuber video.

1. **Capacity:** Roblox scales servers, but DataStore budgets are per server/player; profiles are session-locked and saves batched ([[DataStores, Session Locking and ProfileStore]]).
2. **Kill switches:** `EconomyGuard` flags for trading, codes and the new event shop, flippable by an admin command via MessagingService across servers.
3. **Exploit drill:** before release, the team runs a "dupe drill": simulate a duplication bug, flip `trading` off, identify affected users from ledgers, roll back. Learned from C1.
4. **Trade friction:** trades over a value threshold require both players to have played ≥ 3 days and add a 10-second review countdown (C4).
5. **Comms:** status message templates for the group wall and Discord, written in advance ([[Building a Roblox Community - Groups, Discord and Update Cadence]]).
6. **After:** a short public postmortem for any rollback, with compensation granted automatically on next join.

## Second worked example: Steam co-op indie with dedicated servers
**Project:** a 4-player co-op roguelite with optional dedicated servers and a small backend for accounts and cloud saves.

1. **Solo first:** single-player and LAN work offline; online features are optional (A1, A2).
2. **Backend:** login queue with a cap (code above) in front of the account service; cloud saves asynchronous with local fallback.
3. **Load test:** k6 against auth and save endpoints at 10× the wishlist-based peak estimate ([[Load and Soak Testing for Backends]]).
4. **Patcher:** Steam handles updates; the dedicated-server installer script uses absolute paths and refuses to delete outside its folder (B1).
5. **Platforms:** Steam Deck verified as a separate QA pass; macOS delayed rather than shipped broken (B2).
6. **Store page:** trailer uses only shipped features; roadmap clearly labelled "planned" (D3).

## Pitfalls
- **Treating compensation as the fix.** Fix first, compensate second.
- **Kill switches that need a client patch** don't help during an incident.
- **Rollbacks without ledgers** punish innocent players; log every transfer with IDs.
- **Postmortems that blame users or vendors** lose trust; state your own causes and fixes.
- **Copying a big studio's scale** (sharded databases, Kubernetes fleets) before you have players. Take the guard, not the architecture.

## FAQ
**What's the single most useful launch feature?** A server-controlled capacity cap with a friendly queue. It turns a crash into a wait.

**How do I find dupes quickly?** Ledger every change with transaction IDs, alert on per-player gain rates (the `withinBudget` idea), and reconcile totals daily (total currency in profiles vs total sources minus sinks).

**Should I publish a postmortem for a small game?** Yes, short and honest. Players reward transparency; it also forces you to fix the root cause.

**Is always-online ever right for a small game?** For competitive multiplayer, yes. For single-player content, it mostly adds risk.

## Unverified / changes fast
- Entries marked "summarised from knowledge, not re-fetched" (A1, A2, A5, A6, B2, B3, C2–C5, D1–D3) were not re-checked against primary sources on 2026-12-01; confirm dates and figures before quoting them publicly.
- Fortnite postmortem details are from coverage and a mirror of Epic's post; the Epic page itself was not fetched.
- New World's restoration date (2021-11-02) is from news coverage, not Amazon.
- CS:GO trade hold durations and later changes to Steam trade protection: **unverified**.

## Real-world references
- [[Architecture Case Studies - Games and Roblox]] — Roblox's 2021 outage, Fortnite's Replication Graph, Factorio's determinism.
- [[Reference Repos - Multiplayer and Game Networking]] — Agones, Open Match and Colyseus load-test tooling for capacity planning.
- [[Dead Rails and 99 Nights in the Forest - Design Breakdowns]] — how big Roblox hits handle live updates.
- BYU incident database entry summarising the Fortnite 2018 postmortem: https://byu-se.github.io/idb/incidents/8.html (found by search 2026-12-01).

## Sources
- Epic Games, "Postmortem of Service Outage at 3.4M CCU" (2018-02-08): https://www.fortnite.com/news/postmortem-of-service-outage-at-3-4m-ccu — via search and secondary coverage, 2026-12-01.
- Helldivers 2 caps: PC Gamer https://pcgamer.com/helldivers-2-maximum-player-cap-has-been-increased-but-arrowhead-still-expects-queues , GameSpot https://gamespot.com/articles/helldivers-2-increases-server-cap-to-700000-players-but-it-might-not-be-enough/1100-6521321/ , GamesRadar, NME — via search 2026-12-01.
- CCP, "About the boot.ini issue": https://www.eveonline.com/news/view/about-the-boot.ini-issue — via search 2026-12-01.
- New World: PC Gamer https://www.pcgamer.com/amazon-disables-new-world-wealth-transfers-to-fight-gold-dupe-exploit , WCCFtech https://wccftech.com/new-world-trading-temporarily-disabled-due-to-new-exploit/amp/ , SlashGear — via search 2026-12-01.
- All other entries: summarised from knowledge of public statements and contemporaneous coverage (see each entry); not re-fetched.

## Related
- [[Postmortems - Outages, Data Loss and Bad Deploys]] · [[Postmortems - Supply Chain and Update Failures]] · [[Postmortems - Security Breaches in Password Managers and Auth]]
- [[Architecture Case Studies - Games and Roblox]] · [[Reference Repos - Multiplayer and Game Networking]]
- [[Trading System Walkthrough]] · [[Common Roblox Exploits and How to Stop Them]] · [[Analytics, Live Ops and Events]] · [[Incident Management for Solo Products - Severity, Status Updates and Postmortems]]
- [[Reference Library MOC]]
