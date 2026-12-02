---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [app-building, teardown, marketplace, e-commerce, trust, two-sided, payments]
source: claude-chat
cssclasses: [sec-teardowns]
type: teardown
summary: "Teardowns of marketplaces and e-commerce platforms (Etsy, Vinted, Depop, eBay, Shopify, Gumroad, itch.io, Amazon, and Temu as a cautionary tale) covering 2026 fee models (seller-fee vs buyer-fee), the cold-start problem, trust systems (buyer protection, held payouts, verified reviews), search and ranking, offers and bundles, marketplace law in the UK, EU and US (DSA trader traceability, DAC7 and UK platform reporting, INFORM Consumers Act, 1099-K), a marketplace quality bar, recipes for an order state machine with held funds, verified-purchase reviews and offer/counter-offer, applied to an indie game-asset marketplace and a Roblox in-game player market."
use-when: ["building a marketplace, shop, store or listings site", "adding a player-to-player market, auction house or trading post to a game", "choosing a fee model (seller fee, buyer fee, subscription, revenue share)", "designing reviews, ratings and buyer protection", "checking seller verification and tax-reporting duties for a platform"]
stack: [typescript, postgres, stripe-connect, luau, roblox]
level: intermediate
---

# Marketplace and E-commerce Teardowns

> [!summary] TL;DR
> - **A marketplace is a trust machine with a search box.** Every winner solves "will I get what I paid for?" (buyer protection, held payouts, verified reviews) and "can I find it?" (search, filters, ranking) before anything else.
> - **Fee models moved to the buyer side for second-hand fashion:** Vinted charges sellers nothing and adds a buyer fee (renamed from "Buyer Protection fee" to "Vinted fee" in 2026 terms, v); Depop removed its 10% seller fee in the UK (2024) and US (from 2024-07-15, v) and added a buyer marketplace fee. Etsy keeps seller fees: $0.20 listing + 6.5% transaction + ~3% + $0.25 processing in the US (3p). Gumroad takes 10% + $0.50 per direct sale and 30% via Discover, and has been merchant of record since January 2025 (3p).
> - **Cold start:** seed one side yourself (be the first seller, import listings, or start in one niche/city), then make the other side's first experience perfect. Vinted grew by letting sellers list free; itch.io by letting creators set their own revenue share (including 0%).
> - **Temu is the cautionary tale:** the European Commission fined it **€200M** under the DSA in 2026 for failing to assess risks of illegal products (v: Commission press release IP/26/1178, seen via search), after preliminary findings in July 2025.
> - **Law you can't skip:** the EU DSA makes marketplaces verify traders (Art. 30) and design interfaces that show who sells; EU DAC7 and the UK's platform reporting rules (from 2024) require reporting seller income; the US INFORM Consumers Act (in force 2023-06-27) requires verifying high-volume sellers. Use a payments provider with marketplace support (Stripe Connect, Adyen for Platforms) rather than holding funds yourself.
> - **For games:** a player market is a marketplace too — escrow both sides, log every trade, cap prices against obvious scams, and follow platform rules on real-money trading ([[Trading System Walkthrough]]).

## Use this note when

- You are building a marketplace, digital store, listings site or Shopify-style shop.
- You are adding an auction house, trading post or player shop to a game.
- You need a fee model, buyer protection, reviews or seller verification.
- **Read instead:** storefront and checkout UI → [[E-commerce Storefront, Product Page and Checkout UI References]]; payment plumbing → [[Payments Backend Deep Dive - Stripe Paddle and Polar]] and [[Payment Providers Compared - Fees Table]]; selling your own software → [[Where to Sell Desktop Software]]; Roblox trading code → [[Trading System Walkthrough]]; UGC items on Roblox → [[UGC Item Creation and Selling]]; fraud → [[Fraud, Card Testing and Chargeback Prevention for Direct Sellers]]; tax → [[VAT and Sales Tax for Software Sellers]].

**Block order:** What it is · Who uses it · Business model & fees · Core loop · Trust system · Hook features (with psychology) · What to steal · What to avoid. Marks: (v) official page, (3p) third-party, (gk) general knowledge, **unverified**. Checked 2026-12-01.

---

## Comparison table

| Platform | Type | Who pays (2026) | Trust system | Top hook | Lesson |
|---|---|---|---|---|---|
| Etsy | Handmade/vintage/digital, C2C/B2C | Seller: listing $0.20 + 6.5% + processing; optional Offsite Ads (3p) | Etsy Purchase Protection, reviews, Star Seller (gk) | "Unique" items + search | Seller-fee model with ads; search is the product |
| Vinted | Second-hand fashion C2C | **Buyer** pays the Vinted fee; sellers pay nothing (v) | Held payment until buyer confirms; prepaid labels | Zero-fee selling | Move fees to the side that values protection |
| Depop | Second-hand fashion, Gen Z | Buyer marketplace fee; sellers pay processing; boosts 12% (v/3p) | Payments via Depop; reviews | Instagram-like profiles | Social profiles sell |
| eBay | General, auctions + fixed price | Seller final value fees; UK private sellers fee-free since 2024 (gk) | eBay Money Back Guarantee | Auctions; anything | Auctions are fun but fixed price dominates |
| Shopify | Store builder (merchant-owned shops) | Merchant subscription (Basic $39/mo, $29/mo yearly) + payments fees (3p) | Merchant's own; Shop Pay | Your own store in an afternoon | Platform for shops, not a marketplace |
| Gumroad | Digital products for creators | 10% + $0.50 per direct sale; 30% via Discover (3p) | Merchant of record (handles VAT/sales tax) | Sell a file with a link | MoR removes tax pain for creators |
| itch.io | Indie games and assets | Creator-set revenue share (default 10%, can be 0%) (gk) | Simple refunds by creators | Pay-what-you-want, bundles, jams | Let creators choose the cut |
| Amazon | Everything | Seller referral fees, FBA fees, ads (gk) | A-to-z Guarantee, Prime | Fast delivery + reviews | Logistics as the moat |
| Temu | Cross-border discount | Platform-managed pricing (gk) | (weak; regulator action) | Gamified discounts | Cautionary: DSA fine, addictive-design probe |

---

## Etsy

**What it is.** A marketplace for handmade, vintage, craft supplies and digital downloads (gk).

**Fees (US, 3p 2026 guides).** **$0.20 listing fee** per listing (charged again on renewal and per extra unit sold), **6.5% transaction fee** (sources differ on whether shipping is included in the base), **payment processing ~3% + $0.25** (varies by country), **Offsite Ads** fee (12–15% when a sale comes from Etsy's external ads; mandatory above a sales threshold, gk). Typical total before ads ≈ 9.5% + $0.45 per order (3p). Etsy fees attract VAT in some regions (3p).

**Core loop.** Buyer searches → filters (price, shipping, star seller) → favourites → buys → review → seller gets visibility from sales and reviews.

**Hook features (with psychology)**

| Feature | Why it works | Psychology |
|---|---|---|
| Favourites (hearts) | Save without committing | Endowment; low-commitment action |
| "Only 1 left" / "In 20 carts" | Real scarcity for one-off items | Scarcity; social proof (can become a dark pattern if fake) |
| Personalisation box | Custom orders feel special | IKEA effect; uniqueness |
| Star Seller badge | Signals reliable sellers | Trust heuristic |
| Gift mode and gift guides | Shopping for others is a big use case | Reduces choice overload |

**What to avoid.** Repeated fee rises and mandatory ad fees angered sellers (2022 seller strike, gk). Marketplaces live on supplier goodwill; announce fee changes early and explain them.

---

## Vinted

**What it is.** A European-founded C2C second-hand fashion (and more) marketplace, strong in the EU and UK, also in the US (gk).

**Business model.** **Sellers pay no selling fees** (v: Vinted help "There are no selling fees"). Buyers pay a fee at checkout; Vinted's updated terms rename the **Buyer Protection fee** to the **Vinted fee**, described as the same fee calculated the same way (v: help article 1653; reported for US/UK/Australia terms in October 2026, 3p). The amount varies by item and order (v: price list); third-party estimates put it around 3–8% plus a fixed amount (3p). Sellers can pay for optional promotion ("bumps", Wardrobe Spotlight) (gk).

**Trust system.** Buyer pays Vinted; money is held until the buyer confirms the item is as described (or a short window passes); prepaid shipping labels with tracking; dispute flow (gk).

**Hook features (with psychology)**

| Feature | Why it works | Psychology |
|---|---|---|
| List in a minute from phone photos | Selling friction is the barrier | Ability (Fogg) |
| Zero seller fee | "Free money from my wardrobe" | Loss aversion avoided; easy yes |
| Offers and bundle discounts | Haggling feels like a win | Reciprocity; game-like negotiation |
| Favourites → price-drop alert | Seller gets a buy signal; buyer gets a deal | Anticipation |
| Held payment | Buyers trust strangers | Risk removal |

**What to steal.** Put the fee on the side that gets the protection; hold funds until confirmation; offers with a minimum floor.

---

## Depop

**What it is.** A fashion resale app with Instagram-like shop profiles, popular with Gen Z (owned by Etsy since 2021, gk).

**Fees.** Depop removed its **10% selling fee** in the UK (2024) and for new listings in the US from **2024-07-15**, adding a **buyer marketplace fee** (v: Depop newsroom/blog). Sellers still pay payment processing; boosted listings cost **12%** on sales the boost drove (v/3p).

**Lesson.** A seller profile that looks like a social feed (photos styled by the seller, follows, likes) makes the shop part of the seller's identity; sellers market themselves on TikTok and Instagram, bringing buyers in for free.

---

## eBay (brief)

Auctions created excitement and price discovery; fixed-price "Buy It Now" now dominates (gk). UK eBay removed selling fees for private sellers of most pre-owned items from 2024 (gk, **unverified** scope) to compete with Vinted. eBay's Money Back Guarantee and detailed seller ratings remain the trust core.

---

## Shopify (brief)

**What it is.** A hosted store builder: each merchant owns a store and customers; apps add features (gk). Not a marketplace (no shared buyer pool, apart from the Shop app).

**Price.** Basic **$39/month** monthly or **$29/month** billed yearly (3p: NerdWallet and other 2026 guides); plus Shopify Payments fees or a transaction fee if using another processor (gk).

**What to steal.** The **app store** model (merchants install features; developers earn) and **theme** system; a checkout (Shop Pay) that remembers buyers across stores. If you build an e-commerce tool, a Shopify app may be easier distribution than a standalone product (see [[Embeddable Widgets and Script Snippets for Other Websites]]).

---

## Gumroad and itch.io (digital goods)

**Gumroad.** Sell files, courses and memberships with a link. **10% + $0.50** per direct sale, **30%** on sales via Gumroad Discover, plus card processing; no monthly fee (3p 2026 guides). **Merchant of record since January 2025**: Gumroad calculates, collects and remits sales tax/VAT (3p). Fees are not returned on refunds (3p).

**itch.io.** Indie games, tools and assets. Creators choose the platform's share ("open revenue sharing"; default 10%, can be set to 0%) (gk). Pay-what-you-want with minimums, bundles (including large charity bundles), game jams as a content engine (gk).

**What to steal.** For digital-goods marketplaces: let creators set a price floor and "pay more if you like it"; jams and bundles create events; merchant-of-record handling removes the biggest pain for small sellers ([[Where to Sell Desktop Software]]).

---

## Amazon (brief)

The moat is logistics (Prime delivery) and reviews at massive scale (gk). Lessons that scale down: show delivery date before price comparison; "verified purchase" labels; Q&A on product pages. Cautionary: fake reviews are illegal in the UK (DMCC Act 2024, from 2025-04-06) and US (FTC fake-reviews rule, effective 2024-10-21) (gk; see [[App User Preferences and Reviews]]).

---

## Temu (cautionary)

**What it is.** A cross-border discount marketplace with heavy gamification (spin wheels, timers, "free gifts" for inviting friends) (gk).

**Regulation.** The European Commission opened DSA proceedings in **October 2024** (illegal products, addictive design, recommender systems, data access); **preliminary findings in July 2025** said Temu had not taken effective measures against illegal products (v: digital-strategy.ec.europa.eu; Euronews 2025-07-28); a **€200M fine** followed in 2026 (v: Commission press release IP/26/1178, seen in search results; date reported as May 2026). Later 2026 reports of new findings or an approved action plan conflict (3p) — check the Commission's site.

**Takeaway.** Gamified urgency (countdowns, spin-to-win, fake scarcity) plus weak seller checks draws regulators. Real scarcity on one-off items is fine; manufactured urgency is a dark pattern ([[Dark Patterns and Ethical Monetization]]).

---

## The cold-start playbook

| Tactic | Example | When it fits |
|---|---|---|
| Be the first supply | Seed listings yourself or with a few hand-picked sellers | Small niches, digital goods |
| Single-player mode | A tool useful without the marketplace (e.g. portfolio, inventory tracker) | Creators who need a reason to join |
| Free for the scarce side | Vinted: free selling | When supply is the bottleneck |
| Narrow niche first | Depop: Gen Z fashion; itch.io: indie games | Always — pick one category and region |
| Events | itch.io jams and bundles | Creative communities |
| Import | Let sellers import from Etsy/CSV | Sellers already selling elsewhere |
| Concierge | Manually match first 100 buyers and sellers | Services, high-value goods |

---

## Fee model decision guide

| If… | Choose | Watch out |
|---|---|---|
| Supply is scarce, buyers want protection | Buyer fee, sellers free (Vinted, Depop) | Buyers see higher checkout totals; show the fee early |
| Sellers are businesses with margins | Seller commission (Etsy, eBay, Amazon) | Fee rises cause seller revolts |
| Sellers want control and own customers | Subscription store builder (Shopify) | Not a marketplace; no shared traffic |
| Creators sell digital goods | Revenue share + MoR (Gumroad, itch.io) | Payout and tax admin; refund policy |
| You bring the traffic | Higher cut for marketplace-driven sales (Gumroad Discover 30%) | Explain the split clearly |
| Game player market | Transaction tax as a currency sink (e.g. 5–10% of the sale) | Players dislike high taxes; show it before listing |

---

## Marketplace law (UK / EU / US side by side)

| Duty | EU | UK | US |
|---|---|---|---|
| Know your traders | DSA Art. 30 trader traceability for online marketplaces; Art. 31 compliance by design (show trader identity) | Consumer law; Online Safety Act duties for user-to-user services; DMCC Act consumer enforcement | INFORM Consumers Act (in force 2023-06-27): verify "high-volume third-party sellers" (200+ sales and $5,000+ in 12 months) |
| Report seller income to tax authorities | DAC7 (from 2023; thresholds 30 sales or €2,000, gk) | UK platform reporting rules (OECD model) from 2024 (gk) | Form 1099-K; threshold restored to $20,000 and 200 transactions in 2025 (gk, **unverified**) |
| Illegal/unsafe products | DSA notice-and-action; General Product Safety Regulation (from 2024-12-13, gk) | Product safety law | CPSC; state laws |
| Reviews | UCPD: say how you check reviews are genuine | DMCC Act: fake reviews banned (from 2025-04-06) | FTC rule on fake reviews (effective 2024-10-21) |
| Holding funds | Payment services licence or a licensed provider | FCA authorisation or a licensed provider | Money transmitter licences or a provider (Stripe Connect etc.) |

Not legal advice. Use a payments provider with platform/marketplace support (Stripe Connect, Adyen for Platforms, PayPal for Marketplaces) to handle seller onboarding (KYC), split payments and many reporting duties.

---

## Build recipe 1: order state machine with held funds (TypeScript)

Not run — check before use. Models Vinted-style protection: funds are captured on purchase, held, and released to the seller only after delivery confirmation or a timeout. The actual money movement happens in your payment provider (for example, Stripe Connect separate charges and transfers); this code tracks state and decides when to release.

```ts
// order-machine.ts
export type OrderState =
  | "pending_payment" | "paid_held" | "shipped" | "delivered"
  | "completed" | "disputed" | "refunded" | "cancelled";

export type OrderEvent =
  | { type: "payment_succeeded" }
  | { type: "seller_cancelled" }
  | { type: "shipped"; tracking: string }
  | { type: "carrier_delivered"; at: number }
  | { type: "buyer_confirmed" }
  | { type: "buyer_opened_dispute"; reason: string }
  | { type: "auto_release_timer" }               // e.g. 48 h after delivery with no dispute
  | { type: "dispute_resolved"; outcome: "refund_buyer" | "pay_seller" }
  | { type: "ship_deadline_missed" };            // e.g. 5 days after payment

const transitions: Record<OrderState, Partial<Record<OrderEvent["type"], OrderState>>> = {
  pending_payment: { payment_succeeded: "paid_held" },
  paid_held:       { shipped: "shipped", seller_cancelled: "refunded", ship_deadline_missed: "refunded" },
  shipped:         { carrier_delivered: "delivered", buyer_opened_dispute: "disputed" },
  delivered:       { buyer_confirmed: "completed", auto_release_timer: "completed", buyer_opened_dispute: "disputed" },
  disputed:        { dispute_resolved: "completed" },   // outcome decides payout vs refund below
  completed: {}, refunded: {}, cancelled: {},
};

export type Effect =
  | { kind: "release_to_seller" }
  | { kind: "refund_buyer" }
  | { kind: "notify"; to: "buyer" | "seller"; template: string }
  | { kind: "schedule"; event: OrderEvent["type"]; inMs: number };

const H = 3_600_000;

export function step(state: OrderState, ev: OrderEvent): { next: OrderState; effects: Effect[] } {
  const target = transitions[state][ev.type];
  if (!target) throw new Error(`Invalid event ${ev.type} in state ${state}`);
  const effects: Effect[] = [];

  switch (ev.type) {
    case "payment_succeeded":
      effects.push({ kind: "notify", to: "seller", template: "new_order_ship_within_5_days" },
                   { kind: "schedule", event: "ship_deadline_missed", inMs: 5 * 24 * H });
      break;
    case "carrier_delivered":
      effects.push({ kind: "notify", to: "buyer", template: "delivered_check_item_48h" },
                   { kind: "schedule", event: "auto_release_timer", inMs: 48 * H });
      break;
    case "buyer_confirmed":
    case "auto_release_timer":
      effects.push({ kind: "release_to_seller" }, { kind: "notify", to: "seller", template: "payout_released" });
      break;
    case "seller_cancelled":
    case "ship_deadline_missed":
      effects.push({ kind: "refund_buyer" }, { kind: "notify", to: "buyer", template: "order_refunded" });
      break;
    case "buyer_opened_dispute":
      effects.push({ kind: "notify", to: "seller", template: "dispute_opened_respond_48h" });
      break;
    case "dispute_resolved":
      if (ev.outcome === "refund_buyer") return { next: "refunded", effects: [{ kind: "refund_buyer" }] };
      effects.push({ kind: "release_to_seller" });
      break;
  }
  return { next: target, effects };
}
```

Persist each event (append-only) and apply effects through a job queue with idempotency keys ([[Background Jobs and Queues]], [[Webhooks Receiving and Sending Reliably]], [[State Machines for Apps and Games]]). Scheduled events must check the order is still in the expected state when they fire.

---

## Build recipe 2: verified-purchase reviews (SQL)

Not run — check before use. Only buyers with a completed order can review, once per order; seller can reply once; ratings show count and distribution, not just an average.

```sql
create table reviews (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null unique references orders(id),   -- one review per order
  listing_id  uuid not null,
  seller_id   uuid not null,
  buyer_id    uuid not null,
  rating      smallint not null check (rating between 1 and 5),
  body        text check (char_length(body) <= 2000),
  seller_reply text,
  created_at  timestamptz not null default now(),
  hidden_reason text                                          -- moderation; never silently delete
);

-- Insert only if the order is completed and belongs to this buyer.
insert into reviews (order_id, listing_id, seller_id, buyer_id, rating, body)
select o.id, o.listing_id, o.seller_id, o.buyer_id, $3, $4
from orders o
where o.id = $1 and o.buyer_id = $2 and o.state = 'completed'
  and o.completed_at > now() - interval '60 days'
returning id;

-- Seller rating summary with a Bayesian average so 1 review of 5★ doesn't outrank 400 reviews of 4.8★.
-- prior: 10 imaginary reviews at the site-wide mean (e.g. 4.5).
select seller_id,
       count(*) as n,
       round(avg(rating)::numeric, 2) as raw_avg,
       round(((10 * 4.5) + sum(rating))::numeric / (10 + count(*)), 2) as ranked_avg,
       count(*) filter (where rating = 5) as five, count(*) filter (where rating <= 2) as low
from reviews where hidden_reason is null
group by seller_id;
```

Show "Verified purchase" on every review (all are), the distribution bar, and the seller's reply. Disclose how reviews are checked (EU UCPD requirement).

---

## Build recipe 3: offers and counter-offers with a floor (TypeScript)

Not run — check before use.

```ts
// offers.ts
export type Offer = {
  id: string; listingId: string; buyerId: string; sellerId: string;
  amountMinor: number; status: "open" | "countered" | "accepted" | "declined" | "expired";
  round: number; expiresAt: number; history: { by: "buyer" | "seller"; amountMinor: number; at: number }[];
};

export const OFFER_RULES = {
  minFractionOfPrice: 0.6,      // reject offers below 60% of list price (seller can change)
  maxRounds: 3,                 // buyer → seller counter → buyer final
  ttlMs: 24 * 3_600_000,        // offers expire after 24 h
  maxOpenOffersPerBuyer: 10,
};

export function makeOffer(listPriceMinor: number, amountMinor: number, sellerFloorFraction = OFFER_RULES.minFractionOfPrice) {
  if (!Number.isInteger(amountMinor) || amountMinor <= 0) throw new Error("Invalid amount");
  if (amountMinor >= listPriceMinor) return { autoAccept: true };
  if (amountMinor < Math.ceil(listPriceMinor * sellerFloorFraction)) {
    return { autoAccept: false, rejected: true, message: `Offers start at ${Math.ceil(listPriceMinor * sellerFloorFraction)}` };
  }
  return { autoAccept: false, rejected: false };
}

export function counter(offer: Offer, by: "buyer" | "seller", amountMinor: number, now: number): Offer {
  if (offer.status !== "open" && offer.status !== "countered") throw new Error("Offer closed");
  if (now > offer.expiresAt) return { ...offer, status: "expired" };
  if (offer.round >= OFFER_RULES.maxRounds) throw new Error("No more counters; accept or decline");
  const last = offer.history[offer.history.length - 1];
  if (last.by === by) throw new Error("Wait for the other side");
  // Counters must move toward agreement.
  if (by === "seller" && amountMinor < last.amountMinor) throw new Error("Counter must be higher than the offer");
  if (by === "buyer" && amountMinor > last.amountMinor) throw new Error("Counter must be lower than the seller's counter");
  return {
    ...offer, amountMinor, status: "countered", round: offer.round + 1,
    expiresAt: now + OFFER_RULES.ttlMs, history: [...offer.history, { by, amountMinor, at: now }],
  };
}
```

On acceptance, create the order at the agreed price and reserve the listing (single-quantity items: first accepted offer or purchase wins; others are auto-declined with a polite message).

---

## What great looks like (marketplace quality bar)

- [ ] Buyers see the **total price including all fees and shipping** before checkout.
- [ ] Funds are **held until delivery or confirmation**, with an automatic release timer and a clear dispute path.
- [ ] **Verified-purchase reviews only**, with distribution, seller replies and a public statement on how reviews are checked.
- [ ] Seller onboarding with **KYC through a payments provider**; trader identity shown where the law requires (EU).
- [ ] Search with filters that match how buyers think (size, condition, price, delivery time) and **typo tolerance** ([[Search UX - Search Boxes, Results and Filters]]).
- [ ] Listing in **under 2 minutes** on a phone, with photo guidance.
- [ ] Messaging between buyer and seller with **scam detection** (off-platform payment requests, links) and a warning banner.
- [ ] Clear **fee changes policy**: 30+ days' notice and an explanation.
- [ ] Every order event logged; support can see the full timeline.
- [ ] Report listing / report user on every page; prohibited items policy linked.

---

## Worked example: an indie game-asset marketplace (web)

**Idea.** A marketplace for sprites, sound packs, Godot/Unity tools and Roblox model packs.

**Steal and adapt**

| Stolen from | Hook | Adapted spec |
|---|---|---|
| itch.io | Creator-set share | Default 10% platform share; creators can raise it to support the site; pay-what-you-want with a minimum. |
| Gumroad | Merchant of record | Use an MoR payment provider so creators don't handle VAT/sales tax ([[Payment Providers Compared - Fees Table]]). |
| Etsy | Favourites + search | Hearts on assets; search by engine, style (pixel, low-poly), licence (CC0, commercial), price. |
| Amazon | Verified reviews | Only buyers can review; "Used in a shipped game" tag from reviewers who link their game. |
| itch.io jams | Events | Monthly "asset jam": theme, 7 days, winners featured on the home page. |

**Trust features.** Licence shown on every listing as a short plain-English summary plus the full text; preview images watermarked, downloads not; instant refunds within 14 days for digital goods unless downloaded (check UK/EU digital-content cancellation rules: consumers lose the right to cancel once download starts only if they gave express consent and acknowledgement, gk) ([[Customer Support and Refunds Playbook]]). Asset scanning for malware in tool packages ([[Free Models, Plugins and Backdoors - Staying Safe]] for Roblox model packs).

**Cold start.** Founders commission 50 CC0 packs and launch with them; first 100 creators keep 100% for six months.

---

## Worked example 2: a Roblox in-game player market (trading post with listings)

**Idea.** A pet game adds a trading post where players list pets for in-game coins, with a sales tax as a currency sink.

**Steal and adapt**

| Stolen from | Hook | Adapted spec |
|---|---|---|
| Vinted held funds | Escrow | When listed, the pet moves into market escrow (player can't use or trade it); on purchase, coins move first, then the pet, in one server operation. |
| Etsy favourites | Watchlist | Players can watch listings; notify on price drop while online. |
| Offers recipe | Haggling | Offers above 60% of the asking price; 2 rounds; 10-minute expiry in-game. |
| Fee guide | Sink | 5% sales tax removed from the economy; shown before listing ("You'll receive 950 of 1,000"). |
| Temu lesson | No fake urgency | No countdown "deals"; listings expire after 24 h with the pet returned. |

**Luau sketch (server-side purchase with escrow).** Not run — check before use.

```lua
--!strict
-- ServerScriptService/TradingPost.lua (sketch; persistence via your ProfileStore wrapper)
local Players = game:GetService("Players")
local Data = require(script.Parent.PlayerData)  -- getProfile(player), saveSoon(player)

type Listing = { id: string, sellerId: number, petUid: string, price: number, listedAt: number }
local TAX = 0.05
local MAX_PRICE = 1_000_000_000
local LISTING_TTL = 24 * 3600
local listings: { [string]: Listing } = {}     -- use MemoryStore for cross-server markets (see MemoryStore and MessagingService)
local busy: { [string]: boolean } = {}         -- per-listing lock

local TradingPost = {}

function TradingPost.list(seller: Player, petUid: string, price: number): (boolean, string?)
	if typeof(price) ~= "number" or price ~= math.floor(price) or price < 1 or price > MAX_PRICE then
		return false, "Invalid price"
	end
	local prof = Data.getProfile(seller)
	local pet = prof and prof.Pets[petUid]
	if not pet or pet.Locked then return false, "Pet unavailable" end
	pet.Locked = true                            -- escrow: cannot equip, trade or delete
	local id = game:GetService("HttpService"):GenerateGUID(false)
	listings[id] = { id = id, sellerId = seller.UserId, petUid = petUid, price = price, listedAt = os.time() }
	Data.saveSoon(seller)
	return true, id
end

function TradingPost.buy(buyer: Player, listingId: string): (boolean, string?)
	local l = listings[listingId]
	if not l then return false, "Listing gone" end
	if busy[listingId] then return false, "Someone else is buying this" end
	if l.sellerId == buyer.UserId then return false, "That's your listing" end
	if os.time() - l.listedAt > LISTING_TTL then return false, "Listing expired" end
	busy[listingId] = true

	local seller = Players:GetPlayerByUserId(l.sellerId)   -- this sketch only supports online sellers
	local bProf, sProf = Data.getProfile(buyer), seller and Data.getProfile(seller)
	if not bProf or not sProf then busy[listingId] = nil; return false, "Seller offline" end
	if bProf.Coins < l.price then busy[listingId] = nil; return false, "Not enough coins" end

	local pet = sProf.Pets[l.petUid]
	if not pet or not pet.Locked then busy[listingId] = nil; listings[listingId] = nil; return false, "Listing invalid" end

	-- All checks passed: move value in one go (no yields between these lines).
	bProf.Coins -= l.price
	sProf.Coins += math.floor(l.price * (1 - TAX))
	sProf.Pets[l.petUid] = nil
	pet.Locked = false
	bProf.Pets[l.petUid] = pet
	listings[listingId] = nil
	busy[listingId] = nil

	Data.log("market_sale", { listing = listingId, buyer = buyer.UserId, seller = l.sellerId, price = l.price })
	Data.saveSoon(buyer); Data.saveSoon(seller)
	return true, nil
end

return TradingPost
```

For offline sellers and cross-server markets, use a durable queue and session-locked profiles ([[DataStores, Session Locking and ProfileStore]], [[MemoryStore and MessagingService]]). Real-money trading of game items is against Roblox's rules; keep the market coin-only ([[Monetisation Policy, Safety and Age Rules]]). For person-to-person trades, follow [[Trading System Walkthrough]].

---

## Common AI mistakes

| Mistake | Why it's wrong | Do this instead |
|---|---|---|
| Building payouts by holding money in your own bank account | Unlicensed money transmission in many places | Stripe Connect/Adyen for Platforms or an MoR |
| Average rating sort | 1 five-star review beats 500 4.8s | Bayesian average + review count |
| Fake "X people are viewing this" | Dark pattern; illegal if false | Show real data or nothing |
| Fees revealed at the last step | Drip pricing; regulators target it (UK DMCC, US FTC junk fees rule for some sectors) | Show total cost on the listing |
| Two buyers can buy one item | No locking | Reserve on checkout start; transactional state change |
| Unlimited free listings with no spam control | Spam and scams flood search | Rate limits, new-seller limits, review queue |
| Game market that duplicates items on server crash | Coins or items moved in separate saves | Escrow + atomic swap + session locks |
| Ignoring seller verification | Breaks DSA/INFORM duties | KYC through the payments provider |

---

## Pitfalls

- **Disintermediation:** buyers and sellers take repeat deals off-platform. Make the platform worth staying on (protection, shipping labels, reviews), and warn about off-platform payments as a scam risk.
- **Search quality decides revenue**; log zero-result searches weekly and fix them.
- **Seller fee rises** cause public revolts; grandfather or phase in.
- **Chargebacks** land on the platform; hold funds long enough and keep delivery evidence.
- **Counterfeits and prohibited items** need a reporting flow and proactive checks.
- **Game markets** inflate if there is no sink; tax and listing fees remove coins ([[Core Loops, Progression and Rewards]]).

## FAQ

**Should I charge buyers or sellers?** Charge the side that values the protection and has more alternatives to the platform's absence; for C2C resale, buyer fees have won recently (Vinted, Depop).

**Do I need to be a merchant of record?** For digital goods sold globally by small creators, using an MoR provider saves enormous tax work. For physical goods marketplaces, sellers are usually the merchants and you use split payments.

**How do I stop scams in messages?** Detect phone numbers, emails, payment app names and links in early messages; show a warning; never let users pay outside checkout without warning.

**Auctions or fixed price?** Fixed price for most goods; auctions for rare, hard-to-price items or as a game event.

**How many listings before launch?** Enough that the first search in your niche returns a full page of good results (often 200–1,000 for a narrow niche).

**Can game players sell items for real money on my platform?** Not for Roblox items (against Roblox terms). For your own game, it's a regulated, high-fraud area; avoid it unless you have legal advice.

## Unverified / changes fast

- Etsy fee figures are from 2026 third-party guides; the transaction-fee base and Offsite Ads rates differ by source.
- Vinted fee amounts are third-party estimates; Vinted's own price list says it varies.
- Depop buyer-fee size and processing rates are third-party.
- Gumroad and Shopify prices are from 2026 third-party guides.
- itch.io revenue share default, eBay UK private-seller fees, 1099-K threshold change, DAC7 thresholds and GPSR date are general knowledge, **unverified**.
- Temu: the €200M fine is from a Commission press release seen in search results; later 2026 reports conflict.

## Real-world references

- [[E-commerce Storefront, Product Page and Checkout UI References]] — the screens.
- [[Postmortems - Game Launches, Live Ops and Economy Failures]] — duplication and market collapses.
- [[Architecture Case Studies - Web, Backend and SaaS]] — payments and order systems.
- Stripe Connect documentation (stripe.com/docs/connect, gk).

## Sources

- Vinted fees: vinted.com/help/1653; vinted.co.uk/pricelist; valueaddedresource.net (October 2026 terms) (checked 2026-12-01).
- Depop: news.depop.com "Depop removes selling fees in the United States…"; blog.depop.com/articles/us-depop-fee-change; depophelp seller fees page (checked 2026-12-01).
- Etsy fees: printful.com/blog/how-much-does-etsy-take-per-sale; checkoutpage.com/blog/etsy-fees; craftybase.com (checked 2026-12-01).
- Shopify and Gumroad: nerdwallet.com Shopify pricing; dodopayments.com/blogs/gumroad-fees-explained; sellfy.com/blog/gumroad-pricing (checked 2026-12-01).
- Temu: digital-strategy.ec.europa.eu (preliminary findings 2025-07); europa.eu ip-26-1178; euronews.com 2025-07-28; theregister.com 2026-11-18 (checked 2026-12-01).
- Everything marked (gk) is general knowledge, not checked on 2026-12-01.

## Related

- [[App Teardowns MOC]] · [[Feature Ideas Bank]] · [[Fintech and Personal Finance App Teardowns]] · [[Mobile Game Teardowns]] · [[Gaming and Social App Teardowns]]
- [[Trading System Walkthrough]] · [[UGC Item Creation and Selling]] · [[Payments Backend Deep Dive - Stripe Paddle and Polar]] · [[Search UX - Search Boxes, Results and Filters]]
- [[Cooperation, Gifting and Social Play Psychology]] · [[Dark Patterns and Ethical Monetization]] · [[App User Preferences and Reviews]]
