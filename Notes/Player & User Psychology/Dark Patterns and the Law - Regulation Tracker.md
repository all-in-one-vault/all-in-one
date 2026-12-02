---
created: 2026-11-27
updated: 2026-12-01
tags: [psychology, ethics, law, monetisation]
source: claude-chat
cssclasses: [sec-psych]
type: reference
summary: "A 2026 tracker of the laws, regulator cases and platform rules that cover dark patterns, subscriptions, loot boxes, virtual currency and minors (US FTC/ROSCA/COPPA, EU UCPD/DSA/CPC/Digital Fairness Act, UK DMCC/Children's Code, Belgium, Brazil, Australia, Korea, Apple, Google, Roblox), with what each means for a small game or app."
use-when: ["checking if a monetisation or retention feature is legal in the US, EU or UK", "adding loot boxes, eggs or virtual currency", "building a subscription or free trial", "launching a game or app children may use", "answering 'what changed in 2025-2026?' about dark-pattern law"]
stack: [legal, monetisation, roblox, web, desktop, mobile]
level: intermediate
verified: 2026-11-28
---

# Dark Patterns and the Law - Regulation Tracker

> [!summary] TL;DR
> - This is **not legal advice**. It is a map so you know which rules to read and when to ask a lawyer.
> - **Everywhere:** show real prices, get clear consent before charging, make cancelling as easy as signing up, never fake scarcity or urgency, and disclose odds for anything paid and random.
> - **US:** the FTC uses Section 5 + ROSCA + COPPA. Big cases: Epic ($520M, 2022–2023), HoYoverse ($20M, 2025), Amazon Prime ($2.5B, 2025). The 2024 click-to-cancel rule was **vacated 2025-07-08**, but enforcement continues and states have their own auto-renewal laws.
> - **EU:** the UCPD and DSA Article 25 already ban many dark patterns; CPC regulators published **virtual currency principles (2025-03-21)**; the **Digital Fairness Act** proposal (2026-11) would ban paid loot boxes and pay-to-win for minors, force real-money prices, and fine up to 6% of global turnover. Not law yet.
> - **Loot boxes:** banned for minors in **Brazil** (from 2026-03-17), treated as gambling in **Belgium**, age-rated M/15+ in **Australia** (from 2024-09-22), odds disclosure required by law in **South Korea** (from 2024-03-22) and by **Apple, Google and Roblox** policy.
> - For Roblox creators the platform rules ([[Monetisation Policy, Safety and Age Rules]]) are the strictest thing that will actually be enforced on you first.
> - **Re-checked 2026-11-28:** DFA formally adopted by the Commission **2026-11-11** as COM(2026) 1100 (now with Parliament and Council); FTC click-to-cancel ANPRM **March 2026**, no proposed rule found; amended COPPA Rule compliance date **2026-04-22** confirmed; UK subscription regime now targeted for **spring 2027**; Brazil's decree lets games **verify age or ship a loot-box-free version** for minors. See "2026 change log" below.

## Use this note when

- You need to know which law or platform rule covers a feature.
- You are selling to the EU/UK or to kids.
- **Read instead:** design-level ethics and examples → [[Dark Patterns and Ethical Monetization]]; privacy and consent → [[GDPR and Data Protection for Small Apps]]; general indie legal setup → [[Legal and Ops for Indie Software]]; tax → [[VAT and Sales Tax for Software Sellers]].

## United States

| Rule / body | What it covers | Status (2026-11) |
|---|---|---|
| FTC Act Section 5 | "Unfair or deceptive acts or practices", the basis of most dark-pattern cases | Active |
| ROSCA (Restore Online Shoppers' Confidence Act, 2010) | Online subscriptions: clear terms before billing, express informed consent, simple cancellation | Active; main tool after click-to-cancel was vacated |
| Negative Option ("click-to-cancel") Rule, 2024 | Cancel as easy as sign-up, consent rules | **Vacated** by the 8th Circuit on 2025-07-08 (procedural grounds). FTC restarted rulemaking (ANPRM early 2026). No replacement rule yet |
| COPPA (and amended COPPA Rule) | Data from children under 13; parental consent | Active. Amended rule finalised 2025; compliance deadline reported as 2026-04-22 (**verify**) |
| State auto-renewal laws (e.g. California) | Renewal reminders, online cancel, consent | Active; vary by state |
| FTC staff report "Bringing Dark Patterns to Light" (2022) | Catalogue of patterns the FTC considers deceptive | Guidance |

**Key cases**

- **Epic Games (Fortnite)**: $275M COPPA penalty + $245M refunds for dark patterns (confusing button layout causing accidental purchases, charging without consent, locking accounts after chargebacks). Finalised March 2023; refunds sent from Dec 2024.
- **HoYoverse / Cognosphere (Genshin Impact)**, Jan 2025: $20M. Alleged: marketed to kids, loot boxes with confusing virtual currency and misleading odds. Order: no loot box sales to under-16s without parental consent; loot boxes bought with virtual currency must also be buyable directly with dollars; disclose odds and exchange rates.
- **Amazon Prime**, Sept 2025: $2.5B ($1B civil penalty + $1.5B refunds to about 35M customers). Alleged: dark patterns to enrol users and a deliberately hard cancellation flow. Amazon did not admit wrongdoing.
- Pattern across cases: **unclear purchase buttons, currency fog, hidden odds, no consent, hard exits, kids**.

## European Union

| Rule | What it covers | Status (2026-11) |
|---|---|---|
| Unfair Commercial Practices Directive (2005/29/EC) | Misleading/aggressive practices; Annex I blacklist includes "buy now" pressure aimed at children and false "limited time" claims | Active |
| Consumer Rights Directive | Pre-contract info, 14-day withdrawal (digital content: lost once you start with consent) | Active |
| Digital Services Act Art. 25 | Online platforms must not design interfaces that deceive or manipulate | Applies since 2024-02-17 |
| DSA Art. 28 + Commission guidelines on minors (final July 2025) | High privacy/safety for minors on platforms; guidelines ask for streaks, autoplay and push notifications off by default for minors and restrictions on loot boxes and certain virtual currencies (re-checked via law-firm summaries 2026-12-01; see "Additions found 2026-12-01") | Active; guidelines used to assess compliance |
| CPC Network Key Principles on In-game Virtual Currencies | Show real-money prices; don't obscure cost; avoid forcing currency bundles that leave leftovers; withdrawal rights; child-friendly info and defaults | Published 2025-03-21; non-binding but shows how regulators read the law. Prompted partly by the Star Stable Online case |
| AI Act Art. 5 | Bans AI systems using manipulative or exploitative techniques that cause significant harm, including exploiting age | Prohibitions apply since 2025-02-02 |
| GDPR + ePrivacy | Consent must be freely given; no pre-ticked boxes; cookie banners must allow equal "reject" | Active |
| **Digital Fairness Act (proposal)** | See below | Proposed 2026-11 (reported as 10–11 Nov) |

### Digital Fairness Act proposal (2026-11), as reported

- A **regulation** replacing the 2005 UCPD's national variations with one directly applicable rulebook; applies to any trader targeting EU consumers.
- **Paid loot boxes** ("paid-for variable reward systems": loot boxes, wheels, card packs) must disclose odds, are **banned for under-18s**, and can be disabled by all players. Free random rewards are not covered.
- **Pay-to-win / pay-to-progress** banned for minors.
- **Virtual currency** must show its real-money value; paid currency off by default for minors unless a parent approves.
- **Dark patterns**: general ban plus an annex of always-banned practices (reported examples: false low-stock claims, pre-ticked add-ons, nagging pop-ups). The Commission can extend the list.
- **Subscriptions**: trials cannot become paid without active acceptance; renewal reminders; online cancel in a few clicks; a termination button; right to reach a human.
- **Addictive design**: adults must be able to turn off features designed or reasonably expected to encourage compulsive use (whether this covers streaks/infinite scroll specifically is not confirmed).
- Personalised pricing barred where it could harm minors or vulnerable consumers; influencer disclosure.
- Fines up to **6% of global turnover**. Commission estimate: €88.4B less consumer harm over ten years.
- Next: European Parliament and Council negotiation; **years** before it applies. Design for it now anyway, because it matches what regulators already push for under the UCPD.

## United Kingdom

| Rule | What it covers | Status |
|---|---|---|
| Digital Markets, Competition and Consumers Act 2024 | CMA can fine directly for consumer law breaches, up to 10% of global turnover; bans fake reviews and drip pricing; new subscription contract rules | Consumer enforcement powers from 2025-04-06; subscription rules due later (timing **unverified**) |
| ICO Age Appropriate Design Code (Children's Code) | Standard on **nudge techniques**: don't nudge children to weaken privacy or extend use | Since 2021 |
| Online Safety Act 2023 | Child safety duties for user-to-user services (relevant to games with chat/UGC) | Illegal-harms duties from 2025-03; Ofcom Protection of Children Codes in force **2025-07-25** (further phases 2026) |
| Loot boxes | No ban; government relies on industry principles (2023) for parental controls, odds disclosure and no sales to under-18s without consent | Self-regulation |

## Other countries (loot boxes and kids)

| Country | Rule | Date |
|---|---|---|
| Belgium | Gaming Commission treats paid loot boxes as illegal gambling | 2018 (enforcement patchy) |
| Netherlands | Earlier ruling against EA overturned by the Council of State | 2022 |
| Brazil | ECA Digital (Law 15.211/2025) bans loot boxes in games aimed at or likely accessed by minors; requires real age assurance; ANPD can fine up to R$50M per violation | Signed 2025-09-17, in force 2026-03-17. Scope for adult-rated games reported inconsistently |
| Australia | Games with paid loot boxes rated at least M; simulated gambling R18+ | 2024-09-22 |
| South Korea | Legal duty to disclose probability-item odds | 2024-03-22 |
| China | Odds disclosure required since 2016-2017; further draft rules 2023 | Active |
| Japan | "Kompu gacha" (complete-a-set gacha) banned under the premiums law | 2012 |

## Platform rules (enforced first, in practice)

| Platform | Rule |
|---|---|
| Apple App Store (guideline 3.1.1) | Apps offering loot boxes must disclose odds before purchase |
| Google Play | Odds disclosure for randomised paid items |
| Roblox | Odds before purchase for anything random bought directly or indirectly with Robux (incl. luck boosts and pity); `PolicyService` restrictions; Kids/Select eligibility; media-feed rule from 2026-08-25. See [[Monetisation Policy, Safety and Age Rules]] |
| Steam | Valve bans paid key-for-crate gambling outside its rules (community market rules change; **verify**) |
| PEGI / ESRB | "In-game purchases (includes random items)" content descriptors since 2020 |

## What applies to my product?

| Product | Must-dos |
|---|---|
| Roblox simulator with eggs | Roblox odds policy, PolicyService, no paid-only power, kid-safe UX; EU/Brazil rules will push toward no paid randomness for minors |
| Web SaaS with trial | ROSCA-style consent and cancel, state auto-renewal reminders, EU withdrawal rights and (future) DFA cancel button, GDPR consent |
| Desktop utility, one-time licence | Clear price incl. tax, honest trial, refund policy, no pre-ticked bundles in the installer |
| Desktop app with subscription | All the SaaS items + easy cancel from inside the app or account page |
| Security tool (2FA app, password manager, encryptor) | Above + no fear-based upsells; security-relevant claims must be true |
| Discord bot with premium | Clear per-server price and billing period, easy cancel from the dashboard, Discord's own monetisation terms if you sell through Discord, COPPA-style care if servers are aimed at kids |
| Mobile game | Apple/Google odds rules, age ratings, COPPA if under-13s, EU virtual currency principles |

## 2026 change log (re-checked 2026-11-28)

These entries update the tables above. Where they differ, trust this section and its sources.

| Date | Jurisdiction | Change | What it means for a small dev |
|---|---|---|---|
| 2026-01 (draft to OIRA 2026-01-30) → 2026-03-11/13 | US | FTC published an **Advance Notice of Proposed Rulemaking** on the Negative Option Rule, asking whether to re-adopt parts of the vacated click-to-cancel rule, alternatives and exemptions. Comments closed **2026-04-13**. No proposed rule was found in searches on 2026-11-28 | Nothing new to comply with yet, but ROSCA enforcement continues. Build simple online cancel anyway |
| 2026-03-17 / 2026-03-18 | Brazil | Digital ECA in force after the grace period; implementing decree (No. 12,880/2026, per law-firm summaries) published 2026-03-18. Games with loot boxes must **verify age or offer a version without loot boxes** to children and teens, tied to the age rating; verification isn't needed if loot boxes are off by default. Sanctions reportedly from **November 2026**, formal compliance checks from **January 2027** | If Brazilian kids can play, either age-gate paid random items or switch them off for unverified players. On Roblox, `PolicyService` and Roblox's own rules usually handle this, but check |
| 2026-04-02 | UK | Department for Business and Trade response on the DMCC **subscription contracts regime**: start now targeted for **spring 2027** (previously autumn 2026). Keeps the 14-day initial cooling-off; adds a renewal cooling-off; rejects tacit waivers. Government estimate: 9.7M unwanted subscriptions costing about £1.6B a year. One firm reported January 2027 (outlier) | Plan reminders before renewals, easy cancel and a renewal refund window into any UK subscription now |
| 2026-04-22 | US | **Amended COPPA Rule** full compliance date (rule effective 2025-06-23). Adds separate verifiable parental consent for disclosing kids' data to third parties (including for targeted ads), a written data retention policy and a written security programme (from knowledge of the 2025 final rule) | If under-13s may use your game or app, don't share their data with ad networks without separate consent; write the retention policy |
| 2026-10 to 2026-11 | Brazil | ANPD asked by the Ministry of Justice to monitor games with loot boxes that haven't added age verification (government note) | Enforcement is active, not theoretical |
| 2026-11-11 | EU | Commission **adopted the Digital Fairness Act proposal**, COM(2026) 1100, procedure 2026/0356(COD). A regulation (directly applicable), replacing the UCPD. Reported scope: addictive design, subscriptions, personalised practices, AI-assisted shopping; fines up to 6% of worldwide turnover. Sent to Parliament and Council; an earlier forecast put final adoption in **late 2027** at the earliest | The contents trailed in the leaks (loot boxes, virtual currency prices, cancel button) should be checked against the adopted text, but the direction is settled |

### Additions found 2026-12-01

| Date | Jurisdiction | Change | What it means for a small dev |
|---|---|---|---|
| 2025-07-14 (final guidelines; draft 2025-05-13) | EU | Commission **guidelines on protecting minors under DSA Article 28**. Voluntary, but the Commission uses them to assess compliance. They ask online platforms to switch **off by default** for minors features that contribute to excessive use (communication **streaks**, ephemeral content, read receipts, **autoplay, push notifications**), remove persuasive design aimed mainly at engagement, and restrict practices exploiting minors' commercial inexperience (manipulative ads, **loot boxes**, certain **virtual currencies**) | Applies to online platforms (user-to-user services), which includes many games with UGC or chat and community apps. Build age-based defaults now |
| 2025-07-25 | UK | Ofcom **Protection of Children Codes** in force under the Online Safety Act; children's risk assessments were due 2025-07-24. Following the codes is a safe harbour; highly effective age assurance required where harmful content is allowed | Games and apps with chat or UGC likely accessed by UK children need a children's risk assessment and safety measures |
| 2025-12-23 → 2026-05/06 → 2026-07 | US (Texas) | Texas **App Store Accountability Act** enjoined by a federal judge (2025-12-23), then the Fifth Circuit stayed the injunction (reported 2026-05-28; formally June 2026) and the Supreme Court let the law stand for now (July 2026). Litigation continues | App stores must age-verify and get parental consent for minors in Texas; developers receive age-category signals from the stores and must respect them |
| 2026 | US (Utah, Alabama, Louisiana) | Utah's app-store law compliance moved to **2027-05-06** (private lawsuits only); Alabama enacted a similar law effective **2027-01-01**; Louisiana amended its law in 2026 (status not confirmed) | Plan to read app-store age signals (Apple Declared Age Range, Google Play Age Signals) in mobile apps |
| 2026 → 2027-01-01 | US (Vermont, Nebraska) | State **Age-Appropriate Design Codes**: Vermont (S.69) effective **2027-01-01**; Nebraska reported effective in **2026** (sources disagree on the date). Both face or expect court challenges | Design-code duties (high privacy defaults, limits on engagement features for minors) are spreading state by state |
| 2026-02-09 → 2026-09-22 | Platform (Discord) | Discord announced **teen-by-default** settings and global age assurance (2026-02-09), delayed the global rollout (2026-02-24), then started it on **2026-09-22**. Over 90% of users are said to be age-grouped without an ID or selfie | Bots and Activities should assume teen-default settings; age-restricted features need Discord's own age gates |

### Children's design: UK / EU / US side by side (2026-12)

| Duty | UK | EU | US |
|---|---|---|---|
| Who counts as a child | Under 18 (ICO Children's Code, Online Safety Act) | Under 18 (DSA Art. 28); GDPR consent age 13–16 by country | Under 13 (COPPA); state laws often under 18 |
| Privacy defaults | High privacy by default; geolocation off; profiling off (ICO) | High privacy, safety and security by default (DSA Art. 28 + guidelines); no profiling-based ads to minors (DSA Art. 28(2)) | Verifiable parental consent before collecting data from under-13s; separate consent for third-party disclosure (amended COPPA, 2026-04-22) |
| Engagement features | ICO nudge standard: no nudges to extend use or weaken privacy | Streaks, autoplay, push off by default for minors (guidelines) | State design codes and addictive-feed laws (patchwork, much in litigation) |
| Paid randomness / currency | Industry principles; no purchase by under-18s without parental consent | Restrict loot boxes and intermediate currencies (guidelines); DFA proposal would ban paid loot boxes for minors | No general rule; FTC orders (HoYoverse) as a template |
| Age assurance | "Highly effective" age assurance where harmful content is allowed (Ofcom) | Proportionate age assurance; EU age-verification app pilots (from knowledge) | App-store age laws (Texas in effect; Utah 2027; Alabama 2027) |
| Enforcer | ICO, Ofcom, CMA | Commission (very large platforms), national Digital Services Coordinators, consumer authorities | FTC, state attorneys general, private suits (Utah) |

### How the DFA fits with what already applies

The DFA is a proposal, but most of its reported contents restate how regulators already read the 2005 UCPD and the CPC virtual currency principles. So a practice the DFA would ban outright (fake low-stock claims, pre-ticked add-ons, hidden real-money prices) is usually already challengeable today. The genuinely new parts are the **minors' loot box and pay-to-win bans**, the **cancel button**, the **addictive design opt-out** and the **6% fine** level.

## Worked example

**Launching a Pro subscription for an example recipe web app (SaaS) to UK, EU and US buyers, using Paddle as merchant of record.**

**The plan:** $3.99 / £2.99 / €3.49 a month or $29 / £24 / €27 a year, 14-day free trial, card required at trial start.

**Requirements map:**

| Step | UK (CRA 2015, CCRs 2013, DMCC from spring 2027) | EU (CRD, UCPD, future DFA) | US (ROSCA, state laws like California's ARL) | Design decision |
|---|---|---|---|---|
| Price display | Total price incl. VAT, no drip pricing (DMCC since 2025-04-06) | Total price incl. VAT | Price and billing frequency clear | "£24 per year, billed after your 14-day trial" (or the buyer's local price, e.g. "$29 per year") next to the button |
| Consent to charge | Express agreement | Express agreement | Express informed consent to the recurring charge (ROSCA) | Unticked checkbox: "I agree to be charged £24/year after the trial unless I cancel" (local price shown) |
| Withdrawal | 14 days, unless express consent to immediate supply with acknowledgement of loss | 14 days, same exception | No federal right; state rules vary | Offer a 14-day refund anyway; simpler and kinder |
| Trial ending | Reminder before charge (DMCC regime, from spring 2027) | Reminder expected under DFA; good practice now | Several states require trial-end notices | Email + in-app notice 3 days before the first charge |
| Renewal | Renewal reminder and renewal cooling-off (from spring 2027) | DFA proposal reportedly requires reminders | California ARL: annual renewal notice (from knowledge) | Email 7–14 days before each annual renewal |
| Cancel | Easy online exit (regime) | DFA "termination button" proposal | ROSCA "simple mechanism"; FTC Amazon case | "Cancel subscription" in Settings → Account, two clicks, no retention maze; one optional "why?" question |
| Record | Keep evidence of consent | Same | Same | Log timestamp, price shown, checkbox text version |

**Events to log (for your records, not marketing):**

| Event | Stored |
|---|---|
| `trial_started` | timestamp, plan, consent text version |
| `trial_reminder_sent` | timestamp, channel |
| `subscription_charged` | timestamp, amount, currency |
| `renewal_reminder_sent` | timestamp |
| `cancel_clicked` / `cancel_completed` | timestamp, clicks taken (target: 2) |
| `refund_issued` | reason category |

**Guardrail metric:** cancel_completed ÷ cancel_clicked should be near 100%. If it's lower, your cancel flow is losing people who wanted to leave, which is exactly what the FTC's Amazon case was about.

**Not legal advice:** check Paddle's own checkout terms (they handle VAT and some consumer notices as merchant of record) and get a lawyer's review before launching subscriptions at scale ([[Legal and Ops for Indie Software]]).

## Second worked example: shipping a pet-egg game to UK, EU, US and Brazil players

**Product:** a mobile and Roblox pet game with eggs bought with soft coins (earned) and premium gems (bought). Players are likely to include children.

| Step | Requirement driver | Design decision |
|---|---|---|
| 1. Age signal | Roblox `PolicyService`; app-store age signals (Texas law in effect; Apple/Google age APIs); Brazil ECA Digital | Treat unknown age as minor. On Roblox, check `ArePaidRandomItemsRestricted`; on mobile, read the store's age range where available |
| 2. Remove the second currency | CPC virtual currency principles (EU); CMA price transparency (UK); FTC currency-fog cases (US) | Eggs priced directly in Robux / local currency, or in earned coins; gems removed |
| 3. Paid eggs for minors | Brazil (verify age or offer a version without loot boxes); EU DSA guidelines; DFA proposal; UK industry principles | Paid eggs hidden for minors and unverified users; free eggs (earned coins) and direct-buy pets remain |
| 4. Odds and pity | Roblox policy; Apple 3.1.1; Google Play; South Korea law (if published there) | Odds panel generated from server weights, pity shown with average and worst-case cost |
| 5. Engagement defaults for minors | EU DSA guidelines; ICO nudge standard | Daily-reward reminders and streak display off by default for minors; restock timers free to check |
| 6. Offers and timers | UCPD / DMCC blacklists; FTC Section 5 | Server-side end dates only; no reference prices that never existed |
| 7. Data | COPPA (under-13s, US); GDPR / UK GDPR | No third-party ad SDK data sharing for children without separate parental consent; analytics minimised |
| 8. Evidence | All | Keep a compliance log: odds versions, policy-check failure rates, consent text versions |

**Guardrail metrics:** share of paid-egg revenue from accounts flagged restricted (must be zero), purchase-after-loss rate, refund requests, and complaints mentioning children.

## What great looks like (compliance acceptance checklist)

- [ ] A one-page "where we sell and to whom" map (regions × age groups × features)
- [ ] Age signal read from the platform (Roblox `PolicyService`, store age APIs, Discord age groups); unknown = minor
- [ ] Paid randomness off for minors and unverified users; direct-buy alternative available
- [ ] Engagement features (streaks, push, autoplay) off by default for minors, with a switch for everyone
- [ ] Real prices visible; one currency layer at most; no forced leftover currency
- [ ] Trials and renewals: consent logged, reminders sent, cancel in ≤ 2 clicks
- [ ] Children's risk assessment written if there's chat or UGC and UK children may use it
- [ ] This tracker re-checked before launch and every quarter

## Common AI mistakes with dark-pattern law

- **Treating the DFA as in force.** It is a proposal (adopted by the Commission 2026-11-11); existing UCPD, DSA and national laws already apply.
- **Saying "click-to-cancel is the law in the US".** The 2024 rule was vacated; ROSCA and state laws apply.
- **Only reading US law** for a product sold worldwide.
- **Assuming "not aimed at kids" means children's rules don't apply.** UK, EU and Brazil rules use "likely to be accessed by" tests.
- **Quoting fines as if they apply to small developers automatically.** Fines are maximums; the real risk for small developers is platform removal and store rejection.
- **Giving legal advice.** Point to the rule and recommend a lawyer for launch-critical decisions.

## Pitfalls

- **"I'm too small to be noticed."** Fix: platforms enforce automatically and players report; Roblox removes experiences without warning.
- **Reading only US law.** Fix: if EU or UK users can buy, EU/UK consumer law applies to you.
- **Assuming a proposal is law (or that it is not coming).** Fix: build to the DFA direction now; it mostly codifies existing regulator views.
- **Pre-ticked installer offers.** Fix: never bundle; it is a classic dark pattern and an antivirus false-positive trigger ([[Antivirus False Positives]]).
- **No record of consent.** Fix: log when and how users agreed to recurring charges.

## Checklist

- [ ] Real-money price visible on every purchase, including virtual currency
- [ ] Odds shown for paid random items; disabled or replaced for minors and restricted regions
- [ ] Explicit consent before first charge and before trial converts
- [ ] Renewal reminder email before annual renewals
- [ ] Cancel online in a few clicks; no retention maze
- [ ] No fake scarcity, fake timers, confirmshaming or pre-ticked add-ons
- [ ] Children: parental controls respected, no nudges to extend play or spend
- [ ] Terms, refund policy and contact details easy to find
- [ ] Consent records stored (timestamp, price shown, consent text version)
- [ ] Brazil: paid random items age-gated or off by default for unverified players (if Brazilian minors can play)

## FAQ

**Is the Digital Fairness Act law yet?**
No. The Commission adopted the proposal on 2026-11-11; Parliament and Council still have to agree a text. Earlier forecasts put final adoption around late 2027, then a transition period. Design for it now.

**Is click-to-cancel dead in the US?**
The 2024 rule was vacated in July 2025. The FTC started over with an ANPRM in March 2026, and ROSCA cases continue. State auto-renewal laws (like California's) still apply.

**Do UK subscription rules apply to me now?**
The new DMCC subscription regime isn't in force; the target is spring 2027. The existing 14-day cancellation rules, the Consumer Rights Act and the CMA's direct fining powers (since 2025-04-06) do apply.

**Can a Roblox game sell eggs to kids in Brazil?**
Brazil requires age verification or a loot-box-free version for minors. Roblox's platform rules and `PolicyService` flags are the first layer; follow them and fail closed ([[Monetisation Policy, Safety and Age Rules]]).

**Does COPPA apply to a developer outside the US (UK, EU or elsewhere)?**
If your game or app is aimed at US children under 13, or you know you collect their data, yes. Most Roblox creators rely on Roblox for data handling, but your own analytics or Discord bots can still collect data.

**Are free random rewards (daily spins) regulated?**
Generally not as loot boxes when no money or paid currency is involved. Reported DFA text covers paid-for variable rewards. Still show odds; it's good practice and builds trust.

**What's the smallest set of rules that keeps me safe everywhere?**
Real prices, clear consent, odds shown, easy cancel, reminders before charges, no fake urgency, and kid-safe defaults. That matches US, UK, EU and platform rules as of 2026-11.

**Do the EU rules on streaks and push notifications apply to my game?**
The DSA Article 28 guidelines apply to online platforms (services that store and share user content, such as games with UGC or public chat and community apps) accessible to minors. A single-player game without UGC is less likely to be in scope, but the same defaults are good practice and match the UK ICO nudge standard.

**What do the US app-store age laws mean for a developer?**
Where they are in force (Texas, with others from 2027), the app stores verify age and pass an age category to developers. Read the signal through the store's API and use it to switch off features for minors.

**Where do I check for updates?**
The EU Legislative Train page for the DFA, the FTC press releases, GOV.UK DBT pages and the [[Platform Policies and Guidelines Directory]].

## Unverified / changes fast

- DFA content is from press coverage of the 2026-11 proposal; read the official text before relying on details. Final law could differ a lot.
- COPPA amended-rule compliance date, UK subscription-rule start date, and EU minors guidelines details were not re-checked.
- Brazil's scope for adult-rated games is reported differently by different sources.
- Click-to-cancel rulemaking may produce a new rule at any time.
- *Update 2026-11-28:* COPPA compliance date (2026-04-22) and UK subscription timing (spring 2027) are now confirmed by multiple secondary sources; the official GOV.UK commencement regulations were not read. The DFA adopted text (COM(2026) 1100) was not read directly; contents are from law-firm summaries. The FTC ANPRM date is reported as 11 or 13 March 2026.
- Brazil decree number and enforcement timetable come from law-firm summaries.
- Amended COPPA Rule contents (separate consent for third-party disclosure, retention policy, security programme) are from knowledge.
- *Added 2026-12-01:* US state law dates (Texas stay timing, Utah 2027-05-06, Alabama 2027-01-01, Vermont 2027-01-01, Nebraska 2026) come from law-firm and press summaries that disagree in places; Louisiana status unknown. DSA Art. 28 guideline contents come from law-firm summaries, not the guideline text. Discord's rollout date (2026-09-22) is from press coverage. Apple and Google age-signal API names are from knowledge.

## Real-world references

- [[Platform Policies and Guidelines Directory]]: ICO, CMA, DMCC Act, Consumer Rights Act, Online Safety Act and store policy links.
- [[Legal and Ops for Indie Software]]: a seller's legal setup; for UK-based sellers also [[UK Tax and Business Basics for Selling Software]].
- [[Subscriptions vs One-Time vs Lifetime Deals]]: the business side of the subscription choice.
- EU Legislative Train, Digital Fairness Act: https://www.europarl.europa.eu/legislative-train/theme-protecting-our-democracy-upholding-our-values/file-digital-fairness-act
- FTC, "Bringing Dark Patterns to Light" staff report (2022): https://www.ftc.gov/reports/bringing-dark-patterns-light (URL from knowledge)
- Federal Register, amended COPPA Rule (2025-04-22): https://www.federalregister.gov/documents/2025/04/22/2025-05904/childrens-online-privacy-protection-rule
- CMA, Unfair commercial practices guidance (CMA207): https://www.gov.uk/government/publications/unfair-commercial-practices-cma207
- ICO, Age Appropriate Design Code: https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/childrens-information/childrens-code-guidance-and-resources/ (URL from knowledge)

## Sources

- https://thenextweb.com/news/eu-digital-fairness-act-loot-boxes-dark-patterns (DFA contents, 6% fines, €88.4B estimate; checked 2026-11)
- https://www.pocketgamer.biz/leaked-eu-proposal-targets-loot-boxes-and-addictive-game-design (DFA leak; checked 2026-11)
- https://www.europarl.europa.eu/legislative-train/theme-protecting-our-democracy-upholding-our-values/file-digital-fairness-act (legislative status)
- https://www.beuc.eu/sites/default/files/publications/BEUC-X-2026-019_Checklist_Towards_the_Digital_Fairness_Act.pdf (consumer group position)
- https://www.reedsmith.com/en/perspectives/2025/03/qas-on-the-eu-consumer-protection-authorities-joint-guidance-paper (CPC virtual currency principles; checked 2026-11)
- https://techinsights.linklaters.com/post/102k6t4/game-changer-eu-introduces-consumer-protection-guidance-for-in-game-virtual-curr
- https://commission.europa.eu/news-and-media/news/european-commission-hosts-stakeholders-talks-application-cpc-networks-key-principles-games-virtual-2025-06-03_en (2025-06-03 workshop)
- https://ftc.gov/business-guidance/blog/2025/01/level-tips-businesses-ftcs-settlement-genshin-impact-developer-hoyoverse (HoYoverse)
- https://www.jurist.org/news/2025/09/ftc-settles-amazon-prime-deceptive-practices-suit-for-2-5b/ (Amazon)
- https://fortune.com/2025/09/25/amazon-ftc-settlement-prime-automatic-renewal-lina-khan-dark-patterns/
- https://www.ftc.gov/news-events/news/press-releases/2024/12/ftc-sends-refund-payments-consumers-impacted-epic-games-unlawful-billing-practices (Epic refunds)
- https://gibsondunn.com/ftc-restarts-negative-option-rulemaking-after-eighth-circuit-vacatur-enforcement-under-rosca-continues/ (click-to-cancel)
- https://www.jonesday.com/en/insights/2026/05/ftc-revives-clicktocancel-rule-new-risks-for-subscription-businesses
- https://www.bakermckenzie.com/en/insight/publications/alerts/2025/09/brazil-digital-eca-sets-new-protections (Brazil ECA Digital)
- https://iapp.org/news/a/brazil-s-digital-eca-rethinking-monetization-and-design-in-games
- https://www.pocketgamer.biz/brazil-bans-loot-boxes-for-under-18s-in-online-child-safety-measure
- https://about.roblox.com/en-au/newsroom/2026/04/introducing-roblox-kids-and-select-accounts (Roblox account tiers)
- https://create.roblox.com/docs/production/monetization/paid-random-items (Roblox odds policy)
- Re-checked 2026-11-28: https://www.bakermckenzie.com/en/insight/publications/2026/11/european-union-the-eu-digital-fairness-act-proposal (DFA adopted 2026-11-11) · https://www.cov.com/en/news-and-insights/insights/2026/03/ftc-launches-new-rulemaking-on-the-negative-option-rule (ANPRM) · https://www.hunton.com/privacy-and-cybersecurity-law-blog/coppa-rule-amendment-compliance-deadline-approaches (COPPA date) · https://www.reedsmith.com/articles/dmcc-subscription-rules-delayed-to-spring-2027-key-takeaways-from-the-consultation-response/ (UK subscriptions) · https://www.mayerbrown.com/en/insights/publications/2026/04/enforcement-of-brazils-eca-digital-introduces-new-obligations-for-companies (Brazil enforcement) · https://www.bakermckenzie.com/en/insight/publications/2026/03/brazil-regulates-the-children-and-adolescents-online-safety-act (Brazil decree)
- Added 2026-12-01: https://digital-strategy.ec.europa.eu/en/library/commission-publishes-guidelines-protection-minors · https://www.hunton.com/privacy-and-information-security-law/european-commission-issues-guidelines-on-the-protection-of-minors (DSA Art. 28 guidelines) · https://www.whitecase.com/insight-alert/uk-online-safety-act-protection-children-codes-come-force (Ofcom codes) · https://fpf.org/blog/comparing-enacted-app-store-accountability-acts/ · https://ccianet.org/litigation/ccia-v-paxton/ · https://npr.org/2026/07/06/nx-s1-5883978/supreme-court-texas-app-store-minors (Texas) · https://fpf.org/blog/vermont-and-nebraska-diverging-experiments-in-state-age-appropriate-design-codes/ (state design codes) · https://discord.com/press-releases/discord-launches-teen-by-default-settings-globally · https://thenextweb.com/news/discord-global-age-checks-teen-default (Discord)
- Australia classification change (2024-09-22), South Korea Game Industry Promotion Act amendment (2024-03-22), Belgium Gaming Commission (2018), Japan kompu gacha (2012), Apple guideline 3.1.1: from knowledge, not re-checked 2026-11

## Related

- [[Player & User Psychology MOC]]
- [[Dark Patterns and Ethical Monetization]] · [[Monetisation Policy, Safety and Age Rules]]
- [[GDPR and Data Protection for Small Apps]] · [[Legal and Ops for Indie Software]] · [[Customer Support and Refunds Playbook]]
- [[Pricing Models for Desktop Utilities]] · [[Monetisation and Payments]]
- [[Designing for Children and Teens - Developmental Psychology]] · [[Churn, Lapsed Users and Win-back Psychology]]
