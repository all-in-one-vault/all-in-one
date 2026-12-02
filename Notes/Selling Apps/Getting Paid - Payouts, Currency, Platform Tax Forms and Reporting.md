---
created: 2026-12-01
updated: 2026-12-01
tags: [selling, payouts, currency, tax-forms, bookkeeping, platform-reporting]
source: claude-chat
cssclasses: [sec-selling]
type: guide
summary: "How money from Steam, app stores, merchants of record, Roblox DevEx, Discord and freelance platforms actually reaches a solo developer's bank: payout schedules and minimums, multi-currency accounts and FX cost, W-8BEN/W-9 tax interviews, US 1099-K (> $20,000 and > 200 since the 2025 law), EU DAC7 and UK platform reporting, converting income to your home currency for tax, a tested payout-ledger script, and record keeping, shown UK / US / EU side by side."
use-when: ["setting up how a new sales channel pays you", "filling in a Steam, Apple, Google, Roblox or MoR tax interview", "a platform says it will report your income to HMRC, the IRS or an EU tax office", "deciding whether to open a multi-currency account", "converting USD or EUR payouts into GBP, USD or EUR for a tax return", "reconciling payouts with sales at month or year end"]
stack: [steam, paddle, polar, stripe, microsoft-store, app-store, google-play, roblox, discord, wise, python]
level: beginner
verified: 2026-12-01
---

# Getting Paid - Payouts, Currency, Platform Tax Forms and Reporting

> Not tax, legal or financial advice. Rules differ by country and change every year. Check HMRC (UK), the IRS and your state (US) or your own EU country's tax office, or ask an accountant, before relying on any figure here.

> [!summary] TL;DR
> - **Every channel pays differently.** Merchants of record (Paddle, Polar, Stripe Managed Payments) and stores (Steam, Microsoft Store, Apple, Google, Epic, Roblox DevEx, Discord) each have their own schedule, minimum and currency. Write them in one **payout map** before launch so cash flow and month-end checks are predictable.
> - **Tax interviews come first.** US platforms ask for a **W-9** (US person) or **W-8BEN** (non-US individual) / **W-8BEN-E** (non-US company). Without one they can withhold **30%**. A W-8BEN normally stays valid until the end of the third calendar year after you sign it, so put a renewal date in your calendar.
> - **Reporting is not the same as tax.** US **Form 1099-K** goes back to **> $20,000 and > 200 transactions** per platform (One Big Beautiful Bill Act, signed 2025-07-04; IRS FAQ 2025-10-23). **EU DAC7** and **UK platform reporting** cover sellers of goods and personal services (exclusion: fewer than 30 sales of goods **and** ≤ €2,000). App and game stores selling your software are usually not in scope; freelance marketplaces are. Your income is taxable whether or not a form is sent.
> - **Count income in your home currency** using one consistent method (rate on the day received, or the tax office's published monthly rates) and keep the platform statement that shows the original figure.
> - **FX is a hidden fee.** A bank converting USD at a poor rate can cost 1–3% of every payout. A multi-currency account that holds USD/EUR and converts near mid-market usually pays for itself above a few hundred a month. Measure it with the ledger script below.
> - **Set aside tax as money lands:** UK ~26% of profit for a basic-rate sole trader (20% Income Tax + 6% Class 4 NI), US ~25–30% (15.3% self-employment tax + federal/state income tax), EU 20–45% depending on country and social contributions.

## Use this note when

- A new sales channel is about to go live and you need to know when and how its money arrives.
- A platform asks you to complete a tax interview, or an email says your income will be reported.
- You are doing year-end numbers and payouts arrive in three currencies.

Read instead:
- Which provider or store to use and what each charges → [[Payment Providers Compared - Fees Table]] and [[Where to Sell Desktop Software]].
- VAT and sales tax collected from buyers → [[VAT and Sales Tax for Software Sellers]] and [[US Sales Tax Deep Dive for Selling Direct]].
- UK Self Assessment, allowances and business form → [[UK Tax and Business Basics for Selling Software]].
- Robux pricing and DevEx maths → [[Pricing Robux Products and DevEx Maths]].
- Legal set-up (sole trader, LLC, EU forms) → [[Legal and Ops for Indie Software]].

## 1. How money moves: three shapes

| Shape | Who sells to the buyer | What you receive | Examples | Who handles buyer tax |
|---|---|---|---|---|
| **Store / platform as seller** | The store | A monthly payout of your share, usually in USD or your chosen currency | Steam, Microsoft Store, Apple App Store, Google Play, Epic, itch.io (when it collects tax), Roblox (Robux → DevEx), Discord Premium Apps | The store collects VAT/sales tax |
| **Merchant of record (MoR)** | The MoR | A payout of net sales after its fee | Paddle, Polar, Stripe Managed Payments, Creem, Dodo, FastSpring | The MoR collects VAT/sales tax |
| **Processor (you are the seller)** | You | Settled card payments, usually every few days | Stripe (direct), PayPal, Square | **You** collect and file VAT/sales tax |

In all three shapes the money you receive is **your business income** and you report it in your own country. The difference is only who dealt with the buyer's tax and how much paperwork you get.

## 2. The payout map (fill this in before launch)

Each row is one channel. Values below are typical and change; check the platform's own payout page and write the date you checked.

| Channel | Schedule (typical) | Minimum before paying | Currency you receive | Statement to keep | Status |
|---|---|---|---|---|---|
| Steam | Monthly, about 30 days after the month ends | A minimum balance applies (often quoted as $100; **unverified**) | USD (bank converts unless you have a USD account) | Steamworks financial report + payment notice | Check in Steamworks |
| Microsoft Store | Monthly, after a holding period | Minimum applies (**unverified** amount) | Choose in Partner Center | Payout report CSV | Check Partner Center |
| Apple App Store | Monthly, about 33 days after Apple's fiscal month ends | Per-currency minimum (**unverified**) | Per bank account currency | Financial reports | Check App Store Connect |
| Google Play | Monthly, around the 15th, for the previous month | Per-currency minimum (**unverified**) | Per payments profile | Earnings report | Check Play Console |
| Paddle | Monthly (Paddle's standard schedule) | Small minimum | USD/EUR/GBP options | Payout reconciliation report | Check dashboard |
| Polar | Fast (on request or rolling) | Low | Via Stripe Connect payouts | Payout export | Check dashboard |
| Stripe (direct) | Rolling, usually 2–7 days depending on country and account age | None | Your Stripe settlement currencies | Balance and payout reports | Check dashboard |
| Roblox DevEx | On request, then processed | 30,000 earned Robux | USD | DevEx statement | See [[Pricing Robux Products and DevEx Maths]] |
| Discord Premium Apps | Monthly via Discord's payout provider (details **unverified**) | **Unverified** | USD | Developer portal payouts | See [[Discord Bot Monetisation and Growth]] |
| Fiverr / Upwork (freelance) | After clearance (days to two weeks) | Small | USD or local | Earnings statement | In-scope for DAC7 / UK reporting |

What to do with the map:
- **Cash flow:** a Steam launch in March pays at the end of April. A Black Friday sale pays in January. Do not plan spending on money you have not been paid.
- **Month-end check:** each month, tick off every row: statement downloaded, payout received, amount matches. The script in section 7 does the maths.
- **Payment holds:** new MoR accounts often hold the first payout for review, and processors may reserve a percentage after a dispute spike. Keep a buffer of one to two months of costs.

## 3. Tax interviews: W-9, W-8BEN, W-8BEN-E

US-based platforms (Steam/Valve, Apple, Google, Microsoft, Epic, Roblox, Discord, many MoRs) must know whether you are a US person and whether a tax treaty applies. They ask through an online "tax interview" that produces one of these forms.

| You are | Form | What it does | Typical result |
|---|---|---|---|
| **US individual or US LLC owner** | W-9 | Gives your SSN or EIN to the payer | No withholding; payer may send 1099-K or 1099-MISC/NEC |
| **Non-US individual** (UK, EU and others) | W-8BEN | Certifies foreign status and claims treaty benefits | Withholding reduced (often to 0%) where the treaty article applies |
| **Non-US company** (UK Ltd, German GmbH…) | W-8BEN-E | Same for an entity, with entity type and treaty limitation-on-benefits questions | As above |

Side by side:

| | UK seller | US seller | EU seller |
|---|---|---|---|
| Form | W-8BEN (individual) or W-8BEN-E (Ltd) | W-9 | W-8BEN or W-8BEN-E |
| Tax ID asked for | UTR or National Insurance number as foreign TIN (the interview says which) | SSN or EIN | National tax ID (e.g. German Steuer-ID, French numéro fiscal) |
| Treaty | UK–US treaty | n/a | Your country's treaty with the US (most EU states have one; check the article) |
| If you skip it | Default 30% withholding on US-source payments | Backup withholding (24%) if no valid TIN | Default 30% withholding |
| Renewal | W-8 forms generally expire on the last day of the third calendar year after signing | W-9 doesn't expire but update on change | Same as UK |

Practical points:
- **Which treaty article?** The interview wizard usually picks it for you (royalties vs business profits). If unsure, ask an accountant. Do not guess a treaty rate you can't explain.
- **Name must match** your tax records exactly. A mismatch blocks payouts on some platforms.
- **One form per payer.** Filing a W-8BEN with Steam does not cover Apple.
- **Withheld tax** that was taken before you completed the form can sometimes be reclaimed from the IRS with a US return (Form 1040-NR) or credited at home under the treaty, but it is slow. Fill the form before the first payout.

## 4. Platform reporting: what gets sent to tax offices

These are **information returns**. They tell a tax office what a platform paid you. They are not thresholds for owing tax: you owe tax on your profit whether or not a form exists.

### US: Form 1099-K and friends

| Form | Who sends it | When (federal) | Notes |
|---|---|---|---|
| 1099-K | Payment processors and third-party settlement organisations (marketplaces, payment apps) | Gross payments **> $20,000 and > 200 transactions** in the calendar year, from tax year 2025 onward | The lower $600 threshold from the 2021 law was repealed by the One Big Beautiful Bill Act (2025-07-04) and the IRS confirmed the reversion in FAQs on 2025-10-23. Card payments processed by a merchant acquirer have **no** minimum. Some states set lower state-level thresholds |
| 1099-NEC / 1099-MISC | Businesses paying you for services or royalties | Above the form's threshold | Mostly relevant if you do contract work or receive royalties |
| 1042-S | US payers to **non-US** persons | When US-source income was paid (even at 0% treaty rate) | UK and EU sellers may get one from Steam, Apple or Roblox; keep it with your records |

What a US seller does with a 1099-K: include the gross on Schedule C, then deduct refunds, fees and costs. The gross on the form is **before** platform fees, so it will be higher than what reached your bank. Keep the platform's fee report to explain the gap.

### EU: DAC7

- In force since 2023-01-01. Digital platforms report sellers to the tax office of the platform's EU member state, which shares the data with the seller's country.
- **In-scope activities:** rental of property, **personal services** (freelance work, tutoring, design commissions), **sale of goods** (physical items), rental of transport.
- **Exclusion** for sellers of goods: fewer than **30** sales **and** total of **€2,000 or less** in the year. There is no such exclusion for personal services.
- **Software and app stores:** selling your own software or game through Steam or an app store is normally treated as a store selling digital content, not a "sale of goods" on a marketplace, so it is usually outside DAC7. Freelance gigs (Fiverr, Upwork, game-art commissions) are in scope. Check the platform's own DAC7 notice if you receive one.
- The platform must give you a copy of what it reported, usually by 31 January.

### UK: reporting rules for digital platforms

- The UK adopted the OECD model rules: platforms collect data from 2024-01-01 and the first reports reached HMRC by 2025-01-31.
- Same activity scope and same exclusion as DAC7 (HMRC guidance: fewer than 30 sales of goods **and** €2,000 or less, about £1,700).
- HMRC says this **creates no new tax**. It only lets HMRC compare platform data with Self Assessment returns. If you earn above the trading allowance (£1,000; £3,000 from 2027-04-06) you report it anyway.
- HMRC consulted on changing the reporting thresholds (consultation closed 2026-08-14). The outcome was not found on 2026-12-01 (**unverified**).

### Quick map

| Situation | UK seller | US seller | EU seller |
|---|---|---|---|
| Sell a $7 tray tool on Steam | No platform report to HMRC expected (digital store); 1042-S possible from Valve; declare via Self Assessment | 1099-K only above > $20k and > 200 sales (Valve's practice may differ; keep the statement) | No DAC7 report expected; 1042-S possible; declare at home |
| Paid via Paddle / Polar (MoR) | MoR is the seller; you get a payout; declare it | 1099-K possible if over the threshold | Declare it; DAC7 not expected |
| Sell art commissions on Fiverr | Reported to HMRC under platform rules | 1099-K above the threshold | Reported under DAC7 |
| DevEx from Roblox | Declare; Roblox may issue a 1042-S | 1099 from Roblox per its rules | Declare at home |

## 5. Converting to your home currency for tax

Tax returns are in GBP, USD or EUR. Payouts arrive in USD, EUR or both. Pick one method, write it down, and use it every year.

| | UK (HMRC) | US (IRS) | EU (typical) |
|---|---|---|---|
| Accepted approaches | Rate on the date of the transaction, **or** a reasonable average (HMRC publishes monthly exchange rates) used consistently | Rate when received (the "spot" rate); a yearly average rate is accepted in some cases | National rules; many use the central bank or ECB rate on the date, or the amount actually credited |
| Simplest defensible method for a solo seller | **The GBP amount that actually landed in your bank**, backed by the platform statement showing USD | The USD amount received (most payouts already arrive in USD for US sellers) | The EUR amount credited, with the statement |
| FX gains/losses on money held in a foreign-currency balance | Can create a small taxable gain or loss when you convert later; keep it simple by converting regularly | Personal-use exemption is narrow; business FX gains are ordinary income | Varies by country |

Rules of thumb:
- **Do not mix methods** between years. Changing method to get a better number looks like what it is.
- **Fees:** report gross sales and deduct the platform's fee as an expense if the platform reports gross (MoRs and Steam statements show both). Do not net them silently: the numbers will not match any 1099-K or 1042-S.
- **Tax year:** UK runs 6 April to 5 April. US and most of the EU use the calendar year. A Steam payout for March sales paid in late April falls into the **next** UK tax year if you use the cash basis (the default for most UK sole traders since 2024-25). The script below buckets by date received.

## 6. Bank accounts and multi-currency accounts

| Option | Good for | Watch out for |
|---|---|---|
| Your normal bank, home currency only | Simple, one channel, low volume | Bank converts USD/EUR at its own rate, often 1–3% worse than mid-market plus a fixed incoming fee |
| **Multi-currency account** (Wise Business, Revolut Business, Airwallex, Payoneer and similar) | Receive USD and EUR on local account details; convert when you choose near mid-market | Monthly fee on some plans; check that each platform accepts the account details; fees change (**unverified**, check current pricing) |
| A USD or EUR account at your own bank | Stable, one provider | Often higher conversion fees than specialist providers |
| Stripe multi-currency settlement | If selling direct with Stripe in several currencies | Availability depends on your country and Stripe settings |

Side by side:

| | UK | US | EU |
|---|---|---|---|
| Separate business account required? | Not by law for a sole trader, but strongly advised; a Ltd needs its own account | Not by law for a sole proprietor; an LLC should have one to keep liability separate | Varies (some countries expect a separate account for the self-employed, e.g. for auditability) |
| Typical receipt problem | USD arrives with a poor GBP rate | Few, since most platforms pay USD | USD conversion to EUR; SEPA is cheap for EUR |
| Best first fix | A multi-currency account that receives USD locally | Keep business and personal money apart | A multi-currency account for USD; EUR direct to your bank |

Break-even: if a multi-currency account costs about £0–£10 a month and saves ~1.5% on conversion, it pays for itself above roughly £670 of foreign payouts a month at the top of that fee range, and immediately on free plans. Measure your own FX cost with the script.

## 7. Code: payout ledger with FX cost and reporting flags

Run on 2026-12-01 with Python 3.15.0 against the sample data in the script. Standard library only. The output below is the actual output.

```python
"""Payout ledger: platform payouts in many currencies -> home-currency totals,
FX cost per platform, tax-year buckets and platform-reporting flags.
Python 3.10+, standard library only. Not tax advice.

CSV columns: date,platform,currency,gross,fees,net,transactions,received_home
- gross/fees/net are in the payout currency (as on the platform statement)
- received_home is what actually landed in your bank, in your home currency
- mid_rate is optional: the mid-market rate (home per 1 unit) on the payout date
"""
import csv
import io
import sys
from collections import defaultdict
from datetime import date

HOME = "GBP"          # GBP, USD or EUR
REGION = "UK"         # UK (tax year 6 Apr - 5 Apr), US or EU (calendar year)
# Platforms whose activity is in scope of DAC7 / UK platform reporting for you
# (personal services, sales of physical goods, rentals). App and game stores
# selling your software are usually NOT in scope; freelance marketplaces are.
IN_SCOPE_PLATFORMS = {"Fiverr", "Upwork", "Etsy"}

def tax_year(d: date, region: str) -> str:
    if region == "UK":
        start = d.year if (d.month, d.day) >= (4, 6) else d.year - 1
        return f"{start}/{str(start + 1)[-2:]}"
    return str(d.year)

def load(rows):
    out = []
    for r in rows:
        d = date.fromisoformat(r["date"])
        out.append({
            "date": d,
            "platform": r["platform"],
            "currency": r["currency"],
            "gross": float(r["gross"]),
            "fees": float(r["fees"]),
            "net": float(r["net"]),
            "tx": int(r["transactions"]),
            "home": float(r["received_home"]),
            "mid": float(r["mid_rate"]) if r.get("mid_rate") else None,
        })
    return out

def report(rows, home=HOME, region=REGION):
    by_year_platform = defaultdict(lambda: defaultdict(lambda: {"gross_ccy": 0.0, "net_ccy": 0.0, "home": 0.0, "fx_cost": 0.0, "tx": 0, "ccy": ""}))
    for r in rows:
        ty = tax_year(r["date"], region)
        b = by_year_platform[ty][(r["platform"], r["currency"])]  # one bucket per platform AND currency
        b["ccy"] = r["currency"]
        b["gross_ccy"] += r["gross"]
        b["net_ccy"] += r["net"]
        b["home"] += r["home"]
        b["tx"] += r["tx"]
        if r["mid"] is not None and r["currency"] != home:
            b["fx_cost"] += r["net"] * r["mid"] - r["home"]
    lines = []
    for ty in sorted(by_year_platform):
        lines.append(f"Tax year {ty} ({region}, home {home})")
        total = 0.0
        for (p, _ccy), b in sorted(by_year_platform[ty].items()):
            total += b["home"]
            fx = f", FX cost {b['fx_cost']:.2f} {home}" if b["fx_cost"] else ""
            lines.append(f"  {p:<14} {b['net_ccy']:>10.2f} {b['ccy']} net -> {b['home']:>10.2f} {home}{fx}, {b['tx']} sales")
            # Platform reporting flags (information returns, NOT tax thresholds)
            if b["ccy"] == "USD" and b["gross_ccy"] > 20000 and b["tx"] > 200:
                lines.append("      flag: above the US federal 1099-K trigger (> $20,000 AND > 200) if you are a US payee")
            if p in IN_SCOPE_PLATFORMS:
                lines.append("      flag: in-scope platform; expect it to report you to HMRC / your EU tax office (DAC7) and send you a copy")
        lines.append(f"  TOTAL received: {total:.2f} {home}")
    return "\n".join(lines)

SAMPLE = """date,platform,currency,gross,fees,net,transactions,received_home,mid_rate
2026-03-15,Steam,USD,1840.00,552.00,1288.00,262,1001.20,0.7874
2026-04-15,Steam,USD,2105.00,631.50,1473.50,301,1146.80,0.7880
2026-04-30,Paddle,USD,950.00,72.50,877.50,95,686.10,0.7870
2026-05-01,Microsoft Store,USD,310.00,37.20,272.80,41,211.40,0.7865
2026-05-29,Paddle,EUR,640.00,48.00,592.00,64,498.30,0.8470
2026-06-02,Fiverr,USD,900.00,180.00,720.00,6,560.20,0.7790
2026-06-15,Steam,USD,1720.00,516.00,1204.00,240,936.10,0.7860
"""

if __name__ == "__main__":
    src = open(sys.argv[1], newline="", encoding="utf-8") if len(sys.argv) > 1 else io.StringIO(SAMPLE)
    print(report(load(csv.DictReader(src))))
```

Output on the sample (sample numbers are made up):

```text
Tax year 2025/26 (UK, home GBP)
  Steam             1288.00 USD net ->    1001.20 GBP, FX cost 12.97 GBP, 262 sales
  TOTAL received: 1001.20 GBP
Tax year 2026/27 (UK, home GBP)
  Fiverr             720.00 USD net ->     560.20 GBP, FX cost 0.68 GBP, 6 sales
      flag: in-scope platform; expect it to report you to HMRC / your EU tax office (DAC7) and send you a copy
  Microsoft Store     272.80 USD net ->     211.40 GBP, FX cost 3.16 GBP, 41 sales
  Paddle             592.00 EUR net ->     498.30 GBP, FX cost 3.12 GBP, 64 sales
  Paddle             877.50 USD net ->     686.10 GBP, FX cost 4.49 GBP, 95 sales
  Steam             2677.50 USD net ->    2082.90 GBP, FX cost 24.56 GBP, 541 sales
  TOTAL received: 4038.90 GBP
```

How to use it:
- Export each platform's payout report once a month into one CSV with the columns above. Add `mid_rate` from any public mid-market source if you want the FX cost line.
- Set `HOME` and `REGION`. For a US seller, `HOME = "USD"`, `REGION = "US"`. For an EU seller, `HOME = "EUR"`, `REGION = "EU"`.
- The **FX cost** line is the money your bank kept by converting below mid-market. In the sample it is ~1% of Steam's payout. Over a year of real sales that is often enough to justify a multi-currency account.
- The first Steam payout (March sales paid 2026-03-15 in the sample) lands in the **2025/26** UK tax year; the rest in 2026/27. That is the cash-basis boundary at work.

A small TypeScript helper for apps that show earnings in a dashboard (e.g. a SaaS admin page) should store **integer minor units** and never floats. Not run — check before use.

```ts
// money.ts - store amounts as integer minor units with an ISO 4217 currency.
export type Money = { amount: bigint; currency: "GBP" | "USD" | "EUR" | "JPY" };

const MINOR_DIGITS: Record<Money["currency"], number> = { GBP: 2, USD: 2, EUR: 2, JPY: 0 };

export function fromDecimalString(value: string, currency: Money["currency"]): Money {
  const digits = MINOR_DIGITS[currency];
  const [whole, frac = ""] = value.trim().split(".");
  const padded = (frac + "0".repeat(digits)).slice(0, digits);
  return { amount: BigInt(whole + padded), currency };
}

// Convert using a rate expressed as a decimal string, rounding half-up to minor units.
export function convert(m: Money, to: Money["currency"], rate: string): Money {
  const [rw, rf = ""] = rate.split(".");
  const scale = 10n ** BigInt(rf.length);
  const r = BigInt(rw + rf);
  const shift = 10n ** BigInt(MINOR_DIGITS[to]) ;
  const fromShift = 10n ** BigInt(MINOR_DIGITS[m.currency]);
  const num = m.amount * r * shift;
  const den = scale * fromShift;
  return { amount: (num + den / 2n) / den, currency: to };
}

export function format(m: Money, locale = "en-GB"): string {
  const digits = MINOR_DIGITS[m.currency];
  const n = Number(m.amount) / 10 ** digits; // display only, never for maths
  return new Intl.NumberFormat(locale, { style: "currency", currency: m.currency }).format(n);
}
```

## 8. Setting tax aside as money lands

| | UK sole trader | US sole proprietor | EU self-employed |
|---|---|---|---|
| What you pay on profit | Income Tax (20% / 40% / 45% bands) + Class 4 NI (6% main rate, 2% above the upper limit) | Federal income tax + 15.3% self-employment tax (on 92.35% of net earnings) + state income tax | Income tax (progressive) + social contributions; some countries have flat schemes (France micro-entrepreneur, Italy forfettario) |
| Rough set-aside for a modest side income | ~26% of profit (basic rate) | ~25–30% of profit | ~20–45% depending on country |
| Payments on account / estimates | Payments on account in January and July once the bill is over £1,000 | Quarterly estimated tax (Form 1040-ES) if you expect to owe $1,000+ | Quarterly or monthly advance payments common |
| Where the detail lives | [[UK Tax and Business Basics for Selling Software]] | IRS Schedule C and SE guidance | Your national tax office |

The habit: on payout day, move the set-aside percentage to a separate savings pot before spending anything. If the platform also pays VAT on your behalf (stores, MoRs), do **not** also set aside VAT; if you sell direct as a processor, VAT/sales tax you collected is not your money at all and goes to its own pot.

## 9. Records to keep

| Record | Why | UK | US | EU |
|---|---|---|---|---|
| Platform statements (monthly) | Prove gross, fees, refunds, currency | Keep at least 5 years after the 31 January filing deadline | Generally 3 years after filing (longer in some cases; 7 for bad-debt claims) | Often 6–10 years (Germany 10 years for books; receipts 8 years since 2025, **check**) |
| Bank statements | Prove what arrived and when | Same | Same | Same |
| Tax forms received (1099-K, 1042-S, DAC7 copies) | Match what the tax office sees | Same | Same | Same |
| W-8BEN/W-9 copies and dates | Renewal and disputes | Until expiry + record period | Same | Same |
| FX method note | Consistency between years | Keep with your accounts | Same | Same |

File naming that survives a year: `2026-04_steam_statement.pdf`, `2026-04_paddle_payout.csv`, `2026-04_bank.pdf`. One folder per tax year.

## What great looks like

- [ ] Every sales channel has a row in the payout map with schedule, minimum, currency and the date checked.
- [ ] Every US platform has a completed tax interview; W-8 renewal dates are in a calendar.
- [ ] One written currency-conversion method, used every year.
- [ ] A monthly ledger CSV and a reconciliation that matches statements to bank receipts.
- [ ] The FX cost is measured, and a multi-currency account is either in place or deliberately skipped.
- [ ] Tax set-aside moves to a separate pot on payout day.
- [ ] Any 1099-K, 1042-S, DAC7 or UK platform report you receive is filed with the year's records and explained by your own numbers.
- [ ] Records kept for the full period your country requires.

## Worked example 1: a Windows tray tool sold on Steam, Microsoft Store and Paddle

A clipboard-history tool sells at $6.99 / £5.99 / €6.99. In the first year it makes about $8,500 gross across three channels.

| Step | UK seller | US seller | EU seller (Netherlands) |
|---|---|---|---|
| Tax interviews | W-8BEN to Valve, Microsoft and Paddle (treaty claimed) | W-9 to each | W-8BEN to each, Dutch tax ID |
| Payout currency | USD from Steam and Microsoft, GBP from Paddle | USD everywhere | USD from stores, EUR from Paddle |
| FX | Multi-currency account receives USD; converts monthly | None | Multi-currency account for USD |
| Platform reports | 1042-S from some US payers; no UK platform report expected | 1099-K unlikely (under $20,000 / 200 per platform) | 1042-S possible; no DAC7 report expected |
| Tax return | Self Assessment: gross sales and fees, profit taxed; over £1,000 so must register | Schedule C + SE tax | Dutch income tax return as a sole trader (eenmanszaak) |
| Set-aside | ~26% of profit | ~25–30% | Dutch rates (check) |

The ledger shows that Steam's March payout (paid mid-April for a UK cash-basis seller) falls in the next tax year. Without the ledger, that payout is easy to count twice or not at all.

## Worked example 2: a Roblox game earner and a Discord bot seller in one household

Two different products, two different flows:

| | Roblox game (DevEx) | Discord bot (Premium Apps + MoR website) |
|---|---|---|
| How earned | Robux from passes and developer products → DevEx at $0.0038 per earned Robux, 30,000 Robux minimum | Monthly Premium Apps subscriptions in Discord + yearly plans on the website via an MoR |
| Payout currency | USD | USD (Discord), USD/GBP/EUR (MoR) |
| Tax interview | Roblox DevEx tax form (W-9 or W-8BEN) | Discord's payout tax form + MoR's |
| Platform reporting | Roblox follows US rules; non-US earners may get 1042-S | Discord and MoR follow US rules |
| Timing trap | DevEx cash-out timing decides the tax year, not when the Robux were earned (check your country's view on that) | Discord and MoR pay on different schedules; reconcile both |
| Age | DevEx requires the developer to meet Roblox's age and eligibility rules; under-18 rules differ (see [[Selling Games and Roblox Items vs Selling Apps]]) | Discord developer terms require you to be old enough to agree to them |

Both feed the same ledger CSV. At year end the household has one table per person per tax year with every platform on it.

## Common AI mistakes

| Mistake | Why it is wrong | Fix |
|---|---|---|
| "You only pay tax if you get a 1099-K" | Forms are information returns; income is taxable either way | Report all income; use forms only to cross-check |
| Quoting the $600 1099-K threshold | Repealed in 2025; federal threshold is back to > $20,000 and > 200 | Use the current IRS FAQ figure and check state rules |
| Telling a UK or EU seller to fill a W-9 | W-9 is for US persons | W-8BEN (individual) or W-8BEN-E (company) |
| Netting fees into income silently | Totals won't match 1099-K/1042-S gross figures | Record gross, fees and refunds separately |
| Using floats for money in code | Rounding errors in totals | Integer minor units (pence, cents) |
| Assuming DAC7 covers app-store software sales | DAC7 covers goods, personal services and rentals | Check the platform's notice; freelance gigs are in scope, store sales usually aren't |
| Converting each payout with a different "best" rate | Inconsistent; hard to defend | One written method, every year |
| Counting money as earned when the store reports the sale | Cash-basis sellers count when received | Bucket by received date unless you use accruals |

## FAQ

**Do I need a company to get paid by Steam or Apple?**
No. Individuals can sign up in the UK, US and EU. A company changes the tax form (W-8BEN-E or W-9 with an EIN) and the account holder.

**My first Steam payout had 30% taken off. Why?**
Usually the tax interview was not complete or the treaty claim did not apply. Complete or fix the interview; ask Valve about adjusting withholding and keep the 1042-S for a possible reclaim.

**Should I hold USD and convert later?**
Holding is a currency bet. For a solo seller, regular conversion (monthly) with a low-fee provider is simpler and keeps FX gains/losses small.

**I sell under £1,000 a year in the UK. Do I need any of this?**
The trading allowance (£1,000; £3,000 from 2027-04-06) may mean no Self Assessment for trading income, but the tax interviews still matter to avoid withholding, and a platform may still report you.

**A US platform sent a 1099-K but most of it was refunds.**
Report the gross from the form, then deduct refunds and fees on Schedule C with your records as proof.

**Is a Wise/Revolut/Airwallex account allowed for Steam or Apple payouts?**
Many sellers use them, but each platform has its own bank-detail checks. Test with a small payout, and check current acceptance (**unverified** per platform).

**Do I need to tell my bank what the money is?**
Large or frequent foreign payments can trigger the bank's checks. Having statements ready and a business account avoids frozen transfers.

**What if a platform reports a different number from mine?**
Usually a timing difference (sale date vs payout date) or gross vs net. Reconcile and keep the explanation with your records.

## Pitfalls

- **Skipping the tax interview** until after launch: the first payout gets withheld. Do it when the account is created.
- **Letting a W-8BEN expire:** withholding silently restarts. Calendar the renewal for the end of the third year.
- **Personal account for everything:** a mess at year end and a red flag for some banks. Separate account from the first sale.
- **No buffer for payment holds:** new MoR accounts and dispute spikes can hold money for weeks.
- **Mixing tax years:** UK 6 April boundary vs calendar-year stores. Bucket by the date received (cash basis) or by sale date (accruals), consistently.
- **Treating VAT collected (processor model) as income to spend:** it belongs to the tax office.
- **Ignoring small platforms:** a $40 payout from itch.io is still income and still needs a record.

## Unverified / changes fast

- US 1099-K federal threshold (> $20,000 and > 200) confirmed via IRS newsroom FAQ (search summary, 2026-12-01). Whether the $20,000 will be inflation-adjusted: sources conflict (**unverified**). State thresholds: not checked per state.
- UK platform-reporting threshold consultation (closed 2026-08-14): outcome not found (**unverified**).
- Payout minimums and schedules for Steam, Microsoft Store, Apple, Google and Discord: typical values only, not re-checked on each platform (**unverified**).
- Multi-currency account fees and platform acceptance: change often (**unverified**).
- EU record-keeping periods by country: only Germany noted, and not re-checked (**unverified**).
- W-8 expiry rule (end of the third calendar year after signing): standard IRS rule, not re-checked on 2026-12-01.

## Real-world references

- [[Payment Providers Compared - Fees Table]] — fees per provider, payout notes.
- [[UK Tax and Business Basics for Selling Software]] — Self Assessment, cash basis, set-aside calculator.
- [[US Sales Tax Deep Dive for Selling Direct]] — sales tax side if you are the seller.
- [[Platform Policies and Guidelines Directory]] and [[Official Documentation Directory]] — links to each platform's payout and tax pages.
- IRS Form 1099-K FAQs, GOV.UK "Selling goods or services on a digital platform", and the European Commission DAC7 page.

## Sources

- IRS newsroom, "IRS issues FAQs on Form 1099-K threshold under the One, Big, Beautiful Bill; dollar limit reverts to $20,000" (IR-2025-107, 2025-10-23) — threshold > $20,000 and > 200 transactions; checked 2026-12-01 via search summary.
- IRS "Understanding your Form 1099-K" / 1099-K FAQs — card payments have no threshold; state thresholds may differ; checked 2026-12-01 via search summary.
- GOV.UK "Selling goods or services on a digital platform" and "Reporting rules for digital platforms" — exclusion of fewer than 30 sales of goods and €2,000 or less; no new tax; first reports 2025-01-31; checked 2026-12-01 via search summary.
- LITRG "Digital platform reporting rules" — summary of reportable sellers; consultation note; checked 2026-12-01 via search summary.
- Trading allowance rise to £3,000 from 2027-04-06 — as recorded in [[UK Tax and Business Basics for Selling Software]] (GOV.UK, checked 2026-11-28).

## Related

- [[Selling Apps MOC]]
- [[Payment Providers Compared - Fees Table]]
- [[Where to Sell Desktop Software]]
- [[UK Tax and Business Basics for Selling Software]]
- [[VAT and Sales Tax for Software Sellers]]
- [[US Sales Tax Deep Dive for Selling Direct]]
- [[Legal and Ops for Indie Software]]
- [[Selling Games and Roblox Items vs Selling Apps]]
- [[Pricing Robux Products and DevEx Maths]]
- [[Discord Bot Monetisation and Growth]]
- [[Analytics and Metrics for a Paid Desktop App]]
- [[Selling Your App or Software Business - Valuation, Marketplaces and Handover]]
