---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [app-building, teardown, fintech, finance, budgeting, payments, ledger]
source: claude-chat
cssclasses: [sec-teardowns]
type: teardown
summary: "Teardowns of fintech and personal-finance apps (Monzo, Revolut, Wise, YNAB, Splitwise, Cash App, Robinhood, Klarna) covering business models and 2026 numbers, the trust and control features that make money apps loved (instant notifications, freeze card, pots, budgets, fee transparency), regulator lessons (Robinhood's confetti settlement, Cash App's CFPB order), a money-app quality bar, recipes for a double-entry ledger in PostgreSQL, rule-based transaction categorisation and minimum-transfer bill splitting, applied to a mobile budgeting app and a Discord economy bot."
use-when: ["building a budgeting, expense, bill-splitting or savings app", "handling money or virtual currency balances in any app or game", "designing notifications, limits or controls that make users trust an app with money", "checking which gamification is risky in finance", "adding a wallet, coins or credits ledger to a Discord bot or Roblox game"]
stack: [postgres, sql, typescript, react-native, discord-js]
level: intermediate
---

# Fintech and Personal Finance App Teardowns

> [!summary] TL;DR
> - **Money apps win on control and calm, not excitement.** The loved features are instant spend notifications, freeze/unfreeze card, round-ups and pots, clear fees, and budgets that say what you can still spend. Monzo, Revolut and Wise built brands on these.
> - **Gamifying risk gets punished.** Robinhood paid a **$7.5M** Massachusetts settlement (announced 2024-01-18) over "gamification" including confetti after trades; it had removed the confetti in 2021. Celebrate saving and paying off debt, never trading volume or borrowing.
> - **Support and fraud handling are product features.** The US CFPB's 2025-01-16 order against Block (Cash App) required up to **$120M** in redress plus a **$55M** penalty and 24-hour live support over weak fraud handling.
> - **Numbers (checked 2026-12-01):** Revolut passed **70M** customers (May 2026, v); Monzo reported **16M+** personal and business customers in 2026 (3p/v press); YNAB costs **$14.99/month or $109/year** after a 34-day trial (3p).
> - **Engineering rule:** store money as integers in minor units, record every movement in a **double-entry ledger**, make writes idempotent, and never edit history — the same rules apply to Robux-style coins in a game or a Discord economy.
> - **You are probably not a bank.** Most indie finance apps should read data (open banking, CSV import) or track manually; holding or moving money needs licensing (FCA in the UK, EMI/PSD2 in the EU, money-transmitter licences in US states) or a regulated partner.

## Use this note when

- You are building a budgeting, expense-tracking, bill-splitting, savings or subscription-tracker app.
- Your app or game has any balance: credits, coins, gems, store credit, a Discord economy.
- You need features that make people trust an app with money.
- You are tempted to add streaks, confetti or leaderboards to anything financial.
- **Read instead:** taking payments for your own product → [[Payments Backend Deep Dive - Stripe Paddle and Polar]] and [[Payment Providers Compared - Fees Table]]; fraud and chargebacks → [[Fraud, Card Testing and Chargeback Prevention for Direct Sellers]]; a Discord economy build → [[Discord Economy, Shop and Minigames System Build]]; game economies → [[Core Loops, Progression and Rewards]]; dark-pattern law → [[Dark Patterns and the Law - Regulation Tracker]]; data protection → [[GDPR and Data Protection for Small Apps]].

**Block order:** What it is · Who uses it · Business model & numbers · Core loop · Hook features (with psychology) · Onboarding · UI look · Tech/regulation · What to steal · What to avoid. Marks: (v) official page, (3p) third-party, (gk) general knowledge, **unverified**. Checked 2026-12-01. Nothing here is financial advice; it is product design analysis.

---

## Comparison table

| App | Category | Business model | Top hook | Trust feature to copy | Cautionary lesson |
|---|---|---|---|---|---|
| Monzo | UK digital bank | Interchange, lending, paid plans (Extra/Perks/Max), business accounts (gk) | Instant notifications + Pots + bill splitting | Freeze card, gambling block, "Called by Monzo" | Fast growth strained financial-crime controls (FCA fine 2025, gk) |
| Revolut | Global money app | Subscriptions, FX, trading, interchange, interest (gk) | Multi-currency + plans ladder | Disposable virtual cards; per-merchant controls | Feature sprawl; plan complexity |
| Wise | Cross-border transfers | Transparent per-transfer fee (gk) | Mid-market rate + fee shown up front | Fee breakdown before you pay | Competing on price needs constant proof |
| YNAB | Budgeting | Subscription $14.99/mo or $109/yr (3p) | "Give every dollar a job" method | Education first; method over features | High price needs strong onboarding |
| Splitwise | Bill splitting | Freemium; Pro subscription (gk) | Who owes whom, simplified | Balances visible to both sides | Free-tier limits (daily expense cap) angered users (gk) |
| Cash App | US P2P + banking | Interchange, Bitcoin, instant transfer fees, Cash App Borrow (gk) | $cashtag P2P in seconds | (negative example: fraud handling) | CFPB order 2025-01-16 |
| Robinhood | Retail trading | Payment for order flow, Gold subscription, interest (gk) | Zero-commission trading, simple UI | — | Massachusetts $7.5M "gamification" settlement 2024 |
| Klarna | Buy now, pay later | Merchant fees, interest, ads (gk) | Pay in 4 at checkout | Clear schedule of instalments | Debt-stacking concerns; UK BNPL regulation coming (gk) |

---

## Monzo

**What it is.** A UK app-only bank (current accounts, savings, loans, business accounts), expanding into Europe (a Spain launch was reported in 2026, 3p: tech.eu 2026-05-19).

**Who uses it.** UK adults, especially younger and digital-first; 1M+ business customers reported in 2026 (3p).

**Business model & numbers.** Card interchange, lending interest, subscription plans (Monzo Extra, Perks, Max with insurance), business plans (gk). Monzo's 2026 annual report covers the year to end of March 2026; reporting puts total customers above **16 million** in 2026 (3p/press; check monzo.com/annual-report/2026).

**Core loop.** Spend → instant push with merchant logo and amount → glance at balance → move money into Pots → payday → "salary sorter" splits income into Pots.

**Hook features (with psychology)**

| Feature | Why it works | Psychology |
|---|---|---|
| Instant spend notifications | You know immediately what happened | Feedback loop; sense of control; fraud spotted fast |
| Pots (with round-ups) | Mental accounting made visible | Mental accounting (Thaler); small automatic saving |
| "Left to spend" today | One number answers "can I afford this?" | Reduces cognitive load |
| Freeze card in one tap | Lost card is no longer panic | Control; reversibility |
| Gambling block | Self-exclusion you can switch on yourself | Pre-commitment; cooling-off before turning off |
| Bill split and payment links | Social money is painless | Reciprocity; removes awkwardness |
| Hot coral card | Seen at the till | Social proof; identity |

**Onboarding.** Phone number → ID document photo and selfie video (KYC) → card ordered → virtual card usable immediately (gk). The wait for the physical card is filled with Apple/Google Pay.

**UI look.** Dark navy and coral, large rounded cards, merchant logos and map pins on transactions, emoji categories.

**What to steal.** Instant feedback after each money event; "left to spend" style single numbers; user-set protections (blocks, limits) with a delay before they can be removed.

**What to avoid.** Growth outpacing controls. Monzo was fined by the FCA in 2025 over financial-crime controls (gk, ~£21M reported; **unverified** amount).

---

## Revolut

**What it is.** A global financial app: multi-currency accounts, FX, cards, savings, stocks, crypto, travel insurance, business accounts; UK banking licence progress through 2024–2026 (gk).

**Numbers.** **70M+ customers** (Revolut blog, May 2026, v), target 100M by mid-2027; 2025 annual results: record profit (~$2.3bn) on ~$6bn revenue and 68.3M year-end customers (v: Revolut news release, 2026).

**Hook features.** Spend abroad in local currency; disposable virtual cards for online shopping; plan ladder (Standard → Plus → Premium → Metal → Ultra) with perks; analytics by merchant; instant P2P between users (gk).

**Psychology.** Status tiers (card materials and colours), loss of perks as a switching cost, and lots of small conveniences that each feel like "of course it does that".

**What to steal.** Disposable cards (single-use tokens) as a pattern for any "risky action": one-time API keys, one-time share links. Per-feature limits users set themselves.

**What to avoid.** A home screen that sells 12 products; plan names users can't compare without a table.

---

## Wise

**What it is.** Cross-border money transfers and multi-currency accounts built around showing the exact fee and using the mid-market exchange rate (gk).

**Hook.** The **fee breakdown before you pay**: amount, fee, rate, amount received, arrival time — on the first screen. Wise publishes price comparisons against banks (gk).

**What to steal.** Put the full cost on the first screen of any paid action. It turns a commodity into a trust brand. Show an honest arrival estimate with a confidence statement ("should arrive by Thursday").

---

## YNAB (You Need A Budget)

**What it is.** Zero-based budgeting: every unit of income is assigned a job before you spend it. Bank import (US/Canada and some regions) or manual entry (gk).

**Business model & price.** **$14.99/month or $109/year** after a **34-day** free trial; no permanent free tier; free for college students for a year (gk). Annual price was $99 until 2023 and $109 since 2024 (3p: several 2026 review sites). App-store billing may cost more than web billing (3p, **unverified**).

**Core loop.** Income arrives → assign it to categories → spend → categories turn yellow/red when overspent → move money from another category ("roll with the punches") → month closes.

**Hook features (with psychology)**

| Feature | Why it works | Psychology |
|---|---|---|
| The method (four rules) | A belief system, not just a tool | Identity; community; commitment |
| Age of Money | One metric that improves as you get ahead | Progress feedback; competence |
| Targets per category | "Save $600 for car insurance by June" | Goal gradient |
| Free workshops and live classes | Teaches the method | Reduces the learning cliff of a strict system |
| Moving money between categories | Overspending isn't failure | Self-compassion; forgiveness keeps people in |

**What to steal.** Sell a **method**, not a feature list; ship education (videos, workshops) with the product; design "overspent" states that tell you what to do, not that you failed.

**What to avoid.** A long learning curve without guided setup; YNAB's own onboarding has been reworked several times for this reason (gk).

---

## Splitwise

**What it is.** Shared expenses for groups (flatmates, trips, couples): record who paid, it tracks who owes whom and simplifies debts (gk).

**Hook.** "Simplify debts": instead of A→B, B→C, C→A, the app computes the fewest payments to settle up (recipe 3 below).

**What to avoid.** In 2023 Splitwise limited the free tier (a daily cap on adding expenses and an ad-supported wait), which caused a backlash (gk, **unverified** details). Lesson: limit **advanced** features (receipt scanning, currency conversion, charts), not the core action that made people adopt you ([[Free vs Pro Feature Splits]]).

---

## Cash App (cautionary on fraud handling)

**What it is.** US P2P payments by $cashtag, debit card, direct deposit, Bitcoin, stocks; run by Block, Inc. (gk).

**The lesson.** On **2025-01-16** the CFPB ordered Block to pay **at least $75M and up to $120M** in consumer redress and a **$55M** civil penalty, and to provide 24-hour live customer service and properly investigate unauthorised transactions; Block disputed the findings (v: consumerfinance.gov newsroom and consent order).

**Takeaway for any app holding value.** Unauthorised transactions, account takeovers and locked accounts need a real dispute process, timelines and human support. This applies in miniature to game items and Discord economies: a stolen inventory with no recovery path destroys trust.

---

## Robinhood (cautionary on gamification)

**What it is.** US retail brokerage that popularised zero-commission trading with a simple mobile UI (gk).

**The lesson.** Massachusetts' Secretary of the Commonwealth announced a settlement on **2024-01-18**: **$7.5M** and changes to practices. The state said the app used confetti animations, digital scratch tickets and free-stock rewards to push inexperienced investors to trade; Robinhood had removed confetti in 2021 and said the settlement concerned historical matters (3p: Boston Globe, InvestmentNews, Vinson & Elkins summary).

**Takeaway.** Celebration UI is a powerful reinforcer. Point it at the behaviour that helps the user (saving, paying off debt, finishing a budget), never at risky or revenue-generating behaviour (trading frequency, borrowing, spending). See [[Dark Patterns and Ethical Monetization]].

---

## Klarna and buy-now-pay-later (cautionary on friction)

**Hook.** Pay in instalments at checkout with no visible interest (gk). Removing friction from borrowing increases spend.

**Regulation.** The UK is bringing deferred-payment credit (BNPL) under FCA regulation (planned for 2026, **unverified** date); the US CFPB's 2024 interpretive rule treating BNPL like credit cards was later withdrawn (gk, **unverified**).

**Takeaway.** Any "pay later" in your app (including game "battle pass now, pay later" ideas) is credit; don't build it without a regulated partner.

---

## Cross-cutting patterns

| Pattern | Seen in | Copy it as |
|---|---|---|
| Instant event notification | Monzo, Revolut | Notify after every balance change (purchase, reward, gift, trade) with amount and source |
| Single "safe to spend" number | Monzo, YNAB | One headline number per screen ("Coins after this purchase: 1,240") |
| Pots / envelopes | Monzo, YNAB | Let users earmark balances (save for a pet, a pass) |
| User-set limits with cooling-off | Monzo gambling block | Spending caps that take effect instantly but take 24–72 h to remove |
| Fee breakdown up front | Wise | Show the full cost before confirmation, not after |
| Freeze / pause | Monzo, Revolut | Pause a subscription, freeze an account, lock trading |
| Simplify debts | Splitwise | Minimum-transfer settle-up (recipe 3) |
| Method + education | YNAB | Teach the system; workshops; templates |
| Celebrate the right behaviour | (anti-pattern: Robinhood) | Celebrate goals reached, not activity volume |

---

## Regulation map (UK / EU / US side by side)

| Topic | UK | EU | US |
|---|---|---|---|
| Holding or moving money | FCA authorisation (e-money institution, payment institution) or partner | EMI/PI licence under PSD2 (PSD3/PSR in negotiation, gk) | State money-transmitter licences; or a bank/BaaS partner |
| Reading bank data | Open Banking (CMA9, FCA AISP permission) | PSD2 AISP; FIDA proposal (gk) | CFPB Section 1033 rule (finalised 2024, being reconsidered 2025, **unverified** status); aggregators (Plaid etc.) |
| Consumer duty / fairness | FCA Consumer Duty (from 2023-07-31) | Unfair Commercial Practices Directive; DSA for platforms | UDAAP (CFPB), FTC Act s5, state law |
| Gamification of investing | FCA has warned about it (gk) | ESMA statements (gk) | Massachusetts settlement; SEC 2021 request for comment on "digital engagement practices" (gk) |
| Data protection | UK GDPR | GDPR | GLBA for financial institutions; state privacy laws |

**Practical rule for indie apps:** manual entry or CSV import needs no licence; reading bank data needs a regulated aggregator (and their terms); holding or moving money needs a licence or a partner. Get legal advice before the last two.

---

## Build recipe 1: double-entry ledger in PostgreSQL

Not run — check before use. Works for a budgeting app, a wallet, store credit, or game currency. Money is `bigint` minor units (cents, pence, coins). Every transfer writes two or more entries that sum to zero. Entries are never updated or deleted; corrections are new entries.

```sql
create table accounts (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid,                              -- null for system accounts
  kind       text not null,                     -- 'user_wallet', 'revenue', 'rewards_pool', 'external'
  currency   text not null,                     -- 'GBP', 'USD', 'COIN'
  created_at timestamptz not null default now()
);

create table transfers (
  id              uuid primary key default gen_random_uuid(),
  idempotency_key text not null unique,         -- caller-supplied; retries return the same transfer
  description     text not null,
  created_at      timestamptz not null default now()
);

create table entries (
  id          bigserial primary key,
  transfer_id uuid not null references transfers(id),
  account_id  uuid not null references accounts(id),
  amount      bigint not null check (amount <> 0), -- positive = credit, negative = debit
  currency    text not null
);
create index entries_by_account on entries (account_id, id);

-- Balances are derived. For speed, keep a cached balance updated in the same transaction.
create table balances (
  account_id uuid primary key references accounts(id),
  amount     bigint not null default 0
);

-- Guard: each transfer must sum to zero per currency.
create or replace function check_transfer_balanced() returns trigger as $$
begin
  if exists (
    select 1 from entries where transfer_id = new.transfer_id
    group by currency having sum(amount) <> 0
  ) then
    raise exception 'Transfer % is not balanced', new.transfer_id;
  end if;
  return null;
end $$ language plpgsql;

create constraint trigger transfer_balanced
  after insert on entries deferrable initially deferred
  for each row execute function check_transfer_balanced();
```

```ts
// ledger.ts — move money atomically, idempotently, without going negative
import { Pool } from "pg";
const pool = new Pool();

type Leg = { accountId: string; amount: bigint };   // amounts sum to 0

export async function transfer(key: string, description: string, currency: string, legs: Leg[], allowNegative = new Set<string>()) {
  const sum = legs.reduce((s, l) => s + l.amount, 0n);
  if (sum !== 0n) throw new Error("Legs must sum to zero");

  const client = await pool.connect();
  try {
    await client.query("begin isolation level read committed");
    const existing = await client.query("select id from transfers where idempotency_key = $1", [key]);
    if (existing.rowCount) { await client.query("commit"); return existing.rows[0].id as string; }

    // Lock balances in a stable order to avoid deadlocks.
    const ids = [...new Set(legs.map(l => l.accountId))].sort();
    const bal = await client.query(
      "select account_id, amount from balances where account_id = any($1) order by account_id for update", [ids]);
    const current = new Map<string, bigint>(bal.rows.map(r => [r.account_id, BigInt(r.amount)]));

    for (const leg of legs) {
      const next = (current.get(leg.accountId) ?? 0n) + leg.amount;
      if (next < 0n && !allowNegative.has(leg.accountId)) throw new Error("Insufficient funds");
      current.set(leg.accountId, next);
    }

    const t = await client.query(
      "insert into transfers (idempotency_key, description) values ($1, $2) returning id", [key, description]);
    const transferId = t.rows[0].id as string;
    for (const leg of legs) {
      await client.query(
        "insert into entries (transfer_id, account_id, amount, currency) values ($1, $2, $3, $4)",
        [transferId, leg.accountId, leg.amount.toString(), currency]);
      await client.query(
        `insert into balances (account_id, amount) values ($1, $2)
         on conflict (account_id) do update set amount = balances.amount + excluded.amount`,
        [leg.accountId, leg.amount.toString()]);
    }
    await client.query("commit");
    return transferId;
  } catch (e) {
    await client.query("rollback");
    throw e;
  } finally {
    client.release();
  }
}
```

Run a nightly check that `balances.amount` equals `sum(entries.amount)` per account and alert on any difference. Use **system accounts** (revenue, rewards pool, external) so money never appears from nowhere: a daily reward is a transfer from `rewards_pool` to the user's wallet.

---

## Build recipe 2: rule-based transaction categorisation (TypeScript)

Not run — check before use. Users trust rules they can see and edit more than opaque AI. Use rules first, AI suggestions second ([[AI Features and User Trust Psychology]]).

```ts
// categorise.ts
export type Txn = { id: string; description: string; amountMinor: number; merchant?: string; mcc?: string };
export type Rule = {
  id: string;
  priority: number;                       // lower runs first
  match: { contains?: string; merchant?: string; mcc?: string; minAmount?: number; maxAmount?: number };
  category: string;
  createdBy: "user" | "default";
};

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

export function categorise(txn: Txn, rules: Rule[]): { category: string; ruleId: string | null } {
  const desc = norm(txn.description);
  const sorted = [...rules].sort((a, b) =>
    (a.createdBy === "user" ? 0 : 1) - (b.createdBy === "user" ? 0 : 1) || a.priority - b.priority);
  for (const r of sorted) {
    const m = r.match;
    if (m.contains && !desc.includes(norm(m.contains))) continue;
    if (m.merchant && norm(txn.merchant ?? "") !== norm(m.merchant)) continue;
    if (m.mcc && txn.mcc !== m.mcc) continue;
    if (m.minAmount !== undefined && Math.abs(txn.amountMinor) < m.minAmount) continue;
    if (m.maxAmount !== undefined && Math.abs(txn.amountMinor) > m.maxAmount) continue;
    return { category: r.category, ruleId: r.id };
  }
  return { category: "Uncategorised", ruleId: null };
}

// When a user re-categorises a transaction, offer to create a rule:
// "Always put TESCO STORES in Groceries?"  [Just this one] [Always]
export function ruleFromCorrection(txn: Txn, category: string): Rule {
  return {
    id: crypto.randomUUID(),
    priority: 10,
    match: txn.merchant ? { merchant: txn.merchant } : { contains: txn.description.split(" ").slice(0, 2).join(" ") },
    category,
    createdBy: "user",
  };
}
```

User rules always beat defaults; show "Categorised by your rule: *Tesco → Groceries*" with an edit link.

---

## Build recipe 3: minimum-transfer bill splitting (TypeScript)

Not run — check before use. The greedy method below settles all debts with at most *n − 1* transfers. Finding the true minimum is NP-hard in general, but greedy is what most apps use and users accept it.

```ts
// settle.ts
export type Expense = { paidBy: string; amountMinor: number; splitAmong: string[] };

export function netBalances(expenses: Expense[]): Map<string, number> {
  const net = new Map<string, number>();
  const add = (p: string, v: number) => net.set(p, (net.get(p) ?? 0) + v);
  for (const e of expenses) {
    const n = e.splitAmong.length;
    const share = Math.floor(e.amountMinor / n);
    let remainder = e.amountMinor - share * n;            // spread leftover pennies fairly
    add(e.paidBy, e.amountMinor);
    for (const p of [...e.splitAmong].sort()) {
      const extra = remainder > 0 ? 1 : 0;
      remainder -= extra;
      add(p, -(share + extra));
    }
  }
  return net;                                              // positive = is owed, negative = owes
}

export function settleUp(net: Map<string, number>): { from: string; to: string; amountMinor: number }[] {
  const creditors = [...net].filter(([, v]) => v > 0).map(([p, v]) => ({ p, v })).sort((a, b) => b.v - a.v);
  const debtors = [...net].filter(([, v]) => v < 0).map(([p, v]) => ({ p, v: -v })).sort((a, b) => b.v - a.v);
  const out: { from: string; to: string; amountMinor: number }[] = [];
  let i = 0, j = 0;
  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].v, creditors[j].v);
    out.push({ from: debtors[i].p, to: creditors[j].p, amountMinor: pay });
    debtors[i].v -= pay; creditors[j].v -= pay;
    if (debtors[i].v === 0) i++;
    if (creditors[j].v === 0) j++;
  }
  return out;
}
```

Test with property tests: the sum of net balances is always 0; after applying `settleUp`, everyone's balance is 0; no transfer is to oneself.

---

## What great looks like (money-app quality bar)

- [ ] Every balance change produces a **notification or visible feed item** within seconds, with amount, source and a link to details.
- [ ] Money is stored as **integers in minor units** with a currency code; no floats anywhere, including the client.
- [ ] Every movement is in an **append-only ledger**; balances reconcile nightly.
- [ ] All write endpoints are **idempotent** (retry-safe) with a client-supplied key.
- [ ] Full **cost shown before confirmation** (fees, exchange rate, what arrives).
- [ ] Users can set **limits and blocks**; removing a protection has a cooling-off delay.
- [ ] A **dispute/report path** with a stated response time and a human at the end.
- [ ] **Celebrations only for healthy actions** (goal reached, debt paid), never for activity volume.
- [ ] Export (CSV) of all data; account deletion that explains what must be kept for legal reasons.
- [ ] Sensitive screens hide balances on request (privacy mode) and in the app switcher.
- [ ] Security: device binding, step-up auth for new payees or large amounts ([[Auth Protocols OAuth OIDC JWT and Passkeys]]).

---

## Worked example: a mobile budgeting app (manual + CSV, no bank licence)

**Idea.** A calm budgeting app for people who don't want to connect their bank.

**Steal and adapt**

| Stolen from | Hook | Adapted spec |
|---|---|---|
| YNAB | Method | First-run teaches one rule: "Give this month's money a job." Three-screen interactive setup assigns income to 5 starter categories. |
| Monzo | "Left to spend" | Home shows one number: *Left to spend this week*, and a small bar per category. |
| Monzo | Pots | Savings goals with a target and date; progress ring fills; celebration when complete. |
| Wise | Fee clarity | Pricing screen shows the exact annual price in local currency, renewal date and how to cancel. |
| Splitwise | Settle up | Shared "household" budget for two people with recipe 3 for who owes whom. |

**Feature spec (v1).** Manual entry in 3 taps (amount → category → done) with a home-screen widget; CSV import with a column-mapping screen and the rules engine (recipe 2); weekly review notification on Sunday evening (user can change time); no streaks (missing a day of logging is not failure) — instead a "reviewed this week" checkmark. Pricing: free for 1 budget and 10 categories; Plus for shared household, unlimited categories, CSV import and reports.

**Metrics.** Activation = 5 transactions logged in the first 7 days; week-4 retention target 25%+ (benchmark context in [[Engagement Metrics and Benchmarks]]).

---

## Worked example 2: a Discord economy bot that behaves like a real ledger

**Problem.** Economy bots suffer from duplicated coins (double-click on a button), negative balances, inflation, and arguments about "where did my coins go".

**Steal and adapt**

| Stolen from | Hook | Adapted spec |
|---|---|---|
| Double-entry ledger | Integrity | Recipe 1 with `currency = 'COIN'`; `/daily` is a transfer from `rewards_pool`; shop purchases go to a `sink` account (coins leave the economy). |
| Monzo notifications | Transparency | `/wallet` shows the last 10 entries with reasons ("Daily reward +100", "Bought Fishing Rod −250"). |
| Monzo blocks | Self-control | `/limits gambling off` disables coinflip/slots for the user; turning it back on takes 24 h. |
| Robinhood lesson | No hype on gambling | Gambling minigames show no confetti, no "near miss" animation; win and loss messages are equally plain. |
| Cash App lesson | Disputes | `/report-transfer` opens a ticket with the transfer ID; mods can reverse with a compensating transfer (never edit history). |

**discord.js snippet (idempotent button purchase).** Not run — check before use.

```ts
// Inside an interactionCreate handler for a "Buy" button
import { ButtonInteraction, MessageFlags } from "discord.js";
import { transfer } from "./ledger";

export async function handleBuy(i: ButtonInteraction, itemId: string, price: bigint, walletId: string, sinkId: string) {
  await i.deferReply({ flags: MessageFlags.Ephemeral });
  // The interaction id is unique per click: a retried or double-processed click maps to the same key.
  const key = `buy:${i.id}`;
  try {
    await transfer(key, `Bought ${itemId}`, "COIN", [
      { accountId: walletId, amount: -price },
      { accountId: sinkId, amount: price },
    ]);
    await i.editReply(`Bought **${itemId}** for ${price} coins.`);
  } catch (e) {
    const msg = e instanceof Error && e.message === "Insufficient funds" ? "Not enough coins." : "Purchase failed, nothing was charged.";
    await i.editReply(msg);
  }
}
```

Note: two quick clicks are two different interactions; disable the button after the first click (edit the message components) or add a short per-user lock as well. Inflation control: track total coins in user wallets weekly and tune sinks ([[Core Loops, Progression and Rewards]]). Paid currency in bots must follow Discord's monetisation rules ([[Discord Bot Monetisation and Growth]]).

---

## Common AI mistakes

| Mistake | Why it's wrong | Do this instead |
|---|---|---|
| `price: number` with decimals (`19.99`) | Floating-point rounding errors | Integers in minor units + currency code |
| `UPDATE balance = balance - x` with no history | No audit trail; disputes can't be resolved | Append-only ledger entries; balance is derived or cached |
| No idempotency on payment/purchase endpoints | Double charges on retries and double clicks | Idempotency keys, unique constraint |
| Confetti on trades, bets or loans | Reinforces risky behaviour; regulators have acted | Celebrate goals and savings only |
| Building "send money to friends" without a licence | Money transmission is regulated | Partner with a regulated provider, or track IOUs only |
| Storing bank credentials | Huge liability; banned by aggregator terms | Use open-banking aggregators with OAuth-style consent |
| Category AI with no way to override | Users can't trust or fix it | Visible rules; AI suggestions the user confirms |
| Free tier that caps the core action | Users feel the app was taken from them | Cap advanced features, not the reason people came |

---

## Pitfalls

- **Rounding when splitting:** distribute remainders deterministically (recipe 3), and show it ("Alex pays 1p more").
- **Time zones:** "this month" depends on the user's zone; store timestamps in UTC and compute periods in the user's zone.
- **Currency conversion:** store the original amount and currency plus the rate used; never overwrite.
- **Screenshots of balances** shared in support chats leak data; add a privacy mode.
- **Notification wording:** "You spent £42 at …" is useful; "You're overspending again!" shames and drives uninstalls ([[Notifications, Interruptions and Attention Psychology]]).
- **Minors:** finance features for under-18s need parental consent and extra protections; game currencies bought with real money fall under consumer and loot-box rules ([[Designing for Children and Teens - Developmental Psychology]]).

## FAQ

**Can I build a budgeting app without a licence?** Manual tracking and file import, generally yes. Reading bank data needs a regulated aggregator. Holding or moving money needs a licence or partner. Get advice for your country.

**Do I need double-entry for a simple game currency?** Not strictly, but an append-only log of every change with a reason is the minimum. Double-entry costs little more and catches bugs.

**Is a streak OK in a finance app?** A gentle "reviewed your budget this week" check is fine. Daily logging streaks punish normal life and push people to quit after one miss ([[Habit and Streak Design]]).

**How do I show fees without scaring people?** Show the full breakdown in a small table before confirmation, plus one sentence on why the fee exists. Transparency builds more trust than a low headline price.

**Should I add AI insights?** Only if they are correct and explain themselves ("Groceries up 18% vs your 3-month average"). Never give personalised investment advice.

**What about crypto?** Regulated differently in every region and changing fast; out of scope for most indie apps.

## Unverified / changes fast

- Monzo's customer count (16M+) and Spain launch come from press coverage of 2026; check monzo.com/annual-report/2026.
- YNAB price and trial are from third-party 2026 review sites; check ynab.com.
- Monzo FCA fine amount, Splitwise free-tier limits, Klarna/BNPL regulation dates and CFPB 1033 status are general knowledge, **unverified**.
- Revolut figures are from Revolut's own blog and results release (2026).
- Regulation table is a simplified summary; not legal advice.

## Real-world references

- [[Payments Backend Deep Dive - Stripe Paddle and Polar]] — idempotency and webhooks in practice.
- [[Architecture Case Studies - Web, Backend and SaaS]] — ledgers and consistency.
- [[Postmortems - Game Launches, Live Ops and Economy Failures]] — duplication bugs and economy collapses.
- CFPB enforcement action against Block, Inc. (consumerfinance.gov/enforcement/actions/block-inc).

## Sources

- Robinhood settlement: bostonglobe.com 2024-01-18; investmentnews.com "Robinhood to pay $7.5M to settle Massachusetts charges"; velaw.com insight "Game Over" (checked 2026-12-01).
- Cash App: consumerfinance.gov newsroom "CFPB orders operator of Cash App to pay $175 million…" and consent order PDF 2025-01 (checked 2026-12-01).
- Revolut: revolut.com/blog/post/revolut-number-of-customers; Revolut 2025 results news release (checked 2026-12-01).
- Monzo: monzo.com/annual-report/2026; tech.eu 2026-05-19; ffnews.com (checked 2026-12-01 via search).
- YNAB: thepennyhoarder.com YNAB review 2026; getfinny.app/blog/ynab-pricing-2026; fincomparelab.com (checked 2026-12-01).
- Everything marked (gk) is general knowledge, not checked on 2026-12-01.

## Related

- [[App Teardowns MOC]] · [[Feature Ideas Bank]] · [[Consumer and Cool App Teardowns]] · [[Paid Utility Teardowns]] · [[Developer Platform and SaaS Teardowns]]
- [[Dark Patterns and Ethical Monetization]] · [[Dark Patterns and the Law - Regulation Tracker]] · [[Habit and Streak Design]] · [[Digital Wellbeing and Healthy Engagement Design]]
- [[Payments Backend Deep Dive - Stripe Paddle and Polar]] · [[Discord Economy, Shop and Minigames System Build]] · [[Trading System Walkthrough]] · [[Webhooks Receiving and Sending Reliably]]
