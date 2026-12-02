---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-28
tags: [app-building, selling, tax]
source: claude-chat
cssclasses: [sec-selling]
type: guide
summary: "Who owes VAT, GST and US sales tax when a developer in the UK, the US or the EU sells software downloads worldwide: merchant of record vs processor, home-country basics for each region, EU OSS (non-Union from the first sale, Union above €10,000), customer-location evidence, B2B reverse charge, US economic nexus, Stripe Tax plans, and code for tax-inclusive Stripe Checkout."
use-when: ["deciding whether an MoR is worth its fee", "selling direct with Stripe and needing to handle EU VAT", "working out if US sales tax applies", "setting tax-inclusive prices for UK/EU buyers", "explaining digital-services VAT to an accountant"]
stack: [stripe, paddle, polar, hmrc, eu-oss]
level: intermediate
---

# VAT and Sales Tax for Software Sellers

> **Not legal or tax advice.** Rules change often. Check HMRC, the IRS, the relevant EU tax office or an accountant before you rely on any of this.

> [!summary] TL;DR
> - A £5 utility sold to someone in Germany is a taxable **cross-border digital supply**. Who deals with it depends on **who the seller of record is**.
> - **Use an MoR** (Paddle, Polar, Stripe Managed Payments, Gumroad, Creem, Dodo, FastSpring) or a **store** (Steam, Microsoft Store with Microsoft commerce, Mac App Store, itch.io collected mode) and consumer VAT/sales tax is theirs. Your own tax becomes income tax on payouts.
> - **Selling direct** (Stripe/PayPal) to EU consumers from **outside the EU** (UK, US…): register for **non-Union OSS** in one EU country (HMRC still calls it "Non-Union VAT MOSS") or in every EU country — **from the first sale**, no threshold. **EU-based** sellers use **Union OSS** once cross-border consumer sales pass **€10,000** a year.
> - **Home registration:** a UK seller registers for UK VAT over **£90,000** taxable turnover; EU domestic thresholds vary by country; the US has no VAT. Sellers outside the UK owe UK VAT on digital sales to UK consumers **from the first sale**.
> - **US sales tax** for direct sellers depends on per-state **economic nexus** and whether the state taxes downloaded software; tracking it is the strongest reason to use an MoR.
> - Stripe Tax (0.5% no-code or 40p API; Complete from £70/month) calculates and can file, but **you stay the seller and stay liable**.

## Use this note when

- You're deciding between an MoR and selling direct.
- You're about to sell direct through Stripe and need to know what to register for.
- You need to show tax-inclusive prices correctly.

Read instead:
- Fees per provider → [[Payment Providers Compared - Fees Table]] and [[Where to Sell Desktop Software]].
- Income tax on your payouts → your own country's rules (UK guide: [[UK Tax and Business Basics for Selling Software]]; US and EU business forms: [[Legal and Ops for Indie Software]]).
- Business registration, consumer law → [[Legal and Ops for Indie Software]].

## Merchant of record (MoR) vs payment processor

| | MoR (Paddle, Polar, Gumroad, FastSpring, Creem, Dodo, Stripe Managed Payments) | Processor (Stripe direct, PayPal) |
|---|---|---|
| Legal seller to the customer | The MoR | You |
| Calculates, collects, files and remits VAT/sales tax | The MoR | You (Stripe Tax and similar tools help) |
| Billing support and chargebacks | Mostly the MoR | You |
| Your paperwork | One payout statement from the MoR (in effect you sell to the MoR) | Many customer invoices |
| Cost | About 2.5–5 points above processing | Processing only, plus your time or an accountant |

- Paddle describes its MoR role as working out the right VAT/sales tax rate, tracking deadlines, keeping records, and filing returns and payments.
- Gumroad says it has been MoR for all sales since 2025-01-01, handling sales tax collection and remittance worldwide.
- Stripe Managed Payments says it handles sales tax, VAT and GST in **80+ countries**. Where it doesn't cover a country, **you stay responsible**, but you can use Stripe Tax to calculate for those sales at no extra charge.
- In some places Stripe MP still has to remit the original tax on a refunded sale, so your balance goes down by that tax amount.
- Creem's docs say its platform fee covers card processing, currency conversion and taxes.
- **Lemon Squeezy is closing (confirmed 2026-11-28):** no new sign-ups since 2026-11-16 and payments stop on 2027-03-31. Stripe Managed Payments is the official migration path; licence keys and affiliates don't move across automatically (third-party guides). Don't start a new product on it; see [[Payment Providers Compared - Fees Table]].

## Decision flow

1. Selling only through **Steam** and/or the **Microsoft Store using Microsoft commerce** (or Mac App Store, Roblox)? The store is the seller, and its tax is handled.
2. Selling on your own site through an **MoR**? Consumer VAT and US sales tax are the MoR's job. Your own tax is just income tax on what it pays you, plus home VAT on your own turnover if you ever register (UK or EU sellers).
3. Selling **direct (Stripe/PayPal)** to EU consumers? From outside the EU you must register for the **non-Union OSS scheme** in one EU country, or register in every EU country you sell to, **from the first sale** (HMRC's page gives no threshold for UK sellers). From inside the EU, you charge your own country's VAT until cross-border sales pass €10,000 a year, then the buyer's country's VAT through **Union OSS**.
3a. Selling **direct** to UK consumers from **outside the UK** (US or EU seller)? UK VAT registration applies from the first sale; the £90,000 threshold is only for UK-established businesses.
4. Selling direct to **US** buyers? Watch economic nexus state by state (below). This is the main reason to use an MoR.
5. Selling to **businesses** with a VAT number? B2B rules differ (reverse charge, below).
6. Selling to **Australia, Canada, Norway, Switzerland, Japan, India…** direct? Each has its own digital-services registration rules and thresholds (**not researched**). An MoR covers them.

## Home-country basics by region

Read the subsection for where **you** are established; the buyer rules (EU OSS, UK digital services, US nexus) apply on top.

### UK seller basics

- **UK VAT threshold: £90,000** of taxable turnover in a rolling 12 months, or expected in the next 30 days. Below that, UK VAT registration is optional.
- **Software downloads and updates count as "electronically supplied services"** when delivery is automated (a download after clicking buy, or an automated email). A file you email by hand does not count. GOV.UK lists "supplies of software and software updates" explicitly.
- **Place of supply is where the consumer normally lives.** A UK expat living in Spain pays Spanish VAT.
- **Platforms change who accounts for VAT.** If a platform is named as seller, or sets the general terms, authorises the charge, or handles delivery/download, HMRC treats the platform as the supplier. To keep *you* responsible, the platform has to fail those conditions (for example by naming you as the supplier). A business that only processes payments is not a platform.
- If you're the seller, you need evidence of where the customer is: billing address, IP address, bank details, SIM country code, landline location or other commercially relevant information. **Micro and small businesses using a payment provider** can instead rely on a billing address with country (or a phone number with country code) plus the provider's 2-letter country code. If they match, that's enough; if not, you must resolve it with the customer.
- **If you're under £90k and not UK VAT-registered,** UK sales made through an MoR still have UK VAT charged by the MoR, because the MoR is the supplier. That's separate from your own registration.

### EU seller basics (orientation; check your national tax office)

- **Home VAT:** each country sets its own registration threshold for domestic supplies (some have a small-business exemption, such as Germany's *Kleinunternehmer* rule; others have none for certain activities). Since 2025 an EU-wide SME scheme lets small businesses use exemptions in other member states too, subject to an EU turnover cap (**not re-checked**).
- **Digital sales to consumers in other EU countries:** below **€10,000** of such sales a year (EU-wide total), you may charge your own country's VAT; above it, you charge each buyer's country's rate and declare it through **Union OSS** in your home country.
- **B2B** to businesses in other EU countries with a valid VIES number: reverse charge, and the sale goes on your recapitulative statement (EC Sales List).
- **Outside the EU:** UK consumers → UK VAT from the first sale (or use an MoR); US buyers → state sales tax only via economic nexus ([[US Sales Tax Deep Dive for Selling Direct]]).

### US seller basics

- **No VAT at home.** Your home state may tax downloaded software or SaaS, and you have nexus there from the first sale; other states only once you pass their economic-nexus thresholds ([[US Sales Tax Deep Dive for Selling Direct]]).
- **EU consumers:** non-Union OSS from the first sale, exactly as for a UK seller above (no threshold for non-EU sellers).
- **UK consumers:** UK VAT registration from the first sale for digital services (no threshold for non-UK businesses).
- **Other countries** (Australia, Canada, Norway, Switzerland, Japan…) have their own digital-services rules. An MoR covers all of this, which is why most US indie sellers use one for worldwide sales.

### Rest of the world (if you sell direct)

Many countries tax digital services sold to their consumers by foreign sellers. An MoR or store handles all of these; selling direct, you may need to register. Figures below are from memory and **unverified** — check each tax authority before relying on them.

| Country | Rule for foreign sellers of digital services to consumers (as remembered) |
|---|---|
| Australia | GST registration once Australian sales pass A$75,000 a year |
| Canada | Simplified GST/HST registration once Canadian consumer sales pass C$30,000 in 12 months; some provinces add their own rules |
| Norway | VOEC scheme once sales pass NOK 50,000 |
| Switzerland | VAT registration once worldwide turnover passes CHF 100,000 and you make any Swiss consumer sale |
| Japan | Consumption tax on cross-border digital services; platform rules for app stores from 2025-04 |
| India | GST on online information services (OIDAR) with no threshold for foreign suppliers |

This list is why most solo sellers use an MoR for worldwide consumer sales.

### Who is the seller for games, Roblox, Discord and mobile

| Channel | Seller of record | Your VAT/sales-tax job on those sales |
|---|---|---|
| Steam, Epic (Epic payments), Microsoft Store commerce, App Store, Google Play | The store | None; your income is the payout |
| Epic with your own in-game payments | You (or your MoR) | Full VAT/sales-tax duties unless you use an MoR |
| Roblox | Roblox sells Robux to players | None; DevEx is your income |
| Discord Premium Apps | Discord (confirm in its monetisation terms) | None for those sales |
| Discord bot or SaaS website via MoR | The MoR | None |
| Discord bot or SaaS website via Stripe direct | You | Everything in this note |

### Coming changes worth tracking (EU)

The EU's **VAT in the Digital Age (ViDA)** package, adopted in 2025, phases in mandatory e-invoicing for cross-border B2B, wider single-registration through OSS, and platform rules for some sectors over 2028–2035 (dates and scope from memory, **unverified**). For a solo software seller using an MoR, little changes; selling direct to EU businesses, plan for e-invoicing.

## EU non-Union OSS (only if you sell direct)

Orientation only; check the EU and the chosen member state's guidance.

| Item | What happens |
|---|---|
| Who | A business not established in the EU (a UK or US sole trader, for example) selling e-services to EU consumers. EU-established sellers use Union OSS instead |
| Where you register | One EU member state of your choice (people often pick Ireland for English-language admin) |
| Threshold | None for non-EU sellers |
| Rates | Each customer's country rate (e.g. Germany 19%, France 20%, Ireland 23%, Hungary 27% — **rates not re-checked**) |
| Returns | Quarterly OSS return listing sales by country, paid in euros (**deadlines not re-checked**; commonly the end of the month after the quarter) |
| Records | Detailed per-sale records kept for 10 years (**not re-checked**) |
| Nil returns | Usually still required each quarter once registered |

Realistically, a solo dev selling £5–30 apps does not want to file this every quarter. That's the 3–5 points an MoR charges.

## B2B sales and the reverse charge

- When a **business** customer in the EU gives a valid VAT number, cross-border B2B e-services are usually **reverse-charged**: you don't charge VAT, the customer accounts for it. Validate numbers with the EU's VIES service.
- MoR checkouts usually have a "buying as a business" field that removes VAT when a valid number is entered.
- UK B2B rules after Brexit differ again; ask an accountant if you sell team licences to UK companies while VAT-registered. US B2B sales may be exempt from sales tax with a resale or exemption certificate from the buyer.
- Quotes, POs, invoices and the full B2B VAT table: [[Selling to Businesses]].

## US sales tax

| Concept | Meaning |
|---|---|
| **Economic nexus** | Since *South Dakota v. Wayfair* (2018), states can require remote sellers to collect once sales into the state pass a threshold. Many states use **$100,000** of sales, some with a **200 transactions** alternative; several states have dropped the transaction count (**state list not researched**) |
| **Taxability** | Each state decides whether downloaded software, SaaS and digital goods are taxable; many tax some forms, many don't (**not researched per state**) |
| **Marketplace facilitators** | Steam, app stores and MoRs collect on your behalf in states with marketplace-facilitator laws |
| **Product tax codes** | Stripe uses codes like `txcd_10202000` (downloadable software, personal use) and `txcd_10202003` (business use); the code drives the state treatment |
| **Registration** | Only once you have nexus in a state; then you file there on its schedule |

For a solo dev selling direct (from any country), US sales will rarely reach $100k in any one state early on, but **you must monitor it**, and some states' rules are stricter. An MoR removes the problem. Thresholds, the states that still count 200 transactions, and per-state taxability: [[US Sales Tax Deep Dive for Selling Direct]].

**Two changes confirmed on 2026-11-28:**

| Change | Detail | Why it matters to you |
|---|---|---|
| **California and Colorado tax software from 2027-01-01** | California (SB 122, signed 2026-06-30) and Colorado (HB 26-1223, which repeals the downloaded-software exemption) start taxing **SaaS and electronically delivered prewritten software**. Custom software stays exempt; Colorado keeps an exemption for negotiated licences. Confirmed by Crowe, Plante Moran, CLA and PwC; agency guidance still pending | California is usually the biggest US state for any consumer app. Once you have nexus there, a $6.99 utility download becomes taxable. MoRs and Steam will start collecting automatically |
| **The 200-transaction test is disappearing** | States that dropped it include Alaska (ARSSTC, 2025-01-01), Utah (2025-07-01), Illinois (2026-01-01), Kentucky (2026-08-01), plus earlier California, Colorado, Indiana, Iowa, Louisiana, Maine, Massachusetts, North Carolina, North Dakota, South Dakota, Washington, Wisconsin, Wyoming. About 15 jurisdictions still use "$100k **or** 200 transactions"; Connecticut and New York require **both** | Cheap apps hit 200 transactions long before $100k. Fewer states counting transactions makes direct selling a little safer for a £5.99 app |

## Stripe Tax (if you sell direct)

| Plan | Price (UK page) | What it does |
|---|---|---|
| Tax Basic, no-code (Checkout, Billing, Invoicing, Payment Links) | **0.5% per transaction** where registered | Monitoring, calculation (700+ product types), collection in 100+ countries |
| Tax Basic, API | **40p per transaction** (10 calculation calls included, 4p each after) | Same |
| Tax Complete | From **£70/month** (tiers £70 / £340 / £800 / £1,200, 1-year contract; 2/4/6/10 registrations a year; 4/12/20/32 filings a year) | Adds registrations and automatic filing in Canada, EU non-Union OSS and the US; partners for 90+ other countries at partner prices |

Rough comparison for a UK seller: Stripe direct (1.5–3.15% + 20p) + Stripe Tax 0.5% + your filing time, against Paddle's 5% + 50¢ all-in. A US seller compares 2.9% + 30¢ domestic (more for international cards) plus the same filing work; an EU seller compares its local Stripe rates. Worked numbers are in [[Where to Sell Desktop Software]]. The MoR wins on small, frequent, global sales; selling direct wins at volume with mostly domestic buyers.

## Code: tax-inclusive Stripe Checkout with Stripe Tax

Not run — check before use. C# with the `Stripe.net` NuGet package, server side only (never put the secret key in the desktop app). The price must be created with `tax_behavior = inclusive` so UK/EU buyers see one all-in price.

```csharp
// CheckoutEndpoint.cs — ASP.NET Core minimal API fragment
using Stripe;
using Stripe.Checkout;

StripeConfiguration.ApiKey = Environment.GetEnvironmentVariable("STRIPE_SECRET_KEY"); // e.g. sk_live_YOUR_KEY

app.MapPost("/checkout", async (string source) =>
{
    var options = new SessionCreateOptions
    {
        Mode = "payment",
        LineItems = new List<SessionLineItemOptions>
        {
            // price_YOUR_PRICE_ID was created with TaxBehavior = "inclusive"
            // and a product tax code such as txcd_10202000 (downloadable software, personal use).
            new() { Price = "price_YOUR_PRICE_ID", Quantity = 1 },
        },
        AutomaticTax = new SessionAutomaticTaxOptions { Enabled = true },
        BillingAddressCollection = "required",          // gives location evidence #1
        TaxIdCollection = new SessionTaxIdCollectionOptions { Enabled = true }, // B2B reverse charge
        ClientReferenceId = source,                     // attribution (utm_source)
        Metadata = new Dictionary<string, string> { ["product"] = "cliphistory-pro" },
        SuccessUrl = "https://example.com/thanks?session_id={CHECKOUT_SESSION_ID}",
        CancelUrl = "https://example.com/pricing",
    };
    var session = await new SessionService().CreateAsync(options);
    return Results.Redirect(session.Url);
});
```

And the "two matching pieces of evidence" check a small direct seller might log per sale:

Not run — check before use.

```csharp
public static class LocationEvidence
{
    // billingCountry: ISO 3166-1 alpha-2 from the billing address
    // cardCountry:    ISO country of the card issuer, from the payment provider
    // ipCountry:      from a GeoIP lookup at checkout (optional third piece)
    public static (bool ok, string? country) Resolve(string? billingCountry, string? cardCountry, string? ipCountry)
    {
        var votes = new[] { billingCountry, cardCountry, ipCountry }
            .Where(c => !string.IsNullOrWhiteSpace(c))
            .Select(c => c!.ToUpperInvariant())
            .GroupBy(c => c)
            .OrderByDescending(g => g.Count())
            .ToList();
        if (votes.Count == 0) return (false, null);
        var top = votes[0];
        return top.Count() >= 2 ? (true, top.Key) : (false, null); // need 2 non-contradictory pieces
    }
}
```

If `ok` is false, the GOV.UK guidance says to resolve the discrepancy with the customer before deciding the place of supply. Log all three values with the order.

### Code: VAT split and location-evidence check (direct sellers)

Not run — check before use. Python 3.11+. Splits a tax-inclusive price into net and VAT, and checks that two independent pieces of location evidence agree (the EU and UK both accept two non-contradictory pieces; UK micro businesses using a payment provider may rely on billing country plus the provider's country code). Rates are examples; load current rates from a maintained source.

```python
#!/usr/bin/env python3
"""vat_tools.py"""
from decimal import Decimal, ROUND_HALF_UP

RATES = {"GB": Decimal("0.20"), "DE": Decimal("0.19"), "FR": Decimal("0.20"),
         "IE": Decimal("0.23"), "NL": Decimal("0.21"), "HU": Decimal("0.27")}  # examples; verify each January

def split_inclusive(gross: Decimal, country: str) -> tuple[Decimal, Decimal]:
    rate = RATES[country]
    net = (gross / (1 + rate)).quantize(Decimal("0.01"), ROUND_HALF_UP)
    return net, gross - net

def location_ok(billing_country: str | None, card_country: str | None,
                ip_country: str | None) -> tuple[bool, str | None]:
    """Return (ok, country). Needs two agreeing pieces of evidence."""
    pieces = [c.upper() for c in (billing_country, card_country, ip_country) if c]
    for c in set(pieces):
        if pieces.count(c) >= 2:
            return True, c
    return False, None

if __name__ == "__main__":
    print(split_inclusive(Decimal("6.99"), "DE"))          # (Decimal('5.87'), Decimal('1.12'))
    print(location_ok("DE", "DE", "NL"))                    # (True, 'DE')
    print(location_ok("DE", "FR", None))                    # (False, None) -> ask the customer
```

If evidence conflicts, ask the customer or block the sale until resolved. Keep the evidence for 10 years for EU OSS (and as required by HMRC for UK records).

## Records to keep (from day one)

| Record | Why |
|---|---|
| MoR / Steam / Store payout statements (monthly PDFs or CSVs) | Your income evidence for Self Assessment or company accounts |
| MoR fee breakdowns | Allowable cost, or the gap between gross and net |
| Expenses: code signing, hosting, domain, Steam fee, software, a share of hardware | Deductions |
| FX rates on payout days | USD payouts converted to GBP |
| For direct sales: two pieces of customer-location evidence per sale, VAT/OSS returns | HMRC/OSS requirements |
| For B2B: customer VAT numbers and VIES validation result | Reverse-charge evidence |

## Practical rules for a solo dev

1. Start with an MoR, and you avoid EU first-sale VAT registration entirely.
2. Show **tax-inclusive prices** to UK/EU buyers and tax-exclusive prices to US buyers (MoR checkouts usually localise). Stripe MP adds tax on top by default unless you set prices as `inclusive` or change "Include tax in prices".
3. MoR fees are often **calculated on the tax-inclusive total** (Polar and Stripe MP both say so), so your effective rate on the net price is a bit higher than the headline.
4. Keep MoR payout statements. Your income (as a UK sole trader, US sole proprietor or EU sole trader) is what the MoR pays you; ask an accountant about gross vs net treatment.
5. Steam and the Microsoft Store (when using Microsoft commerce) handle consumer tax as the seller.
6. If you ever sell direct, decide the **OSS member state** and set up records *before* the first EU sale.

## Worked example

> **Not tax advice.** Uses the Stripe UK and Paddle fees confirmed 2026-11-28. £1 = $1.27 is an **assumption**. Paddle's % applies to the checkout total; confirm in your payout report. Rounded to the penny.

**Setup.** This example uses a UK sole trader, **not UK VAT-registered** (turnover well under £90,000); the differences for US and EU sellers follow the tables. The question: sell a clipboard-history tray tool (£5.99) and a notes app with sync (£24.99 a year) through **Paddle**, or **direct with Stripe + Stripe Tax** (no-code, 0.5%) and file EU non-Union OSS yourself?

**Tray tool, £5.99 tax-inclusive price**

| Buyer | Paddle (MoR) | Stripe direct + Stripe Tax |
|---|---|---|
| UK consumer | VAT £1.00 (MoR's VAT) → fee £0.30 + £0.39 → **≈ £4.30** | You don't charge UK VAT (not registered). Fee 1.5% £0.09 + 20p, Tax 0.5% £0.03 → **≈ £5.67** |
| German consumer (19% VAT) | VAT £0.96 → fee £0.69 → **≈ £4.34** | VAT via OSS £0.96. Fee 2.5% £0.15 + 20p, Tax £0.03 → **≈ £4.65** |
| US consumer, $6.99 ≈ £5.50 | No state tax (MoR collects where due) → fee 5% $0.35 + $0.50 ≈ £0.67 → **≈ £4.83** | International 3.15% + 2% FX ≈ £0.28 + 20p, Tax £0.03 → **≈ £4.99** (you watch nexus yourself) |

**Notes app, £24.99 a year, French consumer (20% VAT)**

| | Paddle | Stripe direct + Billing 0.7% + Tax 0.5% |
|---|---|---|
| VAT | £4.17 (Paddle remits) | £4.17 (you remit via OSS) |
| Fees | 5% £1.25 + £0.39 = £1.64 | 2.5% £0.62 + 20p + Billing £0.17 + Tax £0.12 = £1.11 |
| **You keep per renewal** | **≈ £19.18** | **≈ £19.71** |

**What this shows.**
- The biggest gap is the **UK buyer**: an unregistered seller going direct keeps the £1.00 that would be VAT under an MoR (the MoR is a VAT-registered supplier and must charge it). That's real money on a £5.99 app — but it ends the day you register for UK VAT.
- For EU and US buyers the gap is only about **15p–55p a sale**. In exchange you file a quarterly OSS return (nil returns too), keep two pieces of location evidence per sale for years, answer chargebacks yourself (Stripe UK charges **£20** per dispute, plus **£20** more if you counter it, refunded if you win), and from **2027-01-01** watch California and Colorado taxability.
- Rule of thumb: under a few hundred EU sales a quarter, the OSS admin costs more than it saves. Start with an MoR; revisit at volume.

**If you're a US seller instead:** the UK-buyer row flips — you owe UK VAT from the first sale direct (no £90k threshold for you), so the "keep the £1.00" advantage disappears; EU buyers are the same non-Union OSS case; US buyers may owe your home state's sales tax from the first sale. **If you're an EU seller:** your home-country buyers pay your VAT either way; other EU buyers pay your home VAT until €10,000 of cross-border sales, then their own via Union OSS; UK buyers need UK VAT registration from the first sale.

**Tax set-aside.** Whatever route, VAT/OSS and sales-tax money is *not yours* — park it until the return is paid. Then set aside income tax on the remaining profit where you live: about **26–30%** for a UK basic-rate sole trader (Income Tax and Class 4 NI; [[UK Tax and Business Basics for Selling Software]]), roughly 25–30% for a US sole proprietor, or your EU country's rates.

### Second worked example: a Netherlands-based developer selling a SaaS direct

A sole trader in the Netherlands sells a SaaS at **€9/month incl. VAT** through Stripe direct (no MoR). Not tax advice; Dutch figures must be checked with the Belastingdienst.

| Buyer | Rule | What they do |
|---|---|---|
| Dutch consumer | Dutch VAT (21%) | Charge 21%, report in the Dutch return (unless using the Dutch small-business scheme, whose threshold and conditions should be checked) |
| German/French consumer | Below €10,000 a year of cross-border EU consumer sales: may charge Dutch VAT; above it: buyer's country rate via **Union OSS** | Track the EU-wide total monthly; once crossed, switch to destination rates |
| EU business with valid VIES number | Reverse charge; no VAT on the invoice; report on the EC Sales List | Validate VAT number at checkout (Stripe Tax can collect it) |
| UK consumer | UK VAT from the first sale (no threshold for non-UK businesses) | Register with HMRC or stop selling direct to UK consumers |
| US buyer | US sales tax only with state nexus | Monitor thresholds ([[US Sales Tax Deep Dive for Selling Direct]]) |
| Other countries | Local digital-services rules | See "Rest of the world" above |

Year-one numbers: 140 subscribers, 45% Dutch, 40% other EU, 10% UK, 5% US. Cross-border EU consumer sales ≈ 56 × €9 × 12 ≈ €6,048 → under €10,000 in year one, so Dutch VAT on all EU consumer sales is allowed; year two growth would cross it. The UK subscribers force a UK VAT registration from the first sale. **Decision:** moving to an MoR (≈ 5% + 50¢ a charge, ≈ €0.95 on €9) removes UK registration, OSS tracking and evidence rules; the developer then has only Dutch income tax on payouts.

## Common AI mistakes

| Mistake an AI makes | Correct approach |
|---|---|
| "Under £90k you don't need to think about VAT" | That's UK registration only; selling direct to EU/UK consumers from abroad has no threshold |
| Telling MoR sellers to register for OSS | The MoR is the supplier; no OSS for those sales |
| Applying the €10,000 EU threshold to non-EU sellers | It only applies to EU-established sellers |
| Charging VAT to EU businesses with valid VAT numbers | Reverse charge for B2B cross-border; validate the number |
| Using IP alone as location evidence | Two agreeing pieces (or the UK micro-business rule) |
| Showing US-style ex-tax prices to UK/EU consumers | Tax-inclusive prices for consumers |
| Ignoring platform-as-seller rules | Stores, Roblox and Discord Premium Apps are generally the seller for their own sales |

## What great looks like

A VAT/sales-tax answer is good enough when:
- [ ] It identifies the seller of record per channel first.
- [ ] It covers the seller's home country and the buyer countries side by side (UK, EU, US at minimum).
- [ ] It states thresholds with dates and sources, noting which apply only to residents.
- [ ] Direct sellers get a registration list, evidence rules and a records plan; MoR sellers are told what they don't need to do.
- [ ] It ends with "verify with the tax authority or an accountant".

## Pitfalls

| Mistake | Fix |
|---|---|
| "I'm under £90k so I don't need to think about VAT" | The £90k is UK registration only; EU digital VAT for non-EU direct sellers has no threshold |
| "I'm in the US, so VAT doesn't apply to me" | Selling direct, you owe EU and UK VAT on consumer sales from the first sale; use an MoR or register |
| "I'm in the EU, so OSS is only for big sellers" | Above €10,000 a year of cross-border consumer sales you must charge the buyer's country's VAT |
| Adding UK VAT while not VAT-registered | Don't; only registered businesses charge VAT (an MoR charges its own) |
| Showing ex-VAT prices to UK/EU consumers | UK/EU consumers expect tax-inclusive prices (US consumers expect tax added at checkout) |
| Thinking Stripe Tax makes Stripe the seller | It doesn't; only Managed Payments does |
| Wrong Stripe product tax code | It changes US taxability; pick deliberately |
| Emailing files by hand and calling it a digital service | Manual delivery isn't an electronically supplied service (different rules) |
| Not keeping location evidence on direct sales | Log billing country, card country and IP country per order |
| Trusting a fee-comparison blog for tax claims | Read the MoR's own terms on what taxes they cover |

## Checklist

- [ ] Channel decided: MoR/store (tax handled) or direct (you file)
- [ ] Prices set tax-inclusive for UK/EU and tax-exclusive for US
- [ ] If direct: OSS member state chosen and registered before first EU sale
- [ ] If direct: location evidence logged per order
- [ ] If direct: US nexus monitoring (sales per state) in a spreadsheet
- [ ] B2B: VAT number field and VIES check
- [ ] Payout statements filed monthly
- [ ] Accountant check once home turnover approaches your registration threshold (UK £90k; EU national thresholds; €10,000 cross-border for EU sellers)
- [ ] If direct to US buyers: California and Colorado software taxability from 2027-01-01 noted in the nexus spreadsheet
- [ ] Not building on Lemon Squeezy (closes 2027-03-31)

## FAQ

**I'm a small UK seller under £90,000. Do I need to charge VAT at all?**
Not UK VAT. But if you sell **direct** to EU consumers you owe their country's VAT from the first sale and must register for non-Union OSS (or in each country). Through an MoR or store, you charge nothing yourself.

**I'm a US seller. Does VAT affect me?**
Only if you sell direct to UK or EU consumers: then UK VAT and EU non-Union OSS apply from the first sale. Through an MoR or store, no.

**I'm in the EU. When do I charge other countries' VAT?**
Once your cross-border consumer sales in the EU pass €10,000 in a year; below that, your own country's VAT applies. Through an MoR or store, the MoR handles it.

**Why does Paddle charge my UK buyers VAT when I'm not registered?**
Because Paddle is the seller and it is VAT-registered. The VAT belongs to the MoR's supply, not to yours. See the Worked example above for what that costs you on a £5.99 sale.

**Is Stripe Tax enough to make me compliant?**
It calculates and collects, and Tax Complete can file in some places, but you are still the seller and still liable. Only Stripe Managed Payments makes Stripe the seller of record.

**Which EU country should I register OSS in?**
Any one member state; many English-speaking sellers choose Ireland for the language. You then file one quarterly return covering all EU consumer sales, including nil returns.

**A business wants to buy 10 seats of the notes app with a VAT number. What changes?**
For EU businesses with a valid VIES-checked number the reverse charge usually applies: no VAT on the invoice, the customer accounts for it. Details and invoice wording are in [[Selling to Businesses]].

**Does the California change mean I must register there on 2027-01-01?**
Only if you have economic nexus in California (its threshold is **$500,000** of sales, **unverified** this pass) and sell direct. Through an MoR or Steam, they collect. The change matters mostly because it widens what is taxable once you do have nexus — see [[US Sales Tax Deep Dive for Selling Direct]].

**Should I show prices with or without VAT?**
UK and EU consumers expect tax-inclusive prices. Businesses expect ex-VAT prices. MoR checkouts and Stripe's `tax_behavior = inclusive` handle the consumer side; see [[Localising the Store Page and Pricing]] for regional price points.

**What do I do with the VAT money between sale and return?**
Keep it in a separate account. It was never your income. Only the remainder after fees counts towards income tax.
**Do I charge VAT on Discord bot premium sold through Discord?**
No; Discord is the seller for Premium Apps purchases (confirm in its current terms). On your own website, the MoR or you (if direct) handles it.

**Does Roblox income involve VAT for me?**
Not on players' purchases: Roblox sells Robux. Your DevEx payout is income. A VAT-registered UK or EU creator should ask an accountant how to treat DevEx payments in their VAT return.

## Unverified / changes fast

- US per-state thresholds, which states dropped the 200-transaction test, and per-state taxability of downloaded software and SaaS (search budget ran out this pass). **Update 2026-11-28:** the list of states that dropped the 200-transaction test and the California/Colorado 2027-01-01 software change are now confirmed by several advisory firms (see the US sales tax section and Sources); agency guidance for CA/CO is still pending, and other per-state taxability details remain unverified.
- EU VAT rates per country, OSS return deadlines and record-keeping periods.
- Other countries' digital-services rules (Australia, Canada, Norway, Switzerland, Japan, India).
- Treatment of supplies *to* a UK-based MoR (Paddle) once you're UK VAT-registered.
- California's $500,000 economic nexus threshold (from knowledge, not re-checked).
- Rest-of-world digital-services thresholds (Australia, Canada, Norway, Switzerland, Japan, India) are from memory, not checked on 2026-12-01.
- ViDA phase-in dates and scope.
- Dutch small-business scheme threshold in the second worked example.

## Real-world references

- [[Platform Policies and Guidelines Directory]] — store and MoR terms that say who is seller of record.
- [[Official Documentation Directory]] — Stripe Tax, Paddle and HMRC documentation links.
- [[Blogs, Newsletters and Communities]] — indie seller threads comparing MoR vs direct Stripe.
- https://www.gov.uk/guidance/the-vat-rules-if-you-supply-digital-services-to-private-consumers — HMRC digital services rules.
- https://stripe.com/gb/pricing — UK card and dispute fees.
- https://www.paddle.com/pricing — MoR fee.
- https://www.crowe.com/insights/tax-news-highlights/california-colorado-tax-software-and-saas-in-2027 — California/Colorado 2027 change.
- https://www.avalara.com/us/en/blog/2025/06/states-eliminating-economic-nexus-transaction-thresholds — states dropping the 200-transaction test.

## Sources

- https://www.gov.uk/vat-registration/when-to-register — £90k threshold (2026-11, earlier pass)
- https://www.gov.uk/guidance/the-vat-rules-if-you-supply-digital-services-to-private-consumers — software is an e-service; Non-Union VAT MOSS or per-country registration; evidence rules; small-business 2-piece rule; platform rules (checked 2026-11)
- https://www.paddle.com/pricing
- https://gumroad.com/pricing — MoR since 2025-01-01 (checked 2026-11)
- https://polar.sh/docs/merchant-of-record/fees — fees on tax-inclusive total (checked 2026-11)
- https://support.stripe.com/questions/managed-payments-pricing
- https://docs.stripe.com/payments/managed-payments/how-it-works
- https://docs.stripe.com/payments/managed-payments/eligibility
- https://docs.stripe.com/payments/managed-payments/set-up
- https://stripe.com/tax/pricing — Tax Basic and Complete prices and inclusions (checked 2026-11)
- https://stripe.com/gb/pricing
- https://creem.io/pricing — fee covers processing, FX and taxes (2026-11)
- https://itch.io/docs/creators/faq
- https://itch.io/docs/creators/payments
- https://www.crowe.com/insights/tax-news-highlights/california-colorado-tax-software-and-saas-in-2027 — CA SB 122 and CO HB 26-1223, SaaS/downloaded software taxable from 2027-01-01 (checked 2026-11-28; also reported by Plante Moran, CLA, PwC)
- https://www.avalara.com/us/en/blog/2025/06/states-eliminating-economic-nexus-transaction-thresholds — states dropping the 200-transaction test (checked 2026-11-28, with Taxually 2026-10 count of ~15 remaining)
- https://www.lemonsqueezy.com/blog/2026-update — no new sign-ups from 2026-11-16, payments end 2027-03-31 (checked 2026-11-28)
- https://stripe.com/gb/pricing — UK cards 1.5% + 20p, EEA 2.5% + 20p, international 3.15% + 20p, +2% FX, disputes £20 + £20 countered, Billing 0.7% (checked 2026-11-28)

## Related

- [[Selling Apps MOC]]
- [[Payment Providers Compared - Fees Table]]
- [[UK Tax and Business Basics for Selling Software]]
- [[Where to Sell Desktop Software]]
- [[Legal and Ops for Indie Software]]
- [[GDPR and Data Protection for Small Apps]]
- [[Discord Bot Monetisation and Growth]]
- [[Selling Games and Roblox Items vs Selling Apps]]
