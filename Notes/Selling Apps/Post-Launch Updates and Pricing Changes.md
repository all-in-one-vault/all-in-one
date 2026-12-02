---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, selling, post-launch]
source: claude-chat
cssclasses: [sec-selling]
type: guide
summary: "After launch week: release cadence, changelog template, public roadmap, raising or lowering prices (Steam 30-day cooldowns), subscription price changes, paid major upgrades (v1 to v2) without breaking old licences, switching payment provider mid-life, sunsetting, a price-change email template and a C# 'What's new once per version' helper."
use-when: ["planning updates after launch", "writing a changelog or release notes", "raising the price of an app", "moving existing customers to a paid v2", "switching merchant of record after launch", "sunsetting a product"]
stack: [steam, microsoft-store, csharp]
level: intermediate
verified: 2026-11-28
---

# Post-Launch Updates and Pricing Changes

> [!summary] TL;DR
> - **Patch every few days in weeks 1–2**, then every 2–3 weeks, then monthly minors and a yearly major.
> - **Changelogs disclose privacy, licensing, ownership and signing changes before they ship** (the Bartender lesson). Always include a "Privacy / licensing" line.
> - **Raise prices with advance notice**; existing owners keep what they bought. On Steam a base-price **increase** blocks discounts and seasonal sales for **30 days** — schedule it well before a sale.
> - **Paid v2:** v1 licences keep working on v1 forever; recent buyers get v2 free; owners get 30–50% off.
> - Own your licence system so you can **switch provider** (Lemon Squeezy shuts down **2027-03-31**) without touching customers' keys.

## Use this note when

- Launch is done and you're planning month 2 onwards.
- You want to change the price or the model.
- You're shipping a paid major version or changing provider.

Read instead:
- Versioning and release notes in general → [[Versioning, Changelogs and Release Notes]].
- Update mechanics and signing → [[Auto-Update Options]] and [[Secure Auto-Update and Supply-Chain Safety]].
- Pricing models → [[Pricing Models for Desktop Utilities]] and [[Subscriptions vs One-Time vs Lifetime Deals]].
- Ending a project → [[Finishing, Shipping and Killing Projects]].

What to do after launch week: shipping updates, writing changelogs, running a roadmap, and changing prices or moving to paid upgrades without upsetting existing customers. Related: [[Launch Plan Template]], [[Pricing Models for Desktop Utilities]], [[Legal and Ops for Indie Software]], [[Analytics and Metrics for a Paid Desktop App]].

## Release cadence

| Phase | Cadence | Content |
|---|---|---|
| Weeks 1–2 | Patch every few days | Crash fixes, the top 3 bugs, hardware compatibility |
| Months 1–3 | Every 2–3 weeks | One visible feature per release + fixes |
| After month 3 | Monthly minor, yearly major | Minor = polish/features; **major = the paid upgrade moment** (if you use that model) |

Versioning: `MAJOR.MINOR.PATCH`. Tie licence terms to MAJOR ("v1 licences get all 1.x updates"), and keep that promise.

Update channels:
- **Stable** (everyone) and **Beta** (opt-in: a Discord role or a Steam beta branch).
- Microsoft Store MSIX updates arrive automatically. For MSI/EXE you ship the update yourself (submit a new package URL and handle in-app updates).
- On Steam, post an **event/news** item with each release; it notifies followers.

## Changelog template

Not compiled — check before use (template).

```markdown
## 1.4.0 — 2026-12-18

### Added
- Scrolling capture (Pro). Thanks @alex and @mira for the idea.
- Valorant and Marvel Rivals save-folder presets (Free).

### Changed
- Captures now save ~200 ms faster on large monitors.

### Fixed
- Second monitor captured at the wrong scale after closing a game (mixed-DPI setups).

### Privacy / licensing
- No changes. (Always include this line; say clearly when something changes.)
```

Rules:
- Write for users, not commit logs.
- **Disclose before you ship:** new telemetry, a new third-party SDK, ownership changes, a new signing certificate/publisher name, price or licence changes. Bartender's 2024 backlash came from changes users discovered themselves.
- Show "What's new" once in-app after an update, with a link to the full changelog.

## Code: show "What's new" once per version

Not run — check before use. C# (.NET 8). Stores the last version the user saw in settings; shows the panel once after each update, never on a fresh install's first run (onboarding covers that).

```csharp
// WhatsNew.cs
public sealed class WhatsNew
{
    private readonly ISettings _settings;   // your settings abstraction: Get/Set strings
    private readonly Version _current = typeof(WhatsNew).Assembly.GetName().Version ?? new Version(0, 0);

    public WhatsNew(ISettings settings) => _settings = settings;

    public bool ShouldShow()
    {
        var seen = _settings.Get("whatsnew.lastSeen");
        if (seen is null) { MarkSeen(); return false; }          // first install: skip
        return Version.TryParse(seen, out var v) && new Version(_current.Major, _current.Minor) > new Version(v.Major, v.Minor);
    }

    public void MarkSeen() => _settings.Set("whatsnew.lastSeen", _current.ToString());
}

public interface ISettings { string? Get(string key); void Set(string key, string value); }
```

Patch releases (1.4.1) don't trigger it; minor and major releases do.

## Public roadmap

- Use three columns: **Planned · In progress · Shipped**. Use Discord forum votes or GitHub Projects.
- Show no dates, only order. Mark Pro items clearly so nobody feels misled.
- Every month, move cards, reply on the cards you declined (with a reason), and thank whoever requested shipped items.

## Changing prices

### Raising the price (common after launch)

1. **Announce it in advance** (e.g. 2 weeks): "Price goes from £5.99 to £7.99 on <date>; buy now at the old price". This works as honest urgency.
2. **Existing owners keep what they bought.** The licence terms they bought under don't change.
3. **Steam:** after a base-price **increase**, you can't run a discount for **30 days**, and products in a price-increase cooldown can't join seasonal sales. So schedule increases **well before** a seasonal sale you want to join.
4. Update the price everywhere on the same day: site, MoR, Steam, Store, press kit.
5. Re-measure **revenue per visitor** for 2–4 weeks ([[Analytics and Metrics for a Paid Desktop App]]).

### Lowering the price

- Steam: a price **decrease** doesn't trigger the discount cooldown.
- Don't present a permanent cut as a "sale". Under UK, EU and US consumer law the reference price must be genuine.

### Subscription price changes

- Give existing subscribers notice by email, and let them cancel before it applies. With Stripe MP, Stripe itself sends renewal reminder emails: for UK and Australian customers before the 6- and 12-month anniversaries even if you turn regular reminders off, and before the 12-month anniversary elsewhere.
- Consider keeping current subscribers on their old price for a year (grandfathering). It's cheap goodwill.

### Subscription price-change rules by region

- **US:** state automatic-renewal laws (California's is the usual benchmark) require clear notice of material changes, including price, before the renewal at the new price, plus easy online cancellation (**not re-checked**).
- **EU:** price-change clauses in consumer contracts must be fair and transparent, and many countries require advance notice with a right to cancel before the new price applies; Germany also requires a cancellation button (**not re-checked**).
- **UK:** the DMCC regime below.

The practical rule that covers all three is at the end of this section.

### UK subscription rules from January 2027 (DMCC Act)

Orientation only, not legal advice. The Digital Markets, Competition and Consumers Act 2024 subscription contracts regime was set for spring 2027 in the government's consultation response (2026-04-02); on 2026-08-10 the Prime Minister announced it would be brought forward to **January 2027** (reported by Latham & Watkins, Lewis Silkin and DWF, October 2026). Secondary legislation and DBT guidance were still pending at 2026-10, so the exact day is **unverified**.

What it is expected to mean for a price change on a yearly plan (for example a notes app's sync subscription):
- **Reminder notices** before each renewal must give the renewal price and date and how to cancel. A price rise therefore has to appear in the reminder, not only in a blog post.
- **Easy cancellation**: online, in one go. The price-change email should include a direct cancel link.
- **Cooling-off** after a renewal of a longer contract or a trial converting (details pending): expect some subscribers to ask for a refund just after a renewal at the new price, and honour it.
- Clear **pre-contract information** for new buyers, including any price change after an introductory offer ends.

Practical rule: give at least 30 days' notice of a subscription price rise (more than the renewal reminder window), apply it only at the next renewal, and keep existing subscribers on the old price for a year if you can. Check the final regulations once published. See [[Subscriptions vs One-Time vs Lifetime Deals]] for the build list.

### Tax changes that affect your prices in 2027

- **US:** California (SB 122) and Colorado (HB 26-1223) start taxing SaaS and electronically delivered prewritten software from **2027-01-01**, per multiple advisory firms (agency guidance pending). If you sell through an MoR, it collects the tax; US prices are usually shown before tax, so your sticker doesn't change, but buyers in those states pay more at checkout. Selling direct, check your nexus ([[US Sales Tax Deep Dive for Selling Direct]]).
- **UK:** the trading allowance rises from £1,000 to £3,000 from 2027-04-06, and the dividend rates rose from 2026-04-06. Neither changes your sticker price, but both change what you keep ([[UK Tax and Business Basics for Selling Software]]).
- **EU:** VAT rates change country by country (check the European Commission's VAT rates list each January); an MoR updates checkout prices for you, but if your EU prices are tax-inclusive a rate change moves your payout. Not tax advice.

### Price-change email (copy)

> **Subject:** <App>'s price changes on <date> (yours doesn't)
>
> Hi, a quick heads-up. On **<date>** the Pro price goes from **£5.99 / $6.99 / €6.99 to £7.99 / $8.99 / €8.99** for new buyers (send each reader their own currency). Since launch <App> has gained <3 big features>, and the new price helps me keep updating it.
>
> **If you already own Pro, nothing changes.** Your licence keeps working and includes every 1.x update, as promised.
>
> If a friend has been meaning to buy, the current price runs until <date>.
>
> Thanks for supporting a solo developer. — <name>

### Subscription price-change email (copy)

For a yearly Pro plan such as a notes app's sync subscription. Send at least 30 days before the first renewal at the new price; the renewal reminder must repeat the new price (UK DMCC regime, US state laws).

> **Subject:** Your Pro renewal on <renewal date>: price and options
>
> Hi, a heads-up about your Pro plan.
>
> From **<date>**, Pro for new subscribers is **£29.99 / $34.99 / €32.99 a year** (was £24.99 / $29.99 / €27.99). **As an existing subscriber, you keep your current price for your next renewal on <renewal date>.** The new price would apply from the renewal after that, on <date + 1 year>, and I'll remind you again before then.
>
> Why: <one line, e.g. sync server costs and the end-to-end encryption work>.
>
> You don't need to do anything to keep Pro. If you'd rather stop, cancel any time here: <cancel link>. If you cancel, your notes stay on this PC, open normally and export as always; only Pro features (sync, attachments, version history) switch off.
>
> Thanks for supporting an independent app. — <name>

### Price changes by platform

The rules above are the consumer-law floor. Each platform adds its own mechanics.

| Platform | How a price change works | Gotchas |
|---|---|---|
| Own site + MoR (Paddle, Polar, Stripe MP, Creem, Dodo) | Create a new price; move existing subscriptions to it at their next renewal, or leave them grandfathered | Prices are usually immutable objects: you add a new one, never edit the old |
| Stripe Billing (selling direct) | New `Price` object; update each subscription item with `proration_behavior="none"` so the next invoice uses it | Send the notice email first; keep a list of who was notified and when |
| Steam | Request in Steamworks pricing tool | Increase → 30-day discount cooldown and no seasonal sales during it |
| Apple App Store (auto-renewable subscriptions) | Set new price in App Store Connect; choose whether existing subscribers keep the old price | Apple notifies subscribers; larger rises need the subscriber's consent, and smaller rises within Apple's limits can apply with notice (limits **unverified**; check App Store Connect Help) |
| Google Play subscriptions | Create a new base-plan price; migrate legacy price cohorts | Price increases are opt-in by default; opt-out increases are allowed only within Google's limits and regions (**unverified**) |
| Discord Premium Apps | SKU prices set in the Developer Portal | How existing subscribers are moved to a new price is **unverified**; read Discord's docs before changing; see [[Discord Bot Monetisation and Growth]] |
| Roblox | Edit the pass/product price; or let Managed Pricing / regional pricing adjust it | Players see price in Robux; never hard-code prices in UI; already-owned passes stay owned |
| Microsoft Store | Change price in Partner Center (takes effect after certification) | Store-run sales follow Partner Center rules |

### Code: move Stripe subscriptions to a new price at renewal (selling direct)

Not run — check before use. Python 3.11+, `stripe` package (v10 or later). Only for sellers on **Stripe Billing direct**; MoRs have their own APIs. Run once, after the notice emails went out at least 30 days earlier. Uses an environment variable for the key; never commit keys.

```python
#!/usr/bin/env python3
"""migrate_price.py - switch active subscriptions from OLD_PRICE to NEW_PRICE at the next renewal."""
import os
import csv
import stripe

stripe.api_key = os.environ["STRIPE_SECRET_KEY"]       # set in your shell, never in code
OLD_PRICE = "price_OLD_PLACEHOLDER"
NEW_PRICE = "price_NEW_PLACEHOLDER"
NOTIFIED_CSV = "notified_customers.csv"                 # customer_id,notified_at (ISO date)
DRY_RUN = True

notified = {}
with open(NOTIFIED_CSV, newline="", encoding="utf-8") as f:
    for row in csv.DictReader(f):
        notified[row["customer_id"]] = row["notified_at"]

moved = skipped = 0
for sub in stripe.Subscription.list(status="active", price=OLD_PRICE, limit=100).auto_paging_iter():
    if sub.customer not in notified:
        skipped += 1
        print(f"SKIP {sub.id}: customer {sub.customer} was never notified")
        continue
    item = next(i for i in sub["items"]["data"] if i["price"]["id"] == OLD_PRICE)
    print(f"{'WOULD MOVE' if DRY_RUN else 'MOVE'} {sub.id} (renews {sub.current_period_end})")
    if not DRY_RUN:
        stripe.Subscription.modify(
            sub.id,
            items=[{"id": item["id"], "price": NEW_PRICE}],
            proration_behavior="none",                 # no mid-period charge; next invoice uses NEW_PRICE
            metadata={"price_migration": "2027-01", "notified_at": notified[sub.customer]},
        )
    moved += 1

print(f"done: {moved} {'to move' if DRY_RUN else 'moved'}, {skipped} skipped")
```

Field names such as `current_period_end` have moved between Stripe API versions (newer versions put it on subscription items); check your pinned API version.

### Live-service cadence for games, Roblox and bots

| Product | Cadence that works | Price/offer changes |
|---|---|---|
| Roblox experience | Weekly or fortnightly updates; limited-time events tied to holidays | New passes/products per update; rotate limited offers; avoid devaluing passes people already bought |
| Discord bot | Fortnightly features; status page for outages | Add perks to premium rather than removing free features; announce changes in the support server first |
| Indie game on Steam | Patches in weeks 1–2, then content updates every 1–3 months | Seasonal sales after the launch discount cooldown; DLC for big additions |
| SaaS | Weekly small releases; monthly changelog email | Grandfather plans; move features between tiers only for new customers |
| Mobile app | Release every 2–4 weeks (store review time included) | Introductory offers and win-back offers through the store's own tools |

## Changing the business model after launch

| Change | Safe way |
|---|---|
| One-time → subscription | Existing owners keep their perpetual licence for the versions they bought (and ideally a long update window); subscription only for new buyers or new cloud features |
| Lifetime → one-time + update renewal | Existing lifetime owners stay lifetime; new buyers get `updatesUntil` |
| Free → Freemium (adding Pro) | Never move existing free features behind Pro; add new ones to Pro |
| Adding a commercial licence | Personal use stays free; announce a grace period for companies |

## Switching payment provider mid-life

1. Keep the **licence server as the source of truth**; the provider only sends "paid/refunded" events.
2. Add the new provider's webhook handler alongside the old one; both create licences in the same table.
3. Move the website's buy button to the new provider.
4. For subscriptions, migrate with the provider's tool (Lemon Squeezy → Stripe Managed Payments from 2026-12-02, per third-party sources) or ask subscribers to re-subscribe with a discount.
5. Keep the old webhook endpoint alive until the last renewal or refund on the old provider is done.
6. Update the privacy policy (new processor) and the receipt/descriptor FAQ.

## Paid major upgrade playbook (v1 → v2)

| Step | Detail |
|---|---|
| 1. Decide the cut-off | Who gets v2 free? E.g. anyone who bought within 90 days of the v2 launch |
| 2. Upgrade price | E.g. 50% off for v1 owners for 30 days, then 30% off. (Experiment 6 in [[Pricing Models for Desktop Utilities]]) |
| 3. Licensing | The v2 licence has a new `product`/`tier` or a later `updatesUntil`. v1 licences keep working on v1 forever ([[Licensing and Anti-Piracy]]) |
| 4. Communicate | Email owners first, with a personal tone: what's new, why it's paid, the upgrade price, and that v1 keeps working |
| 5. Steam | Usually a new app or DLC. Steam keys/discount rules apply. *How to handle Steam upgrade pricing between apps isn't researched here* |
| 6. Support | Saved reply: "Do I have to upgrade?" → "No, v1 keeps working; v2 is optional." |

## Sunsetting a product (if it comes to that)

- Announce early, stop selling, keep the licence server running for a long time, or **ship a final build that doesn't need the server** (e.g. it accepts any valid signed licence forever).
- For any app that holds user data (notes, journals, encrypted files): make sure export keeps working forever.
- The Lemon Squeezy shutdown (31 Mar 2027) shows why your licence system must not depend on a vendor you don't control.

## Monthly post-launch checklist

- [ ] Ship at least one release, with a changelog and a Steam event
- [ ] Update the roadmap; reply to the top requests
- [ ] Funnel + revenue review; pick one experiment for next month
- [ ] Support review: top tag → product or FAQ fix ([[Customer Support and Refunds Playbook]])
- [ ] One piece of content (devlog, settings guide, short video)
- [ ] Check upcoming Steam seasonal sales and plan around cooldowns
- [ ] Back up the licence DB and check the signing certificate's expiry

## Worked example

Two price changes for the example projects, with fees as of 2026-11-28 (Paddle's % applies to the checkout total; confirm in your payout report; £1 = $1.27 assumed). Not tax advice.

**1. Screenshot tray tool: £5.99 → £7.99 direct (UK buyer shown), $6.99 → $8.99 on Steam**

| | Before | After |
|---|---|---|
| Direct sticker (inc. VAT) | £5.99 | £7.99 |
| UK VAT | £1.00 | £1.33 |
| Paddle (5% + ≈ £0.39) | £0.69 | £0.79 |
| **Payout per direct sale** | **≈ £4.30** | **≈ £5.87** |
| Steam sticker (US buyer, no sales tax) | $6.99 | $8.99 |
| **Steam payout (70%)** | **$4.89 ≈ £3.85** | **$6.29 ≈ £4.95** |

- Breakeven: the rise pays off if you keep more than 4.30 ÷ 5.87 = **73%** of direct orders. For US buyers on your site ($6.99 → $8.99, no VAT) the payout goes from ≈ $6.14 to ≈ $8.04, a 76% breakeven — almost the same. Judge it on revenue per visitor over 2–4 weeks.
- Both prices are still under $10, so Paddle's bespoke-pricing note still applies; confirm your fee.
- Calendar: on Steam, a base-price increase starts a **30-day** discount cooldown and blocks seasonal sales during it. To join a seasonal sale, make the increase at least 30 days before that sale starts (check the sale dates in Steamworks; they are announced each year).
- Order: announce 2 weeks ahead (email + Steam event) → raise on the site, MoR, Steam and Store the same day → wait 30 days → join the next seasonal sale at 20–30% off the new price.

**2. Notes app yearly Pro: £24.99 → £29.99 (UK buyers shown; $29.99 → $34.99 in the US) with a year of grandfathering**

| | £24.99 | £29.99 |
|---|---|---|
| UK VAT | £4.17 | £5.00 |
| Paddle (5% + ≈ £0.39) | £1.64 | £1.89 |
| **Payout per renewal** | **≈ £19.18** | **≈ £23.10** |

With 200 subscribers due to renew and a 60% base renewal rate:
- **No grandfathering, raise now:** say an extra 5 points of churn → 110 renew × £23.10 = **£2,541**.
- **Grandfather for one renewal:** 120 renew × £19.18 = **£2,302** this year, then the higher price next year with fewer complaints and refund requests.
- The difference (£239) is the price of goodwill, and it lowers the risk of refunds just after renewal (UK cooling-off under the new regime; US and EU buyers who missed the notice).
- Lifetime: if you raise yearly to £29.99, consider moving lifetime from £59 to £69–£75 to stay near 2.5× yearly ([[Subscriptions vs One-Time vs Lifetime Deals]]).

**3. Moving off Lemon Squeezy (only if a product was on it)**

| Date | Action |
|---|---|
| 2026-11-16 | Lemon Squeezy stopped new sign-ups |
| Now | Export customers, licence keys and subscriptions; set up the new MoR and its webhook alongside the old one |
| Before 2027-01 | Ship an app update that validates keys against your own server (keys imported unchanged) |
| Before 2027-03-31 | Move every subscription (Stripe Managed Payments is the official path) or ask subscribers to re-subscribe with a discount; payments on Lemon Squeezy stop on this date |
| After | Keep the old webhook endpoint until the last refund window has passed |

Keys and affiliates don't migrate automatically, according to third-party guides.

**4. Second worked example: a Roblox simulator's mid-life price and offer changes**

A simulator two months after launch earns about 150,000 earned R$ a month: 40% from a VIP pass (399 R$), 60% from coin packs (developer products). Players complain coin packs feel weak.

| Change | How | Effect on existing players |
|---|---|---|
| Raise VIP to 499 R$ and add a new perk | Edit pass price; add the perk for all VIP owners | Owners keep VIP and get the perk free (goodwill, no complaint risk) |
| Make coin packs better value | Increase `grant` amounts in code; price unchanged | Nothing to migrate; future purchases get more |
| Weekend event: 2× coins from packs | Server-side multiplier with a start and end time in UTC | Announce in-game and in the community; real end time |
| Remove a pass | Stop selling it (take off-sale); keep honouring it in code forever | Owners keep the benefit; never revoke paid items |

Maths at the standard DevEx rate: if the VIP rise drops VIP sales by 10% but raises price by 25%, VIP revenue goes from 60,000 earned R$ to 60,000 × 0.9 × 1.25 = 67,500 earned R$ a month, about **+$28.50** (7,500 × $0.0038). Small, but it compounds with the better coin packs if they lift payer conversion. Measure payer conversion and ARPPU for two weeks before the next change ([[Monetisation]]).

## Common AI mistakes

| Mistake an AI makes | Correct approach |
|---|---|
| Editing an existing price object or changing a one-time buyer's terms | Create a new price; one-time owners keep what they bought |
| Moving subscribers to a new price immediately with proration | Apply at the next renewal, after 30+ days' notice |
| Raising a Steam price a week before a seasonal sale | Raise 30+ days before, because of the cooldown |
| Removing a free feature to push upgrades | Add new value to Pro instead; removing features causes backlash and refund requests |
| Revoking or devaluing a paid Roblox pass | Keep honouring it forever, even after taking it off sale |
| Silent SDK, telemetry or owner change | Disclose in the changelog's "Privacy / licensing" line before shipping |
| One price-change email for every country | Send each buyer their own currency and the rules for their region (UK DMCC, EU, US state laws) |
| Forgetting app-store consent rules | Apple and Google have their own subscriber-consent mechanics for price rises |

## What great looks like

A post-launch plan or price change is good enough when:
- [ ] Release cadence is written down, with a changelog and "Privacy / licensing" line for every minor or major release.
- [ ] Price changes have a notice date, an effective date and a list of who was notified, per platform.
- [ ] Existing one-time owners and paid game items are untouched; subscribers move only at renewal.
- [ ] The Steam cooldown and seasonal sale calendar have been checked.
- [ ] Subscription changes meet UK, EU and US rules side by side (reminder, cancel link, cooling-off where it applies).
- [ ] Revenue per visitor, conversion and churn are re-measured 2–4 weeks after the change.

## Pitfalls

| Mistake | Fix |
|---|---|
| Raising the Steam price just before a seasonal sale | 30-day cooldown; raise well before |
| Presenting a permanent cut as a "sale" | Reference prices must be genuine |
| Paid v2 that breaks v1 licences | v1 keeps working forever on v1 builds |
| Silent telemetry/SDK/ownership change | Changelog + email first |
| Promising roadmap dates | Show order, not dates |
| Shipping big releases on Fridays alone | Ship early in the week so you can patch |
| Letting the signing certificate expire | Calendar reminder; check monthly |

## Key takeaways

- Patch fast in weeks 1–2, then a steady cadence; majors are the paid-upgrade moments.
- Changelogs disclose privacy/licensing changes *before* shipping.
- Raise prices with advance notice and grandfathering, and mind Steam's 30-day price-increase cooldown.
- Old licences keep working on the versions they bought.

## FAQ

**Can I raise the price for people who already bought a one-time app?**
No need, and you shouldn't: a one-time licence covers what was promised (all 1.x updates). Price rises apply to new buyers only.

**How much notice should I give before a price rise?**
Two weeks for a one-time app is plenty, and the announcement doubles as a sales push. For subscriptions give at least 30 days and apply the rise at the next renewal; US state automatic-renewal laws already expect notice of a price change, and from January 2027 UK renewal reminders must carry the new price (exact rules pending).

**Does a Steam price drop start a cooldown?**
No, only a base-price increase does (30 days, and it blocks seasonal sales during that window). A permanent cut must not be presented as a sale ([[Pricing Models for Desktop Utilities]]).

**Should v2 be a paid upgrade or a free update?**
Paid only if v2 is clearly bigger (for a screenshot tool: video capture, OCR, cloud sharing). v1 keeps working; recent buyers get v2 free; owners get 30–50% off for a limited time.

**What happens to my subscribers when Lemon Squeezy shuts?**
Payments stop on 2027-03-31, so renewals after that fail unless you've moved them. Use Stripe Managed Payments (the official path) or another MoR, and keep your licence server as the source of truth so keys don't change ([[Licensing and Anti-Piracy]]).

**Do I need to tell users when I change payment provider?**
Yes: update the privacy policy (new processor), the receipt descriptor FAQ and the changelog's "Privacy / licensing" line. Card statements will show a new name, which causes chargebacks if nobody explains it ([[Customer Support and Refunds Playbook]]).

**How often should I ship after month 3?**
Monthly minors and a yearly major is a sustainable solo cadence. Each release gets a changelog and a Steam event, which keeps the store page active.

**Will the 2027 US sales-tax changes force me to change prices?**
Probably not if you use an MoR: it adds California and Colorado tax at checkout from 2027-01-01, and US prices are usually shown before tax. Selling direct, you may need to register; see [[US Sales Tax Deep Dive for Selling Direct]]. Not tax advice.
**Can I change the price of a Discord Premium Apps subscription?**
You can set SKU prices in the Developer Portal, but how existing subscribers move to a new price is **unverified** here. Read Discord's current Premium Apps docs and announce changes in your support server first. See [[Discord Bot Monetisation and Growth]].

**Can I raise an App Store subscription price without asking subscribers?**
Only within Apple's limits; larger increases need subscriber consent, and Apple sends the notices. Check the current limits in App Store Connect Help before planning.

**What happens to Roblox players who bought a pass I've taken off sale?**
They keep it. Your code must keep honouring the pass (`UserOwnsGamePassAsync`) indefinitely.

## Unverified / changes fast

- How to structure Steam upgrade pricing between a v1 app and a v2 app or DLC.
- Lemon Squeezy migration tool date and promo (third-party sources).
- UK DMCC subscription-regime notice requirements for price changes.
- Update 2026-11-28: DMCC regime reported for **January 2027**; exact day and secondary legislation pending (**unverified**).
- California and Colorado software tax from 2027-01-01: advisory-firm reporting; agency guidance pending.
- Churn figures in the worked example (60% base renewal, +5 points after a rise) are illustrations.
- Apple and Google subscription price-increase consent limits (from memory, not re-checked 2026-12-01).
- Discord Premium Apps price-change behaviour for existing subscribers.
- Stripe API field locations (`current_period_end`) depend on the pinned API version.

## Real-world references

- [[Postmortems - Supply Chain and Update Failures]] — what broken or hijacked updates cost other apps.
- [[Platform Policies and Guidelines Directory]] — Steam pricing and discount rules, MoR policies.
- [[Official Documentation Directory]] — Steamworks, Partner Center and MoR docs.
- [[Blogs, Newsletters and Communities]] — indie devs reporting how price rises landed.
- Steam discounting rules (cooldowns): https://partner.steamgames.com/doc/marketing/discounts
- Stripe Managed Payments (renewal reminders): https://docs.stripe.com/payments/managed-payments/how-it-works
- Lemon Squeezy 2026 update: https://www.lemonsqueezy.com/blog/2026-update
- California and Colorado software tax from 2027: https://www.crowe.com/insights/tax-news-highlights/california-colorado-tax-software-and-saas-in-2027

## Sources

- https://partner.steamgames.com/doc/marketing/discounts
- https://docs.stripe.com/payments/managed-payments/how-it-works
- https://learn.microsoft.com/en-us/windows/apps/publish/get-started
- https://www.macrumors.com/2024/06/04/bartender-mac-app-new-owner/
- https://9to5mac.com/2024/06/06/bartenders-developer-confirms-apps-acquisition/
- https://mjtsai.com/blog/2026/11/19/lemon-squeezy-shutting-down/
- https://www.lemonsqueezy.com/blog/2026-update — shutdown 2027-03-31 (checked 2026-11-27)
- https://checkoutpage.com/blog/lemon-squeezy-shutting-down — migration tool date (third party, 2026-11)
- DMCC subscription regime timing — consultation response 2026-04-02 and PM announcement 2026-08-10, as reported by Latham & Watkins, Lewis Silkin and DWF (October 2026), via the shared fact sheet 2026-11-28
- https://www.crowe.com/insights/tax-news-highlights/california-colorado-tax-software-and-saas-in-2027 — CA/CO software tax from 2027-01-01 (fact sheet, 2026-11-28)
- https://www.paddle.com/pricing — 5% + 50¢, bespoke under $10 (fact sheet, 2026-11-28)
- https://docs.stripe.com/billing/subscriptions/change-price — changing subscription prices and proration behaviour (not fetched this pass; check before use).
- https://developer.apple.com/help/app-store-connect/manage-subscriptions/manage-pricing-for-auto-renewable-subscriptions — subscription price increases (not fetched this pass).

## Related

- [[Selling Apps MOC]]
- [[Launch Plan Template]]
- [[Pricing Models for Desktop Utilities]]
- [[Subscriptions vs One-Time vs Lifetime Deals]]
- [[Licensing and Anti-Piracy]]
- [[Versioning, Changelogs and Release Notes]]
- [[Auto-Update Options]]
- [[Secure Auto-Update and Supply-Chain Safety]]
- [[Finishing, Shipping and Killing Projects]]
- [[Customer Support and Refunds Playbook]]
- [[Discord Bot Monetisation and Growth]]
- [[Monetisation]]
- [[Selling Games and Roblox Items vs Selling Apps]]
