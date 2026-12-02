---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, selling, affiliates]
source: claude-chat
cssclasses: [sec-selling]
type: guide
summary: "Working with YouTubers, TikTokers, streamers, curators and bloggers without paid-review sleaze: free keys, tracked discount codes, affiliate revenue share on net receipts, tooling by provider, Steam keys and Curator Connect, US FTC, UK ASA/CMA, EU and platform disclosure rules, a one-page agreement, fraud controls and a commission calculator."
use-when: ["sending free keys to creators", "setting up per-creator discount codes", "offering an affiliate commission", "choosing affiliate software for Paddle, Polar or Stripe", "writing a creator agreement", "working out commission on a cheap product"]
stack: [paddle, polar, stripe, gumroad, steam, youtube, tiktok]
level: beginner
verified: 2026-11-28
---

# Affiliate and Creator Partnerships

> [!summary] TL;DR
> - Start with **free keys, no strings** for small and medium channels (1k–100k subscribers); add a **personal discount code** once a creator posts.
> - Pay commission on **your net receipts** (after VAT and MoR fees), not the gross price — at £5.99 a 30% gross commission leaves you ~£1.70.
> - **One discount code per creator in your MoR** is the portable attribution method; affiliate platforms (Tolt, Partnero, Rewardful) depend on your provider. Lemon Squeezy affiliates close with it on **2027-03-31**; Stripe Managed Payments has no affiliate features.
> - **Disclosure is the creator's legal duty**: FTC (free product = material connection, disclose in the video itself), YouTube paid-promotion box, TikTok content disclosure. Never ask for a "positive" review.
> - Watch for fake "journalists" asking for keys and codes leaking to coupon sites.

## Use this note when

- You're about to contact creators before or after launch.
- You want to pay people per sale.
- You need to check disclosure rules.

Read instead:
- Outreach email and short-form scripts → [[Marketing a PC Utility]].
- Building the creator list pre-launch → [[Building an Audience Before Launch]].
- Tracking which channel sold → [[Analytics and Metrics for a Paid Desktop App]].
- Creator-economy apps (if you're building tools *for* creators) → [[Gaming Companion and Creator Economy Teardowns]].

How a solo developer can work with YouTubers, TikTokers, streamers and bloggers without paid-review sleaze: free keys, tracked codes, and simple revenue share. Outreach templates are in [[Marketing a PC Utility]]; pre-launch creator lists are in [[Building an Audience Before Launch]].

## Three models

| Model | What the creator gets | What you get | Best for |
|---|---|---|---|
| **Free key, no strings** | A Pro licence | A chance of a mention | Launch; small/medium channels |
| **Tracked discount code** | A key + a personal code (e.g. `ALEX15`) for their audience | Attribution; buyers get a discount | Settings/tools channels with engaged viewers |
| **Affiliate revenue share** | % of each sale through their link/code | Pay only for results | Creators who post repeatedly about PC tools; blogs/"best tools" lists |

A sponsored video (a flat fee for a dedicated segment) is a fourth model. At a £5.99 price it rarely pays back, and it isn't covered here.

## Maths before you offer a percentage

The figures below are illustrations, not market rates; affiliate rates weren't researched.
- Price £5.99 / $6.99 / €6.99. Through Paddle you keep **≈ £4.30** from a UK buyer (VAT £1.00, Paddle 5% £0.30 + 50¢ ≈ £0.39), **≈ $6.14** from a US buyer (no VAT) and **≈ €5.06** from a German buyer (19% VAT). The tables below and the worked example use the UK figure, the most cautious of the three ([[Where to Sell Desktop Software]]).
- A **30% commission on the gross** (£1.80) would leave you about £1.70, with the discount code cutting it further. Offer commission on **your net receipts**, or keep the code discount small.
- At £30 (productivity tool) you keep about £22–23 net, so a 20–30% share of net is easy to afford.

## Tooling by channel

| Channel | Affiliate support | Notes |
|---|---|---|
| **Gumroad** | Built-in affiliate programme | Details (who sets the %, cookie length) not captured: the page needs a login. *Unverified* |
| **Paddle Billing** | Not built in. Third-party tools: **Tolt** and **Partnero** say they support Paddle Billing; **Rewardful's** own docs say it supports **Paddle Classic only** | Vendor claims; check before you commit |
| **Polar** | *Not researched* | Use discount codes per creator as a fallback |
| **Stripe MP** | *Not researched* | Discount codes / promotion codes per creator; `metadata` for attribution |
| **Lemon Squeezy** | Affiliate programmes **close 31 Mar 2027** and don't migrate (per third-party migration guides) | Move affiliates separately |
| **Steam** | No affiliate programme found. Use **Steam keys** for creators (limited, with rules) | Keys must not give a better deal than Steam itself; giveaways over 100 keys need Valve's OK; fake "journalists" ask for keys, so send them in small batches |
| **Microsoft Store** | Promo codes exist for Store-commerce apps | If you use your own commerce, it's your MoR's codes |

The simplest setup that works everywhere is **one discount code per creator in your MoR** plus a spreadsheet. Pay affiliates monthly by bank transfer or PayPal once they're over a threshold you set (e.g. £20).

### Code: create one discount code per creator (Paddle Billing API)

Not run — check before use. TypeScript on Node 20+ (built-in `fetch`). Field names follow Paddle Billing's `POST /discounts` as documented in 2025; confirm against the current API reference. The API key comes from an environment variable; use the sandbox base URL while testing.

```ts
// create-creator-codes.ts  -  npx tsx create-creator-codes.ts creators.csv
import { readFileSync } from "node:fs";

const API = process.env.PADDLE_API_BASE ?? "https://sandbox-api.paddle.com";
const KEY = process.env.PADDLE_API_KEY;                    // never hard-code
if (!KEY) throw new Error("Set PADDLE_API_KEY");

type Creator = { handle: string; percent: number; expires: string }; // expires: ISO date

function parse(path: string): Creator[] {
  return readFileSync(path, "utf8").trim().split("\n").slice(1).map((line) => {
    const [handle, percent, expires] = line.split(",").map((s) => s.trim());
    return { handle, percent: Number(percent), expires };
  });
}

async function createCode(c: Creator) {
  const code = c.handle.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 12) + c.percent;
  const res = await fetch(`${API}/discounts`, {
    method: "POST",
    headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      description: `Creator code for ${c.handle}`,
      type: "percentage",
      amount: String(c.percent),          // "10" = 10%
      enabled_for_checkout: true,
      code,
      recur: false,                       // first payment only for subscriptions
      usage_limit: 500,                   // caps damage if the code leaks
      expires_at: new Date(c.expires).toISOString(),
      custom_data: { creator: c.handle },
    }),
  });
  if (!res.ok) throw new Error(`${c.handle}: ${res.status} ${await res.text()}`);
  console.log(`${c.handle}\t${code}`);
}

for (const c of parse(process.argv[2])) await createCode(c);
```

Same idea on other providers: Stripe uses Coupons plus Promotion Codes; Polar and other MoRs have discount APIs or dashboard codes (check each provider's docs).

## Steam keys and Curator Connect

- **Steam keys** let you give Steam copies to creators; tag each batch by channel so activations show where they went.
- **Curator Connect** (a Steamworks feature) sends a copy to Steam curators and creators directly through Steam instead of loose keys (**details not re-checked**), which avoids keys being resold.
- Key-request services that vet creators exist (pricing not researched); they reduce the fake-journalist problem.
- Steam rules: keys must not give a better deal than Steam itself; giveaways of 100+ keys need Valve's OK; new developers wait 3 weeks after creating an AppID before requesting keys.

## Commission maths at different prices

Net = what you receive after VAT and MoR fees (from [[Where to Sell Desktop Software]], UK buyer, Paddle-like fees; US buyers leave roughly 10–15% more net because no VAT comes out).

| Price (inc. VAT) | Your net | 20% of net | 30% of net | 30% of gross (avoid) | You keep after 30% of gross |
|---|---|---|---|---|---|
| £5.99 | ~£4.30 | £0.86 | £1.29 | £1.80 | ~£2.50 |
| £15 | ~£11.38 | £2.28 | £3.41 | £4.50 | ~£6.88 |
| £30 | ~£23.13 | £4.63 | £6.94 | £9.00 | ~£14.13 |

(At £5.99 the net is about £4.99 ex-VAT minus ~£0.63 fees.) Add the buyer's discount (say 10%) and low-priced products get thin fast. For a cheap gaming tool, **free keys + code for attribution + small or no commission** usually beats a big percentage.

## Code: monthly commission report from an order export

Not run — check before use. Python 3, standard library. Expects a CSV export with `order_id,date,code,net_gbp,refunded` (build it from your MoR export or licence DB).

```python
# commissions.py — usage: python commissions.py orders.csv 2026-12 0.25 20
import csv
import sys
from collections import defaultdict
from decimal import Decimal

path, month, rate, threshold = sys.argv[1], sys.argv[2], Decimal(sys.argv[3]), Decimal(sys.argv[4])
owed = defaultdict(Decimal)
orders = defaultdict(int)

with open(path, newline="", encoding="utf-8") as f:
    for row in csv.DictReader(f):
        if not row["date"].startswith(month) or not row["code"]:
            continue
        if row["refunded"].strip().lower() in ("1", "true", "yes"):
            continue                       # refunded/charged-back orders earn nothing
        owed[row["code"].upper()] += Decimal(row["net_gbp"]) * rate
        orders[row["code"].upper()] += 1

for code in sorted(owed, key=owed.get, reverse=True):
    amount = owed[code].quantize(Decimal("0.01"))
    status = "PAY" if amount >= threshold else "carry over"
    print(f"{code:12} {orders[code]:4} orders  £{amount:8}  {status}")
```

Pay only after your refund window closes for that month (e.g. pay December commissions at the end of January).

## Fraud and leakage controls

| Risk | Control |
|---|---|
| Codes posted on coupon sites | Small code discount (10%), expiry dates, rotate codes; commission only on the creator's own link if it leaks badly |
| Self-referral (affiliate buys through own link) | Exclude orders whose email/payment matches the affiliate |
| Fake creators asking for keys | Check the channel email matches the channel's "About" page; send in small batches |
| Stolen-card purchases through affiliate links | Pay after the refund/chargeback window |
| Creator misrepresents the product | Agreement clause on honest claims; end the deal |

## Disclosure (non-negotiable)

- **FTC (US):** a free product counts as a material connection. Disclose it with the endorsement, in plain words ("ad", "sponsored", "I got this free"). In video, put it in the video itself (on screen and ideally spoken), not only in the description. In live streams, repeat it.
- **YouTube:** tick the **paid promotion** box. YouTube then shows a disclosure message at the start of the video. Creators and brands are responsible for local legal obligations.
- **TikTok:** turn on the **content disclosure** setting. Branded content is labelled *Paid partnership*; your own brand is *Promotional content*. The label can't be changed after posting.
- **UK:** ASA/CMA guidance expects ads to be obviously identifiable; see "UK detail" below (checked 2026-11-28).
- **EU:** the Unfair Commercial Practices Directive bans hidden advertising, and national regulators (for example in France, Germany and the Netherlands) publish influencer rules; France's 2023 influencer law requires explicit "publicité" labels (*not re-checked*).
- Put disclosure in your agreement, and never ask for a "positive review". Ask for an honest one, or none at all.

### UK detail: ASA/CAP/CMA influencer guide (checked 2026-11-28)

Not legal advice. Read the guide itself, and ask a solicitor if a deal is unusual.

- The ASA, CAP and CMA updated their joint guide in October 2026 (law-firm summary dated 2026-10-23). It now rests on **Part 4 of the DMCC Act 2024** plus the **CAP Code** (rule 2.1: marketing communications must be obviously identifiable), replacing the old CPRs 2008 framework.
- **Labels that work:** `#Ad`, `#Advert`, `#Advertising`, `#Advertisement`, `#AdvertisementFeature`. Put them upfront, before the viewer engages (start of the video, first line of the caption), not at the end.
- **Labels ruled not enough:** "Gifted", "Sponsored", "Spon", "Sp", "aff"/"affiliate" on its own, "Supported by", "Thanks to X". A free Pro key you sent is **payment in kind**: if you have any control over the content, or there's a code or commission, it's an ad and needs a label.
- **Affiliate links and codes** count as ads too. The affiliate rules carried over unchanged in 2026.
- **Platform tools** (YouTube paid promotion, TikTok content disclosure, Instagram "Paid partnership") help, but if the tool isn't obvious enough, add `#Ad` as well. The guide's rule: "If in doubt, label it."
- **Reviews must reflect genuine use.** Fake reviews and undisclosed incentivised reviews are named unfair commercial practices under the DMCC Act.
- **You (the brand) are responsible as well**, not just the creator. The CMA can now fine directly under the DMCC Act (the headline cap is up to 10% of global turnover; how that would apply to a sole trader is **unverified**). Keep a copy of your brief, your disclosure reminder and a screenshot of each post.
- **Ongoing relationships:** disclosure is expected for **12 months** after a paid relationship ends if the creator keeps featuring you (reported in the 2026 summary as unchanged).

Disclosure line to paste into every outreach email:

> If you mention the app, please label it upfront as `#Ad` (or tick the platform's paid-promotion tool and say "I was sent a free licence" in the first few seconds). UK, US, EU and platform rules all require it. You're free to say anything honest, including what you don't like.

## Simple creator agreement (one-pager)

1. **Parties:** you (trading name) and the creator (channel).
2. **What you give:** N Pro keys; personal code `XXXX` giving buyers Y% off; commission Z% of **net receipts** on orders using the code or link, for 12 months.
3. **What they do:** nothing required. If they mention the product, they disclose the relationship as the platform and the law require.
4. **No scripted claims:** they may say anything honest. They must not claim things the product doesn't do (e.g. "undetectable", "boosts FPS" unless it's true).
5. **Payment:** monthly, once over £X / $X / €X, via <method>. Refunded or charged-back orders are deducted.
6. **Term:** either side can end it with 14 days' notice; codes are then deactivated.
7. **Tax:** the creator handles their own taxes.

## Finding creators

- Search YouTube/TikTok for: "<game> best settings", "PC tools for gamers", "Windows apps you need", "best screenshot tool", "Evernote alternative", "best Discord bots".
- Shortlist channels with **1k–100k subscribers** where the comments discuss settings. Note their language, games and upload rate.
- Track in a table: channel, contact, date contacted, key sent, code, posted?, sales.

## Measuring

- Sales by code from the MoR. Steam key activations by batch (tag keys by channel, as Steam recommends).
- Compare each creator's revenue against the keys and commission paid. Drop the ones that don't work and deepen the ones that do (an early-access build, their own preset).

## Partnerships for games, Roblox and Discord bots

| Product | What partnership looks like | Attribution | Rules to watch |
|---|---|---|---|
| Steam game | Keys to creators via Curator Connect or tagged key batches; streamer-friendly music settings | Key batches, UTM reports | Valve key rules; disclosure |
| Roblox experience | YouTube/TikTok creators play the game; creator codes or in-game items for their fans; group collaborations | A custom join link or an in-game code that grants a cosmetic (record who redeemed) | Roblox Terms: no real-money payments for in-game items; no off-platform purchase links; creators must disclose sponsorship; audience may be under 13 — avoid pressure to buy ([[Monetisation Policy, Safety and Age Rules]]) |
| Roblox (selling others' passes) | Sell another creator's pass in your experience and earn a **10%** affiliate fee (the pass creator earns 60%) | Roblox handles it | Only via Roblox APIs |
| Discord bot | Cross-promotion with other bot developers; server owners as partners; bot-list featured slots | `/premium` link with `?ref=` tag; partner codes on your website that track but don't discount below the Premium Apps price (Discord's price-parity rule) | Discord developer policy: no spam, no DM blasts, no incentivised invites that break server rules |
| SaaS / B2B | Agencies and consultants as resellers; integrations partners; review sites | Affiliate tool on your MoR, recurring % for 12 months | B2B disclosure still applies; invoices for commissions ([[Selling to Businesses]]) |
| Mobile app | Creator demos; App Store offer codes / Google Play promo codes | Offer code redemption counts | Store rules on incentives and reviews |

Paying for **reviews or ratings** is banned on every platform and under UK, EU and US consumer law; free keys for honest reviews are fine when disclosed.

## Decision guide

| Situation | Model |
|---|---|
| Pre-launch, small channels | Free key, no strings |
| A creator already posted and their audience bought | Personal discount code + commission on net |
| Blog/"best tools" list owners | Affiliate link with 20–30% of net, 12-month term |
| Big channel asking for a flat sponsorship fee | Only if price × expected conversions pays back; usually not at £5.99 |
| Steam-only gaming tool | Steam keys / Curator Connect; no commission mechanism on Steam |

## Worked example

All figures are illustrations built on the vault's canonical numbers. Paddle's % applies to the checkout total; confirm in your payout report. £1 = $1.27 is an assumption.

### A. Screenshot tray tool, YouTube "PC tools" channel, code `ALEX10` (10% off)

| Step | Number |
|---|---|
| Sticker price (UK, inc. 20% VAT) | £5.99 |
| With the 10% code | £5.39 |
| VAT inside £5.39 (÷ 6) | £0.90, so net £4.49 |
| Paddle 5% of £5.39 + 50¢ (≈ £0.39) | £0.27 + £0.39 = £0.66 |
| **Your net receipt per coded sale** | **≈ £3.83** |
| Commission, 25% of net receipts | £0.96 |
| You keep before tax | £2.87 |
| Set aside for tax (example: 26% for a UK basic-rate sole trader; roughly 25–30% for a US sole proprietor; EU varies) | £0.75 |
| **You keep after tax** | **≈ £2.12** |

Funnel for one video (assumed, not benchmarked): 60,000 views → 0.5% click the link = 300 visits → 35% download the free tier = 105 installs → 8% upgrade within 30 days = **8 coded sales**. Add maybe 4 more from people typing the code later = **12 sales**.

- Your receipts: 12 × £3.83 = **£45.96**. Commission owed: 12 × £0.96 = **£11.52**. That's under a £20 threshold, so it carries over to next month.
- Cost of the free key: nothing in cash. Cost of your time (finding, emailing, tracking): about an hour.
- Compare a flat £150 sponsorship: break-even is 150 ÷ £3.83 ≈ **40 sales** from one video, about 3× what this video did. That's why the TL;DR says flat fees rarely pay back at £5.99.
- On Steam instead: no codes and no commission. A creator key costs you nothing, a Steam sale pays ≈ $4.89 (≈ £3.85) after Valve's 30%, and attribution is by key batch plus Steam's UTM traffic reports (UTM report details **unverified**).

### B. Notes app with sync, "best Evernote alternatives" blog, 30% of first-year net

| Step | Number |
|---|---|
| Pro £24.99/yr, UK buyer: VAT £4.17, Paddle £1.64 (US buyer at $29.99: ≈ $27.99) | net ≈ **£19.18** |
| Commission, 30% of first-year net, no code discount | £5.75 per new subscriber |
| Renewals (assumed: 70% renew in year 2, 70% of those in year 3) | 1 + 0.70 + 0.49 = 2.19 payments |
| 3-year net per subscriber | 2.19 × £19.18 ≈ **£42.00** |
| Commission as a share of 3-year net | £5.75 ÷ £42.00 ≈ **13.7%** |
| Lifetime £59 instead: net ≈ £45.83, 30% | £13.75 commission |

At 20 new subscribers a month from the blog you pay **£115 a month** and gain ≈ £383.60 of first-year net, plus the renewals you keep in full. Paying **30% recurring forever** would make the share of 3-year net 30%, more than double. That can be fine for a high-margin subscription, but decide it on purpose. For B2B (£3 per user per month ex VAT), "20% of the first 12 months" on a 10-seat team is 10 × £3 × 12 × 20% = **£72** per referred company (before MoR fees; ex VAT, since businesses reclaim VAT).

### C. Paying the creators (cash flow and tax)

- December orders → pay at the end of January, after the 14-day refund window and once most chargebacks have landed.
- Creator in your own country: bank transfer, usually no fee. Overseas creator: PayPal or Wise. Pass the transfer fee on, or set the threshold high enough (e.g. £20 / $25 / €25) that the fee is a small share.
- For you, commissions are normally a deductible business expense in every region (UK "wholly and exclusively" rule; US ordinary and necessary business expense on Schedule C; EU national rules). Keep the monthly report and proof of payment. A US seller paying US creators may need to issue Form 1099-NEC above the IRS reporting threshold (check the current amount). Not tax advice; UK detail in [[UK Tax and Business Basics for Selling Software]].
- If **you** earn affiliate money (for example linking a tool you recommend), that's taxable income too, usually counted with your business income. In the UK the £1,000 trading allowance (£3,000 from 2027-04-06) covers all your trades together, not each one. Not tax advice.

### D. Second worked example: a Discord bot partnering with a gaming-community network

A music-and-games Discord bot ($3.99/month per server premium) partners with the owner of a network of 15 gaming servers (total 120,000 members).

| Item | Detail |
|---|---|
| Offer | The partner gets premium free on all 15 servers, plus 25% of net receipts for 12 months on servers that subscribe through their `?ref=netname` link or code `NETNAME` |
| Partner's job | Mention the bot in their announcements (labelled as a partnership), pin a setup guide |
| Attribution | Website premium page reads `ref`, stores it on the checkout as custom data; Discord Premium Apps purchases can't carry a ref, so ask "How did you hear about us?" in `/premium` and give partners a code that works on the web checkout |
| Month one (assumed) | 30 servers subscribe via the link: 30 × $3.99 = $119.70 gross; after MoR fees (5% + 50¢) ≈ $98.72 net; commission 25% = **$24.68** |
| Cost of free premium | 15 servers × $3.99 = $59.85 a month of list price, but near-zero marginal cost if hosting scales well |
| Break-even | Worth it while referred servers keep renewing; review at month 3 |

Tax: commissions you pay are a business expense in the UK, US and EU; a US payer may need a W-9 from a US partner (and Form 1099-NEC above the threshold) or a W-8BEN from a foreign partner. Not tax advice.

## Common AI mistakes

| Mistake an AI makes | Correct approach |
|---|---|
| Recommending 30–50% of gross on a cheap product | Commission on net receipts; small codes at low prices |
| Suggesting "Sponsored" or "Gifted" as enough | UK guide wants `#Ad` upfront; US FTC wants clear disclosure in the content itself |
| Telling creators what to say ("say it's the best") | Ask for honest coverage; never script claims |
| Building an affiliate system on Lemon Squeezy or assuming Stripe MP has one | LS ends 2027-03-31; Stripe MP has no affiliate features (per third-party guides) |
| Roblox creator deals paid in Robux for off-platform promises, or real money for items | Keep money flows within Roblox rules; pay creators for promotion through normal business payments with disclosure |
| Paying commission before refunds settle | Pay a month in arrears |
| Forgetting that free keys count as payment | Treat any gifted product as a material connection |

## What great looks like

An affiliate or creator programme is ready when:
- [ ] Each creator has one code or link, an expiry, and a usage limit.
- [ ] Commission is on net receipts, paid monthly in arrears above a threshold, with refunds deducted.
- [ ] The one-page agreement includes disclosure, honest-claims and termination clauses.
- [ ] Outreach emails include the disclosure line for UK, US and EU rules.
- [ ] A monthly report shows sales and cost per creator; low performers are dropped.
- [ ] Platform-specific rules are checked (Steam keys, Roblox terms, Discord policy, app-store offer codes).

## Pitfalls

| Mistake | Fix |
|---|---|
| Commission on gross at a low price | Commission on net receipts |
| Paying before refunds settle | Pay a month in arrears |
| Asking for a positive review | Ask for an honest one, or none |
| No disclosure reminder | Put it in the email and the agreement |
| Relying on Lemon Squeezy affiliates | They end with LS on 2027-03-31; move to codes or a separate tool |
| Sending 500 keys to anyone who asks | Small batches to verified channels |

## Checklist

- [ ] Creator tracking sheet (channel, contact, date, key, code, posted?, sales)
- [ ] One code per creator in the MoR
- [ ] Agreement template ready (below)
- [ ] Disclosure reminder in every outreach email
- [ ] Monthly commission report and payout date set
- [ ] Steam keys tagged by batch (if on Steam)

## Key takeaways

- Start with free keys and no strings; add a code once a creator posts.
- Pay commission on net receipts, especially at low prices.
- Discount codes per creator are the portable way to attribute sales.
- Disclosure is the creator's legal duty, so remind them kindly.

## FAQ

**Do I have to pay creators at all?**
No. Free keys with no strings are normal for small and medium channels. Commission only makes sense once a creator posts repeatedly or runs a "best tools" list; see the decision guide above, and [[Marketing a PC Utility]] for outreach.

**Is a free key "payment"?**
Yes, in practice everywhere. The UK ASA/CAP/CMA guide treats gifted products as payment in kind; the US FTC treats a free product as a material connection that must be disclosed; EU consumer law treats undisclosed promotion as hidden advertising. If you have any say over the content, or a code or commission is involved, the post is an ad and needs an upfront label (`#Ad`). Not legal advice.

**Can I ask the creator to show the Pro features or call it "the best"?**
You can suggest what to show, but that makes it more clearly an ad, so the label matters even more. Never script claims the app can't back up ("boosts FPS", "undetectable by anti-cheat"). For security products' claim rules, see [[Selling a Security App]].

**What's a sensible commission on a £5.99 app?**
20–25% of net receipts, about £0.77–£0.96 per coded sale. A bigger share or a flat fee eats most of the £3.83 you keep after the code discount. On a £24.99 / $29.99 yearly subscription, 30% of first-year net (£5.75) is affordable.

**How do I track sales without affiliate software?**
Give each creator one discount code in your merchant of record, use UTM-tagged links, and run the monthly export through the script above. [[Analytics and Metrics for a Paid Desktop App]] covers UTMs and first-touch attribution.

**When should I pay out?**
A month in arrears, after the refund window, and only above a threshold such as £20. Deduct refunded and charged-back orders.

**Can I run affiliates on Steam or the Microsoft Store?**
Steam has no affiliate programme; use tagged keys or Curator Connect. On the Microsoft Store with your own commerce, the codes live in your MoR. See [[Where to Sell Desktop Software]].

**What happens to my Lemon Squeezy affiliates?**
They end with Lemon Squeezy (payments stop 2027-03-31) and don't move to Stripe Managed Payments. Recreate them as per-creator codes in your new MoR and email each affiliate their new link. See [[Payment Providers Compared - Fees Table]].

**Do I need a written contract?**
At this size, the one-page agreement above plus the email thread is usually enough. It covers disclosure, honest claims and payment terms. See [[Legal and Ops for Indie Software]]. Not legal advice.
**Can I pay a YouTuber to promote my Roblox game?**
Yes, as normal business advertising paid by you, with the video labelled as an ad. What you can't do is sell in-game items for real money or push players to off-platform purchases. See [[Monetisation Policy, Safety and Age Rules]].

**How do I track partners for a Discord bot sold through Premium Apps?**
Premium Apps purchases don't carry your referral tags. Use partner codes on your website checkout for annual or multi-server plans, and ask "how did you hear about us?" in the `/premium` flow. See [[Discord Bot Monetisation and Growth]].

## Unverified / changes fast

- Gumroad affiliate settings (needs a login).
- Polar, Stripe Managed Payments, Creem and Dodo affiliate support (Stripe MP has none, per third-party migration guides).
- Tolt/Partnero Paddle Billing support (vendor claims); Rewardful Paddle Classic only (its own docs).
- Steam Curator Connect specifics; UK ASA/CMA influencer guidance.
- Commission rates are illustrations, not market rates.
- Funnel percentages in the worked example (link click-through, download, upgrade) are assumptions, not benchmarks.
- How CMA fines under the DMCC Act would apply to a sole trader; the exact publication date of the 2026 ASA/CAP/CMA guide (the summary is dated 2026-10-23).
- Steam UTM traffic report details.
- Paddle Billing `POST /discounts` field names in the code block are from the API docs as remembered; confirm before use.
- Roblox 10% affiliate fee on others' passes sold in your experience (Creator Hub, via search summary 2026-12-01).

## Real-world references

- [[Platform Policies and Guidelines Directory]]: YouTube, TikTok, Steam key and Microsoft Store policy links in one place.
- [[Blogs, Newsletters and Communities]]: where indie devs compare affiliate tools and creator-outreach results.
- [[Talks, Courses and Channels Worth Your Time]]: marketing talks, including creator-outreach postmortems.
- [[Gaming Companion and Creator Economy Teardowns]]: how creator-facing products structure their own partner programmes.
- ASA influencers' guide hub: https://www.asa.org.uk/resource/influencers-guide.html
- ASA advice, recognising ads on social media: https://www.asa.org.uk/advice-online/recognising-ads-social-media.html
- GOV.UK (CMA) social media endorsements guidance for content creators: https://www.gov.uk/government/publications/social-media-endorsements-guide-for-influencers/social-media-endorsements-being-transparent-with-your-followers
- Steamworks keys documentation: https://partner.steamgames.com/doc/features/keys

## Sources

- https://www.ftc.gov/business-guidance/resources/disclosures-101-social-media-influencers
- https://support.google.com/youtube/answer/154235
- https://support.tiktok.com/en/business-and-creator/creator-and-business-accounts/promoting-a-brand-product-or-service
- https://ads.tiktok.com/resources/help/article/about-the-content-disclosure-setting-for-creators
- https://partner.steamgames.com/doc/features/keys
- https://tolt.com/paddle-affiliate-program
- https://help.partnero.com/article/237-integrate-paddle
- https://help.rewardful.com/en/articles/6252551-integrating-rewardful-with-paddle
- https://checkoutpage.com/blog/lemon-squeezy-shutting-down
- https://learn.microsoft.com/en-us/windows/apps/publish/get-started
- https://dodopayments.com/blogs/lemon-squeezy-shutting-down-migrate-to-dodo-payments — affiliates don't migrate; Stripe MP lacks affiliate features (competitor source, 2026-11)
- https://www.lewissilkin.com/insights/2026/10/23/new-influencer-guidance-from-the-asa-cap-and-cma-what-has-changed-and-what-to-d-102o6ar — 2026 guide changes: DMCC Part 4 basis, labels, "Sponsored"/"Gifted" not enough, brand responsibility, 12-month rule (checked 2026-11-28)
- https://www.asa.org.uk/resource/influencers-guide.html — recommended labels; gifted products count as payment (checked 2026-11-28 via search)
- https://developer.paddle.com/api-reference/discounts/create-discount — discount creation fields (not fetched this pass).
- https://create.roblox.com/docs/monetize-experiences — 10% affiliate fee for selling others' passes (search summary, 2026-12-01).

## Related

- [[Selling Apps MOC]]
- [[Marketing a PC Utility]]
- [[Building an Audience Before Launch]]
- [[Analytics and Metrics for a Paid Desktop App]]
- [[Payment Providers Compared - Fees Table]]
- [[Launch Plan Template]]
- [[Discord Bot Monetisation and Growth]]
- [[Monetisation Policy, Safety and Age Rules]]
- [[Selling Games and Roblox Items vs Selling Apps]]
- [[Selling to Businesses]]
