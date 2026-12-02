---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [reference-library, postmortems, discord, discord-bots, platform-risk, security, supply-chain, outages]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "17 things that broke or endangered Discord bots, with dates and lessons: platform rule changes (privileged intents and verification in 2020, Message Content in 2022, the 2026-06-10 intent review, Premium Apps price parity, DAVE voice on 2026-03-01), the Rythm and Groovy shutdowns, token theft (top.gg supply-chain attack 2024, token-stealer packages, leaked tokens on GitHub), Discord's 2025 support-vendor breach of ID photos, Discord's own outages (2022 slash-command load shedding, the 2023-11-06 auth retry storm, the 2026-03-25 voice outage), Cloudflare bans and IDENTIFY limits, and hosting shutdowns (Heroku free dynos, Glitch), plus a checklist and an invalid-request guard."
use-when: ["planning a Discord bot that must survive Discord API, policy and voice changes", "hardening a bot against token theft and malicious packages", "designing retries, reconnects and rate-limit handling so a bot doesn't get Cloudflare-banned", "deciding whether a bot should handle age or identity verification", "choosing hosting for a hobby or community bot", "writing an incident or migration plan for a bot with many servers"]
stack: [discord, discord.js, discord.py, nodejs, python]
level: intermediate
---

# Postmortems - Discord Bots and Platform Changes

> [!summary] TL;DR
> - **Discord changes the rules more often than it goes down.** The bot-killing events were rule changes with deadlines: privileged intents and verification (2020), **Message Content privileged on 2022-09-01**, a new **intent review at 10,000 users from 2026-06-10**, **Premium Apps price parity (2024-10-07)** and **DAVE end-to-end encrypted voice required from 2026-03-01**. Build on slash commands and components, request only the `Guilds` intent you need, and keep library versions current.
> - **The token is the bot.** Real incidents: the 2024 top.gg community supply-chain attack (malicious Python packages and a fake PyPI mirror stealing Discord tokens), many token-stealer packages on npm and PyPI, and tokens pushed to public GitHub repos. Use lockfiles, hash-pinned installs, secret scanning, and reset the token the moment it leaks.
> - **Don't collect what you can't protect.** Discord's own support vendor was breached in 2025 (Discord says about 70,000 government ID photos may have been exposed; the attackers claimed more). A bot that asks users for ID or selfie images is creating the same risk with fewer defences. Use Discord's own features or a specialist provider.
> - **Retry storms turn small failures into outages.** Discord's 2023-11-06 authentication outage was amplified by client retries; its 2026-03-25 voice outage cascaded from mass reconnects. For a bot: exponential backoff with jitter, respect `Retry-After`, and stop well before **10,000 invalid requests per 10 minutes** (Cloudflare ban) and **1,000 IDENTIFYs per 24 hours** (token reset).
> - **Free hosting ends.** Heroku removed free dynos on 2022-11-28; Glitch stopped hosting projects on 2025-07-08. Thousands of hobby bots lived there. Keep the bot in a Docker image you can move in an hour.

## Use this note when
- You are building or running a bot and want to know what has actually gone wrong for others.
- A Discord announcement just landed and you need to judge its impact.
- You are writing the security, hosting or retry design for a bot.

Read something else when:
- Building the bot → [[Discord Bots Build Guide]], [[Template - Discord Bot]], [[Template - discord.py Bot]].
- Scaling and limits in detail → [[Discord Bot Architecture and Scaling]] and [[Running a Large Sharded Discord Bot - Operations Runbook]].
- Security controls → [[Discord Bot Security, Permissions and Abuse Prevention]].
- General platform risk method (risk register, watch list) → [[Platform Risk - Surviving API, Policy and Store Changes]].
- General outages (Cloudflare, AWS, Roblox 2021) → [[Postmortems - Outages, Data Loss and Bad Deploys]]; npm/PyPI incidents beyond Discord → [[Postmortems - Supply Chain and Update Failures]].

## How an AI should use this note
- **Before designing a bot:** read Part A and the checklist; design for slash commands, minimal intents and current voice support.
- **Before adding a dependency:** read Part C; check the package name character by character and its publisher.
- **Before adding verification features:** read C4.
- **Cite carefully:** each entry says whether it rests on Discord's own post (strongest), the vault's checked notes, or news coverage, and what was confirmed on 2026-12-01.
- **Scale it down:** a 20-server bot doesn't need sharding plans, but it does need backoff, a safe token and portable hosting.

## Contents
- Part A — Platform rule changes (A1–A5)
- Part B — Legal and content (B1)
- Part C — Security and token theft (C1–C4)
- Part D — Outages and limits (D1–D5)
- Part E — Hosting and ecosystem (E1–E2)
- Patterns, checklist, code, worked examples

---

## Part A — Platform rule changes

### A1. Privileged intents and bot verification (2020)
- **Date:** Discord's 2020 rules (rolled out around October 2020; exact day from memory, **unverified**).
- **What happened:** the `GUILD_MEMBERS` and `GUILD_PRESENCES` gateway intents became **privileged**, and bots in **100 or more servers** had to complete **App Verification** (identity check through Stripe). An unverified bot **cannot join more than 100 servers**. Bots that relied on full member lists or presences had to justify them or redesign.
- **Effect:** growth stopped overnight for unverified bots at 100 servers; features like "member count by status" or offline-member scans broke for bots that weren't approved.
- **Lessons:**
  - Apply for verification at about **75 servers**, not at 100.
  - Design features to work without member lists: fetch a single member when needed, use interaction payloads, cache on demand.
- **Sources:** [[Discord Bots Build Guide]] ("Verification and privileged intents", checked 2026-11); the 100-server cap was **not reconfirmed** against a 2026 Discord page.

### A2. Message Content becomes a privileged intent (2022-09-01)
- **Date:** enforced for verified bots on **2022-09-01** (announced in 2021).
- **What happened:** bots without approval stopped receiving the text of messages (except DMs, mentions of the bot and a few other cases). **Prefix commands (`!ban`) stopped working** for any verified bot that hadn't moved to slash commands or been approved.
- **Effect:** a wave of rewrites to application commands; some bots (especially "read every message" features such as keyword auto-responders and some moderation filters) had to apply and explain their use or remove features.
- **Lessons:**
  - Slash commands, buttons, select menus and modals are the platform's preferred input; they don't need Message Content.
  - If a feature truly needs content (automod), isolate it so the rest of the bot works without the intent.
- **Sources:** dates as recorded in [[Platform Risk - Surviving API, Policy and Store Changes]] and [[Discord Bots Build Guide]]; Discord's 2021–2022 developer announcements (not re-fetched on 2026-12-01).

### A3. Privileged intent review moves to 10,000 users and becomes annual (2026-06-10)
- **Date:** **2026-06-10**.
- **What happened (per the vault's checked note):** the trigger for privileged intent review changed from "100+ servers" to **10,000+ unique users** who can access the app; apps above it get **90 days** to apply or change; review is **annual**; intent review is separate from App Verification.
- **Effect:** small-but-popular bots (few servers, big servers) now hit review; every approved bot must reapply each year.
- **Lessons:** put the **reapplication date in a calendar**; keep a written justification per intent with screenshots of the feature; make intent-dependent features degrade gracefully if access lapses.
- **Sources:** [[Discord Bots Build Guide]] (checked 2026-11, including a third-party summary marked as such).

### A4. Premium Apps price parity rule (2024-10-07)
- **Date:** Monetization Requirements effective **2024-10-07**.
- **What happened:** if a bot sells features that Discord's Premium Apps can support, those features must also be purchasable through Premium Apps at a price **no higher** than elsewhere. Patreon-role or own-site Stripe checkouts can run alongside, not instead or cheaper.
- **Effect:** bots that sold only through Patreon or their own dashboards had to add Discord SKUs and entitlement checks or change pricing.
- **Lessons:** design premium as **entitlements in your own database**, fed by several sources (Discord entitlements, your Stripe webhooks), so adding or removing a channel is configuration, not a rewrite. See [[Discord Bot Monetisation and Growth]].
- **Sources:** [[Discord Bots Build Guide]] "Monetise" section (checked 2026-11-30).

### A5. DAVE end-to-end encrypted voice required (2026-03-01)
- **Date:** announced **2025-09-02**; non-E2EE voice removed **2026-03-01**.
- **What happened:** voice connections must speak the **DAVE** protocol (MLS-based E2EE). Bots on older voice libraries could no longer join voice channels.
- **Versions that work (checked in the vault on 2026-12-01):** `@discordjs/voice` 0.19.x with `@snazzah/davey` (Node 22.12+), discord.py 2.7.0+ with the `voice` extra, Lavalink 4.2.0+ with a DAVE-aware client (lavalink-client 2.9.7+).
- **Effect:** music, TTS and recording bots that hadn't upgraded went silent on 2026-03-01; Lavalink-based bots needed both server and client updates and a voice-state change (`channelId` required).
- **Lessons:** subscribe to the library's releases and Discord's changelog; for anything with a hard deadline, **upgrade a month early** and test in a real voice channel.
- **Sources:** [[Discord Music and Voice Bots - DAVE, Lavalink and Licensing]] (Lavalink and lavalink-client release pages checked there).

## Part B — Legal and content

### B1. Rythm and Groovy shut down (2021)
- **Date:** 2021 (Groovy in late August, Rythm in mid-September; exact days from memory, **unverified**).
- **What happened:** the two largest music bots, used on millions of servers, closed after cease-and-desist letters from Google/YouTube. Their core feature (streaming YouTube audio into voice) broke YouTube's terms.
- **Effect:** clones appeared and also faced takedowns; music bots shifted to licensed sources or closed. Rythm later returned as a licensed listening product.
- **Lessons:**
  - **The legal model is part of the architecture.** A bot whose main feature depends on breaking another platform's terms has a shutdown date, just not a known one.
  - Legal audio sources: your own files, properly licensed libraries, radio with permission, TTS with a licence that allows it ([[Voice-Over and TTS Licensing]], [[Sound Effects and Music Sources and Licences]]).
- **Sources:** [[Discord Music and Voice Bots - DAVE, Lavalink and Licensing]] (which marks its 2021 sources as from memory).

## Part C — Security and token theft

### C1. top.gg community supply-chain attack (2024)
- **Date:** reported **March 2024**; the campaign's first malicious PyPI uploads date back to **November 2022** (per coverage).
- **What happened (per Checkmarx's research as reported by BleepingComputer and The Hacker News):** attackers targeted the top.gg Discord bot community. They hijacked contributor GitHub accounts, pushed commits that pointed projects at a **typosquatted PyPI mirror** (a fake domain resembling the official one) and published malicious packages. The malware stole **Discord tokens**, browser data, crypto-wallet files and Telegram sessions.
- **Lessons:**
  - Check `requirements.txt`, `pyproject.toml` and lockfiles for **index URLs** (`--index-url`, `--extra-index-url`) and unexpected hosts in every PR.
  - Use **hash-pinned** installs (`uv lock`, `pip install --require-hashes`) and review dependency diffs.
  - Protect maintainer accounts with phishing-resistant 2FA; require reviews on the default branch.
- **Sources:** BleepingComputer "Hackers poison source code from largest Discord bot platform" and The Hacker News (2024-03), as found by search on 2026-12-01; the original Checkmarx post was **not fetched**.

### C2. Token-stealer packages on npm and PyPI (2021 onward)
- **What happened:** recurring campaigns publish packages that look like Discord helpers or typos of popular names. Examples documented by security firms: a PyPI package named **`discrod`** posing as a Discord wrapper (Checkmarx), a follow-up that spread itself to victims' Discord friends, **17 npm packages** reported by JFrog with Discord-token collection in several, `personal-colorss` (a typo of `colors`) that ran a hidden Python token stealer (Mend, 2022), and PyPI packages that stole both **Roblox account cookies and Discord tokens** (Sonatype). Game communities are targeted because one machine often holds both.
- **Lessons:**
  - Install only the official library names (`discord.js`, `discord.py`, `@discordjs/*`), copied from the official docs, never typed from memory in a hurry.
  - Run installs in CI with lockfiles; block new dependencies without review.
  - Bots shouldn't run on a developer's personal machine that also holds their own Discord session.
- **Sources:** JFrog blog "Malicious npm Packages Are After Your Discord Tokens – 17 New Packages Disclosed", Mend blog on `personal-colorss`, Checkmarx coverage of `discrod` (all via search results on 2026-12-01; dates from the posts as summarised, **not re-read in full**).

### C3. Bot tokens pushed to public GitHub
- **What happens:** a bot token is committed in `config.json` or `.env`. GitHub secret scanning reports supported partner tokens found in **public** repos to the provider, who may revoke them; community tests report that Discord resets leaked bot tokens and notifies the owner, but results vary. Scraper bots look for tokens within minutes, so the window can be enough to nuke servers the bot moderates.
- **Lessons:**
  - Never rely on auto-reset; **reset the token yourself** in the Developer Portal immediately, then rewrite history only after the reset.
  - `.env` in `.gitignore` from the first commit; a pre-commit secret scan (config below); push protection on.
  - Give the bot only the permissions it needs, so a stolen token can do less.
- **Sources:** GitHub Docs "Remediating a leaked secret" (partner reporting for public repos); community gists describing Discord's behaviour (treated as **unverified**).

### C4. Discord's support vendor breach and ID photos (2025)
- **Date:** breach **2025-09-20**, disclosed by Discord **2025-10-03**, update published 2025-10-09.
- **What happened (Discord's update):** an unauthorised party compromised a third-party customer service provider to extort a ransom. Discord estimated about **70,000 users may have had government-ID photos exposed** (from age-related appeals), plus names, usernames, emails and support messages of users who had contacted Support or Trust & Safety. The attackers claimed far larger numbers; reports named the vendor as 5CA, which denied handling Discord's IDs and pointed to possible human error.
- **Lessons for bot builders:**
  - **Never ask users to upload ID or face images to a bot.** You would hold the most sensitive data with the least security. If a server needs age gating, use Discord's own age features and server settings.
  - Support tooling is part of your attack surface: ticket transcripts, modmail threads and dashboards store personal data; set retention and access controls ([[Discord Ticket and Support System Build]]).
  - UK, EU and US rules all treat ID documents as high-risk personal data ([[GDPR and Data Protection for Small Apps]]).
- **Sources:** Discord press release "Update on a Security Incident Involving Third-Party Customer Service"; TechCrunch and The Register (2025-10-09), via search on 2026-12-01.

## Part D — Outages and limits

### D1. Discord load shedding turns off slash-command parts (January 2022)
- **Date:** late January 2022 (coverage dated 2022-01-27; exact time **unverified**).
- **What happened (TechCrunch and IT Security Guru coverage):** during an API and database incident, Discord reduced load by **turning down parts of its slash command system**, so many servers couldn't use bots.
- **Lessons:** your bot can be healthy while Discord degrades its features; show a status link in `/help`, and don't spam users with error retries. Monitor `discordstatus.com` and announce in your support server.
- **Sources:** news coverage found by search on 2026-12-01; no Discord root-cause post found.

### D2. Discord authentication outage and retry storm (2023-11-06)
- **Date:** **2023-11-06**, about **50 minutes** (10:52–11:43 PST). Discord's postmortem published 2023-11-15.
- **What happened:** during an OS upgrade of the ScyllaDB authentication cluster, one zone was offline while a node in another zone had a degraded NVMe SSD; the cluster overloaded. **Application retries on server errors created a retry storm.** Availability fell to about 25%; turning off typing events and read receipts restored service for about half of users.
- **Fixes:** doubled the cluster size, rebuilt the bad node, planned disk-degradation detection and automated upgrade checks (including cache hit rate).
- **Lessons for bots:**
  - Retries need **exponential backoff with jitter and a cap**; your bot is one of thousands of clients that could amplify an outage.
  - Shedding non-essential features (typing indicators, presence updates, status rotations) is a valid emergency lever in your own bot too.
- **Sources:** Discord blog "Authentication outage" (fetched 2026-12-01).

### D3. Discord voice outage from a scale-down (2026-03-25)
- **Date:** **2026-03-25**, voice and video degraded **12:13–15:30 PDT**; most calls stuck on "Awaiting Endpoint".
- **What happened (Discord's write-up):** a routine change to the session-management service reduced pod count; Kubernetes terminated half the pods in one zone before processes were handed off, ending about **17% of sessions** ungracefully. Mass reconnects exceeded a session-start rate limit that hadn't been retuned, gateway nodes ran out of memory, and Elixir supervisor mailboxes in voice "syncers" backed up, which also blocked service-discovery refreshes. Restarts gave only brief relief until spawn rates were limited and capacity doubled.
- **Fixes:** an admission webhook blocks scale-downs until handoff, supervisors partitioned, upstream rate limits retuned with load shedding, mailbox monitoring, and a longer-term multi-region A/V control plane.
- **Lessons for bots:**
  - After a Discord-wide disconnect, **thousands of bots reconnect at once**. Libraries queue IDENTIFYs by `max_concurrency`; don't add your own tight reconnect loop on top.
  - Voice bots should treat "can't connect" as a normal state: back off, tell the user, retry later.
  - Graceful shutdown matters for your own deploys: drain shards and voice sessions before killing a process.
- **Sources:** Discord blog "Behind the scenes of the 3/25/26 voice outage" (fetched 2026-12-01); InfoQ coverage (2026-05).

### D4. Cloudflare bans from invalid requests (recurring pattern)
- **What happens:** Discord temporarily bans an IP that makes **10,000 invalid requests (401, 403, 429) in 10 minutes**. Common causes: a loop that retries a 403 (missing permission) forever, posting to a deleted channel on every event, ignoring 429 `Retry-After`, or many bots sharing one IP on a cheap host (one bad neighbour bans everyone).
- **Lessons:** treat 401/403 as **permanent** for that resource (disable the feature for that guild and tell an admin), honour 429s, and count invalid responses (code below). Prefer a dedicated IP for large bots.
- **Sources:** [[Discord Bot Architecture and Scaling]] (limits checked against docs 2026-11-30).

### D5. IDENTIFY limit and token reset (recurring pattern)
- **What happens:** a bot in a crash loop reconnects to the gateway every few seconds. Past **1,000 IDENTIFYs in 24 hours**, Discord **resets the token**, and the bot is offline until the owner logs in and updates it.
- **Lessons:** process supervisors need **restart backoff** (systemd `RestartSec` with `StartLimitBurst`, Docker restart delays, PM2 `exp_backoff_restart_delay`); log the crash reason before restarting; alert after N restarts.
- **Sources:** [[Discord Bot Architecture and Scaling]].

## Part E — Hosting and ecosystem

### E1. Heroku removes free dynos (2022-11-28)
- **What happened:** Heroku ended free dynos and free Postgres on **2022-11-28**. A large share of tutorial bots (and Modmail's one-click deploy, still visible as `app.json`/`Procfile` in its repo) ran there.
- **Lessons:** a bot is a long-running process; budget a few dollars a month for a VPS or container host, or use an interaction-only HTTP bot on a serverless platform ([[Deploying Backends Docker PaaS and VPS]]).
- **Sources:** [[Platform Risk - Surviving API, Policy and Store Changes]].

### E2. Glitch stops hosting projects (2025-07-08)
- **What happened:** Glitch announced on 2025-05-22 that it would stop hosting projects and close user profiles on **2025-07-08**; dashboards stayed for downloads and redirects for a while longer. Glitch had been a popular free home for small Discord bots kept awake by uptime pingers.
- **Lessons:** any "free, always-on" host that tolerates keep-alive pings is subsidising you and will change; keep code in Git and a Dockerfile so moving takes an hour.
- **Sources:** Glitch blog "Important Changes are Coming to Glitch" and The Register (2025-05-23), via search on 2026-12-01.

---

## Patterns across all of these

| Pattern | Incidents | Guard |
|---|---|---|
| Rule change with a deadline | A1–A5 | Watch Discord's changelog weekly; calendar deadlines; upgrade a month early |
| Single feature depends on breaking someone's terms | B1 | Pick legal sources; plan the product without it |
| Token is the crown jewel | C1–C3, D5 | Secret store, minimal permissions, lockfiles, fast reset runbook |
| Collecting sensitive data you don't need | C4 | Don't collect ID images; retention limits on transcripts |
| Retry and reconnect amplification | D2–D5 | Backoff with jitter, honour `Retry-After`, crash-loop backoff |
| Free hosting disappears | E1, E2 | Containerise, keep infrastructure portable |

## Checklist distilled from these incidents
- [ ] Commands are slash commands/components; Message Content not requested unless a feature needs it (A2).
- [ ] Only the intents in use are enabled; a written justification exists for each privileged intent; the annual review date is in a calendar (A3).
- [ ] App Verification started at 75 servers (A1).
- [ ] Premium is an entitlement table fed by Discord entitlements and any other channel, with price parity (A4).
- [ ] Voice library supports DAVE; voice is tested in a real channel after each upgrade (A5).
- [ ] No feature depends on streaming content you don't have rights to (B1).
- [ ] Dependencies installed from lockfiles with hashes; no unknown index URLs; new dependencies reviewed (C1, C2).
- [ ] Token in a secret store or env; `.env` ignored; pre-commit and push-protection secret scanning on; reset runbook written (C3).
- [ ] The bot never asks for ID or face images; transcripts and modmail have retention limits (C4).
- [ ] REST retries use exponential backoff with jitter and honour `Retry-After`; 401/403 disable the action for that guild (D2, D4).
- [ ] Invalid-request counter alerts well below 10,000 per 10 minutes (D4).
- [ ] Process manager has restart backoff and alerts on crash loops (D5).
- [ ] Bot runs from a Docker image or equivalent and can move host in under an hour (E1, E2).
- [ ] `/help` links to a status page or support server; incidents are announced there ([[Incident Management for Solo Products - Severity, Status Updates and Postmortems]]).

## Code: invalid-request guard for an HTTP-only bot (TypeScript)

Not run — check before use. Node 22+, uses global `fetch`. For gateway bots on discord.js or discord.py, the library already handles 429 buckets; use this pattern for **your own** extra REST calls or an interaction-only bot on Workers/Hono ([[Template - Cloudflare Workers API with Hono]]). Never log the token.

```ts
// src/discordRest.ts
const API = "https://discord.com/api/v10";
const WINDOW_MS = 10 * 60 * 1000;
const SOFT_LIMIT = 2_000; // alert and pause far below Discord's 10,000 per 10 min

type Failure = { at: number; status: number };
const failures: Failure[] = [];
const blockedRoutes = new Map<string, number>(); // route key -> blocked until (ms)
let pausedUntil = 0;

function recordInvalid(status: number) {
  const now = Date.now();
  failures.push({ at: now, status });
  while (failures.length && failures[0].at < now - WINDOW_MS) failures.shift();
  if (failures.length >= SOFT_LIMIT) {
    pausedUntil = now + 60_000; // stop all non-essential REST for a minute
    console.error(`[discord-rest] ${failures.length} invalid responses in 10 min; pausing`);
  }
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export class PermanentDiscordError extends Error {
  constructor(public status: number, public route: string, public body: unknown) {
    super(`Discord ${status} on ${route}`);
  }
}

/**
 * routeKey groups requests that fail for the same reason, e.g. "POST channels/123/messages".
 * 401/403/404 are treated as permanent for that route for 1 hour so loops can't hammer it.
 */
export async function discordRequest(
  method: string,
  path: string,
  token: string,
  body?: unknown,
  opts: { routeKey?: string; maxRetries?: number; essential?: boolean } = {},
): Promise<unknown> {
  const routeKey = opts.routeKey ?? `${method} ${path}`; // exact path: block only the resource that failed
  const maxRetries = opts.maxRetries ?? 4;

  const blocked = blockedRoutes.get(routeKey);
  if (blocked && blocked > Date.now()) throw new PermanentDiscordError(403, routeKey, "route blocked locally");
  if (!opts.essential && pausedUntil > Date.now()) throw new Error("discord-rest paused after invalid-request spike");

  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`${API}/${path}`, {
      method,
      headers: {
        Authorization: `Bot ${token}`,
        "Content-Type": "application/json",
        "User-Agent": "DiscordBot (https://example.com, 1.0.0)",
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });

    if (res.ok) return res.status === 204 ? null : res.json();

    const data = await res.json().catch(() => null);

    if (res.status === 429) {
      recordInvalid(429);
      const retryAfterSec = Number((data as { retry_after?: number } | null)?.retry_after ?? res.headers.get("retry-after") ?? 1);
      const global = (data as { global?: boolean } | null)?.global === true;
      if (attempt >= maxRetries) throw new Error(`rate limited on ${routeKey} after ${attempt} retries`);
      if (global) pausedUntil = Date.now() + retryAfterSec * 1000;
      await sleep(retryAfterSec * 1000 + Math.random() * 250);
      continue;
    }

    if (res.status === 401 || res.status === 403 || res.status === 404) {
      if (res.status !== 404) recordInvalid(res.status);
      blockedRoutes.set(routeKey, Date.now() + 60 * 60 * 1000);
      throw new PermanentDiscordError(res.status, routeKey, data); // caller tells a guild admin, disables the feature
    }

    if (res.status >= 500 && attempt < maxRetries) {
      const backoff = Math.min(30_000, 500 * 2 ** attempt);
      await sleep(backoff / 2 + Math.random() * (backoff / 2)); // jittered exponential backoff
      continue;
    }

    throw new Error(`Discord ${res.status} on ${routeKey}: ${JSON.stringify(data)?.slice(0, 300)}`);
  }
}

export function invalidRequestCount() {
  const cutoff = Date.now() - WINDOW_MS;
  return failures.filter((f) => f.at >= cutoff).length;
}
```

Expose `invalidRequestCount()` as a metric and alert at a few hundred, not at 2,000. On a `PermanentDiscordError` with 403 for a log channel, mark the guild's logging as disabled and tell an admin once, not on every event.

### Secret scanning before commit

Not run — check before use. `gitleaks` ships a generic rule set; this extra rule targets Discord bot tokens (three dot-separated base64url parts). Patterns change; treat it as a backstop to GitHub push protection.

```toml
# .gitleaks.toml
[extend]
useDefault = true

[[rules]]
id = "discord-bot-token"
description = "Discord bot token"
regex = '''[MNO][A-Za-z\d_-]{23,25}\.[A-Za-z\d_-]{6}\.[A-Za-z\d_-]{27,38}'''
keywords = ["discord", "token", "bot"]
```

```yaml
# .pre-commit-config.yaml (excerpt)
repos:
  - repo: https://github.com/gitleaks/gitleaks
    rev: v8.24.2   # pin to a release you've checked
    hooks:
      - id: gitleaks
```

The `rev` value is an example; pick the current release from the gitleaks releases page.

## Worked example: hardening a 1,200-server levelling bot after a near miss
**Situation:** a discord.js levelling bot ([[Discord Levelling, XP and Leaderboards Build]]) crash-looped overnight after a bad deploy and logged 900 IDENTIFYs; the owner saw it at breakfast.

1. **Crash-loop guard (D5):** systemd unit gets `Restart=on-failure`, `RestartSec=30`, `StartLimitIntervalSec=3600`, `StartLimitBurst=10`; an alert fires on the fifth restart.
2. **Deploy safety:** new versions start on a canary shard set first ([[Running a Large Sharded Discord Bot - Operations Runbook]]); rollback is one command.
3. **Invalid requests (D4):** level-up announcements to deleted channels were returning 404/403 thousands of times a day; the guard above blocks the route and disables announcements for that guild with a one-time admin DM.
4. **Intents (A2, A3):** the bot only needs message *events* for XP, not content. Message Content removed; XP still works from `messageCreate` metadata.
5. **Token (C3):** token moved from `.env` on the server to the host's secret manager; reset runbook added to `docs/runbook.md`.
6. **Postmortem:** a short public note in the support server, using the format in [[Incident Management for Solo Products - Severity, Status Updates and Postmortems]].

## Second worked example: a Roblox game's community bot with verification
**Situation:** a Roblox studio wants a bot that links Discord accounts to Roblox accounts and gates channels by in-game rank ([[Building a Roblox Community - Groups, Discord and Update Cadence]]). Someone suggests "upload a photo ID to prove age for the 18+ channel".

1. **No ID uploads (C4):** the bot never handles ID images. Age-restricted channels use Discord's own age-restricted channel setting.
2. **Account linking:** OAuth with Roblox's official OAuth 2.0 flow, storing only the Roblox user ID and rank; no passwords, no cookies (Roblox account cookies are what token stealers target, per C2's Sonatype research on combined Roblox-cookie and Discord-token stealers).
3. **Dependencies (C1, C2):** Python bot with `uv.lock`; CI fails if `pyproject.toml` gains an `index-url`.
4. **Hosting (E1, E2):** container on a small VPS; the Studio's game backend and the bot share no credentials.
5. **Rule changes (A3):** the bot needs Server Members intent for role syncing; the studio documents why and sets a calendar reminder for annual review once it passes 10,000 users.

## Common AI mistakes when building bots

| Mistake | Fix |
|---|---|
| Generating prefix commands that read `message.content` | Slash commands and components; Message Content only with a reason (A2) |
| Enabling all intents "to be safe" | Enable only what features use; privileged intents need review (A1, A3) |
| `while (true) { try { send() } catch { /* retry */ } }` | Backoff with jitter, cap retries, treat 403 as permanent (D2, D4) |
| `Restart=always` with no delay | Restart backoff; IDENTIFY limit resets the token (D5) |
| Putting the token in `config.json` committed to Git | Env/secret store, `.gitignore`, secret scanning (C3) |
| Adding a package because its name looks right | Copy names from official docs; check publisher and download history (C1, C2) |
| Building "verify age by uploading ID" | Don't; use platform features (C4) |
| Recommending free always-on hosts | Assume they end; containerise (E1, E2) |
| Using `@discordjs/voice` < 0.19 or discord.py < 2.7 for voice | DAVE required since 2026-03-01 (A5) |

## FAQ
**What's the single most common cause of a bot dying?** In practice: losing the token (leak, crash-loop reset) or a platform rule change the owner missed. Outages on Discord's side are rarer and out of your control.

**Does Discord auto-reset leaked tokens?** GitHub reports supported secrets in public repos to providers, and community reports say Discord resets bot tokens and notifies owners, but don't rely on it. Reset manually.

**How do I know about rule changes in time?** Discord's developer changelog, the Discord Developers server's announcements, and your library's release notes. Put a 15-minute weekly check in your calendar ([[Platform Risk - Surviving API, Policy and Store Changes]]).

**Is it safe to host many small bots on one IP?** It increases Cloudflare-ban risk: one bot's invalid requests count against the shared IP. Isolate busy bots.

**Should my bot do age verification?** No. Use Discord's age-restricted channels and server settings. Holding ID images is the risk C4 shows.

## Pitfalls
- **Reading only Discord status pages.** Many bot-breaking changes are policy pages and changelog entries, not incidents.
- **Assuming the library protects you from everything.** discord.js and discord.py handle 429s; they don't stop your code from retrying 403s forever.
- **Copying old tutorials.** Pre-2022 tutorials are prefix-command and Heroku based; pre-2026 voice tutorials lack DAVE.
- **Bot owner's personal account as the app owner.** If that account is lost, the bot is lost. Move apps to a **Team** with 2FA on all members.

## Unverified / changes fast
- Exact dates for A1 (2020) and B1 (2021 shutdown days) are from memory.
- The 100-server cap in A1 was not reconfirmed on a 2026 Discord page.
- The top.gg incident details come from news coverage of Checkmarx research; the original report was not read.
- Discord's behaviour on leaked tokens (auto-reset, system DM) is from community reports.
- Attacker claims in C4 (millions of IDs) are disputed; Discord's estimate is about 70,000.
- Gitleaks regex for Discord tokens is approximate; token formats can change.
- Limits (10,000 invalid requests per 10 minutes, 1,000 IDENTIFYs per 24 hours) were checked in the vault on 2026-11-30; re-check Discord's rate-limit docs before relying on exact numbers.

## Real-world references
- [[Discord Bot Teardowns - What the Top Bots Do Right]] — how large bots recovered from Message Content and music shutdowns.
- [[Reference Repos - Complete Discord Bots]] — bots that lived through these changes (Modmail's Heroku-era files, archived music bots).
- [[Postmortems - Supply Chain and Update Failures]] — the wider npm/PyPI attack pattern.
- [[Postmortems - Platform Shutdowns, API Pricing and Bill Shocks]] — Heroku, Glitch and other hosting ends in a wider context.

## Sources
- Discord blog, "Authentication outage" (incident 2023-11-06, published 2023-11-15) — fetched 2026-12-01; confirmed timings, root cause, retry storm and fixes.
- Discord blog, "Behind the scenes of the 3/25/26 voice outage" — fetched 2026-12-01; confirmed timings, 17% of sessions, cascade and follow-ups. InfoQ coverage 2026-05 (search result).
- Discord press release, "Update on a Security Incident Involving Third-Party Customer Service"; TechCrunch and The Register 2025-10-09; NBC News — via search 2026-12-01; confirmed ~70,000 ID photos estimate, 2025-09-20 breach, 2025-10-03 disclosure, vendor denial.
- BleepingComputer "Hackers poison source code from largest Discord bot platform"; The Hacker News 2024-03 — via search 2026-12-01.
- JFrog "Malicious npm Packages Are After Your Discord Tokens – 17 New Packages Disclosed"; Mend on `personal-colorss`; Checkmarx on `discrod`; Sonatype "Malicious Roblox Cookie and Discord Token Stealers Hit PyPI Repository" — via search 2026-12-01.
- GitHub Docs, "Remediating a leaked secret" — via search 2026-12-01 (partner reporting for public repositories).
- TechCrunch and IT Security Guru on the January 2022 outage — via search 2026-12-01.
- Glitch blog and The Register 2025-05-23 — via search 2026-12-01; confirmed 2025-07-08 hosting end.
- Vault notes checked earlier: [[Discord Bots Build Guide]] (intents, verification, Premium Apps; 2026-11), [[Discord Bot Architecture and Scaling]] (limits; 2026-11-30), [[Discord Music and Voice Bots - DAVE, Lavalink and Licensing]] (DAVE dates and versions; 2026-12-01), [[Platform Risk - Surviving API, Policy and Store Changes]] (Message Content and Heroku dates).

## Related
- [[Discord Bots Build Guide]] · [[Discord Bot Architecture and Scaling]] · [[Discord Bot Security, Permissions and Abuse Prevention]] · [[Running a Large Sharded Discord Bot - Operations Runbook]]
- [[Discord Music and Voice Bots - DAVE, Lavalink and Licensing]] · [[Discord Bot Monetisation and Growth]] · [[Testing Discord Bots]]
- [[Platform Risk - Surviving API, Policy and Store Changes]] · [[Postmortems - Outages, Data Loss and Bad Deploys]] · [[Postmortems - Supply Chain and Update Failures]] · [[Reference Library MOC]]
