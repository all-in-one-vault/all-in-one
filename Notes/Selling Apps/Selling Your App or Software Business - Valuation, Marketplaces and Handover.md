---
created: 2026-12-01
updated: 2026-12-01
tags: [selling, exit, acquisition, valuation, due-diligence, handover]
source: claude-chat
cssclasses: [sec-selling]
type: guide
summary: "How a solo developer sells a desktop app, SaaS, Discord bot, mobile app or game business: when selling beats maintaining or killing, valuation by SDE and ARR multiples, preparing books and code for due diligence, marketplaces and brokers (Acquire.com, Flippa, brokers; fees conflict between sources), LOI, escrow and asset purchase agreements, transferring stores, payments, keys, domains and customer data, plus capital-gains treatment UK / US / EU side by side and a tested exit calculator."
use-when: ["deciding whether to sell, hand over or shut down a product", "estimating what a small software business is worth", "listing a product on an acquisition marketplace or talking to a broker", "preparing for due diligence", "writing the transfer checklist after a sale is agreed", "estimating net proceeds after fees and tax"]
stack: [acquire, flippa, escrow, app-store, google-play, steam, stripe, paddle, python]
level: intermediate
verified: 2026-12-01
---

# Selling Your App or Software Business - Valuation, Marketplaces and Handover

> Not legal, tax or investment advice. A business sale is a contract with lasting consequences. Use a lawyer for the purchase agreement and an accountant for the tax side in your own country.

> [!summary] TL;DR
> - **Small software businesses sell on a multiple of profit.** For a solo product the usual yardstick is **SDE** (seller's discretionary earnings: revenue minus running costs, before paying yourself). Planning ranges: one-time-sale utilities roughly **1.5–3× SDE**, subscription products roughly **2–4.5× SDE**, higher with growth and low churn, lower when the product depends on you. These are heuristics, not market data.
> - **Buyers pay for transferable, predictable profit.** 12 months of clean books, a product that runs without you, documented code and deploys, and no platform risk raise the price more than another feature does.
> - **Channels:** a direct sale to a competitor or partner (no fee), marketplaces such as Acquire.com and Flippa (fees **conflict between sources**: tiered closing fees of about 4–8% plus listing fees are reported), or a broker for larger deals (often 8–15% on small deals, **unverified**).
> - **Process:** valuation → listing or outreach → NDA → buyer calls → **LOI** → due diligence → **asset purchase agreement** → **escrow** → transfer → paid → transition support.
> - **Tax side by side:** UK — Capital Gains Tax; **Business Asset Disposal Relief at 18%** for qualifying disposals from 2026-04-06 (£1m lifetime limit; a cut to £500k from 2027-04-06 is proposed). US — long-term capital gains 0/15/20% (+3.8% NIIT for some), but parts of an asset sale can be ordinary income. EU — differs by country.
> - **Handover is the hard part:** app-store transfers, payment-provider subscriptions (often **not** portable between accounts), signing keys, code-signing certificates (usually **not** transferable), domains, trademarks and customer personal data (GDPR / UK GDPR) each need their own step.

## Use this note when

- A product makes money but you no longer want to run it.
- Someone emails asking "would you sell?" and you need a number.
- A sale is agreed and you need the transfer checklist.

Read instead:
- Deciding between maintain, hand over for free, open-source or shut down → [[Finishing, Shipping and Killing Projects]] (handover options and sunset notice).
- Metrics a buyer will ask for → [[Analytics and Metrics for a Paid Desktop App]] and [[Product Metrics for Solo Builders]].
- Licensing internals the buyer must take over → [[Licensing and Anti-Piracy]].
- Code and IP ownership (contractors, open-source licences) → [[Open Source, Closed Source and Licences]] and [[Working with Collaborators and Freelancers]].

## 1. Sell, keep, hand over or shut down?

| Situation | Usually best | Why |
|---|---|---|
| Profitable, stable, you are bored or busy | **Sell** | Profit you no longer want is worth 1.5–4× a year's earnings to someone who does |
| Profitable but entirely dependent on you (custom support, your audience) | Keep, or reduce dependence first, then sell | Buyers discount owner-dependent businesses heavily |
| Small revenue (under a few hundred a month), loyal users | Hand over to a community maintainer or open-source it | Sale price would not cover fees and legal costs |
| Platform risk is high (API being shut, store rule change) | Sell early with honest disclosure, or shut down | Value drops when the risk becomes public |
| Declining fast, no fix in sight | Shut down with notice | Hard to sell honestly; see [[Finishing, Shipping and Killing Projects]] |
| Part of a portfolio, takes time from the main bet | Sell or hand over | Frees hours; see [[Running Multiple Products - Portfolio Planning for One Person]] |

A sale only makes sense if **net proceeds after fees, legal costs and tax** beat what you would earn by keeping it for the next two to three years, adjusted for the hours it costs you.

## 2. Valuation

### Measures buyers use

| Measure | Formula | Used for |
|---|---|---|
| **SDE** (seller's discretionary earnings) | Trailing 12 months (TTM) revenue − refunds − running costs (hosting, tools, contractors, ads), before paying the owner | Small businesses run by one person |
| **EBITDA** | Profit before interest, tax, depreciation, amortisation, after a market salary for the owner | Larger businesses with staff |
| **ARR / MRR** | Annual / monthly recurring revenue | SaaS and subscription products, often as a sanity check on SDE |
| **Revenue multiple** | Price ÷ TTM revenue | Fast-growing SaaS; less common at small scale |

### Planning ranges (heuristics)

| Business type | Typical SDE multiple (small deals) | Pushes up | Pushes down |
|---|---|---|---|
| One-time-sale desktop utility | 1.5–3× | Steady sales for 2+ years, low support, good reviews, multiple channels | Sales tied to one launch spike, one channel, owner's audience |
| Subscription SaaS or bot premium tier | 2–4.5× | Low churn (under ~3–4% monthly), growth > 30% a year, many small customers | High churn, one big customer, unclear data rights |
| Mobile app (IAP/subscriptions) | 1.5–3.5× | Organic store traffic, good ratings | Paid-install dependence, store-policy risk |
| Indie game on Steam | Often valued on back-catalogue cash flow, lower multiples | Long tail, DLC, ports | Single-title decline curve |
| Roblox experience | Group/experience transfer deals vary widely (**unverified**) | Stable DAU, diversified passes | Trend-based traffic, policy risk |

These ranges come from public broker and marketplace commentary and are only a starting point. Actual prices depend on the buyer pool at the time.

### Due-diligence red flags that cut the price

- Revenue you cannot prove with platform statements.
- Contractor-written code with no IP assignment.
- Unlicensed assets (fonts, icons, sound) in the product.
- Personal data with no privacy policy or unclear consent.
- A licence system the buyer cannot run (hard-coded to your account or machine).
- Store accounts in your personal name that cannot be transferred.

## 3. Preparing to sell (3–12 months before)

| Area | What to have ready | Notes |
|---|---|---|
| **Books** | 24 months of monthly revenue, refunds, fees and costs per channel, matched to statements | The payout ledger in [[Getting Paid - Payouts, Currency, Platform Tax Forms and Reporting]] gives this |
| **Metrics** | MRR/ARR, churn, conversion, traffic sources, active users | Screenshots plus read-only access during diligence |
| **Code** | Builds from a clean clone with one documented command; dependency list; licence list | `README`, `ARCHITECTURE.md`, `RELEASING.md` per [[Documentation for Solo Products]] |
| **Ops** | Runbooks for deploy, rollback, licence issuing, refunds, support | A buyer must run it without calling you |
| **IP** | Contractor IP assignments; asset licences; trademark registration if any | See [[Working with Collaborators and Freelancers]] |
| **Accounts** | Store and provider accounts that can be transferred (company or transferable account) | Some cannot; plan replacements |
| **Legal** | Privacy policy, EULA, terms, any DPAs with processors | See [[Legal and Ops for Indie Software]] |
| **Owner dependence** | Support macros, automated onboarding, documented decisions | Every hour a week you remove raises the price |

## 4. Where to sell

| Channel | Fit | Fees (sources conflict, check before listing) | Notes |
|---|---|---|---|
| **Direct to a competitor, partner or power user** | Any size; best for niche tools | None, apart from legal and escrow | Often the best price for a small niche product because the buyer has synergy |
| **Acquire.com** | SaaS and software, small to mid deals | Reported as a tiered closing fee (about 6–8%) plus a monthly listing plan in one October 2026 source; others report a flat 4% or a buyer-paid model (**unverified**) | Vetted buyers; NDA and data-room tools |
| **Flippa** | Wide range incl. apps, sites, small SaaS | Listing fee (tens to hundreds of dollars) plus a success fee that scales down with price (sources report 3–15%) (**unverified**) | Larger buyer pool, more noise and scam attempts |
| **Brokers** (e.g. FE International, Empire Flippers and others) | Larger deals | Commission often 8–15% on small deals (**unverified**) | Do the packaging and buyer search; usually have minimum sizes |
| **Community / forums** (indie hacker communities, niche subreddits) | Very small products | None | Low prices; good for handovers to enthusiasts |

Rules:
- Get a written fee schedule before you list. Marketplace fees changed several times in 2025–2026 and secondary sources disagree.
- Never move funds outside the platform's escrow or a reputable escrow service because a buyer asks.
- Share sensitive data (customer lists, code) only after an NDA and an LOI, and only what diligence needs.

## 5. The deal process

```
Prep → Valuation → Listing / outreach → NDA → Buyer calls → LOI (price, structure, exclusivity, timeline)
     → Due diligence (2–6 weeks) → Asset purchase agreement → Escrow funded → Asset transfer
     → Escrow releases funds → Transition support (2–12 weeks) → Earn-out period (if any)
```

| Document | What it fixes | Watch for |
|---|---|---|
| **NDA** | Confidentiality of data you share | Mutual, time-limited, no non-solicit traps |
| **LOI** (letter of intent) | Price, cash vs earn-out, exclusivity period, diligence scope | Exclusivity of 30–45 days is common; longer locks you out of other buyers |
| **Asset purchase agreement (APA)** | Which assets transfer, warranties, indemnities, non-compete, transition support | Cap your liability; limit non-compete to the product category and a sensible period |
| **Escrow agreement** | Buyer funds held until you deliver assets | Use the marketplace's escrow or a licensed escrow provider |
| **IP assignment** | Copyright, trademarks, domains | Make sure you own what you sell (contractor work, assets) |
| **Transition services** | Hours of help after sale | Fix the hours and period; charge for extra |

**Asset sale vs share sale:** most small software deals are **asset sales** (code, domain, accounts, customer contracts). If the business is a company (UK Ltd, US LLC/corporation, EU GmbH/SARL), a **share sale** sells the whole company. Share sales can be simpler for contracts and accounts but carry all historic liabilities to the buyer, so buyers prefer asset sales at small sizes. The structure changes the tax (section 7).

**Earn-outs:** part of the price paid later if targets are met. Use them sparingly: after the sale you do not control the product. Define the metric precisely (net revenue from the payments dashboard, by month) and the reporting you will receive.

## 6. Transfer checklist by asset

| Asset | How it moves | Gotchas |
|---|---|---|
| **Source code** | Transfer the repo (GitHub transfer) or hand over an archive; revoke your access | Remove your personal secrets from history; rotate every key after transfer |
| **Domains** | Registrar account change or transfer with auth code | Email on the domain (support inbox) moves with it; update MX and SPF/DKIM |
| **Apple App Store app** | Apple's app transfer between developer accounts | Conditions apply (e.g. account types, certain capabilities); buyer needs their own account in good standing (**check current rules**) |
| **Google Play app** | Play Console app transfer to another developer account | Buyer pays any registration fee; transfer request reviewed by Google (**check current rules**) |
| **Steam app** | Request through Steamworks partner support | Transfer between partners is handled by Valve; can take time (**unverified** details) |
| **Microsoft Store** | Partner Center app transfer | **Unverified** process for individual accounts |
| **Roblox experience** | Move the experience to the buyer's group or account | Robux balances and DevEx history do not move; check Roblox terms on selling accounts/experiences |
| **Discord bot** | Transfer the application to a developer team, then the team ownership | Bot token must be reset after transfer; Premium Apps SKUs and payouts follow the application owner (**unverified**) |
| **Payment provider (MoR / Stripe)** | Usually the buyer creates a new account | Subscriptions are generally **not** moved between merchant accounts by API; Stripe supports card-data migration between accounts on request; MoRs vary. Plan a customer re-subscribe or migration flow |
| **Licence system** | Hand over signing keys or re-issue | If the buyer gets your Ed25519 private key, old licences keep working; otherwise the app must accept both old and new public keys |
| **Code-signing certificate** | **Not transferable** in practice; issued to you or your company | Buyer gets their own; plan a release that changes publisher name, which may reset SmartScreen reputation |
| **Trademarks** | Assignment filed with the UK IPO / USPTO / EUIPO | Fees and forms differ; record the assignment |
| **Customer data and email list** | Transfer under data-protection rules | UK GDPR / EU GDPR: lawful basis, tell customers, honour opt-outs; US: honour your privacy policy's promises (FTC) and state laws |
| **Social accounts, Discord server** | Change owner | Some platforms forbid selling accounts; transfer ownership, not credentials |
| **Support inbox, docs, analytics** | Re-point or invite buyer, then leave | Export history first |

## 7. Tax on the sale, side by side

| | UK | US | EU |
|---|---|---|---|
| Sole trader / sole proprietor selling assets | Capital Gains Tax on the gain from disposing of business assets; goodwill and IP count | Each asset class is allocated (Form 8594 for both sides); goodwill → capital gain, but some items (e.g. inventory, depreciation recapture, payments for a non-compete or consulting) are ordinary income | Varies; many countries tax business-asset gains as income, sometimes with relief |
| Company owner selling shares | CGT on the shares; BADR may apply | Capital gain on the stock/membership interest (long-term if held > 1 year) | Varies (e.g. partial exemptions for substantial shareholdings in some countries) |
| Relief / rates | **BADR 18%** on qualifying gains from 2026-04-06 (was 14% in 2025/26), £1m lifetime limit; proposed cut to £500k for disposals from 2027-04-06. Without BADR: 18% within the basic band, 24% above | Long-term capital gains 0% / 15% / 20% by income; +3.8% Net Investment Income Tax for some higher earners (often not for active business owners, check) | Examples: Germany has a reduced rate/allowance for business sales by people 55+ (one-time), France has relief for retiring sellers of small businesses (check) |
| When taxed | Disposal date = when the contract completes (earn-outs have special rules) | Year of sale; installment method possible for deferred payments | Varies |
| VAT/sales tax on the sale | Transfer of a going concern (TOGC) can be outside VAT if conditions are met | Usually no sales tax on intangible business assets, check state rules | Transfer of a business as a going concern is often outside VAT (EU VAT Directive arts. 19 and 29 allow it) |

Plan the tax **before** signing the LOI. The split between price for code/goodwill, non-compete and consulting changes how much is capital vs income in the US, and whether BADR qualifies in the UK.

## 8. Code: exit calculator

Run on 2026-12-01 with Python 3.15.0. Standard library only. The multiples and tax rates are deliberately simple placeholders; edit them.

```python
"""Exit calculator: valuation range from SDE or ARR multiples, then net proceeds
after marketplace/broker fees, escrow, and a simplified capital-gains estimate
for a UK, US or EU seller. Python 3.10+, standard library only.
Simplified on purpose. Not tax, legal or investment advice: confirm every rate
with an accountant before signing anything.
"""
from dataclasses import dataclass

@dataclass
class Business:
    name: str
    annual_revenue: float      # trailing twelve months, net of refunds
    annual_costs: float        # hosting, tools, contractors (not your own pay)
    owner_hours_week: float
    is_recurring: bool         # subscriptions / SaaS vs one-time sales
    yoy_growth: float          # 0.20 = +20 % a year
    churn_monthly: float = 0.0 # only for recurring

def multiple_range(b: Business) -> tuple[float, float, str]:
    """Rough, small-deal multiples of SDE (seller's discretionary earnings).
    Ranges are a planning heuristic, not market data."""
    low, high = (2.0, 3.5) if b.is_recurring else (1.5, 2.8)
    if b.yoy_growth >= 0.3: low, high = low + 0.5, high + 1.0
    if b.yoy_growth < 0: low, high = max(0.8, low - 0.7), max(1.2, high - 1.0)
    if b.is_recurring and b.churn_monthly > 0.06: low, high = low - 0.5, high - 0.7
    if b.owner_hours_week > 20: low, high = low - 0.3, high - 0.5
    return max(low, 0.5), max(high, 1.0), "x SDE"

def tax_estimate(gain: float, region: str) -> tuple[float, str]:
    if region == "UK":
        # Sole trader / shareholder qualifying for BADR: 18% for disposals from 2026-04-06,
        # GBP 1m lifetime limit (proposed GBP 500k from 2027-04-06). Ignores annual exempt amount.
        return gain * 0.18, "UK BADR 18% (if qualifying; otherwise 18%/24% CGT)"
    if region == "US":
        # Long-term capital gain 15% + 3.8% NIIT as a middle case; part of an asset
        # sale can be ordinary income (e.g. depreciation recapture, non-compete payments).
        return gain * 0.188, "US LTCG 15% + 3.8% NIIT (middle case; allocation matters)"
    # EU: no single rate; Germany, France, Netherlands etc. differ. Use a placeholder.
    return gain * 0.25, "EU placeholder 25% (check your country)"

def net_proceeds(price: float, region: str, fee_rate: float, fixed_fees: float, cost_basis: float = 0.0):
    fees = price * fee_rate + fixed_fees
    gain = max(price - fees - cost_basis, 0)
    tax, label = tax_estimate(gain, region)
    return fees, tax, price - fees - tax, label

if __name__ == "__main__":
    b = Business("Clipboard tool (one-time + Pro)", annual_revenue=42_000, annual_costs=3_600,
                 owner_hours_week=6, is_recurring=False, yoy_growth=0.12)
    sde = b.annual_revenue - b.annual_costs
    lo, hi, unit = multiple_range(b)
    print(f"{b.name}: SDE {sde:,.0f}; range {lo:.1f}-{hi:.1f} {unit} = {sde*lo:,.0f} - {sde*hi:,.0f}")
    mid = round(sde * (lo + hi) / 2, -3)
    for region, fee_rate, fixed in (("UK", 0.07, 1500), ("US", 0.07, 1500), ("EU", 0.07, 1500)):
        fees, tax, net, label = net_proceeds(mid, region, fee_rate, fixed)
        print(f"  {region}: price {mid:,.0f}, fees {fees:,.0f}, tax {tax:,.0f} [{label}] -> net {net:,.0f}")

    s = Business("Discord bot premium (SaaS-like)", annual_revenue=60_000, annual_costs=9_000,
                 owner_hours_week=12, is_recurring=True, yoy_growth=0.35, churn_monthly=0.045)
    sde = s.annual_revenue - s.annual_costs
    lo, hi, unit = multiple_range(s)
    print(f"{s.name}: SDE {sde:,.0f}; range {lo:.1f}-{hi:.1f} {unit} = {sde*lo:,.0f} - {sde*hi:,.0f}")
```

Actual output:

```text
Clipboard tool (one-time + Pro): SDE 38,400; range 1.5-2.8 x SDE = 57,600 - 107,520
  UK: price 83,000, fees 7,310, tax 13,624 [UK BADR 18% (if qualifying; otherwise 18%/24% CGT)] -> net 62,066
  US: price 83,000, fees 7,310, tax 14,230 [US LTCG 15% + 3.8% NIIT (middle case; allocation matters)] -> net 61,460
  EU: price 83,000, fees 7,310, tax 18,922 [EU placeholder 25% (check your country)] -> net 56,768
Discord bot premium (SaaS-like): SDE 51,000; range 2.5-4.5 x SDE = 127,500 - 229,500
```

The same number (83,000) is used in all three currencies only to compare the effect of fees and tax; it is not a currency conversion. The fixed £/$/€1,500 stands in for legal review and escrow.

## 9. Buyer questions to answer before they ask

Prepare a short data room (a shared folder) with:

1. Monthly P&L for 24 months, per channel, with statements.
2. Traffic and acquisition sources with share of revenue.
3. Customer counts, churn and refunds by month.
4. Tech stack, hosting costs, third-party services and their terms.
5. Time you spend per week, by task.
6. Known bugs, tech debt and the roadmap you would have done next.
7. Legal: privacy policy, EULA, contractor IP assignments, asset licences, trademark filings.
8. Risks: store-policy dependencies, API dependencies (e.g. Discord intents, Roblox rules), competitors.
9. Support volume and saved replies.
10. Why you are selling (honest and short).

## What great looks like

- [ ] SDE and MRR/ARR calculated from statements, not estimates.
- [ ] A valuation range with reasons, and a walk-away price based on net proceeds after fees and tax.
- [ ] Fees for the chosen marketplace or broker confirmed in writing on the day of listing.
- [ ] NDA before data; LOI before code and customer data.
- [ ] Escrow used; no off-platform payments.
- [ ] APA reviewed by a lawyer in your country; liability and non-compete limited.
- [ ] Transfer checklist covering stores, payments, keys, certificates, domains, trademarks and personal data.
- [ ] Tax plan from an accountant before signing (BADR qualification in the UK, allocation in the US, local relief in the EU).
- [ ] Customers told about the new owner in a clear notice; privacy policy updated.
- [ ] Secrets rotated and your access removed after the transfer.

## Worked example 1: a Windows clipboard tool

- TTM revenue £42,000 (Steam, Microsoft Store, Paddle), costs £3,600, owner time 6 hours a week, growth 12% a year.
- SDE £38,400. Heuristic range 1.5–2.8× → £57,600–£107,520. Asking price set at £95,000 to leave room; agreed at £83,000.
- Fees and legal: ~£7,300 (marketplace fee at an assumed 7% plus £1,500 legal and escrow).
- UK sole trader, qualifying for BADR: tax ~£13,600 → **net ~£62,000**. A US seller with a similar deal would net about $61,500 at a 15% + 3.8% middle case; an EU seller depends heavily on country.
- Handover: Steam app transfer requested via partner support; Microsoft Store via Partner Center; Paddle subscriptions none (one-time sales), so the buyer opens their own Paddle account and the website switches checkout links; licence private key handed over under the APA so existing keys keep working; code-signing certificate not transferable, so the buyer's first release is signed with their own certificate and the publisher name change is announced in the changelog.

Comparison with keeping it: £38,400 SDE a year minus ~26% UK tax is ~£28,400 a year. Selling for ~£62,000 net equals about 2.2 years of keeping it, without the 6 hours a week. If the product's sales were flat or falling, that trade is good.

## Worked example 2: a Discord moderation bot with a premium tier

- TTM revenue $60,000 (Discord Premium Apps monthly + yearly plans via an MoR), costs $9,000 (hosting, database, monitoring), 12 hours a week, growth 35% a year, churn 4.5% a month.
- SDE $51,000. Heuristic range 2.5–4.5× → $127,500–$229,500.
- Diligence issues the buyer raises: the bot uses a privileged intent (Message Content) with Discord approval tied to the application; Premium Apps payouts follow the application owner; yearly plans sit in the seller's MoR account.
- Structure agreed: transfer the Discord application to the buyer's developer team; MoR yearly subscribers get an email offering migration to the buyer's checkout at the same price at next renewal; a 20% earn-out on 12-month net revenue retention above 85%.
- Tax: in the US the price allocation (goodwill vs consulting vs non-compete) changes capital vs ordinary income; in the UK an individual selling assets may claim BADR if conditions are met; in the EU, local rules decide.

## Common AI mistakes

| Mistake | Why it is wrong | Fix |
|---|---|---|
| Valuing on revenue like a venture-backed SaaS | Small deals price on SDE | Use SDE multiples; ARR multiples only as a cross-check |
| Quoting one marketplace fee as fact | Fees changed often; sources conflict | Mark as unverified and ask for the current schedule |
| "Just transfer the Stripe subscriptions" | Subscriptions don't move between accounts by API | Plan card-data migration (if supported) or re-subscribe flows |
| Including the code-signing certificate as an asset | Issued to a person or company; not transferable | Buyer gets their own; plan the publisher-name change |
| Forgetting personal data rules | Customer lists are personal data | GDPR / UK GDPR basis, notice, opt-outs; honour US privacy promises |
| Ignoring tax until after signing | Structure and allocation fix the tax | Get advice before the LOI |
| Promising unlimited support after sale | Unpaid open-ended work | Fixed hours and period in the APA |

## FAQ

**Is my small tool even sellable?**
If it makes steady profit and runs without you, yes, even at a few thousand a year. Under that, a handover to a maintainer or open-sourcing may be better.

**Should I tell customers before the sale closes?**
Usually after signing, with the buyer agreeing the wording. Do not mislead them about who runs the product afterwards.

**How long does a sale take?**
Small deals often take 1–3 months from listing to close; diligence alone is usually 2–6 weeks.

**Can I keep using the code in another product?**
Only if the APA says so. Buyers often ask for an exclusive transfer and a non-compete.

**What about my Steam developer account and other games on it?**
You transfer the app, not the whole account. Keep your account for other products.

**What if the buyer doesn't pay the earn-out?**
That is why the metric, reporting and remedies must be written precisely, and why cash at close is safer.

**Do I need a company to sell?**
No. Sole traders and sole proprietors sell assets. A company allows a share sale, which changes tax and liability.

## Pitfalls

- **Under-documenting operations:** buyers walk away or cut the price when only you know how releases work.
- **Long exclusivity:** a 90-day exclusive LOI freezes your options; 30–45 days is typical.
- **Scam buyers:** fake escrow sites, requests for credentials before payment, overpayment refunds. Use the platform's escrow.
- **Handing over credentials instead of transferring ownership:** breaks platform rules and leaves you liable.
- **Leaving secrets in the repo history:** rotate everything after transfer.
- **Forgetting VAT/TOGC conditions:** a UK VAT-registered seller may need to charge VAT unless the sale qualifies as a transfer of a going concern.
- **Under-pricing because of one offer:** get at least two conversations before accepting.

## Unverified / changes fast

- Acquire.com seller fees: one October 2026 source reports 8% / 7% / 6% closing fees by price band plus $25–$100 a month to list; others report a flat 4% or no seller fee (**unverified**, conflicting).
- Flippa fees: listing fees from about $29 upwards and success fees reported from 3% to 15% (**unverified**, conflicting).
- Broker commission ranges (**unverified**).
- App transfer rules for Apple, Google, Steam, Microsoft Store, Roblox and Discord (not re-checked on 2026-12-01).
- UK BADR lifetime limit cut to £500k from 2027-04-06: proposed in the Finance Bill 2026/27, not yet law when checked.
- US NIIT application to active business sales: depends on facts; ask an accountant.
- EU country reliefs named as examples only.

## Real-world references

- [[Finishing, Shipping and Killing Projects]] — handover note and sunset notice.
- [[Indie Desktop App Case Studies]] — how small desktop businesses grow and change hands.
- [[Licensing and Anti-Piracy]] — key handover and dual public keys.
- [[GDPR and Data Protection for Small Apps]] — personal data on transfer.
- GOV.UK "Business Asset Disposal Relief" and "Capital Gains Tax rates"; IRS Form 8594 instructions; Acquire.com and Flippa seller pricing pages.

## Sources

- GOV.UK "Business Asset Disposal Relief: what you'll pay" and HMRC Capital Gains Manual CG63955 — 18% from 2026-04-06, 14% in 2025/26, £1m lifetime limit; checked 2026-12-01 via search summary.
- GOV.UK policy paper "Capital Gains Tax: new Business Asset Disposal Relief lifetime limit" — proposed £500k from 2027-04-06; checked 2026-12-01 via search summary.
- GOV.UK "Capital Gains Tax rates" — 18% / 24%; checked 2026-12-01 via search summary.
- CT Acquisitions "SaaS Business Brokers: 2026 Fees Compared" (October 2026), Investors Club and ExitBid comparisons — Acquire.com fee claims (conflicting); checked 2026-12-01 via search summary.
- Flippa support "Pricing, Escrow Fees, FlippaPay Fees, and Buyer Verification" and third-party guides — Flippa fee structure; checked 2026-12-01 via search summary.

## Related

- [[Selling Apps MOC]]
- [[Getting Paid - Payouts, Currency, Platform Tax Forms and Reporting]]
- [[Finishing, Shipping and Killing Projects]]
- [[Running Multiple Products - Portfolio Planning for One Person]]
- [[Licensing and Anti-Piracy]]
- [[Legal and Ops for Indie Software]]
- [[UK Tax and Business Basics for Selling Software]]
- [[Analytics and Metrics for a Paid Desktop App]]
- [[Post-Launch Updates and Pricing Changes]]
- [[Discord Bot Monetisation and Growth]]
