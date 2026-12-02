---
created: 2026-12-01
updated: 2026-12-01
tags: [selling, pre-orders, early-access, crowdfunding, kickstarter, steam]
source: claude-chat
cssclasses: [sec-selling]
type: guide
summary: "How to take money before a desktop tool, game, SaaS, bot or app is finished: own-site founder pre-orders (charge now vs save card and charge at launch), Steam Coming Soon vs pre-purchase vs Early Access, itch.io and Discord early access, Kickstarter and Indiegogo (5% platform fee plus ~3% + a fixed amount per pledge), Patreon-style funding, delivery-date and refund law and VAT on rewards for UK / US / EU sellers, a tested campaign net calculator and Stripe code for charge-at-launch."
use-when: ["deciding whether to pre-sell or crowdfund a product before 1.0", "planning a Steam Early Access release of a tool or game", "running founder or early-bird licences on your own site", "planning a Kickstarter or Indiegogo campaign for software or a game", "working out how much of a crowdfunding total you can actually spend", "writing pre-order terms with a delivery date and refund rules"]
stack: [steam, itch-io, kickstarter, indiegogo, stripe, paddle, polar, python, typescript]
level: intermediate
verified: 2026-12-01
---

# Pre-orders, Early Access and Crowdfunding for Software

> Not legal or tax advice. Platform terms (Steam, Kickstarter, Indiegogo, your payment provider) are contracts; read the current versions before you take money.

> [!summary] TL;DR
> - **Early money is a promise.** Pre-orders, Early Access and crowdfunding all take payment for something unfinished. Only do it when you can ship (or refund everyone) even if sales are half your hopes.
> - **Own-site founder licences** are the simplest pre-sale for a tool: a discounted lifetime or first-year licence, delivered as a beta now. Charging nothing until launch (save the card, charge later) is safer for trust and law than holding money for months.
> - **Steam:** a **Coming Soon** page with wishlists is the default. **Pre-purchase is not self-serve** and Valve rarely enables it. **Early Access** sells a usable but unfinished product now and works for software as well as games ("playable game or usable software" at purchase).
> - **Crowdfunding** (Kickstarter, Indiegogo) costs about **8–10% of the total** in platform and processing fees (5% platform fee + roughly 3% + $0.20–0.30 per pledge), before VAT on rewards, physical rewards, refunds and ads. A typical software campaign keeps roughly **65–85%** of what it raises, depending on VAT and rewards.
> - **Law side by side:** UK and EU consumer law requires clear delivery dates (30 days by default for goods if none agreed) and 14-day withdrawal unless digital content is supplied with consent; US FTC and state rules require honest dates and refunds on long delays. VAT is normally due on pledges that buy a reward (UK, EU); in the US, campaign money is generally taxable income.

## Use this note when

- You want to fund or validate development by selling before 1.0.
- You are choosing between Steam Early Access, a Kickstarter and a founder pre-order.
- A campaign succeeded and you need to know what is actually spendable.

Read instead:
- Validating demand without taking money (waitlists, fake doors) → [[Validating App Ideas]] and [[Building an Audience Before Launch]].
- Pricing the final product → [[Pricing Models for Desktop Utilities]].
- Lifetime deals on AppSumo-style sites after launch → [[Bundles and Sales Events]].
- Running the beta itself → [[Running a Beta Programme End to End]].
- Games: wishlists, Next Fest and Early Access for games in depth → [[Publishing Indie Games]] and [[Marketing an Indie Game]].

## 1. The options at a glance

| Option | What buyers get now | Money arrives | Best for | Main risk |
|---|---|---|---|---|
| **Waitlist / wishlist only** | Nothing; a promise of news | None | Everyone, first | None financial; weaker signal |
| **Founder pre-order, charge now** | A licence and beta access | Now | Tools with a working beta | Holding money for an unfinished product; refunds |
| **Founder pre-order, charge at launch** | Reservation, maybe beta | At launch | Tools without a beta yet | Card failures at launch (10%+ is common) |
| **Steam Coming Soon + wishlists** | Nothing; wishlist notification at launch | At launch | Steam tools and games | None; the default |
| **Steam pre-purchase** | Licence before release | At purchase | Established partners only | Not self-serve; Valve discourages it |
| **Steam Early Access** | Usable unfinished product | Now | Tools and games that are usable and improving | Reviews judge the unfinished state; "abandoned EA" stigma |
| **itch.io paid early access / devlog** | Builds as they come | Now | Games, creative tools | Smaller audience |
| **Kickstarter / Indiegogo** | Rewards later (licences, physical items, credits) | After campaign | Projects with a story and audience | Fees, VAT, reward fulfilment, public failure |
| **Patreon / Ko-fi / GitHub Sponsors** | Ongoing builds, votes, credits | Monthly | Open-source tools, long projects | Steady content demand |
| **Discord bot early access** | Premium features in a few servers | Now (Premium Apps or MoR) | Bots with active communities | Entitlement complexity |
| **Roblox paid access** | Access to the experience for Robux | Now | Experiences with a following | Roblox rules on paid access and age ratings apply ([[Monetisation Policy, Safety and Age Rules]]) |

## 2. Decision guide

| If… | Then… |
|---|---|
| No working build yet | Waitlist or Steam Coming Soon; at most a **charge-at-launch** reservation |
| A usable beta exists and ships within ~3 months | Founder licence, **charge now**, beta access now, clear refund promise |
| The product is usable and improves for 6–18 months | Steam Early Access (plus own-site EA keys with EA branding) |
| You need money for something you can't do without it (art, audio, hardware, a contractor) | Crowdfunding, sized to that cost, with digital rewards first |
| The project is open source | GitHub Sponsors / Open Collective plus paid builds or support |
| Audience under ~500 interested people | Don't crowdfund yet; build the list ([[Building an Audience Before Launch]]) |

## 3. Own-site founder pre-orders

Two ways to take the money:

| | Charge now | Save card, charge at launch |
|---|---|---|
| Cash flow | Immediate | At launch |
| Trust | Needs beta access or a firm date | Higher; nothing taken until delivery |
| Card failures | None | Some saved cards fail or need re-authentication at launch; plan an email recovery |
| Refunds | You refund if late or cancelled | Nothing to refund |
| Payment provider | Any MoR or Stripe | Stripe (SetupIntent + off-session PaymentIntent); MoR support varies (**check**) |
| Law | Delivery date and refund rights apply now | Order formed at launch (keep consent text clear) |

Founder offer that works for a tool:
- **Price:** 30–40% below the planned launch price, or the launch price with a bonus (lifetime updates for the major version, extra seat).
- **What they get:** a licence key now, beta builds now, a named delivery target ("1.0 by 2027-03-31"), and a **full refund on request until 1.0 ships**.
- **Limit:** a time limit (e.g. until 1.0) rather than a fake "only 50 left" unless the cap is real.
- **Terms:** a short page stating the date, what happens if it slips (update + refund option), and how refunds work.

Payment-provider note: MoRs generally expect you to sell a product that exists and is delivered. A beta licence delivered immediately is a product; a pure reservation for something that does not exist may conflict with some providers' terms (**check** your provider's acceptable-use and pre-order rules before launching).

## 4. Steam: Coming Soon, pre-purchase and Early Access

| | Coming Soon | Pre-purchase | Early Access |
|---|---|---|---|
| Self-serve | Yes | **No** (set up by Valve for established partners, rarely) | Yes, chosen at store setup |
| Money now | No | Yes | Yes |
| What buyers get | Wishlist + launch email | Licence, unlocks at release | A usable, unfinished product now |
| Valve guidance | Put it up early; collect wishlists | Valve does not normally recommend pre-purchase launches | Must be playable/usable at purchase; communicate status honestly |
| Release date rules | A specific intended date must be set internally; within 14 days of the date you need Valve to change it | — | Same release controls; Early Access → full release later |
| Keys elsewhere | — | — | Early Access branding and status must appear where you sell Steam keys off-Steam; don't sell on Steam later than elsewhere |

Early Access for software (tools, not just games):
- Valve's wording covers "usable software". Gaming utilities, mod tools, audio/visual tools and creative apps can launch in EA.
- Write the four EA store questions honestly: why EA, how long, what's planned, how the price changes.
- Set the EA price at or below the planned 1.0 price; raising price at 1.0 is normal and should be announced from day one.
- EA reviews count. A rough first EA build can sink the product. Launch EA only when the core job works.
- Updates should be visible: a monthly update post and a public roadmap ([[Roadmaps and Release Planning]]).

## 5. Crowdfunding

### Platforms (fees checked 2026-12-01)

| | Kickstarter | Indiegogo | Notes |
|---|---|---|---|
| Model | All-or-nothing | Fixed or flexible funding | Flexible means you keep money even if you miss the goal, and still owe the rewards |
| Platform fee | 5% of funds collected on successful projects | Flat 5% (simplified structure) | Indiegogo was acquired by Gamefound in 2025; terms have been changing (**check**) |
| Payment processing | Roughly 3–5% via Stripe; third-party guides cite 3% + $0.20 or $0.30 per pledge (US) | 3% + 0.20 per transaction (Indiegogo support) | Processing fees apply to every pledge collected |
| If goal missed | No fee; backers not charged | Flexible: fees on what was raised | |
| Late pledges / pledge manager | Kickstarter late pledges; third-party pledge managers | InDemand | Pledge managers charge their own fees |
| Country eligibility | Creator must be in a supported country (UK, US and many EU countries) | Similar | Check the current list |

### What a campaign really nets

Run on 2026-12-01 with Python 3.15.0; actual output below. The tiers are for a fictional desktop tool with a small physical add-on.

```python
"""Crowdfunding / pre-order net calculator for a software or game campaign.
Pledges by tier -> platform fee, processing, VAT you may owe on rewards,
physical reward costs, refund reserve -> money you can actually spend.
Python 3.10+, standard library only. Fee defaults: Kickstarter/Indiegogo 5%
platform fee plus ~3% + 0.20-0.30 per pledge processing (check current pages).
"""
from dataclasses import dataclass

@dataclass
class Tier:
    name: str
    price: float          # pledge amount incl. any VAT you must account for
    backers: int
    physical_cost: float  # per backer: manufacturing + shipping (0 for digital)

def campaign(tiers, platform_fee=0.05, proc_pct=0.03, proc_fixed=0.20,
             vat_rate=0.0, refund_reserve=0.03, tools_and_ads=0.0):
    raised = sum(t.price * t.backers for t in tiers)
    pledges = sum(t.backers for t in tiers)
    fee = raised * platform_fee
    proc = raised * proc_pct + pledges * proc_fixed
    vat = raised * vat_rate / (1 + vat_rate) if vat_rate else 0.0
    physical = sum(t.physical_cost * t.backers for t in tiers)
    reserve = raised * refund_reserve
    spendable = raised - fee - proc - vat - physical - reserve - tools_and_ads
    return {
        "raised": raised, "pledges": pledges, "platform_fee": fee, "processing": proc,
        "vat_owed": vat, "physical_rewards": physical, "refund_reserve": reserve,
        "tools_and_ads": tools_and_ads, "spendable": spendable,
        "spendable_pct": spendable / raised if raised else 0.0,
    }

def show(title, r, ccy):
    print(title)
    for k in ("raised", "platform_fee", "processing", "vat_owed", "physical_rewards", "refund_reserve", "tools_and_ads", "spendable"):
        print(f"  {k:<17} {ccy}{r[k]:>10,.2f}")
    print(f"  pledges {r['pledges']}, spendable {r['spendable_pct']:.0%} of raised")

if __name__ == "__main__":
    tiers = [
        Tier("Early bird licence", 12, 400, 0),
        Tier("Licence", 15, 350, 0),
        Tier("Licence + name in credits", 30, 120, 0),
        Tier("Pro + sticker pack", 45, 60, 6.50),
        Tier("Studio (5 seats)", 120, 15, 0),
    ]
    show("UK creator, VAT-registered (20% on pledges with rewards)",
         campaign(tiers, vat_rate=0.20, tools_and_ads=600), "GBP ")
    show("US creator (no VAT; sales tax depends on state and reward type)",
         campaign(tiers, proc_fixed=0.30, tools_and_ads=600), "$")
    show("EU creator, not VAT-registered (small-business scheme)",
         campaign(tiers, vat_rate=0.0, tools_and_ads=600), "EUR ")
```

```text
UK creator, VAT-registered (20% on pledges with rewards)
  raised            GBP  18,150.00
  platform_fee      GBP     907.50
  processing        GBP     733.50
  vat_owed          GBP   3,025.00
  physical_rewards  GBP     390.00
  refund_reserve    GBP     544.50
  tools_and_ads     GBP     600.00
  spendable         GBP  11,949.50
  pledges 945, spendable 66% of raised
US creator (no VAT; sales tax depends on state and reward type)
  raised            $ 18,150.00
  platform_fee      $    907.50
  processing        $    828.00
  vat_owed          $      0.00
  physical_rewards  $    390.00
  refund_reserve    $    544.50
  tools_and_ads     $    600.00
  spendable         $ 14,880.00
  pledges 945, spendable 82% of raised
EU creator, not VAT-registered (small-business scheme)
  raised            EUR  18,150.00
  platform_fee      EUR     907.50
  processing        EUR     733.50
  vat_owed          EUR       0.00
  physical_rewards  EUR     390.00
  refund_reserve    EUR     544.50
  tools_and_ads     EUR     600.00
  spendable         EUR  14,974.50
  pledges 945, spendable 83% of raised
```

Reading it:
- The **UK VAT-registered** creator loses a sixth of every pledge to VAT, because a pledge that buys a reward is normally consideration for a supply. An EU creator in a small-business exemption does not charge VAT, but cross-border digital sales to EU consumers can still trigger VAT in the buyer's country (the EU small-business scheme mainly covers domestic supplies; **check**). A US creator owes no VAT but may owe sales tax on physical rewards in states where they have nexus.
- **Income tax** is due on the profit in all three regions. Money raised in December and spent in the next tax year can create a tax bill before costs are deductible; ask an accountant about timing.
- Digital licences as rewards cost nothing to make, but delivering keys to 945 backers needs a system: import backers into your licence tool or MoR as 100%-discounted orders ([[Licensing and Anti-Piracy]]).

### Campaign plan (6–8 weeks of prep, 30-day campaign)

| When | Task |
|---|---|
| T−8 weeks | Pick goal = the real cost of what the money pays for + fees + VAT + 10% buffer |
| T−8 → T−4 | Pre-launch page; collect followers (Kickstarter's "notify me"); build email list |
| T−4 | Video (60–120 s): problem, demo of the working build, who you are, what the money does |
| T−3 | Reward tiers: 3–5 tiers, digital first; early bird limited to a real number |
| T−2 | Press kit, creator outreach ([[Affiliate and Creator Partnerships]]) |
| T−1 | Demo build public; FAQ on refunds, delivery date, platforms |
| Day 1–3 | Email the list; most funding comes at the start and the end |
| Mid-campaign | Updates every 3–5 days with progress, not begging |
| Last 48 hours | Final reminder emails |
| After | Pledge manager or survey, keys delivered, monthly updates until delivery |

## 6. Law: delivery dates, refunds and pre-orders

| Topic | UK | US | EU |
|---|---|---|---|
| Delivery date | Consumer Rights Act / Consumer Contracts Regulations: deliver goods within the agreed time, or within 30 days if none agreed; state the date for pre-orders | FTC Mail, Internet or Telephone Order Merchandise Rule: ship within the stated time (or 30 days if none) and offer cancel + refund on delay. Applies to merchandise; how it applies to digital downloads is less clear (**check**) | Consumer Rights Directive: 30 days for goods if no date agreed; state the date |
| Withdrawal | 14 days for distance contracts; for digital content, lost once supply starts with express consent + acknowledgement | No general federal cooling-off for online sales; state rules vary | 14 days; same digital-content rule; withdrawal function from 2026-06-19 |
| Crowdfunding rewards | Consumer law can apply to rewards where the creator acts as a trader; platform terms say creators must fulfil or refund | Platform terms; FTC has acted against creators who took money and didn't deliver | National consumer law plus platform terms |
| Early Access disclosures | Honest description of current state (CMA unfair practices rules) | FTC Act section 5 (deception) | Unfair Commercial Practices Directive |
| VAT/sales tax on pre-payments | VAT due when payment is received for a known supply (tax point) | Sales tax on the sale when made (state rules); income tax on receipt for cash-basis | VAT chargeable on advance payments for identified supplies |

Practical consequences:
- Put a **date** on every pre-order and campaign, and a clear "if we slip" promise (update + refund option).
- Use the digital-content consent checkbox at checkout for immediate beta access ([[Legal and Ops for Indie Software]]).
- Keep money for refunds until delivery (the calculator's 3% reserve is a minimum; for charge-now pre-orders consider keeping all of it untouched until 1.0).

## 7. Code: save a card now, charge at launch (Stripe)

Not run — check before use. Stripe Node SDK; `STRIPE_SECRET_KEY` from the environment. When you sell direct you are the seller of record: handle VAT/sales tax with Stripe Tax ([[VAT and Sales Tax for Software Sellers]]).

```ts
// preorder.ts - reserve now (no charge), charge everyone at launch.
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

// 1) Checkout in "setup" mode saves a card with consent for a later charge.
export async function createReservation(email: string, launchDateIso: string) {
  const customer = await stripe.customers.create({ email });
  return stripe.checkout.sessions.create({
    mode: "setup",
    customer: customer.id,
    currency: "gbp",
    success_url: "https://example.com/reserved?session={CHECKOUT_SESSION_ID}",
    cancel_url: "https://example.com/preorder",
    custom_text: {
      submit: {
        message: `You will be charged £19.00 on or after ${launchDateIso} when 1.0 ships. Cancel any time before then from the link in your email.`,
      },
    },
    metadata: { preorder: "founder-1.0" },
  });
}

// 2) On launch day, charge each reserved customer off-session.
export async function chargeReservation(customerId: string, paymentMethodId: string) {
  try {
    return await stripe.paymentIntents.create({
      amount: 1900,              // £19.00 in pence; add tax via Stripe Tax if you are the seller
      currency: "gbp",
      customer: customerId,
      payment_method: paymentMethodId,
      off_session: true,
      confirm: true,
      description: "Founder licence 1.0",
      metadata: { preorder: "founder-1.0" },
    }, { idempotencyKey: `preorder-founder-1.0-${customerId}` });
  } catch (err) {
    // authentication_required or card_declined: email a link to pay on-session
    if (err instanceof Stripe.errors.StripeCardError) {
      return { needsAction: true, code: err.code };
    }
    throw err;
  }
}
```

Expect a share of saved cards to fail or need authentication (3-D Secure) at launch, especially in the UK and EU where strong customer authentication applies. Send a "complete your purchase" email with a hosted payment link for those.

## 8. Founder pre-order page template

```markdown
# {Product} — Founder licence

**{One-line pitch.}** Works on {platforms}. Beta available today.

## What you get now
- A {product} licence for {1 PC / 3 PCs / 1 server}, valid for every 1.x update
- Beta builds from today, then 1.0 when it ships
- Your name in the credits (optional)

## Price
Founder price: **£9.99 / $11.99 / €10.99** (launch price will be £14.99 / $17.99 / €16.99).
UK and EU prices include VAT. US sales tax is added at checkout where it applies.

## When
1.0 is planned for **{date}**. If it slips, we'll email you with the new date and you can take a full refund.

## Refunds
Full refund on request until 1.0 ships, then {30-day} refund policy like every other purchase.

## Requirements
{OS versions, hardware, account needs}

## What the beta can't do yet
- {honest list}
```

The "what the beta can't do yet" list prevents most refund requests and bad first impressions.

## 9. Backer and founder communication

| When | Message | Channel |
|---|---|---|
| Immediately after purchase/pledge | Receipt, licence or "how you'll get it", beta link, date, refund rule | Email |
| Every 2–4 weeks until delivery | Progress with screenshots, what's next, date still on track or new date | Email + campaign updates + Discord |
| A delay | New date, why, what you've done to reduce risk, refund option | Email first, then public |
| Delivery | Keys or download, how to get help, thanks | Email |
| After delivery | Short survey; invite to the community | Email |

Delay message template:

```text
Subject: {Product} 1.0 — new date {date}

1.0 was planned for {old date}. It will now ship on {new date}.
Why: {one or two honest sentences}.
What's done: {progress}. What's left: {list}.
The beta keeps getting updates in the meantime.
If you'd rather have your money back, reply to this email and we'll refund you in full.
```

## 10. Early access on Discord, Roblox and mobile

| Platform | Early-access pattern | Notes |
|---|---|---|
| Discord bot | Premium tier "early access" features for supporting servers; or a separate beta bot application | One entitlement table; a canary bot keeps production stable ([[Discord Bot Monetisation and Growth]]) |
| Roblox | Paid access to a beta place, or a game pass for early access to a new area | Paid access and passes go through Roblox; age-rating and monetisation rules apply; no off-platform payments for in-experience benefits ([[Selling Games and Roblox Items vs Selling Apps]]) |
| iOS | TestFlight betas are free; paid early access isn't possible through TestFlight | Pre-orders on the App Store exist for apps; check current App Store Connect rules |
| Android | Closed/open testing tracks; Play pre-registration | Pre-registration builds a list, not revenue |
| Browser extension | Free beta listing (unlisted) plus a paid founder licence on your site | Store rules on payments for extension features apply |

## What great looks like

- [ ] The pre-sale type is chosen with the decision guide, not by habit.
- [ ] A delivery date, a slip policy and a refund policy are written before taking money.
- [ ] Refund money is held back until delivery.
- [ ] The goal or pre-order price covers real costs + fees + VAT/sales tax + buffer (calculator run with your numbers).
- [ ] Steam EA questions answered honestly; EA branding on any off-Steam keys.
- [ ] Rewards are mostly digital; physical rewards costed with shipping.
- [ ] A system delivers licences to every backer or founder (import, not hand-sent emails).
- [ ] Updates on a fixed schedule until 1.0.
- [ ] Tax timing discussed with an accountant if money arrives in one tax year and costs fall in the next.

## Worked example 1: a gaming audio-routing tool

- Status: working beta for Windows 11, 1.0 target 2027-04-30.
- Plan: Steam Coming Soon page for wishlists + own-site **founder licence** at £9.99 / $11.99 / €10.99 (launch price £14.99 / $17.99 / €16.99) via an MoR, charge now, beta access now, refund on request until 1.0.
- Steam EA considered and rejected: the beta lacks per-game profiles, which reviewers would expect; EA would lock in poor early reviews.
- Result tracking: founders per week, refund requests, beta crash rate ([[Running a Beta Programme End to End]]).
- Region notes: UK and EU buyers tick the digital-content consent box for immediate beta access; US buyers get the same refund promise in plain words. MoR handles VAT/sales tax.

## Worked example 2: an indie roguelite with a physical art book reward on Kickstarter

- Goal £18,000 sized to cover a composer and an artist contract plus fees, VAT and a buffer.
- Tiers mirror the calculator: £12 early bird Steam key (400), £15 key (350), £30 key + credits (120), £45 key + art pack + stickers (60), £120 studio/streamer pack (15).
- UK creator is VAT-registered, so ~£3,000 of the total is VAT; spendable ~£11,900 (66%). The goal was reset upward after running the numbers, since the first goal would have left the composer unpaid.
- Steam keys delivered via Steamworks key requests at release; Early Access branding shown on the Kickstarter page because the game launches in EA first.
- A US creator running the same campaign would keep about 82% before income tax; an EU creator under a small-business VAT exemption about 83% (checking cross-border VAT on digital rewards).

## Common AI mistakes

| Mistake | Why it is wrong | Fix |
|---|---|---|
| "Turn on Steam pre-orders" | Pre-purchase is not self-serve | Coming Soon page + wishlists; EA if usable |
| Treating crowdfunding money as profit | Fees, VAT, rewards, refunds and tax come out | Run the net calculator first |
| Ignoring VAT on pledges | Pledges for rewards are usually taxable supplies (UK/EU) | Price tiers VAT-inclusive; budget for it |
| Fake scarcity ("only 10 left!") | Misleading under UK/EU/US rules if not true | Real caps or time limits only |
| Pre-orders without a date | Breaches consumer law defaults | State a date and the slip policy |
| Sending keys by hand to hundreds of backers | Errors and support load | Import backers into the licence system |
| Holding card authorisations for months | Card auths expire within days | Save the card (setup mode) and charge later |

## FAQ

**Is Early Access a good idea for a utility?**
If it already does its core job well and you will update it monthly, yes. If it is a prototype, use a free beta instead.

**Kickstarter or Indiegogo?**
Kickstarter has the larger general audience and all-or-nothing protection; Indiegogo offers flexible funding. Both charge a 5% platform fee plus processing. Pick where your audience already is.

**Can I run a pre-order through Paddle or Polar?**
If you deliver something now (beta licence), it is a normal sale. Pure reservations may not fit their terms; check with the provider.

**How long can a pre-order run?**
Keep it short (weeks to a few months). The longer money sits, the bigger the refund risk and legal exposure.

**What happens if the project fails?**
Refund what you can and communicate early. Platform terms require creators to make reasonable efforts; consumer law may give buyers refund rights.

**Do backers count as customers for my licence and support?**
Yes. Treat them like buyers: receipts, licences and the same support.

## Pitfalls

- **Goal too low:** the campaign "succeeds" but cannot pay for what it promised.
- **Too many reward tiers** and physical goods with unknown shipping costs.
- **Spending refund money** before delivery.
- **Silent delays:** the worst outcome; post updates with new dates.
- **EA forever:** set an honest EA length and stick to the roadmap.
- **Different prices on Steam and elsewhere for EA keys** against Steam rules.

## Unverified / changes fast

- Kickstarter fixed processing fee per pledge: $0.20 vs $0.30 conflict between third-party sources; Kickstarter's help centre states only "roughly 3–5%" (**unverified**).
- Indiegogo fee structure after the Gamefound acquisition (5% + 3% + 0.20 on its support page; promotional 4% rates seen) (**check**).
- How the US FTC Mail/Internet Order Rule applies to digital downloads (**unverified**).
- EU small-business VAT scheme and cross-border digital supplies to consumers (**check** with your tax office).
- MoR acceptance of pure reservations (**check** each provider).
- Steam Early Access and pre-purchase rules: confirmed from Steamworks documentation summaries on 2026-12-01; Valve updates them without notice.

## Real-world references

- [[Publishing Indie Games]] and [[Marketing an Indie Game]] — Steam pages, Next Fest, EA for games.
- [[Monetisation for Premium PC Games]] — game pricing and Steam economics.
- [[Building an Audience Before Launch]] — list building before any campaign.
- Steamworks documentation: Early Access, Pre-purchase, Release dates; Kickstarter and Indiegogo fee pages ([[Official Documentation Directory]]).

## Sources

- Steamworks Documentation "Early Access" — usable software allowed; EA branding on third-party key sales; checked 2026-12-01 via search summary.
- Steamworks Documentation "Pre-Purchase" and "Release dates" — not self-serve, Valve doesn't normally recommend, 14-day date-change rule; checked 2026-12-01 via search summary.
- Kickstarter help centre "What are the fees?" — 5% platform fee; processing roughly 3–5%; checked 2026-12-01 via search summary.
- Indiegogo help "Fees" and support pages — flat 5% + 3% + 0.20 per transaction; Gamefound acquisition notice; checked 2026-12-01 via search summary.

## Related

- [[Selling Apps MOC]]
- [[Building an Audience Before Launch]]
- [[Launch Plan Template]]
- [[Where to Sell Desktop Software]]
- [[Licensing and Anti-Piracy]]
- [[Legal and Ops for Indie Software]]
- [[VAT and Sales Tax for Software Sellers]]
- [[Running a Beta Programme End to End]]
- [[Publishing Indie Games]]
- [[Getting Paid - Payouts, Currency, Platform Tax Forms and Reporting]]
