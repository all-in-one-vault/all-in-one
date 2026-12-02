---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [app-building, selling, b2b, licensing, vat]
source: claude-chat
cssclasses: [sec-selling]
type: guide
summary: "How a solo dev sells a Windows utility or a sync/notes app to companies, with UK, US and EU tax and payment rules side by side: commercial, volume and site licences, quotes, purchase orders, invoices and net-30 terms, B2B VAT and the reverse charge, procurement and security questionnaires, resellers, and which merchants of record can invoice (Paddle manual collection with PO numbers and payment terms)."
use-when: ["a company emails asking for a quote, invoice or purchase-order route", "setting commercial, team, volume or site licence prices", "invoicing a UK, EU or US business and working out VAT or sales tax", "filling in a vendor onboarding or security questionnaire", "choosing an MoR that supports invoices and bank transfer", "adding organisation licences to an Ed25519 licence system"]
stack: [paddle, polar, stripe, hmrc, vies, irs]
level: intermediate
---

# Selling to Businesses

> **Not legal or tax advice.** VAT, contract and late-payment rules change, and your position depends on whether you are VAT-registered and which entity is the seller. Check your tax authority's guidance (HMRC, your EU country's tax office, or your US state's revenue department) or an accountant before you invoice anyone.

> [!summary] TL;DR
> - Business buyers pay **2–4× the personal price**, rarely ask for refunds and renew if you invoice on time. They also want paperwork: a **quote**, a **purchase order (PO)**, an **invoice** with their PO number, and often a **security questionnaire**.
> - The easiest route: keep selling through your **merchant of record (MoR)** and use its invoicing. **Paddle Billing** creates invoices as `collection_mode: "manual"` transactions with a `purchase_order_number` and `payment_terms` (e.g. 30 days), payable by bank transfer or checkout. Paddle is then the seller, so its invoice carries the VAT.
> - If **you** invoice directly, it depends where you are: **UK or EU seller, not VAT-registered** → no VAT on the invoice. **VAT-registered** → your domestic rate to same-country businesses (UK 20%, e.g. Germany 19%); business customers in *other* countries with a valid VAT number are usually reverse-charged (validate EU numbers in **VIES**). **US seller** → no VAT; state sales tax on B2B software depends on the buyer's state and whether they give you an exemption certificate.
> - Offer three licence shapes: **per-seat (named user or device)**, **volume tiers**, and a **site/organisation licence**. Put `licensee`, `seats` and `type` in the signed licence payload.
> - Only invoice above a minimum (say **£250 / $300 / €300**). Below that, send a checkout link. Net-30 is normal; chase on day 31. UK and EU law give statutory late-payment interest on B2B debts; in the US you only get interest your terms state.
> - Prepare a **one-page security and data sheet** once. It answers 80% of procurement forms, and for any app that holds company data it is part of the sale.

## Use this note when

- A company, school, LAN café or esports team asks "can we buy 20 licences and pay by invoice?"
- You are adding a commercial or team tier and need prices, licence fields and checkout options.
- You have received a vendor form, W-8 request or security questionnaire.

Read instead:
- Consumer VAT, OSS and MoR vs processor in general → [[VAT and Sales Tax for Software Sellers]].
- US state sales tax on business sales → [[US Sales Tax Deep Dive for Selling Direct]].
- Personal price points and student/family offers → [[Pricing Models for Desktop Utilities]].
- Licence file design and server → [[Licensing and Anti-Piracy]] and [[Licence Server and Activation Backend]].
- EULA, privacy policy, sole trader vs Ltd → [[Legal and Ops for Indie Software]].

## Who buys, and what they want

| Buyer | Typical product | Size | What they ask for |
|---|---|---|---|
| Gaming café, LAN centre, esports org | Audio switcher, FPS overlay, crosshair tool | 10–100 PCs | Site licence, silent install, no per-user sign-in, offline activation |
| Small office (5–50 staff) | Notes/wiki app with sync, clipboard manager, productivity utility | 5–50 seats | Card checkout or invoice, admin can reassign seats, data-handling answers |
| Community or server owners | Discord bot premium tier | 1–20 servers | Per-server billing, card checkout, no paperwork |
| School or university | Utilities for labs | 20–500 PCs | Education price, PO, invoice to accounts payable, accessibility statement |
| Larger company (procurement team) | Anything | Any | Vendor onboarding, security questionnaire, DPA, insurance, sometimes a reseller |

An app that stores company data (a notes app, a file encryptor, a team wiki) sold to a company is a bigger promise than a personal one: admins expect shared workspaces, seat management, account recovery and an audit trail. Don't sell "Business" until those features exist; sell a **commercial-use licence** of the personal product instead (for security products see [[Selling a Security App]]).

## Licence shapes

| Shape | How it is counted | Good for | Licence payload |
|---|---|---|---|
| **Commercial single** | One person or PC used for work | Freelancers, streamers who earn money | `type: "commercial"`, `seats: 1` |
| **Per-seat, named user** | Each person, any of their PCs (up to N devices) | Notes/sync apps, productivity | `type: "team"`, `seats: 12`, seat list on server |
| **Per-device** | Each machine | Café and lab PCs, gaming tray tools | `type: "team"`, `seats: 40`, activation count = seats |
| **Site licence** | Unlimited PCs at one named site or organisation | LAN centres, schools | `type: "site"`, `seats: null`, `licensee: "Org Ltd"`, `site: "Leeds"` |
| **Floating / concurrent** | Max N in use at once | Rare for utilities; needs online checks | Skip unless asked |

Example volume ladder for a £15 / $19 / €17 personal utility (commercial seat at £30 / $38 / €35). Prices below are in GBP; apply the same percentages to your USD and EUR price lists:

| Seats | Price per seat | Note |
|---|---|---|
| 1–4 | £30 | Checkout link |
| 5–24 | £27 (10% off) | Checkout with quantity, or invoice |
| 25–99 | £24 (20% off) | Invoice option |
| 100+ or site | Quote (start at the price of ~60 seats per site per year, or ~120 seats one-time) | Quote, PO, invoice |

Rules of thumb:
- **Publish prices up to 25 seats.** "Contact us" on everything wastes both sides' time for small orders.
- Site licence prices should be per **site** or per **organisation**, written in the licence text, not "unlimited everything".
- For perpetual licences, sell **maintenance** (updates and support) at 20–25% a year; businesses budget for it. For subscriptions, offer **annual billing only** to businesses (fewer invoices).
- Education: 30–50% off with an official school email or PO from the institution.

### Licence payload for organisations

Extend the payload from [[Licensing and Anti-Piracy]] (fields signed with Ed25519; unchanged verifier):

```json
{
  "v": 2,
  "product": "audioswitch-pro",
  "type": "site",
  "licensee": "Example Gaming Arena Ltd",
  "site": "Leeds, LS1",
  "seats": null,
  "maxActivations": 200,
  "issued": "2026-11-28",
  "maintenanceUntil": "2027-11-28",
  "po": "PO-4471",
  "orderRef": "txn_YOUR_TRANSACTION_ID"
}
```

Deployment needs for businesses (build these before selling site licences):
- **Silent install** (`/S` for NSIS, `/VERYSILENT` for Inno, `msiexec /qn` for MSI) and a way to drop the licence file in `%ProgramData%\YourApp\licence.json` so every user on the PC is covered (see [[Packaging and Installers]]).
- **Offline activation**: café PCs are often reset by a "deep freeze" tool at reboot, so the licence must verify offline from the file, not re-activate each boot.
- Show the licensee name in About ("Licensed to Example Gaming Arena Ltd") — it discourages resharing more than any DRM.

## The paperwork flow

```
Enquiry → Quote (valid 30 days) → Customer PO → Invoice (quotes PO number)
       → Payment (bank transfer or card link) → Licence delivered → Renewal reminder (60 and 30 days before)
```

| Document | Who makes it | Must include |
|---|---|---|
| **Quote** | You (or the MoR's quote/invoice tool) | Your details, customer, product, seats, unit and total price, currency, tax treatment, validity date, payment terms, licence terms link |
| **Purchase order** | The customer | Their PO number, what they will pay for. A PO is their internal approval; it is not payment |
| **Invoice** | You or the MoR (whoever is the seller) | Invoice number, date, seller and buyer details, PO number, line items, net, VAT (if any), total, due date, how to pay |
| **Receipt / paid invoice** | Seller | Marked paid, date paid |

### If the MoR is the seller (recommended)

When Paddle, Polar, FastSpring or Stripe Managed Payments is the merchant of record, **the MoR sells to the business and issues the invoice**. You never invoice the customer yourself; you are paid by the MoR as usual, and tax on the sale is the MoR's job. Tell the customer the invoice will come from the MoR's legal entity, because procurement sometimes needs to set that entity up as a supplier.

| MoR | B2B features (as checked 2026-11-28) |
|---|---|
| **Paddle Billing** | Invoices are transactions created with `collection_mode: "manual"`. `billing_details` is required and carries `payment_terms` (interval `day`, frequency `30` = net 30) and `purchase_order_number` (up to 100 characters, printed on the invoice). `enable_checkout: false` means bank transfer only; `true` also allows card payment through Paddle Checkout. Unpaid invoiced subscriptions go past due |
| **Polar** | Business purchase with tax ID at checkout, downloadable invoices; net terms and PO fields **unverified** |
| **FastSpring** | Long-standing B2B focus with quotes and invoices (**unverified** current feature names and fees; pricing is quote-only) |
| **Stripe Managed Payments** | Invoice and net-terms support **unverified**. Plain Stripe Invoicing exists, but then you are the seller |
| **Gumroad** | Consumer-oriented; buyers can add a VAT ID, but no PO or net-terms workflow found (**unverified**) |
| **Steam / Microsoft Store** | Not B2B channels. Steam accounts are personal; Microsoft Store for Business was retired (**unverified** date), so organisations use Intune/winget for Store apps |

Paddle invoice via API (Node 20, `fetch`; not run here — field names from Paddle's docs, check the API reference before use):

```javascript
// create-invoice.mjs — creates a net-30 Paddle invoice for 25 seats
const res = await fetch("https://api.paddle.com/transactions", {
  method: "POST",
  headers: {
    "Authorization": `Bearer ${process.env.PADDLE_API_KEY}`, // YOUR_API_KEY in env, never in code
    "Content-Type": "application/json"
  },
  body: JSON.stringify({
    items: [{ price_id: "pri_YOUR_TEAM_SEAT_PRICE", quantity: 25 }],
    customer_id: "ctm_YOUR_CUSTOMER",
    address_id: "add_YOUR_ADDRESS",
    business_id: "biz_YOUR_BUSINESS",          // holds company name + tax ID
    collection_mode: "manual",
    billing_details: {
      enable_checkout: true,                     // allow card as well as bank transfer
      purchase_order_number: "PO-4471",
      payment_terms: { interval: "day", frequency: 30 }
    }
  })
});
console.log(res.status, await res.json());
```

Then issue it (Paddle's "create and issue invoices" guide covers moving a draft to billed). Hook the `transaction.completed` webhook to generate the organisation licence, exactly like a card sale.

### If you invoice directly (selling through Stripe or bank transfer)

You are the seller. What the invoice needs depends on where you are:

- **UK or EU, VAT-registered:** a **VAT invoice** with a unique sequential number, invoice date, time of supply if different, your name, address and VAT number, the customer's name and address (and their VAT number for a reverse-charge sale), a description, quantity, unit price excluding VAT, VAT rate and amount per line, and totals. The UK list comes from HMRC's VAT Notice 700/21; EU countries follow the VAT Directive (art. 226) with small national additions.
- **UK or EU, not VAT-registered:** issue a normal invoice with **no VAT line** and no VAT number (and don't write "VAT 0%" — that implies you are registered). Some EU small-business schemes require a set phrase such as Germany's *Kleinunternehmer* note; check your country.
- **US:** no statutory invoice format. Include your legal or business name, the customer, PO number, line items, any state sales tax you collect (or a note that they gave an exemption certificate), total, due date and how to pay.

## B2B VAT and sales tax in brief

| Seller | Customer | Tax on the invoice |
|---|---|---|
| MoR is the seller | Anyone | MoR decides; business customers enter a VAT ID at checkout and the MoR removes VAT where the reverse charge applies, or collects US sales tax where due |
| UK seller, **not** VAT-registered | Anyone | None. Watch your taxable turnover against the **£90,000** threshold |
| UK seller, VAT-registered | **UK business** | Standard 20% UK VAT |
| UK seller, VAT-registered | **EU business** with a valid VAT number | Usually outside the scope of UK VAT under the B2B general rule (place of supply is where the customer belongs). Write "Reverse charge: the customer must account for VAT" and their VAT number on the invoice. Not reported through non-Union OSS (OSS is for consumers) |
| EU seller, **not** VAT-registered (small-business scheme) | Anyone | None, with any phrase your country requires; check whether your scheme allows cross-border B2B sales |
| EU seller, VAT-registered | Business in **your own** EU country | Your domestic rate (e.g. 19% Germany, 20% France) |
| EU seller, VAT-registered | Business in **another** EU country, valid VIES number | Reverse charge: no VAT, "Reverse charge" wording and both VAT numbers; report it on your EC Sales List / recapitulative statement |
| UK or EU seller, VAT-registered | Business outside the UK/EU (US, Australia) | Outside the scope of your VAT. Local taxes may apply to the customer (US states: see [[US Sales Tax Deep Dive for Selling Direct]]) |
| US seller | US business | No VAT. Collect state sales tax only if you have nexus in the buyer's state and that state taxes the software type, unless the buyer gives a resale or exemption certificate (keep it on file) |
| US seller | UK or EU business | No US sales tax. The business self-accounts for VAT under the reverse charge; you usually don't register |
| Anyone | UK or EU **consumer**, or a "business" without a VAT number | Consumer rules: UK VAT / EU OSS from the first sale if you sell direct (see [[VAT and Sales Tax for Software Sellers]]) |

Evidence to keep: a screenshot or saved VIES result for each EU VAT number on the invoice date, the customer's address, and the invoice. If a company has no VAT number (small EU businesses below their threshold), treat it as a consumer for VAT purposes unless your accountant says otherwise.

## Payment terms and getting paid

- **Net 30** (pay within 30 days of invoice) is standard; schools and big companies may insist on net 45–60. Agree it before you send the invoice.
- **Invoice minimum**: below ~£250 / $300 / €300, send a checkout link. Chasing a £30 invoice costs more than it's worth.
- **Deliver the licence on payment** for new customers. For established customers or public bodies, delivering on PO is a reasonable risk.
- Chase on day 31 with a polite reminder, day 45 by phone/email to accounts payable, then consider late-payment interest. What you can charge depends on the law that governs the contract:
- **EU:** the **Late Payment Directive (2011/7/EU)** gives B2B creditors statutory interest of at least the ECB reference rate + 8 percentage points and a fixed **€40** compensation per invoice, plus reasonable recovery costs; each country sets the details (**not re-checked**).
- **US:** no general federal statutory interest on B2B invoices. You can charge interest only if your terms say so (e.g. "1.5% per month on overdue balances"), within your state's usury limits. Put it on the quote and invoice.
- UK **Late Payment of Commercial Debts (Interest) Act 1998**: B2B debts can carry statutory interest (8% over the Bank of England base rate) plus fixed compensation (£40 / £70 / £100 by debt size). Check GOV.UK before claiming; mostly useful as a line on your terms ("statutory interest applies to late payment").
  - **Confirmed 2026-11-28 on GOV.UK:** statutory interest is **Bank of England base rate + 8%** a year. The fixed sum is **£40** for debts under £1,000, **£70** for £1,000–£9,999.99 and **£100** for £10,000 or more, per invoice. You can also claim **reasonable recovery costs** above the fixed sum (for example a debt agency's fees). Use the base rate in force on 31 December or 30 June before the debt became late (standard rule, **not re-fetched**).
  - Daily interest = invoice amount × (base rate + 8%) ÷ 365. Interest runs from the day after the due date (or 30 days after the invoice/delivery if no date was agreed).
- Bank details: give them on the invoice or through the MoR. Procurement fraud ("we've changed our bank details") is common — **never** change payout details because of an email, and tell customers you never will.

## Procurement, vendor onboarding and security questionnaires

Larger buyers send forms. Expect some of these:

| Request | What it is | Solo-dev answer |
|---|---|---|
| Supplier/vendor form | Company name, address, registration, VAT number, bank, contacts | Fill it in. If the MoR is the seller, point them to the MoR's entity instead |
| **W-9 / W-8BEN / W-8BEN-E** (US buyers) | US tax status form | US sellers give a **W-9**. A non-US individual (UK, EU and others) uses **W-8BEN**, a non-US company **W-8BEN-E**. Ask your accountant about the treaty article to cite (**unverified** for your case) |
| Insurance | Professional indemnity / cyber cover certificates | Many small buyers drop it if asked; large ones won't. Quote a policy if you go after them |
| **DPA** (data processing agreement) | GDPR Article 28 contract if you process their personal data (UK/EU buyers; US buyers may ask for a similar addendum under state privacy laws) | If the app is local-only and telemetry is off, say you are **not a processor**. If you run sync, offer a standard DPA (see [[GDPR and Data Protection for Small Apps]]) |
| Security questionnaire (SIG Lite, CAIQ, custom sheets) | 50–300 questions | Answer from your security sheet; "Not applicable — no customer data leaves the device" is a valid, strong answer |
| SOC 2 / ISO 27001 | Audited security certifications | You won't have them. Say so plainly and offer the security sheet plus architecture description |
| Accessibility (VPAT / ACR) | Accessibility conformance report | Schools ask. A short honest statement beats nothing ([[Accessibility for Desktop Apps]]) |
| Software bill of materials (SBOM) | List of components | Generate one with your build (CycloneDX tooling) |

### One-page security and data sheet (template)

```markdown
# [Product] — Security and Data Sheet (version 2026-11)
Vendor: [Legal or trading name / company], [country]. Contact: security@[domain]
Data collected: None by default. Optional crash reports (opt-in): app version, OS version, stack trace. No personal data.
Data location: All settings stored locally in %AppData%\[Product]. [Sync: EU/US region, provider X, encrypted client-side.]
Network calls: licence activation (once per device, HTTPS to licence.[domain]); update check (HTTPS, signed packages).
Encryption: [If you store user content: e.g. Argon2id KDF, AES-256-GCM/XChaCha20-Poly1305 for synced data; keys never leave the device.]
Code signing: Authenticode [certificate type]; updates verified before install.
Admin rights: Installer needs admin for per-machine install; app runs as standard user.
Anti-cheat: No injection, no driver; uses documented APIs ([list]).
Vulnerability disclosure: security@[domain], response in 5 working days. security.txt at /.well-known/security.txt
Subprocessors: [MoR name] for payments; [hosting] for licence server.
Certifications: None (solo developer). Architecture document available on request.
```

Pair it with the threat-model notes in [[Selling a Security App]] if the product handles secrets.

### B2B SaaS tiers: what businesses expect to pay more for

| Feature | Why businesses pay | Typical tier |
|---|---|---|
| SSO (SAML/OIDC) and SCIM provisioning | IT must control access and offboarding | Business/Enterprise |
| Audit log | Compliance and incident review | Business |
| Roles and permissions | Separation of duties | Team/Business |
| Data residency (EU/UK/US region) | GDPR transfer rules, customer contracts | Business, sometimes add-on |
| SLA and priority support | Uptime commitments | Business/Enterprise |
| Invoicing, PO numbers, annual billing | Procurement process | Every paid B2B tier |
| DPA, subprocessor list, security page | GDPR Art. 28 (UK/EU), US state privacy addenda | Must exist before the first EU/UK B2B sale with personal data |

Keep SSO in a higher tier but price it fairly; a steep "SSO tax" pushes buyers away and is widely criticised.

### E-invoicing mandates (EU) — check before invoicing directly

Several EU countries are moving B2B invoices to structured e-invoices (e.g. Italy already; Belgium from 2026-01-01; Germany receiving from 2025 with issuing phased in by 2027–2028; France from 2026-09 for receiving; dates from memory, **unverified**). If an MoR is the seller, its invoicing handles this; if you invoice directly to EU businesses, check the buyer's country rules and whether your invoicing tool can produce the required format (e.g. Peppol / EN 16931).

### Code: seat-licence check with grace for an organisation licence

Not run — check before use. TypeScript (Node 20+), server side. Counts active seats in the last 30 days and allows a 10% overage before blocking new seat activations, so a growing team isn't locked out mid-month; you true-up at renewal.

```ts
// seats.ts
export interface OrgLicence { orgId: string; seats: number; type: "named" | "device"; expires: Date | null }
export interface SeatStore {
  activeSeats(orgId: string, sinceDays: number): Promise<string[]>;        // user or device ids
  addSeat(orgId: string, seatId: string): Promise<void>;
}

const OVERAGE = 0.10;

export async function claimSeat(lic: OrgLicence, store: SeatStore, seatId: string, now = new Date()) {
  if (lic.expires && now > lic.expires) return { ok: false as const, reason: "expired" };
  const active = await store.activeSeats(lic.orgId, 30);
  if (active.includes(seatId)) return { ok: true as const, overage: false };
  const limit = Math.floor(lic.seats * (1 + OVERAGE));
  if (active.length >= limit) return { ok: false as const, reason: "seat_limit", used: active.length, limit };
  await store.addSeat(lic.orgId, seatId);
  return { ok: true as const, overage: active.length + 1 > lic.seats };   // flag for a true-up email
}
```

Email the admin when `overage` is true: "You're using 27 of 25 seats; we'll add 2 at renewal unless you remove users." Never block existing users.

## Resellers

Resellers (SoftwareOne, CDW, Insight and similar) buy on their client's behalf and ask for a discount (10–30% is common practice, **unverified**), a price list in GBP/USD/EUR, and licences in the end customer's name. A per-reseller discount code or a manual MoR invoice works. Don't grant exclusivity.

## Decision guide

| Situation | Do this |
|---|---|
| "Can we buy 8 licences?" | Checkout link with quantity and the 5–24 tier discount |
| "We need an invoice for our records" (already paid by card) | Send the MoR's receipt/invoice; most let the buyer add company name and VAT ID |
| "We need to pay by bank transfer against a PO" (£250+) | MoR manual invoice (Paddle: manual collection, PO number, net 30) |
| EU company gives a VAT number | Validate in VIES; MoR handles it, or reverse-charge if you invoice directly and are VAT-registered |
| Security questionnaire arrives | Answer from the security sheet; keep a copy of every answer for reuse |
| Asked for SOC 2 or a big insurance certificate | Say no honestly; offer the sheet and architecture doc. Walk away if it is mandatory and small |
| Café or LAN centre with reimaged PCs | Site licence + per-machine licence file + offline verification |
| Company wants your notes or data app for staff, but it has no admin/shared features yet | Sell commercial-use seats of the personal product, and say clearly what isn't there |
| US company says it is tax-exempt | Ask for its exemption or resale certificate before invoicing without sales tax (only matters if you have nexus in its state) |

## Templates

### Quote email

```text
Subject: Quote Q-2026-014 — [Product] Pro, 30 seats

Hi [Name],

Thanks for your interest. Quote Q-2026-014 (valid until 2026-12-28):

- [Product] Pro commercial licence × 30 seats @ £24.00 = £720.00
- Includes updates and support until 2027-12-28
- Tax: the invoice is issued by [MoR legal name], our reseller and merchant of record; VAT or sales tax applies per your location and tax ID.
- Payment: net 30 by bank transfer or card. Please send a PO quoting Q-2026-014.

Licence terms: https://[domain]/licence. Security and data sheet attached.

Licences are delivered by email within one working day of payment (or of PO for existing customers).

Best,
[Name], [Trading name]
```

### Commercial licence clause (add to the EULA, adapt with your own wording)

```text
Commercial use. A Personal licence may not be used for work for an employer or for paid client work.
Commercial, Team and Site licences permit use by the licensee organisation for the number of seats,
devices or sites stated on the order. A Site licence covers devices at the site named on the order.
Licences are not transferable outside the licensee organisation. Seats may be reassigned when a user
or device leaves.
```

## Checklist

- [ ] Commercial and team prices on the pricing page (up to 25 seats)
- [ ] Licence payload has `type`, `licensee`, `seats`, `maxActivations`, `po`
- [ ] Silent install and per-machine licence file documented
- [ ] MoR invoicing tested end to end (draft → issued → paid → licence webhook)
- [ ] Quote template and numbering scheme (Q-YYYY-NNN)
- [ ] Invoice minimum and default payment terms written down
- [ ] Security and data sheet (PDF) and security.txt published
- [ ] VIES check saved for each direct EU B2B invoice; exemption certificates saved for US buyers (if you collect sales tax)
- [ ] Renewal reminders 60 and 30 days before maintenance or subscription expiry
- [ ] Payout-detail change policy stated on invoices
- [ ] Late-payment line on terms: UK/EU "Statutory interest and fixed compensation apply to late payment"; US a contractual rate (e.g. 1.5% a month) stated on the quote and invoice

## Worked example

> **Not tax or legal advice.** Paddle and statutory-interest figures confirmed 2026-11-28. £1 = $1.27 is an **assumption** (50¢ ≈ £0.39). Paddle's % applies to the checkout total; confirm in your payout report. The base rate used below is an **assumption** — look up the real one.

**Case A — a 20-person office buys the notes app's Business plan (shared notebooks, admin console).** Price **£3 / $3.80 / €3.50 per user per month ex tax**, billed annually: 20 × £3 × 12 = **£720 ex VAT** (≈ $914). You sell through Paddle with a manual-collection invoice (PO-4471, net 30). Paddle is the seller in every column, so the tax line is Paddle's job.

| Line | UK business (VAT-registered) | EU business, valid VIES number | US business, state that doesn't tax it |
|---|---|---|---|
| Net | £720.00 | £720.00 | ≈ $914 (£720.00) |
| Tax on Paddle's invoice | VAT 20% = £144.00 (the customer reclaims it) | £0.00 — reverse charge | $0 (Paddle adds state sales tax where a state does tax it) |
| Invoice total | £864.00 | £720.00 | £720.00 |
| Paddle fee: 5% of total + 50¢ | £43.20 + £0.39 = £43.59 | £36.00 + £0.39 = £36.39 | £36.00 + £0.39 = £36.39 |
| **You receive** | **≈ £676.41** (93.9% of net) | **≈ £683.61** (94.9% of net) | **≈ £683.61** |
| Income-tax set-aside on profit | UK basic rate ≈ 26% → ≈ £176 | Your country's rate | US ≈ 15.3% SE tax + income tax |

(The set-aside row depends on where **you** live, not the customer; the columns just show the same sale.)

Compare the consumer plan: the same 20 people on personal Pro at £24.99 a year would bring 20 × £19.18 = **£383.60** (UK buyers). Business pricing earns **1.76×** more per seat and arrives in one payment.

**Case B — a LAN centre wants the audio-switcher tray tool on 40 PCs.** Personal Pro is £5.99 / $6.99 / €6.99. Using the volume ladder idea (commercial seat at 2× personal, ~£12 a seat), 40 seats × £12 = £480 one-time, or offer a **site licence at £399 ex VAT** for one named site with maintenance at 20% (£80) a year. Through Paddle to a UK business: VAT £79.80, total £478.80, fee 5% £23.94 + £0.39 = £24.33 → **≈ £374.67** received (to a reverse-charged EU business or an untaxed US business: no VAT, fee £19.95 + £0.39 → **≈ £378.66**). Deliver a per-machine `licence.json` with `type: "site"` and offline verification (reimaged PCs).

**Case C — you invoiced directly and they pay late.** Suppose you invoiced the £720 Business plan yourself (not VAT-registered, so no VAT line), net 30, and it is paid **45 days late**. Under the UK Act, with an **assumed** base rate of 4.00%:

| Item | Amount |
|---|---|
| Statutory interest: £720 × 12% × 45 ÷ 365 | £10.65 |
| Fixed compensation (debt under £1,000) | £40.00 |
| **You can claim** | **£50.65**, plus reasonable recovery costs if you used an agency |

The same debt elsewhere (**not re-checked**): under an EU country's late-payment law, roughly £720 × (ECB rate + 8%) × 45 ÷ 365 plus a fixed **€40**; in the US, only the rate your terms stated (1.5% a month for 45 days ≈ £16.20) and no fixed sum.

In practice: send the day-31 reminder, then a polite note citing your terms or the late-payment law on day 45. Most small buyers pay once they see the line; claiming is a last resort that usually ends the relationship.

### Second worked example: a Discord bot selling to a company and an esports organisation

A moderation bot gets two B2B requests: a game studio (8 community servers, wants an invoice) and an esports organisation (3 servers, US, wants a W-9/W-8 and net-30).

| Request | Response |
|---|---|
| Studio (UK, VAT-registered) wants an annual invoice for 8 servers | Quote: 8 × $59.99/year = $479.92 (Discord's price-parity rule: no cheaper than 12 × the $4.99 Premium Apps monthly price for the same perks), offered in GBP at the MoR's price; MoR invoice with PO number, net-30; MoR is seller so VAT is handled on its invoice |
| Studio asks for a DPA | The bot processes server members' IDs and moderation logs: you are a processor for the studio's data. Offer a standard DPA, subprocessor list (hosting, database, MoR) and retention (e.g. logs 90 days) |
| Esports org (US) wants a tax form | If the MoR is seller, send the MoR's form/entity details; if you invoice directly, a UK or EU seller sends W-8BEN (individual) or W-8BEN-E (company); a US seller sends a W-9 |
| Both want "priority support" | Add a private support channel and a response target in the quote (e.g. 1 business day); don't promise 24/7 as a solo developer |
| Licensing | One organisation entitlement with `guildIds[]` (8 and 3 servers), managed from a dashboard; Discord Premium Apps guild subscriptions are per server and paid by individuals, so B2B deals usually go through the website/MoR |

Revenue: $479.92 + 3 × $59.99 = $659.89 a year, before MoR fees, with minimal refund risk. For the business side of bots, see [[Discord Bot Monetisation and Growth]]; for data handling, [[Discord Bot Security, Permissions and Abuse Prevention]].

## Common AI mistakes

| Mistake an AI makes | Correct approach |
|---|---|
| Adding VAT to every B2B invoice | Depends on registration, buyer location and VIES validity; MoR invoices handle it |
| Saying "we're GDPR compliant" without a DPA | Offer a DPA when you process their personal data; say "not a processor" only if true |
| Promising enterprise SLAs as a solo developer | Promise what you can meet; business-hours response targets |
| Blocking users when a team exceeds seats | Grace overage and true-up at renewal |
| Inventing answers in security questionnaires | Answer exactly what's true; keep a reusable answer bank |
| Invoicing small amounts | Checkout link below a minimum (e.g. £250 / $300 / €300) |
| Ignoring e-invoicing rules for direct EU invoices | Check the buyer country's format requirements or invoice through an MoR |

## What great looks like

A B2B offer is ready when:
- [ ] Licence shapes (per seat, volume, site) and prices exist, with the licence payload fields.
- [ ] Quotes, POs, invoices and payment terms run through the MoR (or a direct process with correct VAT/sales tax).
- [ ] A one-page security and data sheet, DPA and subprocessor list are ready.
- [ ] Tax forms (W-9/W-8BEN/W-8BEN-E) and late-payment rules are covered for UK, EU and US buyers.
- [ ] Seat overage and renewal true-up are handled without locking users out.

## Pitfalls

- **Invoicing personally while the MoR is the seller.** Two sellers for one sale breaks the tax position. If the sale goes through the MoR, only the MoR invoices.
- **Charging VAT when not registered.** Illegal and confusing. No VAT number, no VAT line.
- **Adding your own VAT to a cross-border business invoice** (UK → EU, EU → other EU country) when the reverse charge applies. Validate the VAT number and use the reverse-charge wording.
- **Skipping exemption certificates in the US.** If you collect sales tax and a buyer claims exemption, keep the certificate or the tax is yours to pay.
- **Delivering 100 licences before payment** to an unknown buyer. Fake POs exist. Deliver on payment for new customers.
- **"Unlimited" site licences with no named site.** One café chain becomes your whole market. Name the site or organisation.
- **Licences that phone home every boot** on reimaged café PCs. Verify offline from a per-machine file.
- **Selling a "Business" plan of a data app without admin features.** Procurement will test recovery and offboarding; call it a commercial licence until the features exist.
- **Ignoring renewal invoices.** B2B revenue is in renewals; set reminders.
- **Over-promising in questionnaires.** Every "yes" may become a contract term. Answer exactly what is true.

## FAQ

**Should Business prices be shown with or without VAT?**
Without. Businesses compare ex-tax prices and reclaim VAT, so show "£3 / €3.50 per user per month + VAT" and "$3.80 per user per month + applicable tax" on the pricing page. UK and EU consumers still see tax-inclusive prices; US consumer prices are normally shown before sales tax ([[Localising the Store Page and Pricing]]).

**A company paid by card and now wants "a proper invoice". What do I send?**
The MoR's receipt or invoice, which most let the buyer edit to add company name, address and VAT ID. Don't issue your own invoice for a sale the MoR made.

**I'm not VAT-registered. Can I still sell to businesses?**
Yes. Through an MoR, the MoR handles VAT. Invoicing directly, issue a normal invoice with no VAT line. Track your turnover against your registration threshold (UK £90,000; EU thresholds vary by country). US sellers have no VAT; track state sales-tax nexus instead.

**Do I have to fill in every security questionnaire?**
No, but answering well wins deals. Reuse the one-page security sheet; for security products, also point to the threat model in [[Selling a Security App]] and lessons from [[Postmortems - Security Breaches in Password Managers and Auth]].

**What do I charge if a business pays 60 days late?**
UK: statutory interest of base rate + 8% a year, plus £40, £70 or £100 fixed compensation depending on the debt size, plus reasonable recovery costs. EU: at least the ECB rate + 8 points plus €40 under your country's late-payment law. US: whatever interest your terms stated. See Case C in the Worked example.

**Should I offer monthly billing to businesses?**
Prefer annual for the Business plan: one invoice, one PO, one renewal reminder. Monthly card billing is fine for very small teams that self-serve through checkout.

**Can a café use personal licences on its PCs?**
Not under a personal licence that bans commercial use. Offer a site licence with a named site and an offline per-machine licence file instead.

**Does a US company need a form from me?**
If you're outside the US, usually a W-8BEN (individual) or W-8BEN-E (company) so they don't withhold US tax; US sellers give a W-9. If the MoR is the seller, point them to the MoR's entity instead.
**Can a Discord bot sell to businesses?**
Yes: game studios, creators and esports organisations buy multi-server plans with invoices. Sell them through your website/MoR with an organisation entitlement covering several servers. See the second worked example.

**Do I need SSO to sell to businesses?**
Small teams rarely require it; mid-size companies often do. Add it once deals stall on it, and price it in a business tier.

## Unverified / changes fast

- Polar, Stripe Managed Payments, FastSpring and Gumroad invoice/PO/net-terms features (only Paddle's API was confirmed this pass).
- Reseller discount norms (10–30%) are common practice, not a published standard.
- Late-payment interest and compensation amounts (8% over base; £40/£70/£100) are from memory of GOV.UK; re-check before claiming. **Update 2026-11-28: confirmed** on GOV.UK (base + 8%; £40 under £1,000, £70 for £1,000–£9,999.99, £100 for £10,000+; plus reasonable recovery costs). The current base rate itself must be looked up each time.
- The £399 site licence, £12 commercial seat and 4.00% base rate in the Worked example are illustrative assumptions.
- Microsoft Store for Business retirement details.
- W-8BEN/W-8BEN-E treaty specifics for software sales: ask an accountant.
- UK VAT treatment of B2B digital services after any 2027 changes; re-check VAT Notice 741A yearly.
- EU Late Payment Directive details per country, EU small-business-scheme invoice wording, and US state sales-tax exemption-certificate rules were summarised from general knowledge, not re-checked this pass.
- EU e-invoicing mandate dates (Italy, Belgium, Germany, France) are from memory, not re-checked on 2026-12-01.

## Real-world references

- [[Reference Repos - Security and Password Apps]] — how open-source security apps package team and business tiers.
- [[Postmortems - Security Breaches in Password Managers and Auth]] — what procurement teams worry about when buying any app that holds credentials or secrets.
- [[Standards, RFCs and Specs Every App Developer Meets]] — security.txt, SBOM formats and other specs that questionnaires ask about.
- [[Screen Blueprints - Common App and Web Screens]] — pricing page and seat-management screen layouts.
- https://www.gov.uk/late-commercial-payments-interest-debt-recovery — UK statutory interest and fixed sums.
- https://single-market-economy.ec.europa.eu/access-finance/policy-areas/late-payment-directive_en — EU Late Payment Directive.
- https://developer.paddle.com/build/invoices/create-issue-invoices — Paddle invoicing.
- https://ec.europa.eu/taxation_customs/vies/ — EU VAT number check.

## Sources

- https://developer.paddle.com/build/invoices/create-issue-invoices — invoices as manual-collection transactions (2026-11)
- https://developer.paddle.com/api-reference/transactions/create-transaction — `collection_mode`, `billing_details`, `purchase_order_number`, `enable_checkout` (2026-11)
- https://developer.paddle.com/build/transactions/change-collection-mode-transaction — `payment_terms` interval/frequency, can't change once billed (2026-11)
- https://developer.paddle.com/changelog/2024/manually-collected-subscriptions-past-due — unpaid invoiced subscriptions go past due (2026-11)
- https://www.gov.uk/guidance/vat-place-of-supply-of-services-notice-741a — B2B general rule (from memory, not re-fetched 2026-11)
- https://www.gov.uk/guidance/record-keeping-for-vat-notice-70021 — VAT invoice contents (from memory, not re-fetched)
- https://www.gov.uk/late-commercial-payments-interest-debt-recovery — statutory interest (from memory, not re-fetched). Re-checked 2026-11-28: base rate + 8%; £40 / £70 / £100 fixed sums; reasonable recovery costs
- https://www.paddle.com/pricing — 5% + 50¢ on the checkout total (checked 2026-11-28)
- https://ec.europa.eu/taxation_customs/vies/ — EU VAT number validation

## Related

- [[Selling Apps MOC]]
- [[VAT and Sales Tax for Software Sellers]]
- [[US Sales Tax Deep Dive for Selling Direct]]
- [[Pricing Models for Desktop Utilities]]
- [[Licensing and Anti-Piracy]]
- [[Licence Server and Activation Backend]]
- [[Legal and Ops for Indie Software]]
- [[Selling a Security App]]
- [[GDPR and Data Protection for Small Apps]]
- [[Discord Bot Monetisation and Growth]]
- [[Discord Bot Security, Permissions and Abuse Prevention]]
- [[Sleek SaaS and Web App UI References]]
