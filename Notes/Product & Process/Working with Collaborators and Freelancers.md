---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [product, freelancers, collaboration, contracts, ip, copyright-law]
source: claude-chat
cssclasses: [sec-product]
type: guide
summary: "How a solo dev finds, briefs, contracts and pays artists, testers, translators and contract developers: where to look (incl. Roblox Talent Hub), a brief template, the rule that freelancers own their work unless they assign it in writing (UK, US and EU compared), moral-rights waivers, one-page agreement outline, revenue share and Roblox group payouts, platform fees, access control and red flags. Not legal advice."
use-when: ["commissioning an icon, art, music, 3D models or a Roblox build", "hiring a contract developer or translator", "writing a brief and agreement for a freelancer", "making sure you own the IP in work you paid for", "considering a revenue-share deal or a co-creator", "paying someone via Fiverr, Upwork, invoice or Roblox group payouts"]
level: intermediate
---

# Working with Collaborators and Freelancers

> [!summary] TL;DR
> - **In the UK, the US and most of the EU, the freelancer owns the copyright in what they make for you unless they assign it to you in writing, signed.** Paying is not enough. Put an IP assignment in every deal (UK: CDPA 1988 s.90(3); US: 17 U.S.C. §204(a) — "work made for hire" covers contractors only in nine listed categories, with a signed agreement).
> - Also get a **moral-rights waiver** (UK s.87; not possible in some EU countries) for art, music and writing, and a promise the work is **original** (no traced, stolen or undisclosed AI-generated material).
> - Write a **one-page brief** (goal, deliverables, specs, references, timeline, budget, rights) before you contact anyone; good freelancers quote faster and better.
> - Prefer **paid fixed-price milestones** over revenue share. Use revenue share only with a cap or buyout, a written agreement, regular reporting, and an end date.
> - Pay through a platform (escrow, disputes) for first jobs with strangers; switch to invoices once trust exists. Never send money before there's an agreed scope.
> - Give the **least access** needed (repo, Team Create, Discord), never share signing certificates or payment accounts, and revoke access the day the job ends.
>
> This note is general information, not legal advice. For a big deal, a co-founder or anything with equity, pay a lawyer in your jurisdiction.

## Use this note when
- You need help you can't (or shouldn't) do yourself: art, audio, 3D, localisation, testing, a specialist piece of code.
- Someone offers to "join the project" and you need terms.

Read something else if: licences of assets you download rather than commission → [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]]; working with creators and affiliates for marketing → [[Affiliate and Creator Partnerships]]; open-source contributions, CLAs and DCO → [[Open Source, Closed Source and Licences]]; business setup and tax → [[Legal and Ops for Indie Software]] (UK specifics: [[UK Tax and Business Basics for Selling Software]]); testers in a beta → [[Running a Beta Programme End to End]].

## 1. Decide what you actually need

| Need | Usually best as | Why |
|---|---|---|
| App icon, logo, store art | Fixed-price commission | Clear deliverable, small budget |
| Game art, UI kit, 3D models | Fixed price per asset or per pack | Easy to scope by count and spec |
| Music, sound effects | Commission or licence | Licence is often far cheaper if exclusivity isn't needed ([[Sound Effects and Music Sources and Licences]]) |
| Translation | Per-word or per-string price | See [[Localisation Planning as a Roadmap Item]] |
| Testers | Your community (rewarded) or paid usability sessions | See [[Running a Beta Programme End to End]] |
| Contract code (a module, a port, a review) | Fixed price per milestone, or hourly with a cap | Specify with a spec and acceptance tests ([[Writing Specs for AI Coding Agents]]) |
| Long-term co-creator | Written collaboration agreement | Ownership, decisions and exit must be settled up front |

Before hiring, check: can a licensed asset pack, an AI-assisted draft you refine, or a template do it well enough? Hire for what makes the product distinctive.

## 2. Where to find people

| Type | Places | Notes |
|---|---|---|
| Artists, icon designers | ArtStation, Behance, Dribbble, Bluesky/X art communities, r/HungryArtists, r/gameDevClassifieds | Check the portfolio matches the style you want; reverse-image search a few pieces |
| 3D / Roblox builders and scripters | Roblox Talent Hub, Hidden Developers Discord, Roblox DevForum collaboration category (**verify** current name) | Many Roblox devs are teenagers; see section 6 |
| Audio | SoundBetter, game audio Discords, r/gameDevClassifieds | Ask for stems and loop points |
| Developers | Upwork, Toptal, Contra, personal network, GitHub contributors to related projects | A small paid trial task beats a long interview |
| Translators | ProZ, Crowdin/Weblate community, native-speaking users | Native speakers who use the product beat generic agencies for UI text |
| Usability testers | Your waitlist, Prolific or similar panels | Panels are fast but not your audience |
| General marketplaces | Fiverr, Upwork, Freelancer | Escrow and disputes; fees on both sides |

Revenue-share-only boards (for example r/INAT) attract hobbyists; expect slow, uneven delivery.

## 3. The brief

```text
PROJECT BRIEF — FocusBar app icon

About the product:  Windows tray app that runs focus timers and mutes distractions. Audience: students and remote workers.
What I need:        1 app icon. Final: SVG + PNG at 16, 20, 24, 32, 48, 256 px + ICO.
                    Must read clearly at 16 px in the system tray, light and dark taskbar.
Style references:   [3 links] — like these: bold, single shape, gradient allowed.
                    Not like: [1 link] (too detailed).
Colours:            Brand teal `#14B8A6`, accent `#F43F5E` (flexible).
Process:            3 rough concepts → I pick 1 → 2 rounds of revisions → finals.
Timeline:           Concepts by 2027-01-15, finals by 2027-01-29.
Budget:             $300–$500 (or £250–£400 / €300–€450) fixed. 50% at concept approval, 50% on delivery of finals.
Rights:             Full copyright assignment to me on final payment; moral-rights waiver;
                    you may show it in your portfolio after launch (2027-02-24).
Originality:        No traced, stock or AI-generated elements unless agreed in writing.
Source files:       Layered source (Figma/AI/Affinity) delivered with finals.
Contact:            Discord or email; I reply within 1 working day.
```

Tips:
- Give **specs** (pixel sizes, formats, poly budget, texture size, loudness target, string count), not just vibes.
- Say how many **revision rounds** are included; extra rounds at an agreed rate.
- Share a **"not like this"** reference. It saves a round.
- For code, the brief is a spec with acceptance criteria and a test list ([[One-Page Spec Template]]).

## 4. IP basics you must get right (UK, US, EU)

Not legal advice. The shared rule: **the person who makes it owns it, unless a signed written document moves ownership to you.** The details differ by country:

| Region | Who owns commissioned work by default | How you get ownership | Moral rights |
|---|---|---|---|
| **UK** | The freelancer (CDPA s.11(1)) | Signed written assignment (s.90(3)); future copyright can be assigned in advance (s.91) | Can't be assigned, but can be **waived in writing** (s.87) |
| **US** | The freelancer (17 U.S.C. §201(a)) | Signed written assignment (§204(a)). "Work made for hire" applies to contractors only for nine listed categories (e.g. part of an audiovisual work, a translation, a compilation) **and** only with a signed agreement saying so (§101) | Limited; VARA covers some visual art only |
| **EU** | The author; rules are national | Varies. In Germany copyright itself can't be transferred — you get exclusive usage rights instead (UrhG §29, §31) | Often **can't be waived** (e.g. France, Germany); agree credit and editing rights in the contract |

Use a contract that names your jurisdiction and the freelancer's, and for anything large get local advice. The UK detail below is a worked set of rules; the same questions apply everywhere.

### UK detail (Copyright, Designs and Patents Act 1988)

| Rule | Section | What it means |
|---|---|---|
| The author is the first owner of copyright | CDPA s.11(1) | The freelancer who drew, composed or coded it owns it |
| Employers own employees' work made in the course of employment | s.11(2) | Does **not** cover freelancers or contractors |
| An assignment must be **in writing, signed by the assignor** | s.90(3) | An email "yes you can have it" is weak; a signed agreement (e-signature is fine) is what you want |
| Future copyright can be assigned in advance | s.91 | Sign before work starts so ownership passes when the work is created |
| Moral rights (be named, object to derogatory treatment) can't be assigned, only **waived in writing** | s.77, s.80, s.87 | Get a waiver so you can edit, crop, recolour and not credit |
| Moral rights don't apply to computer programs | s.79(2), s.81(2) | Less of an issue for code, still assign copyright |
| Without a written assignment, courts may find an implied licence or equitable ownership | Case law, e.g. Griggs v Evans [2005] EWCA Civ 11 | Possible, uncertain and expensive to argue. Don't rely on it |
| Unregistered design right: the designer owns it, not the commissioner (for designs made from 2014-10-01) | CDPA s.215 as amended by the Intellectual Property Act 2014 | Matters for physical product designs; cover "all IP" in the assignment |

Assignment vs licence:
- **Assignment:** you own it. Needed for logos, icons, characters, core game art, anything you might trademark or sell the business with.
- **Exclusive licence:** they own it, only you may use it. Acceptable for some music.
- **Non-exclusive licence:** others can use it too. Fine for background music or stock-style assets, cheaper.

AI-generated work: ask the freelancer to **disclose** any AI tools used. UK law has a special rule for computer-generated works (s.9(3)) whose future is under government review (**unverified** current status), and platforms (Steam, Roblox) have their own disclosure rules. See [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]].

### One-page agreement outline

```text
FREELANCE AGREEMENT (outline — have it reviewed for anything large)
Parties:        [Your name / business], [Freelancer name, address, country]
Work:           As in the attached brief dated [date]; deliverables listed.
Fee:            [currency][X] fixed; milestones [..]; invoice payable within 14 days.
Revisions:      [2] rounds included; extra at [currency][Y]/round.
Deadlines:      [dates]; either side may end the agreement if a deadline slips > 14 days,
                paying only for accepted milestones.
IP:             On payment of each milestone, the Freelancer assigns to the Client, with full
                title guarantee, all copyright and other intellectual property rights in the
                deliverables and drafts for that milestone, worldwide, for the full term.
                (Assignment of future copyright is included for work not yet created.)
Moral rights:   The Freelancer waives all moral rights in the deliverables (where the law allows;
                otherwise agrees not to assert them against edits, crops and recolours).
Originality:    The work is original, doesn't copy third-party material, and any AI tools or
                third-party assets used are listed in writing and cleared for commercial use.
Portfolio:      Freelancer may show the work after [public launch date].
Credit:         [Credited in About screen / not required].
Confidential:   Unreleased details stay private until launch.
Status:         Freelancer is an independent contractor responsible for their own tax.
Law:            [Your jurisdiction, e.g. England and Wales / State of New York / Ireland].
Signed:         [both parties, dated — e-signature OK]
```

Many platforms (Upwork, Fiverr) have their own terms on IP transfer on payment; read them, and still add your own assignment message in the order or contract for anything important (**verify** each platform's current terms).

### Employment status (contractor or employee?)
For a one-off fixed-price job by someone with their own business, employment status is rarely an issue anywhere. It becomes one if a person works only for you, set hours, under your control, for months.
- **UK:** check HMRC's Check Employment Status for Tax (CEST) tool. Off-payroll (IR35) rules for small clients put the status decision on the worker's own company (**verify**). See [[UK Tax and Business Basics for Selling Software]].
- **US:** the IRS common-law test decides 1099 contractor vs W-2 employee; some states (e.g. California's ABC test) are stricter (**verify** for your state).
- **EU:** "false self-employment" rules vary by country; long exclusive engagements are the usual trigger (**unverified** per country).

## 5. Revenue share and co-creators

Revenue share sounds free but is expensive in trust and admin. Use it only when both sides understand the risk.

| Structure | How it works | Good for | Risk |
|---|---|---|---|
| Fixed fee | Pay per milestone | Almost everything | Cash up front |
| Fixed fee + bonus | Smaller fee + bonus if sales pass a threshold | Tight budgets | Define "sales" precisely |
| Revenue share with cap | X% of **net receipts** until a cap of Y is paid, then stops | Art or music for a game with uncertain sales | Reporting burden |
| Revenue share with buyout | X% for N years, or you buy out for a fixed Z any time | Long-lived products | Price the buyout fairly |
| Co-ownership | Both own the product | Real partners only | Hard to exit; needs a lawyer-drafted agreement |

Rules for any revenue share:
- Define **net receipts** (after platform fees, MoR fees, VAT, refunds, chargebacks), like an affiliate deal ([[Affiliate and Creator Partnerships]]).
- Say **how often** you report and pay (monthly or quarterly), what statement they get, and the minimum payout.
- Say what happens if the product is **killed, sold, rebranded or made free**.
- Keep **IP assignment** separate from payment: they assign the work; the share is the price.
- For co-creators: who decides, who owns the repo and accounts, vesting (ownership earned over time), what happens if one leaves. Write it before the first commit.

### Roblox specifics
- Groups can pay members **one-time payouts** and **recurring percentage payouts** from group funds (**verify** current group payout options and rules in Creator Hub).
- Put the game in a **group you own**; collaborators get roles with limited permissions, never ownership.
- Percentage payouts are paid in Robux; the recipient's DevEx eligibility and age rules apply ([[Monetisation]], [[Monetisation Policy, Safety and Age Rules]]).
- Roblox Talent Hub is the official place to post jobs (**verify** current features).
- Assets a builder uploads to their own account stay theirs on the platform; ask for them to be uploaded to **your group** or transferred, and agree the IP in writing anyway.

## 6. Paying people

| Method | Fees (approx., **unverified**) | Good for |
|---|---|---|
| Fiverr | Buyer service fee about 5.5% plus a small-order fee on small orders | Small fixed gigs, icons, quick audio |
| Upwork | Client marketplace fee roughly 3–8% depending on plan and contract | Developers, longer contracts, hourly with time tracking |
| Direct domestic bank transfer (UK Faster Payments, US ACH, EU SEPA) | Usually free or low | Trusted freelancers in your own country, with invoices |
| Wise | Low FX fees | International freelancers |
| PayPal | Higher fees, buyer protection doesn't cover services well | Small international payments if they insist |
| Roblox group payouts | Robux only | Roblox builders and scripters |

Rules:
- Ask for an **invoice** for every payment; keep it with your business records.
- Common split: **50% at start or concept approval, 50% on delivery**, or milestones for larger work. Never 100% up front to a stranger off-platform.
- **Minors:** contracts with under-18s are generally voidable in England and Wales and in most US states (EU rules vary), and paying a child off-platform raises safeguarding questions. With young Roblox devs, keep work and payment on-platform, keep messages in public or group channels, and don't ask for personal details.

## 7. Access and security

| Asset | Give | Never give |
|---|---|---|
| Git repo | GitHub collaborator on one repo, or a fork + pull requests | Org owner, deploy keys, secrets in the repo ([[Git and GitHub Workflow for a Solo Dev]]) |
| Roblox | Team Create edit on a **test place**, group role without payout or admin rights | Group ownership, the live place on day one |
| Build and release | Nothing; you build and sign | Code-signing certificate or token ([[Code Signing and SmartScreen]]) |
| Payments, store accounts | Nothing | Paddle/Stripe/Partner Center logins |
| Design files | A shared Figma project | Your whole team account |
| Discord | A Contractor role in a project channel | Admin |

On the last day: remove access, rotate anything they might have seen, archive the channel, and confirm all source files are delivered.

## 8. Red flags

**In a freelancer:**
- Portfolio pieces that show up elsewhere under another name (reverse-image search).
- Won't sign anything, or "IP transfers after the game makes money".
- Wants full payment up front for a large job, or pushes to move off-platform before the first job.
- Vague quote with no timeline or revision count.
- Undisclosed AI-generated art or code in a job that said "original".
- Asks for your account logins "to make it faster".
- Disappears mid-job: a milestone structure limits your loss.

**In yourself (things good freelancers avoid):**
- "Exposure" or spec work (unpaid samples to compete for a job). Pay for test tasks.
- Changing the brief after concepts without paying for it.
- Paying late. Pay within the agreed days; your reputation in small communities travels.

## 9. Acceptance criteria for deliverables

Disputes with freelancers are almost always about what "done" meant. Put acceptance criteria in the brief for each milestone, the same way a spec does for features ([[One-Page Spec Template]]).

| Deliverable | Acceptance criteria to write down |
|---|---|
| Code (feature, module) | Named tests pass in CI; builds on the stated toolchain versions; no new dependencies without approval; follows CLAUDE.md conventions; README/ARCHITECTURE updated; you can run it from a clean clone |
| App icon / logo | Source files (SVG/AI/Figma) + exports at listed sizes; readable at 16 px; 2 colour variants; no stock or AI elements unless disclosed and licensed; written assignment signed |
| Game art / 3D models | Poly/triangle and texture budgets; naming and pivot conventions; imports into the engine without errors; LODs if required ([[3D Modelling & Blender for Roblox]]) |
| Roblox build | Built in a copy of the place via Team Create with limited permissions; part count/performance budget; no free-model scripts ([[Free Models, Plugins and Backdoors - Staying Safe]]) |
| Music / SFX | Formats, loudness target, loop points, stems; licence or assignment covering all uses incl. trailers and streams |
| Translation | All keys translated; placeholder check passes; in-context review done; glossary followed ([[Localisation Planning as a Roadmap Item]]) |
| Security audit | Scope, methodology, findings with severity and repro, retest of fixes included |

Add a **review window** ("I review within 5 working days; silence counts as acceptance") and **one round of revisions** per milestone; more rounds are paid.

## 10. Collaborators and AI agents in the same repo

Many solo projects now mix three contributors: you, an AI agent and an occasional human contractor. Make the rules the same for everyone.

- **One rulebook:** CLAUDE.md/AGENTS.md holds conventions, commands and don'ts; contractors read it too. It doubles as onboarding.
- **Same gate:** every change — yours, the agent's, the contractor's — goes through a PR with CI (tests, lint, licence check) and the review checklist ([[Reviewing AI-Generated Code Checklist]], [[Code Review for a Solo Developer]]).
- **Disclose AI use both ways:** ask contractors to say where they used AI tools (for licensing and quality), and tell them if your agent will touch their code.
- **Scoped access:** a contractor gets a fork or a branch with protected `main`, no access to secrets, signing keys, store accounts or payment dashboards ([[Git and GitHub Workflow for a Solo Dev]]).
- **Agent-assisted review of contractor PRs:** fine as a first pass ("review this PR against SPEC.md ACs and CLAUDE.md"), but you approve the merge.

### Onboarding a contractor in one hour

```markdown
## Onboarding — <name> — <date>
- [ ] Signed agreement with IP assignment, confidentiality and AI-use disclosure clause
- [ ] Access: repo (branch/fork only), issue tracker, one Discord channel; nothing else
- [ ] Read: README, CLAUDE.md/AGENTS.md, docs/ARCHITECTURE.md, the brief
- [ ] Clean-clone build works on their machine (they paste the test output)
- [ ] First task is small (≤ 1 day) to check fit
- [ ] Offboarding date in the calendar: revoke access, rotate any shared credentials
```

## 11. What great looks like (a collaboration)

- [ ] One-page brief with deliverables, acceptance criteria per milestone, timeline, budget and rights.
- [ ] Signed agreement with written IP assignment (and moral-rights waiver where available) before work starts.
- [ ] Payment by milestone through escrow or invoice, never ahead of agreed scope.
- [ ] Least-privilege access, granted on day 1 and revoked on the last day.
- [ ] Every deliverable accepted against its written criteria, in writing.
- [ ] Source files and licences for every asset stored in the project.
- [ ] Credit given where agreed (store page, credits screen, README).

## 12. Common AI mistakes around collaborators

| Mistake | Fix |
|---|---|
| Drafts a contract and presents it as ready to sign | Use AI for a plain-English first draft and a checklist; a lawyer for anything significant |
| Writes vague briefs ("modern, clean icon") | Brief template with specs, references and acceptance criteria |
| Suggests revenue share as the default for unpaid help | Prefer fixed-price milestones; revenue share only with cap, reporting and end date |
| Forgets IP assignment and moral rights | Checklist line in every brief |
| Grants broad repo or account access in setup scripts | Least privilege; no secrets in contractor environments |

## Worked examples

1. **App icon for the focus-timer app.** Brief as in section 3, posted to two art communities and three artists contacted directly. Chosen artist quotes $400, works on a signed one-page agreement with assignment on payment and a moral-rights waiver. Delivered SVG, PNG sizes, ICO and source. Credited on the About screen.
2. **Roblox map builder.** Fixed price per area in Robux via one-time group payouts, 50/50 per area. Builder works in a Team Create test place with a "Builder" role. Agreement in a Talent Hub post and a signed PDF from the builder's parent because the builder is 16. Assets uploaded to the group.
3. **Contract Android developer for a home-screen widget.** Upwork fixed-price contract with two milestones, a spec with acceptance tests, a fork-and-PR workflow, no access to signing or release. IP assignment added to the contract text even though Upwork terms cover it.
4. **Musician for a small Godot game on revenue share.** 10% of net receipts, capped at $2,500, quarterly statements, buyout at $1,200 any time, assignment of the soundtrack on signing, musician keeps the right to sell the soundtrack album (licence back).

### AI agent, asset pack or freelancer?

With coding agents and image tools available, decide per piece of work:

| Work | Agent / AI tool | Licensed asset or template | Freelancer |
|---|---|---|---|
| Boilerplate code, tests, UI screens | ✔ First choice | — | Only for a review |
| Platform- or hardware-specific code (native widgets, audio APIs, device SDKs) | Draft only | — | ✔ If you lack test devices or knowledge |
| Security review of an app that holds secrets or payments | ✗ Not enough on its own | — | ✔ Paid audit ([[Security Audit Worked Example]]) |
| App icon, logo, key art | Mood boards only | Icon packs for in-app glyphs | ✔ For anything you'll trademark |
| Roblox map, models | Blockouts | Creator Store models (check terms) | ✔ For signature areas |
| Music and SFX | — | ✔ Licensed libraries for most needs | ✔ For a theme or trailer track |
| Translation | Draft | — | ✔ Native reviewer ([[Localisation Planning as a Roadmap Item]]) |

AI-generated assets carry disclosure duties on some platforms and unsettled copyright in the UK, US and EU, so for brand assets prefer human work with a written assignment.

### Filled example — contract brief for the Streakly Android widget (2026-12-28)

```text
PROJECT BRIEF — Streakly home-screen widget (Android, Kotlin + Expo config plugin)
About:          Habit-tracker mobile app built with Expo; the widget shows today's habits.
                Solo dev; this is a fixed-scope module, not ongoing work.
Deliverable:    A native Android widget module with:
                - A Jetpack Glance widget listing today's habits and their tick state
                - Reads the app's local data file; no network calls
                - Refreshes after a tick in the app and survives a phone restart
                - An Expo config plugin so `npx expo prebuild` adds it; unit tests for the data reader
Acceptance:     My test suite (attached, AC1–AC5) passes; a screen recording from your
                phone showing a tick in the app reflected in the widget, attached to the PR.
Not in scope:   iOS widget, widget settings screen, themes.
Process:        Fork + pull request on GitHub; no access to signing keys, store accounts or secrets.
Budget:         $550 fixed (or local equivalent), 2 milestones: (1) widget renders sample data, $250;
                (2) live data + config plugin + tests, $300.
Timeline:       Milestone 1 by 2027-01-10; milestone 2 by 2027-01-24.
Rights:         Full IP assignment on payment of each milestone; no third-party code
                without a licence listed in the PR; disclose any AI tools used.
Communication:  GitHub PR comments; replies within 1 working day.
```

**Outcome log:** 3 proposals on Upwork, 1 direct referral from an Expo community Discord. Picked the referral (previous open-source widget work, checked on GitHub). Milestone 1 accepted on 2027-01-09; milestone 2 needed one revision (the widget stopped refreshing after a phone restart, caught by the restart test); paid 2027-01-26; access removed the same day; assignment PDF filed with the invoice.

### Filled example 2 — Discord bot dashboard by a contractor (fixed price, 3 milestones)

**Brief (summary):** build the web dashboard for a Discord bot: Discord OAuth2 sign-in, a server picker showing only servers where the user has Manage Server permission, and one settings page per feature. Stack fixed by the repo's CLAUDE.md (Next.js, TypeScript strict, the project's existing API). Budget and timeline agreed per milestone.

| Milestone | Acceptance criteria | Payment |
|---|---|---|
| M1 Sign-in + server picker | OAuth flow works with state check; only servers with Manage Server shown; tests for the permission filter pass in CI | 30% |
| M2 Settings pages | 4 pages match the provided mocks at 360/768/1280 px; every save validated server-side; axe scan clean of serious issues | 40% |
| M3 Hardening + handover | Rate limits on API routes; no secrets in client bundle (CI check); README section on running locally; 30-minute handover call | 30% |

**Access:** fork + PRs to a protected branch, a test bot application with its own token, no production database or bot token. **Review:** the AI agent did a first-pass review of each PR against the ACs; the developer reviewed every auth and permission change line by line ([[Discord Bot Security, Permissions and Abuse Prevention]], [[Auth Protocols OAuth OIDC JWT and Passkeys]]). **IP:** written assignment of code copyright on final payment, plus confirmation of which open-source packages were used (licence check in CI).

## Checklist
- [ ] Need defined; licensed or template alternative checked.
- [ ] Brief written with specs, references, timeline, budget, rights.
- [ ] Portfolio checked (reverse-image search on 2–3 pieces).
- [ ] Signed agreement: scope, fee, milestones, **IP assignment**, moral-rights waiver, originality and AI disclosure, portfolio clause, law.
- [ ] Payment method chosen; first payment only after scope agreed.
- [ ] Least-privilege access set up; nothing secret shared.
- [ ] Source files and all deliverables received; invoice filed.
- [ ] Access revoked; credit added; asset added to your licence/credits record.

## Pitfalls
- **No written assignment.** You paid but they own it. Fix: assignment in the agreement, signed before work starts.
- **Forgetting moral rights.** You can't freely edit or uncredit the art. Fix: written waiver.
- **Assets uploaded to their Roblox account.** You can lose them if they leave. Fix: upload to your group.
- **Uncapped revenue share.** You owe a percentage forever on a product they touched for a week. Fix: cap, term or buyout.
- **Scope creep without payment.** Fix: revision rounds and a change rate in the brief.
- **Sharing your signing certificate or store login.** Fix: you build and publish; they deliver source.
- **Hiring for everything.** Fix: hire for distinctive parts; license generic ones.
- **No source files.** You can't change the icon at 1024 px later. Fix: list source files as a deliverable.

- **No acceptance criteria per milestone.** "Done" becomes a negotiation. Write criteria the deliverable can be checked against.
- **Contractor and agent with different rules.** Use one CLAUDE.md/AGENTS.md and one CI gate for everyone.

## FAQ

**If I pay a freelancer, don't I own what they make?**
Not automatically in the UK, the US or most of the EU — the author is the first owner unless there's a signed written assignment (UK CDPA s.11 and s.90(3); US 17 U.S.C. §201 and §204(a); in Germany, an exclusive licence instead). Get the agreement signed before work starts, effective on payment.

**Is an Upwork or Fiverr order enough on its own?**
Platform terms usually transfer rights on payment, but add your own assignment wording to the contract or order for anything important (logo, core art, code), and keep a copy. Check each platform's current terms.

**How much should an app icon cost?**
Indie icon commissions commonly range from a hundred to a few hundred (pounds, dollars or euros) depending on the artist, sizes and source files (**unverified** ranges). Pay for source files and the assignment, not just PNGs.

**Can I hire a 15-year-old Roblox scripter?**
Many Roblox developers are teenagers. Keep work and payment on-platform (group payouts), keep conversations in group or public channels, don't collect personal details, and remember contracts with under-18s are generally voidable — involve a parent for anything significant.

**Revenue share or fixed fee?**
Fixed fee for almost everything. Use a capped revenue share with a buyout only when cash is tight and the person accepts the risk; define net receipts and reporting in writing.

**What access should a contractor get to my repo?**
A fork with pull requests, or collaborator access to one repo — never signing certificates, store accounts, payment dashboards or production secrets. Remove access on the last day.

**Do I need to worry about employment status for a one-off job?**
Rarely, for a fixed-price job by someone running their own business. It matters if a person works mainly for you on set hours for months; check the local test (UK: HMRC's CEST tool and IR35; US: IRS and state tests; EU: national rules).

**Can a contractor use AI tools on my project?**
Agree it in writing. Ask them to disclose where they used AI, confirm they had rights to anything they fed in, and still assign the result to you. For brand assets you may want to forbid AI generation entirely.

**Should I let my AI agent review a contractor's code?**
As a first pass, yes — it's fast at spotting convention breaks and missing tests. You still own the merge decision, especially for auth, payments and data handling.

## Unverified / changes fast
- Fiverr and Upwork client fees (figures come from third-party comparison sites, not official pricing pages).
- Roblox group payout options, Talent Hub features and DevForum category names.
- Platform IP-transfer terms on Fiverr and Upwork.
- UK government review of the computer-generated works rule (CDPA s.9(3)) and AI copyright policy.
- IR35 small-client rules (UK), US state contractor tests and EU false self-employment rules; check official guidance before relying on them.
- Which game assets count as "part of an audiovisual work" for US work-made-for-hire, and EU moral-rights waiver rules per country.

- Typical icon commission prices are rough impressions, not survey data.

## Real-world references
- [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]] — when to license instead of commission.
- [[Security Audit Worked Example]] — what a paid security review looks like.
- [[Reference Repos - Mobile Apps]] — open-source mobile apps whose authors may be hireable or whose code is a reference.
- [[Dependency and Supply-Chain Hygiene]] — Build Kit: reviewing a contractor's added packages.
- [[Git Conventions and Templates]] — Build Kit: fork-and-PR workflow and review templates.
- Copyright, Designs and Patents Act 1988 (UK) — https://www.legislation.gov.uk/ukpga/1988/48/contents
- US Copyright Office, Circular 30: Works Made for Hire — https://www.copyright.gov/circs/circ30.pdf
- Roblox Talent Hub — https://talent.roblox.com/

## Sources
- Copyright, Designs and Patents Act 1988, ss.9, 11, 77–87, 90–91, 215 — https://www.legislation.gov.uk/ukpga/1988/48/contents — section numbers from general knowledge, not re-fetched this session.
- Griggs (R Griggs Group Ltd) v Evans [2005] EWCA Civ 11 — equitable ownership of a commissioned logo; from general knowledge.
- 17 U.S.C. §§101, 201, 204 (US work made for hire and transfers) and German UrhG §§29, 31 — from general knowledge, not fetched this session.
- HMRC Check Employment Status for Tax — https://www.gov.uk/guidance/check-employment-status-for-tax — not fetched this session.
- Upwork, Upwork vs Fiverr comparison (2026) — https://www.upwork.com/resources/upwork-vs-fiverr — seen in search results 2026-11; fee figures in this note come from third-party summaries and are **unverified**.
- Roblox Talent Hub — https://talent.roblox.com/ — not fetched this session.

## Related
- [[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]] — what you can ship when you don't commission
- [[Legal and Ops for Indie Software]] — EULA, business setup, trademarks
- [[Affiliate and Creator Partnerships]] — net-receipts maths and creator agreements
- [[UK Tax and Business Basics for Selling Software]] — invoices and expenses (UK)
- [[One-Page Spec Template]] — briefs for contract code
- [[Localisation Planning as a Roadmap Item]] — hiring translators
- [[Product & Process MOC]]

- [[Code Review for a Solo Developer]] — reviewing contractor PRs
- [[Auth Protocols OAuth OIDC JWT and Passkeys]] — what to check in an OAuth dashboard

