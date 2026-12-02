---
created: 2026-12-01
updated: 2026-12-01
tags: [software, app-types, discord, economy, games, postgres, anti-exploit]
source: claude-chat
cssclasses: [sec-apptypes]
type: walkthrough
summary: "Complete build of a Discord bot economy on discord.js 14.28 and Postgres: wallets with an idempotent ledger, daily streaks, transfers with tax, a shop with stock and role items, chance games (coinflip and button blackjack) that stay on the safe side of UK/US/EU gambling law and Discord policy, trading with escrow, balancing (faucets vs sinks) and an anti-exploit checklist."
use-when: ["adding currency, a shop or inventory to a Discord bot", "building coinflip, slots or blackjack style minigames without breaking gambling law or Discord policy", "stopping duplication, race-condition and alt-farming exploits in a bot economy", "balancing an economy that is inflating", "designing a premium tier for an economy bot without selling chance"]
stack: [discordjs, typescript, nodejs, postgres, components-v2]
level: advanced
verified: 2026-12-01
---

# Discord Economy, Shop and Minigames System Build

> [!summary] TL;DR
> - **Money is a ledger, not a number.** Every change is one row in `eco_ledger` with a unique `(ref, user_id)` where `ref` is the interaction id, plus an atomic `UPDATE ... WHERE balance + delta >= 0`. That one pattern kills double-spends, double-clicks, retries and races across shards.
> - **Never let chance meet real money.** The legal test in the UK, most US states and the EU is roughly *stake of value + chance + prize of value*. Keep the currency used in games **not purchasable with real money, not cash-outable and not tradeable for anything of value**. Sell cosmetics and convenience, never coins that feed a coinflip. Discord's own policies ban gambling with real-world value and list "simulated casinos" as prohibited in server monetisation and ads (checked 2026-12-01).
> - **Games are server-side state machines.** RNG from `node:crypto` `randomInt`, game state in a database row with a unique "one active game per user" index, buttons whose `customId` carries the game id and owner id, settlement paid exactly once by an idempotent ref.
> - **Design for inflation from day one.** Every faucet (daily, work, wins) needs a sink (shop, tax, house edge, upgrades, decay). Track total supply per day; if it grows faster than active users, add sinks before you nerf rewards.
> - **Ship chance games off by default.** A per-server `games_enabled` switch, bet caps, and a clear "virtual coins, no real value" line keep admins in control and keep you out of App Directory trouble.

## Use this note when
- You are adding a wallet, `/daily`, `/pay`, a shop, inventory, coinflip or blackjack to a Discord bot.
- An economy is being exploited (duplicated coins, negative balances, alts farming dailies) or is inflating.
- You want a premium tier for an economy bot and need to know what you can safely sell.

Read instead:
- The basic atomic `/daily` and `/pay` inside a full community bot → [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]] (this note goes much deeper).
- Exploit and permission threat model for all features → [[Discord Bot Security, Permissions and Abuse Prevention]].
- Premium Apps SKUs, entitlements and fees → [[Discord Bot Monetisation and Growth]].
- Levelling and leaderboards → [[Discord Levelling, XP and Leaderboards Build]].
- Same issues on Roblox (loot boxes, paid random items) → [[Monetisation Policy, Safety and Age Rules]].

Part of [[App Types Playbook MOC]].

---

## 1. Design decisions before code

| Decision | Option A | Option B | Pick A when | Pick B when |
|---|---|---|---|---|
| Scope | **Per-server** wallets (`scope = guild_id`) | **Global** wallets (`scope = 'global'`) | Admins run their own shop, roles and events (UnbelievaBoat model) | The bot itself is the game and users carry progress between servers (Dank Memer, OwO, Pokétwo) |
| Currencies | One soft currency | Soft + premium currency | Almost always | Only if the premium currency **cannot** enter chance games or be traded (see section 2) |
| Storage of money | `BIGINT` integers | Decimals/floats | Always integers | Never floats; 0.1 + 0.2 bugs become exploits |
| Chance games | Off by default, admin enables | On everywhere | Per-server bots, App Directory listing | Never; at minimum let admins turn them off |
| Trading | None | Two-sided escrow trades | Small or per-server economies | Collectible economies where trading *is* the game (Pokétwo market, Mudae trades) |
| Item model | Fixed catalogue in code | Admin-defined items in DB | Global bot game | Per-server shops with role rewards |

Rules of thumb:
- A **global economy** must be balanced by you; a **per-server** one is balanced by each admin, so give them tools (reset, set rewards, tax rate, item prices) rather than hard-coded numbers.
- Decide the **cap** on balances (this build uses 10^12). A cap keeps numbers inside JavaScript's safe integer range and makes overflow exploits impossible.
- Write down the **faucets and sinks** table (section 9) before writing `/work`.

---

## 2. Law and policy: what keeps a bot economy legal

Not legal advice. The pattern below is how established bots stay safe; check with a lawyer before selling anything near a chance mechanic.

### The three-part test

Most gambling laws need all three: **consideration** (you pay or stake something of value), **chance** (the outcome is mainly luck), and **a prize of value**. Remove any one and it is usually not gambling. Virtual coins that cannot be bought, sold or cashed out are generally treated as having no value, which is why free-to-play coin games are common.

| Region | Key rule | What it means for a bot |
|---|---|---|
| **UK** | Gambling Act 2005: gaming for a "prize" means money or money's worth. The Gambling Commission prosecuted operators of FIFA-coin betting sites in 2017 because those coins could be traded for cash on third-party markets. In-game items that **cannot be cashed out** have mostly been treated as outside the Act; the 2022 government response on loot boxes chose industry self-regulation over new law. | If users can sell coins or items for real money (even on an unofficial market you tolerate), coin games can become gambling. Ban real-money trading in your terms and act on it |
| **US** | State law; generally prize + chance + consideration. In *Kater v. Churchill Downs* (9th Cir., 2018) virtual casino chips bought with real money were held to be a "thing of value" under Washington law because they extended play. Social-casino class actions followed | **Never sell the currency that is used to play chance games**, even indirectly (premium coin packs, "bonus spins") |
| **EU** | National law. Belgium's Gaming Commission said in 2018 that paid loot boxes are illegal gambling; the Netherlands enforced against some then lost on appeal in 2022; other states rely on consumer law (the EU Digital Fairness Act proposal targets manipulative design, **unverified** status) | Paid random rewards are the risk. Free random rewards with non-cashable currency are the common safe pattern |
| **Discord** | Gambling Policy Explainer: no wagering of real-world value for prizes of real-world value. Server Monetization Policy and Ads Policy list simulated casinos as prohibited to sell/promote (checked 2026-12-01) | Do not sell access to coin games, do not sell coins that feed them, do not advertise the bot as a casino |

### Safe pattern (what Dank Memer, OwO and UnbelievaBoat-style bots do)

- [ ] Currency is earned by playing, never bought. Premium buys **cosmetics, convenience, extra slots, server-wide perks**, not coins or bets.
- [ ] Terms forbid selling coins/items/accounts for real money; you ban traders you find.
- [ ] No cash-out, no gift cards, no crypto, no "redeem for Nitro" prizes paid in coins.
- [ ] Chance games are clearly labelled as using virtual coins with no real value.
- [ ] A per-server switch turns games off; servers aimed at children should leave it off.
- [ ] If you sell anything random (a Premium App consumable that grants a random item), publish odds and check the region rules first; most bots avoid this entirely.

---

## 3. Data model (Postgres)

Ran on PGlite (embedded Postgres) 2026-12-01 together with the services below. PostgreSQL 13+ (`gen_random_uuid()` is built in from 13).

```sql
-- sql/economy.sql
CREATE TABLE IF NOT EXISTS eco_settings (
  scope          TEXT PRIMARY KEY,                    -- guild id, or 'global'
  games_enabled  BOOLEAN NOT NULL DEFAULT FALSE,      -- chance games off until an admin enables them
  max_bet        BIGINT  NOT NULL DEFAULT 10000 CHECK (max_bet > 0),
  pay_tax_bps    INT     NOT NULL DEFAULT 200 CHECK (pay_tax_bps BETWEEN 0 AND 5000), -- 2% transfer tax (a sink)
  currency_name  TEXT    NOT NULL DEFAULT 'coins',
  currency_emoji TEXT    NOT NULL DEFAULT '🪙'
);

CREATE TABLE IF NOT EXISTS eco_wallets (
  scope         TEXT NOT NULL,
  user_id       TEXT NOT NULL,
  balance       BIGINT NOT NULL DEFAULT 0 CHECK (balance >= 0 AND balance <= 1000000000000),
  daily_streak  INT NOT NULL DEFAULT 0,
  last_daily_at TIMESTAMPTZ,
  frozen        BOOLEAN NOT NULL DEFAULT FALSE,       -- set by staff during an exploit investigation
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (scope, user_id)
);
CREATE INDEX IF NOT EXISTS eco_wallets_rich_idx ON eco_wallets (scope, balance DESC);

-- Append-only. (ref, user_id) unique = every interaction can move a given user's money at most once.
CREATE TABLE IF NOT EXISTS eco_ledger (
  id            BIGSERIAL PRIMARY KEY,
  scope         TEXT NOT NULL,
  user_id       TEXT NOT NULL,
  delta         BIGINT NOT NULL CHECK (delta <> 0),
  kind          TEXT NOT NULL,                         -- daily, pay_out, pay_in, buy:<item>, bj_bet, bj_win ...
  ref           TEXT NOT NULL,
  balance_after BIGINT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (ref, user_id)
);
CREATE INDEX IF NOT EXISTS eco_ledger_user_idx ON eco_ledger (scope, user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS eco_ledger_day_idx  ON eco_ledger (scope, created_at);

CREATE TABLE IF NOT EXISTS eco_items (
  scope        TEXT NOT NULL,
  item_key     TEXT NOT NULL CHECK (item_key ~ '^[a-z0-9_]{2,32}$'),
  name         TEXT NOT NULL,
  description  TEXT NOT NULL DEFAULT '',
  price        BIGINT NOT NULL CHECK (price > 0),
  stock        INT CHECK (stock IS NULL OR stock >= 0), -- NULL = unlimited
  max_per_user INT NOT NULL DEFAULT 0,                  -- 0 = unlimited
  role_id      TEXT,                                    -- set = buying grants this role
  enabled      BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (scope, item_key)
);

CREATE TABLE IF NOT EXISTS eco_inventory (
  scope    TEXT NOT NULL,
  user_id  TEXT NOT NULL,
  item_key TEXT NOT NULL,
  qty      INT NOT NULL CHECK (qty >= 0),
  PRIMARY KEY (scope, user_id, item_key),
  FOREIGN KEY (scope, item_key) REFERENCES eco_items (scope, item_key) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS eco_cooldowns (
  scope    TEXT NOT NULL,
  user_id  TEXT NOT NULL,
  action   TEXT NOT NULL,
  ready_at TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (scope, user_id, action)
);

CREATE TABLE IF NOT EXISTS eco_games (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scope      TEXT NOT NULL,
  user_id    TEXT NOT NULL,
  game       TEXT NOT NULL,
  bet        BIGINT NOT NULL CHECK (bet > 0),
  state      JSONB NOT NULL,
  status     TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'settled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL
);
-- One unfinished game per user per scope: double-clicking "Play" can't open two games.
CREATE UNIQUE INDEX IF NOT EXISTS eco_games_one_active ON eco_games (scope, user_id) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS eco_games_expiry ON eco_games (expires_at) WHERE status = 'active';
```

Why each piece exists:

| Piece | Exploit it blocks |
|---|---|
| `CHECK (balance >= 0)` | Any code path that forgets the guard still can't create debt |
| `UNIQUE (ref, user_id)` on the ledger | Discord retries, double-clicks, two shards handling the same event, replayed component clicks |
| `balance_after` | Auditing: you can replay a user's history and spot impossible jumps |
| `frozen` | Staff can stop a suspected exploiter instantly without deleting evidence |
| Partial unique index on active games | Opening two games to pick the better one |
| `stock` with row lock | Overselling limited items when 50 people click Buy at once |

---

## 4. Database helper and the wallet service

Type-checked 2026-12-01 (tsc 7.0.2 strict, discord.js 14.28.1, pg 8.23.1) and integration-tested against PGlite through `pg`: two simultaneous `/daily` pay once, a replayed `/pay` is refused, overdraft refused, limited stock sells out, a second blackjack game is refused, a bystander can't act, a double-clicked Stand settles once, and the ledger sum equals the wallet balance. Not run against live Discord. Node 22.12+, `pg` 8.x, ESM.

### src/db.ts
```ts
import pg from "pg";

// BIGINT (type 20) arrives as a string by default. Parse it, but refuse anything outside the safe range.
pg.types.setTypeParser(20, (v: string) => {
  const n = Number(v);
  if (!Number.isSafeInteger(n)) throw new RangeError(`int8 outside safe range: ${v}`);
  return n;
});

export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 10 });

/** Run fn inside one transaction. Any throw rolls everything back, including ledger rows. */
export async function tx<T>(fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    const out = await fn(c);
    await c.query("COMMIT");
    return out;
  } catch (err) {
    await c.query("ROLLBACK");
    throw err;
  } finally {
    c.release();
  }
}
```

### src/economy/rules.ts (pure, unit-test this)
Type-checked 2026-12-01 (tsc 7.0.2 strict); `dailyReward` and `parseAmount` were exercised by the PGlite test above.
```ts
export const MAX_BALANCE = 1_000_000_000_000;
export const DAILY_BASE = 250;
export const STREAK_BONUS = 25;
export const STREAK_CAP = 30;
/** 20 h, not 24 h, so people can claim at roughly the same time each day without drifting later. */
export const DAILY_COOLDOWN_MS = 20 * 3_600_000;
/** Miss less than 48 h and the streak survives. */
export const STREAK_GRACE_MS = 48 * 3_600_000;

export type DailyResult = { ok: true; amount: number; streak: number } | { ok: false; nextAt: Date };

export function dailyReward(last: Date | null, streak: number, now: Date): DailyResult {
  if (last && now.getTime() - last.getTime() < DAILY_COOLDOWN_MS) {
    return { ok: false, nextAt: new Date(last.getTime() + DAILY_COOLDOWN_MS) };
  }
  const kept = last !== null && now.getTime() - last.getTime() <= STREAK_GRACE_MS;
  const next = kept ? Math.min(streak + 1, STREAK_CAP) : 1;
  return { ok: true, amount: DAILY_BASE + STREAK_BONUS * (next - 1), streak: next };
}

/** Parse "1000", "1k", "2.5k", "1m" or "all". Returns null for anything else. */
export function parseAmount(raw: string, balance: number): number | null {
  const s = raw.trim().toLowerCase();
  if (s === "all" || s === "max") return balance > 0 ? balance : null;
  const m = /^(\d+(?:\.\d+)?)([km]?)$/.exec(s);
  if (!m) return null;
  const mult = m[2] === "k" ? 1_000 : m[2] === "m" ? 1_000_000 : 1;
  const n = Math.floor(Number(m[1]) * mult);
  return Number.isSafeInteger(n) && n > 0 && n <= MAX_BALANCE ? n : null;
}

export function taxOf(amount: number, bps: number): number {
  return Math.floor((amount * bps) / 10_000);
}
```

### src/economy/wallet.ts
Type-checked 2026-12-01 (tsc 7.0.2 strict) and covered by the PGlite integration test above.
```ts
import type { PoolClient } from "pg";
import { tx } from "../db.js";
import { dailyReward, MAX_BALANCE, taxOf } from "./rules.js";

export type EconomyErrorCode = "insufficient" | "duplicate" | "cooldown" | "limit" | "not_found" | "sold_out" | "frozen" | "self";

export class EconomyError extends Error {
  constructor(public readonly code: EconomyErrorCode, public readonly detail?: string) {
    super(code);
  }
}

export interface Settings {
  games_enabled: boolean;
  max_bet: number;
  pay_tax_bps: number;
  currency_name: string;
  currency_emoji: string;
}

export async function getSettings(c: PoolClient, scope: string): Promise<Settings> {
  await c.query("INSERT INTO eco_settings (scope) VALUES ($1) ON CONFLICT DO NOTHING", [scope]);
  const r = await c.query<Settings>(
    "SELECT games_enabled, max_bet, pay_tax_bps, currency_name, currency_emoji FROM eco_settings WHERE scope = $1",
    [scope],
  );
  return r.rows[0]!;
}

async function ensureWallet(c: PoolClient, scope: string, userId: string): Promise<void> {
  await c.query("INSERT INTO eco_wallets (scope, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING", [scope, userId]);
}

/**
 * Apply one signed balance change inside an open transaction and log it.
 * - Debits fail unless the balance covers them; credits fail above MAX_BALANCE.
 * - A repeated (ref, user) throws "duplicate"; the caller's transaction then rolls back the UPDATE too.
 */
export async function applyDelta(
  c: PoolClient, scope: string, userId: string, delta: number, kind: string, ref: string,
): Promise<number> {
  if (!Number.isSafeInteger(delta) || delta === 0) throw new RangeError("delta must be a non-zero safe integer");
  await ensureWallet(c, scope, userId);
  const r = await c.query<{ balance: number; frozen: boolean }>(
    `UPDATE eco_wallets SET balance = balance + $3
      WHERE scope = $1 AND user_id = $2 AND NOT frozen
        AND balance + $3 >= 0 AND balance + $3 <= $4
      RETURNING balance, frozen`,
    [scope, userId, delta, MAX_BALANCE],
  );
  const row = r.rows[0];
  if (!row) {
    const f = await c.query<{ frozen: boolean }>("SELECT frozen FROM eco_wallets WHERE scope = $1 AND user_id = $2", [scope, userId]);
    if (f.rows[0]?.frozen) throw new EconomyError("frozen");
    throw new EconomyError(delta < 0 ? "insufficient" : "limit");
  }
  const ins = await c.query(
    `INSERT INTO eco_ledger (scope, user_id, delta, kind, ref, balance_after)
     VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (ref, user_id) DO NOTHING`,
    [scope, userId, delta, kind, ref, row.balance],
  );
  if (ins.rowCount === 0) throw new EconomyError("duplicate");
  return row.balance;
}

export async function getBalance(scope: string, userId: string): Promise<number> {
  return tx(async (c) => {
    const r = await c.query<{ balance: number }>("SELECT balance FROM eco_wallets WHERE scope = $1 AND user_id = $2", [scope, userId]);
    return r.rows[0]?.balance ?? 0;
  });
}

export async function claimDaily(scope: string, userId: string, ref: string, now = new Date()) {
  return tx(async (c) => {
    await ensureWallet(c, scope, userId);
    // FOR UPDATE serialises two simultaneous /daily calls on this row.
    const r = await c.query<{ daily_streak: number; last_daily_at: Date | null }>(
      "SELECT daily_streak, last_daily_at FROM eco_wallets WHERE scope = $1 AND user_id = $2 FOR UPDATE",
      [scope, userId],
    );
    const w = r.rows[0]!;
    const res = dailyReward(w.last_daily_at, w.daily_streak, now);
    if (!res.ok) throw new EconomyError("cooldown", String(Math.floor(res.nextAt.getTime() / 1000)));
    await c.query(
      "UPDATE eco_wallets SET daily_streak = $3, last_daily_at = $4 WHERE scope = $1 AND user_id = $2",
      [scope, userId, res.streak, now],
    );
    const balance = await applyDelta(c, scope, userId, res.amount, "daily", ref);
    return { balance, amount: res.amount, streak: res.streak };
  });
}

/** Transfer with a tax sink. Locks both wallets in id order so A->B and B->A at once can't deadlock. */
export async function pay(scope: string, fromId: string, toId: string, amount: number, ref: string) {
  if (fromId === toId) throw new EconomyError("self");
  return tx(async (c) => {
    const s = await getSettings(c, scope);
    await ensureWallet(c, scope, fromId);
    await ensureWallet(c, scope, toId);
    await c.query(
      "SELECT 1 FROM eco_wallets WHERE scope = $1 AND user_id = ANY($2::text[]) ORDER BY user_id FOR UPDATE",
      [scope, [fromId, toId]],
    );
    const tax = taxOf(amount, s.pay_tax_bps);
    const fromBalance = await applyDelta(c, scope, fromId, -amount, "pay_out", ref);
    if (amount - tax > 0) await applyDelta(c, scope, toId, amount - tax, "pay_in", ref);
    return { fromBalance, received: amount - tax, tax };
  });
}

/** Generic per-action cooldown stored in the DB so it survives restarts and works across shards. */
export async function takeCooldown(c: PoolClient, scope: string, userId: string, action: string, seconds: number): Promise<void> {
  const r = await c.query<{ ready_at: Date }>(
    `INSERT INTO eco_cooldowns (scope, user_id, action, ready_at)
     VALUES ($1, $2, $3, now() + make_interval(secs => $4))
     ON CONFLICT (scope, user_id, action) DO UPDATE SET ready_at = EXCLUDED.ready_at
       WHERE eco_cooldowns.ready_at <= now()
     RETURNING ready_at`,
    [scope, userId, action, seconds],
  );
  if (!r.rows[0]) {
    const cur = await c.query<{ ready_at: Date }>(
      "SELECT ready_at FROM eco_cooldowns WHERE scope = $1 AND user_id = $2 AND action = $3", [scope, userId, action],
    );
    throw new EconomyError("cooldown", String(Math.floor((cur.rows[0]?.ready_at.getTime() ?? Date.now()) / 1000)));
  }
}
```

The `detail` on a `cooldown` error is a Unix timestamp so the reply can say "ready <t:1764600000:R>", which Discord renders in each viewer's time zone.

---

## 5. The shop

### src/economy/shop.ts
Type-checked 2026-12-01 (tsc 7.0.2 strict, discord.js 14.28.1, pg 8.23.1); covered by the PGlite test above.
```ts
import type { PoolClient } from "pg";
import { tx } from "../db.js";
import { applyDelta, EconomyError } from "./wallet.js";

export interface ItemRow {
  item_key: string;
  name: string;
  description: string;
  price: number;
  stock: number | null;
  max_per_user: number;
  role_id: string | null;
}

export async function listItems(scope: string, offset = 0, limit = 5): Promise<{ items: ItemRow[]; total: number }> {
  return tx(async (c) => {
    const items = await c.query<ItemRow>(
      `SELECT item_key, name, description, price, stock, max_per_user, role_id
         FROM eco_items WHERE scope = $1 AND enabled ORDER BY price, item_key OFFSET $2 LIMIT $3`,
      [scope, offset, limit],
    );
    const total = await c.query<{ n: number }>("SELECT count(*)::int AS n FROM eco_items WHERE scope = $1 AND enabled", [scope]);
    return { items: items.rows, total: total.rows[0]?.n ?? 0 };
  });
}

export async function searchItems(scope: string, query: string): Promise<Array<{ item_key: string; name: string; price: number }>> {
  return tx(async (c) => {
    const r = await c.query<{ item_key: string; name: string; price: number }>(
      `SELECT item_key, name, price FROM eco_items
        WHERE scope = $1 AND enabled AND (name ILIKE '%' || $2 || '%' OR item_key ILIKE '%' || $2 || '%')
        ORDER BY price LIMIT 25`,
      [scope, query],
    );
    return r.rows;
  });
}

/** Debit, decrement stock and add to inventory in ONE transaction. The item row lock stops overselling. */
export async function buyItem(scope: string, userId: string, itemKey: string, qty: number, ref: string) {
  if (!Number.isInteger(qty) || qty < 1 || qty > 100) throw new RangeError("qty 1-100");
  return tx(async (c: PoolClient) => {
    const it = (
      await c.query<ItemRow>(
        `SELECT item_key, name, description, price, stock, max_per_user, role_id
           FROM eco_items WHERE scope = $1 AND item_key = $2 AND enabled FOR UPDATE`,
        [scope, itemKey],
      )
    ).rows[0];
    if (!it) throw new EconomyError("not_found");
    if (it.stock !== null && it.stock < qty) throw new EconomyError("sold_out");
    if (it.role_id && qty !== 1) throw new EconomyError("limit", "Role items can only be bought once.");
    if (it.max_per_user > 0) {
      const owned = (
        await c.query<{ qty: number }>(
          "SELECT qty FROM eco_inventory WHERE scope = $1 AND user_id = $2 AND item_key = $3", [scope, userId, itemKey],
        )
      ).rows[0]?.qty ?? 0;
      if (owned + qty > it.max_per_user) throw new EconomyError("limit", `Max ${it.max_per_user} per person.`);
    }
    const cost = it.price * qty;
    if (!Number.isSafeInteger(cost)) throw new EconomyError("limit");
    const balance = await applyDelta(c, scope, userId, -cost, `buy:${itemKey}`, ref);
    if (it.stock !== null) {
      await c.query("UPDATE eco_items SET stock = stock - $3 WHERE scope = $1 AND item_key = $2", [scope, itemKey, qty]);
    }
    await c.query(
      `INSERT INTO eco_inventory (scope, user_id, item_key, qty) VALUES ($1, $2, $3, $4)
       ON CONFLICT (scope, user_id, item_key) DO UPDATE SET qty = eco_inventory.qty + EXCLUDED.qty`,
      [scope, userId, itemKey, qty],
    );
    return { balance, item: it, cost };
  });
}

/** Undo a purchase whose side effect (role grant) failed after commit. Idempotent via its own ref. */
export async function refundPurchase(scope: string, userId: string, item: ItemRow, cost: number, ref: string): Promise<void> {
  await tx(async (c) => {
    await applyDelta(c, scope, userId, cost, `refund:${item.item_key}`, `${ref}:refund`);
    await c.query(
      "UPDATE eco_inventory SET qty = GREATEST(qty - 1, 0) WHERE scope = $1 AND user_id = $2 AND item_key = $3",
      [scope, userId, item.item_key],
    );
    if (item.stock !== null) {
      await c.query("UPDATE eco_items SET stock = stock + 1 WHERE scope = $1 AND item_key = $2", [scope, item.item_key]);
    }
  });
}
```

**Role items:** Discord calls (adding a role) cannot join a database transaction. Commit the purchase first, then grant the role; if the grant fails (bot role below the item role, missing Manage Roles), run `refundPurchase` and tell the user. The reverse order (grant then charge) lets users keep the role when the charge fails.

---

## 6. Chance games: coinflip and blackjack

### Rules that make games fair and exploit-proof

| Rule | Why |
|---|---|
| RNG = `crypto.randomInt` | `Math.random()` is not meant for anything adversarial and is easier to reason about wrongly; `randomInt` is uniform with no modulo bias |
| The bet is debited **before** the outcome is computed, in the same transaction as the game row | Users can't see the result and then cancel |
| One active game per user (DB index) | No opening several hands and keeping the best |
| Buttons carry `gameId` and owner id; the handler re-checks the owner | Bystanders can't press your Hit |
| Settlement uses ref `game:<id>:settle` | A double-clicked Stand pays once |
| A house edge (coinflip pays 1.95×, blackjack dealer wins ties on 22+ rules) | The edge is your biggest automatic sink |
| Max bet per server, and games off by default | Limits blast radius of any bug; admins stay in control |
| Expired games are auto-settled as "stand" by a sweeper | Users can't leave a losing hand open forever to keep the bet locked |

### src/economy/cards.ts (pure, unit-test this)
Type-checked 2026-12-01 (tsc 7.0.2 strict, discord.js 14.28.1, pg 8.23.1).
```ts
import { randomInt } from "node:crypto";

/** Cards are 0..51; rank = card % 13 (0 = Ace ... 12 = King), suit = floor(card / 13). */
export function shuffledDeck(): number[] {
  const d = Array.from({ length: 52 }, (_, i) => i);
  for (let i = d.length - 1; i > 0; i--) {
    const j = randomInt(i + 1); // Fisher-Yates with an unbiased CSPRNG
    [d[i], d[j]] = [d[j]!, d[i]!];
  }
  return d;
}

export function handValue(cards: number[]): { total: number; soft: boolean } {
  let total = 0;
  let aces = 0;
  for (const c of cards) {
    const r = c % 13;
    if (r === 0) { aces++; total += 11; } else total += Math.min(r + 1, 10);
  }
  while (total > 21 && aces > 0) { total -= 10; aces--; }
  return { total, soft: aces > 0 };
}

const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const SUITS = ["♠", "♥", "♦", "♣"];
export const cardLabel = (c: number): string => `${RANKS[c % 13]}${SUITS[Math.floor(c / 13)]}`;

export interface BjState { deck: number[]; player: number[]; dealer: number[] }
export type BjOutcome = "blackjack" | "win" | "push" | "lose";

export function deal(): BjState {
  const deck = shuffledDeck();
  return { player: [deck.pop()!, deck.pop()!], dealer: [deck.pop()!, deck.pop()!], deck };
}

export function hit(s: BjState): BjState {
  const deck = [...s.deck];
  return { ...s, deck, player: [...s.player, deck.pop()!] };
}

/** Dealer draws to 17 and stands on soft 17. */
export function finish(s: BjState): { state: BjState; outcome: BjOutcome } {
  const deck = [...s.deck];
  const dealer = [...s.dealer];
  const p = handValue(s.player).total;
  const natural = s.player.length === 2 && p === 21;
  if (p > 21) return { state: { ...s, deck, dealer }, outcome: "lose" };
  while (handValue(dealer).total < 17) dealer.push(deck.pop()!);
  const d = handValue(dealer).total;
  const dealerNatural = s.dealer.length === 2 && handValue(s.dealer).total === 21;
  let outcome: BjOutcome;
  if (natural && !dealerNatural) outcome = "blackjack";
  else if (d > 21 || p > d) outcome = "win";
  else if (p === d) outcome = "push";
  else outcome = "lose";
  return { state: { ...s, deck, dealer }, outcome };
}

/** Total returned to the player (bet already taken). Blackjack pays 3:2, win 1:1, push refunds. */
export function payout(bet: number, o: BjOutcome): number {
  if (o === "blackjack") return bet + Math.floor((bet * 3) / 2);
  if (o === "win") return bet * 2;
  if (o === "push") return bet;
  return 0;
}
```

### src/economy/games.ts
Type-checked 2026-12-01 (tsc 7.0.2 strict, discord.js 14.28.1, pg 8.23.1); covered by the PGlite test above.
```ts
import { randomInt } from "node:crypto";
import { tx } from "../db.js";
import { type BjOutcome, type BjState, deal, finish, handValue, hit, payout } from "./cards.js";
import { applyDelta, EconomyError, getSettings } from "./wallet.js";

const GAME_TTL_MIN = 5;

async function checkBet(c: import("pg").PoolClient, scope: string, bet: number) {
  const s = await getSettings(c, scope);
  if (!s.games_enabled) throw new EconomyError("limit", "Games are turned off in this server.");
  if (bet > s.max_bet) throw new EconomyError("limit", `Max bet here is ${s.max_bet}.`);
  return s;
}

/** Coinflip pays 1.95x (2.5% house edge). Bet and result happen in one transaction. */
export async function coinflip(scope: string, userId: string, bet: number, call: "heads" | "tails", ref: string) {
  return tx(async (c) => {
    await checkBet(c, scope, bet);
    await applyDelta(c, scope, userId, -bet, "cf_bet", ref);
    const landed = randomInt(2) === 0 ? "heads" : "tails";
    const won = landed === call;
    const prize = won ? Math.floor(bet * 1.95) : 0;
    const balance = prize > 0 ? await applyDelta(c, scope, userId, prize, "cf_win", `${ref}:win`) : null;
    return { landed, won, prize, balance };
  });
}

export interface GameView { id: string; bet: number; state: BjState; outcome: BjOutcome | null; balance: number | null }

export async function startBlackjack(scope: string, userId: string, bet: number, ref: string): Promise<GameView> {
  return tx(async (c) => {
    await checkBet(c, scope, bet);
    await applyDelta(c, scope, userId, -bet, "bj_bet", ref);
    const state = deal();
    let id: string;
    try {
      const r = await c.query<{ id: string }>(
        `INSERT INTO eco_games (scope, user_id, game, bet, state, expires_at)
         VALUES ($1, $2, 'blackjack', $3, $4, now() + make_interval(mins => $5)) RETURNING id`,
        [scope, userId, bet, JSON.stringify(state), GAME_TTL_MIN],
      );
      id = r.rows[0]!.id;
    } catch (err) {
      if ((err as { code?: string }).code === "23505") throw new EconomyError("limit", "Finish your current game first.");
      throw err;
    }
    // A natural 21 ends immediately.
    if (handValue(state.player).total === 21) return settle(c, id, scope, userId, bet, state);
    return { id, bet, state, outcome: null, balance: null };
  });
}

async function settle(
  c: import("pg").PoolClient, id: string, scope: string, userId: string, bet: number, s: BjState,
): Promise<GameView> {
  const { state, outcome } = finish(s);
  await c.query("UPDATE eco_games SET state = $2, status = 'settled' WHERE id = $1", [id, JSON.stringify(state)]);
  const back = payout(bet, outcome);
  const balance = back > 0 ? await applyDelta(c, scope, userId, back, `bj_${outcome}`, `game:${id}:settle`) : null;
  return { id, bet, state, outcome, balance };
}

/** Handle Hit or Stand. Only the owner can act; the row lock serialises double-clicks. */
export async function actBlackjack(gameId: string, userId: string, action: "hit" | "stand"): Promise<GameView> {
  return tx(async (c) => {
    const g = (
      await c.query<{ scope: string; user_id: string; bet: number; state: BjState; status: string }>(
        "SELECT scope, user_id, bet, state, status FROM eco_games WHERE id = $1 FOR UPDATE", [gameId],
      )
    ).rows[0];
    if (!g || g.status !== "active") throw new EconomyError("not_found", "This game is over.");
    if (g.user_id !== userId) throw new EconomyError("limit", "That's not your game.");
    if (action === "stand") return settle(c, gameId, g.scope, userId, g.bet, g.state);
    const next = hit(g.state);
    if (handValue(next.player).total >= 21) return settle(c, gameId, g.scope, userId, g.bet, next);
    await c.query("UPDATE eco_games SET state = $2, expires_at = now() + make_interval(mins => $3) WHERE id = $1", [
      gameId, JSON.stringify(next), GAME_TTL_MIN,
    ]);
    return { id: gameId, bet: g.bet, state: next, outcome: null, balance: null };
  });
}

/** Run every minute: settle abandoned games as "stand" so bets are never stuck. */
export async function sweepExpiredGames(): Promise<number> {
  const ids = await tx(async (c) =>
    (await c.query<{ id: string; user_id: string }>(
      "SELECT id, user_id FROM eco_games WHERE status = 'active' AND expires_at < now() LIMIT 100",
    )).rows,
  );
  let n = 0;
  for (const g of ids) {
    try { await actBlackjack(g.id, g.user_id, "stand"); n++; } catch { /* already settled by a click */ }
  }
  return n;
}
```

---

## 7. Commands and buttons (discord.js 14.28, Components V2)

Type-checked 2026-12-01 (tsc 7.0.2 strict, discord.js 14.28.1, pg 8.23.1); not run against Discord. Uses `MessageFlags.IsComponentsV2`; a V2 message cannot also carry `content` or `embeds`.

### src/economy/views.ts
```ts
import {
  ActionRowBuilder, ButtonBuilder, ButtonStyle, ContainerBuilder, SeparatorBuilder, TextDisplayBuilder,
} from "discord.js";
import { cardLabel, handValue } from "./cards.js";
import type { GameView } from "./games.js";

const COLOURS = { active: 0x5865f2, win: 0x57f287, lose: 0xed4245, push: 0xfee75c } as const;

export function blackjackCard(g: GameView, ownerId: string, coin = "🪙"): ContainerBuilder {
  const done = g.outcome !== null;
  const p = handValue(g.state.player).total;
  const dealerShown = done ? g.state.dealer.map(cardLabel).join(" ") : `${cardLabel(g.state.dealer[0]!)} ??`;
  const dealerTotal = done ? String(handValue(g.state.dealer).total) : "?";
  const headline: Record<string, string> = {
    blackjack: `Blackjack! You win ${coin} ${Math.floor((g.bet * 3) / 2)}`,
    win: `You win ${coin} ${g.bet}`,
    push: "Push. Your bet is returned.",
    lose: `You lose ${coin} ${g.bet}`,
  };
  const colour = !done ? COLOURS.active : g.outcome === "lose" ? COLOURS.lose : g.outcome === "push" ? COLOURS.push : COLOURS.win;

  const box = new ContainerBuilder()
    .setAccentColor(colour)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(`## Blackjack · bet ${coin} ${g.bet}`))
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `**Dealer** (${dealerTotal}): ${dealerShown}\n**<@${ownerId}>** (${p}): ${g.state.player.map(cardLabel).join(" ")}`,
      ),
    )
    .addSeparatorComponents(new SeparatorBuilder());

  if (done) {
    box.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`### ${headline[g.outcome!]}` + (g.balance !== null ? `\nBalance: ${coin} ${g.balance}` : "")),
    );
  } else {
    box.addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder().setCustomId(`bj:hit:${g.id}:${ownerId}`).setLabel("Hit").setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId(`bj:stand:${g.id}:${ownerId}`).setLabel("Stand").setStyle(ButtonStyle.Secondary),
      ),
    );
    box.addTextDisplayComponents(new TextDisplayBuilder().setContent("-# Virtual coins only. No real-world value. Auto-stands after 5 minutes."));
  }
  return box;
}
```

### src/commands/economy.ts
Type-checked 2026-12-01 (tsc 7.0.2 strict); not run against Discord.
```ts
import {
  type AutocompleteInteraction, type ButtonInteraction, type ChatInputCommandInteraction, ContainerBuilder,
  MessageFlags, PermissionFlagsBits, SlashCommandBuilder, TextDisplayBuilder,
} from "discord.js";
import { pool } from "../db.js";
import { actBlackjack, coinflip, startBlackjack } from "../economy/games.js";
import { parseAmount } from "../economy/rules.js";
import { buyItem, listItems, refundPurchase, searchItems } from "../economy/shop.js";
import { blackjackCard } from "../economy/views.js";
import { claimDaily, EconomyError, getBalance, pay } from "../economy/wallet.js";

export const data = new SlashCommandBuilder()
  .setName("eco")
  .setDescription("Server economy")
  .setContexts(0) // guild only
  .addSubcommand((s) => s.setName("balance").setDescription("Show a balance").addUserOption((o) => o.setName("user").setDescription("Whose balance")))
  .addSubcommand((s) => s.setName("daily").setDescription("Claim your daily coins"))
  .addSubcommand((s) =>
    s.setName("pay").setDescription("Send coins to someone (small tax applies)")
      .addUserOption((o) => o.setName("user").setDescription("Who to pay").setRequired(true))
      .addStringOption((o) => o.setName("amount").setDescription("e.g. 500, 2k, all").setRequired(true)))
  .addSubcommand((s) => s.setName("shop").setDescription("Browse the shop"))
  .addSubcommand((s) =>
    s.setName("buy").setDescription("Buy an item")
      .addStringOption((o) => o.setName("item").setDescription("Item").setRequired(true).setAutocomplete(true))
      .addIntegerOption((o) => o.setName("qty").setDescription("How many").setMinValue(1).setMaxValue(100)))
  .addSubcommand((s) =>
    s.setName("coinflip").setDescription("Flip a coin (virtual coins only)")
      .addStringOption((o) => o.setName("bet").setDescription("e.g. 100, 1k").setRequired(true))
      .addStringOption((o) => o.setName("call").setDescription("Heads or tails").setRequired(true)
        .addChoices({ name: "Heads", value: "heads" }, { name: "Tails", value: "tails" })))
  .addSubcommand((s) =>
    s.setName("blackjack").setDescription("Play blackjack (virtual coins only)")
      .addStringOption((o) => o.setName("bet").setDescription("e.g. 100, 1k").setRequired(true)));

export const adminData = new SlashCommandBuilder()
  .setName("eco-admin")
  .setDescription("Manage the economy")
  .setContexts(0)
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .addSubcommand((s) =>
    s.setName("games").setDescription("Turn chance games on or off")
      .addBooleanOption((o) => o.setName("enabled").setDescription("On?").setRequired(true))
      .addIntegerOption((o) => o.setName("max_bet").setDescription("Maximum bet").setMinValue(1).setMaxValue(1_000_000_000)))
  .addSubcommand((s) =>
    s.setName("item-add").setDescription("Add or update a shop item")
      .addStringOption((o) => o.setName("key").setDescription("a-z, 0-9, _").setRequired(true).setMaxLength(32))
      .addStringOption((o) => o.setName("name").setDescription("Display name").setRequired(true).setMaxLength(60))
      .addIntegerOption((o) => o.setName("price").setDescription("Price").setRequired(true).setMinValue(1))
      .addIntegerOption((o) => o.setName("stock").setDescription("Leave empty for unlimited").setMinValue(0))
      .addRoleOption((o) => o.setName("role").setDescription("Role granted on purchase")))
  .addSubcommand((s) =>
    s.setName("freeze").setDescription("Freeze or unfreeze a wallet")
      .addUserOption((o) => o.setName("user").setDescription("Who").setRequired(true))
      .addBooleanOption((o) => o.setName("frozen").setDescription("Frozen?").setRequired(true)));

const card = (text: string, colour = 0x5865f2) =>
  new ContainerBuilder().setAccentColor(colour).addTextDisplayComponents(new TextDisplayBuilder().setContent(text));
const v2 = (c: ContainerBuilder, ephemeral = false) => ({
  components: [c],
  flags: ephemeral ? MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral : MessageFlags.IsComponentsV2,
  allowedMentions: { parse: [] as never[] },
});

function explain(err: unknown): string {
  if (!(err instanceof EconomyError)) throw err;
  switch (err.code) {
    case "insufficient": return "You don't have enough coins.";
    case "cooldown": return `Not yet. Try again <t:${err.detail}:R>.`;
    case "duplicate": return "That action was already processed.";
    case "frozen": return "This wallet is frozen. Contact the server staff.";
    case "self": return "You can't pay yourself.";
    case "sold_out": return "That item is sold out.";
    case "not_found": return err.detail ?? "Item not found.";
    case "limit": return err.detail ?? "That's over a limit.";
  }
}

export async function execute(i: ChatInputCommandInteraction<"cached">): Promise<void> {
  const scope = i.guildId;
  const sub = i.options.getSubcommand();
  try {
    if (sub === "balance") {
      const u = i.options.getUser("user") ?? i.user;
      await i.reply(v2(card(`**${u.username}** has 🪙 ${await getBalance(scope, u.id)}`)));
    } else if (sub === "daily") {
      const r = await claimDaily(scope, i.user.id, i.id);
      await i.reply(v2(card(`+🪙 ${r.amount} · streak **${r.streak}** 🔥\nBalance: 🪙 ${r.balance}`, 0x57f287)));
    } else if (sub === "pay") {
      const to = i.options.getUser("user", true);
      if (to.bot) { await i.reply(v2(card("Bots can't hold coins."), true)); return; }
      const amount = parseAmount(i.options.getString("amount", true), await getBalance(scope, i.user.id));
      if (amount === null) { await i.reply(v2(card("Enter an amount like 500, 2k or all."), true)); return; }
      const r = await pay(scope, i.user.id, to.id, amount, i.id);
      await i.reply(v2(card(`Sent 🪙 ${r.received} to <@${to.id}> (tax 🪙 ${r.tax}).`)));
    } else if (sub === "shop") {
      const { items, total } = await listItems(scope);
      const lines = items.map((it) => `**${it.name}** · 🪙 ${it.price}${it.stock !== null ? ` · ${it.stock} left` : ""}\n-# \`${it.item_key}\` ${it.description}`);
      await i.reply(v2(card(`## Shop\n${lines.join("\n") || "Nothing for sale yet."}\n-# ${total} items · /eco buy to purchase`)));
    } else if (sub === "buy") {
      const qty = i.options.getInteger("qty") ?? 1;
      const r = await buyItem(scope, i.user.id, i.options.getString("item", true), qty, i.id);
      if (r.item.role_id) {
        try {
          await i.member.roles.add(r.item.role_id, `Bought ${r.item.item_key}`);
        } catch {
          await refundPurchase(scope, i.user.id, r.item, r.cost, i.id);
          await i.reply(v2(card("I couldn't give you that role (my role may be too low). You've been refunded."), true));
          return;
        }
      }
      await i.reply(v2(card(`Bought **${qty}× ${r.item.name}** for 🪙 ${r.cost}. Balance: 🪙 ${r.balance}`, 0x57f287), true));
    } else if (sub === "coinflip") {
      const bet = parseAmount(i.options.getString("bet", true), await getBalance(scope, i.user.id));
      if (bet === null) { await i.reply(v2(card("Enter a bet like 100 or 1k."), true)); return; }
      const call = i.options.getString("call", true) as "heads" | "tails";
      const r = await coinflip(scope, i.user.id, bet, call, i.id);
      await i.reply(v2(card(
        `🪙 It landed **${r.landed}**. ${r.won ? `You win 🪙 ${r.prize}!` : `You lose 🪙 ${bet}.`}\n-# Virtual coins only. No real-world value.`,
        r.won ? 0x57f287 : 0xed4245,
      )));
    } else if (sub === "blackjack") {
      const bet = parseAmount(i.options.getString("bet", true), await getBalance(scope, i.user.id));
      if (bet === null) { await i.reply(v2(card("Enter a bet like 100 or 1k."), true)); return; }
      const g = await startBlackjack(scope, i.user.id, bet, i.id);
      await i.reply(v2(blackjackCard(g, i.user.id)));
    }
  } catch (err) {
    const msg = explain(err);
    if (i.replied || i.deferred) await i.followUp(v2(card(msg), true));
    else await i.reply(v2(card(msg), true));
  }
}

export async function executeAdmin(i: ChatInputCommandInteraction<"cached">): Promise<void> {
  const scope = i.guildId;
  const sub = i.options.getSubcommand();
  if (!i.memberPermissions.has(PermissionFlagsBits.ManageGuild)) {
    await i.reply(v2(card("You need Manage Server."), true));
    return;
  }
  if (sub === "games") {
    await pool.query(
      `INSERT INTO eco_settings (scope, games_enabled, max_bet) VALUES ($1, $2, COALESCE($3, 10000))
       ON CONFLICT (scope) DO UPDATE SET games_enabled = $2, max_bet = COALESCE($3, eco_settings.max_bet)`,
      [scope, i.options.getBoolean("enabled", true), i.options.getInteger("max_bet")],
    );
    await i.reply(v2(card("Game settings saved."), true));
  } else if (sub === "item-add") {
    const key = i.options.getString("key", true).toLowerCase();
    if (!/^[a-z0-9_]{2,32}$/.test(key)) { await i.reply(v2(card("Key must be 2-32 of a-z, 0-9, _."), true)); return; }
    const role = i.options.getRole("role");
    if (role && role.position >= (i.guild.members.me?.roles.highest.position ?? 0)) {
      await i.reply(v2(card("That role is above my highest role, so I can't grant it."), true));
      return;
    }
    if (role && role.position >= i.member.roles.highest.position && i.guild.ownerId !== i.user.id) {
      await i.reply(v2(card("You can't sell a role above your own."), true));
      return;
    }
    await pool.query(
      `INSERT INTO eco_items (scope, item_key, name, price, stock, role_id) VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (scope, item_key) DO UPDATE SET name = $3, price = $4, stock = $5, role_id = $6, enabled = TRUE`,
      [scope, key, i.options.getString("name", true), i.options.getInteger("price", true), i.options.getInteger("stock"), role?.id ?? null],
    );
    await i.reply(v2(card(`Saved \`${key}\`.`), true));
  } else if (sub === "freeze") {
    const u = i.options.getUser("user", true);
    await pool.query(
      `INSERT INTO eco_wallets (scope, user_id, frozen) VALUES ($1, $2, $3)
       ON CONFLICT (scope, user_id) DO UPDATE SET frozen = $3`,
      [scope, u.id, i.options.getBoolean("frozen", true)],
    );
    await i.reply(v2(card(`Updated <@${u.id}>.`), true));
  }
}

export async function autocomplete(i: AutocompleteInteraction<"cached">): Promise<void> {
  const q = i.options.getFocused().slice(0, 50);
  const rows = await searchItems(i.guildId, q);
  await i.respond(rows.map((r) => ({ name: `${r.name} (🪙 ${r.price})`.slice(0, 100), value: r.item_key })));
}

/** customId: bj:<hit|stand>:<gameId>:<ownerId> */
export async function onBlackjackButton(i: ButtonInteraction<"cached">): Promise<void> {
  const [, action, gameId, ownerId] = i.customId.split(":");
  if (i.user.id !== ownerId) {
    await i.reply(v2(card("That's not your game. Start one with /eco blackjack."), true));
    return;
  }
  try {
    const g = await actBlackjack(gameId!, i.user.id, action === "hit" ? "hit" : "stand");
    await i.update(v2(blackjackCard(g, i.user.id)));
  } catch (err) {
    await i.reply(v2(card(explain(err)), true));
  }
}
```

Wire it into your router: `interactionCreate` → chat input `eco` → `execute`, `eco-admin` → `executeAdmin`, autocomplete `eco` → `autocomplete`, buttons starting `bj:` → `onBlackjackButton`. Register the sweeper with `setInterval(() => void sweepExpiredGames(), 60_000)` on **one** process only (or a job queue), see [[Discord Bot Architecture and Scaling]].

Note `setContexts(0)` uses the `InteractionContextType.Guild` value; you can import `InteractionContextType` from discord.js for readability.

---

## 8. Trading with escrow

Trading is where scams and duplication bugs live. The safe shape:

1. `/trade @user` creates a `trades` row (status `open`, `version = 0`), both users' offers empty.
2. Each side edits their offer with selects/modals. **Every edit bumps `version` and clears both "accepted" flags.**
3. "Accept" buttons carry the version: `trade:accept:<tradeId>:<version>`. An accept for an old version is rejected ("the offer changed, check it again").
4. When both accepted the same version, one transaction locks both wallets and both inventory rows (sorted order), re-checks every offered coin and item is still owned, moves everything, logs ledger rows with ref `trade:<id>`, sets status `done`.
5. New-account and new-member cooldown on trading (for example, account older than 30 days and in the server for 7 days) blocks alt dumping.

Ran on PGlite 2026-12-01 (schema only; the trade flow itself is not implemented here).
```sql
CREATE TABLE IF NOT EXISTS eco_trades (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scope       TEXT NOT NULL,
  a_id        TEXT NOT NULL,
  b_id        TEXT NOT NULL,
  a_offer     JSONB NOT NULL DEFAULT '{"coins":0,"items":{}}',
  b_offer     JSONB NOT NULL DEFAULT '{"coins":0,"items":{}}',
  version     INT NOT NULL DEFAULT 0,
  a_accepted  INT,               -- version A accepted, NULL if none
  b_accepted  INT,
  status      TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'done', 'cancelled')),
  expires_at  TIMESTAMPTZ NOT NULL DEFAULT now() + interval '10 minutes'
);
```

The "bait and switch" scam (swap a rare item for a common one a second before the other side clicks Accept) is exactly what the version check defeats. Pokétwo-style markets go further with listings bought at a fixed price, which needs no negotiation at all.

---

## 9. Balancing: faucets, sinks and inflation

| Faucets (create coins) | Typical size | Sinks (destroy coins) | Typical size |
|---|---|---|---|
| `/daily` with streak | 250 → 975 at 30-day streak | Shop purchases | Main sink; price roles and cosmetics at 3–14 days of dailies |
| `/work` every 1 h | 50–150 | Transfer tax | 2% |
| Chat activity bonus | 1–5 per minute, capped | House edge on games | 2.5% of every coinflip stake |
| Event rewards | Admin-set | Item upkeep / durability | Tools that break after N uses |
| Game wins | Funded by bets (net negative with edge) | Upgrades with rising cost | Exponential: `base * 1.15^level` |
| Level-up rewards | From the levelling system | Seasonal reset or prestige | Reset balance for a permanent badge or multiplier |

Watch these numbers weekly (SQL below):
- **Money supply** (sum of balances) vs **daily active earners**. Supply per active user rising fast = inflation.
- **Faucet:sink ratio** per day from the ledger. Healthy economies sit near 1.0–1.3 after the first month.
- **Top 1% share** of supply. If one user holds 40% of all coins, the shop means nothing to everyone else; look for exploits first, then add progressive sinks.

Both queries ran on PGlite 2026-12-01 against the schema above (empty data).
```sql
-- Daily faucet vs sink totals for one server (last 30 days)
SELECT date_trunc('day', created_at) AS day,
       sum(delta) FILTER (WHERE delta > 0)  AS minted,
       -sum(delta) FILTER (WHERE delta < 0) AS burned,
       count(DISTINCT user_id)              AS active_users
  FROM eco_ledger
 WHERE scope = $1 AND created_at > now() - interval '30 days'
   AND kind NOT IN ('pay_in', 'pay_out')     -- transfers move coins, they don't mint or burn (except tax)
 GROUP BY 1 ORDER BY 1;

-- Suspicious gains: users whose net income in 24 h is 10x the server median
WITH d AS (
  SELECT user_id, sum(delta) AS net FROM eco_ledger
   WHERE scope = $1 AND created_at > now() - interval '1 day' GROUP BY user_id
)
SELECT user_id, net FROM d
 WHERE net > 10 * (SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY net) FROM d WHERE net > 0)
 ORDER BY net DESC LIMIT 20;
```

Games with a house edge are net sinks only on average; one lucky streak can mint a lot. That is fine as long as the max bet is a small fraction of the median balance.

---

## 10. Anti-exploit checklist

| Exploit | How it happens | Fix in this build |
|---|---|---|
| Double daily | Two clicks or two shards at once | `FOR UPDATE` row lock + unique ledger ref |
| Negative balance / overdraft | Check-then-update in two queries | Guard inside the `UPDATE ... WHERE balance + delta >= 0` |
| Negative amounts | `/pay amount:-500` steals | `parseAmount` rejects non-positive; `delta` sign set by code, not user |
| Float rounding | 0.1 coin fractions accumulate | Integers only; `Math.floor` on every multiplication |
| Overflow | Huge numbers wrap or become imprecise | `MAX_BALANCE` cap, `Number.isSafeInteger` checks, DB `CHECK` |
| Deadlock on mutual pay | A→B and B→A lock rows in opposite order | Lock both wallets ordered by user id first |
| Oversold limited item | Stock checked without a lock | `SELECT ... FOR UPDATE` on the item row |
| Role refund abuse | Buy role, bot fails to grant, user keeps coins **and** role later | Grant after commit; refund only when the grant fails |
| Game cherry-picking | Several hands open, abandon the bad ones | Unique active game index; bet taken up front; sweeper auto-stands |
| Pressing someone else's buttons | Shared message | Owner id in `customId` and checked server-side |
| Alt farming | 20 alts claim daily and `/pay` the main | Account-age and member-age gates on `/pay` and trades; transfer tax; daily pay limit per receiver; ledger query above |
| Macro / autoclicker | `/work` spam every cooldown tick for weeks | Random captcha button challenge after N actions (OwO-style), rate-of-action stats |
| Replayed interaction | Network retry delivers the same click twice | Interaction id as ledger ref |
| Admin abuse | Mod with Manage Server sets item price 1 and buys everything | Audit log of admin changes to a log channel; per-server economy so the damage stays local |

Account age from a snowflake: `Number((BigInt(userId) >> 22n) + 1420070400000n)` gives creation time in ms.

---

## What great looks like
- [ ] Every coin movement is a ledger row with a unique ref; `SELECT sum(delta) FROM eco_ledger WHERE user_id = X` equals the wallet balance (a nightly job checks this).
- [ ] Balances are integers with a cap; the database refuses negatives even if code is wrong.
- [ ] Chance games are off by default, capped per server, labelled "virtual coins, no real-world value", and nothing that feeds them can be bought.
- [ ] Every button checks its owner; every game settles exactly once; abandoned games settle themselves.
- [ ] Cooldown replies use `<t:unix:R>` timestamps.
- [ ] Admins can freeze wallets, see a ledger history per user and reset the economy.
- [ ] Weekly supply, faucet:sink and top-1% reports exist before launch, not after the first exploit.
- [ ] Unit tests cover `dailyReward`, `parseAmount`, `handValue`, `finish` and `payout`; integration tests cover two simultaneous `/daily` and `/pay` calls (see [[Testing Discord Bots]]).

---

## Worked example: a per-server economy for a 5,000-member gaming community

Goal: members earn coins by being active, spend them on cosmetic roles and a monthly raffle, and play coinflip in one channel.

1. **Scope** per server. Settings: `pay_tax_bps = 300`, `games_enabled = true`, `max_bet = 2,000`.
2. **Faucets:** `/eco daily` (250 + streak), XP level-ups credit 100 × level via the levelling system calling `applyDelta(..., "levelup", "lvl:<guild>:<user>:<level>")` so a level is paid once even if it's recomputed.
3. **Sinks:** colour roles at 3,000 (about a week of dailies), a "VIP lounge" role at 25,000 with `stock = 20`, transfer tax, coinflip edge.
4. **Raffle:** raffle tickets are shop items (`max_per_user = 10`). A monthly job draws a winner with `randomInt` from all tickets owned and awards a **role and a shout-out**, not Nitro or cash, so the raffle has no real-world prize. Tickets are deleted after the draw (another sink).
5. **Safety:** `/pay` blocked for members who joined less than 7 days ago; staff watch the "suspicious gains" query in a weekly report posted to a mod channel.
6. **Result after a month (what to measure):** faucet:sink ratio, share of active members who bought anything, coinflip volume vs shop volume. If coinflip volume dwarfs shop spend, raise item variety rather than banning the game.

## Second worked example: a global fishing game bot (cross-server)

A different shape: the game *is* the bot (like OwO's hunt or Dank Memer's fishing).

- **Scope** `'global'` for wallets and inventory; per-server settings only control where the bot may post.
- **Core loop:** `/fish` (cooldown 30 s via `takeCooldown`) rolls a weighted loot table with `randomInt` over cumulative weights; fish are inventory items; `/sell` converts fish to coins at a price that drifts ±10% daily (a soft sink and a reason to check back).
- **Rods** are upgrades with exponential prices and durability (a sink), improving the loot table.
- **No coinflip at all**: the randomness is in fishing, which costs nothing but time. That removes the "consideration" leg of the gambling test entirely, so premium can safely sell a *cosmetic* rod skin or an extra inventory page through Discord Premium Apps ([[Discord Bot Monetisation and Growth]]).
- **Anti-macro:** after a random 40–80 casts, the next `/fish` shows a "Which fish is this?" button challenge (4 buttons, image of a fish); failing three times pauses fishing for an hour. Track casts-per-hour per user and flag anyone fishing 20 hours a day.
- **Leaderboards** by total catch weight per week (resetting) keep new players competitive; see [[Discord Levelling, XP and Leaderboards Build]] for Redis-backed boards.

---

## Common AI mistakes

| Mistake | Why it hurts | Do instead |
|---|---|---|
| `balance = balance - amount` after a separate `SELECT` check | Race: two requests both pass the check | Guard in the `UPDATE ... WHERE` and check `RETURNING` |
| Storing balances in a JSON file or `Map` | Lost on crash; duplicated across shards | Postgres (or SQLite for one process) with constraints |
| `Math.random()` for game outcomes | Not designed for adversarial use; easy to get modulo bias with `%` | `crypto.randomInt(n)` |
| Computing the result before taking the bet | User sees "lose", cancels, retries | Debit first in the same transaction |
| Selling "coin packs" in a bot with coinflip | Turns a game into regulated gambling in many places and breaks Discord policy | Sell cosmetics or convenience only |
| Paying out on every button click | Double-click doubles winnings | Idempotent settlement ref `game:<id>:settle` |
| Role grant before charging | Charge fails, user keeps role | Charge, commit, then grant; refund on failure |
| `parseInt(amount)` on user input | `"1e9"` → 1, `"5abc"` → 5 surprises; negatives allowed | Strict regex parser with k/m suffixes and bounds |
| Floats for currency | Rounding drift and fractional exploits | `BIGINT` integers |
| Allowing `/pay` to bots or self | Coins vanish or loops | Reject both |
| One leaderboard forever | New users can never compete | Weekly/seasonal boards |

---

## FAQ

**Should currency be global or per server?** Per server if admins configure the economy (shops sell their roles). Global if your bot is the game. Mixed models (global wallet, per-server shops) confuse users and make admin tools risky.

**Can I sell coins with Discord Premium Apps?** Technically you can create a consumable SKU, but if those coins can be staked in chance games, you are close to the social-casino pattern courts have treated as gambling, and Discord's policies on simulated casinos apply. Sell cosmetics, slots, boosts that don't feed chance games, or server-wide perks.

**Is a raffle with a Nitro prize OK?** A prize with real-world value plus tickets bought with coins earned through activity is a grey area in several jurisdictions and may conflict with Discord's gambling policy. Prefer roles, badges or in-bot items. If you run a real-prize giveaway, make entry free and follow local sweepstakes rules.

**How do I reset an economy?** `TRUNCATE eco_wallets, eco_inventory, eco_games` per scope (use `DELETE ... WHERE scope = $1` for one server) and keep the ledger for audit with a `reset` marker row. Announce resets in advance; surprise wipes destroy trust.

**SQLite instead of Postgres?** Fine for one process: use `BEGIN IMMEDIATE` transactions and the same constraints. Move to Postgres before you shard into several processes.

**discord.py version?** The SQL is identical. Use `asyncpg` with `async with pool.acquire() as c, c.transaction():` and the same `UPDATE ... WHERE balance + $3 >= 0 RETURNING balance` guard; see [[Template - discord.py Bot]] and [[discord.py Full Build Walkthrough - Moderation, Verification and Anti-Raid Bot]] for project layout.

---

## Pitfalls

| Pitfall | Fix |
|---|---|
| BIGINT arrives as a string in `pg` and `"100" + 50` becomes `"10050"` | The type parser in `db.ts` |
| Long transactions that call Discord inside them | Keep Discord calls outside `tx()`; they can take seconds and hold row locks |
| Leaderboard query without an index scans every wallet | `eco_wallets_rich_idx (scope, balance DESC)` |
| Components V2 message edited with `content` | V2 messages can't use `content`/`embeds`; rebuild the container |
| Game buttons dead after a restart | State lives in the DB and the id is in the `customId`, so they keep working; don't use in-memory collectors for games |
| Sweeper running on every shard | Run it once (leader process or a job queue) |
| Economy commands in DMs | `setContexts(Guild)` for per-server economies |
| Tax on tiny payments rounds to 0 | Fine; or set a minimum tax of 1 for amounts over 50 |

## Unverified / changes fast
- Discord gambling, monetisation and ads policy wording (checked via search results 2026-12-01; the Gambling Policy Explainer no longer includes the older sentence about virtual currency with market value, so its exact current scope is **unverified**).
- UK, US and EU loot-box and social-casino law moves slowly but does move; the EU Digital Fairness Act status is **unverified**.
- Whether a Premium App consumable that grants random items is acceptable under Discord's Monetization Terms: **unverified**; most bots avoid it.
- `pg` 8.x type-parser API and `make_interval` named arguments are stable but check your Postgres version (13+).

## Real-world references
- **Dank Memer:** global economy with heavy item sinks, events and seasonal content; currency is not sold for cash.
- **UnbelievaBoat:** per-server economy, admin-defined items and role rewards, income commands with admin-set payouts.
- **OwO Bot:** hunt/battle/gamble loop with captcha checks against macros.
- **Pokétwo:** spawn-and-catch economy with a fixed-price market and auctions.
- **Mudae:** gacha rolls with claim cooldowns and kakera currency; trading between users.
- Teardowns of several of these: [[Discord Bot Teardowns - What the Top Bots Do Right]].

## Sources
- Discord Gambling Policy Explainer (discord.com/safety/gambling-policy-explainer) — real-world-value test; checked 2026-12-01 via search results.
- Discord Server Monetization Policy (support.discord.com, article 10575066024983) — simulated casinos listed as prohibited; checked 2026-12-01 via search results.
- Discord Ads Policy (support.discord.com, article 25516720403223) — no promotion of simulated casinos; checked 2026-12-01 via search results.
- npm registry: discord.js 14.28.1 latest; checked 2026-12-01.
- *Kater v. Churchill Downs Inc.*, 886 F.3d 784 (9th Cir. 2018) — virtual chips as "thing of value" under Washington law (from memory; verify citation before quoting).
- UK Gambling Commission prosecution over FIFA coin gambling (2017) and the UK government's 2022 loot box consultation response (from memory; **unverified** wording).
- Belgian Gaming Commission loot box report (2018) (from memory).

## Related
- [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]] · [[Discord Bot Security, Permissions and Abuse Prevention]] · [[Discord Bot Monetisation and Growth]]
- [[Discord Levelling, XP and Leaderboards Build]] · [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] · [[Discord Bot Features That Make a Great Bot]]
- [[Core Loops, Progression and Rewards]] · [[Dark Patterns and Ethical Monetization]] · [[Dark Patterns and the Law - Regulation Tracker]]
- [[Postmortems - Game Launches, Live Ops and Economy Failures]] · [[Schema Design Indexes and Migrations]] · [[Testing Discord Bots]]
- [[App Types Playbook MOC]]
