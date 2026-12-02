---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [app-building, selling, tax, uk, business]
source: claude-chat
cssclasses: [sec-selling]
type: guide
summary: "The UK regional guide for earning money from apps, games and Roblox (other regions have their own rules): the £1,000 trading allowance (rising to £3,000 on 2027-04-06), when to register for Self Assessment, deadlines, income tax and NI bands, allowable expenses, Making Tax Digital dates, VAT threshold, sole trader vs Ltd, and the records to keep."
use-when: ["you live in the UK and first money arrives from Steam, an MoR, itch.io or Roblox DevEx", "deciding whether to register for Self Assessment", "choosing sole trader or limited company", "working out which costs are allowable expenses", "preparing records for an accountant"]
stack: [uk, hmrc]
level: beginner
---

# UK Tax and Business Basics for Selling Software

> **Not tax, legal or financial advice.** This is the **UK** regional guide: orientation for solo developers who live in the UK and pay tax there. It is one regional guide among others — if you live elsewhere, see "Other regions" below and check your own country's tax authority instead. Rules, rates and thresholds change at every Budget. Check GOV.UK/HMRC, or pay an accountant for an hour before you rely on anything here.

> [!summary] TL;DR
> - You can start selling as a **sole trader** without registering anything first. Keep records from the first sale.
> - The **trading allowance is £1,000** of *gross* trading income a tax year (6 April–5 April). Above that you must register for **Self Assessment by 5 October** after the tax year ends. The government is raising the allowance and the reporting threshold to **£3,000 from 2027-04-06** (GOV.UK, confirmed).
> - File online and pay by **31 January** after the tax year. Profits pay Income Tax plus Class 4 National Insurance.
> - **VAT registration is only compulsory above £90,000** UK taxable turnover. EU digital VAT is a separate issue that an MoR solves ([[VAT and Sales Tax for Software Sellers]]).
> - **Making Tax Digital** for Income Tax applies to qualifying income over **£50k from 2026-04-06**, **£30k from 2027-04-06**, **£20k from 2028-04-06**.
> - Consider a **limited company** only once profits are meaningful; ask an accountant. It costs **£100** to register and adds yearly admin.

## Use this note when

- Money has started (or is about to start) arriving from Steam, Paddle, Polar, Stripe, Gumroad, itch.io, the Microsoft Store or Roblox DevEx.
- You need to know whether you must tell HMRC, and by when.
- You're deciding what counts as an expense, or whether to form a company.

Read instead:
- You don't live in the UK → "Other regions" below.
- VAT, EU OSS and US sales tax → [[VAT and Sales Tax for Software Sellers]].
- EULA, privacy policy, consumer law, US LLCs → [[Legal and Ops for Indie Software]].
- Fees per provider → [[Payment Providers Compared - Fees Table]].

## Step 1: Are you trading?

HMRC treats regular selling for profit as trading. Selling copies of an app, Pro licences, Steam sales, game passes that you cash out through DevEx, and paid commissions are all trading income. A one-off sale of your own old laptop is not.

| Situation | Usually |
|---|---|
| Hobby game on itch.io, a few pounds of donations a year | Trading income, but under the £1,000 allowance → no need to register or report (if it's your only trading income) |
| Paid utility selling steadily on Steam and your site | Trading → sole trader |
| Roblox game with DevEx cash-outs | Trading income in GBP at the date received (DevEx pays USD) |
| Selling source code or assets on a marketplace | Trading |
| Employed full time, side income from an app | Still trading; the £1,000 allowance applies to the side income; PAYE covers the job |

## Step 2: The trading allowance

- **£1,000 a tax year** (2026/27 and before). It is measured on **gross** trading income (sales before expenses), across all your trades combined.
- If gross trading income is **£1,000 or less**: you don't need to register or report it (unless you have to file a return for another reason).
- If it's **more than £1,000**: register for Self Assessment, then on the return choose either:
  - deduct the **£1,000 allowance** instead of actual expenses (good when expenses are tiny), or
  - deduct **actual allowable expenses** (good once you pay for code signing, Steam fees, hosting, hardware).
- You can't claim both in the same year for the same trade.
- **Change coming:** GOV.UK's policy paper says the allowance rises to **£3,000 from 2027-04-06** (tax year 2027/28 onwards), alongside a rise in the Self Assessment reporting threshold to £3,000, legislated in the Finance Bill 2026-27. HMRC estimates 100,000 people will no longer need to report trading income.

## Step 3: Register and file

| Task | Deadline | Notes |
|---|---|---|
| Register for Self Assessment (self-employed) | **5 October** after the end of the tax year you first went over the allowance | E.g. first went over in 2026/27 (ends 2027-04-05) → register by 2027-10-05. You get a **UTR** by post |
| File the online return | **31 January** after the tax year | Paper returns: 31 October (**not re-checked**) |
| Pay the tax bill | **31 January** | Plus the first payment on account if they apply |
| Second payment on account | **31 July** | Payments on account apply when your bill is over £1,000 and less than 80% was taxed at source (**not re-checked** — this is the standard HMRC rule; the 31 January / 31 July dates were confirmed 2026-11-28) |
| Late filing penalty | £100 straight away, more later (**not re-checked** → confirmed 2026-11-28 on GOV.UK: £100 at once; after 3 months £10 a day up to £900; after 6 months 5% of the tax due or £300, whichever is greater; after 12 months another 5% or £300) | Set a calendar reminder for 1 December |
| Late payment penalty | 30 days, 6 months and 12 months after the due date | **5% of the unpaid tax** at each of those points, plus interest (confirmed 2026-11-28, GOV.UK penalties page) |

Worked timeline for a first paid app launched in **2026-12**:
1. Tax year 2026/27 runs 2026-04-06 to 2027-04-05.
2. If gross sales up to 2027-04-05 pass £1,000 → register by **2027-10-05**.
3. File and pay by **2028-01-31**.
4. From 2027/28 the threshold is £3,000 instead of £1,000.

## Step 4: How much tax (rough, England/Wales/NI)

Rates and bands for 2026/27 were **not re-checked** in this pass; these are the long-frozen figures. Scotland has its own Income Tax bands.

**Update (confirmed 2026-11-28):** the bands below are correct for 2026/27. The personal allowance (£12,570), the basic-rate limit (£50,270) and the additional-rate threshold (£125,140) are frozen until **5 April 2031** (GOV.UK policy paper "Maintaining income tax and equivalent National Insurance contributions thresholds until 5 April 2031", published 2025-11-26). Class 4 NI is **6%** between £12,570 and £50,270 and **2%** above. Scotland changed its own rates for 2026/27; check the Scottish rates page if you live there.

| Band | Taxable profit | Income Tax | Class 4 NI |
|---|---|---|---|
| Personal allowance | Up to £12,570 | 0% | 0% |
| Basic rate | £12,571–£50,270 | 20% | 6% |
| Higher rate | £50,271–£125,140 | 40% | 2% |
| Additional rate | Over £125,140 | 45% | 2% |

- The personal allowance is shared with any job. If your salary already uses it, every pound of app profit is taxed from the first pound.
- Class 2 NI stopped being compulsory for the self-employed from 2024-04-06 (**not re-checked**); you may pay voluntarily to protect State Pension years if profits are low.
- Student loan repayments can also apply to self-employed profit.
- Put aside **20–30% of profit** in a separate savings account as a rule of thumb, more if you're a higher-rate taxpayer.

## Step 5: Allowable expenses for a software seller

Costs "wholly and exclusively" for the business. Typical ones:

| Expense | Allowable? | Note |
|---|---|---|
| Steam Direct $100 app fee | Yes | Convert to GBP on the day |
| Code signing (Azure Artifact Signing ~$10/mo, OV certs ~£150–300/yr) | Yes | See [[Code Signing and SmartScreen]] |
| Domain, hosting, licence server, email service | Yes | |
| Apple Developer Program, other store fees | Yes | |
| MoR fees (Paddle, Polar etc.) | Yes, or they're simply netted off | Ask your accountant whether to report gross sales + fees, or net payouts |
| Software subscriptions used for the business (IDE, design tools, AI tools) | Yes (business share) | |
| Computer, GPU, monitors for testing | Yes (business share), usually via capital allowances or under cash basis | A GPU bought to test a game-capture or overlay tool on AMD counts if that's its purpose |
| Test games bought to check compatibility | Business share | Keep a note of why |
| Working from home | Simplified flat rate by hours worked a month, or a proportion of bills (**rates not re-checked**) | |
| Phone/internet | Business share | |
| Marketing: ads, creator keys (no cost), giveaways, conference tickets | Yes | |
| Accountant fees | Yes | |
| Clothes, food, normal commuting | No | |
| Fines and penalties | No | |

Cash basis is the default for most sole traders from 2024/25 (**not re-checked**): you record money when it actually comes in or goes out, which suits MoR payouts.

## Step 6: Making Tax Digital for Income Tax

Applies when **qualifying income** (gross self-employment + property income, before expenses) is over:

| Qualifying income in tax year | MTD starts |
|---|---|
| Over £50,000 in 2024/25 | 2026-04-06 |
| Over £30,000 in 2025/26 | 2027-04-06 |
| Over £20,000 in 2026/27 | 2028-04-06 |

Under MTD you keep digital records in compatible software and send **quarterly updates** plus a final declaration. Most small app sellers won't hit £20k gross for a while; check each year.

## Step 7: VAT (UK side only)

- Register if UK **taxable turnover** passes **£90,000** in a rolling 12 months, or you expect to pass it in the next 30 days.
- Under the threshold you can register voluntarily; rarely worth it for a consumer-facing indie.
- If you sell only through MoRs and stores, those platforms are the supplier to consumers. Whether your sales *to* the MoR count towards UK turnover, and how place-of-supply works for a UK MoR (Paddle is UK-based) vs a foreign one, is a question for an accountant once you get near £90k.
- EU and US consumer tax is handled by the MoR or store. Selling direct, see [[VAT and Sales Tax for Software Sellers]].

## Step 8: Sole trader or limited company?

| | Sole trader | Limited company |
|---|---|---|
| Set-up | Register for Self Assessment | Companies House **£100 online**, usually within 24 h; directors verify identity |
| Liability | Personal | Limited (directors still have duties) |
| Tax | Income Tax + Class 4 NI on profit | **Corporation Tax 19%** to £50k profit, **25%** over £250k, marginal relief between; then salary/dividends taxed personally |
| Admin | One return a year | Annual accounts, confirmation statement, CT600, payroll if salary, separate bank account required |
| Privacy | Name not on a public register | Officers and registered office public |
| Store onboarding | Individual accounts | Company accounts (Microsoft Store company accounts free since May 2026) |
| When | Start here | When profit is steady and your accountant shows the saving beats the admin cost |

**Dividends changed on 2026-04-06 (confirmed 2026-11-28).** If you run a Ltd and pay yourself a small salary plus dividends, the dividend rates are now **10.75%** (ordinary, was 8.75%), **35.75%** (upper, was 33.75%) and **39.35%** (additional, unchanged), with a **£500** dividend allowance. Savings and property income rates rise from 2027-04-06. This narrows the gap between sole trader and Ltd at small profits, so redo the sums with an accountant rather than relying on older blog posts.

Rough comparison at **£20,000 profit**, where a salary from a job already uses your personal allowance and basic band is not exhausted (**unverified sketch, not advice**):

| | Sole trader | Ltd, all profit paid as dividends |
|---|---|---|
| Corporation Tax | — | 19% of £20,000 = £3,800 |
| Personal tax | 26% (20% + 6% Class 4) = £5,200 | (£16,200 − £500 allowance) × 10.75% = £1,688 |
| Total tax | £5,200 | ≈ £5,488 |
| Extra cost | None | Accountant £600–£1,500 a year (**unverified range**), Companies House confirmation statement fee |

At that level the company is usually *worse* once fees are counted. The picture changes with higher profits, profits you leave in the company, or a spouse/co-founder shareholder.

Other triggers for a company: you want to take on a co-founder, sell the product later, or ring-fence liability for something risky (a security product, for example — see [[Selling a Security App]]).

## Step 9: US forms when a US platform pays you

- Steam, itch.io, Epic, Roblox and US MoRs run a **tax interview**. A UK individual normally completes **W-8BEN** to claim UK–US treaty benefits.
- itch.io notes that non-US sellers without a valid tax ID get the default **30%** US withholding. Fill in the interview properly.
- You still report the income to HMRC.

## Other regions (where to look instead)

This note only covers UK residents. The same questions in other places, as a starting point (**not re-checked**, not advice):

| Question | US (federal; states add their own) | EU (varies by country) |
|---|---|---|
| When must I report side income? | Net self-employment earnings of **$400+** → Schedule C and Schedule SE on Form 1040 | Usually from the first euro of business income; many countries require business registration first |
| Main taxes | Income tax + **15.3% self-employment tax** (on 92.35% of net earnings); quarterly estimated payments (Form 1040-ES) if you'll owe $1,000+ | Income tax + social contributions; some countries have simplified regimes (e.g. France's micro-entrepreneur, Germany's Kleinunternehmer VAT rule) |
| Sales tax / VAT | No VAT; state sales tax only where you have nexus ([[US Sales Tax Deep Dive for Selling Direct]]) | Domestic VAT thresholds vary; cross-border digital sales to consumers use OSS ([[VAT and Sales Tax for Software Sellers]]) |
| Company form | Sole proprietor by default; LLC optional ([[Legal and Ops for Indie Software]]) | Sole trader forms (Einzelunternehmen, micro-entrepreneur, eenmanszaak) or a limited company |
| Official source | IRS Self-Employed Individuals Tax Center | Your national tax office; EU VAT rules on the European Commission's taxation site |

## Same questions, three regions (quick map)

This guide is the UK piece. For anyone selling internationally, the three regimes overlap like this (orientation only):

| Situation | UK resident | US resident | EU resident |
|---|---|---|---|
| Income from Steam, MoR, Roblox DevEx, Discord payouts | Trading income in GBP when received | Self-employment income (Schedule C/SE) in USD | Business income under national rules, in EUR or local currency |
| First filing trigger | Gross trading income over £1,000 (from 2027-04-06: £3,000) | Net SE earnings $400+ | Often from the first euro; register the activity |
| Consumer sales tax on your sales through an MoR or store | None for you | None for you | None for you |
| Selling direct (Stripe/PayPal) | UK VAT only above £90,000 UK taxable turnover; EU/other digital VAT from the first sale to consumers there ([[VAT and Sales Tax for Software Sellers]]) | State sales tax once nexus exists ([[US Sales Tax Deep Dive for Selling Direct]]) | Home VAT rules + OSS for other EU consumers |
| US tax forms from US platforms | W-8BEN (treaty claim) | W-9 | W-8BEN (treaty depends on country) |

## Code: rough "set aside" calculator (England, Wales, NI, 2026/27)

Logic run on 2026-12-01 (Python 3.15) for profits of £18,000, £60,000 and £130,000: £1,086 + £326, £11,432 + £2,457, £44,703 + £3,857 income tax + Class 4. Check before use. Python 3.11+. Sole trader with no other income; uses the rates confirmed on 2026-11-28 (personal allowance £12,570, basic rate 20% to £50,270, higher 40% to £125,140, additional 45%; Class 4 NI 6% between £12,570 and £50,270 and 2% above). Ignores Scotland's separate income tax bands, student loans, payments on account, pension contributions and the trading allowance election. Orientation only, not tax advice.

```python
#!/usr/bin/env python3
"""set_aside.py - usage: python set_aside.py 18000   (annual trading profit in GBP)"""
import sys

PA, BASIC_TOP, HIGHER_TOP = 12_570, 50_270, 125_140

def personal_allowance(profit: float) -> float:
    # Allowance tapers by £1 for every £2 over £100,000.
    return max(0.0, PA - max(0.0, profit - 100_000) / 2)

def income_tax(profit: float) -> float:
    pa = personal_allowance(profit)
    taxable = max(0.0, profit - pa)
    basic_band = BASIC_TOP - PA                     # 37,700
    basic = min(taxable, basic_band)
    higher = min(max(0.0, taxable - basic_band), HIGHER_TOP - BASIC_TOP + (PA - pa))
    additional = max(0.0, taxable - basic - higher)
    return basic * 0.20 + higher * 0.40 + additional * 0.45

def class4(profit: float) -> float:
    main = max(0.0, min(profit, BASIC_TOP) - PA) * 0.06
    upper = max(0.0, profit - BASIC_TOP) * 0.02
    return main + upper

profit = float(sys.argv[1])
it, ni = income_tax(profit), class4(profit)
print(f"Profit £{profit:,.0f}: income tax £{it:,.0f}, Class 4 £{ni:,.0f}, "
      f"total £{it + ni:,.0f} ({(it + ni) / profit:.0%} of profit)" if profit else "No profit")
```

If you also have a salary, the personal allowance and bands are used up by it first, so the share of side-business profit you need to set aside is higher (often 26% or 42%). An accountant can give the exact figure.

## Making Tax Digital: what quarterly updates look like

For sellers who cross the MTD threshold (see Step 6):
- Keep digital records of each payout and expense in MTD-compatible software (a spreadsheet plus bridging software can work).
- Send a **quarterly update** for each standard quarter (to 5 July, 5 October, 5 January, 5 April); the deadline is the 7th of the month after each quarter ends (7 August, 7 November, 7 February, 7 May), per HMRC's MTD guidance as remembered (**verify** on GOV.UK).
- Finish the year with a final declaration by 31 January, as with Self Assessment.
- Quarterly updates are summaries, not payments; payment dates stay 31 January and 31 July.

## Step 10: Records to keep

Keep sole-trader records for at least **5 years after the 31 January filing deadline** (**not re-checked**).

| Record | Source |
|---|---|
| Monthly payout statements | Paddle, Polar, Stripe, Steam, Microsoft Partner Center, itch.io, Roblox DevEx |
| Fee breakdowns, refunds, chargebacks | Same |
| Bank statements for the business account | Your bank |
| Receipts for every expense | Email/PDF folder by tax year |
| FX rate used for each USD/EUR payout | Bank statement amount in GBP is simplest |
| Mileage/home-office calculations | Spreadsheet |
| Licence DB export (order IDs) | Your server, to match sales to payouts |

## Code: turn payout CSVs into a GBP income summary

Not run — check before use. Python 3.11+, standard library only. It reads a folder of CSVs you've normalised to `date,source,currency,gross,fees,net,gbp_received` and sums by tax year. Fill `gbp_received` from your bank statement; that's the figure HMRC sees.

```python
# payout_summary.py  — usage: python payout_summary.py ./payouts
import csv
import sys
from collections import defaultdict
from datetime import date
from decimal import Decimal
from pathlib import Path

def tax_year(d: date) -> str:
    # UK tax year runs 6 April to 5 April.
    start = d.year if (d.month, d.day) >= (4, 6) else d.year - 1
    return f"{start}/{str(start + 1)[-2:]}"

def main(folder: str) -> None:
    totals = defaultdict(lambda: defaultdict(Decimal))
    for path in Path(folder).glob("*.csv"):
        with path.open(newline="", encoding="utf-8") as f:
            for row in csv.DictReader(f):
                d = date.fromisoformat(row["date"])
                ty = tax_year(d)
                totals[ty]["gbp_received"] += Decimal(row["gbp_received"] or "0")
                totals[ty][f"rows_{row['source']}"] += 1
    for ty in sorted(totals):
        gbp = totals[ty]["gbp_received"]
        flag = "OVER £1,000 allowance: register for Self Assessment" if gbp > 1000 else "under £1,000"
        print(f"{ty}: £{gbp:,.2f} received  ({flag})")
        for k, v in sorted(totals[ty].items()):
            if k.startswith("rows_"):
                print(f"    {k[5:]}: {v} payouts")

if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else ".")
```

Caveat: the allowance test is on **gross trading income**. If your accountant treats MoR sales as gross (before fees), compare the gross column instead of the net bank figure.

## Worked example

> **Not tax advice.** Figures use the fact-sheet maths for 2026-11-28. £1 = $1.27 is an **assumption**; use the GBP that actually reaches your bank.

**Setup.** Sole trader in England with a full-time job that already uses the personal allowance; basic-rate band not exhausted. Two products, tax year **2026/27** (2026-04-06 to 2027-04-05):

- **Screenshot tray tool** Pro at **£5.99** one-time on your own site through Paddle (price includes 20% UK VAT), and **$6.99** on Steam.
- **Notes app with cloud sync** Pro at **£24.99 a year** through Paddle.

**Per-sale payout.** Paddle's % applies to the checkout total; confirm in your payout report.

| Sale | Sticker | VAT (handled by the MoR) | Fee | You receive |
|---|---|---|---|---|
| Tray tool, UK buyer, own site | £5.99 | £1.00 | Paddle 5% £0.30 + 50¢ ≈ £0.39 = £0.69 | **≈ £4.30** |
| Tray tool, US buyer, Steam (no state tax) | $6.99 | — | Steam 30% $2.10 | **$4.89 ≈ £3.85** |
| Notes app, UK renewal | £24.99 | £4.17 | £1.25 + £0.39 = £1.64 | **≈ £19.18** |

**The year.** 200 tray-tool sales on your site, 150 on Steam, 40 notes-app subscriptions:

| Line | Amount |
|---|---|
| Tray tool own site: 200 × £4.30 | £860 |
| Tray tool Steam: 150 × £3.85 | £577.50 |
| Notes app: 40 × £19.18 | £767.20 |
| **Total received** | **£2,204.70** |
| Costs: code signing ~£95 (Azure Artifact Signing at ~$10/mo, **unverified** price), domain + hosting £120, Steam Direct $100 ≈ £79 | £294 |
| **Profit** | **≈ £1,910.70** |

**Do you register?** Yes. Gross trading income is over £1,000 however your accountant measures it (net payouts alone are £2,204.70), so register for Self Assessment by **2027-10-05** and file and pay by **2028-01-31**. Deduct actual expenses (£294) rather than the £1,000 allowance? No — here the **£1,000 allowance beats £294 of costs**, so claim the allowance instead: taxable profit = £2,204.70 − £1,000 = £1,204.70 (if gross is used, the figure is higher; follow your accountant).

**Tax.** 26% (20% Income Tax + 6% Class 4 NI) × £1,204.70 ≈ **£313**. With actual expenses it would be 26% × £1,910.70 ≈ £497. Payments on account don't start because the bill is under £1,000 (standard rule).

**Set-aside rule.** Move **26–30%** of each payout's profit into a tax pot on the day it lands: about £1.12–£1.29 per £4.30 tray-tool sale, before costs. You'll over-save a little in a year where the allowance wins, which is the safe direction.

**2027/28 check.** From 2027-04-06 the allowance is **£3,000**. The same year's sales (£2,204.70) would then fall under it: no registration needed *for that reason alone* if this is your only trading income and you have no other reason to file.

### Second worked example: a 17-year-old in Wales with Roblox DevEx and a Discord bot

Not tax advice. A sixth-form student earns from a Roblox obby and a small Discord bot in 2026/27:

| Source | Received (GBP) | Notes |
|---|---|---|
| Roblox DevEx (two cash-outs) | £1,450 | USD converted by the payout provider; record the GBP that arrived |
| Discord bot premium via an MoR (website checkout) | £380 | Premium Apps payouts need an eligible adult developer team in many cases (**unverified**); a parent may need to hold accounts — check each platform's terms |
| Expenses | £120 | Hosting for the bot, a share of a new mouse is not allowable unless used wholly for the business |

Steps:
1. **Trading?** Yes: regular selling for profit. Age doesn't matter for income tax; there is no minimum age to be self-employed. A National Insurance number is issued around age 16.
2. **Trading allowance:** gross £1,830 is over £1,000, so register for Self Assessment by **5 October 2027** and file by **31 January 2028**. They can choose actual expenses (£120) or the £1,000 allowance instead — the allowance is better here: £1,830 − £1,000 = **£830** taxable profit.
3. **Tax due:** £830 is inside the £12,570 personal allowance and below the Class 4 threshold, so **£0** income tax and Class 4 NI, but the return is still required.
4. **Platform terms:** DevEx and payment providers have their own age and identity rules. Check them before relying on any account; never borrow another adult's account in breach of terms.
5. **Records:** keep each DevEx statement and MoR payout in a spreadsheet with GBP received.
6. From 2027-04-06 the trading allowance rises to £3,000, so the same income would then not need reporting (if no other trading income).

## Common AI mistakes

| Mistake an AI makes | Correct approach |
|---|---|
| Treating this note as the global rule | It's the UK guide; give US and EU equivalents side by side and send non-UK users to their tax office |
| "Under £1,000 net, no need to register" | The allowance tests **gross** trading income |
| Recording DevEx or Steam income in USD | Record the GBP that arrived in your bank |
| Telling a UK seller to register for VAT at the first sale | Only above £90,000 UK taxable turnover; EU/other digital VAT is solved by an MoR |
| Forgetting MTD thresholds | £50k (2026-04-06), £30k (2027-04-06), £20k (2028-04-06) qualifying income |
| Using Scottish and rest-of-UK income tax bands interchangeably | Scotland has its own bands for non-savings income |
| Recommending a Ltd for small profits | After the 2026 dividend rise it rarely helps at small profits; ask an accountant |

## What great looks like

A UK tax answer is good enough when:
- [ ] It says up front that it's the UK guide and points to US/EU equivalents.
- [ ] It applies the trading allowance to gross income and gives the right registration and filing dates.
- [ ] Income is recorded in GBP when received; foreign platform forms (W-8BEN) are covered.
- [ ] VAT and MTD thresholds are checked against the seller's actual figures.
- [ ] Set-aside figures say which bands and rates were used and the date checked.
- [ ] It recommends an accountant for anything beyond orientation.

## Pitfalls

| Mistake | Fix |
|---|---|
| Waiting for "real money" before keeping records | Start a spreadsheet and receipts folder on day one |
| Thinking the £1,000 is profit | It's gross trading income; £1,200 of sales with £500 of costs still means registering |
| Missing the 5 October registration deadline | Calendar reminder each year; late registration can mean penalties |
| Spending the whole payout | Move 20–30% of profit to a tax pot on the day it lands |
| Forgetting DevEx and Steam are income in GBP | Record the GBP amount that hit your bank |
| Forming a Ltd "for tax savings" on £3k profit | Admin and accountant fees usually cost more than any saving at that level |
| Believing paid "EIN" or "company formation" sites are required | Companies House direct is £100; a US EIN is free from the IRS |
| Not completing US tax interviews | 30% withholding at source |
| Assuming payment providers accept under-18s | Most require the account holder to be 18+ (**unverified per provider**); a parent/guardian may need to hold the account |

## Checklist

- [ ] Separate bank account for app income
- [ ] Spreadsheet: date, source, gross, fees, net, GBP received
- [ ] Receipts folder per tax year
- [ ] Tax pot (20–30% of profit)
- [ ] Self Assessment registered by 5 October if gross trading income > £1,000 (> £3,000 from 2027/28)
- [ ] US tax interviews done on Steam / itch.io / Roblox / MoR (W-8BEN)
- [ ] ICO data protection fee checked ([[Legal and Ops for Indie Software]])
- [ ] Annual check: MTD threshold, VAT turnover, whether a Ltd makes sense

## Quick reference

| Item | Figure |
|---|---|
| Trading allowance | £1,000 (2026/27); **£3,000 from 2027-04-06** |
| Self Assessment registration | By 5 October after the tax year |
| Online return + payment | 31 January after the tax year |
| VAT registration threshold | £90,000 rolling 12 months |
| MTD for Income Tax | > £50k from 2026-04; > £30k from 2027-04; > £20k from 2028-04 |
| Companies House registration | £100 online |
| Corporation Tax | 19% (≤ £50k) to 25% (> £250k) |
| Roblox DevEx | $0.0038 per earned Robux, min 30,000 R$ |
| Personal allowance / basic band / higher band (2026/27) | £12,570 / to £50,270 / to £125,140, frozen to 2030/31 (confirmed 2026-11-28) |
| Class 4 NI | 6% (£12,570–£50,270), 2% above (confirmed 2026-11-28) |
| Dividend rates from 2026-04-06 | 10.75% / 35.75% / 39.35%, £500 allowance (confirmed 2026-11-28) |
| Late filing | £100; +£10/day after 3 months (max £900); 5% or £300 at 6 and 12 months (confirmed 2026-11-28) |
| Late payment | 5% of unpaid tax at 30 days, 6 months, 12 months (confirmed 2026-11-28) |
| Simple set-aside (basic-rate, allowance already used) | 26% of profit, round up to 30% |

## FAQ

**Do I have to register before my first sale?**
No. A sole trader can start selling and keep records. You only have to register for Self Assessment by 5 October after the tax year in which gross trading income first passes £1,000 (£3,000 from 2027-04-06).

**Is the £1,000 measured on what Paddle pays me or on the sticker price?**
On gross trading income. With an MoR the MoR is legally the seller, so many accountants use the payout before fees or the payout itself; agree the method with yours and use it every year. See [[Payment Providers Compared - Fees Table]] for what each platform deducts.

**If you're employed, does the job's tax code cover side income from an app?**
No. PAYE covers the salary only. Because the salary already uses the personal allowance, app profit is taxed from the first pound at 20% plus 6% Class 4 NI — about **26%**.

**Do I charge VAT on a £5.99 app?**
Not as a UK seller under the £90,000 threshold. If you sell through an MoR, the MoR charges and pays VAT in every country. Selling direct through plain Stripe to EU consumers is different — read [[VAT and Sales Tax for Software Sellers]].

**How do I report Steam income that arrives in dollars?**
Record the GBP amount that lands in your bank on the day it arrives and keep the Steam statement showing the USD figure. Also complete the Steam tax interview (W-8BEN) so the US doesn't withhold 30%.

**When should I switch to a limited company?**
Not on small profits. After the 2026-04-06 dividend rate rise (10.75%), a Ltd paying out £20,000 of profit pays about the same tax as a sole trader before accountant fees. Ask an accountant once profit is steady and well above that.

**What happens if I miss the 31 January deadline?**
An automatic **£100** penalty, then £10 a day after three months (up to £900), then 5% of the tax or £300 at six and twelve months. Late *payment* adds 5% of unpaid tax at 30 days, six months and twelve months, plus interest.

**Once I'm registered, do I have to file every year?**
Yes, while HMRC sends you a notice to file. If income drops under the allowance or you stop trading, tell HMRC you've stopped being self-employed so it stops issuing returns (**unverified** process detail — check the GOV.UK "stop being self-employed" page).

**Does Making Tax Digital apply to me?**
Only when qualifying income (gross self-employment plus property) is over £50k (from 2026-04-06), £30k (from 2027-04-06) or £20k (from 2028-04-06). A couple of small apps won't hit that for a while; check each spring.
**Is Discord bot income treated differently from app sales?**
No. Premium Apps payouts or MoR payouts for a bot are trading income in GBP when received, like any other sale. See [[Discord Bot Monetisation and Growth]] for the business side.

**I'm under 18. Do I still need to file?**
Yes, if gross trading income is over the trading allowance. There's no minimum age for income tax. Platform terms may restrict who can hold payout accounts; check them.

## Unverified / changes fast

- Income Tax bands, NI rates, payments-on-account rules, penalty amounts, record-retention period, cash-basis default and home-working flat rates were **not re-checked** on 2026-11-27. **Update 2026-11-28:** Income Tax bands, Class 4 NI rates, the threshold freeze to 2030/31, dividend rates and Self Assessment penalty amounts are now **confirmed** (see Sources). Still not re-checked: the payments-on-account trigger (standard rule), record-retention period, cash-basis default, home-working flat rates, paper-return date.
- How UK VAT applies to your supplies *to* an MoR once you are near the £90k threshold.
- Exact ICO fee tiers. **Update 2026-11-28:** confirmed as £52 (tier 1), £78 (tier 2), £3,763 (tier 3) — see [[Legal and Ops for Indie Software]].
- Provider age requirements for account holders.
- The Ltd vs sole trader comparison at £20,000 profit and accountant fee range are a sketch.
- MTD quarterly update deadlines (7th of the month after each quarter) are from HMRC guidance as remembered; verify on GOV.UK.
- Age and identity rules for DevEx and Discord Premium Apps payouts.
- The set-aside calculator ignores Scottish bands, student loans and payments on account.

## Real-world references

- [[Official Documentation Directory]] — where the GOV.UK, HMRC and Companies House pages sit alongside platform docs.
- [[Platform Policies and Guidelines Directory]] — Steam, Microsoft Store and Roblox payout and tax-interview rules.
- [[Blogs, Newsletters and Communities]] — indie founder communities where UK sellers compare accountant and MoR set-ups.
- https://www.gov.uk/self-assessment-tax-returns/penalties — late filing and late payment penalties.
- https://www.gov.uk/government/publications/maintaining-income-tax-and-equivalent-national-insurance-contributions-thresholds-until-5-april-2031 — threshold freeze.
- https://www.gov.uk/government/publications/income-tax-changes-to-tax-rates-for-property-savings-and-dividend-income — dividend rate rise.
- https://www.gov.uk/government/publications/income-tax-increasing-the-trading-allowance/increasing-the-trading-allowance — £3,000 allowance from 2027-04-06.

## Sources

- https://www.gov.uk/government/publications/income-tax-increasing-the-trading-allowance/increasing-the-trading-allowance — £1,000 → £3,000 from 2027-04-06, reporting threshold to £3,000 (checked 2026-11).
- https://www.gov.uk/register-for-self-assessment/self-employed — registration and 5 October deadline (2026-11, earlier pass).
- https://www.gov.uk/set-up-sole-trader — sole trader set-up (2026-11, earlier pass).
- https://www.gov.uk/guidance/check-if-youre-eligible-for-making-tax-digital-for-income-tax — MTD dates and thresholds (2026-11, earlier pass).
- https://www.gov.uk/vat-registration/when-to-register — £90k threshold (2026-11, earlier pass).
- https://www.gov.uk/limited-company-formation/register-your-company — £100, ID verification (2026-11, earlier pass).
- https://www.gov.uk/corporation-tax-rates — 19%/25% (2026-11, earlier pass).
- https://www.litrg.org.uk/working/self-employment/trading-allowance — how the allowance works (search result, 2026-11).
- https://itch.io/docs/creators/payments — 30% default withholding without tax ID (2026-11, earlier pass).
- https://create.roblox.com/docs/production/monetization/developer-exchange — DevEx rate (search summary, 2026-11).
- https://www.gov.uk/government/publications/maintaining-income-tax-and-equivalent-national-insurance-contributions-thresholds-until-5-april-2031 — 2026/27 bands, Class 4 NI, freeze to 5 April 2031 (published 2025-11-26; checked 2026-11-28).
- https://www.gov.uk/government/publications/income-tax-changes-to-tax-rates-for-property-savings-and-dividend-income — dividend rates 10.75% / 35.75% / 39.35% from 2026-04-06 (checked 2026-11-28).
- https://www.gov.uk/self-assessment-tax-returns/penalties — £100, £10/day to £900, 5%/£300; late payment 5% at 30 days, 6 and 12 months (checked 2026-11-28).

## Related

- [[Selling Apps MOC]]
- [[Getting Paid - Payouts, Currency, Platform Tax Forms and Reporting]] — payouts, W-8BEN, 1099-K, DAC7/UK platform reporting and FX
- [[VAT and Sales Tax for Software Sellers]]
- [[Legal and Ops for Indie Software]]
- [[Payment Providers Compared - Fees Table]]
- [[Selling Games and Roblox Items vs Selling Apps]]
- [[Launch Plan Template]]
- [[Discord Bot Monetisation and Growth]]
- [[Selling Games and Roblox Items vs Selling Apps]]
