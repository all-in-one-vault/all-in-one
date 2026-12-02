---
created: 2026-11-27
updated: 2026-12-01
verified: 2026-11-27
tags: [app-building, teardown, consumer]
source: claude-chat
cssclasses: [sec-teardowns]
type: teardown
summary: "Teardowns of consumer apps famous for habit loops, recaps and wow moments — Spotify (Wrapped, daylist), Duolingo, Strava, BeReal, Arc Search, CapCut, Clipchamp — with measured effects (Duolingo freezes, Wrapped 2025 numbers), brand colours, prices and build recipes — plus TikTok, Snapchat Streaks, Letterboxd, Pokémon GO and Headspace/Calm patterns, a consumer-app quality bar, a canvas share-card recipe and common AI mistakes."
use-when: ["adding a streak, freeze or milestone celebration", "building a year-in-review recap or share card", "designing try-before-sign-up onboarding", "turning a loading state into a delight moment", "choosing a free hero feature to beat a paywalled leader"]
level: beginner
stack: [mobile, web, lottie, rive]
---

# Consumer and Cool App Teardowns

> [!summary] TL;DR
> - **Recaps** (Spotify Wrapped, Steam Replay, Strava Year in Sport) are the most shareable feature: slides + a quiz + a badge + a share card. **Real stats first** — Wrapped 2025 (stats-first) drew **200M+ engaged users in 24 h**, 19% more than the AI-heavy 2024 version.
> - **Streak + forgiveness beats a raw streak.** Duolingo measured **+0.38% DAU** from two equippable freezes and **+1.7% 7-day retention** from milestone animations.
> - **Try before sign-up** (Duolingo's first lesson) and **trial-end reminders** (Strava emails 2 days before) build trust that converts.
> - **One-tap social reward** (Strava kudos — 14 billion in 2025; BeReal RealMojis) keeps communities alive.
> - **Loading can be delight** (Arc Search's origami fold + haptics) — but delight never excuses wrong output.
> - **Paywalling or worsening a loved free feature backfires** every time: Strava Year in Sport, CapCut captions, Duolingo energy.

## Use this note when
- You are building a consumer or "cool" app, or bolting a delight/habit layer onto a utility.
- You need evidence (numbers) for streaks, celebrations, recaps or onboarding order.
- **Read instead:** [[Retention Mechanics That Work]] and [[Core Loops, Progression and Rewards]] for theory; [[Dark Patterns and Ethical Monetization]] before adding streak pressure; [[Delight and Polish Details]] for motion and sound specs; [[AI App Teardowns]] for ChatGPT/Claude-style consumer AI.

**Block order:** What it is · Who uses it · Business model & price (2026-11) · Core loop · Hook features (with psychology) · Onboarding · UI look · Tech stack · What users say · What to steal · What to avoid. Marks: (v) verified on an official page, (gk) general knowledge, (3p) third-party only, **unverified**.

---

## Comparison table

| App | Category | Price (2026-11) | Top hook | Main psychology | Measured effect | Backlash |
|---|---|---|---|---|---|---|
| Spotify | Music streaming | Individual $12.99/mo (v) | Wrapped + daylist | Identity; social sharing | Wrapped 2025: 200M+ in 24 h (3p, TechCrunch) | Wrapped 2024 "AI slop" |
| Duolingo | Learning | Super ~$12.99–16.99/mo (**unverified**) | Streak + freeze + leagues | Loss aversion; competition | Freezes +0.38% DAU; milestones +1.7% D7 (v) | Energy system; AI-first memo |
| Strava | Fitness social | £54.99/yr (v) | Kudos + segments | Social reward; competition | 14B kudos in 2025 (3p) | Year in Sport paywalled |
| BeReal | Photo social | Free with ads (3p) | Random daily 2-minute window | Scarcity; reciprocity | 40M monthly users claimed (3p) | Novelty fade |
| Arc Search | AI browser (iOS) | Free (v) | Pinch to Summarize | Delight; curiosity | — | Summaries imperfect (3p) |
| CapCut | Video editor | Free + Standard + Pro (prices regional) | Templates feed | Speed to result; trends | — | Captions moved to Pro |
| Clipchamp | Video editor (Windows) | Free; Premium via Microsoft 365 (v) | Free 1080p, no watermark, AI captions | Default effect; fairness | — | — |

---

## Spotify

**What it is.** Music and podcast streaming that feels personal because it keeps telling you about yourself.

**Who uses it.** Hundreds of millions of listeners (gk); Gen Z and millennials are the Wrapped sharers.

**Business model & price (2026-11, spotify.com/us/premium — v).** Individual **$12.99/month** (3 months free for new users, offer to 31 Dec 2026), Student **$6.99** (1 month free, includes Hulu), Duo **$18.99**, Family **$21.99** (up to 6 accounts). Free tier with ads.

**Core loop.** *Trigger:* a mood, commute, workout; December for Wrapped → *Action:* press play / open daylist → *Reward:* music you like plus surprise discoveries → *Investment:* likes, playlists and history that sharpen recommendations and next year's Wrapped.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| **Wrapped** (2025: Listening Age, Top Albums, Top Artist Sprint month-by-month, Fan Leaderboard rank, Top Song Quiz, Clubs — one of six listening-style groups, Wrapped Party with friends, AI "Listening Archive", artist thank-you clips) | A yearly story about *you* that you want to post | Identity; self-disclosure; peak-end rule |
| Share cards via Spotify Messages or social apps | Free marketing every December | Social currency (STEPPS) |
| **daylist** — refreshes several times a day with odd mood names; screenshot-ready | Check back; shareable weirdness | Variable reward; curiosity gap |
| **DJ** with voice requests; **AI Playlist** from a prompt (Premium) | Novelty, personalisation | Autonomy |
| **Blend** — shared playlist of two people's taste | Brings a friend in | Relatedness; viral loop |
| Eligibility gate (30+ songs, 5+ artists) | Makes it feel earned | Effort justification |

**The Wrapped lesson (2024 → 2025).** Wrapped 2024 leaned on generative AI and dropped fan favourites; Spotify later admitted mistakes. Wrapped 2025 brought back top genres and total minutes, added Listening Age and Top Albums, and TechCrunch reported **200M+ engaged users in the first 24 hours, 19% more than 2024**. Some fans still called parts "AI slop". **The recap's job is accurate personal stats first, novelty second.** (Wrapped 2026 had not launched when this was checked on 2026-11-27.)

**Onboarding (gk).** Sign up → pick 3+ artists you like (cold-start for recommendations) → Home already personalised.

**UI look.**
- *Layout:* black/dark-grey canvas, big artwork, bottom nav on mobile, left library sidebar on desktop; Wrapped uses full-screen vertical story slides.
- *Colours:* artwork carries the colour; fallback background **`#191414`** when artwork colour can't be extracted (v). Spotify green is commonly cited as `#1DB954` / `#1ED760` (gk — not on the guidelines page).
- *Rules (v, developer design guidelines):* never crop, blur or overlay artwork; corner radius **4 px on small/medium, 8 px on large**; logo minimum **70 px** (full) / **21 px** (icon) with an exclusion zone of half the icon height.
- *Type:* Spotify Mix / Circular family (gk). *Motion:* Wrapped slides use loud colour, kinetic type and counting numbers.

**Tech stack (gk).** Native mobile apps; desktop is CEF-based web UI; heavy ML recommendation backend.

**What to steal.** A **recap** — **M**: append-only `events(ts, type, item_id, value)`; at year end compute aggregates locally; render 6–10 slides as HTML/XAML templates; export the last slide as PNG at 1080×1920 and 1080×1080; gate on a minimum of activity. Add **one quiz slide** ("guess your top X") so people watch to the end. Recipe: [[UI Patterns That Keep Users]] pattern 20.

**What to avoid.** Replacing real stats with AI filler; overlaying or cropping user content you don't own.

---

## Duolingo

**What it is.** Gamified language (and maths/music) learning that turned a daily streak into a cultural meme.

**Who uses it.** Casual learners of every age; streak-holders who keep going for the streak itself.

**Business model & price (2026-11).** Freemium with ads; Duolingo publishes no price list and prices vary by platform/region. Super is commonly seen at about **$12.99–$16.99/month or $83.99–$119.99/year** in the US; Family about $119.99–$143.99/year; Max (AI features) about $29.99/month or $167.99/year — all third-party observations, **unverified**.

**Core loop.** *Trigger:* streak reminder / widget Duo looking sad → *Action:* a 2–5 minute lesson → *Reward:* XP, streak +1, league position, celebration sound → *Investment:* streak length, league rank, friend streaks, gems.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| **Streak** + **Streak Freeze** (up to two equipped) | Slack so people don't quit after one miss; two freezes: **+0.38% DAU** (relative); 7-day streak learners **3.6×** more likely to finish a course (correlation) (v) | Loss aversion; forgiveness reduces abandonment |
| Streak extension + **milestone animations** (Duo becomes a phoenix) | **+1.7% 7-day retention** of new learners (v) | Peak-end rule; celebration |
| **Leagues** — 10 tiers to Diamond, weekly reset Sunday, grouped with similar learners/time zone, promotion/demotion; Diamond Tournament for top 10; can be turned off (v) | Fresh competition each week | Social comparison; fresh-start effect |
| Daily and **Friend Quests**, Friend Streaks | Accountability | Relatedness; commitment |
| Badges, shareable milestone cards | Collection + sharing | Collection; social currency |
| Home-screen **widget** with a mood-changing Duo (v) | Ambient trigger on every unlock | External trigger; mere exposure |

**Onboarding (Appcues GoodUX + secondary sources — 3p).**
1. Duo greets you. 2. Pick a language. 3. Say *why* you're learning. 4. Beginner path or **placement test**. 5. Set a daily goal (commitment). 6. **First lesson before any sign-up** — progress bar, sounds, celebration. 7. Then "create a profile to save your progress"; leaderboards locked for guests.
Moving sign-up later is widely reported to have lifted DAU about 20% (secondhand via First Round — **unverified**). Trade-off: fewer emails captured from people who bounce.

**UI look.**
- *Colours:* **Feather Green** is the core brand colour (Duolingo design site — v); third-party palettes give **`#58CC02`** (3p); button "lip" listed as `#46A302` (**unverified**). Secondary brights: Macaw blue `#1CB0F6`, Cardinal red `#FF4B4B`, Bee yellow `#FFC800` (3p palettes — **unverified**).
- *Layout:* lesson path of nodes; bottom tabs on mobile.
- *Type:* "Feather Bold" display face and DIN Next Rounded for UI (gk).
- *Motion:* chunky rounded buttons with a darker bottom lip that compresses on press; heavy celebratory motion (Rive animations — gk) and sound.

**Tech stack (gk).** Native iOS/Android; Rive for character animation; large A/B testing platform.

**What users say (3p).** Two recent backlashes: (1) the **"AI-first" memo** (2025) about replacing contractors with AI drew a social-media revolt, linked by one explainer to slower DAU growth; (2) replacing **hearts with energy** — free users get 25 energy that drains on *every* exercise, pushing people to Super; petitions and Android Authority polls show strong negative reaction. Course "upgrades" in 2026 also drew complaints.

**What to steal.** Streak + freeze — **S**: store `last_active_local_date`, `streak`, `freezes_available (0–2)`; on day roll-over, if yesterday was missed and a freeze exists, consume it and keep the streak; compute in local time. Milestone animation — **S** with Lottie/Rive. **Let users feel the product before sign-up.**

**What to avoid.** Changing the free economy to punish practice (energy reads as a cash grab); guilt-trip notifications in a serious product (a mascot can do it; a security tool can't).

---

## Strava

**What it is.** A social network for runners and riders: log activity, get kudos, chase segments.

**Who uses it.** Runners, cyclists, triathletes, run clubs; brands running challenges.

**Business model & price (2026-11, strava.com/subscribe, GBP — v).** Individual **£54.99/year** (£4.58/month equivalent), Family **£99.99/year** for 4 accounts, Student **£27.49/year** (50% off), Strava + Runna bundle **£124.99/year**. **30-day free trial, with a reminder email 2 days before it ends.** Subscription adds routes (offline, draw your own), advanced insights, goals, segment leaderboards, challenges with friends, Fitness Score history.

**Core loop.** *Trigger:* finishing a run (watch sync) → *Action:* upload is automatic; add a photo/title → *Reward:* kudos and comments roll in; a segment PR → *Investment:* activity history, followers, segment records.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| **Kudos** — one-tap appreciation (14 billion in 2025, +20%) (3p) | Social reward for every workout | Reciprocity; social approval |
| **Segments** and KOM/QOM leaderboards (7.6M set in 2025) (3p) | Competition with yourself and locals | Competence; social comparison |
| Photos on activities (3× more kudos) (3p) | Nudges richer posts | Social proof |
| **Year in Sport** recap (now subscriber-only) | Identity — and a lesson in paywall risk | Identity |
| Clubs and challenges (gk) | Belonging | Relatedness; commitment |

**Onboarding (gk).** Connect a watch/phone GPS → follow friends from contacts → first activity uploads automatically.

**UI look.** Orange brand; developer guidelines specify **`#FC5200`** for "View on Strava" links and **48 px tall (96 px @2x)** "Connect with Strava" buttons in orange or white (v); never use Strava logos to imply sponsorship. Feed of activity cards with route maps and big stats (distance, pace, time); share images with route map. Bold sans type (gk).

**Tech stack (gk).** Native mobile apps; Rails/Scala backend historically; Mapbox maps.

**What to steal.** Kudos — **M** (needs a server): `reactions(user_id, item_id, type, ts)` with a unique key; push a batched notification ("12 people gave kudos") instead of 12 pings. The **trial-ending reminder** as a trust signal.

**What to avoid.** **Don't take a free recap away.**

---

## BeReal-style apps

**What it is.** One random daily notification, two minutes to post a front + back camera photo to friends.

**Who uses it.** Teens and young adults (gk); friend groups rather than audiences.

**Business model & price (2026-11).** Acquired by **Voodoo for €500M in June 2024**; **ads rolled out in the US in April 2025**; BeReal claims **40M monthly users** (daily figures disputed: ~25–30M per press, 50M "daily participants" per BeReal) (3p). Paid tier details not found (**unverified**).

**Core loop.** *Trigger:* "Time to BeReal" notification → *Action:* snap within 2 minutes → *Reward:* unlock friends' posts → *Investment:* friend graph, memories calendar.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Random-time daily notification, 2-minute window | A shared moment across friends | Scarcity; surprise |
| Dual camera (rear + selfie) | Authenticity; copied by Instagram in 2022 | Social authenticity |
| Late posts allowed but labelled | Keeps people in without faking it | Fairness |
| **RealMojis** — react with a selfie | Personal social feedback | Reciprocity |
| See friends only after you post (gk) | Contribution gate | Reciprocity |

**Onboarding (gk).** Phone number → contacts → first prompt arrives the same day.

**UI look.** Minimal black/white UI; the photo is everything; countdown timer prominent.

**What to steal.** A **random daily prompt with a short window** — **S**: pick a random time per day in a window (10:00–21:00 local), schedule a local notification, store `prompt_id` with expiry +2 min. In a Roblox or indie game: a "daily challenge" that appears at a random time.

**What to avoid.** A single novelty hook with no lasting value — BeReal's peak DAU fell sharply.

---

## Arc Search (iOS)

**What it is.** A mobile browser where AI reads the web for you.

**Who uses it.** iPhone users who want answers, not link lists.

**Business model & price (2026-11).** Free (v, App Store listing).

**Core loop.** *Trigger:* a question → *Action:* type, tap "Browse for Me" → *Reward:* a built page with a satisfying animation → *Investment:* light (history) — its weakness.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| **Browse for Me** — builds a page from your query, citing sources; editable, shareable | Answer instead of links | Reduced effort |
| **Pinch to Summarize** — page folds origami-style while generating, with haptics | Waiting feels fun | Delight; labour illusion |
| Short quick answers inline | Speed | Doherty threshold |

**UI look.** Clean, mostly white, bottom-bar driven; signature origami fold animation.

**What to steal.** A **loading moment** — **S**: a 600–1200 ms looping Lottie/Rive animation plus a light haptic at start and a success haptic at finish; stream partial results so the animation never runs more than ~10 s (NN/g's attention limit).

**What to avoid.** Polishing the wait while output quality lags — TechCrunch found summaries imperfect.

---

## CapCut

**What it is.** A fast mobile/desktop video editor tuned for TikTok-style edits (ByteDance — gk).

**Who uses it.** Short-form creators, students, small businesses.

**Business model & price (2026-11).** Free + Standard + Pro subscription; prices vary by region and sign-in (reported ~$9.99–$19.99/month; CapCut says displayed prices are reference only — not re-checked, **unverified**).

**Core loop.** *Trigger:* a trend on TikTok → *Action:* "use template", drop in clips → *Reward:* a polished edit in a minute → *Investment:* cloud projects, brand assets.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| **Templates** — one tap (standard free, premium Pro) | Speed to a good result; trends bring you back | Social proof; reduced effort |
| Auto captions (now largely Pro / capped) | The killer short-video feature | Convenience |
| AI tools: camera tracking, avatars, generated content | Novelty | Curiosity |
| Cloud storage, commercial-use assets (Pro) | Workflow lock-in | Sunk cost |

**UI look.** Dark timeline editor, big preview, bottom tool rail on mobile; template feed that looks like a social app.

**What to steal.** **A templates feed that looks like social content** — users browse for fun, then use one.

**What to avoid.** Moving captions behind Pro caused complaints; competitors (Clipchamp) used it to steal users.

---

## Clipchamp

**What it is.** Microsoft's simple browser/Windows 11 video editor bundled with the OS.

**Who uses it.** Windows users who need a quick edit; schools and offices.

**Business model & price (2026-11, clipchamp.com/pricing — v).** Free: unlimited **1080p exports with no watermark**, **AI subtitles**. Premium (4K export, premium stock, filters/effects, brand kit) **included with Microsoft 365 Personal/Family**. Standalone Premium price not shown (**unverified**).

**Core loop.** *Trigger:* need to cut a clip → *Action:* Start search "Clipchamp" → *Reward:* a clean export with captions → *Investment:* projects, brand kit.

**Hook features**

| Feature | Why it works | Psychology |
|---|---|---|
| Pre-installed / found via Start search | Distribution beats features | Default effect |
| Free 1080p, no watermark, AI subtitles | Matches the most-wanted feature free | Fairness; reciprocity |
| Template gallery | Fast start | Reduced effort |
| Premium bundled in Microsoft 365 | Bundle value | Perceived value |

**UI look (gk).** Fluent-style light/dark editor; left asset rail, preview, timeline.

**What to steal.** **Pick your "free hero feature" to steal users** from the paywalled leader. No watermark on free is itself a positioning statement.

**What to avoid.** Being only "the free one" — Clipchamp's growth comes from the OS default, which an indie can't copy.

---

## Changes in 2025–2026 worth knowing (new, gk unless marked)

| App | Change | Lesson |
|---|---|---|
| Duolingo | Added non-language courses (Math, Music, then **Chess** in 2025) inside the same streak and XP system (gk) | One habit loop can carry new content types — the streak is the product |
| Strava | Bought **Runna** (training plans) and **The Breakaway** (cycling coaching) in 2025 (gk) | Social apps add "coach" value to justify the subscription |
| Spotify | Launched **lossless audio** for Premium in 2025 and kept leaning on AI DJ requests (gk) | Long-requested features shipped late still generate goodwill |
| BeReal | Owned by Voodoo since 2024; ads rolled out in the US in 2025 (3p) | Novelty apps monetise late and carefully |
| CapCut | US availability disrupted in January 2025 during the TikTok ban dispute (gk) | Platform/regulatory risk can remove your distribution overnight |

---

## More consumer apps worth studying (new, 2026-12-01)

Compact teardowns of five more consumer patterns. Details are general knowledge (gk) as of 2026-12-01; prices are not given because they vary by region and change often.

### TikTok — value with zero setup

| Block | Notes (gk) |
|---|---|
| Core loop | open → full-screen video plays instantly → swipe → the feed learns from watch time |
| Top hook | **no follow graph needed**: the For You feed works from the first swipe, so time to wow is seconds |
| Onboarding | optional interest picker; the feed itself is the onboarding |
| UI details | one video per screen, actions in a right-hand column, sound on by default, captions and stickers overlay the content |
| Monetisation | ads, creator gifts, shop |
| Steal | **implicit signals over questionnaires** — learn preferences from what users do (time spent, skips), not from forms |
| Avoid | infinite feeds without stopping cues; for younger audiences, time limits and wind-down prompts ([[Dark Patterns and Ethical Monetization]]) |

### Snapchat Streaks — streaks between two people

| Block | Notes (gk) |
|---|---|
| Hook | a streak that exists *between two friends*; a fire icon and a count next to the friend's name |
| Why it works | social obligation doubles loss aversion — breaking it lets someone else down |
| Guardrails users asked for | warnings before a streak ends and paid/limited restores (gk) |
| Steal | **pair streaks** in study apps, fitness apps and Discord bots (`/buddy` streaks) — with a free restore and no guilt messaging |
| Avoid | streak pressure on children; notifications at night |

### Letterboxd — a diary that becomes identity

| Block | Notes (gk) |
|---|---|
| Core loop | watch a film → log it with a rating and optional review → see your diary and stats grow |
| Hooks | lists (shareable, followable), a yearly review of your stats, a profile with four favourite films as identity |
| Monetisation | paid tiers adding stats, no ads and profile customisation (gk) |
| UI details | poster grids, half-star ratings, dark theme with three accent colours |
| Steal | **"top 4" favourites on a profile** (cheap identity), **lists as social objects**, and **stats as the paid line** |
| Fits | any logging app: games played (Roblox badges, Steam), books, workouts, recipes cooked |

### Pokémon GO — the real world as a game board

| Block | Notes (gk) |
|---|---|
| Hooks | catching on walks, **Community Days** (a few hours each month when a featured creature spawns everywhere), raids that need groups |
| Why it works | scheduled shared events create rituals and meet-ups; walking goals give health a reason |
| Steal | a **monthly community day**: a short, scheduled window with boosted rewards for everyone — works for Roblox games, Discord bots and fitness apps alike |
| Avoid | location features without safety design; never encourage trespass or unsafe play |

### Headspace and Calm — calm as the premium feel

| Block | Notes (gk) |
|---|---|
| Hooks | daily session, gentle reminders, sleep content, progress as minutes and days |
| UI details | soft illustration, slow motion (400–600 ms), muted palettes, large tap targets, no red badges |
| Steal | **calm design for anxious moments** — security apps, finance tools and health apps benefit from the same restraint |
| Avoid | streak guilt; "you missed yesterday" copy |

---

## What great looks like for a consumer app (quality bar)

| # | Check | Pass |
|---|---|---|
| 1 | Value in the first 60 seconds without an account | core action as a guest |
| 2 | One habit loop with forgiveness | streak + freeze/restore, or a natural daily ritual |
| 3 | One share loop that protects privacy | share cards hide personal details unless the user opts in |
| 4 | One scheduled shared moment | weekly or monthly event, daily puzzle, season |
| 5 | Notifications earned | asked after the first win; one useful notification a day at most; quiet hours |
| 6 | Calm or playful on purpose | the tone matches the stakes (playful for games, calm for health and money) |
| 7 | Premium visual finish | consistent tokens, real content in screenshots, 60 fps animations — compare with [[Sleek Mobile App UI References]] |
| 8 | Ethical defaults | no fake scarcity, no guilt copy, easy cancel ([[Dark Patterns and the Law - Regulation Tracker]]) |

## Build recipe: a share card rendered in the browser

Not run — check before use. Renders a 1080×1920 story card on a canvas and shares it with the Web Share API where supported, falling back to download.

```js
export async function makeShareCard({ title, stat, sub, accent = '#7C5CFF' }) {
  const c = Object.assign(document.createElement('canvas'), { width: 1080, height: 1920 });
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 1920);
  grad.addColorStop(0, accent); grad.addColorStop(1, '#111216');
  g.fillStyle = grad; g.fillRect(0, 0, 1080, 1920);

  await document.fonts.ready;                       // make sure web fonts are loaded
  g.fillStyle = '#fff'; g.textAlign = 'center';
  g.font = '700 64px Inter, system-ui, sans-serif';  g.fillText(title, 540, 640);
  g.font = '900 220px Inter, system-ui, sans-serif'; g.fillText(stat, 540, 920);
  g.font = '500 48px Inter, system-ui, sans-serif';  g.fillText(sub, 540, 1040);
  g.globalAlpha = 0.7; g.font = '500 36px Inter, system-ui, sans-serif';
  g.fillText('yourapp.example', 540, 1800);          // small brand mark, bottom

  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  const file = new File([blob], 'my-stats.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], title });
  } else {
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: file.name });
    a.click(); URL.revokeObjectURL(a.href);
  }
}
// makeShareCard({ title: 'My 2026', stat: '212', sub: 'days practised' });
```

Same layout rules in other stacks: Roblox can't export images, so show an in-game "recap board" players screenshot; a Discord bot renders the card server-side (e.g. with a canvas library) and attaches it to the reply.

## Common AI mistakes when building consumer features

| Mistake | Fix |
|---|---|
| Asking for account, notifications and contacts on screen one | value first; ask for each at the moment it helps |
| Streak with no freeze | add one free freeze and a restore window ([[Habit and Streak Design]]) |
| Share card that exposes private data (habit names, location) | default to stats only; opt-in for details |
| Recap built from invented or rounded-up numbers | only real stats; hide slides with too little data |
| Every notification a nudge | one useful notification a day at most; quiet hours |
| Copying TikTok's infinite feed into a non-video app | use stopping cues ("You're all caught up") — premium apps respect time |

## Patterns across this group

| Pattern | Who | Psychology | Effort |
|---|---|---|---|
| Story-slide recap + quiz + share card | Spotify, Steam, Strava | Identity; peak-end | M |
| Streak + freeze + milestones | Duolingo | Loss aversion with forgiveness | S |
| Try before sign-up | Duolingo | Reciprocity; reduced friction | S–M |
| One-tap social reward | Strava, BeReal | Reciprocity | M (server) |
| Template feed | CapCut, Clipchamp | Social proof | M |
| Loading as a moment | Arc Search | Labour illusion | S |
| Trial-end reminder | Strava | Trust | S |
| Implicit preference learning | TikTok | Reduced effort | M–L |
| Pair streaks | Snapchat, Duolingo friend streaks | Social obligation | M (server) |
| Top-4 favourites + lists | Letterboxd | Identity; social objects | S–M |
| Monthly community day | Pokémon GO | Ritual; shared event | S–M |
| Calm visual language | Headspace, Calm | Safety; trust | S |

## Worked example

### Steal-and-adapt: applying 3 hooks from this note to a workout app, a Roblox simulator and an invoicing web app

**Hook 1 — Spotify Wrapped → "Your Year in Training" recap (workout mobile app, Flutter).**
- When: shown once in the first week of December (and on demand from Profile → *My year*), only if the user has **10+ workouts** logged (eligibility gate = earned feeling).
- Data (local only): `WorkoutLog { Type, StartUtc, EndUtc, PlanId, Sets, Distance? }`, aggregated to: total hours trained, top 5 workout types by hours, most-used plan, longest session, number of personal bests, "strongest month".
- UI: 5 full-screen story slides, each 6 s with a top progress bar (tap to advance, swipe down to close): 1 total hours (count-up 600 ms), 2 top workout types with icons, 3 "Your training personality" (one of four styles: *Early Riser* most sessions before 08:00, *Steady Builder* no gap over 7 days, *Sprinter* most sessions under 25 min, *Night Owl* most sessions after 22:00), 4 a one-question quiz "Which month did you train most?" (3 choices), 5 share card.
- Share card: 1080×1920 and 1080×1080 PNG, no names, weights or locations unless ticked; small app-name footer. Stats first, flavour second — the Wrapped 2024 lesson.

**Hook 2 — Duolingo streak + freeze → login streak in a Roblox simulator, done gently.**
- A daily streak: "Day 6 — claim your reward". The day counts if the player joins and claims between 00:00 and 23:59 UTC (shown in their local time on the reward board).
- Two **freezes** are banked automatically (earned every 7 streak days, max 2 — earned, never sold) and applied silently when a day is missed, with the message "We used a freeze — your streak is safe".
- UI: a 120×32 chip under the currency counter "[flame icon] 6-day streak", milestone celebration at 7, 30 and 100 days (≤2 s, skippable), rewards are cosmetic or soft currency only. No pressure messaging aimed at kids — ethics check in [[Habit and Streak Design]] and [[Dark Patterns and Ethical Monetization]].

**Hook 3 — Strava's 2-days-before trial reminder → honest trial end (workout app and invoicing web app).**
- Workout app Pro trial: notification at day 12 of 14 — "Your Pro trial ends Thursday. You'll keep 3 custom plans; 5 more go read-only." Buttons [Keep Pro — $4.99 / £4.49 / €4.99 a month] [Remind me never].
- Invoicing web app: email and an in-app banner 2 days before: "Your trial ends on 12 Dec. Invoices you've sent stay available to download." Never auto-charge without this reminder.

## Pitfalls
- **Streaks with no forgiveness** → people quit after one miss. Add 1–2 freezes.
- **Guilt-driven notifications** → memes and uninstalls outside a playful brand. Frame reminders around the user's goal.
- **Recaps with fake or AI-filler stats** → Wrapped 2024 backlash.
- **Taking away a free feature** → Strava, CapCut, Duolingo backlash. Gate new things, not old ones.
- **Sign-up before value** → biggest onboarding drop-off.
- **Share cards that leak private data** (paths, usernames, locations) — Strava heatmaps are the cautionary tale (gk).
- **Celebrating everything** → nothing feels special; keep peaks rare.

## FAQ

**Does a utility need a recap feature?** Only if it logs something users care about (hours played, time saved, issues fixed). A yearly recap is M effort and is the only feature in this note with a built-in share loop. See [[Habit and Streak Design]].

**Daily or weekly streaks?** Daily for learning and fitness, where the habit *is* daily. Weekly for utilities and security tools, where daily pressure would feel manipulative.

**How many streak freezes?** Duolingo found two equippable freezes raised DAU (+0.38%); copy "max 2, earned not bought" for non-game apps.

**What should a share card never include?** Usernames, file paths, emails, locations or anything a stranger could use. Strava's heatmap story is the warning; render cards from aggregate numbers only.

**Can I copy Duolingo's guilt-trip notifications?** Not in a serious tool. They work for Duolingo's playful brand and still draw backlash; frame reminders around the user's goal instead. See [[Dark Patterns and Ethical Monetization]].

**What's the cheapest "cool" hook for a desktop app?** A one-tap reaction or kudos needs a server; a local recap or milestone animation doesn't. Start with milestones (S) and a recap (M).

**How do I avoid the Strava/CapCut backlash when adding Pro?** Gate new features only; never move an existing free feature behind the paywall. See [[Free vs Pro Feature Splits]].

**Do these consumer patterns work in Roblox games?** Yes — streaks with freezes, daily rewards and recaps map directly onto Roblox retention; see [[Roblox Audience and Virality]] and [[Retention Mechanics That Work]].

**Which consumer pattern transfers best to Roblox games and Discord bots?** Scheduled shared moments (Pokémon GO community days, Wordle-style daily seeds) and pair streaks. Both need only a shared clock and simple storage.

**How do I make a consumer app feel premium rather than gamified?** Pick a tone and hold it: calm apps (Headspace) use slow motion, muted colour and no red badges; playful apps (Duolingo) use bright colour and celebrations — but both keep copy short and states designed. See [[Delight and Polish Details]].

## Unverified / changes fast
- TikTok, Snapchat Streaks, Letterboxd, Pokémon GO and Headspace/Calm details in "More consumer apps" are general knowledge as of 2026-12-01; features and paid tiers change.
- Duolingo plan prices and extra palette hexes (third-party).
- Spotify green hex; CapCut prices; Clipchamp standalone Premium price.
- BeReal user numbers (company vs press disagree).
- Strava kudos/segment counts come from a press release reported by third parties.
- Wrapped 2026 contents (not launched as of 2026-11-27).
- The "Changes in 2025–2026" table is general knowledge, not re-fetched on 2026-11-28.

## Real-world references
- [[Reference Repos - Mobile Apps]] — open-source mobile apps with streaks, feeds and share flows.
- [[Screen Blueprints - Common App and Web Screens]] — recap slides, share sheets and celebration screens.
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — story-slide progress bars, toasts, modals.
- Duolingo blog on streak design: https://blog.duolingo.com/how-duolingo-streak-builds-habit/
- Spotify newsroom (Wrapped): https://newsroom.spotify.com/
- Strava developer brand guidelines: https://developers.strava.com/guidelines/

## Sources
- https://newsroom.spotify.com/2025-12-03/2025-wrapped-user-experience/ — Wrapped 2025 features
- https://newsroom.spotify.com/tag/daylist-dj/ and https://newsroom.spotify.com/tag/blend — daylist, DJ, Blend
- https://www.spotify.com/us/premium/ — prices (checked 2026-11)
- https://developer.spotify.com/documentation/design — artwork rules, `#191414`, radii (2026-11)
- https://techcrunch.com/?p=3072762 — 200M+ engaged in 24 h (3p)
- https://fortune.com/2025/12/04/spotify-wrapped-2025-less-about-ai/, https://au.rollingstone.com/music/music-news/spotify-wrapped-2025-success-87960/, https://www.headphonesty.com/2025/12/fans-slam-spotify-wrapped-ai-slop-stats/ — reception (3p)
- https://www.digitalmusicnews.com/2023/09/12/spotify-daylist-launch/ and https://www.androidauthority.com/spotify-dj-ai-features-3559588/ — daylist, DJ (3p)
- https://blog.duolingo.com/how-duolingo-streak-builds-habit/ — freeze and streak numbers (v)
- https://blog.duolingo.com/streak-milestone-design-animation/ — +1.7% D7 (v)
- https://blog.duolingo.com/duolingo-leagues-leaderboards/ — leagues (v)
- https://blog.duolingo.com/core-tabs-redesign, https://blog.duolingo.com/achievement-badges, https://blog.duolingo.com/widget-feature/ — tabs, badges, widget (v)
- https://goodux.appcues.com/blog/duolingo-user-onboarding and https://taplytics.com/blog/duolingo-ab-test-onboarding — onboarding (3p)
- https://brandpalettes.com/duolingo-colors/ — palette (3p)
- https://www.androidauthority.com/quitting-duolingo-energy-system-3599842/ — energy backlash (3p)
- https://amp.knowyourmeme.com/editorials/guides/whats-the-duolingo-ai-first-controversy-the-ceos-pro-ai-message-and-the-online-backlash-explained — AI-first memo (3p)
- https://familypro.io/en/blog/duolingo-max-vs-super — plan prices (3p)
- https://road.cc/content/news/strava-year-sport-now-only-subscribers-317425 and https://www.bikeradar.com/news/strava-year-in-sport-2025 — Year in Sport (3p)
- https://www.endurancesportswire.com/strava-releases-12th-annual-year-in-sport-trend-report-revealing-that-doomscrolling-is-out-movement-is-in/ — kudos numbers (3p)
- https://www.strava.com/subscribe — plans, trial reminder (2026-11)
- https://developers.strava.com/guidelines/ — `#FC5200`, button sizes (v)
- https://petapixel.com/bereal-guide/, https://www.trustedreviews.com/explainer/what-is-bereal-4271508 — BeReal mechanics (3p)
- https://techcrunch.com/2025/04/10/bereal-which-says-it-has-40m-monthly-users-is-rolling-out-ads-in-the-u-s — ads, users (3p)
- https://techcrunch.com/2024/06/15/deal-dive-bereal-got-its-best-case-scenario-exit and https://www.socialmediatoday.com/news/bereal-sold-to-french-video-game-developer-for-500-million/718675/ — acquisition (3p)
- https://techcrunch.com/2024/02/23/arc-browsers-new-ai-powered-pinch-to-summarize-feature-is-clever-but-often-miss-the-mark/ — Pinch to Summarize (3p)
- https://apps.apple.com/us/app/arc-search-modern-ai-browser/id6472513080 — Arc Search listing
- https://www.nngroup.com/articles/response-times-3-important-limits/ — response limits (v)
- https://www.capcut.com/help/capcut-standard-vs-pro, https://capcut.com/pricing, https://descript.com/blog/article/capcut-captions-arent-free-anymore-heres-a-better-option — CapCut tiers
- https://clipchamp.com/en/pricing/, https://support.microsoft.com/en-us/topic/feature-comparison-between-clipchamp-s-work-and-personal-versions-8339bac9-e374-4e3b-9c78-8e69576b5fe8, https://www.microsoft.com/en-us/windows/tips/clipchamp — Clipchamp

## Related
- [[Sleek Mobile App UI References]] · [[What Makes a UI Feel Sleek - Patterns and Recipes]] · [[Discord Bot Features That Make a Great Bot]]
- [[App Teardowns MOC]]
- [[Retention Mechanics That Work]] · [[Core Loops, Progression and Rewards]] · [[Player Motivation Models]] · [[Dark Patterns and Ethical Monetization]]
- [[App User Preferences and Reviews]] · [[First-Time User Experience]]
- [[Delight and Polish Details]] · [[Onboarding Patterns That Work]] · [[UI Patterns That Keep Users]] · [[Feature Ideas Bank]]
- [[AI App Teardowns]] · [[Mobile App UI References]]
- [[Mobile Game Teardowns]] · [[Messaging and Community Platform Teardowns]]
- [[Learning and Education App Teardowns]] · [[Design and Creative Tool Teardowns]] · [[Fintech and Personal Finance App Teardowns]]
