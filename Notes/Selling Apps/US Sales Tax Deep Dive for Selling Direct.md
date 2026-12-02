---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [app-building, selling, tax, us-sales-tax]
source: claude-chat
cssclasses: [sec-selling]
type: guide
summary: "US state sales tax for a developer anywhere (US, UK, EU or elsewhere) selling software downloads or SaaS direct (Stripe, PayPal) instead of through a merchant of record: economic nexus after Wayfair, dollar and transaction thresholds, the 17 states that dropped the 200-transaction test, which states tax downloaded software and SaaS, marketplace facilitator rules, registering and filing, Streamlined Sales Tax, voluntary disclosure, and exactly when an MoR or store makes the problem disappear."
use-when: ["selling direct to US buyers with Stripe or PayPal", "deciding whether to switch to a merchant of record", "checking if a state threshold has been crossed", "working out whether a downloaded utility or SaaS is taxable in a state", "registering for sales tax in a US state as a foreign seller"]
stack: [stripe-tax, paddle, polar, steam, sst]
level: advanced
---

# US Sales Tax Deep Dive for Selling Direct

> **Not legal or tax advice.** US sales tax is set by 45 states, DC and thousands of local jurisdictions, and it changes every quarter. Every number here must be checked on the state's own Department of Revenue site, or with a US sales-tax adviser, before you act on it.

> [!summary] TL;DR
> - **Using a merchant of record (Paddle, Polar, Stripe Managed Payments, Gumroad, FastSpring, Creem, Dodo) or a store (Steam, Microsoft Store commerce, App Store, Play)?** The MoR or store is the seller in every state. You have **no US sales tax to collect**. Stop reading unless you plan to sell direct.
> - **Selling direct** (Stripe, PayPal): you owe nothing in a state until you have **nexus** there. A seller outside the US (UK, EU or elsewhere) with no US presence only gets nexus through **economic nexus** — sales into the state above its threshold. A **US-based** seller also has physical nexus in their home state from the first sale, so check whether that state taxes your product.
> - Most states use **$100,000 of sales** in the current or previous year. Some use **$250,000** (e.g. Alabama, Mississippi) or **$500,000** (California, Texas; New York needs $500,000 **and** 100 transactions). **17 states** had dropped the 200-transaction test by 2026-04-21 (Avalara), but around 15 states plus DC and Puerto Rico still count transactions — at $10 a sale, **200 sales = $2,000 of revenue** can trigger nexus there.
> - **Taxability differs:** roughly 22–26 states tax SaaS in some form (sources disagree); many tax downloaded software as "canned software" even when they don't tax SaaS. Five states have no statewide sales tax (AK, DE, MT, NH, OR).
> - Once you have nexus and the product is taxable: **register, collect on the next sale, file on the state's schedule** (zero returns too). In Streamlined Sales Tax states a **Certified Service Provider** can do this, often at the state's cost.
> - For a solo dev selling $5–50 / £5–40 / €5–45 apps, wherever they live, an MoR's extra 2.5–5 points is almost always cheaper than this.
> - **New from 2027-01-01 (confirmed 2026-11-28):** California and Colorado start taxing SaaS and electronically delivered prewritten software. A downloaded utility that was exempt in California becomes taxable there once you have nexus.

## Use this note when

- You sell direct with Stripe/PayPal (or plan to) and have US customers.
- Stripe Tax's threshold monitor shows a state approaching its limit.
- An accountant or customer asks "do you collect sales tax?"

Read instead:
- EU/UK VAT, OSS, MoR vs processor overview, Stripe Tax pricing and tax-inclusive Checkout code → [[VAT and Sales Tax for Software Sellers]].
- US federal income tax on your profit (Schedule C/SE) and US business forms → [[Legal and Ops for Indie Software]].
- Picking an MoR → [[Payment Providers Compared - Fees Table]].
- Business customers and invoices → [[Selling to Businesses]].
- Income tax on what you earn if you live in the UK → [[UK Tax and Business Basics for Selling Software]]; elsewhere, your own country's rules.

## The three questions, in order

```
1. Who is the seller?  ── MoR or store ──► Not your problem (keep their statements).
          │ You (direct)
          ▼
2. Do I have nexus in state X?  ── No ──► Don't collect there. Keep monitoring.
          │ Yes (economic nexus: over the threshold)
          ▼
3. Is my product taxable in state X?  ── No ──► Usually still register? Check the state (some require registration once nexus exists even for exempt sales).
          │ Yes
          ▼
   Register → collect from the start date → file and pay every period.
```

## 1. Who is the seller

| How you sell | Seller in US law | Your sales tax job |
|---|---|---|
| Paddle, Polar, Gumroad, FastSpring, Creem, Dodo, Stripe Managed Payments | The MoR (it resells your product) | None for those sales |
| Steam, Microsoft Store (Microsoft commerce), Apple, Google Play, itch.io in collected mode | The store, as **marketplace facilitator** or reseller | None for those sales |
| Stripe Payments / Checkout / Billing, PayPal, bank transfer | **You** | Everything below |
| Stripe Tax on your own Stripe account | Still **you**; Stripe Tax calculates and (Complete plan) files | You stay liable |

Marketplace facilitator laws now exist in every state with a sales tax: the marketplace collects and remits for third-party sellers. Whether your **marketplace** sales count towards **your own** direct-sale threshold differs by state; many exclude them, some include them (**verify per state**). Sales through an MoR are not your sales into the state at all — you sell to the MoR.

## 2. Economic nexus

*South Dakota v. Wayfair* (US Supreme Court, 2018-06-21) let states require remote sellers with no physical presence to collect once they pass an economic threshold. Every sales-tax state has since adopted one.

### Threshold shapes (2026)

| Shape | Example states (**verify each**) |
|---|---|
| $100,000 of sales, no transaction test | Most states, e.g. Florida, Washington, Illinois (from 2026-01-01), Kentucky (from 2026-08-01), Utah, South Dakota, Indiana, North Carolina, Wyoming |
| $100,000 **or** 200 transactions | Still used by roughly 15 states plus DC and Puerto Rico (Avalara count, 2026); names not listed in the source — check each state, especially Georgia, Michigan, Minnesota, Nevada, New Jersey, Ohio and others you sell into |
| $100,000 **and** 200 transactions | Connecticut (both must be met, per Wolters Kluwer) |
| $250,000 | Alabama, Mississippi (**verify**) |
| $500,000 | California, Texas (**verify**) |
| $500,000 **and** 100 transactions | New York (both must be met) |

States that had **eliminated** the 200-transaction test, per Avalara's list as of 2026-04-21: Alaska (Remote Seller Sales Tax Commission, for participating localities), California, Colorado, Illinois (2026-01-01), Indiana, Iowa, Kentucky (2026-08-01), Louisiana, Maine, Massachusetts, North Carolina, North Dakota, South Dakota, Utah, Washington, Wisconsin, Wyoming.

Details that trip people up:
- **Measurement period**: previous or current calendar year in most states, the preceding 12 months or four quarters in others. Once crossed, you usually must start collecting from a set date (immediately, the next month, or the next quarter — state-specific).
- **What counts**: gross sales vs retail/taxable sales only; whether exempt and marketplace sales are included. Varies.
- **Once in, hard to get out**: most states keep you registered for at least the next full year after you cross.

### What this means at indie prices

| Price | Sales needed for $100k in one state | Sales needed for 200-transaction test |
|---|---|---|
| $5 | 20,000 | 200 ($1,000) |
| $15 | 6,667 | 200 ($3,000) |
| $40 | 2,500 | 200 ($8,000) |

California holds about 12% of the US population, so a direct seller with $100k of total US sales has roughly $12k there — far below $500k. The risk for small sellers is the **200-transaction states**, where a cheap utility can trip nexus with modest revenue.

## 3. Is downloaded software or SaaS taxable?

States sort software into categories, and each treats them differently:

| Category | Plain meaning | Common treatment |
|---|---|---|
| **Canned / prewritten software, tangible** | Boxed, on disc | Taxable almost everywhere |
| **Canned software, electronically delivered** (your .exe download, licence key) | Downloaded app | Taxable in many states, exempt in others (e.g. California has long treated downloads as non-taxable) |
| **SaaS / remote-access software** | Cloud service, sync, hosted features | Taxed in about 22–26 states depending on who counts; often at a reduced rate or partly exempt |
| **Digital goods / products** | Ebooks, music, game DLC, sometimes apps | Separate definitions; Streamlined states use "specified digital products" |
| **Business vs personal use** | Same product, different buyer | Some states tax only one (e.g. Iowa exempts some business-use SaaS; Ohio taxes some business-use services) |

Reported 2026 position for selected states (**all unverified — confirm on each state DOR site**):

| State | Downloaded software | SaaS | Note |
|---|---|---|---|
| Washington | Taxable | Taxable | Broad digital-products regime |
| Texas | Taxable | Taxable as data processing on **80%** of the price | 20% exemption for data processing |
| New York | Taxable | Taxable (prewritten software) | Also $500k AND 100 threshold |
| Pennsylvania | Taxable | Taxable | Canned software incl. electronic delivery |
| Tennessee | Taxable | Taxable | Broad |
| South Dakota | Taxable | Taxable | Broad |
| Utah | Taxable | Expanded by SB 162 from 2026-07-01 (streaming, digital subscriptions, gaming services, seller-hosted prewritten software) | Recent change |
| Massachusetts | Taxable | Taxable | Prewritten software in any form |
| Illinois | Varies (canned software generally taxable at state level) | State generally not; **Chicago** taxes SaaS under its lease transaction tax | Local layer |
| California | Generally not taxable | Not taxable at present; one 2026 source reports SaaS taxation starting 2027-01-01 | **Strongly unverified**; check CDTFA. **Confirmed 2026-11-28:** SB 122 taxes SaaS and downloads from 2027-01-01 (see below) |
| Colorado | Taxable (state) | Same 2027 claim as California in one source | **Unverified**; home-rule cities differ. **Confirmed 2026-11-28:** HB 26-1223 from 2027-01-01 (see below) |
| Florida | Generally not taxable | Not taxable | Check communications services tax edge cases |
| No sales tax | — | — | Alaska (some localities do), Delaware, Montana, New Hampshire, Oregon |

### California and Colorado from 2027-01-01 (confirmed 2026-11-28)

The two "unverified" rows above are now confirmed by several advisory firms (Crowe, Plante Moran, CLA, PwC). State agency guidance (CDTFA in California, the Colorado Department of Revenue) is still pending as of 2026-11-28.

| | California | Colorado |
|---|---|---|
| Law | **SB 122**, signed 2026-06-30 | **HB 26-1223**, repeals the downloaded-software exemption |
| From | 2027-01-01 | 2027-01-01 |
| Newly taxable | SaaS and electronically delivered prewritten software | SaaS and electronically delivered prewritten software |
| Still exempt | Custom software | Custom software; negotiated (negotiable) licence exemption |
| Your threshold | $500,000 of sales (**verify** on CDTFA) | $100,000, no transaction test (on the Avalara list) |
| Local layer | District taxes add to the state rate | Home-rule cities administer their own tax |
| What to do | If direct: set the right tax code in Stripe Tax; nothing to do until nexus. If MoR/Steam: nothing | Same; home-rule cities may need separate handling once registered |

For the example products: a downloadable tray tool and a notes app's desktop client both fall into "electronically delivered prewritten software"; a paid sync tier would be SaaS; a Discord bot's premium tier or a browser extension's cloud features would usually be SaaS too. Both become taxable in these states from 2027-01-01, but only matter to you once you have nexus there.

Stripe uses product tax codes such as `txcd_10202000` (downloadable software, personal use) and `txcd_10202003` (business use). The code you choose drives the treatment, so pick the right one per product, and use a separate code for a sync/cloud subscription than for the downloadable app.

## Registering, collecting and filing (if you do it yourself)

1. **Monitor** sales per state monthly (Stripe Tax's threshold monitoring does this for Stripe sales).
2. **Cross a threshold** in a state where your product is taxable → **register** with that state's Department of Revenue (online). Foreign sellers may be asked for a US EIN; a non-US sole trader (UK, EU or elsewhere) can apply for one with IRS Form SS-4 (**unverified** which states accept registration without one). US sellers use their SSN or existing EIN.
3. **Collect** from the effective date: tax is **destination-based** for remote sellers — the customer's address (billing address for downloads), with combined state + local rates that vary by address. Show tax as a separate line; US prices are tax-exclusive.
4. **File** monthly, quarterly or annually as the state assigns, including **zero returns**. Late or missing returns carry penalties even with no tax due.
5. **Keep records**: transaction, address, tax charged, exemption certificates from business buyers (resale or exempt-use certificates).
6. **Leaving**: if sales drop below the threshold for the required period, request closure; don't just stop filing.

### Streamlined Sales Tax (SST)

24 member states use common definitions and a single registration (SSTRS). Remote sellers can use a **Certified Service Provider (CSP)** that calculates, files and remits, with the **state paying the CSP's fees** for qualifying volunteer sellers (**verify** current terms on streamlinedsalestax.org). Members include several states you'd likely hit early (e.g. Washington, Tennessee, Ohio, Michigan, Minnesota, New Jersey — **verify** the current list).

### Home-rule and local quirks

- **Colorado** home-rule cities, **Louisiana** parishes and some **Alabama** localities administer their own sales tax (though central portals exist).
- **Alaska** has no state tax but its Remote Seller Sales Tax Commission collects for member localities.
- **Chicago** taxes some SaaS through its own lease tax.

## If you missed it

- Collected nothing but crossed a threshold a year ago? States offer **Voluntary Disclosure Agreements (VDAs)**: you register, pay back tax (often limited to 3–4 years), and penalties are usually waived. Use an adviser; don't contact a state anonymously without one.
- Switching to an MoR stops **future** exposure but doesn't erase past liability.

## Cost comparison for a solo dev (any home country)

| Route | US sales tax cost | Your time |
|---|---|---|
| MoR (Paddle 5% + 50¢; Polar Starter 5% + 50¢, or 4% + 40¢ for Early Member orgs created before 2026-05-27; Stripe MP processing + 3.5%; Creem 3.9% + 40¢; Dodo 4% + 40¢) | Included | None |
| Stripe direct + Stripe Tax Basic (0.5% per transaction where registered; minimums vary by account country, e.g. 40p in the UK) | Fee + returns you file yourself | Hours per state per period |
| Stripe direct + Stripe Tax Complete (from £70/month on a UK account; check your country's page) | Fee includes some registrations and filings | Low, but still liable |
| Stripe direct, ignoring US tax | Growing liability once any threshold is crossed | None now, painful later |

Selling direct only makes sense once volume is large and mostly from places you understand. For gaming utilities, notes apps and other tools at $5–50, use an MoR — see [[Payment Providers Compared - Fees Table]].

## Who handles US sales tax for games, Roblox, Discord bots and mobile apps

| You sell through | Seller of record for the buyer | Your US sales-tax job |
|---|---|---|
| Steam, Epic, Microsoft Store (Store commerce), App Store, Google Play | The store (reseller or marketplace facilitator) | None for those sales |
| Roblox (Robux spent in your experience) | Roblox sells Robux; you are paid via DevEx | None; DevEx is income, not a taxable sale by you |
| Discord Premium Apps | Discord (marketplace) | None for those sales (confirm in Discord's monetisation terms) |
| Bot or SaaS website through an MoR | The MoR | None |
| Bot or SaaS website through Stripe direct / PayPal | **You** | Everything in this note: nexus, taxability of SaaS, registration |

So a Discord bot that sells annual plans on its own website via Stripe direct is in exactly the same position as a desktop app sold direct. Switching that checkout to an MoR removes the problem.

### Code: economic-nexus tracker from an order export

Not run — check before use. Python 3.11+, standard library. Reads a CSV of **direct** sales (`date,state,amount_usd`) and warns when a state reaches a share of its threshold in the current or previous calendar year. Threshold values are examples copied from the table above; confirm each on the state's Department of Revenue site and keep the table current.

```python
#!/usr/bin/env python3
"""nexus_watch.py - usage: python nexus_watch.py direct_orders.csv 2027"""
import csv, sys
from collections import defaultdict
from decimal import Decimal

# state: (sales_threshold_usd, transactions_threshold or None, "or"/"and")
THRESHOLDS = {
    "CA": (Decimal(500_000), None, "or"),
    "TX": (Decimal(500_000), None, "or"),
    "NY": (Decimal(500_000), 100, "and"),
    "CT": (Decimal(100_000), 200, "and"),
    "WA": (Decimal(100_000), None, "or"),
    "GA": (Decimal(100_000), 200, "or"),   # verify: transaction test status changes
}
DEFAULT = (Decimal(100_000), 200, "or")    # conservative default for unlisted states
NO_SALES_TAX = {"AK", "DE", "MT", "NH", "OR"}  # AK: local remote-seller rules may still apply
WARN_AT = Decimal("0.7")                   # warn at 70% of a threshold

path, year = sys.argv[1], sys.argv[2]
prev = str(int(year) - 1)
sales = defaultdict(lambda: defaultdict(Decimal))
count = defaultdict(lambda: defaultdict(int))
for r in csv.DictReader(open(path, newline="", encoding="utf-8")):
    y = r["date"][:4]
    if y in (year, prev):
        sales[r["state"]][y] += Decimal(r["amount_usd"])
        count[r["state"]][y] += 1

for state in sorted(sales):
    if state in NO_SALES_TAX:
        continue
    money_t, tx_t, mode = THRESHOLDS.get(state, DEFAULT)
    for y in (prev, year):
        s, c = sales[state][y], count[state][y]
        money_ratio = s / money_t
        tx_ratio = Decimal(c) / tx_t if tx_t else Decimal(0)
        ratio = min(money_ratio, tx_ratio) if (mode == "and" and tx_t) else max(money_ratio, tx_ratio)
        if ratio >= WARN_AT:
            flag = "CROSSED" if ratio >= 1 else "near"
            print(f"{flag:8} {state} {y}: ${s:,.2f} in {c} orders ({ratio:.0%} of threshold)")
```

Run it monthly. A "near" line is the prompt to decide: register, or move direct sales to an MoR before crossing.

## Decision guide

| Situation | Do this |
|---|---|
| All sales via MoR or stores | Nothing for US sales tax; keep MoR statements for your income-tax return (wherever you live) |
| US-based seller selling direct | Check your home state first: you have nexus there from day one |
| Direct, US sales < $10k/yr, product $20+ | Monitor monthly with Stripe Tax; check 200-transaction states |
| Direct, product under $10, many US buyers | Switch US sales (or all sales) to an MoR before 200 transactions in any state |
| Direct, crossed a threshold in a taxable state | Register before the next sale; use Stripe Tax Complete or a CSP (SST states) |
| Direct, crossed thresholds months ago | Adviser + VDA |
| Selling SaaS add-on (sync) plus a download | Separate product tax codes; taxability may differ per state |
| Business buyers sending exemption certificates | Store them; apply exemption in the tax tool; you carry the risk if invalid |

## Checklist

- [ ] Confirm who the seller of record is for each channel
- [ ] Product tax code set per product (download vs SaaS, personal vs business)
- [ ] Monthly per-state sales and transaction counts (Stripe Tax monitoring or a report)
- [ ] List of states you sell into that still use a transaction test
- [ ] Registration plan written before you'd cross a threshold
- [ ] Filing calendar per registered state, including zero returns
- [ ] Exemption certificates stored for business buyers
- [ ] Re-check thresholds and taxability for top-10 states every January and July
- [ ] California and Colorado treatment updated in the tax tool before 2027-01-01

## Worked example

> **Not tax advice.** Uses the fact-sheet fees confirmed 2026-11-28. £1 = $1.27 is an **assumption**. State shares are rough population shares, not real sales data. Step 1 uses a UK Stripe account (the seller is outside the US); the note after it gives the US- and EU-seller versions.

**Setup.** A clipboard-history tray tool sells at **$6.99** direct with Stripe (no MoR) to US buyers, and a notes app's sync plan at **$29.99 a year** (**illustrative** US price). You want to know when a state forces you to register.

**Step 1 — what you keep per direct US sale (no state tax yet).**
$6.99 ≈ £5.50. Stripe international card 3.15% + 2% FX ≈ £0.28, + 20p, Stripe Tax Basic 0.5% ≈ £0.03 → **≈ £4.99**. Compare Paddle: 5% $0.35 + $0.50 → $6.14 ≈ **£4.83**, and Steam: 30% → $4.89 ≈ **£3.85**.
Notes-app renewal, $29.99 ≈ £23.61: Stripe 5.15% ≈ £1.22 + 20p, Billing 0.7% £0.17, Tax 0.5% £0.12 → **≈ £21.90**. Its transaction count is lower (one a year per customer), so it reaches the 200 test far more slowly than the tray tool.

Other home countries: a **US seller** on a US Stripe account pays 2.9% + 30¢ on a domestic card, so $6.99 → about **$6.45** after Stripe Tax (no FX fee), but must also check its home state from the first sale. An **EU seller** on an EU Stripe account pays international-card rates on US cards, much like the UK case above.

**Step 2 — when nexus bites.**

| US sales a year (tray tool only) | Revenue | A state with ~3% of US buyers | California (~12%) |
|---|---|---|---|
| 1,000 | $6,990 | 30 sales, $210 | 120 sales, $839 |
| 6,667 | $46,600 | **200 sales** → trips a "$100k **or** 200 transactions" state | 800 sales, $5,592 |
| 50,000 | $349,500 | 1,500 sales, $10,485 | 6,000 sales, $41,940 |

So with only **about 6,700 US sales a year** (≈ £36,700 revenue), you would cross the 200-transaction test in any mid-sized state that still uses it, even though no state comes near $100,000. California's $500,000 threshold is out of reach for years.

**Step 3 — the cost if you register in one state.** Say a 200-transaction state with a combined 7% rate where downloads are taxable. You must add 7% on top of $6.99 ($0.49), file every period (including zero returns), and keep records. If you'd forgotten, a VDA would charge back the tax you didn't collect — out of your own pocket, since you can't bill old customers.

**Step 4 — the decision.**
- At under ~5,000 US sales a year, direct is *possible* but you must track transactions per state monthly.
- Past that, or if you don't want to track at all: put US sales through Paddle or Polar. The extra cost is about **16p per tray-tool sale** (£4.99 vs £4.83) for a UK seller.
- From **2027-01-01**, California and Colorado no longer exempt your download. It changes nothing until you have nexus there, but your tax tool must use the right code.

**Tax set-aside.** Sales tax you collect is the state's money — hold it in a separate account. Then set aside income tax on the profit where you live: about 26–30% for a UK basic-rate sole trader ([[UK Tax and Business Basics for Selling Software]]), roughly 25–30% for a US sole proprietor (self-employment plus income tax), or your EU country's rates.

**Second worked example: a US-based developer selling a Discord bot's annual plan direct**

A developer living in **Texas** sells a bot's annual premium at **$39.99** through Stripe direct (Discord Premium Apps covers monthly plans; the website covers annual).

| Step | Finding |
|---|---|
| Home state | Physical nexus in Texas from the first sale. Texas treats SaaS-like data processing as taxable on 80% of the price (**verify** for this product) |
| Other states | Economic nexus only. At $39.99, 200 orders = $7,998, so states that still use a 200-transaction test are the near-term risk |
| Year one volume | 600 annual plans across the US; the top state other than Texas gets ~70 orders — below every threshold |
| Texas collection | Register with the Texas Comptroller, collect state + local rate on 80% of $39.99 for Texas buyers, file on the assigned schedule |
| Alternative | Move the annual plan to an MoR (≈ 5% + 50¢ = $2.50 per sale) and stop collecting anywhere; compare with Stripe 2.9% + 30¢ ($1.46) + Stripe Tax 0.5% ($0.20) + filing time |

Decision: at 600 sales a year, the MoR route costs about $0.84 a sale more than Stripe direct but removes Texas registration and filing. Many solo developers take that trade. Income tax on profit is separate (Schedule C/SE federally; Texas has no state income tax).

For comparison, the same seller living in the **UK** or **EU** would have no US nexus until a state threshold is crossed, but would have home-country VAT duties on direct sales instead ([[VAT and Sales Tax for Software Sellers]]).

## Common AI mistakes

| Mistake an AI makes | Correct approach |
|---|---|
| Telling an MoR seller to register for US sales tax | The MoR is the seller; no US sales tax for those sales |
| "SaaS is never taxable in the US" | Taxability varies by state; downloads and SaaS are treated differently |
| Using $100k for every state | Some use $250k/$500k; some still count 200 transactions; some need both |
| Forgetting home-state nexus for US-based sellers | Physical presence = nexus from the first sale |
| Ignoring the 2027 California/Colorado changes | Both start taxing SaaS and downloaded software from 2027-01-01 |
| Counting Steam/App Store sales towards your own threshold everywhere | Depends on the state; many exclude marketplace sales — verify |
| Mixing VAT logic into US tax (tax-inclusive prices) | US prices are shown before tax; tax is added at checkout |

## What great looks like

A US sales-tax answer is good enough when:
- [ ] It first identifies the seller of record for each channel (MoR, store, or you).
- [ ] For direct sales it lists home-state nexus (US sellers) and the economic thresholds actually reachable at the product's price.
- [ ] It checks product taxability (download vs SaaS) for the states in question, with the DOR link and date.
- [ ] It compares the cost of compliance with an MoR's extra fee, per sale and per year.
- [ ] It flags the 2027 California/Colorado change and tells the reader to verify every figure.

## Pitfalls

- **Thinking "I'm outside the US, so US tax doesn't apply."** Economic nexus applies to foreign sellers too.
- **US sellers forgetting their home state.** Physical presence is nexus from the first sale; economic thresholds only matter for the other states.
- **Watching dollars, not transactions.** Cheap apps hit 200 transactions long before $100k.
- **Assuming Stripe Tax makes Stripe the seller.** It doesn't; Stripe Managed Payments does.
- **Charging tax before registering.** Collecting tax you're not registered for is itself a problem. Register first.
- **One product tax code for everything.** A download and a SaaS sync tier can differ in the same state.
- **Stopping filing when sales stop.** Close the registration properly.
- **Using IP for location.** Use billing address (and keep it); destination sourcing needs an address.
- **Trusting one taxability table.** Sources disagree by 2–4 states; verify on the DOR site.

## Quick reference

| Item | Value |
|---|---|
| Key case | South Dakota v. Wayfair, 2018-06-21 |
| Common threshold | $100,000 sales (current or previous year) |
| Higher thresholds | $250k (AL, MS), $500k (CA, TX), $500k AND 100 (NY) — verify |
| States without 200-transaction test | 17 per Avalara (2026-04-21 list) |
| States still counting transactions | ~15 + DC + PR (Avalara) |
| No statewide sales tax | AK, DE, MT, NH, OR |
| SaaS taxed | ~22–26 states + DC depending on source |
| Stripe tax codes | `txcd_10202000` download personal; `txcd_10202003` download business |
| CA and CO software tax | SaaS + downloaded prewritten software taxable from 2027-01-01 (SB 122; HB 26-1223) |
| States that dropped 200 test recently | Alaska 2025-01-01, Utah 2025-07-01, Illinois 2026-01-01, Kentucky 2026-08-01 |

## FAQ

**I sell only through Paddle and Steam. Do I need to register anywhere in the US?**
No. The MoR or store is the seller in every state and collects where needed. Keep their statements for your income-tax return, wherever you file it.

**Does living outside the US protect me from US sales tax?**
No. Economic nexus applies to foreign sellers. What protects you is staying under every state's threshold, or using an MoR.

**What's the most likely state to catch a cheap app first?**
One that still uses "$100k or 200 transactions". At $6.99, 200 sales is under $1,400 of revenue. The 17 states on Avalara's list no longer count transactions.

**Does the California change on 2027-01-01 mean I owe Californian tax?**
Only if you sell direct and pass California's $500,000 threshold. The change widens what is taxable; it doesn't create nexus. See the California and Colorado section above.

**Can I just charge US buyers tax "to be safe"?**
No. Collecting tax in a state where you aren't registered is its own problem. Register first, then collect.

**Do I need a US EIN?**
Some state registrations ask for one (**unverified** which). A non-US individual can request one from the IRS free with Form SS-4; never pay a "formation" site for it. See [[Legal and Ops for Indie Software]].

**I crossed a threshold last year without noticing. What now?**
Talk to a US sales-tax adviser about a Voluntary Disclosure Agreement. Moving to an MoR stops future exposure but doesn't clear the past.

**My notes app has a paid sync tier. Is it taxed the same as the download?**
Not necessarily — sync is SaaS, the app is prewritten software. Give each its own Stripe product tax code. For business buyers and exemption certificates see [[Selling to Businesses]].
**Does my Roblox DevEx income involve US sales tax?**
No. Players buy Robux from Roblox; DevEx pays you income. Sales tax is Roblox's matter. Income tax on DevEx is separate.

**I sell a Discord bot's premium on my site through Polar. Do I need a sales tax permit?**
No for those sales: Polar is the merchant of record. Check again if you add a direct Stripe or PayPal checkout.

## Unverified / changes fast

- Every state threshold and taxability row above: confirm on the state DOR site.
- The names of the ~15 states still using a transaction test (source gave a count, not a list).
- California and Colorado SaaS taxation from 2027-01-01 (reported by one source; would be a major change). **Update 2026-11-28: now confirmed** by Crowe, Plante Moran, CLA and PwC (CA SB 122, CO HB 26-1223); still waiting on CDTFA and Colorado DOR guidance for detail such as sourcing and bundled sales.
- SST membership list and CSP fee terms.
- Whether marketplace/MoR sales count towards your own threshold in each state.
- EIN requirement for foreign sellers by state.
- The $29.99 US notes-app price, the US-seller Stripe figure and the 7% combined rate in the Worked example are illustrative.
- Texas treatment of a Discord bot subscription (data processing at 80% vs other categories) is an illustration; confirm with the Comptroller.
- Threshold values in the nexus script are examples; states change them (Illinois and Kentucky changed in 2026).

## Real-world references

- [[Platform Policies and Guidelines Directory]] — who is seller of record on each store and MoR.
- [[Official Documentation Directory]] — Stripe Tax docs and product tax codes.
- [[Blogs, Newsletters and Communities]] — where indie sellers report state registration experiences.
- https://www.crowe.com/insights/tax-news-highlights/california-colorado-tax-software-and-saas-in-2027 — California and Colorado 2027 change.
- https://www.avalara.com/us/en/blog/2025/06/states-eliminating-economic-nexus-transaction-thresholds — transaction-test eliminations.
- https://www.streamlinedsalestax.org — SST registration and CSPs.
- https://stripe.com/gb/pricing — Stripe UK fees used in the Worked example.

## Sources

- https://www.avalara.com/us/en/blog/2025/06/states-eliminating-economic-nexus-transaction-thresholds — 17-state list as of 2026-04-21, Illinois 2026-01-01, Kentucky 2026-08-01, ~15 states + DC + PR still counting transactions, six threshold categories (fetched 2026-11-28; article dated 2026-08-03)
- https://www.wolterskluwer.com/en-ca/expert-insights/state-by-state-economic-nexus-thresholds-under-state-sales-tax-laws — Connecticut and New York "and" tests (search result, updated 2026-08-04)
- https://trykintsugi.com/sales-tax-guides/usa/economic-nexus — Illinois Public Act 104-0006; Utah, Kentucky changes (search result, 2026-11)
- https://trykintsugi.com/blog/sales-tax-on-saas.md — 22 states + DC tax SaaS (2026-09), California/Colorado 2027 claim, Utah SB 162 (search result, 2026-11)
- https://taxcloud.com/blog/saas-sales-tax-by-state/ — 24 states + DC (2026-10)
- https://www.anrok.com/saas-sales-tax-by-state — 26 states count (2026-11)
- https://stripe.com/resources/more/software-sales-tax-for-saas-companies — state-by-state overview (2026-11)
- https://www.streamlinedsalestax.org — SST and CSP programme (not fetched this pass)
- https://www.crowe.com/insights/tax-news-highlights/california-colorado-tax-software-and-saas-in-2027 — CA SB 122 (signed 2026-06-30) and CO HB 26-1223, SaaS and electronically delivered prewritten software from 2027-01-01; custom software exempt (checked 2026-11-28; corroborated by Plante Moran, CLA, PwC)
- Taxually (2026-10) — about 15 jurisdictions still on "$100k or 200 transactions" (count corroborated 2026-11-28; URL not recorded)
- https://stripe.com/gb/pricing — UK fees for the Worked example (checked 2026-11-28)

## Related

- [[Selling Apps MOC]]
- [[VAT and Sales Tax for Software Sellers]]
- [[Payment Providers Compared - Fees Table]]
- [[Where to Sell Desktop Software]]
- [[Selling to Businesses]]
- [[UK Tax and Business Basics for Selling Software]]
- [[Legal and Ops for Indie Software]]
- [[Discord Bot Monetisation and Growth]]
- [[Selling Games and Roblox Items vs Selling Apps]]
