---
created: 2026-12-01
updated: 2026-12-01
tags: [software, app-types, discord, dashboard, oauth2, pkce, security, hono, postgres]
source: claude-chat
cssclasses: [sec-apptypes]
type: walkthrough
summary: "Deep build of a Discord bot web dashboard on Hono 4 and Postgres: OAuth2 authorization-code flow with server-side state and S256 PKCE, encrypted token storage with refresh and revoke, a guild list filtered by Manage Server and bot presence, hardened sessions (__Host- cookies, hashed ids, idle and absolute expiry, CSRF), a per-guild settings API with zod validation, optimistic locking and an audit log, role and channel pickers validated against Discord, premium gating by entitlement, and live pickup in the bot through Postgres LISTEN/NOTIFY."
use-when: ["building a web dashboard for a Discord bot", "implementing Discord OAuth2 login securely (state, PKCE, token storage)", "letting server admins edit bot settings on the web and having the bot apply them instantly", "showing only the servers a user may manage and the bot is in", "adding premium-only settings and an audit trail to a bot dashboard"]
stack: [typescript, nodejs, hono, postgres, discordjs, zod, oauth2]
level: advanced
verified: 2026-12-01
---

# Discord Bot Web Dashboard with OAuth2 Build

> [!summary] TL;DR
> - **Login:** authorization-code grant with scopes `identify guilds`, a random `state` stored **server-side** with an **S256 PKCE** `code_verifier` (Discord's token endpoint accepts a PKCE `code_verifier`; confidential clients send the client secret too). Exchange the code, fetch `/users/@me` and `/users/@me/guilds`, then **revoke or encrypt** the tokens. Never put tokens in cookies or local storage.
> - **Who sees which server:** a guild is listed when the user is the **owner** or their `permissions` bitfield has **Administrator (`0x8`)** or **Manage Server (`0x20`)**, *and* the bot is in it (a `bot_guilds` table the bot maintains). Re-check both on **every** API request, not just on the list page.
> - **Sessions:** 32 random bytes in a `__Host-` cookie (`Secure`, `HttpOnly`, `SameSite=Lax`, `Path=/`), only the SHA-256 stored in the database, 24 h idle and 7 day absolute expiry, rotation at login, a per-session CSRF token checked on every write together with the `Origin` header.
> - **Settings:** one JSON API validated with zod; IDs checked against the guild's real channels and roles (fetched with the bot token and cached); optimistic locking with a `version` column so two admins can't silently overwrite each other; every change written to an audit table with a before/after diff.
> - **Live pickup:** a Postgres trigger runs `pg_notify('guild_settings', guild_id)`; the bot `LISTEN`s and drops its cached settings for that guild. No polling, no restart.

## Use this note when
- You are building the web side of a Discord bot (settings pages, leaderboards with login, premium management).
- Your existing dashboard stores tokens in cookies, trusts the guild list from login, or needs a bot restart to apply settings.

Read instead:
- A smaller dashboard inside a complete bot (Hono, Drizzle, server-rendered pages) → [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]] section 12. This note goes deeper on OAuth, sessions, validation and live updates.
- How top bots' dashboards look (MEE6, Carl-bot, Dyno, Arcane), with spec'd screenshots → [[Discord Bot Dashboard and Website UI References]] and [[Discord Bot Teardowns - What the Top Bots Do Right]].
- Dashboard threat model in short → [[Discord Bot Security, Permissions and Abuse Prevention]] section 10.
- OAuth2/OIDC in general → [[Auth Protocols OAuth OIDC JWT and Passkeys]]. Web hardening → [[Web Security - OWASP Top 10 2025, CSP and Headers]].
- Selling the premium tier the dashboard unlocks → [[Discord Bot Monetisation and Growth]].

Part of [[App Types Playbook MOC]].

---

## 1. Architecture

```
Browser (SPA or server-rendered pages)
   │  cookie: __Host-sid   header: x-csrf-token
   ▼
Dashboard API (Hono, Node)  ──── Discord OAuth2 (user token: identify, guilds)
   │        │                └── Discord REST with the BOT token (channels, roles, entitlements), cached
   │        ▼
   │     Postgres: sessions, oauth_state, guild_settings (+version), dash_audit, bot_guilds, entitlements
   │        │  trigger → pg_notify('guild_settings', guild_id)
   ▼        ▼
Bot process(es): LISTEN guild_settings → invalidate cache; maintain bot_guilds on GuildCreate/GuildDelete
```

| Decision | Choice here | Why |
|---|---|---|
| Separate dashboard process | Yes, same repo/image, different command | Web crashes or deploys don't drop the gateway; scale independently |
| Who talks to Discord for guild data | The dashboard, with the **bot token**, cached 60 s | User tokens can't read channels/roles; avoids IPC to the bot |
| Bot presence | `bot_guilds` table written by the bot | Calling `GET /users/@me/guilds` with the bot token doesn't scale past a few hundred guilds and needs the `shard` parameter for large bots (changelog 2026-09-15) |
| Settings transport to the bot | Postgres `LISTEN/NOTIFY` | Already have Postgres; Redis pub/sub is the alternative when you already run Redis |
| Rendering | JSON API + any frontend | The security lives in the API; the UI can be React, Svelte or server-rendered |

---

## 2. Discord application set-up

1. Developer Portal → **OAuth2** → add redirect URIs exactly as used (`https://dash.example.com/auth/callback` and `http://localhost:8787/auth/callback` for development). Discord matches them exactly.
2. Copy **Client ID** and **Client Secret** into the dashboard's environment. The **bot token** is also needed by the dashboard (read-only use: channels, roles, entitlements). If you'd rather the dashboard never hold the bot token, proxy those reads through an internal endpoint in the bot.
3. Scopes for login: `identify guilds`. Don't request `email` unless you send email; don't request `guilds.members.read` unless you need per-guild roles of the user.
4. "Add to server" button: a separate install link with `scope=bot applications.commands`, `permissions=<minimal bitfield>` and optionally `guild_id=<id>&disable_guild_select=true` to preselect the server the user clicked.

OAuth facts used below (Discord docs, now served from docs.discord.com, checked 2026-12-01): token endpoint `POST https://discord.com/api/oauth2/token` accepts **only** `application/x-www-form-urlencoded`; access tokens come with `expires_in` (examples show 604800 s = 7 days) and a `refresh_token`; `prompt=none` skips the consent screen for already-granted non-bot scopes; revoke with `POST /oauth2/token/revoke` (`token`, optional `token_type_hint`), which revokes **all** tokens of that authorization; PKCE: the docs accept auth method `none` for an authorization-code exchange "as long as the request includes an S256 PKCE `code_verifier`".

---

## 3. Schema

Ran on PGlite (embedded Postgres) 2026-12-01 as one script, including the plpgsql trigger, together with the service tests in section 5.
```sql
-- sql/dashboard.sql
CREATE TABLE IF NOT EXISTS dash_oauth_state (
  state      TEXT PRIMARY KEY,
  verifier   TEXT NOT NULL,
  return_to  TEXT NOT NULL DEFAULT '/',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS dash_sessions (
  id_hash          TEXT PRIMARY KEY,               -- sha256(cookie value); the raw id is never stored
  user_id          TEXT NOT NULL,
  username         TEXT NOT NULL,
  avatar           TEXT,
  csrf             TEXT NOT NULL,
  access_enc       TEXT,                           -- AES-256-GCM, NULL once revoked
  refresh_enc      TEXT,
  token_expires_at TIMESTAMPTZ,
  guilds           JSONB NOT NULL DEFAULT '[]',    -- manageable guild ids + names at last refresh
  guilds_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS dash_sessions_user_idx ON dash_sessions (user_id);

-- Written by the bot on GuildCreate / GuildDelete / ready.
CREATE TABLE IF NOT EXISTS bot_guilds (
  guild_id  TEXT PRIMARY KEY,
  name      TEXT NOT NULL,
  icon      TEXT,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS guild_settings (
  guild_id          TEXT PRIMARY KEY,
  welcome_channel_id TEXT,
  welcome_message   TEXT NOT NULL DEFAULT 'Welcome {user} to **{server}**!',
  log_channel_id    TEXT,
  autorole_id       TEXT,
  levelling_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  card_theme        TEXT NOT NULL DEFAULT 'default',   -- premium-only values
  version           INT NOT NULL DEFAULT 1,
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by        TEXT
);

CREATE TABLE IF NOT EXISTS dash_audit (
  id         BIGSERIAL PRIMARY KEY,
  guild_id   TEXT NOT NULL,
  user_id    TEXT NOT NULL,
  action     TEXT NOT NULL,
  diff       JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS dash_audit_guild_idx ON dash_audit (guild_id, id DESC);

-- Synced by the bot from ENTITLEMENT_CREATE/UPDATE/DELETE events (Premium Apps).
CREATE TABLE IF NOT EXISTS entitlements (
  id        TEXT PRIMARY KEY,
  guild_id  TEXT,
  user_id   TEXT,
  sku_id    TEXT NOT NULL,
  ends_at   TIMESTAMPTZ,
  deleted   BOOLEAN NOT NULL DEFAULT FALSE
);
CREATE INDEX IF NOT EXISTS entitlements_guild_idx ON entitlements (guild_id);

CREATE OR REPLACE FUNCTION notify_guild_settings() RETURNS trigger AS $$
BEGIN
  PERFORM pg_notify('guild_settings', NEW.guild_id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS guild_settings_notify ON guild_settings;
CREATE TRIGGER guild_settings_notify AFTER INSERT OR UPDATE ON guild_settings
  FOR EACH ROW EXECUTE FUNCTION notify_guild_settings();
```

Housekeeping job (hourly): `DELETE FROM dash_oauth_state WHERE created_at < now() - interval '10 minutes'` and `DELETE FROM dash_sessions WHERE last_seen_at < now() - interval '24 hours' OR created_at < now() - interval '7 days'`.

---

## 4. OAuth2 with state and PKCE

### src/web/oauth.ts
Type-checked 2026-12-01 (tsc 7.0.2 strict, hono 4.13.23, pg 8.23.1, zod 4.6.7); PKCE maths unit-checked against the RFC 7636 example. Not run against Discord.
```ts
import { createHash, randomBytes } from "node:crypto";

const API = "https://discord.com/api/v10";
const TOKEN_URL = "https://discord.com/api/oauth2/token";

export interface OAuthConfig { clientId: string; clientSecret: string; redirectUri: string }
export interface TokenSet { access_token: string; refresh_token: string; expires_in: number; scope: string; token_type: string }
export interface DiscordUser { id: string; username: string; global_name: string | null; avatar: string | null }
export interface PartialGuild { id: string; name: string; icon: string | null; owner: boolean; permissions: string }

const b64url = (b: Buffer) => b.toString("base64url");
export const newState = (): string => b64url(randomBytes(24));
export const newVerifier = (): string => b64url(randomBytes(48)); // 64 chars, within RFC 7636's 43-128
export const challengeFor = (verifier: string): string => b64url(createHash("sha256").update(verifier).digest());

export function authorizeUrl(cfg: OAuthConfig, state: string, verifier: string): string {
  const u = new URL("https://discord.com/oauth2/authorize");
  u.searchParams.set("client_id", cfg.clientId);
  u.searchParams.set("response_type", "code");
  u.searchParams.set("redirect_uri", cfg.redirectUri);
  u.searchParams.set("scope", "identify guilds");
  u.searchParams.set("state", state);
  u.searchParams.set("code_challenge", challengeFor(verifier));
  u.searchParams.set("code_challenge_method", "S256");
  u.searchParams.set("prompt", "none"); // returning users skip the consent screen
  return u.toString();
}

async function tokenRequest(cfg: OAuthConfig, body: Record<string, string>): Promise<TokenSet> {
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" }, // JSON is rejected by this endpoint
    body: new URLSearchParams({ client_id: cfg.clientId, client_secret: cfg.clientSecret, ...body }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`token endpoint ${res.status}`);
  return (await res.json()) as TokenSet;
}

export const exchangeCode = (cfg: OAuthConfig, code: string, verifier: string) =>
  tokenRequest(cfg, { grant_type: "authorization_code", code, redirect_uri: cfg.redirectUri, code_verifier: verifier });

export const refreshTokens = (cfg: OAuthConfig, refreshToken: string) =>
  tokenRequest(cfg, { grant_type: "refresh_token", refresh_token: refreshToken });

/** Revokes every token of this authorization (Discord revokes access and refresh together). */
export async function revoke(cfg: OAuthConfig, token: string): Promise<void> {
  await fetch(`${TOKEN_URL}/revoke`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: cfg.clientId, client_secret: cfg.clientSecret, token }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => undefined);
}

async function getJson<T>(path: string, token: string): Promise<T> {
  const res = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(10_000) });
  if (res.status === 429) {
    const retry = Number(res.headers.get("retry-after") ?? "1");
    throw Object.assign(new Error("rate limited"), { retryAfter: retry });
  }
  if (!res.ok) throw new Error(`${path} ${res.status}`);
  return (await res.json()) as T;
}

export const getUser = (token: string) => getJson<DiscordUser>("/users/@me", token);
/** limit=200 covers the maximum number of servers a user can be in (Nitro: 200). */
export const getGuilds = (token: string) => getJson<PartialGuild[]>("/users/@me/guilds?limit=200", token);

const ADMINISTRATOR = 0x8n;
const MANAGE_GUILD = 0x20n;

/** Owner, Administrator or Manage Server. `permissions` is a string because it doesn't fit in 53 bits. */
export function canManage(g: Pick<PartialGuild, "owner" | "permissions">): boolean {
  if (g.owner) return true;
  const p = BigInt(g.permissions);
  return (p & ADMINISTRATOR) === ADMINISTRATOR || (p & MANAGE_GUILD) === MANAGE_GUILD;
}
```

Why both `state` and PKCE:

| Attack | Defence |
|---|---|
| Login CSRF (attacker makes the victim log in as the attacker) | `state` stored server-side, single use, 10-minute life, compared on callback |
| Authorization code interception (leaked via logs, referrer, a malicious browser extension) | PKCE: the code is useless without the `code_verifier` that never left the server |
| Open redirect after login | `return_to` stored with the state and only accepted if it's a relative path starting with `/` and not `//` |
| Token theft from the browser | Tokens never reach the browser; stored encrypted or revoked |

---

## 5. Sessions, encryption and the guild cache

### src/web/crypto.ts
Type-checked 2026-12-01 and round-trip tested (encrypt → decrypt, tamper → throws).
```ts
import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from "node:crypto";

/** TOKEN_KEY: 32 random bytes, base64 (openssl rand -base64 32). Rotate by re-encrypting or forcing re-login. */
const key = Buffer.from(process.env.TOKEN_KEY ?? "", "base64");
if (key.length !== 32 && process.env.NODE_ENV === "production") throw new Error("TOKEN_KEY must be 32 bytes (base64)");

export function encrypt(plain: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key, iv);
  const body = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), body].map((b) => b.toString("base64url")).join(".");
}

export function decrypt(packed: string): string {
  const [iv, tag, body] = packed.split(".").map((s) => Buffer.from(s, "base64url"));
  if (!iv || !tag || !body) throw new Error("bad ciphertext");
  const d = createDecipheriv("aes-256-gcm", key, iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(body), d.final()]).toString("utf8");
}

export const sha256 = (s: string): string => createHash("sha256").update(s).digest("hex");
export const randomToken = (bytes = 32): string => randomBytes(bytes).toString("base64url");

export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
```

### src/web/store.ts
Type-checked 2026-12-01 and integration-tested on PGlite through `pg`: state is single-use, sessions expire on idle, the settings update rejects a stale version with a conflict, writes an audit diff of only the changed fields (an unchanged field is left out), and the trigger fires one `guild_settings` notification per insert/update (checked with PGlite's own `listen` API).
```ts
import pg from "pg";
import { encrypt, randomToken, sha256 } from "./crypto.js";
import type { PartialGuild, TokenSet } from "./oauth.js";

export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 10 });

export interface Session {
  id_hash: string; user_id: string; username: string; avatar: string | null; csrf: string;
  access_enc: string | null; refresh_enc: string | null; token_expires_at: Date | null;
  guilds: Array<{ id: string; name: string; icon: string | null }>; guilds_at: Date;
}

export async function saveState(state: string, verifier: string, returnTo: string): Promise<void> {
  await pool.query("INSERT INTO dash_oauth_state (state, verifier, return_to) VALUES ($1, $2, $3)", [state, verifier, returnTo]);
}

/** Single use: DELETE ... RETURNING makes a replayed callback fail. */
export async function takeState(state: string): Promise<{ verifier: string; return_to: string } | null> {
  const r = await pool.query<{ verifier: string; return_to: string }>(
    "DELETE FROM dash_oauth_state WHERE state = $1 AND created_at > now() - interval '10 minutes' RETURNING verifier, return_to",
    [state],
  );
  return r.rows[0] ?? null;
}

export async function createSession(
  user: { id: string; username: string; avatar: string | null }, tokens: TokenSet, guilds: PartialGuild[],
): Promise<{ sid: string; csrf: string }> {
  const sid = randomToken(32);
  const csrf = randomToken(24);
  await pool.query(
    `INSERT INTO dash_sessions (id_hash, user_id, username, avatar, csrf, access_enc, refresh_enc, token_expires_at, guilds)
     VALUES ($1, $2, $3, $4, $5, $6, $7, now() + make_interval(secs => $8), $9)`,
    [sha256(sid), user.id, user.username, user.avatar, csrf, encrypt(tokens.access_token), encrypt(tokens.refresh_token),
      tokens.expires_in, JSON.stringify(guilds.map((g) => ({ id: g.id, name: g.name, icon: g.icon })))],
  );
  return { sid, csrf };
}

/** Looks up a session and slides the idle window. Idle 24 h / absolute 7 days. */
export async function getSession(sid: string | undefined): Promise<Session | null> {
  if (!sid || sid.length > 100) return null;
  const r = await pool.query<Session>(
    `UPDATE dash_sessions SET last_seen_at = now()
      WHERE id_hash = $1 AND last_seen_at > now() - interval '24 hours' AND created_at > now() - interval '7 days'
      RETURNING id_hash, user_id, username, avatar, csrf, access_enc, refresh_enc, token_expires_at, guilds, guilds_at`,
    [sha256(sid)],
  );
  return r.rows[0] ?? null;
}

export async function updateSessionGuilds(idHash: string, guilds: PartialGuild[], tokens?: TokenSet): Promise<void> {
  await pool.query(
    `UPDATE dash_sessions SET guilds = $2, guilds_at = now(),
            access_enc = COALESCE($3, access_enc), refresh_enc = COALESCE($4, refresh_enc),
            token_expires_at = COALESCE(now() + make_interval(secs => $5::int), token_expires_at)
      WHERE id_hash = $1`,
    [idHash, JSON.stringify(guilds.map((g) => ({ id: g.id, name: g.name, icon: g.icon }))),
      tokens ? encrypt(tokens.access_token) : null, tokens ? encrypt(tokens.refresh_token) : null, tokens?.expires_in ?? null],
  );
}

export async function destroySession(idHash: string): Promise<void> {
  await pool.query("DELETE FROM dash_sessions WHERE id_hash = $1", [idHash]);
}

export async function botGuildIds(ids: string[]): Promise<Set<string>> {
  if (!ids.length) return new Set();
  const r = await pool.query<{ guild_id: string }>("SELECT guild_id FROM bot_guilds WHERE guild_id = ANY($1::text[])", [ids]);
  return new Set(r.rows.map((x) => x.guild_id));
}

export interface GuildSettings {
  guild_id: string; welcome_channel_id: string | null; welcome_message: string; log_channel_id: string | null;
  autorole_id: string | null; levelling_enabled: boolean; card_theme: string; version: number;
}

export async function getSettings(guildId: string): Promise<GuildSettings> {
  await pool.query("INSERT INTO guild_settings (guild_id) VALUES ($1) ON CONFLICT DO NOTHING", [guildId]);
  const r = await pool.query<GuildSettings>(
    `SELECT guild_id, welcome_channel_id, welcome_message, log_channel_id, autorole_id, levelling_enabled, card_theme, version
       FROM guild_settings WHERE guild_id = $1`, [guildId],
  );
  return r.rows[0]!;
}

export type Editable = Omit<GuildSettings, "guild_id" | "version">;

/**
 * Optimistic locking: the UPDATE only applies if the client saw the current version.
 * Returns the new row, or "conflict" if someone else saved in between.
 */
export async function updateSettings(
  guildId: string, userId: string, expectedVersion: number, patch: Partial<Editable>,
): Promise<GuildSettings | "conflict"> {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    const before = (await c.query<GuildSettings>("SELECT * FROM guild_settings WHERE guild_id = $1 FOR UPDATE", [guildId])).rows[0];
    if (!before || before.version !== expectedVersion) {
      await c.query("ROLLBACK");
      return "conflict";
    }
    const keys = (Object.keys(patch) as Array<keyof Editable>).filter((k) => patch[k] !== undefined && patch[k] !== before[k]);
    if (!keys.length) {
      await c.query("ROLLBACK");
      return before;
    }
    // Column names come from the zod schema's keys (a fixed allow-list), never from raw user input.
    const sets = keys.map((k, n) => `${k} = $${n + 3}`).join(", ");
    const after = (
      await c.query<GuildSettings>(
        `UPDATE guild_settings SET ${sets}, version = version + 1, updated_at = now(), updated_by = $2
          WHERE guild_id = $1 RETURNING *`,
        [guildId, userId, ...keys.map((k) => patch[k])],
      )
    ).rows[0]!;
    const diff = Object.fromEntries(keys.map((k) => [k, { from: before[k], to: after[k] }]));
    await c.query("INSERT INTO dash_audit (guild_id, user_id, action, diff) VALUES ($1, $2, 'settings.update', $3)", [
      guildId, userId, JSON.stringify(diff),
    ]);
    await c.query("COMMIT");
    return after;
  } catch (err) {
    await c.query("ROLLBACK");
    throw err;
  } finally {
    c.release();
  }
}

export async function auditFor(guildId: string, limit = 50) {
  const r = await pool.query<{ id: number; user_id: string; action: string; diff: unknown; created_at: Date }>(
    "SELECT id, user_id, action, diff, created_at FROM dash_audit WHERE guild_id = $1 ORDER BY id DESC LIMIT $2", [guildId, limit],
  );
  return r.rows;
}

export async function hasPremium(guildId: string): Promise<boolean> {
  const r = await pool.query(
    "SELECT 1 FROM entitlements WHERE guild_id = $1 AND NOT deleted AND (ends_at IS NULL OR ends_at > now()) LIMIT 1", [guildId],
  );
  return (r.rowCount ?? 0) > 0;
}
```

The **guild list cache** lives in the session row (`guilds`, `guilds_at`). It is refreshed from Discord when older than 5 minutes, so revoking someone's Manage Server takes effect within 5 minutes even if they keep their session. For high-risk actions (deleting data, transferring premium) force a fresh fetch.

---

## 6. Guild resources: channels and roles for pickers

### src/web/discord-bot-api.ts
Type-checked 2026-12-01; not run against Discord.
```ts
const API = "https://discord.com/api/v10";
const BOT = `Bot ${process.env.DISCORD_TOKEN ?? ""}`;

export interface ApiChannel { id: string; name: string; type: number; position: number; parent_id: string | null; flags?: number }
export interface ApiRole { id: string; name: string; position: number; managed: boolean; color: number }
export interface GuildResources { channels: ApiChannel[]; roles: ApiRole[]; botTopRole: number; at: number }

const cache = new Map<string, GuildResources>();
const TTL_MS = 60_000;
const TEXT_TYPES = new Set([0, 5, 15]); // GUILD_TEXT, GUILD_ANNOUNCEMENT, GUILD_FORUM

async function bot<T>(path: string): Promise<T> {
  const res = await fetch(`${API}${path}`, { headers: { Authorization: BOT }, signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`${path} ${res.status}`);
  return (await res.json()) as T;
}

/**
 * Channels and roles for the pickers. Since 2026-11-16 channels the bot can't view are omitted from
 * GET /guilds/{id}/channels, so the picker only ever offers channels the bot can actually use.
 */
export async function guildResources(guildId: string, botUserId: string): Promise<GuildResources> {
  const hit = cache.get(guildId);
  if (hit && Date.now() - hit.at < TTL_MS) return hit;
  const [channels, roles, me] = await Promise.all([
    bot<ApiChannel[]>(`/guilds/${guildId}/channels`),
    bot<ApiRole[]>(`/guilds/${guildId}/roles`),
    bot<{ roles: string[] }>(`/guilds/${guildId}/members/${botUserId}`),
  ]);
  const botTopRole = Math.max(0, ...roles.filter((r) => me.roles.includes(r.id)).map((r) => r.position));
  const res: GuildResources = {
    channels: channels.filter((c) => TEXT_TYPES.has(c.type)).sort((a, b) => a.position - b.position),
    roles: roles.filter((r) => r.id !== guildId).sort((a, b) => b.position - a.position), // drop @everyone
    botTopRole,
    at: Date.now(),
  };
  cache.set(guildId, res);
  return res;
}

/** Roles the bot can give: below its top role and not managed by an integration/booster. */
export const assignable = (r: ApiRole, botTopRole: number): boolean => !r.managed && r.position < botTopRole;

export function invalidateResources(guildId: string): void {
  cache.delete(guildId);
}
```

Picker UX rules (detail and screenshots: [[Discord Bot Dashboard and Website UI References]]):
- Show channels grouped by category with `#` prefix; show roles in Discord's order with their colour dot.
- Grey out roles the bot can't assign, with the reason ("above the bot's role", "managed by an integration") and a hint: "Move the bot's role higher in Server Settings → Roles".
- Never accept free-text IDs; the API re-validates IDs anyway (section 7).
- A "Refresh" button that calls `invalidateResources` for admins who just created a channel.

---

## 7. The API (Hono)

### src/web/app.ts
Type-checked 2026-12-01 against hono 4.13.23 and @hono/node-server 2.1.11; not run against Discord.
```ts
import { serve } from "@hono/node-server";
import { type Context, Hono, type Next } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { secureHeaders } from "hono/secure-headers";
import { z } from "zod";
import { decrypt, safeEqual } from "./crypto.js";
import { assignable, guildResources, invalidateResources } from "./discord-bot-api.js";
import {
  authorizeUrl, canManage, exchangeCode, getGuilds, getUser, newState, newVerifier, type OAuthConfig, type PartialGuild,
  refreshTokens, revoke,
} from "./oauth.js";
import {
  auditFor, botGuildIds, createSession, destroySession, getSession, getSettings, hasPremium, type Session, saveState,
  takeState, updateSessionGuilds, updateSettings,
} from "./store.js";

const cfg: OAuthConfig = {
  clientId: process.env.DISCORD_CLIENT_ID ?? "",
  clientSecret: process.env.DISCORD_CLIENT_SECRET ?? "",
  redirectUri: process.env.DASHBOARD_URL + "/auth/callback",
};
const ORIGIN = new URL(process.env.DASHBOARD_URL ?? "http://localhost:8787").origin;
const BOT_USER_ID = process.env.DISCORD_CLIENT_ID ?? ""; // the application id equals the bot user id
const COOKIE = ORIGIN.startsWith("https://") ? "__Host-sid" : "sid"; // __Host- requires Secure (HTTPS)
const PREMIUM_THEMES = new Set(["aurora", "midnight", "sakura"]);

type Env = { Variables: { session: Session; guildId: string } };
const app = new Hono<Env>();

app.use("*", secureHeaders({
  contentSecurityPolicy: {
    defaultSrc: ["'self'"], imgSrc: ["'self'", "https://cdn.discordapp.com"], frameAncestors: ["'none'"],
  },
}));

// ---------- auth ----------
app.get("/auth/login", async (c) => {
  const state = newState();
  const verifier = newVerifier();
  const rt = c.req.query("return_to") ?? "/";
  const returnTo = rt.startsWith("/") && !rt.startsWith("//") ? rt : "/";
  await saveState(state, verifier, returnTo);
  return c.redirect(authorizeUrl(cfg, state, verifier));
});

app.get("/auth/callback", async (c) => {
  const code = c.req.query("code");
  const state = c.req.query("state");
  if (c.req.query("error") === "access_denied") return c.redirect("/?login=cancelled");
  if (!code || !state) return c.text("Bad request", 400);
  const st = await takeState(state);
  if (!st) return c.text("Login expired. Please try again.", 400);
  const tokens = await exchangeCode(cfg, code, st.verifier);
  const [user, guilds] = await Promise.all([getUser(tokens.access_token), getGuilds(tokens.access_token)]);
  const manageable = guilds.filter(canManage);
  const old = getCookie(c, COOKIE);
  if (old) {
    const prev = await getSession(old);
    if (prev) await destroySession(prev.id_hash); // session rotation on login
  }
  const { sid } = await createSession({ id: user.id, username: user.global_name ?? user.username, avatar: user.avatar }, tokens, manageable);
  setCookie(c, COOKIE, sid, {
    httpOnly: true, secure: ORIGIN.startsWith("https://"), sameSite: "Lax", path: "/", maxAge: 7 * 24 * 3600,
  });
  return c.redirect(st.return_to);
});

// ---------- middleware ----------
async function requireSession(c: Context<Env>, next: Next) {
  const s = await getSession(getCookie(c, COOKIE));
  if (!s) return c.json({ error: "unauthenticated" }, 401);
  c.set("session", s);
  await next();
}

/** Every state-changing request: same-origin Origin header + the session's CSRF token in a header. */
async function requireCsrf(c: Context<Env>, next: Next) {
  if (c.req.method !== "GET" && c.req.method !== "HEAD") {
    const origin = c.req.header("origin");
    const token = c.req.header("x-csrf-token") ?? "";
    if (origin !== ORIGIN || !safeEqual(token, c.get("session").csrf)) return c.json({ error: "csrf" }, 403);
  }
  await next();
}

/** Refresh the user's guild list from Discord if it's older than 5 minutes (refreshing the token if needed). */
async function freshGuilds(s: Session): Promise<Session["guilds"]> {
  if (Date.now() - new Date(s.guilds_at).getTime() < 5 * 60_000) return s.guilds;
  if (!s.access_enc || !s.refresh_enc) return s.guilds;
  let access = decrypt(s.access_enc);
  let rotated;
  if (s.token_expires_at && new Date(s.token_expires_at).getTime() < Date.now() + 60_000) {
    rotated = await refreshTokens(cfg, decrypt(s.refresh_enc));
    access = rotated.access_token;
  }
  const guilds: PartialGuild[] = (await getGuilds(access)).filter(canManage);
  await updateSessionGuilds(s.id_hash, guilds, rotated);
  return guilds.map((g) => ({ id: g.id, name: g.name, icon: g.icon }));
}

/** The user may manage this guild AND the bot is in it. Checked on every guild route. */
async function requireGuild(c: Context<Env>, next: Next) {
  const guildId = c.req.param("guildId") ?? "";
  if (!/^\d{17,20}$/.test(guildId)) return c.json({ error: "bad guild id" }, 400);
  const guilds = await freshGuilds(c.get("session"));
  if (!guilds.some((g) => g.id === guildId)) return c.json({ error: "forbidden" }, 403);
  if (!(await botGuildIds([guildId])).has(guildId)) return c.json({ error: "bot not in guild", invite: true }, 409);
  c.set("guildId", guildId);
  await next();
}

app.use("/api/*", requireSession, requireCsrf);
app.use("/api/guilds/:guildId/*", requireGuild);

// ---------- routes ----------
app.get("/api/me", (c) => {
  const s = c.get("session");
  return c.json({ id: s.user_id, username: s.username, avatar: s.avatar, csrf: s.csrf });
});

app.get("/api/guilds", async (c) => {
  const guilds = await freshGuilds(c.get("session"));
  const present = await botGuildIds(guilds.map((g) => g.id));
  // Bot-present servers first; the rest get an "Add bot" button.
  return c.json(guilds.map((g) => ({ ...g, botPresent: present.has(g.id) })).sort((a, b) => Number(b.botPresent) - Number(a.botPresent)));
});

app.get("/api/guilds/:guildId/settings", async (c) => {
  const id = c.get("guildId");
  const [settings, premium] = await Promise.all([getSettings(id), hasPremium(id)]);
  return c.json({ settings, premium });
});

app.get("/api/guilds/:guildId/resources", async (c) => {
  if (c.req.query("refresh") === "1") invalidateResources(c.get("guildId"));
  const r = await guildResources(c.get("guildId"), BOT_USER_ID);
  return c.json({
    channels: r.channels.map((ch) => ({ id: ch.id, name: ch.name, parentId: ch.parent_id, type: ch.type })),
    roles: r.roles.map((ro) => ({ id: ro.id, name: ro.name, color: ro.color, assignable: assignable(ro, r.botTopRole), managed: ro.managed })),
  });
});

const SettingsPatch = z.object({
  version: z.number().int().positive(),
  welcome_channel_id: z.string().regex(/^\d{17,20}$/).nullable().optional(),
  welcome_message: z.string().min(1).max(1000).optional(),
  log_channel_id: z.string().regex(/^\d{17,20}$/).nullable().optional(),
  autorole_id: z.string().regex(/^\d{17,20}$/).nullable().optional(),
  levelling_enabled: z.boolean().optional(),
  card_theme: z.string().max(32).optional(),
}).strict(); // unknown keys are an error, so the column allow-list is exactly these keys

app.put("/api/guilds/:guildId/settings", async (c) => {
  const guildId = c.get("guildId");
  const parsed = SettingsPatch.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "invalid", issues: parsed.error.issues }, 400);
  const { version, ...patch } = parsed.data;

  // Validate IDs against the real guild, not just their shape.
  const r = await guildResources(guildId, BOT_USER_ID);
  const channelIds = new Set(r.channels.map((ch) => ch.id));
  for (const key of ["welcome_channel_id", "log_channel_id"] as const) {
    const v = patch[key];
    if (v && !channelIds.has(v)) return c.json({ error: `${key}: channel not found or not visible to the bot` }, 400);
  }
  if (patch.autorole_id) {
    const role = r.roles.find((ro) => ro.id === patch.autorole_id);
    if (!role || !assignable(role, r.botTopRole)) return c.json({ error: "autorole_id: the bot can't assign that role" }, 400);
  }
  // Premium gating happens on the server; the UI only mirrors it.
  if (patch.card_theme && patch.card_theme !== "default") {
    if (!PREMIUM_THEMES.has(patch.card_theme)) return c.json({ error: "unknown theme" }, 400);
    if (!(await hasPremium(guildId))) return c.json({ error: "premium required", upgrade: true }, 402);
  }
  const result = await updateSettings(guildId, c.get("session").user_id, version, patch);
  if (result === "conflict") return c.json({ error: "conflict", settings: await getSettings(guildId) }, 409);
  return c.json({ settings: result });
});

app.get("/api/guilds/:guildId/audit", async (c) => c.json(await auditFor(c.get("guildId"))));

app.post("/api/logout", async (c) => {
  const s = c.get("session");
  if (s.refresh_enc) await revoke(cfg, decrypt(s.refresh_enc));
  await destroySession(s.id_hash);
  deleteCookie(c, COOKIE, { path: "/", secure: ORIGIN.startsWith("https://") });
  return c.json({ ok: true });
});

app.onError((err, c) => {
  console.error("dashboard error", err);
  return c.json({ error: "internal" }, 500);
});

serve({ fetch: app.fetch, port: Number(process.env.PORT ?? 8787) });
```

Front-end call pattern (any framework): load `/api/me` once to get the CSRF token, then

```ts
// Not run — check before use.
await fetch(`/api/guilds/${guildId}/settings`, {
  method: "PUT",
  headers: { "Content-Type": "application/json", "x-csrf-token": me.csrf },
  body: JSON.stringify({ version: settings.version, log_channel_id: "123456789012345678" }),
});
// 409 conflict -> show "Someone else changed these settings" with the returned values and a reload button
// 402 premium required -> open the upgrade panel
```

Status codes the UI should handle: `401` → redirect to `/auth/login?return_to=…`; `403` → "You no longer manage this server"; `409` with `invite: true` → "Add the bot" button; `409` conflict → merge dialog; `402` → upgrade.

---

## 8. Bot side: live settings and bot_guilds

### src/bot/live-settings.ts
Type-checked 2026-12-01 (discord.js 14.28.1, pg 8.23.1). The trigger side was verified on PGlite; this `pg` LISTEN client itself was not run (PGlite's socket server accepts only one connection at a time).
```ts
import { type Client, Events } from "discord.js";
import pg from "pg";

/** Per-process settings cache. Short TTL as a safety net if a notification is ever missed. */
const cache = new Map<string, { at: number; value: Record<string, unknown> }>();
const TTL_MS = 5 * 60_000;

export async function settingsFor(pool: pg.Pool, guildId: string): Promise<Record<string, unknown>> {
  const hit = cache.get(guildId);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value;
  const r = await pool.query<Record<string, unknown>>("SELECT * FROM guild_settings WHERE guild_id = $1", [guildId]);
  const value = r.rows[0] ?? {};
  cache.set(guildId, { at: Date.now(), value });
  return value;
}

/**
 * One dedicated connection (not from the pool) that LISTENs. Reconnects with backoff and clears the whole
 * cache after a reconnect, because notifications sent while disconnected are lost.
 */
export async function listenForSettings(connectionString: string): Promise<void> {
  let delay = 1_000;
  for (;;) {
    const client = new pg.Client({ connectionString });
    try {
      await client.connect();
      cache.clear();
      client.on("notification", (msg) => {
        if (msg.channel === "guild_settings" && msg.payload) cache.delete(msg.payload);
      });
      await client.query("LISTEN guild_settings");
      delay = 1_000;
      await new Promise<void>((_, reject) => {
        client.on("error", reject);
        client.on("end", () => reject(new Error("listener connection ended")));
      });
    } catch (err) {
      console.error("settings listener", (err as Error).message);
      await client.end().catch(() => undefined);
      await new Promise((r) => setTimeout(r, delay));
      delay = Math.min(delay * 2, 30_000);
    }
  }
}

/** Keep bot_guilds accurate so the dashboard knows where the bot is. */
export function trackGuilds(client: Client, pool: pg.Pool): void {
  client.on(Events.GuildCreate, (g) => void pool.query(
    `INSERT INTO bot_guilds (guild_id, name, icon) VALUES ($1, $2, $3)
     ON CONFLICT (guild_id) DO UPDATE SET name = $2, icon = $3`, [g.id, g.name, g.icon]));
  client.on(Events.GuildUpdate, (_, g) => void pool.query("UPDATE bot_guilds SET name = $2, icon = $3 WHERE guild_id = $1", [g.id, g.name, g.icon]));
  client.on(Events.GuildDelete, (g) => {
    if (g.available) void pool.query("DELETE FROM bot_guilds WHERE guild_id = $1", [g.id]); // unavailable = outage, not a removal
  });
}
```

Notes:
- `GuildCreate` fires for every guild at start-up as well as on joins, so the table self-heals after downtime. Guilds removed while the bot was offline need a reconciliation job (compare the cached guild ids after all shards are ready and delete the rest, per shard range).
- `GuildDelete` with `available === false` means a Discord outage for that guild; deleting the row would make the dashboard tell admins to re-invite the bot.
- Using **PgBouncer in transaction mode**? `LISTEN` doesn't work through it; connect the listener directly to Postgres.
- Several bot processes each run one listener; Postgres fans the notification out to all of them.

---

## 9. Premium gating and entitlements

| Rule | Why |
|---|---|
| Gate on the **server** (API returns 402), mirror in the UI | UI checks are bypassable |
| Source of truth: entitlements synced from Discord events (`ENTITLEMENT_CREATE/UPDATE/DELETE`) into `entitlements`, plus a nightly `GET /applications/{app}/entitlements` reconciliation | Events can be missed during downtime |
| Downgrade behaviour: keep premium settings stored but stop applying them, and show "Premium expired: theme reset to default" | Users resubscribe without reconfiguring |
| External payments (Stripe, Patreon): write rows into the same `entitlements` table with your own ids | One check for all sources |
| Price parity | Discord's Monetization Requirements expect parity with prices offered elsewhere; see [[Discord Bot Monetisation and Growth]] |

---

## 10. Audit log

- Every write stores `{ field: { from, to } }` in `dash_audit` with the Discord user id and time.
- Show it on a per-server "Activity" page (newest first, filter by user), and post a compact summary to the server's log channel from the bot: "**alex** changed log channel #old → #new on the dashboard".
- Keep audit rows for a stated period (for example 180 days) and delete them on bot removal plus a grace period; they contain user ids ([[GDPR and Data Protection for Small Apps]]).
- Don't log secrets or the full welcome message history if it can contain personal data; store diffs of settings only.

---

## 11. Security checklist (dashboard-specific)

| Threat | Control in this build |
|---|---|
| Session hijack via DB leak | Only `sha256(sid)` stored |
| Session fixation | New session id at every login; old one destroyed |
| Cookie theft by script | `HttpOnly`; strict CSP via `secureHeaders` |
| Cross-site writes | `SameSite=Lax` + Origin check + CSRF header token |
| IDOR (editing another server's settings) | `requireGuild` on every `/api/guilds/:guildId/*` route, re-validated against a ≤5-minute-old guild list |
| Stale permissions | Guild list refresh every 5 minutes; forced refresh for destructive actions |
| Mass assignment | zod `.strict()`; columns come from the schema keys only |
| Injection via IDs | Snowflake regex + existence check against the guild's channels/roles |
| Token theft | Tokens AES-256-GCM encrypted at rest with a key outside the DB; revoked on logout |
| Open redirect | `return_to` must be a relative path |
| Clickjacking | `frame-ancestors 'none'` |
| Brute-force/abuse | Rate limit `/auth/*` and `/api/*` per IP and per user (a reverse proxy or a Hono rate-limit middleware) |
| Bot token exposure | Dashboard uses it server-side only; consider a read-only proxy in the bot so the web tier never holds it |

---

## What great looks like
- [ ] Login uses state + S256 PKCE; state is single-use and expires in 10 minutes.
- [ ] Tokens never reach the browser; stored encrypted or revoked right after use.
- [ ] Guild list = owner/Administrator/Manage Server **and** bot present; re-checked per request with a short cache.
- [ ] `__Host-` cookie, hashed session ids, 24 h idle and 7 day absolute expiry, CSRF on every write.
- [ ] Settings API validates shape (zod) and existence (real channels/roles), handles conflicts, writes an audit diff.
- [ ] Bot applies changes within a second via LISTEN/NOTIFY, with a TTL fallback and reconnect.
- [ ] Premium gated server-side with entitlements reconciled nightly.
- [ ] UI follows [[Discord Bot Dashboard and Website UI References]]: server picker with icons, "Add bot" for missing servers, grouped channel pickers, disabled roles with reasons, unsaved-changes bar, activity page.

---

## Worked example: dashboard for a moderation + welcome bot in 3,000 servers

1. Pages: server picker → overview (bot status, premium badge) → Welcome, Logging, Auto-role, Levelling → Activity.
2. Data: one `guild_settings` row per guild with `version`; the bot caches settings for 5 minutes and drops them on notification.
3. Performance: `/api/guilds` reads the session's cached list (no Discord call most of the time); `/resources` hits Discord at most once per guild per minute.
4. A mod with Manage Server loses the role: within 5 minutes their dashboard requests start returning 403, and the UI sends them back to the server picker.
5. Two admins edit Logging at the same time: the second save gets 409 with the current values; the UI shows "Changed by alex just now" (from the audit row) and lets them reapply.
6. Premium: themes and extra log channels return 402 for free servers; the upgrade button links to the app's store page.

## Second worked example: a public leaderboard site with optional login

A different product: most visitors aren't admins.

- Public pages (`/l/:guildId`) render the leaderboard without login if the server enabled "public leaderboard" in settings (default off for privacy).
- Login is only needed to see "your rank" and to opt out of appearing publicly (`hidden` flag per member).
- The user's guild list isn't needed for public pages; scope `identify` alone is enough for "your rank", which lowers the consent burden.
- Cache leaderboard pages at the edge for 60 s; never cache responses that depend on the session.

---

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| Storing the Discord access token in a cookie or `localStorage` | Any XSS or leaked cookie gives the attacker the user's Discord token | Server-side, encrypted; or revoke after login |
| Checking Manage Server only on the server-list page | IDOR: any logged-in user can PUT settings for any guild id | `requireGuild` on every guild route |
| `parseInt(permissions)` | Permission bitfields exceed 2^53; bits get lost | `BigInt(permissions)` |
| Calling `GET /users/@me/guilds` on every request | User rate limits and slow pages | Cache in the session for a few minutes |
| No `state` (or a static one) | Login CSRF | Random, single-use, stored server-side |
| Trusting channel/role IDs from the client | Logs posted to channels in other servers, roles the bot can't give | Validate against the guild's resources |
| Polling the DB from the bot every N seconds for settings | Load and lag | LISTEN/NOTIFY or Redis pub/sub |
| Using the bot's `/users/@me/guilds` to check presence for big bots | Pagination pain; `shard` parameter required for large-bot-sharding apps since 2026-09-15 | `bot_guilds` table |
| JSON body on the token endpoint | Discord rejects it | `application/x-www-form-urlencoded` |
| Premium checks only in React | Anyone can call the API | Server-side 402 |

---

## FAQ

**Do I need PKCE if I have a client secret?** OAuth 2.1 recommends PKCE for all clients; it protects against code interception even for confidential clients. Discord accepts a PKCE `code_verifier` on the token request. Sending the secret as well is fine for a server-side dashboard.

**Should I keep the user's tokens at all?** Only to refresh the guild list without forcing re-login. If you're happy to ask users to log in again daily, fetch guilds at login, store the list, and revoke the tokens immediately. That's the smallest blast radius.

**Can I check a member's exact channel permissions?** The user token with `guilds` only gives the guild-level `permissions` bitfield. For channel-level checks use the bot (it can compute member permissions), or the member/role permission endpoints added in the 2026-10-30 changelog (as recorded in [[Discord Bot Architecture and Scaling]]; endpoint details **unverified** here).

**Next.js / SvelteKit instead of Hono?** Same design: server-side OAuth callback, httpOnly session cookie, server actions or API routes with the same guards. Avoid NextAuth-style JWT sessions that put Discord tokens in the cookie.

**How do I let users add the bot from the dashboard?** Link to the install URL with `guild_id` and `disable_guild_select=true`; after the bot joins, `GuildCreate` inserts into `bot_guilds` and the dashboard can poll `/api/guilds` for a few seconds to flip the card.

---

## Pitfalls

| Pitfall | Fix |
|---|---|
| `__Host-` cookie silently not set on `http://localhost` | It requires `Secure`; use a plain name in development (the code does) |
| `prompt=none` loops when consent is needed | Discord shows consent anyway for new scopes; if you change scopes, send `prompt=consent` once |
| Notifications lost during a bot restart | Listener clears the cache on reconnect; TTL fallback covers the rest |
| PgBouncer transaction pooling breaks `LISTEN` | Direct connection for the listener |
| Guild icons broken | Build CDN URLs `https://cdn.discordapp.com/icons/{id}/{icon}.png?size=64`; allow `cdn.discordapp.com` in CSP `img-src` |
| Huge guild lists for users in 200 servers | Sort bot-present first, add search |
| Settings saved but the bot still uses old values | Check the bot reads through `settingsFor` everywhere, not a startup copy |

## Unverified / changes fast
- Whether Discord validates `code_challenge` on the authorize URL for confidential clients exactly as RFC 7636 describes: the docs page documents the `code_verifier` side; test once against Discord before relying on PKCE failures as a signal.
- `GET /users/@me/guilds` `limit` maximum (200) and response fields are from memory; check the Users resource page.
- The 2026-10-30 permission endpoints and the 2026-09-15 `shard` parameter rule come from the vault's changelog summary in [[Discord Bot Architecture and Scaling]].
- hono 4.13.23, @hono/node-server 2.1.11 were npm `latest` on 2026-12-01; the cookie and secure-headers helper APIs are stable but check majors.

## Real-world references
- **MEE6, Carl-bot, Dyno, Arcane, Sapphire:** server picker with "Add bot", module toggles, channel/role pickers, premium badges.
- **YAGPDB:** open-source dashboard (Go) worth reading for its guild authorisation middleware.
- UI specs and screenshots: [[Discord Bot Dashboard and Website UI References]].

## Sources
- Discord OAuth2 docs (docs.discord.com/developers/topics/oauth2, fetched 2026-12-01): token endpoint form-encoding only, `expires_in` examples of 604800, refresh grant, `prompt` values `consent`/`none`, revoke endpoint revoking all tokens of an authorization, PKCE `code_verifier` accepted with auth method `none`.
- RFC 7636 (PKCE): S256 challenge = BASE64URL(SHA256(verifier)); verifier 43–128 characters. The appendix example (verifier `dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk` → challenge `E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM`) was asserted in the 2026-12-01 test.
- npm registry 2026-12-01: hono 4.13.23, @hono/node-server 2.1.11, discord.js 14.28.1, pg 8.23.1, zod 4.6.7.
- Channel obfuscation (2026-11-16) and permission splits, from [[Discord Bot Architecture and Scaling]].

## Related
- [[Discord Bot Dashboard and Website UI References]] · [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]] · [[Discord Bot Security, Permissions and Abuse Prevention]]
- [[Discord Bot Monetisation and Growth]] · [[Running a Large Sharded Discord Bot - Operations Runbook]] · [[Discord Bot Architecture and Scaling]]
- [[Auth Protocols OAuth OIDC JWT and Passkeys]] · [[Web Security - OWASP Top 10 2025, CSP and Headers]] · [[Node and TypeScript APIs with Hono and Fastify]]
- [[App Types Playbook MOC]]
