---
created: 2026-11-28
updated: 2026-12-01
tags: [software, gamedev, monetisation, steam, pricing, dlc]
source: claude-chat
cssclasses: [sec-gamedev]
type: guide
summary: "Making money from a pay-once PC game: pricing by comparables, regional pricing, Steam discount rules and the 2026–27 sale calendar, DLC, soundtracks and supporter packs, bundles and keys, other stores (Epic 0% on the first $1M per app per year), Early Access pricing, net revenue maths, direct sales through a merchant of record, a first-year plan, a quality bar and common AI mistakes."
use-when: ["setting the price of a Steam game", "planning launch discount and the first year of sales", "deciding whether to make DLC, a soundtrack or a supporter pack", "setting up bundles or a deluxe edition", "estimating what a sale actually earns after VAT, refunds and Steam's cut", "checking DLC ownership in a Godot or Unity game"]
stack: [steam, steamworks, godot, gdscript, unity, csharp]
level: intermediate
verified: 2026-11-28
---

# Monetisation for Premium PC Games

How a pay-once PC game earns money beyond the launch week: price, discounts, the Steam sale calendar, DLC and extras, bundles, and the other stores. Store setup and fees are in [[Publishing Indie Games]]; getting wishlists in [[Marketing an Indie Game]]; free-to-play, mobile and Roblox monetisation live in [[Monetisation]] and [[In-app Purchases and Subscriptions]]; ethics in [[Dark Patterns and Ethical Monetization]].

> [!summary] TL;DR
> - **Price by comparison**, not by hours worked: find 10 similar recent games on Steam (genre, length, art level, review count) and sit at or slightly below their median. Common indie bands: **$4.99–$9.99** short/arcade, **$14.99–$19.99** 5–15 hours, **$24.99+** deep/replayable (rule of thumb). Too cheap leaves no room for discounts.
> - **Steam discount rules** (Steamworks docs, checked 2026-11): optional **launch discount 7–14 days, max 40%**; then **30 days** before any other discount; **30 days** between discounts, except seasonal sales; a **price increase blocks discounts for 30 days**; a product still in its 30-day release or price-increase cooldown **can't join a seasonal sale**.
> - **Sale calendar**: Winter Sale **2026-12-17 → 2027-01-04**; Next Fest **2027-02-22 → 03-01**; Spring Sale **2027-03-18 → 03-25**; Next Fest **2027-06-14 → 06-21**; Summer Sale **2027-06-24 → 07-08**; Autumn/Winter 2027 not announced yet. Check the Steamworks page before planning.
> - **Extras that work for premium games**: a real expansion (new content, 20–40% of base price), **soundtrack DLC** ($2.99–$9.99, needs the composer's permission), **supporter pack** ($3–$10), artbook, and a **deluxe bundle** of base + extras. Cosmetic DLC is fine; cutting core content to sell back is not.
> - **Net per sale** on Steam is roughly **50–60% of the headline price** after VAT, regional pricing, refunds and the 30% cut (rule of thumb); model it with the calculator below.

## Use this note when
- You're about to set the price on your Steam store page.
- You're planning launch week and the first year of discounts.
- Fans ask "how can I support you more?" and you need extras that aren't predatory.
- Read instead: [[Publishing Indie Games]] (Steam Direct, store page, Early Access), [[Post-Launch Updates and Pricing Changes]] (changing prices on desktop apps; similar thinking), [[VAT and Sales Tax for Software Sellers]] and [[UK Tax and Business Basics for Selling Software]] (tax).

## 1. Setting the base price

Process:
1. List 10–20 comparable games released in the last 3 years (same genre, similar length, art quality, scope). Use SteamDB or Gamalytic-style estimators for review counts and prices (third-party estimates, not Valve data).
2. Note their base price and launch discount. Drop outliers (big publishers, viral hits).
3. Place your game honestly: fewer features or shorter → lower band.
4. Pick a price that leaves room: you'll spend most of the game's life at 20–50% off.
5. Test the reaction with your demo audience and Discord, but don't run polls on price (people always say lower).

Signals that justify a higher price: strong replayability (roguelites), co-op, a long campaign, high review scores from a demo/Next Fest, a niche with loyal buyers (strategy, sims). Signals for lower: short (under 2 hours means refunds become possible: Steam's refund window is 14 days and under 2 hours played), pixel-art arcade, crowded genre.

Price psychology: $X.99 endings are standard on Steam; the Steam "under $10" and "under $5" filters and sale pages are real discovery surfaces; a price ending in .99 also sets the regional matrix cleanly.

**Early Access**: price lower than planned 1.0 and say clearly whether the price will rise. Raising the price triggers the 30-day discount block, so plan the increase away from sales.

## 2. Regional pricing

- Steamworks offers Valve's **recommended regional prices** generated from your USD price. Use them as the default; adjust only with a reason.
- UK and EU prices on Steam **include VAT** (Valve collects and remits it as the marketplace), so a £15.99 sale is about £13.33 before VAT for UK buyers.
- Argentina and Turkey were moved to USD-denominated regional pricing (LATAM-USD and MENA-USD) in 2023 (**unverified** current regions).
- Very low regional prices invite key arbitrage if you sell keys on third-party stores; Steam's own region locks reduce gift abuse.
- Set GBP, EUR and USD by hand to "nice" numbers if the recommended ones look odd (for example $14.99 / £12.79 / €14.79 are typical recommended-style results, **unverified**).

## 3. Launch discount and the first year

The launch discount is optional, set before release, runs **7–14 days**, max **40%**. Typical indie choice: **10–20%** for 7–14 days. It rewards wishlisters (Steam emails wishlisters when a game releases and when it's discounted, per Valve's wishlist docs) and gives you a "launch sale" message.

After launch: **30-day release cooldown** (from release, and from the end of the launch discount), then normal 30-day spacing between discounts; seasonal sales are exempt from the spacing rule but not from the release and price-increase cooldowns.

Worked example (dates from the published 2027 calendar):

| Date | Event | Discount |
|---|---|---|
| 2027-02-22 → 03-01 | Next Fest with demo (one Next Fest per title) | none |
| 2027-04-15 | Launch (clear of the Spring Sale 03-18 → 03-25) | 15% launch discount for 14 days |
| 2027-04-29 | Launch discount ends; 30-day cooldown to 2027-05-29 | none |
| 2027-06-24 → 07-08 | Summer Sale (eligible: cooldown over) | 20% |
| ~2027-08 | Major free update + daily deal or custom discount (if 30 days after Summer Sale) | 25% |
| Autumn 2027 | Autumn Sale (dates **TBA**) | 25% |
| Winter 2027 | Winter Sale (dates **TBA**) | 30% |
| 2028 onward | Seasonal sales, themed fests your game fits | 35–50%, deeper for old titles |

Rules of thumb: deepen discounts slowly (first sale 15–25%); a discount you've already given becomes the "real" price in buyers' minds; SteamDB price history shows every discount, so erratic deep cuts train people to wait.

**Themed fests** (for example a Dinos vs. Robots Fest 2027-03-29 → 04-05, per press coverage of Valve's calendar) need an opt-in and genre fit; you usually discount during them. Daily deals and Midweek Madness are invite-only via Valve.

## 4. DLC, expansions and extras

Each DLC is its own Steamworks app ID with its own store page, attached to the base game (no extra Steam Direct fee for DLC, **unverified** but long-standing practice). DLC shows on the base game page and in the "content for this game" section.

| Extra | Price (rule of thumb) | Effort | Notes |
|---|---|---|---|
| **Expansion** (new levels, characters, story) | 20–40% of base price | High | Biggest revenue; also a marketing beat that re-surfaces the base game. Release with a base-game discount. |
| **Content pack** (new mode, cosmetics, skins) | $1.99–$4.99 | Low–medium | Keep it clearly optional; don't sell power in a single-player premium game unless it's clearly a cheat/convenience pack players ask for |
| **Soundtrack** | $2.99–$9.99 | Low (if music exists) | Steam has a dedicated Soundtrack app type, and soundtracks can be bought without the base game (**unverified** exact rules); include MP3 + FLAC; check your music licence allows sale ([[Sound Effects and Music Sources and Licences]]) |
| **Artbook** | $2.99–$5.99 | Medium | PDF of concept art and sketches |
| **Supporter pack** | $3–$10 | Very low | Thank-you name in credits, wallpapers, a dev commentary; buyers know it's a tip |
| **Deluxe edition** | Base + extras bundle at 10–20% off | Low | Steam bundle so owners of parts pay only for the rest |
| **Cosmetic DLC for multiplayer** | $0.99–$4.99 | Medium | Fine if gameplay-neutral |

What to avoid in premium PC games: loot boxes and paid random rewards (rating and legal issues, and UK industry principles on loot boxes; [[Monetisation Policy, Safety and Age Rules]]), day-one DLC that looks cut from the base game, pay-to-skip grinds you designed in, and timers.

Free updates still matter: Steam users reward ongoing support with reviews, and an update + discount + Steam event post is the standard way to create a sales spike months after launch ([[Marketing an Indie Game]]).

### Checking DLC ownership

GodotSteam (GDExtension/module for Godot 4):

Not run — check before use.

```gdscript
# dlc.gd — autoload "Dlc" (requires GodotSteam and steam_appid.txt during development)
extends Node

const DLC_SOUNDTRACK := 1234560        # YOUR_DLC_APP_ID placeholders
const DLC_EXPANSION := 1234570
var owned := {}

func _ready() -> void:
	if not Engine.has_singleton("Steam"):
		return                                # non-Steam build: everything handled elsewhere
	var init: Dictionary = Steam.steamInitEx()
	if init.get("status", 1) != 0:
		push_warning("Steam init failed: %s" % init)
		return
	for id in [DLC_SOUNDTRACK, DLC_EXPANSION]:
		owned[id] = Steam.isDLCInstalled(id)
	Steam.dlc_installed.connect(func(app_id: int): owned[app_id] = true)   # bought while running

func has_expansion() -> bool:
	return owned.get(DLC_EXPANSION, false)

func open_store(app_id: int) -> void:
	if Engine.has_singleton("Steam"):
		Steam.activateGameOverlayToStore(app_id)
	else:
		OS.shell_open("https://store.steampowered.com/app/%d/" % app_id)
```

Steamworks.NET (Unity or any C# game):

Not run — check before use.

```csharp
using Steamworks;
using UnityEngine;

public static class DlcService
{
    public const uint Expansion = 1234570;           // YOUR_DLC_APP_ID

    public static bool Owns(uint dlcAppId)
    {
        if (!SteamManagerReady()) return false;
        return SteamApps.BIsDlcInstalled(new AppId_t(dlcAppId));
    }

    public static void OpenStore(uint appId)
    {
        if (SteamManagerReady() && SteamUtils.IsOverlayEnabled())
            SteamFriends.ActivateGameOverlayToStore(new AppId_t(appId), EOverlayToStoreFlag.k_EOverlayToStoreFlag_None);
        else
            Application.OpenURL($"https://store.steampowered.com/app/{appId}/");
    }

    // Replace with your Steam init wrapper (e.g. SteamManager.Initialized from the Steamworks.NET sample)
    static bool SteamManagerReady() => SteamAPI.IsSteamRunning();
}
```

DLC content delivery: simplest is to ship DLC files in the base depot and unlock by ownership (fine for small cosmetic DLC; it can be data-mined). For large expansions use a separate DLC depot so the files download only for owners. Never trust ownership checks for anything online-competitive without server verification ([[Licensing and Anti-Piracy]]).

## 5. Bundles and keys

- **Steam bundles**: group your products (base + DLC, or your games together, or with a friend's games by agreement). Buyers who own some items pay only for the rest ("complete the set"). Bundle discount is a fixed percentage set by you (Valve sets minimum/maximum rules, **unverified** current limits).
- **Franchise and developer pages**: Steam creator/developer homepages let followers know about your next game; sale events can be run for your catalogue.
- **Steam keys**: free to request in Steamworks for press, streamers, giveaways and selling on other stores (Humble, Fanatical, your own site). Valve's key rules expect that you don't give customers elsewhere a better deal than Steam users get for long (parity), and very large key requests can be reviewed (**unverified** exact wording). Use Keymailer/Lurkit/Woovit-style platforms to vet streamer requests; most unsolicited key emails are resellers.
- **Bundle sites** (Humble Bundle, Fanatical, itch.io charity bundles): good for a long-tail cash bump 1–2 years after launch; they can cannibalise Steam sales if done early.

## 6. Other stores

| Store | Cut (as known, **verify**) | Use |
|---|---|---|
| Steam | 30% / 25% after $10M / 20% after $50M | Main PC revenue |
| itch.io | You choose; default 10% | Jam games, demos, pay-what-you-want, early supporters |
| GOG | Typically reported 30% (curated) | DRM-free audience; pitch your build |
| Epic Games Store | 12% standard; Epic announced in 2025 that developers keep 100% of the first $1M per app per year from June 2025 (confirmed 2026-12-01: threshold resets each 1 January from 2026; recoupable obligations recouped first) | Extra reach, especially for Unreal games (no engine royalty on EGS revenue) |
| Microsoft Store / PC Game Pass | Via ID@Xbox | Game Pass deals are negotiated ([[Console Porting Deep Dive]]) |
| Humble Store / Fanatical | Varies; key sales | Mid/late life cycle |
| Your own site | Payment provider fees only | Selling keys or DRM-free builds directly ([[Payment Providers Compared - Fees Table]]) |

Store fee overview for software in general: [[Store Fees and Alternative Distribution 2026]].

## 7. Net revenue maths

What you actually receive per sale is much less than the price tag. A small model:

Not run — check before use.

```csharp
// RevenueModel.cs — rough net per sale and per 1,000 sales (console app or C# interactive)
using System;
using System.Collections.Generic;

record Region(string Name, double Share, double PriceUsd, double VatRate);

static class RevenueModel
{
    static void Main()
    {
        var regions = new List<Region>
        {
            new("US",     0.35, 14.99, 0.00),   // US prices exclude sales tax; Valve handles tax
            new("UK",     0.08, 15.60, 0.20),   // ~£12.79 in USD, VAT-inclusive
            new("EU",     0.22, 15.90, 0.21),   // average EU VAT ~21%
            new("Other",  0.25, 11.00, 0.10),
            new("LowPPP", 0.10,  6.00, 0.15),   // regional prices in low purchasing-power regions
        };
        double launchDiscount = 0.15;   // share of sales during the launch discount is large
        double discountedShare = 0.6;   // fraction of first-year sales made at some discount
        double avgDiscount = 0.25;
        double refundRate = 0.07;       // varies a lot by genre and length
        double steamCut = 0.30;

        double grossPerSale = 0, netPerSale = 0;
        foreach (var r in regions)
        {
            double price = r.PriceUsd * (1 - discountedShare * avgDiscount - (1 - discountedShare) * launchDiscount * 0.5);
            double exVat = price / (1 + r.VatRate);
            double afterRefunds = exVat * (1 - refundRate);
            double afterCut = afterRefunds * (1 - steamCut);
            grossPerSale += r.Share * r.PriceUsd;
            netPerSale += r.Share * afterCut;
        }
        Console.WriteLine($"Headline-weighted price: ${grossPerSale:0.00}");
        Console.WriteLine($"Net to developer per sale: ${netPerSale:0.00} ({netPerSale / grossPerSale:P0} of headline)");
        Console.WriteLine($"Per 1,000 sales: ${netPerSale * 1000:0} before income tax and costs");
    }
}
```

With these made-up inputs it prints roughly **$7–8 net on a $14.99 game (about 50%)**. Swap in your own Steamworks data after launch (Steamworks financial reports show net revenue by region). Then subtract UK income tax/NI or corporation tax ([[UK Tax and Business Basics for Selling Software]]); file a W-8BEN (individual) or W-8BEN-E (company) with Valve so the UK-US treaty rate applies to US withholding.

Sales estimates from reviews: the "Boxleiter number" rule of thumb says lifetime sales ≈ reviews × 20–60 (varies by price, genre and year; a community heuristic, **unverified** accuracy). Use it for sizing comparable games, not for promises.

## 8. Supporter-friendly extras outside Steam

- **Patreon/Ko-fi** for devlogs and early builds: small, steady; works best with an audience already ([[Building an Audience Before Launch]]).
- **Kickstarter**: marketing as much as money; reward fulfilment costs bite (physical rewards especially); deliver what you promise.
- **Merch** (shirts, pins, prints) via print-on-demand: low effort, low revenue, good for fans.
- **Physical editions** via limited-run publishers after a successful launch ([[Console Porting Deep Dive]]).

## Decision guide

| If | Then |
|---|---|
| First game, short arcade | $4.99–$7.99, 10% launch discount, soundtrack DLC if music is original |
| 5–15 h game with good Next Fest numbers | $14.99–$19.99, 15–20% launch discount |
| Early Access | Lower price now, publish the 1.0 price plan, raise it away from sales |
| Fans asking to support you | Supporter pack + soundtrack + artbook, bundled as a deluxe edition |
| Sales tailing off at 6–12 months | Free content update + discount + event; then plan an expansion if players are still active |
| Two or more games | Developer bundle; cross-promote in each game's menu |
| Offered a bundle-site deal at launch | Wait at least a year |
| Thinking about loot boxes | Don't, in a premium game |

## Worked example

**Goal:** a first-year money plan for a small arcade game like Orb Rush ([[Build a Small Game Start to Finish in Godot]]) moving from a free itch.io version to a paid Steam release: comparables-based price, launch discount and sale plan checked against the cooldown rules, two honest extras (a **soundtrack** and a **supporter pack** that unlocks a cosmetic palette), and the ownership check in GodotSteam. The numbers are an illustration, not a forecast.

### 1. Price from comparables

Not run — check before use (worksheet, not code).

```text
Comparables (short arcade / score-attack, released 2023–2026, 50–2,000 reviews):
  10–15 games, median base price observed: $4.99 (fill in from SteamDB before deciding)
Orb Rush scope: 1 mode + daily seed + 5 arenas, 1–3 min runs, high replay, no story
Decision: $4.99 base (under-$5 filter is a discovery surface); free itch.io web version stays as a demo
Launch discount: 10% for 7 days (small price, small discount; keeps room for sales)
```

A $4.99 game sits below Steam's 2-hour refund threshold in perceived length, so expect a higher refund rate than a 10-hour game; replay value (daily seed, unlocks) is what keeps players past 2 hours.

### 2. Discount calendar checked against the rules

| Date | Event | Discount | Rule check |
|---|---|---|---|
| 2027-02-22 → 03-01 | Next Fest with the demo | none | One Next Fest per title |
| 2027-04-08 | Launch | 10% for 7 days | Launch discount 7–14 days, ≤40% |
| 2027-04-15 | Launch discount ends | none | 30-day cooldown to 2027-05-15 |
| 2027-06-24 → 07-08 | Summer Sale | 20% | Release cooldown over: eligible |
| ~2027-09 | Free update "Arena Pack 2" + event post | 25% custom discount | ≥30 days after Summer Sale ends |
| Autumn/Winter 2027 | Seasonal sales (dates TBA) | 25–30% | Check the Steamworks calendar |

Launching 2027-04-08 keeps clear of the Spring Sale (2027-03-18 → 03-25) and leaves the Summer Sale eligible. A launch on 2027-06-10, for example, would still be inside its 30-day release cooldown on 2027-06-24 and miss the Summer Sale.

### 3. Extras

| Extra | Price | Content | Why it is fair |
|---|---|---|---|
| Orb Rush Soundtrack | $2.99 | The music loop stems, extended mixes, MP3 + FLAC | Only if the composer's licence allows sale; zero gameplay impact |
| Supporter Pack | $2.99 | Name in credits, 3 wallpapers, and a "Neon" palette for the arena | Cosmetic only, clearly labelled as a tip |
| Deluxe bundle | Base + both at ~15% off | Steam bundle, "complete the set" pricing | Owners of parts pay only for the rest |

### 4. Unlocking the supporter palette (GodotSteam)

Not run — check before use.

```gdscript
# scripts/autoload/supporter.gd  -> "Supporter"  (requires the GodotSteam addon; steam_appid.txt only during development)
extends Node
const SUPPORTER_DLC := 0              # YOUR_DLC_APP_ID
var owns_supporter := false

func _ready() -> void:
	if not Engine.has_singleton("Steam"): return             # itch.io / web builds: no Steam
	var steam = Engine.get_singleton("Steam")
	if not steam.isSteamRunning(): return
	owns_supporter = SUPPORTER_DLC != 0 and steam.isDLCInstalled(SUPPORTER_DLC)
	# purchases made while the game is running arrive as a callback (signal name **unverified** per GodotSteam version)
	if steam.has_signal("dlc_installed"):
		steam.dlc_installed.connect(func(app_id: int):
			if app_id == SUPPORTER_DLC: owns_supporter = true; Events.state_changed.emit(Game.state))

func palette() -> Dictionary:
	if owns_supporter and bool(Saves.get_setting("neon_palette", true)):
		return {"bg": Color("#0B0420"), "player": Color("#FFFFFF"), "enemy": Color("#FF2E88"), "orb": Color("#00F0FF")}
	return {"bg": Color("#0F1021"), "player": Color("#F8F4E3"), "enemy": Color("#FF5A5F"), "orb": Color("#48E5C2")}
```

The palette ships in the base depot and is only unlocked by ownership, which is fine for a cosmetic (section 4: data-mining it is harmless). Show a "Get the Supporter Pack" button in the options screen that opens the overlay to the DLC page (`activateGameOverlayToStore(SUPPORTER_DLC, 0)`) and hide it once owned.

### 5. Rough first-year net (illustration)

Not run — check before use (worksheet, not code).

```text
Units (all prices, all regions):      2,000   (illustrative)
Average realised price after discounts and regional pricing: ~$3.70 of $4.99
Gross:                                 ~$7,400
Less VAT/sales tax in tax-inclusive regions, refunds (~10%): ×0.80  -> ~$5,920
Less Steam 30%:                        ×0.70  -> ~$4,140
Extras (soundtrack + supporter, 8% attach at $2.99, same deductions): ~+$270
Before income tax:                     ~$4,400
```

Use the C# model in section 7 with your own Steamworks numbers after launch; the point of the worksheet is to set expectations and to show that extras add a little, not a lot, for a small game.

**Check it works:** in Steamworks, confirm the launch discount is configured before release, the 2027-06-24 Summer Sale shows the game as eligible, and a test account with the Supporter DLC granted sees the Neon palette while one without it doesn't.


## What great looks like (premium monetisation checklist)

- [ ] **Price justified by 10 comparables** in a sheet (title, price at launch, length, review count, release year) and the chosen price sits within their middle band.
- [ ] **Regional prices** reviewed against Valve's recommended matrix, with deliberate exceptions noted (no accidental $0.99 in a big market).
- [ ] **Launch discount decided** (0–20% is common for indies; up to the 40% max) and the **first-year discount calendar** checked against the 30-day rules.
- [ ] **Extras planned before launch** but not cut from the base game: soundtrack (with written rights), supporter pack, a deluxe bundle that's set up on day one.
- [ ] **Refund risk understood**: a game that's "done" in under 2 hours either has replay value or a price that makes refunds rare; the refund reasons report is read weekly after launch.
- [ ] **Net revenue modelled** (section 7) with VAT, regional mix, refunds (5–12% is a common range, **unverified**), store cut and engine royalty if any.
- [ ] **Keys handled safely**: Steam key requests limited to verified creators, bundle keys tracked; no key reselling sites.
- [ ] **No dark patterns**: no fake countdowns, no "discounts" from inflated prices, no paid loot boxes in a premium game ([[Dark Patterns and Ethical Monetization]]).

## Early Access pricing

| Choice | When it fits | Notes |
|---|---|---|
| EA price = planned full price | Content-rich EA, clear roadmap | No "price goes up" pressure; simplest |
| EA price 10–30% below full price, rise at 1.0 | Smaller EA build, transparent roadmap | Announce the increase in advance; Valve's rules block discounts for 30 days after a price increase |
| Free demo + paid EA | Most indie EA launches | The demo carries Next Fest and word of mouth |
| No EA | Short or story-driven games | EA reviews of an unfinished story hurt more than they help |

Steam requires Early Access games to be playable and to state what's missing; don't charge more in EA than at 1.0 ([[Publishing Indie Games]] has the EA rules).

## Revenue shape over the first year (rules of thumb, varies widely)

| Period | Share of first-year revenue (typical indie, **unverified**) | What drives it |
|---|---|---|
| Launch week | 25–40% | Wishlist conversion (first-week sales often ≈ 10–20% of wishlists, rule of thumb in [[Marketing an Indie Game]]) |
| Rest of month 1 | 10–20% | Reviews, streamers, algorithm momentum |
| Seasonal sales (Summer, Autumn, Winter) | 20–35% combined | Discounted wishlist conversions |
| Updates and DLC moments | 5–15% | Each major update is a mini-launch |
| Everything else | Remainder | Long tail |

Practical meaning: a strong launch week matters most, and every update should be timed to land before a seasonal sale so it shows up when the game is discounted.

## Second worked example: selling a DRM-free build directly from a website

**Goal:** sell the game (and a supporter pack) from the game's own website alongside Steam, delivering a DRM-free download plus a Steam key, using a **merchant of record** (MoR) such as Paddle, Lemon Squeezy or FastSpring so the MoR handles VAT/sales tax as the legal seller. This is a small web/SaaS-style integration. Tax and seller background: [[VAT and Sales Tax for Software Sellers]], [[Store Fees and Alternative Distribution 2026]].

**Why an MoR:** selling directly to consumers worldwide means collecting VAT in the EU and UK and sales tax in many US states. An MoR sells to the customer and pays you, taking a fee (often around 5% + a fixed amount, **unverified**; check each provider). Stripe alone is a payment processor, not an MoR, unless you use its tax and MoR products where available.

**Flow**

1. Checkout link on the website → MoR checkout (prices in local currency, tax added or included per region).
2. MoR sends a signed **webhook** on successful payment.
3. Your small server verifies the signature, allocates a Steam key from a pre-generated list (Steamworks → Request Keys, for direct sale use within Valve's key rules), creates a time-limited download link, and emails both.
4. Refunds: MoR webhook marks the order refunded; you revoke the download link (Steam keys can't be "taken back" from your side once redeemed, so price this risk in).

Not run — check before use (Node.js 20+, Express, generic HMAC verification; adapt the header name and signing scheme to your MoR's docs).

```typescript
// webhook.ts - verify an MoR webhook, then fulfil once (idempotently)
import express from "express";
import crypto from "node:crypto";

const app = express();
const SECRET = process.env.MOR_WEBHOOK_SECRET!;          // from the provider dashboard; never commit it

app.post("/webhooks/mor", express.raw({ type: "application/json" }), async (req, res) => {
  const signature = req.header("x-signature") ?? "";     // header name differs per provider
  const expected = crypto.createHmac("sha256", SECRET).update(req.body).digest("hex");
  const ok = signature.length === expected.length &&
             crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
  if (!ok) return res.status(401).end();

  const event = JSON.parse(req.body.toString("utf8"));
  if (event.type !== "order.paid") return res.status(200).end();   // acknowledge other events

  const orderId: string = event.data.id;
  if (await db.orders.exists(orderId)) return res.status(200).end(); // webhooks retry: be idempotent

  const key = await db.steamKeys.claimOne(orderId);                  // transaction: mark used atomically
  const download = await signedDownloadUrl("builds/game-1.0.3-win.zip", { expiresInHours: 72 });
  await db.orders.insert({ orderId, email: event.data.email, key: key.id, product: event.data.product });
  await mail.send(event.data.email, "Your copy of <Game>", { key: key.code, download });
  res.status(200).end();
});
```

(`db`, `signedDownloadUrl` and `mail` stand for your own data layer, object-storage signer and email service.)

**Edge cases:** webhooks arrive more than once and out of order (idempotency by order ID); a key pool running out must alert you before it's empty; keep download links expiring and regenerable from an order lookup page; store only what you need (email, order ID) under your privacy policy. Valve's rules on selling Steam keys elsewhere include price parity expectations (don't sell keys much cheaper than on Steam; **check the current Steam key rules**). **Check it works:** use the MoR's sandbox to buy, refund and re-send a webhook; the second delivery doesn't allocate a second key.

## Common AI mistakes with premium pricing

| Mistake | Fix |
|---|---|
| Prices by development hours ("2 years of work = $30") | Price by comparables and length/replayability |
| Recommends $0.99–$2.99 launch prices "to get volume" | Leaves no room for discounts; signals low quality on Steam |
| Plans a 50% launch discount | Launch discount max is 40% on Steam, and most indies use 10–20% |
| Ignores the 30-day discount cooldowns when planning sales | Check every date against the rules in section 3 and 7 |
| Suggests cutting content to sell as day-one DLC | Extras should be extra; cut content draws negative reviews |
| Forgets VAT/refunds/store cut in revenue forecasts | Model net per sale (section 7) |
| Sells keys directly without an MoR or tax plan | Use an MoR or set up tax collection properly |
| Treats Epic as 12% from the first dollar | 0% on the first $1M per app per year since June 2025, then 12% |
| Adds paid loot boxes to a premium game | Avoid; regulation varies by country and players dislike it |

## Pitfalls
- Pricing too low "to get sales": signals low quality and leaves no discount room.
- Launching inside the 30 days before a big seasonal sale: you can't join it.
- Raising the price right before a sale: 30-day discount lock.
- Giving a 50% discount in the first month: sets the perceived price permanently.
- Selling a soundtrack you don't have the rights to sell.
- Day-one cosmetic DLC that looks cut from the game; reviews will say so.
- Ignoring regional pricing; or hand-setting very low prices that invite key resellers.
- Treating unsolicited key requests as press.
- Forgetting VAT and the 30% when promising revenue shares to collaborators; base shares on **net receipts** in writing ([[Legal and Ops for Indie Software]]).

## Checklist
- [ ] Comparables list (10+) with prices saved in the project folder.
- [ ] Base price set in USD; regional prices reviewed (GBP/EUR checked by hand).
- [ ] Launch discount configured before release (7–14 days, ≤40%).
- [ ] Release date checked against the sale calendar and the 30-day release cooldown.
- [ ] Soundtrack/artbook/supporter DLC store pages ready (optional).
- [ ] Deluxe bundle created once extras exist.
- [ ] First-year discount plan written down.
- [ ] Revenue share agreements based on net receipts.
- [ ] W-8BEN/W-8BEN-E done in Steamworks.

## Quick reference

| Rule (Steamworks, checked 2026-11) | Value |
|---|---|
| Launch discount length | 7–14 days, ends 10am Pacific |
| Launch discount max | 40% |
| Release cooldown | 30 days from release and from launch-discount end |
| Between discounts | 30 days (seasonal sales exempt) |
| After a price increase | No discounts for 30 days, no exceptions; decreases don't trigger it |
| Discount size | Minimum 10%; maximum 90% per older Valve rules (one current summary says 95%; check) |
| Seasonal sale eligibility | Not during a release or price-increase cooldown |
| Refunds | Within 14 days of purchase and under 2 hours played |
| Steam cut | 30% / 25% over $10M / 20% over $50M |

## FAQ

**How do I pick a price for my first game?** List 10–20 comparable recent games, take the median, adjust for scope, and leave room for discounts; short arcade games usually sit at $4.99–$9.99 (section 1).

**Should I launch with a discount?** Usually a small one (10–20% for 7–14 days): it triggers wishlist emails and a "launch sale" message. The maximum is 40% (section 3).

**Can I join a Steam seasonal sale right after launch?** Not during the 30-day release cooldown. Plan the launch date so the first big sale falls after it (section 3, worked example).

**Is a soundtrack DLC worth it?** If the music is original and the licence allows sale, yes: low effort, steady small income, and fans like it (section 4).

**Are supporter packs seen as cash grabs?** Not when they are cosmetic, clearly labelled as a way to support the developer, and priced low.

**Should I sell keys on other stores?** Yes, in moderation (Humble, Fanatical, your own site), keeping price parity with Steam; be wary of unsolicited key requests, which are mostly resellers (section 5).

**How much of the price do I actually get?** Roughly 50–60% of the headline price on Steam after VAT, regional pricing, refunds and the 30% cut, before income tax (section 7).

**When should I bundle with other games?** After the game's first year, and with games that share an audience; early bundle deals can cannibalise full-price sales.

**How much does the Epic Games Store take?** Since June 2025: nothing on the first $1M of revenue per app per calendar year, then 12% (see [[Publishing Indie Games]]). Unreal games also owe no engine royalty on EGS revenue.

**Should I sell directly from my website?** It's worth it as a secondary channel for supporters (higher margin, DRM-free builds), not a replacement for Steam's discovery. Use a merchant of record so tax is handled (second worked example).

**When should the price go up after Early Access?** At 1.0, announced weeks ahead; remember the increase blocks discounts for 30 days, so don't raise the price right before a seasonal sale you want to join.

## Unverified / changes fast
- Discount maximum (90% vs 95%) and bundle discount limits.
- Autumn and Winter 2027 sale dates (not announced when checked); themed fest list for 2027.
- Soundtrack app type rules and whether DLC needs any fee.
- GOG revenue share.
- Regional currency groupings and example GBP/EUR conversions.
- Boxleiter-number ranges; refund-rate and net-percentage estimates (rules of thumb).

- Merchant-of-record fees and Steam key-sale parity rules; check the provider and Steamworks docs before launch.
- First-year revenue shares and refund-rate ranges are rough practitioner estimates.

## Real-world references
- [[Platform Policies and Guidelines Directory]] — Steam pricing, discount, key and store-content policies.
- [[Blogs, Newsletters and Communities]] — How To Market A Game and GameDiscoverCo cover pricing and sales data.
- [[Reading List - Books for App and Game Developers]] — "Product, indie business and selling" section.
- [[Architecture Case Studies - Games and Roblox]] — Roblox economies for contrast with premium pay-once design.
- Steamworks discounts documentation — https://partner.steamgames.com/doc/marketing/discounts
- Steamworks pricing documentation — https://partner.steamgames.com/doc/store/pricing
- Steamworks DLC documentation — https://partner.steamgames.com/doc/store/application/dlc
- GodotSteam — https://godotsteam.com/

- [[Store Fees and Alternative Distribution 2026]] — store and MoR fee comparison across platforms.

## Sources
- https://partner.steamgames.com/doc/marketing/discounts (discount rules: launch discount 7–14 days and 40% max, 30-day cooldowns, price-increase rule, seasonal sale eligibility; checked 2026-11 via search)
- https://partner.steamgames.com/doc/store/pricing (pricing, regional recommendations; checked 2026-11 via search)
- https://partner.steamgames.com/doc/marketing/discounts/seasonalsales (seasonal sales; checked 2026-11 via search)
- https://www.pcgamer.com/games/steam-reveals-all-the-sale-dates-and-themed-events-for-the-first-half-of-2027/ (2027 first-half calendar; checked 2026-11)
- https://insider-gaming.com/2027-steam-sales-revealed-for-first-half-of-the-year/ and https://windowsreport.com/valve-reveals-steam-sale-schedule-through-june-2027/ (Spring Sale 2027-03-18 → 03-25, Dinos vs. Robots Fest, Summer Sale; checked 2026-11)
- https://gamedev.net/news/4498/ (Winter Sale 2026-12-17 → 2027-01-04; checked 2026-11 via search)
- https://www.steampageanalyzer.com/blog/steam-discount-rules-2026 (third-party summary confirming 30-day rule replaced 28-day; checked 2026-11 via search, secondary)
- https://godotsteam.com/ and https://steamworks.github.io/ (GodotSteam and Steamworks.NET APIs; from memory, **unverified**)

- https://store.epicgames.com/distribution/revenue-programs/revenue-share (Epic 0% on first $1M per app per year, then 12%; checked via search 2026-12-01)

## Related
- [[Publishing Indie Games]] · [[Marketing an Indie Game]] · [[Launch Plan Template]]
- [[Monetisation]] · [[Dark Patterns and Ethical Monetization]] · [[Monetisation Policy, Safety and Age Rules]]
- [[Store Fees and Alternative Distribution 2026]] · [[Payment Providers Compared - Fees Table]] · [[Selling Games and Roblox Items vs Selling Apps]]
- [[UK Tax and Business Basics for Selling Software]] · [[VAT and Sales Tax for Software Sellers]] · [[Steam Tools Build Guide]]
- [[Console Porting Deep Dive]] · [[Game Engines & Gamedev MOC]]
