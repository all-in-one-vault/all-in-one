---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, selling, launch]
source: claude-chat
cssclasses: [sec-selling]
type: template
summary: "A copyable launch plan for a paid app, tool or game: product snapshot, T-12 weeks to T+4 weeks checklists, launch-day channel order (email, Discord, Reddit, Show HN, Product Hunt, YouTube/TikTok), a risk register, budget sheet with 2026 fees, and a retrospective template."
use-when: ["planning the launch of a paid desktop app or tool", "checking nothing is missing before launch day", "budgeting launch costs", "writing a post-launch retrospective"]
stack: [steam, microsoft-store, paddle, polar, stripe]
level: beginner
verified: 2026-11-28
---

# Launch Plan Template

> [!summary] TL;DR
> - Copy this note per product ("Launch Plan - FPS Overlay") and tick it off.
> - **Licensing, signing, legal pages and refunds must work before marketing starts.**
> - Build the waitlist, Discord and Steam wishlists for **8–12 weeks**; the Steam Coming Soon page must be live **2+ weeks** (aim for months).
> - Launch-day order: **email list → Discord → own socials → one subreddit**, then one new channel every day or two (Show HN if people can try it now; Product Hunt for productivity tools; short videos for gaming tools).
> - Don't choose Lemon Squeezy (closed to new stores; payments stop **2027-03-31**).
> - Measure **revenue per visitor**, refunds and crash rate; patch the top 3 bugs in week one.

## Use this note when

- You have a launch date (or want to set one) and need a full checklist.
- You want a budget for launch costs.

Read instead:
- Pre-launch audience detail → [[Building an Audience Before Launch]].
- Day-by-day 30-day calendar and post templates → [[Marketing a PC Utility]].
- Release engineering checklist (builds, installers, signing) → [[Desktop App Release Checklist]].
- After launch → [[Post-Launch Updates and Pricing Changes]].

Copy this note for each product (e.g. "Launch Plan - FPS Overlay" or "Launch Plan - Discord Bot Premium"). Links: [[Where to Sell Desktop Software]] · [[Pricing Models for Desktop Utilities]] · [[Marketing a PC Utility]] · [[Legal and Ops for Indie Software]] · [[Building an Audience Before Launch]] · [[Affiliate and Creator Partnerships]] · [[Analytics and Metrics for a Paid Desktop App]] · [[Customer Support and Refunds Playbook]] · [[Post-Launch Updates and Pricing Changes]].

## 0. Product snapshot

| Field | Value |
|---|---|
| Product | |
| One-line outcome ("Your real FPS in every game, without the bloat") | |
| Audience (where they hang out) | |
| Free tier | |
| Pro tier + price | |
| Launch discount (Steam 10–40% for 7–14 days; own site early-bird) | |
| Channels (Steam / own site + MoR / MS Store / itch / winget) | |
| MoR chosen (Paddle / Polar / Stripe MP / Creem / Dodo / Gumroad; not Lemon Squeezy) — compare in [[Payment Providers Compared - Fees Table]] | |
| Licensing (self-hosted signed / Keygen / Polar) | |
| Business form (sole trader / Ltd) and Self Assessment status | |
| Launch date | |
| Success metric for 30 days (e.g. 100 paid, 1k free installs, 500 wishlists) | |

## T-12 to T-8 weeks: audience ([[Building an Audience Before Launch]])

- [ ] Waitlist page live (double opt-in), welcome email written
- [ ] Discord created (announcements, start-here, support, feature-requests, showcase, beta)
- [ ] Devlog 1 posted; weekly slot in the calendar
- [ ] Start taking part in 5 target subreddits (no promotion)
- [ ] Microsoft Store name reserved (a reservation lasts up to 3 months); right account type chosen (company if selling commercially)

## T-8 to T-6 weeks: foundations

- [ ] Free vs Pro split decided ([[Free vs Pro Feature Splits]]); upgrade prompts written
- [ ] Licence system working end-to-end: purchase → webhook (signature verified) → key email → activation → offline verify → refund revokes ([[Licensing and Anti-Piracy]])
- [ ] Offline grace tested (unplug the network, reinstall, new GPU, Windows reinstall → re-activate)
- [ ] Installer signed (Azure Artifact Signing or OV cert); hashes published
- [ ] Auto-update path tested from v1.0 → v1.0.1
- [ ] Crash reporting (opt-in) + anonymous opt-in telemetry; privacy policy wording matches ([[Analytics and Metrics for a Paid Desktop App]])
- [ ] EULA, privacy policy and refund policy published, linked in the site navigation (Paddle domain review needs them)
- [ ] MoR account verified: Paddle domain approved / Polar review passed / Stripe MP activated with tax codes
- [ ] Tax registration planned for where you live: **UK** Self Assessment if gross trading income goes over £1,000 this tax year (£3,000 from 2027-04-06; deadline 5 Oct after the tax year) and ICO fee checked ([[UK Tax and Business Basics for Selling Software]]); **US** Schedule C/SE and estimated-tax dates noted; **EU** business registered under your country's rules
- [ ] Steam: Steamworks account, bank/tax/ID verified, $100 app fee paid, store page drafted
- [ ] Steam **Coming Soon page live** (at least 2 weeks before release is required; aim for much longer)

## T-6 to T-3 weeks: assets and audience

- [ ] Landing page built from the section template in [[Marketing a PC Utility]]
- [ ] Hero before/after loop (5–10 s), 30–60 s trailer, 5 screenshots
- [ ] Press kit page (/press)
- [ ] Closed beta: 20–50 users from Discord/waitlist on varied hardware; collect quotes
- [ ] List of 20–40 YouTube/TikTok creators with contact info ([[Affiliate and Creator Partnerships]])
- [ ] One discount code per creator created in the MoR
- [ ] Draft subreddit-specific posts (different text per sub, dev disclosure in line 1)
- [ ] alternativeto.net listing, GitHub README with GIF, winget manifest prepared
- [ ] UTM links prepared for every channel; source passed into checkout data

## T-2 to T-1 weeks: pre-launch

- [ ] Send creator keys + 1-paragraph pitch + clip (remind them about disclosure)
- [ ] Email list: "launching on <date>, launch discount X% for 7 days"
- [ ] Final price + launch discount set in the MoR, and on Steam **before** release
- [ ] Saved support replies: lost key, activation limit, SmartScreen, antivirus, anti-cheat, refunds per channel ([[Customer Support and Refunds Playbook]])
- [ ] Status/pin message template in case the licence server goes down
- [ ] Changelog v1.0 written
- [ ] Load-test `/v1/activate` (rate limiting on, DB backed up)

## Launch day (T-0)

- [ ] Release build live on the site, Steam and the Store (stagger only if needed)
- [ ] Announce: email list → Discord → own socials → **one** relevant subreddit
- [ ] Product Hunt (optional; ask for feedback, never upvotes)
- [ ] Reply to every comment and support ticket within hours
- [ ] Track: visits, downloads, first runs, activations, free→Pro, revenue per visitor, refunds, crash rate

## T+1 to T+4 weeks: follow-through (day-by-day in [[Marketing a PC Utility]])

- [ ] Patch the top 3 bugs within the first week; post a changelog each time
- [ ] One more subreddit every few days, each with a new angle (use case, game-specific settings)
- [ ] Follow up once with creators who didn't reply
- [ ] SEO pages for the top use-case queries
- [ ] Steam: event/news post per update; plan the first seasonal sale (mind the 30-day cooldown)
- [ ] Review metrics against the success target; adjust the price or Free/Pro split if conversion is below expectations
- [ ] Write a short retrospective (which channel drove sales?) and hand over to [[Post-Launch Updates and Pricing Changes]]

## Go / no-go gate (T-3 days)

Hold the launch if any **blocking** line fails. Everything else can ship as a known issue.

| Check | Blocking? | How to test |
|---|---|---|
| Real purchase → licence/entitlement → refund → revoke works on production | Yes | One real card purchase and refund on each channel |
| Legal pages live and linked from checkout (terms/EULA, privacy, refund) | Yes | Click through from the pricing page |
| Withdrawal-right wording in checkout (UK/EU buyers) and, for subscriptions, a working online cancel path | Yes | Test with a UK/EU address and a test subscription |
| Installer/binary signed; first run on a clean VM shows no unknown-publisher block | Yes (desktop) | Fresh Windows VM, default Defender |
| Webhooks verify signatures and are idempotent (replay the same event twice) | Yes | Provider's "resend" button |
| Support inbox, saved replies, status pin | Yes | Send a test ticket |
| Analytics/UTMs recording a test visit through to a test order | No | Test order with `?utm_source=test` |
| Press kit, trailer, screenshots | No | Can follow on day 2 |
| Store review (Steam, Microsoft Store, App Store, Chrome Web Store) approved | Yes for that channel | Dashboard status |

### Code: launch readiness smoke test

Not run — check before use. Python 3.11+, standard library only. Checks that public pages answer, that legal links are present on the pricing page, and that a health endpoint responds. Fill in your own URLs; no secrets needed.

```python
#!/usr/bin/env python3
"""launch_check.py - run before launch day and after every deploy."""
import sys
import urllib.request
from urllib.error import URLError, HTTPError

SITE = "https://example.com"          # your marketing site
CHECKS = {
    "home": f"{SITE}/",
    "pricing": f"{SITE}/pricing",
    "terms": f"{SITE}/terms",
    "privacy": f"{SITE}/privacy",
    "refunds": f"{SITE}/refunds",
    "download": f"{SITE}/download",
    "licence_api_health": "https://api.example.com/healthz",
}
MUST_LINK_FROM_PRICING = ["/terms", "/privacy", "/refunds"]

def fetch(url: str) -> tuple[int, str]:
    req = urllib.request.Request(url, headers={"User-Agent": "launch-check/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=10) as r:
            return r.status, r.read(500_000).decode("utf-8", "replace")
    except HTTPError as e:
        return e.code, ""
    except URLError as e:
        return 0, str(e.reason)

failures = 0
pages = {}
for name, url in CHECKS.items():
    status, body = fetch(url)
    pages[name] = body
    ok = 200 <= status < 400
    failures += not ok
    print(f"{'OK  ' if ok else 'FAIL'} {status:>3} {name:<20} {url}")

pricing = pages.get("pricing", "")
for path in MUST_LINK_FROM_PRICING:
    if path not in pricing:
        failures += 1
        print(f"FAIL pricing page has no link to {path}")

print("\nGO" if failures == 0 else f"\nNO-GO: {failures} problem(s)")
sys.exit(1 if failures else 0)
```

Run it in CI after each deploy (`python launch_check.py`) so a broken refund page never ships quietly.

## Launch-day runbook (hour by hour)

Times are local to most of your buyers; for a worldwide audience start at the US East Coast morning (around 14:00 UK / 15:00 CET).

| Time | Action | Owner |
|---|---|---|
| T-2 h | Deploy, run `launch_check.py`, make one real purchase and refund | You |
| T-1 h | Set the launch discount live; double-check end date; pin status message in Discord | You |
| T-0 | Email list → Discord announcement → own socials | You |
| T+0:30 | One subreddit or community post (written for that community) | You |
| T+1 h | Check dashboards: errors, checkout conversion, activation failures | You |
| T+2–6 h | Answer every comment and ticket; collect bug reports into one list | You (+ a helper if possible) |
| T+6 h | Hotfix only if blocking; otherwise note for day 2 | You |
| End of day | Post a short "thank you + what's next" update; write numbers into the retrospective | You |

## Launch plans by project type

The T-12 to T+4 structure above fits every product. What changes is the gate, the main channel and the metric.

| Project | Gate before launch | Main launch channel | Metric to watch in week one | Read |
|---|---|---|---|---|
| Desktop tool | Signed installer, licence flow | Own site + Steam/Store, Reddit, creators | Revenue per visitor, activation rate | [[Marketing a PC Utility]] |
| Web/SaaS | Billing webhooks, dunning, cancel flow, status page | Product Hunt, Show HN, communities, SEO pages | Trial → paid, activation event | [[Pricing Models for Desktop Utilities]], [[Sleek SaaS and Web App UI References]] |
| Discord bot premium | Entitlement checks on every premium command, SKU set up in Developer Portal, bot verified | Support server, App Directory, bot lists | Paying servers, premium command usage | [[Discord Bot Monetisation and Growth]] |
| Roblox experience | `ProcessReceipt` saves before granting, odds disclosure, age-appropriate shop | Update + thumbnail/icon test, sponsored ads, creator videos | Day-1 retention, payer conversion, ARPDAU | [[Selling Games and Roblox Items vs Selling Apps]], [[Monetisation]] |
| Mobile app | Store review, restore purchases, paywall copy | App Store/Play listing, short video | Trial start rate, trial → paid | [[Mobile Companion App Selling Tied to a Desktop Licence]] |
| Indie game | Steam page months early, demo, Next Fest | Steam wishlists, festivals, creators | Wishlist conversion, refunds under 2 h | [[Marketing an Indie Game]] |
| Browser extension | Store review a week early, permissions minimal | Store listing, Reddit, Product Hunt | Weekly active users, Pro conversion | [[Indie Desktop App Case Studies]] |

### Discord bot premium launch (filled example)

| Week | Task |
|---|---|
| T-6 | Decide free vs premium commands ([[Free vs Pro Feature Splits]]); create a monthly guild subscription SKU and a one-time SKU in the Developer Portal; read Discord's monetisation policy |
| T-4 | Entitlement check middleware on every premium command; handle entitlement create/update/delete events; test with test entitlements |
| T-3 | Premium page on your website (benefits table, FAQ, screenshots); see [[Sleek Landing Page and Marketing Site References]] |
| T-2 | Announce in your support server; offer beta access to 20 active servers |
| T-0 | Turn on SKUs; announcement in support server; changelog; update bot-list descriptions |
| T+1 | Watch premium command errors; reply to every server admin within hours |
| T+4 | Retrospective: paying servers, churn, which perks are used |

## Launch channels: order and fit

| Order | Channel | Fit | Rules to remember |
|---|---|---|---|
| 1 | Email list | Everything | Double opt-in list only; early-bird code with a real end date |
| 2 | Discord | Everything | Announcement + pinned FAQ |
| 3 | Own socials (X/Bluesky/YouTube community) | Everything | Short GIF + link |
| 4 | One subreddit | Gaming tools, utilities | Dev disclosure in line 1; follow sidebar rules; one sub a day |
| 5 | Steam (release + event post) | Gaming tools, games | Launch discount set before release |
| 6 | Show HN | Technical tools, CLI tools, security apps | Must be tryable now, no sign-up wall, no vote asking ([[Marketing a PC Utility]]) |
| 7 | Product Hunt | Productivity, dev tools | Ask for feedback, never upvotes |
| 8 | YouTube Shorts / TikTok | Gaming tools (before/after) | Turn on content disclosure for your own brand |
| 9 | Creators | Gaming tools, productivity | Keys sent T−5; disclosure reminder ([[Affiliate and Creator Partnerships]]) |
| 10 | Directories (alternativeto.net, winget, awesome lists) | Everything | Week 2–3 |

## Risk register (fill in)

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Licence server down on launch day | Low | High | Offline-first licences; status pin; load test `/v1/activate` |
| SmartScreen / antivirus flags the installer | Medium | High | Sign with a trusted cert; submit to AV vendors early ([[Antivirus False Positives]]) |
| Anti-cheat false flag (gaming tool) | Low–Medium | High | No injection; FAQ; per-game "off" profile ([[Anti-Cheat Compatibility Checklist]]) |
| MoR account review delayed | Medium | High | Submit 4+ weeks before launch with legal pages live |
| Steam review needs changes | Medium | Medium | Submit store page 7+ business days early |
| Reddit post removed | Medium | Low | Read rules; have a second sub and angle ready |
| Critical bug on one GPU vendor | Medium | Medium | Diverse beta; hotfix pipeline tested |
| Payment provider shuts down (Lemon Squeezy lesson) | Low | High | Own licence DB and customer export |

## Retrospective template (T+30)

Not compiled — check before use (template).

```markdown
# Launch retrospective — <product> — <YYYY-MM-DD>

## Numbers (30 days)
| Metric | Target | Actual |
|---|---|---|
| Visitors | | |
| Downloads | | |
| Activation rate | | |
| Paid orders | | |
| Net revenue (after VAT + fees) | | |
| Revenue per visitor | | |
| Refund rate | | |
| Disputes | | |
| Steam wishlists → purchases | | |

## Channels that sold (from UTMs and codes)
1.
2.
3.

## What worked
-
## What didn't
-
## Top 3 support themes
-
## Decisions for month 2
- [ ] Price / split change?
- [ ] Next feature
- [ ] Next channel
```

## Budget sheet (fill in)

| Item | Cost |
|---|---|
| Code signing (Azure Artifact Signing ~$10/mo, or OV cert ~$150–300/yr) | |
| Steam app fee ($100, not refundable, recouped after $1k AGR) | |
| Domain + hosting + licence server | |
| MoR fees (Paddle/Polar Starter 5% + 50¢, Polar +1.5% non-US cards; Creem 3.9% + 40¢; Dodo 4% + 40¢ + surcharges; Stripe MP processing + 3.5%; Gumroad 10% + 50¢) | |
| Ltd registration (£100), if forming a company | |
| ICO data protection fee (check the tier) | |
| Error tracking (Sentry Developer free / Team $26–29/mo) | |
| Analytics (Aptabase free to 20k events/mo) | |
| Creator giveaways (keys = free; commission on net) | |
| Ads (optional) | |

## Consumer-law and ad-labelling checks before launch (UK, EU, US)

Not legal advice; the detail is in [[Legal and Ops for Indie Software]]. Your buyers' location decides which rules apply, so a worldwide launch needs all three.

- [ ] **14-day cancellation for digital content (UK and EU buyers)** (UK Consumer Contracts Regulations 2013; EU Consumer Rights Directive): the right is lost only if the buyer gives **express consent** to immediate download **and acknowledges** losing it. US buyers have no equivalent federal right, so your posted refund policy carries the weight. Put a tick box or clear wording in checkout, and confirm it in the receipt email. Many MoRs handle this; check yours. Your own refund policy (for example 14 or 30 days, no questions) can be more generous.
- [ ] **Honest claims**: UK Consumer Rights Act 2015 and EU Digital Content Directive (content must be as described), US FTC Act (no deceptive or unsubstantiated claims). The store page must not over-claim ("boosts FPS", "unhackable").
- [ ] **Subscriptions (e.g. a notes app's sync plan)**: US state automatic-renewal laws (e.g. California) apply now, and EU member-state laws require an online withdrawal function from 2026-06-19 (Directive (EU) 2023/2673, transposition varies); the UK DMCC Act subscription-contract rules are reported for **January 2027** (secondary legislation pending as of 2026-10): clear pre-contract information, reminders before renewals and before trials or discounts end, easy one-step online cancellation, and cooling-off rights. Build reminder emails and a "Cancel" button into v1 rather than retrofitting.
- [ ] **Your own promo posts**: label your own TikToks and Shorts with the platform's promotional-content setting, and creator posts with `#Ad` upfront (UK ASA, US FTC and EU rules all expect clear labels; [[Affiliate and Creator Partnerships]]).
- [ ] **Marketing email**: only to double-opt-in subscribers, or buyers under the UK/EU soft opt-in; US CAN-SPAM needs a working unsubscribe and postal address ([[Building an Audience Before Launch]]).
- [ ] **Data-protection registration**: UK ICO fee paid (tier 1, £52) if you hold customer emails and licence records; no equivalent fee in the US or most EU countries, but a GDPR-grade privacy policy is still needed.

## Worked example

The plan filled in for an example **FPS-overlay tray tool** (launch week, own site + Steam + free Microsoft Store listing), sold from the UK in this example; the regional differences are noted in each table. Sales numbers are **assumptions**; fees use the vault's canonical figures. Paddle's % applies to the checkout total; confirm in your payout report. £1 = $1.27 is an assumption.

### A. Product snapshot (filled)

| Field | Value |
|---|---|
| Product | FrameMeter (FPS overlay) |
| One-line outcome | Your real FPS in every game, without the bloat |
| Free tier | One global overlay layout, manual toggle |
| Pro tier + price | Per-game layouts, multi-monitor, hotkeys: **£5.99 / $6.99 / €6.99 one-time** (own site) / **$6.99** (Steam) |
| Launch discount | Own site: 20% early-bird for 72 h (£4.79 / $5.59 / €5.59). Steam: 15% for 7 days ($5.94) |
| Channels | Own site + Paddle; Steam (Player Tools); Microsoft Store free listing, Pro unlocked via own MoR (0% to Microsoft) |
| Licensing | Self-hosted signed keys; Steam ownership check on the Steam build |
| Business form | UK sole trader in this example (Self Assessment once gross trading income passes £1,000 in 2026/27); a US seller would be a sole proprietor filing Schedule C, an EU seller would use their country's sole-trader form |
| Success metric (30 days) | 150 paid, 2,000 free installs, refund rate under 5% |

### B. Launch budget (first 3 months)

| Item | Cost |
|---|---|
| Azure Artifact Signing about $10 a month × 3 (≈ £7.87 × 3) | ≈ £24 |
| Steam app fee $100 (recouped after $1,000 adjusted gross revenue) | ≈ £79 |
| Domain | ≈ £10 |
| Small VPS for the licence server, about £5 a month × 3 (**unverified**, provider-dependent) | ≈ £15 |
| ICO fee, tier 1 (yearly; UK only — US and most EU sellers have no equivalent) | £52 |
| Sentry Developer, Aptabase free tier | £0 |
| Creator keys (40 keys) | £0 |
| Optional Reddit ad test | £100 |
| **Total without ads / with ads** | **≈ £180 / ≈ £280** |

Break-even without ads: £180 ÷ £4.30 (own-site sale) ≈ **42 sales**, or £180 ÷ £3.85 (full-price Steam sale) ≈ **47 sales**.

### C. Launch-week revenue (assumed)

| Source | Sales | You keep each | Total |
|---|---|---|---|
| Waitlist early-bird (UK buyers shown: £4.79, VAT £0.80, Paddle £0.63; a US buyer at $5.59 leaves ≈ $4.81) | 48 | ≈ £3.36 | £161.28 |
| Own site after the early-bird (£5.99) | 20 | ≈ £4.30 | £86.00 |
| Steam at 15% off ($5.94 × 70% = $4.16) | 90 | ≈ £3.28 | £295.20 |
| Creator codes (10% off, ≈ £3.83 less 25% commission ≈ £2.87) | 12 | ≈ £2.87 | £34.44 |
| **Launch week** | **170** | | **≈ £576.92** |

- After the £180 fixed costs: ≈ £397. Put a share of the profit aside for tax: ≈ 26% (≈ £103) for a UK basic-rate sole trader in England; roughly 25–30% for a US sole proprietor; your country's rate in the EU. Not tax advice.
- Steam pays monthly in arrears, and Paddle pays on its own schedule, so the cash arrives weeks later. Don't spend it on ads in week one.
- Paddle may want bespoke pricing because the price is under $10. If that's a problem, compare Polar or Stripe Managed Payments in [[Payment Providers Compared - Fees Table]].

### D. Differences for a subscription app (e.g. a notes app with sync)

- Launch on own site + Paddle (no Steam). The success metric is **annual subscribers and lifetime buyers**, and the ≈ £19.18 kept per £24.99 renewal (≈ $27.99 per $29.99 US renewal) is the number to protect.
- The extra checklist items are the subscription rules above (US state laws, EU cancellation buttons, the UK DMCC regime), a published data and security model, and Product Hunt or Show HN if it's technical and tryable.

### E. Differences for other kinds of launch

- **Discord bot premium:** launch in your support server and on bot lists (top.gg); the metric is paying servers, and hosting cost per server is the number to protect.
- **Roblox game:** launch is an update plus a thumbnail/icon test; see [[Selling Games and Roblox Items vs Selling Apps]].
- **Browser extension:** store review times (Chrome Web Store, Firefox Add-ons) replace Steam's review; submit a week early.

### F. Second worked example: a SaaS invoice tool launch (web, subscription)

A small web app that turns timesheets into invoices, priced **$9/month or $90/year** (UK £8 / £80 incl. VAT, EU €9 / €90 incl. VAT), sold through a merchant of record.

| Phase | What it looks like |
|---|---|
| T-12 to T-8 | Waitlist landing page with one demo GIF; 10 calls with freelancers; pricing page draft with monthly/annual toggle |
| T-8 to T-6 | MoR approved (legal pages live); webhooks for `subscription.created/updated/canceled` and `payment_failed`; dunning emails; in-app "Cancel subscription" button; renewal reminder email template |
| T-6 to T-3 | 14-day free trial with no card; onboarding checklist; status page; data export |
| T-2 to T-1 | Product Hunt draft; Show HN only if a demo account works without sign-up; email list warned |
| T-0 | Email → Product Hunt → Show HN (if tryable) → two communities of freelancers |
| T+1 to T+4 | Fix top 3 onboarding drop-offs; publish two SEO pages ("invoice template for freelancers UK/US/EU") |

Budget (first 3 months): domain ≈ $12, hosting ≈ $20/month, transactional email free tier, MoR fees per sale only, no ads. Break-even at about **8 paying monthly customers** after MoR fees.

Week-one maths (assumed): 1,200 visitors → 140 trials (11.7%) → 18 paid by day 30 (12.9% trial → paid). At $9/month, MoR at 5% + 50¢ keeps ≈ $8.05 per charge, so MRR ≈ $145 by day 30. The number to grow is **trial → paid**, not visitors.

Region notes: the MoR collects UK VAT, EU VAT and US sales tax for consumer and business sales. Subscription law differs: US state auto-renewal laws (e.g. California) apply now; the EU withdrawal-function rules apply from 2026-06-19 in member states that have transposed them; the UK DMCC subscription regime is expected from January 2027 (secondary legislation pending).

## Common AI mistakes

| Mistake an AI makes | Correct approach |
|---|---|
| Writing a launch plan that starts at launch day | Start 8–12 weeks before; audience and licence flow come first |
| Listing 15 channels on day 0 | Email → community → one public channel, then one new channel every day or two |
| Recommending Lemon Squeezy for a new store | Closed to new stores 2026-11-16; payments stop 2027-03-31 |
| Forgetting store review lead times | Steam, Apple, Google, Chrome Web Store and Microsoft Store each need days; submit early |
| No success metric | Write the 30-day target in the snapshot before launch |
| A UK-only legal checklist for a worldwide launch | Check UK, US and EU rules side by side (table above) |
| Launch discount with no end date or a fake countdown | Real end date; fake urgency breaks UK/EU consumer law and US FTC guidance |
| Treating Product Hunt as the launch | It's one channel; most sales come from the audience you built |

## What great looks like

A launch plan produced from this template is good enough when:
- [ ] The snapshot is complete, including a numeric 30-day success target and the chosen MoR/store.
- [ ] The go/no-go gate passes, with a real purchase and refund tested on every channel.
- [ ] Each launch channel has a written post adapted to that community, with dev disclosure.
- [ ] Legal checks cover UK, US and EU buyers (withdrawal right, honest claims, subscription rules, ad labels, email consent).
- [ ] Budget, break-even sales count and cash timing (payout schedules) are written down.
- [ ] A T+30 retrospective date is in the calendar.

## Pitfalls

| Mistake | Fix |
|---|---|
| Marketing before the purchase → key → activation flow works | Test end to end in sandbox, then with one real purchase and refund |
| Launching on every channel on day 0 | Stagger; you can't answer comments everywhere at once |
| No saved replies on launch day | Write them in T−2 weeks |
| Steam page live for only 2 weeks | Legal minimum; aim for months |
| Launch on a Friday | Launch early in the week so you can patch |
| No success target | Write one in the snapshot before launch |

## Key takeaways

- Licensing, signing, legal pages and refunds must work before marketing starts.
- Build the waitlist, Discord and Steam wishlists for weeks before launch day.
- Stagger channels, answer everyone, patch fast, and measure revenue per visitor.

## FAQ

**Which day of the week should I launch?**
Early in the week (Tuesday or Wednesday), so you have working days to patch. Avoid Fridays and big game-release or Steam sale weeks for a gaming tool.

**Should I launch on Steam and my own site on the same day?**
Usually yes, so the press and creators have one date. Stagger only if the licence server or the Steam build isn't ready. See [[Where to Sell Desktop Software]].

**How big should the launch discount be?**
10–20% for 7 days on Steam and a 72-hour early-bird on your own site. At £5.99, 20% off drops what you keep from ≈ £4.30 to ≈ £3.36, so don't go deeper. See [[Pricing Models for Desktop Utilities]].

**What if Paddle won't approve my domain in time?**
Submit 4+ weeks before launch with the EULA, privacy and refund pages live. Have a second MoR (Polar or Stripe Managed Payments) set up as a fallback.

**Do I need a company before launching?**
No, in the UK, US or most EU countries. UK: a sole trader can start and register for Self Assessment once gross trading income passes £1,000 (£3,000 from 2027-04-06; [[UK Tax and Business Basics for Selling Software]]). US: a sole proprietor reports on Schedule C; an LLC is optional. EU: register under your country's sole-trader form. See [[Legal and Ops for Indie Software]]. Not tax advice.

**What should I do if the launch flops?**
Check the funnel first (download → first run often hides a SmartScreen problem), then the landing page, then the price. Write the T+30 retrospective and pick one fix; see [[Analytics and Metrics for a Paid Desktop App]].

**Can I launch a subscription app before the UK DMCC rules start?**
Yes, but build renewal reminders and easy cancellation now: US state automatic-renewal laws and EU cancellation-button rules already apply, and the UK rules are expected from January 2027 and will apply to existing subscribers' renewals too (details **unverified**). See [[Subscriptions vs One-Time vs Lifetime Deals]].

**Is Product Hunt worth it for a gaming utility?**
Rarely. It fits productivity and developer tools. For a gaming tray tool, short demo videos and creators work better; see [[Marketing a PC Utility]].
**What's the minimum viable launch for a Discord bot premium tier?**
Entitlement checks on premium commands, one subscription SKU, a premium page explaining perks, an announcement in your support server, and saved replies for "I paid but don't have premium". See [[Discord Bot Monetisation and Growth]].

**Does the EU withdrawal button affect my launch?**
If you sell online to EU consumers, member-state laws transposing Directive (EU) 2023/2673 require an online withdrawal function from 2026-06-19 (transposition varies by country). An MoR's checkout may cover part of this; check what it provides for your plan type.

## Unverified / changes fast

- Fee figures in the budget sheet change often; re-check on [[Payment Providers Compared - Fees Table]].
- Channel rules (subreddits, Product Hunt) change; Show HN rules were checked 2026-11-27.
- DMCC Act subscription rules: start expected January 2027, exact day and guidance pending.
- Worked-example sales numbers and VPS costs are assumptions.
- Update 2026-12-01: law-firm commentary (Lewis Silkin, TLT, DWF) reports the UK DMCC subscription regime start brought forward to **January 2027**; secondary legislation and guidance were still pending in October 2026.
- EU withdrawal function: applies from 2026-06-19 where transposed; some member states transposed late.
- Hour-by-hour runbook timings and SaaS conversion rates in the worked example are assumptions.

## Real-world references

- [[Platform Policies and Guidelines Directory]]: Steam, Microsoft Store, Reddit and Product Hunt rules in one place.
- [[Official Documentation Directory]]: Steamworks, Partner Center and MoR setup docs.
- [[Talks, Courses and Channels Worth Your Time]]: launch postmortems and marketing talks.
- [[Screen Blueprints - Common App and Web Screens]]: checkout, licence and onboarding screen layouts to have ready.
- Steamworks discounting rules: https://partner.steamgames.com/doc/marketing/discounts
- Steam refund policy: https://store.steampowered.com/steam_refunds/
- GOV.UK, Self Assessment penalties: https://www.gov.uk/self-assessment-tax-returns/penalties
- ICO data protection fee: https://ico.org.uk/for-organisations/data-protection-fee/

## Sources

- https://partner.steamgames.com/doc/gettingstarted/appfee
- https://partner.steamgames.com/doc/store/coming_soon
- https://partner.steamgames.com/doc/marketing/discounts
- https://learn.microsoft.com/en-us/windows/apps/publish/whats-new-individual-developer
- https://learn.microsoft.com/en-us/windows/apps/publish/get-started
- https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/choose-distribution-path
- https://www.paddle.com/pricing
- https://www.paddle.com/help/start/account-verification/what-is-domain-verification
- https://support.stripe.com/questions/managed-payments-pricing
- https://polar.sh/docs/merchant-of-record/account-reviews
- https://WWW.PRODUCTHUNT.COM/launch/sharing-your-launch
- https://www.gov.uk/set-up-sole-trader
- https://www.gov.uk/register-for-self-assessment/self-employed
- https://www.gov.uk/limited-company-formation/register-your-company
- https://sentry.io/pricing/
- https://aptabase.com/pricing
- https://news.ycombinator.com/showhn.html — Show HN rules (checked 2026-11-27)
- https://www.gov.uk/government/publications/income-tax-increasing-the-trading-allowance/increasing-the-trading-allowance — £3,000 from 2027-04-06 (checked 2026-11-27)
- https://www.lemonsqueezy.com/blog/2026-update — shutdown 2027-03-31 (checked 2026-11-27)
- https://ico.org.uk/for-organisations/data-protection-fee/ — tier 1 £52 (vault fact sheet, checked 2026-11-28)
- https://www.lewissilkin.com/passle/102o14n — UK subscription regime confirmed for January 2027 (search summary, 2026-12-01).
- https://dwfgroup.com/en-ie/news-and-insights/insights/2026/10/dmcca-subscription-contracts-regime-preparing-for-the-new-restrictions — secondary legislation still pending, October 2026 (search summary, 2026-12-01).
- https://www.hoganlovells.com/en/publications/eu-consumer-protection-law-update-new-mandatory-withdrawal-button-what-online-traders-need-to-know — EU withdrawal button from 2026-06-19 (search summary, 2026-12-01).

## Related

- [[Selling Apps MOC]]
- [[Building an Audience Before Launch]]
- [[Marketing a PC Utility]]
- [[Where to Sell Desktop Software]]
- [[Payment Providers Compared - Fees Table]]
- [[Licensing and Anti-Piracy]]
- [[Legal and Ops for Indie Software]]
- [[Desktop App Release Checklist]]
- [[Post-Launch Updates and Pricing Changes]]
- [[From Zero to Shipped Walkthrough]]
- [[Discord Bot Monetisation and Growth]]
- [[Sleek Landing Page and Marketing Site References]]
- [[Sleek SaaS and Web App UI References]]
- [[Selling Games and Roblox Items vs Selling Apps]]
