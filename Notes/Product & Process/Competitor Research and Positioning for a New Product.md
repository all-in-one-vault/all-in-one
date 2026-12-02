---
created: 2026-12-01
updated: 2026-12-01
tags: [product, competitors, positioning, research, differentiation]
source: claude-chat
cssclasses: [sec-product]
type: guide
summary: "A practical competitor-research and positioning method for a solo builder of an app, desktop tool, Discord bot, browser extension, Roblox game or SaaS: finding direct, indirect and do-nothing alternatives per platform, a feature and pricing matrix, onboarding teardowns, review mining with a tested script, choosing a gap, writing a positioning statement and one-line pitch, comparison-page rules (UK / US / EU comparative advertising and trademarks), what you may and may not copy, and worked examples for a clipboard tool and a moderation bot."
use-when: ["starting a product in a space that already has competitors", "deciding what makes a new app different", "writing a positioning statement, tagline or comparison page", "mining competitor reviews for unmet needs", "checking whether copying a feature, UI or name is allowed"]
stack: [python, markdown]
level: beginner
verified: 2026-12-01
---

# Competitor Research and Positioning for a New Product

> The legal rows are a short summary, not legal advice. Comparative advertising and trademark disputes are fact-specific.

> [!summary] TL;DR
> - **Competitors are proof of demand, not a reason to stop.** The job is to find the group of users the existing options serve badly and build for them.
> - **List all alternatives, not only look-alikes:** direct competitors, indirect tools that do the job another way, free/open-source options, and "do nothing / spreadsheet / manual". The last group is often the biggest.
> - **Capture four things per competitor in one sitting:** features, price and plans, onboarding (first 5 minutes), and what reviewers complain about. Use a fixed template so comparisons are fair.
> - **Mine 1–3-star reviews** for repeated complaints by theme. A theme that shows up across several competitors is a market gap; one that shows up for one competitor is that competitor's weakness.
> - **Position, then build:** competitive alternatives → your unique attributes → the value they give → who cares most → the category you claim. Write a one-line pitch from it and test it on the landing page before building more ([[Validating App Ideas]]).
> - **Copy ideas, not expression:** features and common UI patterns are fair game; code, text, icons, art and confusingly similar names are not. Comparison pages must be accurate, verifiable and fair in the UK, US and EU.

## Use this note when

- You found an idea and then found five apps that already do it.
- Your landing page says what the product does but not why anyone should switch.
- You plan a "Product vs Competitor" page.

Read instead:
- Finding the idea → [[Finding App Ideas]]; validating it → [[Validating App Ideas]].
- Teardowns of specific apps → [[App Teardowns MOC]], [[Paid Utility Teardowns]] and [[Feature Ideas Bank]].
- Scoring an idea → [[App Idea Evaluator]].
- Naming and trademarks → [[Naming Your App and Brand Basics]].
- Landing page and marketing copy → [[Marketing a PC Utility]].
- Researching your own users after launch → [[Customer Research After Launch - Research Ops for One Person]].

## 1. Kinds of alternatives

| Kind | Example for a Windows clipboard-history tool | Why it matters |
|---|---|---|
| **Direct** | Other clipboard managers | Feature and price comparison |
| **Built-in** | Windows' own clipboard history (Win+V) | Free and already there; you must beat it clearly |
| **Indirect** | Note apps, text expanders, launchers with clipboard features | Users may already "solve" the job |
| **Free / open source** | Popular open-source clipboard tools | Sets the price floor for basic features |
| **Do nothing / manual** | Retyping, keeping a text file open | The real competitor for most users |

Where to find them per product type:

| Product type | Where to look |
|---|---|
| Desktop tool (Windows/macOS) | Microsoft Store, Steam (software categories, tags), AlternativeTo, GitHub topics, Reddit (r/software, r/windows), "best X for Windows" articles |
| SaaS / web app | G2, Capterra, Product Hunt, Hacker News "Show HN", Google "X alternatives" |
| Discord bot | Top.gg and other bot lists, Discord's App Directory, bot categories, big servers' bot lists |
| Browser extension | Chrome Web Store, Firefox Add-ons, Edge Add-ons; sort by users and ratings |
| Mobile app | App Store and Google Play search, category charts, "similar apps" sections |
| Roblox game | Discover charts and sorts, games with the same genre tags, YouTube/TikTok coverage ([[Marketing a Roblox Game - TikTok, YouTubers, Ads and Sponsors]]) |
| Indie PC game | Steam tags, "More like this", SteamDB, itch.io tags |
| CLI / dev tool | GitHub stars and topics, package registries (npm, PyPI, crates.io), awesome-lists |

Stop at 5–8 alternatives. More adds work without changing the decision.

## 2. The competitor card (one per alternative)

```markdown
# Competitor: {name}
- URL / store link:
- Platform(s):
- Who it's for (their words, from their homepage):
- Price: {free tier?} {paid plans, monthly/yearly/one-time, currency}
- Business model: one-time / subscription / freemium / ads / open source + donations
- Last update / release cadence:
- Size signals: reviews count, ratings, installs/users/servers, GitHub stars
- Strengths (3):
- Weaknesses (3, with evidence: review quotes, own test):
- Onboarding (first 5 minutes): steps to first value, sign-up required?, permissions asked
- Notable details worth learning from (not copying):
- Date checked:
```

Rules:
- Test the product yourself for at least 15 minutes. Screenshots of each onboarding step.
- Record **dates**; prices and features change.
- Note evidence for every weakness. "Feels slow" isn't evidence; "took 4.2 s to open on a mid-range laptop" is.

## 3. The feature and pricing matrix

| Capability (user words) | You (planned) | Built-in | Competitor A | Competitor B | OSS C |
|---|---|---|---|---|---|
| Keeps history after restart | ✓ | Partial | ✓ | ✓ | ✓ |
| Search history | ✓ | ✗ | ✓ | ✓ | ✓ |
| Pinned snippets | ✓ | ✓ | ✓ | ✗ | ✓ |
| Images and files | ✓ | ✓ | ✓ | ✓ | Partial |
| Sync between PCs | Pro | Microsoft account | Paid | ✗ | ✗ |
| Privacy: local-only by default | ✓ | ✗ | ✗ | ✓ | ✓ |
| Price | £5.99 one-time | Free | £3/month | £12 one-time | Free |

Matrix rules:
- Write capabilities as **user outcomes**, not internal feature names.
- Use ✓ / Partial / ✗ with a note for Partial.
- Add price, licence model, platforms and privacy stance as rows; buyers compare those first.
- A matrix where you win every row is a sign of bias. Mark where others are better.

## 4. Review mining

Reviews show what people actually care about. Look at 1–3-star reviews from the last 12–24 months for each competitor.

Method:
1. Collect 30–100 recent reviews per competitor by hand or from exports you are allowed to use. Respect each site's terms; don't run scrapers against sites that forbid them.
2. Tag each negative review with themes using a fixed keyword map.
3. Compare the **share of negative reviews per theme** across competitors.
4. Read the actual reviews behind the top themes; keywords mislead.

### Code: review theme table

Run on 2026-12-01 with Python 3.15.0; actual output below. Sample data is invented.

```python
"""Competitor review mining: tag public reviews with themes using a keyword map,
then compare competitors by complaint share per theme. Python 3.10+, stdlib only.
Input CSV columns: competitor,stars,text  (collect reviews by hand or from an
export you are allowed to use; respect each site's terms).
"""
import csv
import io
import re
from collections import defaultdict

THEMES = {
    "price":        r"\b(price|expensive|subscription|pay(wall)?|cost|refund)\b",
    "performance":  r"\b(slow|lag|cpu|ram|memory|freez\w*|crash\w*)\b",
    "setup":        r"\b(setup|install\w*|confus\w*|onboard\w*|tutorial)\b",
    "sync":         r"\b(sync\w*|cloud|backup|lost (my )?data)\b",
    "support":      r"\b(support|reply|respon\w*|ignored|email)\b",
    "missing:export": r"\b(export|csv|import)\b",
}
NEGATIVE_MAX_STARS = 3

def tag(text):
    t = text.lower()
    return [name for name, rx in THEMES.items() if re.search(rx, t)]

def mine(rows):
    stats = defaultdict(lambda: {"n": 0, "neg": 0, "themes": defaultdict(int)})
    for r in rows:
        s = stats[r["competitor"]]
        s["n"] += 1
        if int(r["stars"]) <= NEGATIVE_MAX_STARS:
            s["neg"] += 1
            for th in tag(r["text"]):
                s["themes"][th] += 1
    return stats

def table(stats):
    names = sorted(stats)
    head = "| Theme (share of negative reviews) | " + " | ".join(names) + " |"
    lines = [head, "|---|" + "---|" * len(names)]
    for th in THEMES:
        cells = []
        for n in names:
            s = stats[n]
            cells.append(f"{s['themes'][th] / s['neg']:.0%}" if s["neg"] else "-")
        lines.append(f"| {th} | " + " | ".join(cells) + " |")
    lines.append("| reviews / negative | " + " | ".join(f"{stats[n]['n']} / {stats[n]['neg']}" for n in names) + " |")
    return "\n".join(lines)

SAMPLE = """competitor,stars,text
ClipA,2,Great until the subscription price went up. Too expensive now.
ClipA,1,Sync lost my data twice. Support never replied.
ClipA,5,Fast and simple.
ClipA,3,No export to CSV which I need for work.
ClipB,2,Uses 400MB of RAM and is slow to open.
ClipB,1,Crashes on startup after update.
ClipB,4,Good but setup was confusing.
ClipB,2,Lag when pasting images, high cpu.
ClipC,1,Install failed, tutorial is out of date.
ClipC,2,Confusing settings, gave up during setup.
ClipC,5,Love it.
"""

if __name__ == "__main__":
    print(table(mine(csv.DictReader(io.StringIO(SAMPLE)))))
```

```text
| Theme (share of negative reviews) | ClipA | ClipB | ClipC |
|---|---|---|---|
| price | 33% | 0% | 0% |
| performance | 0% | 100% | 0% |
| setup | 0% | 0% | 100% |
| sync | 33% | 0% | 0% |
| support | 33% | 0% | 0% |
| missing:export | 33% | 0% | 0% |
| reviews / negative | 4 / 3 | 4 / 3 | 3 / 2 |
```

Reading it: each competitor has a different main weakness (price and sync for A, performance for B, setup for C). No theme spans all three in this tiny sample, so the gap is a **combination**: light and fast, easy setup, fair one-time price. With real data (50+ reviews each) the shares become meaningful; with 3 negatives they are anecdotes. Note that a 4-star review mentioning confusing setup ("ClipB") isn't counted as negative; read 4-star reviews by hand for "good but…" hints.

## 5. Choosing the gap

| Gap type | Signal | Example | Risk |
|---|---|---|---|
| **Underserved segment** | Reviews from one kind of user complaining | Clipboard tool for people who handle sensitive data (local-only, auto-clear) | Segment too small |
| **Price gap** | Everyone is subscription; reviews hate it | One-time licence | Lower lifetime revenue ([[Subscriptions vs One-Time vs Lifetime Deals]]) |
| **Quality gap** | Performance or reliability complaints across competitors | Small, fast, native app | Hard to prove without demo |
| **Platform gap** | Popular on one platform, missing on another | A macOS-only tool's Windows equivalent | Platform conventions differ |
| **Simplicity gap** | Setup and confusion complaints | Opinionated defaults, zero config | Power users want options |
| **Trust gap** | Privacy, ads, data-selling complaints | Open source, no telemetry by default | Must stay true to it |
| **Integration gap** | "Doesn't work with X" | Works with a game launcher, Discord, Notion | Depends on others' APIs |

Choose **one** primary gap and at most two supporting ones. Positioning that tries to win on everything wins on nothing.

## 6. Positioning

A five-step method (adapted from April Dunford's positioning process):

| Step | Question | Clipboard-tool answer |
|---|---|---|
| 1. Competitive alternatives | What would target users use if this didn't exist? | Windows Win+V, a subscription clipboard app, retyping |
| 2. Unique attributes | What do we have that they don't? | Local-only by default, auto-clear for sensitive items, opens in under 100 ms, one-time price |
| 3. Value | What do those attributes let users do? | Keep a long history without worrying about passwords and client data leaking |
| 4. Target customers | Who cares most about that value? | Support agents, developers and admins who copy sensitive data all day |
| 5. Market category | What frame makes the value obvious? | "Private clipboard manager for Windows" |

### Positioning statement template

```text
For {target customer} who {need / situation},
{product} is a {market category}
that {key value}.
Unlike {primary alternative}, it {main difference, with proof}.
```

Example:

```text
For support agents and admins who copy sensitive data all day,
SnipVault is a private clipboard manager for Windows
that keeps months of history searchable without sending anything to the cloud.
Unlike Windows' built-in clipboard history, it auto-clears passwords and
card-number patterns after 60 seconds and never syncs unless you turn it on.
```

### From positioning to copy

| Output | Example |
|---|---|
| One-line pitch | "A private clipboard manager for Windows. Months of history, nothing leaves your PC." |
| Hero subheading | "Search everything you've copied. Passwords and card numbers clear themselves." |
| Three benefit bullets | Search months of history · Sensitive items auto-clear · Opens instantly, 8 MB of RAM |
| Proof points | A benchmark table, a privacy statement, open-source privacy module |
| Pricing frame | "£5.99 once. No subscription." |

Test the pitch before building more: landing-page variants and fake-door tests ([[Validating App Ideas]]), or five-second tests with people in the target group ("What does this product do? Who is it for?").

## 7. Comparison pages and what you may copy

### Comparative advertising (UK / US / EU)

| | UK | US | EU |
|---|---|---|---|
| Is naming competitors allowed? | Yes, if the comparison is not misleading, compares like with like, and is objective and verifiable (Business Protection from Misleading Marketing Regulations 2008; CAP Code) | Yes; truthful, non-deceptive comparisons are encouraged by the FTC; false claims can lead to Lanham Act claims by competitors | Yes, under the Misleading and Comparative Advertising Directive (2006/114/EC) conditions: not misleading, same needs, objective and verifiable features, no denigration, no trademark free-riding |
| Using competitor trademarks | Nominative use to identify them is generally fine; no implied endorsement; don't use their logo as yours | Nominative fair use: only as much as needed to identify | Allowed within the directive's conditions |
| Price comparisons | Same date, same plan level, include all mandatory costs | Accurate and current | Same |
| Keep evidence | Yes: date-stamped screenshots and test methods | Yes | Yes |

Comparison-page rules:
- Put the **date checked** on the page ("Prices checked 2026-12-01").
- Compare like for like (yearly vs yearly; same tier).
- Show where the competitor is better; it builds trust and protects you.
- Link to the competitor's own pricing page.
- Review the page every quarter; out-of-date comparisons become misleading.

### What you may copy

| Thing | OK to reuse? | Notes |
|---|---|---|
| A feature idea (e.g. "pin a snippet") | Yes | Ideas and functions are not protected by copyright |
| Common UI patterns (tabs, search box, tray menu) | Yes | Standard patterns are everyone's |
| Exact layout, styling and look as a whole ("trade dress") | Risky | Confusingly similar overall appearance can be challenged |
| Text, help docs, marketing copy | No | Copyright |
| Icons, illustrations, sounds, screenshots | No | Copyright; licence your own ([[Asset Licences Cheat Sheet - What You Can Ship in a Paid App]]) |
| Code | No (unless its licence allows) | Respect open-source licences ([[Open Source, Closed Source and Licences]]) |
| Name, logo, similar-sounding brand | No | Trademark and passing-off risk ([[Naming Your App and Brand Basics]]) |
| File formats for import/export | Usually yes for interoperability | Implementing a format is generally fine; check for patents and licence terms of specs |
| Reverse engineering their app | Limited | Narrow interoperability exceptions exist (EU Software Directive art. 6, UK CDPA s.50B, US case law/DMCA exemptions); EULAs may forbid it. Don't use it to copy |

## 8. Onboarding teardown protocol (15 minutes per competitor)

Use the same steps for every competitor so the results are comparable.

| Minute | Step | Record |
|---|---|---|
| 0 | Start a screen recording and a timer; fresh browser profile or clean VM | — |
| 0–2 | Landing page: what do they claim, for whom, at what price? | Headline, subheading, price shown or hidden |
| 2–5 | Sign-up / install: steps, permissions, account required? | Step count, permissions list, friction points |
| 5–10 | First value: how long until the core job is done once? | Time to first value, number of clicks |
| 10–13 | Paywall: where and how does it ask for money? | Paywall moment, trial type, tone |
| 13–15 | Exit: how easy is it to uninstall, cancel or delete the account? | Steps; any dark patterns |

Then write three lines: **what to learn from**, **what to avoid**, **what users of this product still have to do by hand**. The third line often reveals the gap.

Teardown rules by platform:
- **Discord bots:** test in a fresh test server; note required permissions (Administrator requests are a common weakness), setup commands and dashboard sign-in.
- **Browser extensions:** note the permission warnings at install; broad host permissions put privacy-minded users off.
- **Mobile apps:** note pre-permission screens, paywall on first launch, and trial terms on the paywall.
- **Roblox games:** play the first 10 minutes as a new player; note tutorial length, first reward, first purchase prompt and how often it repeats ([[Onboarding Patterns That Work]]).
- **Desktop tools:** note installer size, admin rights, startup time, tray behaviour and RAM after 10 minutes.

## 9. Reading competitor pricing

| Look at | Why |
|---|---|
| Price anchors (the highlighted plan) | Shows which plan they want most people on |
| What is gated on the free tier | Reveals what they believe drives upgrades ([[Free vs Pro Feature Splits]]) |
| Monthly vs yearly gap | Large gaps signal churn worries |
| Regional prices | PPP or not; currency handling ([[Localising the Store Page and Pricing]]) |
| Lifetime offers | Often a cash-flow need or a past AppSumo deal |
| Price history | Wayback Machine snapshots show rises and model changes |
| Reviews mentioning price | Whether users feel the price is fair |

Price positioning options for a new entrant:

| Option | When it works | Risk |
|---|---|---|
| **Below the market** | Simpler product for a price-sensitive segment | Signals lower quality; hard to raise later |
| **At the market** | Differentiation is elsewhere (trust, speed) | Must explain the difference clearly |
| **Above the market** | Clear premium attribute for a segment that pays (business, pros) | Needs strong proof and support |
| **Different model** | Everyone is subscription and users hate it (or vice versa) | Model must fit your costs ([[Subscriptions vs One-Time vs Lifetime Deals]]) |

## 10. Using AI in competitor research (guardrails)

| Task | AI is useful for | Check yourself |
|---|---|---|
| Listing alternatives | A first long list from a description of the job | Every name exists and is current; add built-ins |
| Summarising a competitor's site | A first draft of the card | Prices, plans and features against the live page, with the date |
| Tagging reviews | Suggesting themes from a sample you paste | Read the reviews behind each theme |
| Drafting positioning | Variants of the statement and pitch | Every claim is true and provable |
| Comparison pages | Draft table layout | Every cell verified; dated |

Prompt for a competitor card draft:

```text
Using ONLY the text pasted below (copied from {competitor}'s website on {date}),
fill this card: who it's for (their words), plans and prices (exact),
business model, three strengths they claim. Write "not stated" when the text
doesn't say. Do not use outside knowledge. Do not guess prices.
---
{pasted text}
```

## 11. Keeping it current

| When | What |
|---|---|
| Before building (week 0) | Full research: cards, matrix, review mining, positioning |
| Before launch | Refresh prices and features; final copy |
| Quarterly | Check competitors' changelogs and prices; update comparison pages |
| When a competitor launches a big change | Read their reviews 2–4 weeks later to see how users reacted |
| When your positioning stops converting | Re-run steps 1–6 |

Set up cheap monitoring: follow competitors' changelogs, release feeds or GitHub releases; save a monthly screenshot of their pricing page.

## What great looks like

- [ ] 5–8 alternatives including built-in, open-source and do-nothing options.
- [ ] One card per alternative using the same template, with dates and evidence.
- [ ] A matrix in user language, honest about where others win.
- [ ] Review mining across competitors, read behind the numbers.
- [ ] One primary gap chosen with evidence.
- [ ] A positioning statement and one-line pitch derived from the five steps.
- [ ] Pitch tested with real target users before more building.
- [ ] Comparison pages dated, like-for-like and reviewed quarterly.
- [ ] Nothing copied that is protected (text, art, code, names).

## Worked example 1: a Windows clipboard-history tool

- Alternatives: Windows Win+V, two paid clipboard apps (one subscription, one one-time), one open-source tool, and "retype it".
- Review mining (≈60 negative reviews each, by hand): subscription price and sync data loss for the subscription app; RAM and startup time for the one-time app; setup confusion for the open-source tool; across all, privacy worries about passwords in history.
- Gap: **trust** (primary), with **quality** (speed) and **price** (one-time) supporting.
- Positioning: the SnipVault statement in section 6.
- Product decisions that follow: sensitive-pattern auto-clear in the MVP; no cloud sync in 1.0; a startup-time budget of 100 ms in the spec ([[One-Page Spec Template]]); no telemetry by default.
- Region notes: price shown as £5.99 / $6.99 / €6.99 with VAT included for UK/EU buyers on the site; comparison page dated and like-for-like.

## Worked example 2: a Discord moderation bot entering a crowded category

- Alternatives: three very large moderation bots, Discord's built-in AutoMod, and "moderators doing it by hand".
- Research sources: bot-list pages and reviews, support servers' public channels, Reddit threads from server owners, testing each bot in a test server for an evening.
- Findings: the big bots are powerful but complex dashboards; complaints about premium-only basics and slow support; AutoMod covers keyword filters but not raids or appeal workflows.
- Gap: **simplicity + appeals** for mid-size community servers (1k–20k members) run by volunteer moderators.
- Positioning statement:

```text
For volunteer mod teams in 1k–20k member servers,
ModLite is a moderation bot with built-in appeals
that turns bans, warnings and appeals into one simple log.
Unlike the big all-in-one bots, it sets up in two commands
and keeps raid protection and appeals in the free tier.
```

- Copy rules followed: no competitor logos; comparison table dated; "AutoMod" named only to explain what ModLite adds.
- Next step: validate with a waitlist in moderation communities and a fake-door "/appeals" command in a beta bot ([[Validating App Ideas]]), then build per [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]].

## Common AI mistakes

| Mistake | Why it is wrong | Fix |
|---|---|---|
| Listing only look-alike products | Misses built-in and do-nothing options | Include all five kinds of alternatives |
| A feature matrix where "you" win every row | Biased, unconvincing | Mark where others win |
| Summarising reviews from memory | Invented quotes and stats | Use collected reviews; cite them |
| Positioning on "better UI" | Not a unique, provable attribute | Choose a specific, provable difference |
| Undated competitor prices | Becomes misleading | Date every comparison |
| Suggesting copying a competitor's text or icons | Copyright infringement | Reuse ideas, not expression |
| Recommending scraping review sites | May breach terms | Collect manually or use permitted exports |

## FAQ

**What if there are no competitors?**
Then the main alternative is "do nothing" or a manual workaround. Research how people do it today; it may also mean the need is small.

**Should I avoid a market with a big free competitor?**
Not always. Find who the free option serves badly (power users, privacy-conscious users, a niche workflow).

**How long should this take?**
One to two focused days before building; one to two hours a quarter after launch.

**Can I mention a competitor in ads?**
Usually yes if the claim is true, verifiable and fair; ad platforms also have their own trademark policies. Check before bidding on competitor names.

**Do I need to change positioning later?**
Often, after launch data shows who actually buys. Re-run the five steps with real customer data ([[Customer Research After Launch - Research Ops for One Person]]).

**Is it OK to ask competitor users for interviews?**
Yes, if you recruit honestly (no pretending to be the competitor) and follow the same consent rules as any research.

## Pitfalls

- **Feature-copy spiral:** matching every competitor feature makes a worse version of them.
- **Positioning by adjectives** ("powerful, simple, beautiful") instead of provable attributes.
- **Ignoring the built-in option** (Windows, Discord AutoMod, iOS features).
- **Stale comparison pages** that now misstate prices.
- **Researching forever** instead of testing the pitch.

## Unverified / changes fast

- Competitor prices, features and review counts change constantly; every example here is illustrative.
- Comparative advertising rules summarised from the named laws and codes; not re-checked on 2026-12-01.
- Ad-platform trademark policies (Google Ads, Meta) change; check before bidding on competitor terms.

## Real-world references

- [[App Teardowns MOC]] and [[Paid Utility Teardowns]] — how existing apps are built and sold.
- [[Feature Ideas Bank]] — features and which apps they come from.
- [[Indie Desktop App Case Studies]] — how small tools found their gap.
- April Dunford, *Obviously Awesome* (positioning method); UK CAP Code section on comparisons; FTC Statement of Policy Regarding Comparative Advertising; EU Directive 2006/114/EC.

## Sources

- No fast-changing figures were checked on the web for this note on 2026-12-01; legal references point to long-standing laws and codes named above.

## Related

- [[Product & Process MOC]]
- [[Finding App Ideas]]
- [[Validating App Ideas]]
- [[Naming Your App and Brand Basics]]
- [[One-Page Spec Template]]
- [[Prioritisation Frameworks]]
- [[Marketing a PC Utility]]
- [[App Idea Evaluator]]
- [[Customer Research After Launch - Research Ops for One Person]]
- [[Open Source, Closed Source and Licences]]
