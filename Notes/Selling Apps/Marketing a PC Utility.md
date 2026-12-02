---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, selling, marketing]
source: claude-chat
cssclasses: [sec-selling]
type: guide
summary: "Marketing a paid Windows utility: a 14-section landing page template with example copy, demo assets, a 30-day launch calendar, Reddit, Hacker News (Show HN rules), Product Hunt, YouTube/TikTok creators with disclosure rules, email list, Discord, SEO keyword method with SoftwareApplication structured data, and a press kit."
use-when: ["writing a landing page for a desktop app", "planning launch-week posts on Reddit, Hacker News or Product Hunt", "pitching YouTube or TikTok creators", "doing SEO for a software landing page", "building a press kit"]
stack: [web, seo, reddit, hacker-news, product-hunt, youtube, tiktok]
level: beginner
verified: 2026-11-28
---

# Marketing a PC Utility

> [!summary] TL;DR
> - **Sell the visible result**: a 5–10 s loop of the tool doing its job and outcome-first copy ("The right headset for every game, automatically").
> - **Sign the installer** (or ship via the Microsoft Store) so SmartScreen doesn't kill conversions.
> - **Reddit:** disclose you're the dev in line 1, contribute first, one subreddit a day, different text each time.
> - **Show HN:** only for something people can **try now**, no sign-up wall, no vote asking; title starts "Show HN:". **Product Hunt:** ask for feedback, never upvotes.
> - **Creators:** free key, no strings, remind them about disclosure (US FTC, UK ASA/CMA, EU consumer law; YouTube paid-promotion box, TikTok content disclosure).
> - **SEO:** one page per search intent (problem, solution, comparison, game-specific), `SoftwareApplication` structured data, fast static pages.
> - **Email list** is the channel you own: it outperforms every social platform on launch day.

## Use this note when

- You're building the product site or launch posts.
- You're choosing which communities to post in and how.
- You're doing SEO for a software page.

Read instead:
- Pre-launch audience (waitlist, Discord, devlog, wishlists) → [[Building an Audience Before Launch]].
- Week-by-week launch checklist → [[Launch Plan Template]].
- Creator deals and affiliate codes → [[Affiliate and Creator Partnerships]].
- Games rather than utilities → [[Marketing an Indie Game]].
- Store listing optimisation → [[App Store Optimisation]].

Marketing specific to desktop apps. General indie habits are in [[Indie Dev Playbook]], and week-by-week sequencing is in [[Launch Plan Template]]. Pre-launch community building is in [[Building an Audience Before Launch]]; creator deals and affiliate codes are in [[Affiliate and Creator Partnerships]].

## Landing page: section-by-section template (example: audio-switcher tray tool)

The example is a Windows tray tool that switches the audio output (headset, speakers, TV) per app or game. Working name below: **"QuickSwap"**. Replace it with yours; the same template fits a screenshot tool, focus timer or clipboard manager.

| # | Section | Purpose | Example copy |
|---|---|---|---|
| 1 | **Headline + subhead** | The outcome, not the tech | **"The right headset for every game, automatically."** / QuickSwap moves game audio to your headset when a game launches and puts music back on your speakers when you alt-tab. Works with any USB, Bluetooth or HDMI device. |
| 2 | **Hero demo** | Show the result in 5 s | Loop: a game launches, the tray icon flips to "Headset", the Windows volume flyout shows the change (captioned, under 3 MB WebM). Caption: *No settings menu. QuickSwap saw the game start.* |
| 3 | **Primary CTA** | One clear action | **[Download free for Windows]**, with a secondary **[Get Pro · £5.99 / $6.99 / €6.99]** (show the visitor's currency). Below: *Windows 10/11 · 4 MB · signed installer · no account needed* |
| 4 | **Trust strip** | Remove fear | Microsoft Store badge · Steam rating (once you have one) · "No telemetry by default" · "Doesn't touch game files or memory" · SHA-256 hashes link |
| 5 | **Problem** | Name the pain | *Windows has one default output for everything. Plug in your headset for CS2 and Spotify, Discord and every notification follow it — or you dig through Sound settings every time.* |
| 6 | **3–5 feature blocks** (each with a 3 s clip) | How it solves it | **Per-app rules:** "QuickSwap sees CS2 launch and sends its audio to your headset. Close it and everything goes back." · **Per-device volume:** "Headset at 40%, speakers at 70%, remembered." · **Hotkeys:** "Flip outputs with one key while streaming." · **Presets:** "Start from community presets for popular games." |
| 7 | **Anti-cheat / safety FAQ teaser** | The number-one objection | *QuickSwap changes audio routing through the documented Windows audio APIs, the same ones the Sound settings page uses. It never injects into or reads game processes.* (Only claim what's true for your implementation.) |
| 8 | **Social proof** | Others like it | 3 short beta-tester quotes with permission (name/handle + game), a Steam review score, Discord member count |
| 9 | **Free vs Pro table** | Show the line clearly | From [[Free vs Pro Feature Splits]]. Highlight "Free forever: manual switching, 2 app rules, 1 hotkey" |
| 10 | **Pricing** | Remove doubt | **£5.99 / $6.99 / €6.99 once** (UK and EU prices include VAT; US sales tax, where due, is added at checkout). 3 PCs. Free updates for v1. 30-day refund, no questions asked. *(Steam: same price, Steam refund rules apply)* |
| 11 | **FAQ** | Answer objections | Device support · anti-cheat · does it add latency · Bluetooth quirks · uninstall cleanly · offline use · moving PCs · refunds · Steam vs direct key |
| 12 | **Changelog / "last updated"** | Shows the app is alive | *v1.3.2 · 20 Nov 2026 · Added Valorant preset, fixed Bluetooth headset reconnect* |
| 13 | **Final CTA** | Catch people who scrolled | **"Stop digging through Sound settings. Free to try."** [Download free] |
| 14 | **Footer** | Legal + contact | EULA · Privacy · Refunds · Press kit · Contact · Your legal name or business name + address (UK sole trader/Ltd, US sole proprietor/LLC, EU business; Paddle's domain review expects terms naming you) |

Windows-specific friction:
- Unsigned installers, or ones signed with a new certificate, trigger **SmartScreen**. New certificates build reputation as download volume grows.
- Microsoft recommends **Azure Artifact Signing (formerly Trusted Signing), about $10/month**. Traditional OV certs typically cost $150–300/yr.
- A Microsoft Store MSIX listing avoids this entirely (Microsoft signs it).
- Add a **winget manifest** so power users can `winget install` your app.

### Positioning in one sentence (write this before the landing page)

Fill the template, then cut it down to the hero line:

> For **[who]** who **[struggle with X]**, **[product]** is a **[category]** that **[outcome]**. Unlike **[main alternative]**, it **[key difference]**.

Example: "For PC gamers who swap between headset and speakers, AudioFlip is a tray tool that switches audio per game automatically. Unlike Windows' sound settings, it remembers each game." → Hero: "The right headset for every game, automatically."

Visual references for polished hero sections, pricing blocks and social proof: [[Sleek Landing Page and Marketing Site References]] (marketing sites) and [[Sleek Desktop App UI References]] (screenshots of the app itself).

### Code: share-card meta tags and UTM links

Not run — check before use. Social platforms and chat apps (Discord, Slack, X, Reddit) build link previews from Open Graph tags; a good preview image measurably changes click-through on shared links (no benchmark researched).

```html
<!-- in <head> of every marketing page -->
<meta property="og:type" content="website">
<meta property="og:title" content="AudioFlip: the right headset for every game">
<meta property="og:description" content="Switches audio output per game, automatically. Free tier; Pro £5.99 once.">
<meta property="og:image" content="https://example.com/og/audioflip-1200x630.png">
<meta property="og:url" content="https://example.com/">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0b0f17">
<link rel="canonical" href="https://example.com/">
```

```python
#!/usr/bin/env python3
"""utm.py - build consistent campaign links: python utm.py reddit post launch_pcgaming"""
import sys
from urllib.parse import urlencode

BASE = "https://example.com/"
source, medium, campaign = (s.lower().replace(" ", "_") for s in sys.argv[1:4])
print(BASE + "?" + urlencode({"utm_source": source, "utm_medium": medium, "utm_campaign": campaign}))
```

Keep a sheet of every link you post; consistent lower-case names stop "Reddit" and "reddit" splitting your reports.

## Demo assets

| Asset | Spec | Use |
|---|---|---|
| Hero loop | 5–10 s, no audio, under 3 MB WebM/MP4 (GIF fallback) | Site, README, Reddit |
| 30–60 s trailer | Captioned, the result shown in the first 3 s | Steam, YouTube, TikTok/Shorts |
| 3–5 screenshots | 1920×1080, UI + the result in context | Steam/Store/press |
| Before/after stills | Same situation, without and with the tool (for a visual tool, same frame, same game) | Thumbnails, press |
| 2-min walkthrough | Voiceover | YouTube, docs |

## 30-day launch calendar (day 0 = launch)

The pre-launch weeks are in [[Launch Plan Template]]. This is the month around launch.

| Day | Channel | Action |
|---|---|---|
| −7 | Email / Discord | "Launching on <date>." Early-bird code for the waitlist only |
| −5 | Creators | Send keys + clip + one-paragraph pitch to 20–40 small/medium creators (template below) |
| −3 | Steam | Check the Coming Soon page has been live 2+ weeks; launch discount set |
| −1 | Ops | Final build signed, hashes posted, saved support replies ready, licence server load-tested |
| **0** | Email → Discord → own socials → **1 subreddit** | Launch. Answer every comment for 24 h |
| 1 | Reddit (2nd sub) | Different angle: the streaming problem (game audio vs stream audio) |
| 2 | YouTube Short / TikTok | The switch happening in a popular game |
| 3 | Product Hunt (optional) | Ask for feedback, not upvotes |
| 4 | Changelog | Ship a 1.0.1 fixing the top 3 bugs; post it |
| 5 | Short-form | Second game clip |
| 7 | Email | "Week one: what we fixed, what's next." Early-bird ends |
| 8 | Reddit (3rd sub) | A useful settings guide (e.g. "best audio settings for Valorant footsteps") with the tool mentioned, not pushed |
| 10 | Creators | Polite follow-up to people who didn't reply (once only) |
| 12 | SEO | Publish 2 game-specific settings pages |
| 14 | Steam | Launch discount ends. Post an event/news update |
| 15 | Short-form | A user-submitted preset, with credit |
| 17 | Discord | Community preset contest (prize: Pro keys) |
| 19 | Outreach | Submit to alternativeto.net, winget, relevant "awesome" lists |
| 21 | Changelog | 1.1 with the most-requested feature; email + Steam event |
| 22 | Reddit | Answer threads where people ask about switching audio devices (help first, link only if relevant and allowed) |
| 24 | Short-form | "3 settings that make <game> look better" |
| 26 | SEO | A comparison page: "QuickSwap vs Windows Sound settings per-app volume" (honest) |
| 28 | Metrics | Review the funnel ([[Analytics and Metrics for a Paid Desktop App]]): which channel sold? |
| 30 | Retro | Write the retrospective; plan month 2 ([[Post-Launch Updates and Pricing Changes]]) |

Cadence rules: **no more than one subreddit a day**, a different text each time, and stop if a sub's mods say no.

## Reddit

- The site-wide norm is to participate first and promote second. The **r/pcgaming self-promotion wiki** (read via a mirror, may be out of date) allows some self-promotion only if it's balanced by far more non-promotional activity. It asks that no more than **10%** of your submissions come from one source, and it bans repeat offenders after one warning (blacklisting the site too).
- **r/software, r/Windows11, r/Windows10, r/pcmasterrace, r/nvidia, r/AMD**: rules not verified here (Reddit blocked automated fetches). Read each sidebar. Many have weekly self-promo threads or require a "[Dev]" flair.

**Reddit post template (honest dev post):**

> **Title:** I got tired of swapping between headset and speakers by hand, so I made a free tool that switches per game [Dev]
>
> Hi, I'm the developer, so I'm obviously biased.
>
> The problem: Windows uses one default output for everything. I wanted CS2 on my headset without Spotify following it.
>
> What it does: detects when a game starts and routes its audio to the device you picked, then reverts. Per-app volume too. [GIF]
>
> - Free version: manual switching, 2 app rules, 1 hotkey. No account, no telemetry by default.
> - It doesn't inject into games. It uses the same Windows audio APIs as the Sound settings page.
> - There's a paid Pro (unlimited rules, scheduling) if you want to support it, but the free version isn't a trial.
>
> I'd love feedback on headsets or docks that don't work. Download link in the comments (per sub rules).

Etiquette that works:
- Disclose that you're the developer in the first line.
- Lead with the problem and a GIF. Put the link in a comment if the sub prefers.
- Have a free version. Posts about a "free, open-source core" are tolerated far more than paywalled launches.
- Answer every comment for 24 h, and take criticism in public.

## YouTube / TikTok creators

- Utilities spread through "X tools every PC gamer should have" and "make games look better / boost FPS" videos. Target small and medium tech and game-settings channels.
- **Disclosure is required.**
  - The FTC says free products count as a material connection, so creators must disclose them. In videos, the disclosure belongs in the video itself (on screen, ideally spoken), not just in the description.
  - YouTube has a "paid promotion" checkbox that adds an on-screen notice.
  - On TikTok, the content disclosure setting must be turned on: "Your brand" gives a *Promotional content* label, and branded content gives *Paid partnership*. The label can't be changed after posting.
  - By region: **US** — FTC Endorsement Guides, as above. **UK** — the October 2026 ASA/CAP/CMA guide (checked 2026-11-28) recommends `#Ad` (or `#Advert`) upfront; "Gifted", "Sponsored" and "Spon" alone aren't enough, and a free key counts as payment in kind. **EU** — the Unfair Commercial Practices Directive bans hidden advertising; national regulators publish their own influencer guides. Full detail in [[Affiliate and Creator Partnerships]]. Not legal advice.
- When **you** post about your own app on TikTok, turn on disclosure and choose "Your brand".

**Creator email template:**

> **Subject:** Free Pro key: per-game audio switcher for your setup videos
>
> Hi <name>, I enjoyed your <specific video> (especially <specific detail>).
>
> I'm a solo dev who made **QuickSwap**, a Windows tool that moves game audio to your headset when a game starts and switches back when you alt-tab. Here's a 30 s demo: <link>.
>
> Here's a Pro key, no strings attached: `<key>`. If it's useful for a future "tools for PC gamers" or setup video, great. If not, no worries. I'm not asking for a review or coverage. If you do mention it, please disclose the free key, as YouTube's rules and advertising law (FTC in the US, ASA in the UK, consumer law in the EU) require.
>
> Press kit (clips, screenshots, logo): <link>/press
>
> Thanks, <your name>

**Short-form video script (15–25 s):**
1. 0–2 s: the "before" moment with the text *"Game audio on your speakers again?"*
2. 2–6 s: the game launches, the tray icon flips, text *"Per-game audio, automatic"*.
3. 6–12 s: alt-tab to the desktop; music carries on through the speakers. Text *"Everything else stays put"*.
4. 12–20 s: a quick UI glance at adding a rule.
5. End card: *"Free on Windows · link in bio"*.

Make your own short clips: one demo per game or use case, posted consistently. For a visual tool (screenshot annotator, wallpaper or colour tool) a same-frame before/after works best.

komorebi (a Windows tiling WM) case: a release video to about 4k subscribers plus a Discord of about 2k members drove the first $901 month of licences.

## Hacker News (Show HN)

HN's own Show HN rules (checked 2026-11-27):
- Show HN is for **something you made that people can try**: software they can run, or hardware shown via video. Early or rough is fine.
- **Not allowed:** sign-up pages, landing pages, fundraisers, reading material (blog posts, lists), projects people can't try yet, quickly generated one-off projects, and **asking anyone to upvote or comment**.
- Avoid sign-up or email barriers before people can try it.
- Title starts with **"Show HN:"**. Explain how and why you built it, be around to answer, be honest about rough edges.
- Routine version updates don't qualify; a major overhaul might.

Which products fit:
- A **security tool** with an interesting design (a local-first file encryptor, an open-format 2FA authenticator, audited crypto) is a good Show HN; expect hard questions on crypto ([[Selling a Security App]]).
- A **CLI tool or developer utility** (file renamer, image resizer) fits naturally.
- A gaming tray tool works if you lead with the technical story (per-app audio routing on Windows, the APIs involved) rather than "gamers".
- Have a **direct download** (signed) and the source or a technical write-up ready.

Template:
> **Show HN: QuickSwap – per-app audio output switching on Windows without touching game memory**
> I built this because Windows sends everything to one default device. QuickSwap watches for process starts and sets each app's output through the documented Windows audio APIs, then reverts. Written in C#/.NET 8, ~4 MB, signed. The free version has manual switching and 2 rules; Pro adds unlimited rules. Happy to talk about the undocumented per-app routing edge cases and Bluetooth reconnect handling.

## Product Hunt

- Product Hunt's own guidance: **don't ask for upvotes**. Ask for feedback, comments and sharing. Giveaways tied to upvotes break the rules (per a summary of PH's help article), and the ranking weighs more than upvotes.
- Warm up your community *before* launch day. Launching cold is a common mistake.
- PH skews towards Mac, productivity and dev tools. Treat it as a backlink and a credibility bump, not a gaming audience.

## Email list (the channel you own)

- One list, double opt-in, a sign-up form on the landing page, the download page and in the app's About screen ("Get release notes by email").
- Send: launch, each minor release (short), major versions, honest price changes. Fortnightly at most.
- Tools: any newsletter provider with double opt-in and an unsubscribe link (pricing not researched). Mention it in the privacy policy ([[Legal and Ops for Indie Software]]).
- Post-purchase: the receipt email from the MoR + your own welcome email with the key, getting-started steps and a "how did you hear about us?" reply prompt.
- Rules by region: **UK/EU** — consent is needed for marketing email to individuals (UK PECR, EU ePrivacy rules + GDPR); buyers can get product-related updates under the "soft opt-in" if you offered an opt-out at purchase (**PECR detail not re-checked**). **US** — CAN-SPAM is opt-out based: no prior consent needed, but every email needs a working unsubscribe, honest subject lines and a postal address. Using double opt-in everywhere keeps one list legal in all three.

## Discord community

- One server, few channels: `#announcements`, `#support`, `#feature-requests`, `#showcase` (user presets/setups), `#beta`. More in [[Building an Audience Before Launch]].
- Post purchase/milestone notifications (komorebi used webhook purchase pings as social proof).
- Give a beta role for early builds, and reward bug reporters with keys.

## SEO: a keyword approach

1. **Seed list from real problems.** Collect the phrases people actually type: Reddit thread titles, Steam forum questions, your support emails. For example: "switch audio output per game", "headset and speakers at the same time Windows", "audio switcher hotkey", "Valorant audio settings", and for other products "clipboard history Windows 11", "Pomodoro timer tray app".
2. **Check demand** with free tools: Google Search Console (once the site is live), Google Keyword Planner (needs a free Ads account), and autocomplete / "People also ask". Don't trust exact volumes; use them to rank ideas.
3. **Group by intent:**

   | Intent | Example query | Page type |
   |---|---|---|
   | Problem | "game audio coming out of speakers not headset" | Guide that solves it (tool mentioned as one option) |
   | Solution | "per app audio output switcher" | Main landing page |
   | Comparison | "EarTrumpet alternative" | Honest "X vs Y" page |
   | Game-specific | "best audio settings Valorant" | One page per popular game, with a preset download |
   | Brand | "quickswap audio download" | Download page, Store/Steam links |

4. **One page per intent.** Put the query in the title and H1, answer it in the first paragraph, add a screenshot or GIF and a clear CTA.
5. **Technical basics:** fast static site, descriptive image alt text, a `SoftwareApplication` structured data block (name, OS, price, rating once you have one), a sitemap, and a changelog page that updates often.
6. **Backlinks:** alternativeto.net, winget, Microsoft Store, Steam, a GitHub README with a GIF, a press kit, creator video descriptions.
7. Review Search Console monthly: which queries get impressions but no clicks (rewrite the titles), and which pages rank 8–20 (improve them).

### Structured data for the landing page

Not run — check before use. JSON-LD in the page `<head>`; fill in real values only (Google ignores or penalises made-up ratings).

```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "QuickSwap",
  "operatingSystem": "Windows 10, Windows 11",
  "applicationCategory": "UtilitiesApplication",
  "description": "Per-game audio output switching that happens automatically and reverts when you alt-tab.",
  "softwareVersion": "1.3.2",
  "fileSize": "4MB",
  "downloadUrl": "https://example.com/download",
  "offers": [
    { "@type": "Offer", "price": "0", "priceCurrency": "USD", "name": "Free" },
    { "@type": "Offer", "price": "6.99", "priceCurrency": "USD", "name": "Pro" },
    { "@type": "Offer", "price": "5.99", "priceCurrency": "GBP", "name": "Pro" },
    { "@type": "Offer", "price": "6.99", "priceCurrency": "EUR", "name": "Pro" }
  ]
}
</script>
```

Add `aggregateRating` only once you have real ratings you can show on the page.

### Landing-page SEO checklist

- [ ] Title tag: problem + product ("Per-game audio switching for Windows – QuickSwap")
- [ ] One H1 matching the main intent; answer in the first paragraph
- [ ] Hero loop as compressed WebM/MP4 with a poster image (fast LCP)
- [ ] Descriptive alt text on screenshots
- [ ] `/changelog`, `/press`, `/download`, one page per game or comparison
- [ ] Sitemap submitted in Search Console; canonical URLs
- [ ] Page weight small; no cookie banner needed if analytics are cookie-free

## Paid ads (optional)

- At £5.99 / $6.99 a sale, a direct sale through Paddle nets about **£4.30** from a UK buyer (VAT comes out) or **≈ $6.14** from a US buyer, so paid search or social ads rarely pay back unless cost per click is tiny. See the CPA maths in the worked example below. Test with a capped budget (e.g. £50 / $60 / €60) and measure revenue per visitor from that source.
- Reddit and YouTube ads can target interests (PC gaming), but organic posts and creators usually beat them for utilities (**no benchmark data researched**).
- Rules for your own ads, by region. Everywhere: claims must be truthful and provable (keep test notes behind any "no FPS cost" or "zero latency" claim), and "free" must really be free (a free tier is fine; a 7-day trial is not "free").
  - **UK:** CAP Code, enforced by the ASA; consumer prices must include VAT.
  - **US:** FTC Act (no deceptive or unsubstantiated claims) and state consumer law; prices are normally shown before sales tax.
  - **EU:** Unfair Commercial Practices Directive and Price Indication Directive; consumer prices must include VAT.
  - Not legal advice.

## Press kit (/press page)

| Item | Detail |
|---|---|
| One-paragraph description | What it does, for whom, price, platforms |
| Fact sheet | Developer (name/company), location (country), release date, price, platforms, website, Steam/Store links, contact email |
| Logo pack | SVG + PNG, light/dark, with a clear-space note |
| Screenshots | 5–8 at 1920×1080, UI + the result in context |
| Trailer + B-roll | Download link (MP4) plus YouTube link |
| Key features | 5 bullets |
| Quotes | 2–3 user/beta quotes (with permission) |
| Developer bio + photo | 2–3 sentences |
| History | Short "why I built it" |
| Licence for media use | "Free to use in coverage" |
| Keys | "Email for a review key". Hand them out in small batches (Steam warns about fake journalists asking for keys) |
| Press releases / changelog | Links |

## Channel decision guide

| Product | Best channels | Weak channels |
|---|---|---|
| Gaming tray tool (audio switcher, FPS overlay, capture tool) | Steam, YouTube settings videos, TikTok demos, r/pcgaming-style subs (within rules), game-specific SEO pages | Product Hunt, LinkedIn |
| Security app (file encryptor, 2FA authenticator) | Show HN, privacy/security subreddits, comparison SEO ("Cryptomator alternative"), trust content | TikTok |
| Productivity tool (clipboard manager, focus timer) | Product Hunt, Show HN, newsletters, alternativeto.net, YouTube "apps you need" | Steam (category fit) |
| Discord bot | top.gg and other bot lists, the bot's own support server, Reddit server-admin communities | Product Hunt |
| Browser extension (tab manager, reading list) | Chrome Web Store / Firefox Add-ons listing SEO, Product Hunt, Reddit productivity subs | Steam |
| Roblox game | Roblox discovery, TikTok/YouTube Shorts, Discord ([[Roblox Audience and Virality]]) | Show HN |

## Marketing by project type (beyond PC utilities)

| Project | Discovery engine | What to optimise | Week-one actions | Don't |
|---|---|---|---|---|
| Discord bot | App Directory, bot lists (top.gg etc.), word of mouth inside servers | Bot profile (description, tags, screenshots), invite flow, first-run setup message | List on App Directory and 2–3 bot lists; post in your support server; ask happy server admins for reviews | Buy votes/reviews; DM users; spam invite links ([[Discord Bot Monetisation and Growth]], [[Discord Bot Features That Make a Great Bot]]) |
| Roblox experience | Roblox recommendation algorithm (engagement, retention), sponsored ads, creator videos | Thumbnails and icon (test several), first 60 seconds, D1 retention, update cadence | Short-form clips, group shouts, run thumbnail tests, small sponsored-ad test | Misleading thumbnails (policy and retention risk); off-platform giveaways for Robux |
| Web/SaaS | Search, communities, integration directories, comparison pages | Landing page, "X alternative" pages, docs that rank | Product Hunt / Show HN if tryable; 2 SEO pages; integration listings | Gated demos for low-price tools |
| Mobile app | App Store / Play search (ASO), short video | Title, subtitle, keywords, screenshots, ratings prompts at good moments | Localise listing for top 3 markets; ask for ratings after a success moment | Incentivised ratings (banned) |
| Browser extension | Store search, Reddit, Product Hunt | Store listing title/description, screenshots, minimal permissions | Product Hunt, two subreddits | Broad permissions that scare users |
| Indie game | Steam wishlists, festivals, creators | Capsule art, trailer's first 5 seconds, demo | Next Fest demo, creator keys | Launching without wishlists |

## Worked example

Comparing four launch channels for the £5.99 / $6.99 / €6.99 audio-switcher tray tool by **cost per acquisition (CPA)** and payback. The traffic and conversion numbers are **assumptions** to show the maths; plug in your own from [[Analytics and Metrics for a Paid Desktop App]]. Paddle's % applies to the checkout total; confirm in your payout report. £1 = $1.27 is an assumption.

What one sale is worth:
- Own site, UK buyer, £5.99: VAT £1.00, Paddle £0.30 + ≈ £0.39 → **≈ £4.30**. Paddle wants bespoke pricing under $10, so confirm your rate.
- Own site, US buyer, $6.99: no VAT (any state sales tax is added on top and remitted by the MoR), Paddle $0.35 + $0.50 → **≈ $6.14 ≈ £4.83**.
- Own site, German buyer, €6.99: VAT €1.12 (19%), Paddle €0.35 + ≈ €0.46 → **≈ €5.06**.
- Steam, US buyer, $6.99: Valve 30% → $4.89 → **≈ £3.85**.
- The table uses the UK figure (£4.30) as the cautious case; a US-heavy audience makes every channel pay back slightly faster.
- Assume the site turns **0.8%** of visitors into paid sales over 30 days (2.5% for warm traffic such as the email list).

| Channel | Cash cost | Your time (at £15 / ~$19 an hour, an assumption) | Visits | Sales | Receipts | CPA (cash + time) | Pays back? |
|---|---|---|---|---|---|---|---|
| Reddit dev post (1 sub) | £0 | 3 h = £45 | 2,000 | 16 | £68.80 | £2.81 | Yes, first day |
| Creator keys (40 sent, 6 post) | £0 | 5 h = £75 | 3,000 | 24 (code, 10% off ≈ £3.83, 25% commission) | £68.88 after commission | £3.13 | Yes |
| Short-form clips (10 posts) | £0 | 8 h = £120 | 1,500 | 12 | £51.60 | £10.00 | Only over months, as clips keep getting views |
| Reddit ads test | £100 | 1 h = £15 | 100 | 0.8 | £3.44 | £143.75 | No |

Reading it:
- Organic channels look "free" but cost time. Count it, or you'll keep doing the slow ones.
- For paid ads to pay back at £4.30, CPA must be under £4.30. At a 0.8% conversion rate that means a cost per click under **£0.034** (3.4p), which interest-targeted ads almost never offer (**unverified**: no CPC benchmarks researched).
- A subscription app is different: for the notes-app-with-sync example, ≈ £19.18 kept per £24.99 renewal and ≈ £42 over 3 years (70% renewal assumed) means a CPA of £15–£20 can pay back within the first year, so a small, capped search-ad test on comparison queries ("Evernote alternative") is worth trying there, not for a £5.99 tray tool.
- Tax: whatever's left is business profit, and ad spend is normally deductible in every region. Rough set-aside: UK basic-rate sole trader 26–30% ([[UK Tax and Business Basics for Selling Software]]); US sole proprietor ~15.3% self-employment tax plus income tax, often 25–30%; EU varies by country. Not tax advice.

### Second worked example: growing a Discord bot from 300 to 3,000 servers

A logging-and-tickets bot, free with a $4.99/month per-server premium. Numbers are assumptions.

| Month | Action | Result (assumed) |
|---|---|---|
| 1 | Rewrite the App Directory and bot-list descriptions around outcomes ("Ticket panels in 60 seconds"); add 5 screenshots and a 20-second GIF | Invite conversion from listing views rises from 4% to 7% |
| 1 | First-run message in the server's system channel with a 3-step `/setup` (once, removable) | Servers that run a command in 24 h: 50% → 68% |
| 2 | Three YouTube tutorials ("How to set up tickets in Discord") targeting search | ~300 invites/month from YouTube by month 4 |
| 2 | Comparison page "Ticket bot alternatives" on the website, honest table | Ranks for long-tail searches after ~3 months |
| 3 | Partner with two gaming-community networks (see [[Affiliate and Creator Partnerships]]) | +400 servers |
| 4 | Changelog in a followable announcement channel; servers follow it | Lower churn of the bot (kicks) |

By month 6: 3,000 servers, ~1,400 active, 55 paying ($274 MRR before fees). The marketing that worked was the same as for a PC utility: a visible result in seconds, honest comparison pages, creators teaching the setup, and a channel you own (the support server and its announcement feed, plus email for paying admins).

## Common AI mistakes

| Mistake an AI makes | Correct approach |
|---|---|
| Feature-list hero copy ("Supports WASAPI and hotkeys") | Outcome-first hero plus a 5–10 s demo loop |
| Same post pasted into ten subreddits | One community a day, written for that community, dev disclosure in line 1 |
| Asking for upvotes on Product Hunt/HN | Ask for feedback only; vote asking breaks both sites' rules |
| Paying for Discord bot-list votes or reviews | Organic reviews only; vote rewards only where the list's rules allow |
| Misleading Roblox thumbnails | Show the real game; misleading art hurts retention and can break policy |
| Fake ratings in JSON-LD | Only real, visible ratings in structured data |
| Skipping OG tags | Links shared on Discord/Reddit look broken without a preview image |
| Ads before the funnel converts | Fix landing page and activation first; then test small paid budgets |

## What great looks like

A marketing plan is ready when:
- [ ] The one-sentence positioning and an outcome-first hero exist, with a real demo loop.
- [ ] The landing page follows the section template, with pricing, FAQ, trust and share-card tags.
- [ ] Channels match the project type, each with a written post adapted to that community.
- [ ] Every link carries UTM tags; creator codes and attribution reach the order.
- [ ] Disclosure rules (UK ASA/CMA, US FTC, EU) are built into creator outreach and own promo posts.
- [ ] CPA and payback are estimated before any paid spend.

## Pitfalls

| Mistake | Fix |
|---|---|
| Hiding that you're the developer | Disclose in the first line |
| Posting the same text to 5 subreddits on day 0 | One sub a day, different angle each time |
| Show HN with a waitlist page | Wait until people can download and try it |
| Asking friends to upvote (HN, PH, Reddit) | Against every site's rules; ask for feedback |
| Claiming "boosts FPS", "zero latency" or "undetectable" | Only claim what's true; anti-cheat and consumer-law risk |
| Unsigned installer | SmartScreen warning kills downloads ([[Code Signing and SmartScreen]]) |
| Heavy landing page with autoplay audio video | Short silent WebM loop |
| No email capture | Add it on the landing page, download page and in-app |

## Key takeaways

- Sell the visible result with a short demo loop and outcome-first copy.
- Sign your installer (or ship through the Store) so SmartScreen doesn't kill conversions.
- Reddit: disclose, contribute, one sub a day, different text each time.
- Creators: a free key with no strings, plus a reminder about disclosure rules.
- SEO: problem → page, one intent per page, game-specific pages for a gaming tool.

## FAQ

**What's the single most effective channel for a cheap gaming utility?**
Usually Steam plus YouTube and TikTok settings videos, because buyers can see the tool working. Reddit helps on launch day. See the channel decision guide above and [[Affiliate and Creator Partnerships]].

**Do I need to label my own TikToks or Shorts as ads?**
Turn on TikTok's content disclosure and choose "Your brand", and tick YouTube's paid promotion box if the video promotes your product. In the UK (ASA), the US (FTC) and the EU (UCPD) ads must be obviously identifiable, so when it isn't clear from context, add `#Ad` upfront. Not legal advice.

**Can I say "boosts FPS" or "safe with anti-cheat"?**
Only if you can prove it. The UK ASA, the US FTC and EU consumer regulators all expect evidence for objective claims, and an anti-cheat promise you can't guarantee is a support and refund risk. Say what the app does ("doesn't inject into or read game processes") instead; see [[Anti-Cheat Compatibility Checklist]].

**Should I run paid ads at launch?**
Not for a £5.99 / $6.99 tray tool: the worked example shows a CPA of about £144 against £4.30 per sale. For a subscription app such as a notes app with sync, a capped test on comparison keywords may pay back.

**How do I get past SmartScreen warnings?**
Sign the installer (Azure Artifact Signing, about $10 a month, or an OV certificate) and expect reputation to build with downloads, or ship through the Microsoft Store. See [[Code Signing and SmartScreen]].

**Is Show HN right for a gaming tray tool?**
Only if you lead with the technical story (per-app audio routing on Windows) and people can download it now. It's a much better fit for CLI tools, developer utilities and security tools with an interesting design.

**Can I email everyone who downloads the free version?**
In the UK and EU, only if they opted in, for example with a "Get release notes by email" box. Downloading isn't consent, and the soft opt-in covers buyers, not free users who never negotiated a purchase (**unverified** for free-tier sign-ups). US CAN-SPAM rules are looser (opt-out), but emailing people who never asked hurts deliverability anywhere. See [[Building an Audience Before Launch]].

**How long until SEO pages bring traffic?**
Usually months. Publish the game-specific pages in the first month anyway, and review Search Console monthly. See [[SEO and Metadata]].
**How do I market a Discord bot?**
Optimise the App Directory and bot-list listings, make the first minute after invite smooth (`/setup`), publish setup tutorials and honest comparison pages, and grow a support server with a followable announcement channel. See [[Discord Bot Monetisation and Growth]].

**Where can I find examples of good landing pages?**
[[Sleek Landing Page and Marketing Site References]] collects polished marketing-site patterns; pair it with the section template above.

## Unverified / changes fast

- Subreddit rules (Reddit blocked automated fetches; read each sidebar before posting).
- r/pcgaming self-promotion wiki read via a mirror; may be out of date.
- Product Hunt rules came partly from a summary of its help pages.
- UK ASA/CMA influencer-labelling guidance and PECR soft opt-in details were not re-checked; EU national influencer guides and US CAN-SPAM details were summarised from general knowledge, not re-checked.
- Paid-ad payback figures are illustrative.
  - Update 2026-11-28: UK influencer labelling is now summarised in [[Affiliate and Creator Partnerships]] (checked against the October 2026 guide summary); PECR soft opt-in is summarised in [[Building an Audience Before Launch]].
- Worked-example traffic, conversion and time-cost figures are assumptions; no CPC benchmarks were researched.
- Discord bot growth numbers in the second worked example are assumptions.
- Bot-list vote-reward rules differ by list; read each list's terms.

## Real-world references

- [[Blogs, Newsletters and Communities]]: subreddits, forums and newsletters where PC utilities get discovered.
- [[Platform Policies and Guidelines Directory]]: Reddit, Steam, YouTube and TikTok promotion rules.
- [[Talks, Courses and Channels Worth Your Time]]: indie marketing talks and channels.
- [[Screen Blueprints - Common App and Web Screens]]: landing, pricing and download page layouts.
- ASA influencers' guide (UK): https://www.asa.org.uk/resource/influencers-guide.html
- FTC Disclosures 101 for social media influencers (US): https://www.ftc.gov/business-guidance/resources/disclosures-101-social-media-influencers
- FTC CAN-SPAM compliance guide (US): https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business
- Show HN rules: https://news.ycombinator.com/showhn.html
- Steamworks keys (creator and press keys): https://partner.steamgames.com/doc/features/keys
- schema.org SoftwareApplication: https://schema.org/SoftwareApplication

## Sources

- https://store.steampowered.com/app/993090/
- https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/choose-distribution-path
- https://redlib.belloworld.it/r/pcgaming/wiki/selfpromotion
- https://WWW.PRODUCTHUNT.COM/launch/sharing-your-launch
- https://help.producthunt.com/en/collections/19793093-launch-guide
- https://echai.ventures/startingup/r/5-how-to-promote-your-launch-and-what-to-avoid-launch-guide--t5-su-growth-r106
- https://lgug2z.com/articles/my-first-month-selling-commercial-use-software-licenses/
- https://www.ftc.gov/business-guidance/resources/disclosures-101-social-media-influencers
- https://support.google.com/youtube/answer/154235
- https://support.tiktok.com/en/business-and-creator/creator-and-business-accounts/promoting-a-brand-product-or-service
- https://ads.tiktok.com/resources/help/article/about-the-content-disclosure-setting-for-creators
- https://partner.steamgames.com/doc/features/keys
- https://partner.steamgames.com/doc/store/coming_soon
- https://www.paddle.com/help/start/account-verification/what-is-domain-verification
- https://checkoutpage.com/blog/lemon-squeezy-shutting-down
- https://news.ycombinator.com/showhn.html — Show HN rules (checked 2026-11-27)
- https://schema.org/SoftwareApplication — structured data type (not re-checked this pass)

## Related

- [[Selling Apps MOC]]
- [[Building an Audience Before Launch]]
- [[Launch Plan Template]]
- [[Affiliate and Creator Partnerships]]
- [[Marketing an Indie Game]]
- [[App Store Optimisation]]
- [[Code Signing and SmartScreen]]
- [[User Feedback Loops and Building in Public]]
- [[Indie Dev Playbook]]
- [[Sleek Landing Page and Marketing Site References]]
- [[Sleek Desktop App UI References]]
- [[Discord Bot Monetisation and Growth]]
- [[Discord Bot Features That Make a Great Bot]]
