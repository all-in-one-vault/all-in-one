---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, selling, audience]
source: claude-chat
cssclasses: [sec-selling]
type: guide
summary: "The 8–12 weeks before launching a paid app or tool: waitlist page and email sequence, Discord setup, weekly devlog topics, Steam Coming Soon wishlists, beta programme, building in public, open-core on GitHub, a Discord purchase-ping webhook in C#, and a 12-week timeline."
use-when: ["starting pre-launch marketing for an app or game", "setting up a waitlist and welcome emails", "creating a Discord server for a product", "planning a beta on varied hardware", "deciding whether to open-source the free core"]
stack: [discord, email, steam, github, csharp]
level: beginner
verified: 2026-11-27
---

# Building an Audience Before Launch

> [!summary] TL;DR
> - Launching to nobody is the most common indie failure. **Start 8–12 weeks out**: waitlist, Discord, weekly devlog, and (for gaming tools) a Steam Coming Soon page live **well beyond the 2-week minimum**.
> - The waitlist uses **double opt-in**, states how often you'll email, and has an unsubscribe link in every email.
> - Run a **beta on varied hardware** (NVIDIA/AMD/Intel, HDR, multi-monitor); pay testers in Pro keys and changelog credit; collect quotes with permission.
> - An **open-source free core** on GitHub builds trust and search traffic; keep Pro in a separate closed module.
> - Launch day **converts** the audience you built; it doesn't create one (komorebi: ~2k Discord + ~4k YouTube + 10k+ stars → $901 first month).

## Use this note when

- You have a working prototype and a launch date 2–3 months away.
- You need copy for a waitlist page or welcome email.
- You're setting up Discord or a beta.

Read instead:
- Launch week and the 30 days around it → [[Marketing a PC Utility]].
- The full checklist → [[Launch Plan Template]].
- Feedback loops and building in public in general → [[User Feedback Loops and Building in Public]].
- Testing and beta QA → [[Beta Testing and Manual QA]].

Launching to nobody is the most common indie failure. This note covers the 8–12 weeks before launch: a waitlist, a Discord, a devlog, Steam wishlists and a beta. Launch-day tactics are in [[Marketing a PC Utility]]; the full timeline is in [[Launch Plan Template]].

## Why bother (evidence)

- **komorebi** (a Windows tiling WM) had about 2k Discord members, about 4k YouTube subscribers and 10k+ GitHub stars before it sold commercial licences. The first month brought in **$901 from 14 customers**. See [[Indie Desktop App Case Studies]].
- Product Hunt's own launch guide warns against launching cold.
- On Steam a **Coming Soon page must be live for at least 2 weeks** before release, so wishlist collection is built into the process.

## The four assets

| Asset | Setup | Goal before launch (set your own) |
|---|---|---|
| **Waitlist (email)** | A landing page with one field. Use a newsletter tool with **double opt-in** | Your launch-day buyers |
| **Discord** | A small server, 5 channels | Beta testers, feedback, social proof |
| **Devlog** | Weekly short posts (site + Steam + socials) | Search traffic, trust, content to reuse |
| **Steam Coming Soon page** (if a gaming utility) | Steamworks → store page live early | Wishlists. Steam emails wishlisters when you launch or discount |

## Waitlist page (copy for an FPS-overlay tool)

The example is a Windows tray tool that shows FPS, frame times and temperatures in any game. Working name: **FrameMeter**; swap in your own product.

> **Your real FPS, in every game, without the bloat.**
> FrameMeter shows frame times, 1% lows and temps in a tiny overlay, and never injects into the game. Launching <month>.
> [ your@email ]  [Get early access]
> *Early-access members get the beta first and an early-bird discount at launch. One email a fortnight, unsubscribe anytime.*

Consent notes: in the UK and EU the signup is consent to marketing email, so say what you'll send and how often, keep proof of consent (double opt-in does this), and add an unsubscribe link to every email. US law (CAN-SPAM) doesn't need prior consent, but the same double opt-in keeps one list legal everywhere and protects deliverability. Mention the newsletter provider in your privacy policy ([[Legal and Ops for Indie Software]]). *Regional specifics below; UK PECR/GDPR details not re-checked here.*

Waitlist email sequence:
1. **Welcome (immediate):** thanks, what FrameMeter is, one GIF, "reply and tell me which games you play". The replies become your SEO and overlay-layout list.
2. **Every 2 weeks:** a devlog digest (what shipped, a clip, one question).
3. **T−14 days:** beta invite (link to the Discord `#beta`).
4. **T−7:** launch date + early-bird code.
5. **T0:** "It's live." Code valid 72 h.
6. **T+3:** the last reminder for the early-bird.

## Email marketing rules by region

Not legal advice. Quick comparison, then UK detail (the EU model is very similar):

| | UK (PECR + UK GDPR) | EU (ePrivacy Directive + GDPR, national laws) | US (CAN-SPAM) |
|---|---|---|---|
| Marketing email to individuals | Consent, or soft opt-in for your own buyers | Consent, or the same soft opt-in for existing customers (art. 13(2)); details vary by country | No prior consent needed |
| Business addresses | Lighter rules for corporate subscribers | Some countries (e.g. Germany) require consent for B2B too | Same as consumers |
| Every email | Identity, working unsubscribe | Identity, working unsubscribe | Unsubscribe honoured within 10 business days, honest subject line, a valid postal address |
| Practical rule | Double opt-in for everyone, unsubscribe in every email, and one list can be sent anywhere | | |

(Canada's CASL is consent-based like the UK/EU, if you have Canadian subscribers.)

### UK detail (PECR)

These are the long-standing rules; check the ICO's current guidance before you send, because the Data (Use and Access) Act 2025 is changing parts of PECR.

- **PECR regulation 22:** you can't send marketing email to an individual unless they **consented**, or the **soft opt-in** applies. A waitlist sign-up is consent, as long as the form says what you'll send.
- **Soft opt-in** covers people who **bought from you** (or negotiated to buy), for **your own similar products**, if you gave them a clear chance to opt out when you collected the address and in every email. Use it for "FrameMeter 2.0 is out" emails to buyers. It does **not** cover waitlist people who never bought, or emails about a different product line (sending offers for your notes app to buyers of your FPS overlay is a grey area; ask for consent).
- **Consent must be specific and recorded.** No pre-ticked boxes. Double opt-in gives you a timestamp and IP from the confirmation click, which is your proof.
- **Business addresses** (corporate subscribers) have lighter PECR rules, but UK GDPR still applies to named people. For a B2B tier, still give an opt-out in every email; see [[Selling to Businesses]].
- **Every email:** your identity (trading name), a working unsubscribe link, and no disguised sender. Act on unsubscribes promptly.
- **Penalties:** the DUAA raises PECR fines to UK GDPR levels (up to £17.5m or 4% of turnover). The commencement date was **not re-checked** (**unverified**).
- **Privacy policy:** name the newsletter provider as a processor, and say how long you keep waitlist emails (for example, delete non-openers 12 months after launch).

Sign-up form wording that covers it:

> Email me about FrameMeter's beta and launch (about one email a fortnight). Unsubscribe anytime. Privacy policy: <link>

### Waitlist page structure that converts

Copy the layout of polished launch pages rather than inventing one; see [[Sleek Landing Page and Marketing Site References]] for examples.

| Block | Content | Why |
|---|---|---|
| Hero | One-line outcome, 5–10 s looping GIF or video of the product doing the job, one email field | Visitors decide in seconds; the GIF proves it exists |
| Social proof (when you have it) | Beta tester quotes (with permission), Discord member count, GitHub stars | Reduces "is this real?" doubt |
| Three benefit rows | Outcome-first sentences with a screenshot each | Answers "what does it do for me?" |
| What happens next | "Beta in <month>, early-bird price at launch, one email a fortnight" | Sets expectations, supports consent |
| FAQ | Price model, platforms, privacy, anti-cheat (gaming), data export (sync apps) | Removes objections before launch |
| Footer | Privacy policy, contact, company or trading name | Required for consent and trust |

### Code: double opt-in waitlist endpoint with consent proof

Not run — check before use. Python 3.11+, FastAPI 0.115+ and SQLite. Records what the person agreed to (form wording version), when they confirmed, and a salted hash of the IP rather than the raw IP. Sending the email is left to your provider's API.

```python
# waitlist.py  -  uvicorn waitlist:app
import hashlib, os, secrets, sqlite3, datetime as dt
from fastapi import FastAPI, Form, HTTPException, Request
from fastapi.responses import HTMLResponse

DB = sqlite3.connect("waitlist.db", check_same_thread=False)
DB.execute("""CREATE TABLE IF NOT EXISTS signup(
  email TEXT PRIMARY KEY, token TEXT, consent_text_version TEXT,
  requested_at TEXT, confirmed_at TEXT, ip_hash TEXT, source TEXT)""")
SALT = os.environ["WAITLIST_IP_SALT"]            # random string kept outside the repo
CONSENT_VERSION = "2026-12-01-v1"                 # bump whenever the form wording changes
app = FastAPI()

def now() -> str:
    return dt.datetime.now(dt.timezone.utc).isoformat()

def send_confirm_email(email: str, link: str) -> None:
    ...  # call your newsletter/transactional provider here

@app.post("/waitlist")
def join(request: Request, email: str = Form(...), source: str = Form("site")):
    email = email.strip().lower()
    if "@" not in email or len(email) > 254:
        raise HTTPException(400, "Invalid email")
    token = secrets.token_urlsafe(24)
    ip_hash = hashlib.sha256((SALT + (request.client.host if request.client else "")).encode()).hexdigest()
    DB.execute("""INSERT INTO signup(email, token, consent_text_version, requested_at, ip_hash, source)
                  VALUES (?,?,?,?,?,?)
                  ON CONFLICT(email) DO UPDATE SET token=excluded.token, requested_at=excluded.requested_at""",
               (email, token, CONSENT_VERSION, now(), ip_hash, source[:40]))
    DB.commit()
    send_confirm_email(email, f"https://example.com/waitlist/confirm?t={token}")
    return {"ok": True, "message": "Check your inbox to confirm."}   # same reply whether new or existing

@app.get("/waitlist/confirm", response_class=HTMLResponse)
def confirm(t: str):
    cur = DB.execute("UPDATE signup SET confirmed_at=?, token=NULL WHERE token=? AND confirmed_at IS NULL", (now(), t))
    DB.commit()
    return "<p>You're on the list. One email a fortnight; unsubscribe any time.</p>" if cur.rowcount else "<p>Link already used or expired.</p>"
```

Only rows with `confirmed_at` set may receive marketing email. Add rate limiting and a bot check (honeypot field) before going live.

## Audience channels by project type

| Project | Owned channel | Community channel | Wishlist or waitlist equivalent | Pre-launch proof |
|---|---|---|---|---|
| Desktop tool | Email list | Discord, subreddits | Steam Coming Soon (gaming tools), waitlist | Beta on varied hardware |
| Discord bot | Support server announcements + email for premium buyers | The support server itself, bot lists | "Premium waitlist" role in the support server | Public beta of free commands in real servers |
| Roblox experience | Roblox group (shouts), Discord | TikTok/YouTube Shorts, Roblox DevForum showcase | Group members, game "favourites" and notify-me on an upcoming experience | Playtests in a test place; retention numbers |
| Web/SaaS | Email list | Niche communities, LinkedIn/X | Waitlist with use-case question | Design partners using it weekly |
| Mobile app | Email list | TikTok/Instagram demos | Pre-registration on Google Play; TestFlight public link | Closed testing track (Google Play requires a closed test with testers for new personal developer accounts; numbers **unverified**) |
| Indie game | Email list, Steam | Discord, festivals | Steam wishlists, demo | Next Fest demo results |
| Browser extension | Email list | Reddit, Product Hunt | Waitlist | Free version live in the store |

## Discord setup

Channels:
- `#announcements` (read-only; releases)
- `#start-here` (rules + FAQ + links)
- `#support`
- `#feature-requests` (forum channel; one post per idea, react to vote)
- `#showcase` (overlay layouts, setup screenshots)
- `#beta` (role-gated)

Rules of thumb:
- Turn on community onboarding / rules screening so new members see the rules first.
- Use a `Beta` role for testers and a `Supporter` role for buyers (assign by hand, or with a bot after purchase).
- Show up daily in the early weeks. A dead server is worse than none.
- Reward the most helpful members and bug reporters with Pro keys.

## Devlog cadence and ideas

Post weekly; 150–400 words plus one GIF is enough. Cross-post to the site (for SEO), Steam (events/announcements once the page exists), and Reddit only when the post genuinely helps people.

Topic bank for the FPS-overlay tool:
1. "How Windows reports frame timing (and why many overlays inject)"
2. "Measuring: does an overlay cost FPS?" (honest numbers from your own tests)
3. "Building a multi-monitor overlay on Windows: what I learned"
4. "The games where 1% lows matter most" (community input)
5. "Anti-cheat: what FrameMeter does and doesn't touch"
6. "Beta 0.3: per-game overlay layouts"
7. "Pricing: why it's a one-time £5.99 / $6.99 / €6.99" (transparency builds trust)

Other kinds of product: for a sync or security app, the data model, the encryption choices, the threat model, the "why local-first" story and the audit plan; for a Discord bot, new commands, uptime and scaling stories; for a Roblox game, update logs and teaser clips in the group and on TikTok; for a habit-tracker app, design decisions and the research behind streaks.

## Beta programme

| Step | How |
|---|---|
| Recruit | Waitlist + Discord. Aim for a range of GPUs and monitors (NVIDIA/AMD/Intel, HDR, multi-monitor) |
| Distribute | Signed beta builds in `#beta`, or a Steam beta branch (Steam keys rules: Release State Override keys are for beta/press, are limited, and must never be sold) |
| Collect | A bug-report form/template (Windows version, GPU + driver, monitors, log file) |
| Reward | A free Pro licence for active testers. Credit them in the changelog |
| Quotes | Ask permission to use 2–3 quotes on the landing page |

## Building in public (socials)

| Platform | What works for a utility dev | Cadence |
|---|---|---|
| YouTube | Short devlogs (2–5 min), "how I built X on Windows", demos | Every 2–4 weeks |
| YouTube Shorts / TikTok | 15–25 s demo clips per game or use case | 2–3 a week near launch |
| X / Bluesky / Mastodon | GIFs of progress, tiny technical threads | A few a week |
| Reddit | Help in threads; devlog posts only where allowed | Weekly participation, rare self-posts |
| Steam (once the page exists) | Events/announcements; they reach followers and wishlisters | Each milestone |
| Your site | Devlog posts (SEO), changelog | Weekly |

Write once, post the same story in the native shape of each platform. Always disclose it's your product.

## Welcome email (copy)

> **Subject:** You're on the FrameMeter list (and a quick question)
>
> Thanks for signing up. FrameMeter shows your real FPS, frame times and temps in a tiny overlay, without injecting into the game. [GIF]
>
> What happens next: one email every two weeks with what I built, early beta access around <date>, and an early-bird price at launch.
>
> Quick question: **which games do you play most?** Just hit reply. I read every answer, and the top games get overlay layouts first.
>
> — <your name>, solo developer
> Unsubscribe anytime: <link>

## Code: Discord purchase pings (social proof)

Not run — check before use. C# fragment for the licence server in [[Licensing and Anti-Piracy]]; call it after a new licence is created. Never post emails or names; the webhook URL is a secret (environment variable).

```csharp
// DiscordPing.cs
using System.Net.Http.Json;

public static class DiscordPing
{
    private static readonly HttpClient Http = new() { Timeout = TimeSpan.FromSeconds(5) };
    private static readonly string? Url = Environment.GetEnvironmentVariable("DISCORD_SALES_WEBHOOK"); // https://discord.com/api/webhooks/YOUR_ID/YOUR_TOKEN

    public static async Task NewSupporterAsync(string countryCode, int supporterNumber)
    {
        if (string.IsNullOrEmpty(Url)) return;
        var text = $"Someone in {countryCode} just went Pro. That's supporter #{supporterNumber}. Thank you!";
        try { await Http.PostAsJsonAsync(Url, new { content = text, allowed_mentions = new { parse = Array.Empty<string>() } }); }
        catch { /* never fail a purchase because Discord is down */ }
    }
}
```

## Open-source / free core as audience builder

Releasing the free core on GitHub (as ShareX, Rectangle and komorebi did in different ways) builds stars, trust and contributions, and gives you a README with a GIF that ranks in search. The trade-off: forks and self-builds of Pro features are possible, so keep Pro in a separate closed module or licence it differently. See the patterns in [[Indie Desktop App Case Studies]].

## 12-week pre-launch timeline

| Week | Focus |
|---|---|
| −12 | Waitlist page live; Discord created; first devlog |
| −11 | Pick 5 target subreddits; start participating (no promotion) |
| −10 | Steam Coming Soon page drafted (gaming tool); Microsoft Store name reserved |
| −9 | Devlog 2; reply to every waitlist reply |
| −8 | Closed alpha (10 people from Discord) |
| −7 | Steam page live (well over the 2-week minimum) |
| −6 | Devlog 3 with a clip; start a creator list ([[Affiliate and Creator Partnerships]]) |
| −5 | Beta opens to the waitlist |
| −4 | Collect quotes; fix the top bugs |
| −3 | Press kit page live |
| −2 | Creator outreach (keys + clip) |
| −1 | Launch date email; early-bird code; final build |
| 0 | Launch ([[Marketing a PC Utility]] 30-day calendar) |

## Audience targets (set your own)

No reliable public benchmarks were researched for waitlist-to-buyer or wishlist-to-sale rates. Set a target, measure, and adjust:

| Asset | Example target before launch | Measure |
|---|---|---|
| Waitlist | 300–1,000 emails | Open rate of the T−7 email; launch-week purchases from the early-bird code |
| Discord | 100–500 members | Daily active chatters, beta bug reports |
| Steam wishlists (gaming tool) | As many as possible; launch when the number stops growing fast | Wishlist → purchase in the first week |
| Devlog | 8–12 posts | Search impressions in Search Console |

## Worked example

What 12 weeks of audience work might be worth on launch week, using the vault's canonical prices. Conversion rates are **assumptions**, not benchmarks (none were researched). Paddle's % applies to the checkout total; confirm in your payout report. £1 = $1.27 is an assumption.

### A. FPS-overlay tool, early-bird 20% off for 72 hours

| Step | Number |
|---|---|
| Waitlist at T−1 (double opt-in confirmed) | 600 |
| T0 "It's live" email opened (assumed 45%) | 270 |
| Bought in the 72-hour window (assumed 8% of the list) | **48** |
| Early-bird price | £5.99 − 20% = £4.79 |
| VAT (÷ 6) | £0.80, so net £3.99 |
| Paddle 5% of £4.79 + 50¢ ≈ £0.24 + £0.39 | £0.63 |
| **You keep per sale** | **≈ £3.36** from a UK buyer (Paddle wants bespoke pricing under $10; check) |
| Other regions | US: $6.99 − 20% = $5.59, no VAT, fee $0.28 + $0.50 → **≈ $4.81**. Germany: €5.59 incl. 19% VAT, net €4.70, fee €0.28 + €0.46 → **≈ €3.96** |
| Launch-week receipts from the list | 48 × £3.36 = **£161.28** if every buyer were in the UK (the cautious case; a US-heavy list earns more) |

Plus Steam: assume 2,000 wishlists, and that 5% buy in launch week (assumed; game benchmarks don't transfer cleanly to tools) = 100 sales at $6.99 → $4.89 each after Valve's 30% ≈ £3.85 → **£385**. The $100 (≈ £79) Steam Direct fee is recoupable once the app has made $1,000 gross (long-standing Steam rule, not re-checked).

Costs of the pre-launch: domain about £10 / $12 / €12 a year, newsletter tool free at this size (most tools have a free tier under about 1,000 subscribers; **unverified** per tool), Steam Direct ≈ £79, Discord free. The real cost is your time: about 3 hours a week for 12 weeks.

Is a smaller discount better? With 10% off (£5.39) you keep ≈ £3.83 (see [[Affiliate and Creator Partnerships]]). That beats 20% off only if at least 48 × 3.36 ÷ 3.83 ≈ **43** people still buy. Test it on the next release, not on launch day.

### B. Desktop notes app, founder lifetime offer

- Waitlist 400 (people who read the "why local-first" devlogs). Founder lifetime licence for the local Pro features **£49 / $59 / €55** for the first 14 days (normally £59); cloud sync stays a separate subscription, because it has running costs.
- £49 (UK buyer): VAT £8.17, net £40.83; Paddle 5% £2.45 + £0.39 = £2.84 → **≈ £37.99** kept per sale. A US buyer at $59 keeps you $59 − $2.95 − $0.50 ≈ **$55.55**.
- Assume 5% of the list = **20 sales** → **£759.80**.
- Trade-off: lifetime buyers never renew. 20 annual subscribers at £24.99 (≈ £19.18 each) would bring £383.60 in year 1 and, at 70% renewal, about £840 over 3 years. Cap founder seats (for example 100) and see [[Subscriptions vs One-Time vs Lifetime Deals]].

### C. Tax check

Launch week from all three sources ≈ £161 + £385 + £760 ≈ **£1,306** (≈ $1,660 / €1,530). What that triggers depends on where you live (not tax advice):
- **UK:** it already passes the £1,000 trading allowance for 2026/27, so register for Self Assessment by 5 October after the tax year ends and put 26–30% aside (basic-rate sole trader in England: 20% income tax + 6% Class 4). See [[UK Tax and Business Basics for Selling Software]].
- **US:** net self-employment earnings over $400 mean filing Schedule C and SE; set aside roughly 25–30% (self-employment tax plus income tax) and check whether quarterly estimated payments apply.
- **EU:** most countries expect you to register the business before or at the first sale; ask a local accountant about income tax and social contributions.

### D. Second worked example: a Discord bot building premium demand before charging

A ticketing and logging bot is in 600 servers, all free. The developer wants to launch a $4.99/month per-server premium tier in 8 weeks.

| Week | Action | Metric |
|---|---|---|
| −8 | Add an opt-in "premium early access" button in `/help` that grants a role in the support server (no DMs to users who didn't ask) | Clicks, role count |
| −7 | Publish a public roadmap in the support server; tag which items will be premium | Votes per item |
| −6 | Weekly changelog posts in `#announcements`; follow channel lets server admins receive them in their own servers | Follower servers |
| −5 | Invite 20 most active server admins to a premium beta (free entitlements for 60 days) | Premium command usage per beta server |
| −3 | Premium page on the website using a pricing table (see [[Sleek Landing Page and Marketing Site References]]); FAQ on data retention | Visits from the bot's `/premium` command |
| −1 | Announce price and date to the early-access role; founder price for the first 100 servers | Replies, objections |
| 0 | Turn on the SKU ([[Discord Bot Monetisation and Growth]]) | Paying servers in week one |

Assumed conversion: 600 servers → 60 early-access roles → 25 paying servers in month one = $124.75 gross. On Premium Apps (6% processing, then 15% platform fee) that is roughly **$100** a month; on an MoR at 5% + 50¢ it is roughly $106. Either way the real goal is the trend: paying servers grow as the bot spreads, without a launch spike.

Rules that apply: Discord's developer policy bans unsolicited DMs and spam; only message people who opted in. Email for premium customers follows the regional rules table above (UK/EU consent or soft opt-in; US CAN-SPAM).

## Common AI mistakes

| Mistake an AI makes | Correct approach |
|---|---|
| Single opt-in waitlist with no record of what was agreed | Double opt-in, store consent wording version and confirmation time |
| Suggesting DMs to every member of servers where a bot is installed | Never; use opt-in roles and announcement channels |
| Counting Discord members as the main launch asset | Email converts best; Discord is for feedback and proof |
| Using US rules for a worldwide list | Follow the strictest (UK/EU consent) for one list that works everywhere |
| Inventing conversion benchmarks | Label all rates as assumptions and measure your own |
| Putting the Steam page up 2 weeks before launch | That's the minimum; aim for months |
| Offering beta rewards in exchange for positive reviews | Rewards must not depend on review content |

## What great looks like

An audience plan is ready when:
- [ ] The waitlist page has one clear outcome line, a real product GIF, frequency promise and privacy link.
- [ ] Double opt-in is on and consent proof is stored; every email has an unsubscribe link and sender identity.
- [ ] There's a weekly content slot and a topic list for 12 weeks.
- [ ] The beta has a sign-up form that captures the hardware/platform mix you need.
- [ ] The channels match the project type (table above), with one owned channel (email) in every plan.
- [ ] Targets are written down and measured weekly.

## Pitfalls

| Mistake | Fix |
|---|---|
| Building in silence until "it's ready" | Waitlist page in week −12, even with a rough GIF |
| Dead Discord with 15 channels | 5–6 channels, show up daily |
| Buying email lists or adding people without consent | Double opt-in only |
| Beta only on your own PC | Recruit across GPUs, monitors, HDR, Windows versions |
| Promising launch dates you miss | Give a month, then a date once the build is stable |
| Open-sourcing Pro code by accident | Keep Pro in a separate closed assembly or repo ([[Open Source, Closed Source and Licences]]) |
| Steam page up two weeks before launch | Legal minimum; aim for months |

## Checklist

- [ ] Waitlist page live with double opt-in and a GIF
- [ ] Welcome email + fortnightly devlog digest scheduled
- [ ] Discord with rules screening and 5–6 channels
- [ ] Devlog topic list for 12 weeks
- [ ] Steam Coming Soon page live (gaming tool)
- [ ] Beta sign-up form capturing GPU/monitor/Windows version
- [ ] Quote-permission wording ready
- [ ] Creator list started ([[Affiliate and Creator Partnerships]])

## Key takeaways

- Start the waitlist, Discord and devlog 8–12 weeks out, and put the Steam page up early.
- Double opt-in, clear frequency, an unsubscribe link in every email.
- A diverse-hardware beta, rewarded with Pro keys, gives you bug fixes and quotes.
- Launch day converts the audience you already built; it doesn't create one.

## FAQ

**How early should the waitlist go up?**
About 12 weeks before launch, even with a rough GIF. The 12-week timeline above starts there, and [[Launch Plan Template]] picks up from T−8.

**Can I email people who signed up for the beta about the paid launch?**
Yes, if the sign-up form said you'd email about the beta and launch. Don't later use the same list for an unrelated product without fresh consent. Not legal advice.

**Can I add buyers of my FPS overlay to my notes app's launch list?**
Not under the UK/EU soft opt-in, which only covers your own similar products. Ask them to join the other list in a normal product email instead. (US CAN-SPAM would allow it with an unsubscribe link, but it still annoys people and hurts deliverability.)

**Discord or email: which matters more?**
Email. You own the list and it converts on launch day; Discord gives feedback and social proof, but members miss announcements. Keep both, and put the email field first on the waitlist page.

**How many wishlists or sign-ups do I need before launching?**
No reliable benchmark was researched. Launch when growth flattens and the beta is stable, and use the worked example to estimate what your list is worth.

**Should I open-source the free core?**
For a desktop tool or CLI it can build stars and trust, as komorebi and ShareX show; keep Pro in a separate closed module. For a security or sync app, open source helps people trust the security claims. See [[Open Source, Closed Source and Licences]] and [[Indie Desktop App Case Studies]].

**What do I give beta testers?**
A free Pro licence and changelog credit. Ask permission before using their quotes, and don't make the reward depend on a positive review (see the disclosure rules in [[Affiliate and Creator Partnerships]]).

**Is a Steam Coming Soon page worth it for a non-game tool?**
Yes, if the tool will be on Steam (gaming tools such as overlays and capture tools fit the Player Tools category). The page has to be live at least 2 weeks before release, and wishlisters get an email at launch. Put it up months early.
**How do I build an audience for a Roblox game before release?**
Grow a Roblox group and Discord with devlog clips on TikTok/Shorts, run playtests in a separate test place, and let people favourite the experience before it opens. See [[Selling Games and Roblox Items vs Selling Apps]].

**Can my Discord bot DM users to announce premium?**
No. Discord's developer policy bans unsolicited DMs. Use opt-in roles in your support server, announcement channels that servers can follow, and a `/premium` command.

## Unverified / changes fast

- UK PECR/GDPR specifics for marketing email were not re-checked; the EU and US rows of the email-rules table are summaries from general knowledge, not re-checked.
  - Update 2026-11-28: the core PECR regulation 22 and soft opt-in rules are now summarised above; the DUAA 2025 changes (fine levels, commencement dates) are still **unverified**.
- Audience targets are illustrations, not benchmarks.
- Discord onboarding feature names may change.
- Worked-example conversion rates (email open, list-to-buyer, wishlist-to-buyer) are assumptions.
- Newsletter tool free-tier limits.
- Google Play closed-testing requirements for new personal developer accounts (tester count and duration) were not re-checked.
- Discord bot conversion numbers in worked example D are assumptions.

## Real-world references

- [[Blogs, Newsletters and Communities]]: indie communities where devlogs and launch posts get feedback.
- [[Talks, Courses and Channels Worth Your Time]]: talks on wishlists, devlogs and building in public.
- [[Platform Policies and Guidelines Directory]]: Steam, Discord and Reddit self-promotion rules.
- ICO guidance on PECR and electronic mail marketing: start at https://ico.org.uk/ and search "electronic mail marketing" (the deep link wasn't checked, so it isn't given here)
- Steamworks, Coming Soon page: https://partner.steamgames.com/doc/store/coming_soon
- GOV.UK trading allowance increase: https://www.gov.uk/government/publications/income-tax-increasing-the-trading-allowance/increasing-the-trading-allowance

## Sources

- https://lgug2z.com/articles/my-first-month-selling-commercial-use-software-licenses/
- https://partner.steamgames.com/doc/store/coming_soon
- https://partner.steamgames.com/doc/features/keys
- https://help.producthunt.com/en/collections/19793093-launch-guide
- https://echai.ventures/startingup/r/5-how-to-promote-your-launch-and-what-to-avoid-launch-guide--t5-su-growth-r106
- https://news.ycombinator.com/showhn.html — Show HN needs something people can try now (checked 2026-11-27)

## Related

- [[Selling Apps MOC]]
- [[Marketing a PC Utility]]
- [[Launch Plan Template]]
- [[Pre-orders, Early Access and Crowdfunding for Software]] — turning the audience into founder pre-orders, Early Access or a campaign
- [[Lifecycle Emails for Paying Customers - Onboarding, Upgrade, Renewal and Win-back]] — what to send once the list starts buying
- [[Checkout Conversion and Abandoned-Cart Recovery]] — the checkout the launch traffic lands on
- [[Affiliate and Creator Partnerships]]
- [[User Feedback Loops and Building in Public]]
- [[Beta Testing and Manual QA]]
- [[Indie Desktop App Case Studies]]
- [[Marketing an Indie Game]]
- [[Sleek Landing Page and Marketing Site References]]
- [[Discord Bot Monetisation and Growth]]
- [[Discord Bot Features That Make a Great Bot]]
- [[Selling Games and Roblox Items vs Selling Apps]]
