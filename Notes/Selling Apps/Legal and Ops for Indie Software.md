---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, selling, legal]
source: claude-chat
cssclasses: [sec-selling]
type: guide
summary: "The legal and operational basics before charging for software, with UK, US and EU rules side by side: EULA, privacy policy, terms of sale and refund policy (outlines plus fill-in templates), the UK/EU 14-day cancellation rule for downloads, consumer-law traps (fake 'was' prices, fake reviews), data-protection fees, business forms (UK sole trader vs Ltd, US sole proprietor vs LLC/EIN, EU equivalents), trademarks, open-source notices, code signing and support ops."
use-when: ["writing an EULA, privacy policy or refund policy", "preparing for Paddle domain review or Microsoft Store submission", "setting up the 14-day cancellation consent checkbox for UK/EU buyers", "choosing a business form (sole trader, Ltd, sole proprietor, LLC)", "considering a US LLC as a non-US resident", "disclosing telemetry or an ownership change"]
stack: [uk-law, eu-law, us-law, gdpr, hmrc, companies-house, irs]
level: intermediate
verified: 2026-11-28
---

# Legal and Ops for Indie Software

> **Not legal, tax or financial advice.** These are orientation notes. Check the official sources for your country (UK: GOV.UK, HMRC, Companies House; US: the IRS, FTC and your state; EU: your national tax office and consumer authority) or a qualified accountant/lawyer before acting. Tax specifics are in [[VAT and Sales Tax for Software Sellers]], [[US Sales Tax Deep Dive for Selling Direct]] and, for UK sellers, [[UK Tax and Business Basics for Selling Software]].

> [!summary] TL;DR
> - Before the first sale you need an **EULA**, a **privacy policy** and a **refund policy**, linked from the site navigation. Paddle won't approve your domain without them; the Microsoft Store needs a privacy policy if the app touches personal data.
> - **UK and EU downloads: 14 days to cancel**, lost only if the buyer **expressly consents** to immediate supply **and acknowledges** losing the right, **and** supply starts. An MoR runs this at checkout; selling direct you need the checkbox. **US:** no federal cooling-off right for downloads; your posted refund policy, state law and card-dispute rules apply.
> - Offer a **30-day no-questions refund** anyway: it's cheaper than a chargeback in every region.
> - Don't fake "was" prices, countdowns or reviews — the UK (CMA, DMCC Act), the US (FTC, including its 2024 fake-reviews rule) and the EU (Unfair Commercial Practices Directive, Omnibus price rules) all treat them as unfair practices.
> - Start simple: **UK** sole trader (Self Assessment once gross trading income passes **£1,000**, **£3,000 from 2027-04-06**; a Ltd costs **£100** plus yearly admin); **US** sole proprietor on Schedule C (an LLC is optional); **EU** your country's sole-trader form.
> - Disclose telemetry, ownership and signing changes **before** shipping them (the Bartender lesson).

## Use this note when

- You're writing the legal pages for a product site.
- You're setting up checkout consent for UK/EU buyers, or a refund policy for US buyers.
- You need the business-structure basics for your country.

Read instead:
- Data protection in depth → [[GDPR and Data Protection for Small Apps]].
- Open-source licences for your dependencies and your own code → [[Open Source, Closed Source and Licences]].
- Signing certificates → [[Code Signing and SmartScreen]].
- Handling refund requests day to day → [[Customer Support and Refunds Playbook]].

## Documents you need before charging

| Document | What it covers | Notes |
|---|---|---|
| **EULA / licence terms** | Licence grant, device count, restrictions, updates, termination, warranty, liability, governing law | Outline below. Your MoR's buyer terms sit alongside yours. Match the device count you enforce in [[Licensing and Anti-Piracy]] |
| **Privacy policy** | What you collect, why, how long you keep it, processors, user rights | Outline below. Required by Paddle domain review and the Microsoft Store (if the app touches personal data) |
| **Refund policy** | Window, how to ask, what happens to the licence | Paddle domain review requires one. Workflow in [[Customer Support and Refunds Playbook]] |
| **Commercial-use terms** (optional) | "Free for personal, paid for business" | f.lux has a separate Corporate EULA for business licences; komorebi sells individual commercial-use licences |

Trust lesson from **Bartender (2024)**: the app was sold quietly. Users found out from an updater flag and spotted a new analytics framework, and the backlash was about the **lack of disclosure** rather than malware. Disclose ownership changes, new telemetry and signing-certificate changes in the changelog *before* you ship them.

### EULA outline (fill in, or have a solicitor review)

1. **Parties and acceptance:** you (name / trading name / company number) and the user; acceptance by installing.
2. **Licence grant:** non-exclusive, non-transferable. Personal use on up to **N devices** (Free: unlimited personal use). Commercial use, if you separate it.
3. **Pro licence:** what Pro unlocks; perpetual vs subscription; "updates included until <date or major version>".
4. **Restrictions:** no redistribution, resale of keys, or circumventing licence checks. Reverse engineering only where the law allows it.
5. **Third-party components:** open-source notices (list them in an About → Licences screen).
6. **Updates and changes:** you may update the software; older versions keep working under the licence they were bought with.
7. **Data:** point to the privacy policy. For apps that store user content (notes, journals, habit logs, encrypted files): the user owns it, say whether you can read it, and export always works.
8. **Refunds:** point to the refund policy and the MoR's buyer terms.
9. **Warranty disclaimer:** "as is", to the extent the law allows. **Consumers keep their statutory rights**: in the UK the Consumer Rights Act 2015 gives digital-content quality rights; in the EU the Digital Content Directive (2019/770) does the same; in the US implied warranties can usually be disclaimed if the disclaimer is conspicuous, but some states limit this. Don't claim to remove rights the law gives.
10. **Liability cap:** capped at the price paid, except where the law doesn't allow a cap (death/personal injury from negligence, fraud).
11. **Termination:** for breach; what happens to the licence.
12. **Governing law:** your own jurisdiction (e.g. England and Wales, a US state, or your EU country). Consumers in other countries may keep local protections, and EU consumers always keep their home country's mandatory rules.
13. **Contact.**

### Privacy policy outline

1. Who you are, and your contact details.
2. **What the app collects**, as a table: licence email, hashed machine ID, licence activations, crash reports (opt-in), usage analytics (opt-in or anonymous, see [[Analytics and Metrics for a Paid Desktop App]]), update checks (IP address seen by the server).
3. **What the website collects:** analytics (prefer cookie-free tools), the waitlist email.
4. **Why** (lawful basis under UK/EU GDPR): contract (licensing), legitimate interest (security, update checks), consent (newsletter, optional telemetry). US buyers: there's no single federal privacy law, but state laws (e.g. California's CCPA/CPRA, once you pass its thresholds) and the FTC's rules on deceptive privacy claims apply; one GDPR-grade policy covers all three regions.
5. **Processors:** the MoR (Paddle/Polar/Stripe), the host of your licence server, the error tracker, the email provider, the analytics provider. Say where they're based.
6. **Retention:** e.g. licence records for as long as the licence exists plus the accounting period; crash reports for 90 days.
7. **User rights:** access, correction, deletion, objection; how to ask; the UK ICO / your EU data protection authority / (US) state rights where they apply.
8. **Children:** not directed at under-13s (US COPPA) or the age your country sets (13–16 in the EU, 13 in the UK).
9. **Security:** for apps holding sensitive content, describe the encryption model and whether you can read user data.
10. **Changes:** how you'll notify users (changelog + email).

**Data-protection registration by region.** **US:** no general registration or fee. **EU:** GDPR removed the old notification duty, so most EU countries charge no equivalent fee (check your national authority). **UK:** organisations that use personal information, **sole traders included**, generally have to **pay the ICO data protection fee** unless exempt. Use the ICO's self-assessment. *Tier amounts not captured here.* **Update (confirmed 2026-11-28 on ico.org.uk):** the fee has three tiers since 2025-02-17:

| Tier | Who | Fee a year |
|---|---|---|
| 1 — micro organisations | Turnover up to £632,000 **or** no more than 10 staff | **£52** |
| 2 — small and medium | Turnover up to £36m **or** no more than 250 staff (**thresholds for tier 2 not re-checked**) | **£78** |
| 3 — large | Everyone else | **£3,763** |

A UK solo developer selling a couple of small apps is tier 1: **£52 a year**. The ICO knocks a small amount off for paying by direct debit (**unverified** amount). Not paying when you should can mean a fine, so do the self-assessment before launch.

### Fill-in templates (starting points, not legal documents)

Not compiled — check before use (Markdown templates; replace every `<placeholder>` and have them reviewed if your risk is high, e.g. a security app or anything holding sensitive data).

```markdown
# <App> End User Licence Agreement
Last updated: <YYYY-MM-DD>

This agreement is between <Your name, trading as Trading Name> ("we") of <address>, and you.
By installing or using <App> you accept it.

1. Licence. We grant you a non-exclusive, non-transferable licence to use <App>.
   Free: unlimited personal use. Pro: on up to <3> devices you own or control.
   <Commercial use requires a Business licence.>
2. Pro. Pro is <a one-time purchase including updates for version <1.x> |
   a one-time purchase including 12 months of updates | a subscription>.
   Versions released before your update period ends keep working forever.
3. Restrictions. Don't resell or share keys, redistribute the software, or bypass licence checks.
   You may reverse engineer only where the law allows it.
4. Third-party software. <App> includes open-source components listed in About → Licences.
5. Your data. See our Privacy Policy. <For apps that store your content: your notes are stored
   <on your device | encrypted in our sync service>; export is always available, whatever your licence status.>
6. Refunds. See our Refund Policy at <url>. Purchases made through <Merchant of record> are also
   covered by their buyer terms.
7. Warranty. To the extent the law allows, <App> is provided "as is". If you are a consumer,
   nothing here affects your statutory rights (e.g. the UK Consumer Rights Act 2015, or the consumer law
   of your EU country or US state).
8. Liability. Our total liability is limited to the amount you paid, except for liability that
   cannot be limited by law (for example death or personal injury caused by negligence, or fraud).
9. Termination. We may end this licence if you breach it. You can stop using <App> at any time.
10. Law. <England and Wales | the State of <X> | <EU country>> law applies. Consumers may also rely on the laws of their country.
11. Contact: <support@example.com>
```

Not run — check before use.

```markdown
# <App> Privacy Policy
Last updated: <YYYY-MM-DD>

Who we are: <Your name / trading name>, <address>, <support@example.com>. <UK only: ICO registration number.>

What we collect and why
| Data | When | Why (lawful basis) | Kept for |
|---|---|---|---|
| Email, order ID | When you buy | To deliver and support your licence (contract) | Life of licence + <6> years for accounts |
| Hashed device ID, device name | When you activate Pro | Enforce the device limit (contract) | Until you deactivate |
| IP address | Update checks and licence refreshes | Security and delivery (legitimate interests) | <30> days in server logs |
| Crash reports | Only if you opt in | Fix bugs (consent) | <90> days |
| Anonymous usage counts | Only if you opt in | Improve the app (consent) | Raw <90> days, then aggregated |
| Newsletter email | Only if you sign up | Updates (consent) | Until you unsubscribe |

We do not sell data. We do not read your files or the content you create.

Processors: <Merchant of record, e.g. Paddle/Polar/Stripe> (payments, tax), <host> (licence server, <country>),
<email provider>, <crash reporter>, <analytics>. 

Your rights: access, correction, deletion, objection, portability. Email <support@example.com>.
You can complain to your data protection authority (UK: the ICO, ico.org.uk; EU: your national authority)
<US: or contact your state attorney general.>

Children: <App> is not directed at children under <13>.
Changes: we announce changes in the changelog and by email where required.
```

Not run — check before use.

```markdown
# Refund Policy
If <App> Pro isn't right for you, email <support@example.com> within 30 days of purchase
with your order ID and we'll refund you in full. No questions asked.
After a refund your Pro licence is deactivated; the free version keeps working and your settings stay.
Purchases on Steam or the Microsoft Store are refunded by those stores under their own policies.
This policy is in addition to your statutory rights.
```

Checkout consent wording for direct sales to UK/EU buyers, as a **required, unticked** checkbox (US buyers don't have this statutory right, but showing the same box everywhere is simpler and still valid):

> ☐ I want immediate access to <App> Pro. I understand that once the download or activation starts I lose my 14-day right to cancel. (Our 30-day refund policy still applies.)

Send the same wording in the order confirmation email.

## Consumer-law traps for pricing and marketing (UK, US, EU)

| Practice | Why it's risky (UK / US / EU) | Do instead |
|---|---|---|
| "Was £19.99, now £5.99" when it never sold at £19.99 | Misleading reference price. UK: CMA/DMCC Act. US: FTC Guides Against Deceptive Pricing and state law. EU: the Omnibus Directive requires the "was" price to be the lowest price in the previous 30 days | Only show a "was" price you genuinely charged for a meaningful period |
| Fake countdown timers / "only 3 left" for software | Fake urgency; digital goods aren't scarce. Banned as a misleading practice in all three regions | Real end dates you keep to |
| Writing or buying reviews, or hiding negative ones | UK: banned under the DMCC Act 2024 (in force from 2025-04-06, **not re-checked**). US: FTC rule on consumer reviews and testimonials (effective 2024-10, civil penalties). EU: Omnibus Directive bans fake reviews | Ask real users; show the real Steam score |
| Drip pricing (fees revealed late) | UK: DMCC rules. US: state all-in pricing laws (e.g. California from 2024-07-01) and FTC enforcement. EU: the total price must be shown up front | Show the full price up front (tax-inclusive for UK/EU consumers) |
| Hard-to-cancel subscriptions | UK: subscription regime under the DMCC Act (reported for **January 2027**, exact day unverified — see below). US: state automatic-renewal laws (e.g. California) and FTC enforcement. EU: Germany's cancellation button since 2022, plus an EU-wide online withdrawal function from 2026-06-19 (Directive (EU) 2023/2673; confirmed via law-firm commentary 2026-12-01) | One-click cancel, reminders ([[Subscriptions vs One-Time vs Lifetime Deals]]) |
| "Undetectable", "boosts FPS 50%" claims | Misleading claims everywhere; also anti-cheat risk | Claim only what you can show |

More on ethics in [[Dark Patterns and Ethical Monetization]].

### UK: DMCC Act subscription contracts regime (reported for January 2027)

This subsection is UK-specific. US sellers should check their states' automatic-renewal laws (California's is the strictest common reference: clear terms, affirmative consent, online cancellation); EU sellers should check their country's cancellation-button and withdrawal-button rules. Building to the UK list below covers most of what those rules ask for.

Status as of 2026-11-28: the government's consultation response (2026-04-02) said **spring 2027**; on 2026-08-10 the Prime Minister announced it would be brought forward to **January 2027** (reported by Latham & Watkins, Lewis Silkin and DWF, 2026-10). The secondary legislation and Department for Business and Trade guidance were still pending in 2026-10, so the **exact start day is unverified**.

What the regime is expected to require for consumer subscriptions (a notes app's £24.99 a year sync plan is one; a tray tool's one-time £5.99 licence is not):

| Requirement | What it means for a small software seller |
|---|---|
| **Clear pre-contract information** | Price, renewal frequency, how to cancel, and what happens after a free or discounted trial — shown before payment, not buried in terms |
| **Reminder notices** | A reminder before each renewal (the expected rule is before annual renewals and before a free or discounted trial ends); content and timing set by the regulations |
| **Easy exit** | Cancel online in one go, without calls, retention mazes or "are you sure?" chains |
| **Cooling-off** | A cooling-off right at the start of the contract and again after a free/discounted trial converts or after a renewal (for longer contracts) |
| **Enforcement** | The CMA can fine directly under the DMCC Act (up to 10% of global turnover for consumer-law breaches) — the same power that already covers fake reviews and drip pricing |

If you sell through an MoR, check what it does for you: Paddle and Stripe Managed Payments send renewal emails and host a cancel page (**unverified** whether their reminders will meet the new timing rules), but **you** set the trial terms and the in-app wording. See [[Subscriptions vs One-Time vs Lifetime Deals]] and [[Customer Support and Refunds Playbook]].

## Trademarks and names

- Search the UK IPO, USPTO and EUIPO databases, Steam, the Microsoft Store and GitHub before picking a name. Avoid names close to platform vendors' feature names (Microsoft's "Snipping Tool", NVIDIA's "DLSS", Discord's "Nitro").
- One class, filed online (**not re-checked**): UK IPO from about **£170**; USPTO about **$350** per class (2025 fee schedule); EUIPO about **€850** for an EU-wide mark. Class 9 covers downloadable software.
- Don't use vendor logos or game logos in your branding without permission; game screenshots in marketing are common practice but check each publisher's policy.

## Refunds and cancellation rights

- **Steam:** refunds within **14 days** of purchase if used for **under 2 hours**. This applies to software too. A utility that shows its value in the first 10 minutes is at risk of "use and refund", so make the free tier good enough that buyers already know it works.
- **UK distance selling (Consumer Contracts Regulations 2013): verified.**
  - For digital content not on a physical medium, the cancellation period ends **14 days after the day the contract is made**.
  - The consumer **loses** the right to cancel only if **all three** happen:
    1. they **expressly consent** to supply starting within the 14 days;
    2. they **acknowledge** that this means losing the right;
    3. supply actually begins.
  - If you fail to give the required information about cancellation, the period can extend (up to 12 months, per GOV.UK).
  - With an MoR, the MoR runs this. Paddle's consumer terms give EU/UK buyers a 14-day withdrawal right that ends once they download or use the product after agreeing to that, and Stripe MP says it applies regional cooling-off periods.
  - Selling direct, you need that consent + acknowledgement checkbox at checkout. The confirmation email matters too.
- **EU (Consumer Rights Directive 2011/83, art. 16(m)):** the same three conditions as the UK rule, since the UK rules came from this directive. Applies to every EU consumer whatever your location.
- **US:** no federal right to cancel an online software purchase (the FTC Cooling-Off Rule covers door-to-door sales, not online). Buyers rely on your posted refund policy, a few state laws on posting refund policies, and card-network dispute rights — so a clear, generous policy matters more, not less.
- **MoRs:** Polar doesn't return its fees on refunds and charges $15 per dispute. Stripe MP can refund on its own within 60 days.
- **Recommended policy:** a **30-day no-questions refund** (CleanShot and Process Lasso both offer 30-day money-back). It cuts chargebacks, which cost more (Stripe direct £20/dispute, Polar $15, Stripe MP $15). Stripe UK also charges a further **£20 "countered" fee** if you respond to a dispute, refunded if you win (confirmed 2026-11-28).

## Business setup by region

Each subsection covers one region; read the one for where you live (tax residence), not where your buyers are.

### UK

| | Sole trader | Limited company (Ltd) |
|---|---|---|
| Set-up | Register for Self Assessment with HMRC | Register with Companies House: **£100 online, usually within 24 hours**. Directors must **verify their identity** (GOV.UK One Login, personal code) |
| Liability | Personal: you're liable for business debts | Limited to the company (directors still have duties) |
| Tax | Income Tax + National Insurance on profits through Self Assessment | **Corporation Tax 19%** on profits up to £50k, **25%** above £250k, marginal relief in between. Then you pay yourself salary/dividends (personal tax again) |
| Admin | Annual tax return; keep records | Annual accounts + confirmation statement to Companies House, Corporation Tax return, payroll if you pay a salary, a separate business bank account |
| Privacy | Your name; you can trade under a business name | Company details on the public register |
| MoR / Store onboarding | Individual or sole proprietor | Company account (Microsoft Store company accounts free since May 2026) |
| Typical move | Start here | Consider it once profits are meaningful (ask an accountant; there's no single threshold) |

#### UK sole trader steps

1. You can trade before registering. Keep records from day one (see the tax note's records table).
2. **Register for Self Assessment** if gross trading income is over **£1,000** in a tax year (6 Apr–5 Apr). GOV.UK confirms the trading allowance and reporting threshold rise to **£3,000 from 2027-04-06**. Full detail in [[UK Tax and Business Basics for Selling Software]]. The deadline is **5 October** after the tax year you started in (e.g. trading in 2025/26 means registering by 5 Oct 2026). You'll get a UTR.
3. File online by **31 January** after the tax year, and pay any tax (plus payments on account if they apply). *The 31 Jan deadline is standard but wasn't re-checked here.*
4. **Making Tax Digital for Income Tax** (quarterly digital updates) applies by qualifying income from self-employment + property:
   - over **£50k** in 2024/25 → from **6 Apr 2026**
   - over **£30k** in 2025/26 → from **6 Apr 2027**
   - over **£20k** in 2026/27 → from **6 Apr 2028**
5. VAT: register only if UK taxable turnover goes over **£90k**. EU sales through an MoR need no EU registration.
6. Open a separate bank account. It isn't legally required for a sole trader, but it makes the records easy.

### US (if you're US-based, or forming a US entity)

- **Sole proprietor:** you own an unincorporated business alone. Report income on **Form 1040 Schedule C**, self-employment tax on **Schedule SE**, and estimated tax with **Form 1040-ES**.
- **Single-member LLC:** by default the IRS treats it as a **disregarded entity** (taxed like a sole prop) unless you elect otherwise on Form 8832. An LLC needs an EIN if it has employees or certain excise obligations. The IRS says most new single-member LLCs will need one anyway (banks usually ask for it).
- **EIN:** **free from the IRS** (never pay a third-party site). You can apply online and get it immediately **only if** the entity is US-formed, its principal place of business is in the US, and you have an SSN/ITIN. Otherwise apply by phone, fax or mail.
- **Non-US owner of a US single-member LLC** (e.g. a UK or EU resident): the LLC must file a **pro forma Form 1120 with Form 5472** each year. IRS guidance puts the penalty for a missing Form 5472 at **$25,000**. A US LLC usually adds cost and complexity for a solo dev using an MoR. Get advice before forming one.
- State filing fees, registered agents and annual reports vary by state. *Not researched.*
- **Selling to US platforms from outside the US:** US payers (Steam, US MoRs) normally run a **tax interview**. As a non-US individual (UK, EU and other treaty countries) you'd typically give a W-8BEN form to claim treaty treatment. itch.io notes that non-US sellers without a valid tax ID get the default **30%** withholding. *Check each platform's tax interview.*

### EU (orientation; rules differ by country)

- **Business form:** each country has a simple sole-trader form, e.g. Germany's *Einzelunternehmen* (with a *Gewerbeanmeldung* at the local trade office), France's *micro-entrepreneur* regime, the Netherlands' *eenmanszaak* (registered with the KvK). Limited companies (GmbH, SARL, BV) come with higher set-up and accounting costs.
- **Income tax and social contributions:** set by your country; the self-employed often pay social contributions that are a large share of profit. Ask a local accountant before the first sale.
- **VAT:** domestic registration thresholds differ by country. For digital sales to consumers in *other* EU countries, the €10,000 EU-wide threshold applies, after which you charge the buyer's country's VAT through the OSS — or let an MoR handle all of it. See [[VAT and Sales Tax for Software Sellers]].
- **Selling to US platforms:** same W-8BEN tax interview as above.

## Code signing and distribution ops

- Sign every release. Microsoft's options: **Azure Artifact Signing, about $10/month** (no hardware token, works in CI), or an OV certificate at about $150–300/yr. Expect SmartScreen warnings until reputation builds.
- Microsoft Store MSI/EXE submissions must be Authenticode-signed by you with a CA-trusted certificate. MSIX submissions are re-signed by Microsoft for free.
- Publish SHA-256 hashes of installers on your site.
- Auto-update options: your own updater (MSI/EXE), Store-managed (MSIX), `.appinstaller` (MSIX sold direct), or Steam.

## Support workflow (summary)

The full playbook, with templates, is in [[Customer Support and Refunds Playbook]].

| Need | Simple option |
|---|---|
| Email support | A support@ alias into a shared inbox or helpdesk, with saved replies |
| Community | Discord with `#support` and `#bugs` |
| Licence lookups | An admin page on your licence server (search by email/order ID) |
| Crash reports | An opt-in crash reporter; mention it in the privacy policy |
| Docs/FAQ | A static site or GitHub wiki; answer each repeated question once |
| Status | Pin a message or status page if the licence server goes down (offline grace means it rarely matters) |
| MoR escalations | Answer within 48 h. Polar and Stripe MP both expect this, and Stripe may refund without you if you don't |

## Changelogs and roadmap

- **Changelog:** dated, versioned, human-readable (Added / Changed / Fixed / Security). Link it from the app's About screen and the landing page. Use it to disclose telemetry, ownership or signing changes (the Bartender lesson). More in [[Post-Launch Updates and Pricing Changes]].
- **Roadmap board:** a public "Planned / In progress / Shipped" board (GitHub Projects, a Discord forum channel, or a voting board). Don't promise dates; let users vote; close the loop when you ship.
- **Steam:** post an event/news item for each release; it notifies followers.

## Decision guide

| Question | If… | Then |
|---|---|---|
| Write my own EULA or buy a template? | Low-risk utility under £30 | Adapt the template above; keep it short and honest |
| | Security tool, app holding sensitive data, B2B | Pay a lawyer for a review ([[Selling a Security App]]) |
| Simple form or company? | Profit under a few thousand a year | UK sole trader / US sole proprietor / your EU country's sole-trader form |
| | Steady profits, co-founder, or liability worries | Talk to an accountant about a UK Ltd, US LLC/S-corp or EU company form |
| US LLC? | Non-US resident using an MoR | Usually no |
| Need a cookie banner? | Cookie-free analytics, no ad pixels | Usually no in the UK/EU (check PECR / ePrivacy guidance); the US has no general cookie-consent law |
| Data-protection fee? | UK, and you process personal data (emails, licences) | Probably yes; run the ICO self-assessment (US and most EU countries: no fee) |
| Ready for subscription cancellation rules? | You sell any auto-renewing plan to consumers | Reminder emails, one-step online cancel and clear trial terms: before January 2027 for the UK DMCC regime, now for California-style US state laws and EU cancellation buttons |

## Worked example

> **Not legal or tax advice.** Prices for fees are those confirmed 2026-11-28 where stated; others are marked. £1 = $1.27 is an **assumption**.

**Setup.** Say you launch two example products: a **clipboard-history tray tool** (Free + Pro **£5.99 / $6.99 / €6.99** one-time) and a **notes app with cloud sync** (Pro **£24.99 / $29.99 / €27.99 a year** or **£59 lifetime**), both sold through Paddle on the own site, with the tray tool also on Steam at $6.99. The first table uses a sole trader in England; the second shows what changes in the US and the EU.

**1. Launch costs for the legal and ops layer, year one (UK sole trader)**

| Item | Cost | Status |
|---|---|---|
| ICO data protection fee, tier 1 | **£52** | Confirmed 2026-11-28 |
| Self Assessment registration | £0 | Free |
| Companies House (only if going Ltd) | £100 | From earlier pass |
| UK trademark, one class (class 9) for the notes app's name | ~£170 | **Not re-checked** |
| Code signing, Azure Artifact Signing ~$10/month | ~£94 | **Unverified** price |
| Solicitor review of the notes app's EULA and privacy policy (it holds user content) | £300–£800 | **Unverified** range |
| Steam Direct fee (tray tool) | $100 ≈ £79 | Recoupable after $1,000 gross (**not re-checked**) |
| **Total, sole trader, no Ltd** | **≈ £695–£1,195** | |

**Same layer elsewhere (orientation, not re-checked):**

| Item | US sole proprietor | EU sole trader (e.g. Germany, France) |
|---|---|---|
| Data-protection fee | None | Usually none |
| Business registration | Often none for a sole prop under your own name; a DBA filing if you use a trade name (state/county fee) | Local trade or business registration (often free to low cost) |
| Trademark, one class | USPTO ~$350 | EUIPO ~€850 (EU-wide) or a national office |
| Lawyer review | Similar range in USD | Similar range in EUR |
| Code signing, Steam fee | Same | Same |

Break-even on the legal layer alone: at **≈ £4.30** received per £5.99 Paddle sale, the low end needs about **162 tray-tool sales**; at **≈ £19.18** per notes-app renewal, about **37 subscribers**. These costs are deductible business expenses in all three regions; at a 26% UK set-aside (or a similar US/EU marginal rate) they cost you about three-quarters of the sticker.

**2. Refund policy maths.** A 30-day no-questions refund on the £24.99 plan, versus a Stripe-direct chargeback:

| Event | Cost to you |
|---|---|
| Refund through Paddle | You lose the ≈ £19.18 payout (Paddle fees on refunds: check your terms) |
| Chargeback on Stripe direct, not contested | £24.99 back to the buyer + **£20** dispute fee |
| Chargeback contested and lost | £24.99 + £20 + **£20** "countered" fee = **£64.99** |

A refund costs **£19.18**; a lost contested dispute costs **£64.99** — over three times as much.

**3. Subscription compliance for the £24.99 / $29.99 / €27.99 plan (target: ready by 2026-12-31; built to the UK DMCC list, which also covers most US state auto-renewal and EU cancellation-button rules).**
1. Checkout page: show "£24.99 a year (or the local price), renews automatically on <date>, cancel any time in Account → Billing" above the pay button.
2. Renewal reminder email 14–30 days before each annual renewal (Paddle sends renewal emails, timing **unverified**; check it against the regulations when published).
3. One-click cancel link in the app's Account screen and in every receipt email.
4. If you add a 7-day free trial: a reminder before it converts, and the cooling-off wording.
5. Changelog line: "Billing: renewal reminders and one-click cancel added".

The **£59 lifetime** plan isn't a subscription, so only the UK/EU 14-day cancellation consent applies.

## Legal basics for bots, Roblox games and SaaS

| Product | Documents you need | Platform rules on top |
|---|---|---|
| Discord bot (free or premium) | Terms of service and privacy policy linked in the bot's profile (required by Discord's developer terms for verified apps); data retention statement | Discord Developer Terms and Developer Policy; Monetisation Terms for Premium Apps; no unsolicited DMs ([[Discord Bot Security, Permissions and Abuse Prevention]]) |
| Roblox experience | None of your own for players beyond in-game rules; Roblox's Terms apply | Roblox Terms of Use, Community Standards, monetisation and age rules ([[Monetisation Policy, Safety and Age Rules]]) |
| SaaS | Terms, privacy policy, DPA for business customers, subprocessor list, cookie notice if using non-essential cookies | MoR's acceptable-use policy |
| Mobile app | Privacy policy, App Store privacy labels / Play data-safety form, account deletion | Store guidelines ([[Mobile Companion App Selling Tied to a Desktop Licence]]) |

### EU withdrawal function (from 2026-06-19)

Directive (EU) 2023/2673 added an online **withdrawal function** to the Consumer Rights Directive: traders selling to EU consumers online must provide an easy-to-find function (often described as a button) to withdraw from a contract where a withdrawal right exists. It applies from **2026-06-19**; several member states transposed late, and some law firms say it reaches non-EU traders targeting EU consumers. For software sold with immediate supply (where the buyer has given consent and acknowledgement), the withdrawal right is usually lost on download, but subscriptions and services may still be covered — check with your MoR or a lawyer (law-firm commentary via search, 2026-12-01).

## Common AI mistakes

| Mistake an AI makes | Correct approach |
|---|---|
| Copying another company's EULA | Write your own or use a lawyer-reviewed template; copied terms are a copyright and fit problem |
| One legal checklist for one country | UK, EU and US side by side; buyer location decides consumer law |
| "Digital purchases are non-refundable" in UK/EU | Only after express consent and acknowledgement of losing the 14-day right; faulty content rights remain |
| Forgetting a privacy policy for a Discord bot | Required for verified bots; state what is stored and for how long |
| Treating the DMCC regime as already in force | Reported for January 2027 with secondary legislation pending (2026-10) |
| Trademark search only on Google | Search UK IPO, USPTO, EUIPO and the main stores |

## What great looks like

A legal and ops setup is ready when:
- [ ] Terms/EULA, privacy policy and refund policy exist, are your own, and are linked from checkout.
- [ ] Consumer rules are covered for UK, EU (including the withdrawal function and 14-day digital content consent) and US buyers.
- [ ] Subscription duties (reminders, one-step cancel) are built before selling auto-renewing plans.
- [ ] Platform terms (Discord, Roblox, stores, MoR) are read and met.
- [ ] Business form and registrations are decided for the seller's home country, with an accountant check.

## Pitfalls

| Mistake | Fix |
|---|---|
| Copying a big company's EULA | It won't match your device limits or refund policy; write your own short one |
| Claiming to exclude statutory consumer rights (UK CRA, EU consumer law, some US state warranty rules) | You can't; say statutory rights are unaffected |
| No consent checkbox when selling direct | Buyers keep 14 days to cancel (and the period can extend up to 12 months if info is missing) |
| Privacy policy that doesn't match the app | List every processor and every data point; update it with each telemetry change |
| Silent ownership or telemetry change | Announce in the changelog first |
| Paying a website for an EIN | EINs are free from the IRS |
| Forming a US LLC "for Stripe" | Stripe and MoRs support UK, EU and many other non-US sellers; LLC adds Form 5472 risk ($25,000 penalty) |
| Using a platform's feature name ("Snipping Tool", "DLSS") or vendor logos in the product name | Trademark risk; pick your own name |

## Checklist

- [ ] EULA, privacy policy, refund policy live and linked in the nav and footer
- [ ] Trading name and contact address in the Terms (Paddle requirement)
- [ ] Consent checkbox + confirmation email wording (direct sales only)
- [ ] Data-protection registration checked (UK: ICO fee self-assessment; EU: national authority; US: none)
- [ ] About → Licences screen lists open-source components
- [ ] Changelog has a "Privacy / licensing" line every release
- [ ] Tax registration date in the calendar (UK Self Assessment, US estimated-tax dates, or your EU country's equivalent)
- [ ] Installer signed; SHA-256 hashes published
- [ ] Name searched for trademark conflicts

## Key takeaways

- Have an EULA, a privacy policy and a refund policy before the first sale. Paddle won't approve your domain without them.
- UK and EU digital content: 14 days to cancel, lost only with express consent + acknowledgement + supply starting. US: no federal right; your refund policy does the work.
- UK sole trader: register for Self Assessment by 5 Oct once trading income passes £1,000. MTD starts for incomes over £50k/£30k/£20k in 2026/27/28. A Ltd costs £100 to register, plus director ID verification; Corporation Tax is 19–25%.
- US sole proprietor: Schedule C + Schedule SE, quarterly estimated tax. A US LLC with a foreign owner means a yearly Form 5472 (with a big penalty if missed); usually unnecessary if you use an MoR.
- EU: register in your country's sole-trader form; an MoR removes cross-border VAT work.
- Sign releases; disclose any telemetry or ownership change before it ships.
- UK ICO fee for a solo seller: **£52 a year** (tier 1). Subscription cancellation rules: UK DMCC regime from **January 2027**, US state auto-renewal laws and EU cancellation buttons already in force.

## FAQ

**Do I need a solicitor before my first sale?**
For a low-risk utility like a clipboard or screenshot tool, the templates above adapted honestly are a reasonable start. For an app that holds sensitive user content or makes security claims, pay for a review of the EULA and privacy policy ([[Selling a Security App]]).

**Do I have to pay a data-protection fee as a one-person business?**
UK: probably. Sole traders who process personal data (buyer emails, licence activations) generally must pay the ICO unless exempt; tier 1 is **£52 a year** — run the ICO self-assessment to confirm. US and most EU countries: there's no equivalent general fee, but the GDPR (EU) and state privacy laws (US) still apply.

**Does Paddle's checkout cover the 14-day cancellation rule for me?**
Yes for sales Paddle makes — it is the seller and its consumer terms handle the withdrawal right for UK and EU buyers. Selling direct with Stripe, you need the unticked consent checkbox and the confirmation email wording above for UK/EU buyers.

**When do the new subscription rules start, and do they affect a one-time licence?**
The UK regime is reported for **January 2027** (exact day unverified until the regulations are made). It covers auto-renewing contracts like the £24.99/yr plan, not a £5.99 one-time licence or the £59 lifetime plan. US state auto-renewal laws and EU cancellation-button rules work the same way: subscriptions only.

**Can I show "was £9.99, now £5.99" during a Steam sale?**
On Steam the store shows its own discount from your normal price, which is fine. On your own site, only show a "was" price you genuinely charged for a meaningful period (in the EU, the lowest price of the previous 30 days). See [[Bundles and Sales Events]].

**Should I form a US LLC to sell to Americans?**
Usually no, if you live outside the US. An MoR sells in every US state for you, and a foreign-owned single-member LLC must file Form 5472 every year with a $25,000 penalty for missing it.

**Can I name the app after a platform feature, like "Snipping Tool Pro"?**
Avoid it. Platform feature names are usually the vendor's trademarks; pick your own name and search the UK IPO, USPTO, EUIPO and the stores first.

**What do I need to tell users if I add telemetry later?**
Update the privacy policy, add a changelog line before the release, and make it opt-in where consent is the lawful basis. See [[GDPR and Data Protection for Small Apps]].

## Unverified / changes fast

- ICO fee tier amounts. **Update 2026-11-28: confirmed** £52 / £78 / £3,763 (ico.org.uk); tier 2 turnover/staff limits not re-checked.
- DMCC Act 2024: commencement dates of the fake-review/drip-pricing rules (believed 2025-04-06) and of the subscription contracts regime. **Update 2026-11-28:** subscription regime reported for **January 2027** (PM announcement 2026-08-10; law-firm reporting 2026-10); exact day and final rules await secondary legislation and DBT guidance.
- Solicitor review cost range, trademark fee and Azure Artifact Signing price in the Worked example.
- UK IPO, USPTO and EUIPO trademark fees.
- US state rules (automatic-renewal laws, all-in pricing, refund-policy posting) and EU country rules (cancellation buttons, the EU withdrawal button's start date, business registration) were summarised from general knowledge, not re-checked this pass.
- US state LLC fees, registered agents, annual reports.
- 31 January filing deadline was not re-checked in this pass (standard).
- Update 2026-12-01: the EU withdrawal function applies from **2026-06-19** (Directive (EU) 2023/2673; law-firm commentary via search). Member-state transposition is uneven.
- Discord's requirement for a privacy policy and terms on verified apps is from the developer terms as remembered; re-read before verification.

## Real-world references

- [[Platform Policies and Guidelines Directory]] — Steam refund, Microsoft Store and MoR buyer terms in one place.
- [[Postmortems - Security Breaches in Password Managers and Auth]] — why a security app's privacy policy and security claims need care.
- [[Postmortems - Supply Chain and Update Failures]] — signing and update-channel failures behind the "disclose before you ship" rule.
- [[Official Documentation Directory]] — GOV.UK, ICO, IRS and FTC pages.
- https://ico.org.uk/for-organisations/data-protection-fee/ — ICO fee tiers (UK).
- https://www.gov.uk/online-and-distance-selling-for-businesses — UK distance selling rules.
- https://commission.europa.eu/law/law-topic/consumer-protection-law/consumer-contract-law/consumer-rights-directive_en — EU Consumer Rights Directive.
- https://www.ftc.gov/business-guidance — FTC business guidance on advertising, reviews and pricing (US).
- https://store.steampowered.com/steam_refunds/ — Steam refund rule.

## Sources

- https://www.gov.uk/government/publications/income-tax-increasing-the-trading-allowance/increasing-the-trading-allowance — £3,000 from 2027-04-06 (checked 2026-11)

- https://www.gov.uk/set-up-sole-trader
- https://www.gov.uk/register-for-self-assessment/self-employed
- https://www.gov.uk/guidance/check-if-youre-eligible-for-making-tax-digital-for-income-tax
- https://www.gov.uk/limited-company-formation/register-your-company
- https://www.gov.uk/corporation-tax-rates
- https://www.gov.uk/vat-registration/when-to-register
- https://www.gov.uk/online-and-distance-selling-for-businesses
- https://www.legislation.gov.uk/uksi/2013/3134/regulation/30
- https://www.legislation.gov.uk/uksi/2013/3134/regulation/37
- https://ico.org.uk/for-organisations/data-protection-fee/ — tier 1 £52 (turnover ≤ £632k or ≤ 10 staff), tier 2 £78, tier 3 £3,763, since 2025-02-17 (checked 2026-11-28)
- DMCC subscription regime timing — government consultation response 2026-04-02 (spring 2027); PM announcement 2026-08-10 (January 2027); law-firm briefings from Latham & Watkins, Lewis Silkin and DWF, 2026-10 (checked 2026-11-28; URLs not recorded)
- https://stripe.com/gb/pricing — dispute £20 + £20 countered fee, refunded if you win (checked 2026-11-28)
- https://www.paddle.com/legal/invoiced-consumer-terms
- https://www.paddle.com/help/start/account-verification/what-is-domain-verification
- https://docs.stripe.com/payments/managed-payments/eligibility
- https://www.irs.gov/businesses/small-businesses-self-employed/sole-proprietorships
- https://www.irs.gov/businesses/small-businesses-self-employed/single-member-limited-liability-companies
- https://www.irs.gov/businesses/small-businesses-self-employed/get-an-employer-identification-number
- https://www.irs.gov/pub/irs-pdf/i5472.pdf
- https://www.irs.gov/irm/part8/irm_08-011-005
- https://itch.io/docs/creators/payments
- https://store.steampowered.com/steam_refunds/
- https://polar.sh/docs/merchant-of-record/fees
- https://stripe.com/gb/pricing
- https://cleanshot.com/pricing
- https://bitsum.com/?p=4708
- https://justgetflux.com/faq.html
- https://lgug2z.com/articles/my-first-month-selling-commercial-use-software-licenses/
- https://www.macrumors.com/2024/06/04/bartender-mac-app-new-owner/
- https://9to5mac.com/2024/06/06/bartenders-developer-confirms-apps-acquisition/
- https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/choose-distribution-path
- https://learn.microsoft.com/en-us/windows/apps/publish/get-started
- https://www.hoganlovells.com/en/publications/eu-consumer-protection-law-update-new-mandatory-withdrawal-button-what-online-traders-need-to-know — EU withdrawal button from 2026-06-19 (search summary, 2026-12-01).
- https://www.lewissilkin.com/passle/102o14n — UK subscription regime reported for January 2027 (search summary, 2026-12-01).

## Related

- [[Selling Apps MOC]]
- [[UK Tax and Business Basics for Selling Software]]
- [[VAT and Sales Tax for Software Sellers]]
- [[GDPR and Data Protection for Small Apps]]
- [[Open Source, Closed Source and Licences]]
- [[Customer Support and Refunds Playbook]]
- [[Licensing and Anti-Piracy]]
- [[Dark Patterns and Ethical Monetization]]
- [[Selling a Security App]]
- [[Discord Bot Security, Permissions and Abuse Prevention]]
- [[Monetisation Policy, Safety and Age Rules]]
