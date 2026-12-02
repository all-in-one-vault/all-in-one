---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [product, pricing, experiments, ab-testing, statistics]
source: claude-chat
cssclasses: [sec-product]
type: guide
summary: "Pricing and A/B tests at indie traffic: what is detectable, ABA sequential designs, the peeking problem, Bayesian vs frequentist with a Python calculator, a Van Westendorp survey and analysis, UK, EU and US legal limits on price tests, and tooling incl. Roblox Price Optimization."
use-when: ["deciding whether a price or paywall test is worth running at your traffic", "choosing between a split test and a sequential before/after test", "reading a test result and deciding whether to switch price", "running a Van Westendorp willingness-to-pay survey on a waitlist", "checking a price test is legal and fair under UK, EU and US consumer law", "testing a Roblox game pass or developer product price"]
level: intermediate
---

# Pricing Experiments and A/B Tests for a Solo Product

> [!summary] TL;DR
> - At indie traffic you can only detect **big** effects (roughly +50% or more relative). Test **bold changes**: price level, packaging (lifetime vs yearly), trial length, free-tier limits. Never button colours.
> - Default design for a solo product: a **sequential ABA test** (old price, new price, old price again, 2–3 weeks each) judged on **net revenue per visitor** and **refund rate**, not conversion alone.
> - Decide the **sample size, run length and decision rule before you start**. Checking every day and stopping when it "looks significant" is the most common way to fool yourself.
> - Use a **Bayesian read-out** ("probability B earns more per visitor" plus "expected loss if I'm wrong") for the decision; it answers the question you are actually asking and copes better with small numbers.
> - Before launch, run a **Van Westendorp** survey on your waitlist to get an acceptable price range, then test inside that range.
> - Legal floor (UK, EU and US alike): random tests are allowed, but no fake "was" prices, no hidden fees, no raising prices for people because of their profile, and **honour any price a buyer saw**.

## Use this note when
- You have a product (or waitlist) and want evidence for a price or plan change.
- You need to read a test result honestly with small numbers.
- You want a ready Van Westendorp survey and analysis.

Read something else if: choosing a pricing *model* and real price points → [[Pricing Models for Desktop Utilities]] and [[Subscriptions vs One-Time vs Lifetime Deals]]; changing prices for existing customers → [[Post-Launch Updates and Pricing Changes]]; setting up event tracking and feature flags → [[Analytics Crash Reporting and Experiments]] and [[Analytics and Metrics for a Paid Desktop App]]; what to put behind Pro → [[Free vs Pro Feature Splits]]; dark-pattern law in depth → [[Dark Patterns and the Law - Regulation Tracker]].

## 1. What you can test with small traffic

The honest constraint is maths. A rough sample size for a two-variant conversion test at 95% confidence and 80% power is:

```text
n per variant ≈ 16 × p × (1 − p) / Δ²
  p = baseline conversion rate, Δ = absolute change you want to detect
```

| Baseline conversion (p) | Change you want to see | Δ (absolute) | Visitors per variant |
|---|---|---|---|
| 2% (visitor → buyer) | +100% (2% → 4%) | 0.02 | ~800 |
| 2% | +50% (2% → 3%) | 0.01 | ~3,100 |
| 2% | +25% (2% → 2.5%) | 0.005 | ~12,500 |
| 5% (paywall view → buy) | +20% (5% → 6%) | 0.01 | ~7,600 |
| 10% (trial → paid) | +30% (10% → 13%) | 0.03 | ~1,600 |
| 30% (download → activated) | +10% (30% → 33%) | 0.03 | ~3,700 |

Numbers computed from the formula above; they are approximations, not exact power calculations.

What this means in practice:

| Monthly visitors to the pricing page | What you can realistically learn |
|---|---|
| Under 500 | No statistical test. Use a survey (section 5), interviews ([[Validating App Ideas]]) and big one-off changes judged over months |
| 500–3,000 | Bold price-level or packaging changes (±50%), judged on revenue per visitor, Bayesian read-out, 2–3 week blocks |
| 3,000–20,000 | Proper split tests on price level, trial length, plan layout; still not fine copy tweaks |
| 20,000+ | Classic A/B testing becomes practical; still pre-register the metric |

**Test menu, ranked for a solo product** (biggest likely effect first):

| Test | Variants (example) | Primary metric | Why it can show up at small traffic |
|---|---|---|---|
| Price level | $5.99 vs $9.99 | Net revenue per visitor | Revenue per buyer changes by 67%, so RPV moves even if conversion dips |
| Packaging | Lifetime only vs yearly + lifetime | Revenue per visitor, plan mix | Changes the choice, not just the number |
| Trial vs free tier | 14-day trial vs permanent free tier | Paid conversion by day 30 | Large behavioural difference |
| Trial length | 7 vs 30 days | Trial → paid, refund rate | Often a big effect either way |
| Free-tier limit | 3 saved projects vs 1 free | Upgrades per 100 actives | Directly changes the reason to pay |
| Upgrade prompt timing | At a Pro limit vs weekly banner | Upgrades per 100 actives, uninstalls | See [[Paywalls and Upgrade Prompts in Desktop Apps]] |
| Checkout friction | Account required vs guest checkout | Checkout completion | Funnel step with a high baseline |
| Copy, colours, badges | "Best value" badge | — | Effects too small to see. Skip |

## 2. Test designs

### Simultaneous split (classic A/B)
Each visitor is randomly put in A or B at the same time, usually by a feature flag ([[Configuration and Feature Flags]]).
- **Pro:** controls for seasonality and traffic mix.
- **Con for prices:** two people can compare notes on Reddit or Discord and see different prices for the same thing. Small communities (gaming, Roblox) notice fast.
- Use it for things that aren't the headline price: trial length, prompt timing, plan layout, checkout steps.

### Sequential (time-based) test, and why ABA beats AB
Run A for a block, then B for a block. Simple, no two-price backlash, works with any shop.
- **Risk:** anything that changes between blocks (a YouTube mention, a Windows update, school holidays, Black Friday) gets credited to the price.
- **Fix: ABA.** Run A (old price) → B (new price) → A again, same block length (2–3 weeks, always whole weeks). If the second A block looks like the first, the B difference is more believable. If A1 and A2 differ wildly, your traffic is too unstable to read the test at all.
- Keep traffic sources steady: no launches, sales or big posts during the test. Log anything that happens in the test log.

### Other designs
- **Holdout:** keep 10–20% on the old version for a few weeks. Good for onboarding changes; poor for prices (same fairness issue as a split).
- **Geographic split:** that's regional pricing, not a test; currencies and purchasing power differ ([[Pricing Models for Desktop Utilities]]).
- **Pre-launch:** Van Westendorp survey (section 5), a fake-door "Buy for <price>" button that says clearly nothing was charged, or pre-sales at two levels ([[Validating App Ideas]]).

## 3. The peeking problem and "sequential testing" in statistics

"Sequential" means two things: a **design** where variants run one after another (section 2), and **statistics** that let you look repeatedly and stop early safely.

The trap: a normal (fixed-horizon) test assumes you look **once**. Check daily and stop the first time p < 0.05, and your real false-positive rate can be several times 5%. Small-traffic results swing a lot early, so this is the most common error.

Ways out:
- **Fixed horizon (simplest):** write the sample size or end date down, don't look at the comparison until then. Monitor only for breakage (checkout errors, refund spikes).
- **Sequential methods:** group sequential designs with alpha spending, SPRT, or "always-valid" mSPRT p-values. Tools such as GrowthBook and Statsig offer a sequential option, and Optimizely's Stats Engine is built on this idea (**unverified** current product details). Use the tool's setting rather than inventing your own.
- **Bayesian read-out with a decision rule** (section 4): still pre-commit to a minimum run (for example two full weeks per block) and a threshold.
- **Guardrail stop:** you *may* stop early for harm, for example refunds doubling or checkout errors. That is a safety stop, not a "win".

## 4. Bayesian vs frequentist, in plain terms

| | Frequentist (p-values) | Bayesian |
|---|---|---|
| Question it answers | "If there were no real difference, how surprising would this data be?" | "Given this data, how likely is B to be better, and by how much?" |
| Output | p-value, confidence interval | Probability B beats A, credible interval, expected loss |
| Small samples | Often "not significant", which people misread as "no effect" | Gives a usable probability, but it is still wide and uncertain |
| Common misreading | "p = 0.04 means 96% chance B is better" (wrong) | "90% chance B is better means B is definitely better" (also wrong) |

For a solo product the Bayesian read-out is usually the better **decision** tool because you are making a business call, not publishing science. A good rule:

> Switch to B if **P(B has higher net revenue per visitor) ≥ 90%** and the **expected loss** of switching is below a small amount you choose (for example 0.005 per visitor in your currency). Otherwise keep A, or run another block.

Expected loss is "if I pick B and B is actually worse, how much do I lose per visitor on average?". It stops you switching on a coin-flip where the downside is large.

### Code: Bayesian revenue-per-visitor comparison

Ran on Python 3 (standard library only) on 2026-11-28 with the example below. It models conversion with a Beta distribution per variant and multiplies by the net price per order (fixed per variant), so it suits single-price tests; refunds are handled by counting only kept orders.

```python
# bayes_price_test.py
import random

def compare(name_a, visitors_a, kept_orders_a, net_per_order_a,
            name_b, visitors_b, kept_orders_b, net_per_order_b,
            draws=100_000, prior=(1, 1), seed=42):
    """Return P(B beats A on net revenue per visitor) and expected losses."""
    rng = random.Random(seed)
    a0, b0 = prior
    wins_b = 0
    loss_if_choose_b = 0.0
    loss_if_choose_a = 0.0
    for _ in range(draws):
        conv_a = rng.betavariate(a0 + kept_orders_a, b0 + visitors_a - kept_orders_a)
        conv_b = rng.betavariate(a0 + kept_orders_b, b0 + visitors_b - kept_orders_b)
        rpv_a = conv_a * net_per_order_a
        rpv_b = conv_b * net_per_order_b
        if rpv_b > rpv_a:
            wins_b += 1
        loss_if_choose_b += max(rpv_a - rpv_b, 0.0)
        loss_if_choose_a += max(rpv_b - rpv_a, 0.0)
    p_b = wins_b / draws
    print(f"{name_a}: observed RPV £{kept_orders_a * net_per_order_a / visitors_a:.3f}")
    print(f"{name_b}: observed RPV £{kept_orders_b * net_per_order_b / visitors_b:.3f}")
    print(f"P({name_b} earns more per visitor) = {p_b:.1%}")
    print(f"Expected loss per visitor if you choose {name_b}: £{loss_if_choose_b / draws:.4f}")
    print(f"Expected loss per visitor if you choose {name_a}: £{loss_if_choose_a / draws:.4f}")
    return p_b

# Example: 3 weeks at £5.99 vs 3 weeks at £8.99 (net = after VAT, MoR fee, refunds removed)
compare("£5.99", 2400, 60, 4.10, "£8.99", 2300, 46, 6.55)
```

The example uses pounds; the maths is the same in any currency. Running it gives about a **90%** chance that £8.99 earns more per visitor (observed £0.102 vs £0.131), with an expected loss of about £0.001 per visitor if you switch and £0.03 if you don't. That sits right on a 90% bar, so the honest move is a second A block (ABA) to confirm, though the low expected loss makes switching a reasonable bet. Same data as the frequentist example in [[Pricing Models for Desktop Utilities]], where the p-value is "not significant", which shows why the two read-outs feel so different.

## 5. Van Westendorp price sensitivity survey

A cheap pre-launch survey that gives an **acceptable price range**, not a single "right" price. People say different things from what they pay, so use it to choose the range you test.

### The four questions (ask in this order, open number fields)
1. At what price would you consider [product] **so expensive** that you would not consider buying it? *(too expensive)*
2. At what price would you consider it **so cheap** that you'd doubt its quality? *(too cheap)*
3. At what price would you consider it **starting to get expensive**, but you'd still consider it? *(expensive)*
4. At what price would you consider it **a bargain**, great value for money? *(cheap)*

Optional Newton-Miller-Smith extension: "At [their 'cheap' price], how likely are you to buy in the next 6 months? (1–5)" and the same at their "expensive" price. This lets you estimate a revenue curve, not just a range.

### Analysis, step by step
1. Drop answers that aren't ordered (too cheap < cheap < expensive < too expensive). Expect to drop 5–15%.
2. For each price from low to high, work out the share of respondents who would call that price: too cheap (share whose "too cheap" answer is **at or above** that price), cheap (share whose "cheap" answer is at or above it), expensive (share whose "expensive" answer is **at or below** it), too expensive (share whose "too expensive" answer is at or below it).
3. Plot the four curves and read the crossings:

| Point | Crossing | Meaning |
|---|---|---|
| Point of marginal cheapness (PMC) | too cheap × expensive | Lower edge of the acceptable range |
| Point of marginal expensiveness (PME) | too expensive × cheap | Upper edge of the acceptable range |
| Optimal price point (OPP) | too cheap × too expensive | Fewest people outside their limits |
| Indifference price point (IPP) | expensive × cheap | As many call it cheap as expensive |

4. Test prices **between OPP and PME**. Indie utilities usually do better near the upper half of the range than at OPP.

Sample size: 50 clean answers gives a rough range, 100–200 a stable one (rule of thumb, **unverified**; Wikipedia's article gives no guidance). Survey people who actually want the product (waitlist, Discord), not random panels.

### Code: compute the crossings

Ran on Python 3 (standard library) on 2026-11-28; the five-row sample prints PMC 3.25, OPP 3.25, IPP 6.0, PME 6.25. Real surveys need far more rows.

```python
# van_westendorp.py — rows: (too_cheap, cheap, expensive, too_expensive)
def vw(rows, step=0.25):
    rows = [r for r in rows if r[0] <= r[1] <= r[2] <= r[3]]
    n = len(rows)
    lo, hi = min(r[0] for r in rows), max(r[3] for r in rows)
    prices = [round(lo + i * step, 2) for i in range(int((hi - lo) / step) + 1)]
    def share(f): return [sum(f(r, p) for r in rows) / n for p in prices]
    too_cheap = share(lambda r, p: r[0] >= p)
    cheap     = share(lambda r, p: r[1] >= p)
    expensive = share(lambda r, p: r[2] <= p)
    too_exp   = share(lambda r, p: r[3] <= p)
    def cross(falling, rising):
        for p, f, r in zip(prices, falling, rising):
            if r >= f:
                return p
    print(f"{n} valid answers")
    print("PMC", cross(too_cheap, expensive), " OPP", cross(too_cheap, too_exp),
          " IPP", cross(cheap, expensive), " PME", cross(cheap, too_exp))

vw([(2, 4, 8, 12), (3, 5, 9, 15), (1, 3, 6, 10), (2, 5, 10, 14), (3, 6, 12, 20)])
```

## 6. Legal and ethical limits (UK, EU and US)

Not legal advice. Check [[Legal and Ops for Indie Software]] and get advice for anything unusual.

| Rule | Where it comes from | What it means for a price test |
|---|---|---|
| No misleading prices or fake reference prices (UK) | UK Digital Markets, Competition and Consumers Act 2024 (consumer part in force 2025-04-06); CMA can fine up to 10% of worldwide turnover or £300,000, whichever is higher | A "was £14.99" in a test must be a real previous price. No fake countdowns or "only 3 left" for software |
| All-in price shown up front, no drip pricing (UK) | DMCC Act + CMA price transparency guidance (final, 2025-11-18); applies to anyone targeting UK consumers | Show VAT-inclusive totals. Don't test hiding fees until checkout |
| Personalised pricing must be disclosed (EU) | EU Omnibus Directive 2019/2161 amending the Consumer Rights Directive | If a price is set by automated decisions about a person, EU consumers must be told. Random assignment is not profiling, but say so in your terms anyway |
| Profiling needs a lawful basis | UK GDPR / EU GDPR (Art. 22 for solely automated decisions with significant effects) | Don't price on personal data ("came back three times", "uses an expensive phone"). See [[GDPR and Data Protection for Small Apps]] |
| No deceptive prices or fake reference prices (US) | FTC Act s.5 and the FTC Guides Against Deceptive Pricing (16 CFR Part 233) | Same as the UK row: a "was" price must be real; no fake urgency |
| Auto-renewals and trials (US) | State automatic-renewal laws (California's is the best known); the FTC's 2024 "click-to-cancel" rule was vacated by a federal appeals court in 2025 (**unverified** current status) | Clear terms before purchase, explicit consent to renewal, easy online cancellation |
| Platform rules | Steam, Apple, Google, Microsoft Store, Roblox | Use each platform's own tools; Steam has discount cooldown rules ([[Pricing Models for Desktop Utilities]]) |
| Subscription contracts regime (coming) | DMCC Act 2024 Part 4 Chapter 2; law-firm updates in 2026-09/10 report commencement brought forward to **2027-01** (earlier target spring 2027; secondary legislation still pending — **unverified**) | Tests of trials, intro prices or auto-renewals for UK consumers will need clear pre-contract info, reminder notices before renewals/trial ends, easy online cancellation and cooling-off rights. Design subscription variants to comply from the start ([[Subscriptions vs One-Time vs Lifetime Deals]]) |

Ethical house rules (stricter than the law):
- **Honour the price someone saw.** If a buyer emails "I saw $5.99 last week", give them $5.99. Keep a discount code ready for this.
- **Random, not targeted.** Assign variants by a random visitor ID, never by country of IP for "testing", device, or behaviour.
- **Never test upwards on existing customers.** Tests apply to new buyers; existing owners keep what they bought.
- **Say it in the terms:** "We sometimes test different prices and offers for new customers." If someone in a parallel test paid more and asks, refund the difference.
- No dark patterns in variants (pre-ticked add-ons, confirm-shaming). See [[Dark Patterns and Ethical Monetization]].
- Roblox audiences are young: never test pressure tactics on children. See [[Monetisation Policy, Safety and Age Rules]].

## 7. Tooling

| Need | Tool | Notes |
|---|---|---|
| Separate prices per variant | Paddle prices, Stripe Prices / Payment Links, Polar products | One price ID per variant so orders tag themselves. Fees in [[Payment Providers Compared - Fees Table]] |
| Assign variants on a website | PostHog feature flags + experiments, GrowthBook (open source), Statsig | PostHog and GrowthBook report Bayesian results by default (**unverified** current defaults). Statsig was acquired by OpenAI in 2025 (**unverified** current status) |
| Mobile paywalls | RevenueCat Experiments, Superwall | Each variant uses a different store product; one owner per test |
| Desktop app prompts | Your own remote config or flags | Cache on the client; fall back to control if offline |
| Roblox passes and products | Roblox **Price Optimization** (part of Managed Pricing) | Roblox splits players into groups, shows different prices and measures conversion; tests run about three weeks; prices must be read from script, not hard-coded; eligibility thresholds apply. Check current docs |
| Steam | No A/B tests; use discounts and their cooldown rules | Sequential only |

## 8. Check what your traffic can detect (script)

Before designing any test, compute how long it would take to detect the effect you care about. If the answer is "two years", test something bolder or don't test.

```python
# mde.py — how many visitors per variant you need, and how long that takes,
# to detect a relative lift in conversion with a two-sided two-proportion z-test.
# Standard library only. Usage: python mde.py <baseline_rate> <weekly_visitors>
import math
import sys
from statistics import NormalDist

def visitors_per_arm(p1: float, rel_lift: float, alpha: float = 0.05, power: float = 0.8) -> int:
    p2 = p1 * (1 + rel_lift)
    z_a = NormalDist().inv_cdf(1 - alpha / 2)
    z_b = NormalDist().inv_cdf(power)
    p_bar = (p1 + p2) / 2
    num = (z_a * math.sqrt(2 * p_bar * (1 - p_bar)) + z_b * math.sqrt(p1 * (1 - p1) + p2 * (1 - p2))) ** 2
    return math.ceil(num / (p2 - p1) ** 2)

if __name__ == "__main__":
    baseline = float(sys.argv[1]) if len(sys.argv) > 1 else 0.02   # 2% buy
    weekly = int(sys.argv[2]) if len(sys.argv) > 2 else 1500       # visitors/week
    print(f"baseline {baseline:.1%}, {weekly} visitors/week, alpha 0.05, power 0.8")
    for lift in (0.10, 0.25, 0.50, 1.00):
        n = visitors_per_arm(baseline, lift)
        weeks = 2 * n / weekly
        print(f"detect +{lift:.0%}: {n:>7,} per variant  ≈ {weeks:5.1f} weeks for a 50/50 split")
```

Run 2026-12-01 with Python 3.15 for a 2% purchase rate and 1,500 visitors a week:

```text
baseline 2.0%, 1500 visitors/week, alpha 0.05, power 0.8
detect +10%:  80,682 per variant  ≈ 107.6 weeks for a 50/50 split
detect +25%:  13,809 per variant  ≈  18.4 weeks for a 50/50 split
detect +50%:   3,826 per variant  ≈   5.1 weeks for a 50/50 split
detect +100%:   1,141 per variant  ≈   1.5 weeks for a 50/50 split
```

This is why section 1 says "test bold changes": at indie traffic only large differences show up in a sensible time. The formula is the standard normal-approximation sample size for two proportions; it tests conversion, not revenue per visitor, so treat it as a lower bound — revenue metrics are noisier and need more data.

## 9. Pricing tests by product type

| Product | What's testable | Mechanism | Notes |
|---|---|---|---|
| Discord bot premium | Price level, monthly vs yearly, which features are premium | Sequential blocks; separate SKUs if the platform's store allows | Server admins compare notes in support servers — prefer sequential tests and announce price changes ([[Discord Bot Monetisation and Growth]]) |
| Browser extension (paid tier) | Trial length, price, free-tier limit | Website checkout with flags; extension reads entitlement from your backend | Store policies on in-extension payments vary; check current rules |
| Desktop utility | Price level, lifetime vs subscription, trial length | ABA sequential on the website checkout ([[Pricing Models for Desktop Utilities]]) | Honour the price shown; licence emails must match |
| Mobile app | Paywall design, trial length, annual discount | RevenueCat or store-supported experiments | Store rules on price changes for existing subscribers ([[In-app Purchases and Subscriptions]]) |
| Web app / SaaS | Plans and limits, annual discount, usage tiers | Flags + separate price IDs | Grandfather existing customers by default |
| Roblox game | Pass and product prices, bundles | Price Optimization if eligible, otherwise sequential blocks | Young audience: no pressure tactics; follow [[Monetisation Policy, Safety and Age Rules]] |
| Steam game | Launch price, discount depth | Sequential only; discount rules and cooldowns apply | [[Monetisation for Premium PC Games]] |

## 10. What great looks like (a pricing experiment)

- [ ] Written brief before launch: hypothesis, metric (net revenue per visitor), guardrails (refunds, support complaints), sample size or run length, decision rule.
- [ ] The detectable-effect check (section 8) shows the test can finish in ≤ 8 weeks.
- [ ] Variants differ boldly (price level, packaging), not cosmetically.
- [ ] Every buyer pays the price they saw; no fake reference prices; disclosure where required.
- [ ] No peeking-based early stops; read-out on the planned date with the Bayesian calculator.
- [ ] Result, decision and raw counts logged; the losing variant switched off cleanly.
- [ ] Existing customers protected (grandfathering or clear notice) when a price change ships ([[Post-Launch Updates and Pricing Changes]]).

## 11. Common AI mistakes with pricing tests

| Mistake | Fix |
|---|---|
| Recommends button-colour or copy tests at indie traffic | Run the detectable-effect script first |
| Declares a winner from a few days of data | Pre-registered run length and decision rule; no peeking stops |
| Optimises conversion instead of revenue per visitor | Metric = net revenue per visitor, guardrail = refunds |
| Suggests urgency tricks, fake discounts or personalised prices | Legal limits (section 6); none of these on young audiences |
| Quotes "typical" price elasticities or benchmarks with no source | Mark as unverified; rely on your own test |
| Forgets taxes and fees in revenue comparisons | Compare net of VAT/sales tax, provider fees and refunds ([[VAT and Sales Tax for Software Sellers]]) |

## Templates

### Experiment brief (fill in before starting)

```text
Test name:            price-level-2026-12
Hypothesis:           Raising the price from $5.99 to $8.99 increases net revenue per visitor
                      because buyers are price-insensitive at this level (VW range $5–$12).
Design:               ABA, 3 weeks per block, whole weeks, starting Monday.
Primary metric:       Net revenue per pricing-page visitor (after VAT/sales tax, fees, refunds within 14 days).
Guardrails:           Refund rate < 2× baseline; checkout errors; support tickets about price.
Planned sample:       ≥ 2,000 visitors per block.
Decision rule:        Switch if P(B better RPV) ≥ 90% AND expected loss < $0.005/visitor
                      AND A2 within 20% of A1. Else keep A.
Stop early only if:   a guardrail is breached.
Fairness:             Anyone who saw $5.99 can get it on request (code SAW599).
Notes:                No launches, sales or big posts planned in the window.
```

### Test log

```text
| Block | Dates | Price | Visitors | Checkouts | Orders | Refunds | Net | RPV | Events |
|---|---|---|---|---|---|---|---|---|---|
| A1 | 2026-12-07 → 2026-12-27 | $5.99 | | | | | | | |
| B  | 2026-12-28 → 2027-01-17 | $8.99 | | | | | | | |
| A2 | 2027-01-18 → 2027-02-07 | $5.99 | | | | | | | |
```

## Worked examples

1. **Windows screenshot tool, 1,800 pricing-page visitors a month.** Van Westendorp on 120 waitlist answers gives PMC $4, OPP $6, PME $11. ABA test $5.99 → $8.99 → $5.99, three weeks each. A1 and A2 RPV within 10% of each other; B wins with 93% probability and tiny expected loss. Switch to $8.99, announce nothing (new buyers only), keep the "saw it cheaper" code live for a month.
2. **Habit-tracker app, packaging test.** Simultaneous split is fine here because no headline price changes: variant A shows yearly only ($18/yr), B shows yearly plus lifetime ($49), run through RevenueCat Experiments with separate store products. Primary metric is revenue per visitor over 30 days; lifetime pulls cash forward, so also watch projected 12-month revenue. See [[Subscriptions vs One-Time vs Lifetime Deals]].
3. **Roblox simulator game pass.** Not eligible for Price Optimization (too few transactions), so run sequential two-week blocks at 99 → 199 → 99 Robux, measuring Robux per daily active user, not purchases. Prices come from a config ModuleScript so the store UI never shows a stale number. See [[Monetisation]].

### Worked example 4 — Discord bot premium, monthly vs yearly emphasis

**Context:** a moderation bot with ~2,000 active servers and ~60 premium subscribers. Question: does showing the yearly plan first (with "2 months free") raise revenue per visitor to the premium page without raising refunds?

**Design:** sequential ABA, 3 weeks per block (A = monthly first, B = yearly first). Metric: net revenue per premium-page visitor over 90 days of cash collected, guardrails: refund requests and "where's monthly?" support messages. Detectable-effect check: ~900 premium-page visitors per 3-week block at ~4% conversion — only a very large change (around +100%) would show clearly, so the test is framed as "is B clearly worse?" rather than "is B better?".

**Read-out (illustrative numbers):** A 38 / B 41 / A 35 purchases; B shifted 60% of buyers to yearly, raising cash collected per visitor by about 70% in the window, with no refund change. The Bayesian read-out gave a high probability that B earns more per visitor, with small expected loss. Decision: keep B, and record that yearly-heavy cash flow front-loads revenue (the monthly review should compare like with like). See [[Discord Bot Monetisation and Growth]] for platform payment rules.

## Checklist
- [ ] Traffic checked against the sample-size table; test chosen to match.
- [ ] Brief written: hypothesis, design, primary metric, guardrails, decision rule.
- [ ] Separate price IDs per variant; orders tag themselves.
- [ ] Blocks are whole weeks; no launches or sales planned in the window.
- [ ] Prices shown the way the buyer's region expects (VAT-inclusive in the UK/EU; US sales tax usually added at checkout); no fake reference prices or countdowns.
- [ ] "Saw a lower price" code ready; terms mention testing.
- [ ] Comparison not looked at before the planned end (guardrails only).
- [ ] Read-out: RPV, refund rate, P(B better), expected loss, A1 vs A2.
- [ ] Decision logged with date in the test log and the project note.
- [ ] Flags and dead variant code removed.

## Pitfalls
- **Judging on conversion rate.** A higher price almost always lowers conversion. Judge on net revenue per visitor and refunds.
- **Peeking and stopping early.** Pre-commit the end date; stop early only for harm.
- **Changing two things at once** (price and the screenshot). You won't know which worked.
- **Testing during a launch, sale or viral post.** Traffic mix changes swamp the effect. Restart the block.
- **Gross instead of net.** VAT/sales tax and fees are a larger share of cheap prices; compare after both.
- **"Not significant" read as "no difference".** It usually means "not enough data". Run another block or accept the risk knowingly.
- **Forgetting the refund window.** Wait 14 days after a block ends before counting kept orders.
- **Trusting Van Westendorp as a price.** It gives a range from what people say; test inside it.

- **Running a test your traffic can't finish.** Check detectable effect first; if it needs months, test bolder or decide on judgement.
- **Comparing gross instead of net revenue.** Taxes, fees and refunds can flip a result.

## FAQ

**I get 300 visitors a month. Can I A/B test prices at all?**
Not meaningfully with a split test — the uncertainty band is wider than any realistic effect. Use a Van Westendorp survey for the range, then sequential ABA blocks of a month or more, and accept you're making an informed judgement, not a proof ([[Product Metrics for Solo Builders]] section 9).

**Should I judge a price test on conversion or revenue?**
Net revenue per visitor after VAT/sales tax, fees and refunds. Conversion almost always falls when price rises; what matters is whether revenue does.

**Is it legal to show different people different prices?**
In the UK, EU and US, random assignment for testing is generally fine if prices are honest, shown with the taxes buyers expect, and not based on personal data; say in your terms that you test prices for new customers. Fake reference prices, drip pricing and pressure tactics are not fine (UK DMCC Act, EU consumer law, US FTC Act). Not legal advice.

**Do I have to refund people who paid the higher price?**
Not legally in most cases, but a good house rule is to honour the lower price on request and refund the difference — it costs little and protects trust.

**Bayesian or frequentist for a solo test?**
Bayesian read-outs ("93% chance B is better, expected loss tiny") are easier to act on with small samples, and they cope better with checking in. Still fix the end date in advance.

**Can I test prices on Steam or the Microsoft Store?**
Not with a split; use sequential periods and the store's own discount tools within their rules. Direct sales through a merchant of record give you the most control.

**How do Roblox price tests work?**
Eligible experiences can use Roblox's Price Optimization in Managed Pricing; otherwise run sequential blocks and measure Robux per daily active user. Read prices from config so UI and server agree ([[Monetisation]]).

**When will subscription rules affect my trials?**
UK: law-firm updates in late 2026 say the DMCC subscription regime is expected from January 2027, with regulations and guidance still to come (**unverified**). US: state automatic-renewal laws already apply (California's is the strictest well-known one). EU: national rules on top of the Consumer Rights Directive. If you test free trials or auto-renewing plans, build in reminders and one-click cancellation now.

**My product has 200 visitors a week. Is any pricing test worth it?**
Only very bold ones (doubling the price, lifetime vs subscription), run sequentially for several weeks, and read as "clearly worse or not". Often a Van Westendorp survey plus judgement is the better use of time.

## Unverified / changes fast
- Tool details: PostHog and GrowthBook default statistics engines, sequential testing options in GrowthBook/Statsig, Statsig ownership after 2025, RevenueCat Experiments limits.
- Roblox Price Optimization: test length (launch post said two weeks; current docs say about three), the eligibility threshold (one doc version cites 60,000 transactions in the previous 30 days) and subscription exclusion. Check Creator Hub before use.
- UK DMCC Act enforcement practice and the CMA's dynamic pricing work are still developing (first investigations opened 2025-11-18).
- US: status of the FTC negative-option ("click-to-cancel") rule after the 2025 court decision, and state auto-renewal law details.
- Van Westendorp sample-size rule of thumb (50 / 100–200) is a common practitioner figure, not from a primary source.
- Whether random A/B price assignment counts as "personalised pricing" under the EU Omnibus Directive is not settled; disclosing it is the safe choice.
- DMCC subscription contracts regime start date: sources conflict (Hogan Lovells: autumn 2026 at the earliest; CMS/Osborne Clarke after the 2026-04-02 consultation response: spring 2027; Brodies/Lewis Silkin/DWF 2026-09/10: brought forward to January 2027). No commencement order seen on 2026-11-28.

## Real-world references
- [[Pricing Models for Desktop Utilities]] — models and price points to test between.
- [[Indie Desktop App Case Studies]] — real price changes by small app makers and what happened.
- [[Dark Patterns and the Law - Regulation Tracker]] — UK, EU and US rules on pricing tactics.
- [[Payment Providers Compared - Fees Table]] — net-price maths per provider.
- [[Numbers Every Developer Should Know]] — Build Kit: quick reference numbers for sanity checks.
- Evan Miller, sample size calculator and "How Not To Run an A/B Test" — https://www.evanmiller.org/ab-testing/sample-size.html
- CMA price transparency guidance (2025-11-18) — linked in Sources below via the CMS summary; search GOV.UK for "CMA price transparency guidance" for the primary text.

## Sources
Checked 2026-11 through web search result summaries unless marked "fetched".
- Roblox Creator Hub, Price optimization — https://create.roblox.com/docs/production/monetization/price-optimization — group price tests, about three weeks, scripted prices required.
- Roblox Creator Hub, Managed pricing — https://create.roblox.com/docs/production/monetization/managed-pricing — Price Optimization sits inside Managed Pricing.
- Roblox DevForum, Introducing Price Optimization — https://devforum.roblox.com/t/introducing-price-optimization-find-the-best-prices-for-in-experience-items-and-passes/3186081 — original two-week description.
- Wikipedia, Van Westendorp's Price Sensitivity Meter (fetched) — https://en.wikipedia.org/wiki/Van_Westendorp%27s_Price_Sensitivity_Meter — questions, crossings, NMS extension.
- CMS legal update on the CMA price transparency guidance — https://cms.law/en/gbr/legal-updates/price-transparency-guidance-lands-as-cma-launches-first-consumer-law-investigations-using-its-new-dmcc-act-powers — final guidance 2025-11-18, drip pricing.
- SCL, CMA final price transparency guidance — https://www.scl.org/cma-issues-final-price-transparency-guidance-and-launches-first-investigations-under-dmcc-act/ — fines, overseas traders in scope.
- EU Omnibus Directive 2019/2161 and UK GDPR Art. 22 points are from general knowledge, not re-checked this session.
- Sample-size formula 16·p·(1−p)/Δ² is the standard Lehr approximation, as in [[Analytics Crash Reporting and Experiments]].

- https://brodies.com/insights/commercial-contracts-and-outsourcing/the-dmcca-subscription-contracts-the-timeline-just-got-shorter/ — subscription regime brought forward to January 2027 (search summary, 2026-11-28)
- https://www.hoganlovells.com/en/publications/uk-subscription-law-shakeup-new-rules-pushed-to-autumn-2026 — earlier "autumn 2026 at the earliest" (search summary, 2026-11-28)
- https://cms.law/en/gbr/legal-updates/cancel-culture-uk-subscription-contracts-regime-takes-shape — spring 2027 after the 2026-04-02 consultation response (search summary, 2026-11-28)

- `mde.py` (section 8) written and run for this note on 2026-12-01 with Python 3.15; standard two-proportion sample-size formula (normal approximation).

## Related
- [[Pricing Models for Desktop Utilities]] — models, price points, seven pricing experiments
- [[Analytics Crash Reporting and Experiments]] — flags, events, sample-size maths
- [[Product Metrics for Solo Builders]] — revenue per visitor, small-number caveats
- [[Validating App Ideas]] — fake doors and pre-sales before a product exists
- [[Post-Launch Updates and Pricing Changes]] — rolling out the winning price
- [[Dark Patterns and the Law - Regulation Tracker]] — what variants must never do
- [[Product & Process MOC]]

- [[Discord Bot Monetisation and Growth]] — premium tiers for bots
- [[Monetisation for Premium PC Games]] — Steam pricing and discounts

