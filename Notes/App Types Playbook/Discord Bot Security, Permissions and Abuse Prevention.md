---
created: 2026-11-30
updated: 2026-12-01
tags: [software, app-types, discord, security, privacy, gdpr, moderation]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "Security engineering for Discord bots: token handling, the permission model and minimal invite permissions per feature, role-hierarchy checks, Ed25519 verification for HTTP bots, input validation, anti-raid and anti-nuke patterns, economy exploit prevention, cooldowns, GDPR/UK GDPR/CCPA data rights side by side, and the Developer Policy points that get bots banned (checked 2026-11-30)."
use-when: ["deciding which permissions a bot should ask for on invite", "writing moderation commands that must respect role hierarchy", "verifying HTTP interaction requests", "protecting a server from raids, nukes or a compromised mod", "stopping economy or levelling exploits", "writing a bot privacy policy and handling deletion requests"]
stack: [discordjs, typescript, nodejs, postgres, redis]
level: advanced
verified: 2026-11-30
---

# Discord Bot Security, Permissions and Abuse Prevention

> [!summary] TL;DR
> - **The token is the bot.** Env var or secret store only; reset on any leak; never let a crash loop exceed **1,000 IDENTIFYs/24 h** (Discord resets the token). Separate tokens for dev and prod apps.
> - **Ask for the fewest permissions** that the features need; **never Administrator**. Interaction replies need no channel permissions at all. Compute the invite integer from a per-feature table (below).
> - **Check twice:** `default_member_permissions` hides commands, but server admins can override it, so re-check `memberPermissions` and **role hierarchy** in code for every privileged action (actor vs target, bot vs target, owner exempt).
> - **HTTP bots verify every request** with Ed25519 over `timestamp + raw body`; reply `401` on failure. Discord sends deliberately bad signatures and **removes your endpoint** if you accept them.
> - **Never trust input:** `allowedMentions: { parse: [] }` by default, validate lengths and IDs, re-check the DB allow-list behind every customId, don't eval regexes from users.
> - **Abuse:** native AutoMod first; raid detection on join velocity + account age; anti-nuke by watching the audit log for bursts of destructive actions; atomic SQL for money; account-age gates and idempotency refs for economies.
> - **Privacy:** store the minimum, publish a privacy policy URL in the portal, delete data when removed from a server, honour access/deletion requests (GDPR/UK GDPR: 1 month; CCPA: 45 days). Developer Policy bans selling API data, scraping, unsolicited DMs and using data beyond the stated purpose.

## Use this note when
- You're about to ship moderation, roles, economy or a dashboard.
- You're writing the invite link or the privacy policy.
- A server got raided/nuked and you want the bot to help next time.

Read instead: architecture and scaling → [[Discord Bot Architecture and Scaling]]; the full worked build → [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]]; first bot and intent rules → [[Discord Bots Build Guide]]. General web/API hardening → [[API Security Hardening Checklist]], [[Web Security - OWASP Top 10 2025, CSP and Headers]].

Part of [[App Types Playbook MOC]].

---

## 1. Threat model in one table

| Threat | Example | Main defence |
|---|---|---|
| Token theft | Token in a public repo, a pasted screenshot, a malicious npm package reading `.env` | Secret storage, scanning, minimal permissions limit the blast radius, rotate |
| Privilege escalation through the bot | Mod creates a button-role panel for the Admin role; user runs `/ban` on a higher mod | Hierarchy + dangerous-permission checks in code |
| Spoofed HTTP interactions | Attacker POSTs fake "admin ran /config" | Ed25519 verification |
| Injection | `@everyone` in a welcome template; markdown links; SQL; ReDoS | allowedMentions, parameterised SQL, length limits, no user regex |
| Raids | 200 fresh accounts join and spam | AutoMod, join-velocity lockdown, verification level |
| Nukes | A compromised mod deletes channels and bans everyone | Least privilege, audit-log burst detection, auto-strip roles (optional) |
| Economy abuse | Alt accounts, double-claim races, negative transfers, integer overflow | Atomic SQL, validation, account-age gates, ledger |
| Spam via the bot | Users make the bot mass-ping or DM people | Cooldowns, no mass DMs, allowedMentions |
| Dashboard attacks | CSRF, IDOR on guild IDs, session theft, open redirect | OAuth `state`, CSRF tokens, per-request authorisation, HttpOnly cookies |
| Supply chain | Typosquatted package, compromised dependency | Lockfile, install-script approval, few deps, Dependabot ([[Secure Auto-Update and Supply-Chain Safety]]) |
| Policy violations | Selling data, self-bots, scraping | Read the Developer Policy; don't |

---

## 2. Token and secret safety

| Secret | Where it lives | If it leaks |
|---|---|---|
| Bot token | Host secret store / env var; `.env` locally, git-ignored | **Reset in the portal immediately**, redeploy, check audit logs of servers for actions you didn't do |
| Client secret (OAuth dashboard) | Server-side only | Reset; invalidate dashboard sessions |
| Public key (HTTP verify) | Not secret | — |
| Webhook URLs | Treat as secrets (anyone with the URL can post as it) | Delete and recreate the webhook |
| Database URL, Redis password | Secret store | Rotate credentials |

Practices:
- **Separate applications for dev and prod.** A dev token on a laptop should never reach production servers.
- **Never log** tokens, the `Authorization` header, full interaction payloads (they contain user data), or OAuth access tokens. Configure the logger to redact keys named `token`, `authorization`, `secret`.
- **Don't store OAuth access tokens** if you only need them once at login (the walkthrough dashboard reads the user's guild list and drops the token). If you must store them (refresh, role connections), encrypt at rest.
- **Secret scanning:** GitHub's secret scanning recognises Discord bot tokens and reports them to Discord, which may reset them (**unverified** current behaviour); don't rely on it.
- **Containers:** pass secrets as env/secret files, not build args (build args end up in image history). Run as a non-root user.
- **Crash loops reset tokens:** more than 1,000 IDENTIFYs in 24 hours terminates all sessions and resets the token (gateway docs). Add restart backoff.
- **Supply chain:** commit the lockfile, use `npm ci`/`pnpm install --frozen-lockfile`. npm 11.20 (seen 2026-11-30) **blocks dependency install scripts by default** and records approvals in `package.json` under `allowScripts` (`npm install-scripts approve esbuild`); pnpm 11+ does the same with `allowBuilds`. Only approve packages you expect (esbuild for tsx/vitest, native DB drivers).

---

## 3. The permission model

### How Discord computes a member's permissions in a channel
1. **Base** = `@everyone` role permissions OR every role the member has.
2. If base has **Administrator** → all permissions (overwrites ignored). Owner always has everything.
3. Apply channel overwrites in order: `@everyone` overwrite (deny, then allow) → all the member's role overwrites combined (deny, then allow) → the member-specific overwrite (deny, then allow).
4. **Implicit rules:** without `VIEW_CHANNEL`, every other channel permission is effectively off; without `SEND_MESSAGES`, mention/attach/embed permissions don't matter there. **Timed-out** members lose everything except `VIEW_CHANNEL` and `READ_MESSAGE_HISTORY`.

discord.js does this for you: `channel.permissionsFor(member)`; interactions carry `app_permissions` (the bot's permissions where the interaction happened) and `member.permissions`. Since 2026-10-30 Discord also has REST endpoints that return computed permissions for a member or role in a guild or channel, useful for dashboards.

### Role hierarchy rules (enforced by Discord, mirror them in code)
- A member (or bot) can only **manage roles below its highest role**, and only grant permissions it has itself.
- Kick, ban, timeout, nickname changes: only on members whose **highest role is lower** than the actor's.
- The **owner** can't be moderated and bypasses hierarchy.
- **Administrator doesn't bypass hierarchy**. Members with Administrator **can't be timed out**.
- The bot's own role position matters: a bot role at the bottom can't do anything useful.

Discord will reject the API call anyway, but checking first gives a clear message **and** avoids 403s that count toward the invalid-request ban (10,000 per 10 min per IP).

### Code: hierarchy check (unit-tested in the walkthrough)

Type-checked and unit-tested (Vitest, 2026-11-30) as part of [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]].
```ts
export interface HierarchyInput {
  actorId: string; targetId: string; ownerId: string; botId: string;
  actorTop: number; targetTop: number; botTop: number; // highest role positions (0 if not a member)
}

export function checkHierarchy(h: HierarchyInput): string | null {
  if (h.targetId === h.actorId) return "You can't moderate yourself.";
  if (h.targetId === h.botId) return "I can't moderate myself.";
  if (h.targetId === h.ownerId) return "The server owner can't be moderated.";
  if (h.actorId !== h.ownerId && h.actorTop <= h.targetTop) {
    return "Their highest role is the same as or above yours.";
  }
  if (h.botTop <= h.targetTop) return "Their highest role is the same as or above mine. Move my role higher.";
  return null;
}
```
Call it with `interaction.member.roles.highest.position`, `target?.roles.highest.position ?? 0`, `guild.members.me.roles.highest.position`.

### `default_member_permissions` is a default, not a lock
- Set it on every admin/mod command (`.setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)`; `"0"` = admins only by default).
- Server admins can change who sees a command in **Server Settings → Integrations**. So always re-check `interaction.memberPermissions.has(...)` in the handler for anything destructive.
- `setContexts(InteractionContextType.Guild)` keeps server commands out of DMs (`dm_permission` is deprecated).

---

## 4. Minimal invite permissions

Interaction responses (reply, defer, follow-up, edit original) go through the interaction webhook and **need no channel permissions**. Only ask for permissions for things the bot does *on its own*.

| Feature | Permissions | Bit |
|---|---|---|
| Slash commands that only reply | none | — |
| Post in a channel unprompted (welcome, logs, level-ups, feeds) | View Channel, Send Messages, (Embed Links if embeds), (Attach Files) | `1<<10`, `1<<11`, `1<<14`, `1<<15` |
| Read history (purge, context) | Read Message History | `1<<16` |
| Delete others' messages, purge | Manage Messages | `1<<13` |
| Pin messages (since 2026-02-23) | **Pin Messages** (Manage Messages no longer enough) | `1<<51` |
| Timeout | Moderate Members | `1<<40` |
| Kick / Ban | Kick Members / Ban Members | `1<<1` / `1<<2` |
| Self-assign or reward roles | Manage Roles (+ bot role above the roles) | `1<<28` |
| Create ticket/temp channels | Manage Channels (and every permission you put in its overwrites) | `1<<4` |
| Manage AutoMod rules | Manage Server | `1<<5` |
| Read the audit log (logging, anti-nuke) | View Audit Log | `1<<7` |
| Create emoji/stickers (since 2026-02-23) | **Create Guild Expressions** | `1<<43` |
| Create scheduled events (since 2026-02-23) | **Create Events** | `1<<44` |
| Voice (music) | Connect, Speak | `1<<20`, `1<<21` |
| Webhooks (cross-posting as other names) | Manage Webhooks — **high risk**, avoid unless essential | `1<<29` |

Examples:
- Utility bot that replies to commands and posts reminders: View Channel + Send Messages + Embed Links + Read Message History = **`84992`**.
- The community bot in the walkthrough (moderation, AutoMod setup, roles, tickets, logs): View Channel, Send Messages, Embed Links, Attach Files, Read Message History, Manage Messages, Manage Roles, Manage Channels, Kick, Ban, Moderate Members, View Audit Log, Manage Server = **`1099780189366`** (computed with BigInt on 2026-11-30).

Rules:
- **Never request Administrator.** It bypasses every overwrite, makes the bot a nuke tool if its token leaks, and servers that care about safety refuse it.
- Make high-risk permissions **opt-in**: a second "full moderation" invite link, or ask for them only when a feature is first enabled.
- On startup and on `/config`, **check the bot's permissions** and tell admins what's missing instead of failing silently.

---

## 5. Verifying HTTP interactions (Ed25519)

What Discord sends: `X-Signature-Ed25519` (hex) and `X-Signature-Timestamp`. You verify the signature over **timestamp bytes + raw request body bytes** with the application's **public key** (hex, from General Information). On failure: **HTTP 401**. Discord's routine checks include invalid signatures; failing them gets the URL removed with an email and system DM (interactions overview docs, 2026-11-30).

Checklist:
- [ ] Verify **before** parsing JSON, using the exact raw bytes (Express: `express.raw({ type: "application/json" })`; Hono: `await c.req.arrayBuffer()`; Cloudflare Workers: `await request.arrayBuffer()`).
- [ ] Constant-time verification (Ed25519 verify functions are; don't compare hex strings yourself).
- [ ] Reject stale timestamps (e.g. > 5 minutes) to blunt replays; optionally remember interaction IDs for 15 minutes and drop duplicates.
- [ ] Answer `type: 1` PING with `{"type":1}` and a JSON `Content-Type`.
- [ ] Keep the endpoint path unguessable? Not needed: the signature is the protection. Don't put secrets in the URL.
- [ ] Rate-limit the endpoint at the edge to absorb junk traffic cheaply.

A tested no-dependency Node verifier is in [[Discord Bot Architecture and Scaling]] (section 2). Libraries: `discord-interactions` 4.4.0 (npm `verifyKey`, async), PyNaCl `VerifyKey`, Tink `Ed25519Verify`, `ed25519-dalek` in Rust.

**Event webhooks** (`APPLICATION_AUTHORIZED`, `ENTITLEMENT_CREATE`, etc.) arrive at a separate URL, signed the same way; verify them identically. Discord can disable an event-webhook URL it considers broken (`event_webhooks_status = 3`).

---

## 6. Input validation

| Input | Risk | Rule |
|---|---|---|
| Any text the bot echoes | `@everyone`/`@here`/role pings, mass mentions | Default client option `allowedMentions: { parse: [] }`; opt in per message (`users: [id]`) |
| Templates (welcome message) | Pings, 2,000-char overflow, markdown phishing links | Limit length on input (Discord option `max_length`, plus server check), render placeholders, allowedMentions to the new user only |
| URLs | Phishing, SSRF (if the bot fetches them), IP grabbers | Allow-list hosts if the bot fetches; never fetch internal addresses; show the real host to users |
| Regex from users | ReDoS freezing the event loop | Don't run user regexes in Node; let Discord's AutoMod handle regex (it supports `regex_patterns`) |
| Numbers | Negative, fractional, `Infinity`, > 2^53 | Command options `setMinValue/setMaxValue` **and** server checks (`Number.isSafeInteger`) |
| IDs (channel/role/user) | IDOR: a dashboard user sets a log channel in *another* server | Validate the ID belongs to the guild being edited |
| customId | Users can't edit a button's customId, but don't make it the only check | Treat it as routing; re-check permissions and DB allow-lists |
| Modal input | Long text, control characters | `setMaxLength`, trim, strip zero-width characters if they matter |
| Autocomplete values | Not validated by Discord (docs: client-side only; users can submit any value) | Validate the submitted value in `execute` |
| File uploads | Malware, huge files, wrong type | `file_types` filter on options/File Upload components (2026-08-05), size check, never execute |
| SQL | Injection | Parameterised queries / ORM (Drizzle, Prisma); never string-concatenate IDs |

---

## 7. Anti-raid patterns

A **raid** is many accounts joining quickly to spam or harass.

Layers, in order:
1. **Server settings** (admins): verification level, "members must have a verified phone" for high-risk servers, Discord's own raid protection and AutoMod.
2. **Native AutoMod rules** created by the bot (work even if the bot is offline, no Message Content intent needed):
   - `Spam` (one per server), `MentionSpam` with `mention_total_limit` and `mention_raid_protection_enabled`, `KeywordPreset` (profanity, sexual content, slurs), up to 6 `Keyword` rules with wildcard words and Rust-flavoured regex, `MemberProfile` (blocks names/bios with keywords; action `BLOCK_MEMBER_INTERACTION`).
   - Actions: block message (with custom text), send alert to a channel, timeout.
3. **Join-velocity detection** (needs the privileged `GuildMembers` intent):
   - Sliding window: N joins in M seconds (e.g. 10 in 10 s for a small server; scale with server size).
   - Weight by **account age** (snowflake timestamp: `(BigInt(id) >> 22n) + 1420070400000n` ms) and default avatar.
   - Response: alert mods, then optional **lockdown**: raise verification level, pause invites (guild feature `INVITES_DISABLED`), set slowmode, deny `SEND_MESSAGES` for @everyone in public channels; timeout/kick new accounts that match.
4. **Make lockdown reversible**: store what you changed and add `/lockdown end`.

Not run — check before use.
```ts
// Join-velocity raid detector (in-memory; use Redis with several processes)
const joins = new Map<string, number[]>(); // guildId -> join timestamps
const WINDOW_MS = 10_000;
const LIMIT = 10;

export function recordJoin(guildId: string, accountCreatedAt: number, now = Date.now()): "ok" | "raid" {
  const fresh = now - accountCreatedAt < 7 * 86_400_000;            // accounts younger than 7 days count double
  const list = (joins.get(guildId) ?? []).filter((t) => now - t < WINDOW_MS);
  list.push(now);
  if (fresh) list.push(now);
  joins.set(guildId, list);
  return list.length >= LIMIT ? "raid" : "ok";
}
// in GuildMemberAdd: if (recordJoin(g.id, member.user.createdTimestamp) === "raid") -> alert + optional lockdown
```

Don't auto-ban on heuristics alone. False positives during a big streamer shout-out will anger a community; prefer alert + timeout + human confirmation button.

---

## 8. Anti-nuke patterns

A **nuke** is mass destruction by an account that already has permissions: a compromised mod, a rogue admin, or a malicious bot. Your bot can only act **if its role is above the attacker's** and it has the permissions, and only the owner is truly safe.

| Layer | What |
|---|---|
| Least privilege | Mods don't need Administrator or Manage Webhooks. Fewer high-power roles = smaller blast radius |
| 2FA requirement for moderation | Server setting (owners): requires 2FA for members with moderation permissions |
| Audit log watcher | `GuildAuditLogEntryCreate` (intent `GuildModeration`, permission View Audit Log): count destructive actions per executor in a sliding window (channel delete, role delete, ban, kick, prune, webhook create, role permission escalation) |
| Response tiers | 1) Alert to a channel the attacker can't see + DM the owner; 2) **strip roles** from the executor (needs Manage Roles and the bot above them); 3) re-lock dangerous roles |
| Trusted list | Owner-managed allow-list of executors (the owner, other trusted bots) to avoid fighting legitimate cleanups |
| Backups | Snapshot channels/roles/permission overwrites daily so the owner can rebuild (store structure, not message content) |
| Protect the protector | The bot's role must sit high; alert if someone moves it down or removes its permissions |

The walkthrough implements tier 1 (alert after 5 destructive actions in 60 s). Auto role-stripping is powerful and dangerous: ship it **off by default**, owner-enabled, with a trusted list.

Caveat: audit-log events arrive slightly after the action and some actions merge into one entry (changelog 2026-10-29 documents merging of position updates). Thresholds should be per action type.

---

## 9. Spam, cooldowns and economy exploits

### Cooldowns
- **Per user per command** in the router (in-memory for one process; Redis `SET NX PX` for several).
- **Per user per component prefix** (1 s) to stop click-flooding a button.
- **Per guild** for heavy commands (leaderboard images, AI answers).
- **Global circuit breaker** for anything calling a paid API (AI, translation): a daily budget per guild.
- Enforce **XP and daily rewards in SQL** (time conditions in the `WHERE`), so they can't be bypassed by restarts or other shards.

### Economy exploit checklist

| Exploit | Fix |
|---|---|
| Double-claim race (two clicks, two shards) | One atomic `UPDATE ... WHERE last_daily_at < now() - interval` (row lock serialises) |
| Overdraft race on `/pay` | `UPDATE ... SET balance = balance - x WHERE balance >= x RETURNING` inside a transaction; `CHECK (balance >= 0)` |
| Retry replays (user double-submits, network retry) | Ledger with a **unique `ref`** (interaction ID); second insert fails |
| Negative/fractional/huge amounts | `setMinValue(1)` + server-side `Number.isSafeInteger` + max transfer |
| Integer overflow | `bigint` columns; cap totals |
| Alt-account farming (many alts `/daily` then `/pay` to main) | Account-age gate on sending (e.g. 7 days), per-guild daily payment caps, flag transfer graphs that funnel to one account |
| Message spam for XP | 60 s XP cooldown, ignore bots/webhooks, optional minimum message length (needs Message Content, so usually skip) |
| Gambling commands drain/mint | Server-side RNG only (`crypto.randomInt`), house edge visible, bets limited, all outcomes logged |
| Real-money value | If coins can be **bought** or **cashed out**, gambling/loot-box law and Discord monetisation rules apply. Keep virtual coins non-purchasable and non-withdrawable unless you've had legal advice |
| Selling items for roles | Role grants through the same hierarchy checks as button roles |

### Spam the bot itself can cause
- No mass DMs. Unsolicited DMs are a Developer Policy violation and get bots flagged.
- Level-up messages with `SuppressNotifications` flag and mentions limited to the user, or a dedicated channel.
- Feed posters: dedupe, rate-limit per channel, stop on 403.

---

## 10. Dashboard security (OAuth2 web dashboard)

| Risk | Control |
|---|---|
| Login CSRF / code injection | Random `state` in an HttpOnly cookie, compared with constant time on `/callback` |
| Session theft | Random 32-byte session ID in an **HttpOnly, Secure, SameSite=Lax** cookie; store only its SHA-256 in the DB; 12 h expiry; logout deletes the row |
| CSRF on settings forms | Per-session CSRF token in a hidden field, checked on every POST |
| IDOR (editing a guild you don't manage) | Check the guild ID against the user's manageable guilds (Owner, Administrator or Manage Server bits) **on every request**, and validate channel/role IDs belong to that guild |
| Stale authorisation | Session snapshot of permissions expires (12 h); for sensitive actions re-check via the 2026-10-30 member-permission endpoint or the bot's cache |
| XSS | Templates that escape by default (`hono/html`, React), CSP via secure headers; never render server names/user text as raw HTML |
| Open redirect | Only redirect to internal paths |
| Token storage | Don't store the user's Discord access token if you don't need it |
| Scopes | `identify guilds` is enough for a settings dashboard; don't ask for `email`, `guilds.join` or `bot` unless used |

General web rules: [[Web Security - OWASP Top 10 2025, CSP and Headers]], [[Auth Protocols OAuth OIDC JWT and Passkeys]], [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]].

---

## 11. Privacy and data deletion

### What a typical bot stores

| Data | Personal data? | Keep |
|---|---|---|
| User IDs with XP/balance | Yes (pseudonymous identifier) | While the bot is in the server; delete on removal |
| Mod cases (target, reason) | Yes, and can be sensitive | Server's legitimate interest; set a retention (e.g. 1–2 years) and allow server admins to purge |
| Message content (logs, transcripts) | Yes | Avoid. If needed (ticket transcripts need Message Content), short retention and say so |
| Dashboard sessions | Yes | 12 h |
| Analytics | Aggregate only | — |

### Law side by side (overview, not legal advice; check current guidance)

| | EU GDPR | UK GDPR + DPA 2018 | California CCPA/CPRA |
|---|---|---|---|
| Applies to | Anyone processing personal data of people in the EU in connection with offering services there | Same for the UK | For-profit businesses over thresholds (annual revenue over roughly $25–26.6m inflation-adjusted, or 100,000+ consumers' data, or 50%+ revenue from selling/sharing data); most hobby bots are **below** it (**verify thresholds**) |
| Lawful basis | Needed (legitimate interests usually fits a bot's core function; consent for optional extras) | Same | Notice at collection; opt-out of sale/sharing |
| Access request | 1 month, extendable by 2 months | 1 month, extendable by 2 months | 45 days, extendable by 45 |
| Deletion | Right to erasure (with exceptions) | Same | Right to delete |
| Children | Consent age 13–16 by country | 13 | Under 16 opt-in for sale; COPPA (under 13) federal |
| Max fines | €20m or 4% worldwide turnover | £17.5m or 4% | Civil penalties per violation (amounts adjusted; **verify**) |
| Regulator | National DPA | ICO | California Privacy Protection Agency / AG |

The UK's Data (Use and Access) Act 2025 amends parts of UK GDPR (complaints handling, some legitimate-interest cases); check ICO guidance for changes in force (**unverified** commencement details).

### What to build
- **Privacy policy and Terms URLs** set in the Developer Portal (needed for verification; users see them on the app profile).
- **`/privacy` command**: what you store, why, how long, how to delete.
- **`/privacy export`**: DM or ephemeral file with the user's rows (access request).
- **`/privacy delete`**: delete the user's rows across guilds (keep mod cases only if a server's legitimate interest outweighs, and explain).
- **Guild removal cleanup**: delete guild data on `GuildDelete` when `guild.available` is true (an unavailable guild is an outage, not a removal).
- **Retention jobs**: purge closed tickets after N days, sessions on expiry, ledger detail after N months.
- **Processors**: list hosting, database and AI providers in the policy; if you send user text to an AI API, say so and let servers opt out.
- **Breach plan**: Developer Policy requires notifying Discord and affected users of unauthorised access to API data.

More: [[GDPR and Data Protection for Small Apps]], [[Legal and Ops for Indie Software]].

---

## 12. Discord policy points that get bots banned or throttled

From the Developer Policy (the support site shows an effective date of **2024-07-08**; the page returned 403 to automated fetches on 2026-11-30, so the bullets below were checked against the archived 2022 text and should be re-read live) and the Developer Terms:

| Don't | Why it matters |
|---|---|
| **Self-bots** / automating user accounts | Against the Terms of Service; accounts get terminated |
| Ask users for their **password or token** | Explicitly prohibited |
| **Sell, license or share API data** with ad networks or data brokers | Prohibited |
| Use API data **beyond your app's stated purpose**, profile users, or make eligibility decisions (jobs, housing, insurance) | Prohibited |
| **Scrape** or mine Discord data (e.g. message archives across servers, member lists for marketing) | Prohibited |
| Send **unsolicited DMs**, unrelated marketing, or automated messages to keep a server looking active | Spam rules |
| Contact users **off-platform** using API data without consent | Prohibited |
| Inflate member counts with bots/alt accounts; mass account creation | Prohibited |
| **Bypass** blocks, bans, permissions, privacy settings, or API limits | Prohibited; also rate-limit abuse |
| Impersonate Discord, staff, other apps | Prohibited |
| Target users under 13 (or the local digital-consent age); show adult content to under-18s without age-restricting | Prohibited |
| Commercialise Discord itself (resell Nitro, etc.) | Prohibited |
| Request privileged intents you can't justify | Denial; removal of access after the 90-day window |

**Teen-by-default (2026).** Discord announced on 2026-02-09 that all accounts get teen-appropriate defaults unless the user is age-assured as an adult; the global age-assurance rollout began on **2026-09-22** after a delay (press reports; Discord says most users are age-grouped without ID or a selfie). For bots this means: assume members may be 13–17; never ask users for their age, ID or birth date yourself (that's data you shouldn't hold); keep adult content only in channels Discord marks age-restricted and check `channel.nsfw` before posting it; don't run gambling-style games where currency can be bought; keep DMs opt-in. See [[Community and Moderation Psychology]] for the community side.

Also: keep the app's support contact working; Discord expects developers to be reachable. Monetisation through Discord's own premium apps has its own terms ([[Discord Bots Build Guide]] covers the basics; another note in this section covers features and monetisation).

---

## Worked example

**Harden a moderation bot after a near-miss: a mod's account was phished and the attacker started banning members.**

1. **Contain:** owner removes the mod's roles; resets the bot token if the bot was used; checks the audit log.
2. **Permissions audit:** bot invite reduced from Administrator to the per-feature integer `1099780189366`; webhooks permission removed; bot role placed directly under the owner's top role, above all mod roles.
3. **Server settings:** require 2FA for moderation.
4. **Anti-nuke watcher on:** 5 bans/kicks/channel deletes in 60 s by one executor → alert in a staff-only channel the mod role can't see + DM the owner. Optional auto-strip enabled with a trusted list (owner + two senior admins).
5. **Command hardening:** every mod command re-checks `memberPermissions` and hierarchy in code; `/mod ban` limited to 10 per moderator per 10 minutes via a cooldown key per moderator; bulk actions (purge > 50) need a confirmation button.
6. **Logging:** mod actions done through Discord's UI are caught from the audit log, so the log channel shows everything, not just bot commands.
7. **Privacy:** mod cases keep user ID + reason for 2 years; policy updated; `/privacy delete` excludes active mod cases with an explanation.
8. **Test:** unit tests for the hierarchy function and the anti-nuke counter; a staging server where a test "rogue mod" account runs the scenario.

## FAQ
**Does my bot need Send Messages to reply to slash commands?**
No. Interaction responses don't need channel permissions. It needs them only to post on its own.

**Can users fake a button's customId?**
The normal client can't edit it, but treat customIds as untrusted routing anyway and re-check server-side (allow-lists, permissions).

**Is checking `default_member_permissions` enough?**
No. Admins can override it per server. Check permissions in the handler.

**Why can't my bot ban someone even with Ban Members?**
Hierarchy: the target's highest role is at or above the bot's, or the target is the owner.

**Do I need a privacy policy for a small bot?**
If you store anything about users (IDs with XP count), yes, and Discord asks for the URL at verification.

**What counts as personal data?**
User IDs, usernames, message content, and anything linked to them. Pseudonymous IDs are still personal data under GDPR/UK GDPR.

**Should my bot auto-ban raiders?**
Alert and timeout first; auto-ban only on strong signals with an easy undo.

**How do I know if my HTTP endpoint is verifying properly?**
Send a request with a wrong signature and expect 401; Discord does the same in its routine checks.

## Pitfalls
| Pitfall | Fix |
|---|---|
| Inviting with Administrator | Per-feature permission integer |
| Relying on `default_member_permissions` | Re-check in code |
| Comparing role positions without owner/bot cases | Use the tested `checkHierarchy` |
| Button roles that can grant mod roles | Block roles with dangerous permission bits and roles above the invoker |
| Welcome text pinging @everyone | allowedMentions limited to the new user |
| Parsing JSON before verifying signatures | Verify raw bytes first |
| `SELECT` then `UPDATE` for balances | Single atomic `UPDATE ... WHERE balance >= x` |
| Logging full interactions | Log IDs and outcome only |
| Data kept forever after the bot is kicked | Cleanup on real `GuildDelete` |
| Cooldowns in memory across clusters | Redis or SQL |
| Ignoring 403s | Pre-check permissions; 403s count toward the invalid-request ban |

## Checklist
- [ ] Separate dev/prod apps; tokens only in secret storage; redacting logger
- [ ] Invite integer computed from the feature table; no Administrator
- [ ] Every privileged handler re-checks permissions + hierarchy
- [ ] HTTP endpoint verifies Ed25519 on raw bytes; 401 on failure; stale timestamps rejected
- [ ] Default `allowedMentions: { parse: [] }`
- [ ] AutoMod rules + raid alerting + anti-nuke alerting; reversible lockdown
- [ ] Economy: atomic SQL, ledger with unique refs, account-age gate, caps
- [ ] Dashboard: state, CSRF, HttpOnly cookies, per-request guild authorisation, ID validation
- [ ] Privacy policy + terms URLs in the portal; `/privacy` export/delete; retention jobs; guild cleanup
- [ ] Lockfile + install-script approval; dependency updates reviewed

## Quick reference
| Thing | Value |
|---|---|
| Invalid-request ban | 10,000 × (401/403/429) per 10 min per IP |
| Token reset trigger | > 1,000 IDENTIFY per 24 h |
| HTTP verify | Ed25519(public key, timestamp + raw body); 401 on fail |
| Admin check bits | Administrator `1<<3`, Manage Server `1<<5` |
| New permission bits (2026-02-23) | Pin Messages `1<<51`, Bypass Slowmode `1<<52`, Create Guild Expressions `1<<43`, Create Events `1<<44` |
| Snowflake → ms | `(BigInt(id) >> 22n) + 1420070400000n` |
| GDPR/UK GDPR response | 1 month (+2) |
| CCPA response | 45 days (+45) |

## Unverified / changes fast
- Current Developer Policy wording (effective 2024-07-08 per the support site; page blocked automated fetch 2026-11-30).
- GitHub secret-scanning partnership behaviour for Discord tokens.
- CCPA thresholds and penalty amounts (inflation-adjusted); UK Data (Use and Access) Act 2025 commencement.
- Exact AutoMod limits (one Spam/MentionSpam/KeywordPreset rule each, 6 Keyword rules) are from memory of the AutoMod docs, **re-check**.
- Discord teen-by-default dates (2026-02-09 announcement, 2026-09-22 global rollout) from Discord's press release and press coverage, checked 2026-12-01; whether the API exposes a user's age group to bots was not checked.

## Real-world references
- [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]] — hierarchy checks, dangerous-role filter, atomic economy, anti-nuke alerting and a hardened OAuth dashboard in code.
- [[Postmortems - Security Breaches in Password Managers and Auth]] — token and session lessons.
- [[Platform Policies and Guidelines Directory]] — Developer Policy and Terms links.
- [[Security Code Review Checklist - Apps That Hold Secrets]] — review checklist for secret handling.
- Discord AutoMod docs: https://docs.discord.com/developers/resources/auto-moderation
- Wick and Beemo-style anti-nuke bots and Discord's own raid protection: study their public docs for response tiers (product behaviour, not code).

## Sources
- https://docs.discord.com/developers/interactions/overview — Ed25519 headers, raw body + timestamp, 401, automated invalid-signature checks and URL removal (checked 2026-11-30).
- https://docs.discord.com/developers/topics/rate-limits — invalid request limit (checked 2026-11-30).
- https://docs.discord.com/developers/events/gateway — 1,000 IDENTIFY/24 h and token reset; intents (checked 2026-11-30).
- https://docs.discord.com/developers/change-log — permission splits effective 2026-02-23, member/role permission endpoints 2026-10-30, file type filtering 2026-08-05, channel obfuscation 2026-11-16, audit-log entry merging 2026-10-29 (checked 2026-11-30).
- https://docs.discord.com/developers/interactions/application-commands — `default_member_permissions`, contexts, autocomplete validated client-side only (checked 2026-11-30).
- https://docs.discord.com/developers/gateway/getting-started-with-privileged-intent-review — intent justification, data retention explanation (checked 2026-11-30).
- https://support-dev.discord.com/hc/articles/8563934450327 — Developer Policy (effective 2024-07-08 per search snippet; 403 to fetch) and the 2022 text via https://raw.githubusercontent.com/discord/discord-api-docs/48d3c2d324796d8236355262ace3b22c1d29acb0/docs/policies_and_agreements/Developer_Policy.md (checked 2026-11-30).
- https://discord.com/press-releases/discord-launches-teen-by-default-settings-globally and https://thenextweb.com/news/discord-global-age-checks-teen-default — teen-by-default and global age checks (checked 2026-12-01).
- `npm` 11.20.0 output (`install-scripts approve`, `allowScripts`) observed locally 2026-11-30.
- GDPR Art. 12, 17, 83; UK GDPR / ICO guidance; CCPA §1798.100 et seq. — response windows and fines from knowledge, **verify for your case**.

## Related
- [[Discord Bot Architecture and Scaling]] · [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]] · [[Discord Bots Build Guide]] · [[Template - Discord Bot]]
- [[Discord Activities, User Apps and the Embedded App SDK]]
- Dashboard security in depth: [[Discord Bot Web Dashboard with OAuth2 Build]] · Python moderation build: [[discord.py Full Build Walkthrough - Moderation, Verification and Anti-Raid Bot]]
- [[API Security Hardening Checklist]] · [[Web Security - OWASP Top 10 2025, CSP and Headers]] · [[Auth Protocols OAuth OIDC JWT and Passkeys]]
- [[GDPR and Data Protection for Small Apps]] · [[Legal and Ops for Indie Software]] · [[Secure Auto-Update and Supply-Chain Safety]]
- [[App Types Playbook MOC]]
