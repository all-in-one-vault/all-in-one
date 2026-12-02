---
created: 2026-11-27
updated: 2026-12-01
tags: [app-dev, aso]
source: claude-chat
cssclasses: [sec-appdev]
type: reference
summary: "App Store and Google Play metadata limits and screenshot sizes (checked 2026-11, including iPhone Duo), a screenshot storyboard and listing templates, 30-minute keyword research, icons and preview videos, ratings and reviews, in-app events, and store A/B testing rules."
use-when: ["writing an App Store or Play listing", "planning screenshots and captions", "researching keywords for a new app", "setting up Product Page Optimization or Store Listing Experiments", "checking screenshot sizes or field limits"]
stack: [app-store-connect, google-play-console, aso]
level: beginner
verified: 2026-11-27
---

# App Store Optimisation

> [!summary] TL;DR
> - **iOS search levers:** name (**30**), subtitle (**30**), hidden keyword field (**100 bytes**). Never repeat words across them. Google Play indexes the **full description** too.
> - **First three screenshots decide conversion**; most users never scroll to the fourth. Captions under ~5 words, readable at thumbnail size.
> - **No prices or discounts in iOS creatives** (guideline **2.3.14**, 2026-10) and no unverifiable "#1"/"best".
> - **iPhone Duo screenshots** (1398×2034 outer, 2007×2853 inner) become required from **2027-04** for apps built with the iOS 27.1 SDK or later.
> - **Ratings** feed ranking: ask with the system review prompt after a success moment, and reply to reviews.
> - Test with Product Page Optimization / Store Listing Experiments only when traffic can detect a 5–8% lift.

## Use this note when
- You're writing or improving a store listing, or planning screenshots.
- **Read instead:** [[Shipping to the App Stores]] for policy and submission; [[App Dev Tools & Store Assets]] for screenshot and mock-up tools; [[Marketing a PC Utility]] for desktop marketing; [[Indie Dev Playbook]] for launch channels beyond the store.

ASO means being found in store search (metadata) and turning page views into installs (creatives). Field limits and screenshot sizes below come from Apple's and Google's own help pages (checked 2026-11-27). Most tactics come from ASO tool vendors (AppTweak, AppFollow, Appfigures), so treat those as informed opinion, not platform rules.

## Metadata limits

### App Store (iOS)

| Field | Limit | Indexed for search? | Tips |
|---|---|---|---|
| App name | **2–30 characters** (guideline 2.3.7 and App Store Connect help) | Yes (strongest) | Brand + 1 core keyword. No prices or trademarked terms |
| Subtitle | **30 characters** | Yes | Benefit plus new keywords. Don't repeat the name |
| Keyword field | **100 bytes** (not characters: non-Latin scripts use more bytes per character) | Yes (hidden) | Comma-separated single words, no spaces, no repeats from name/subtitle |
| Promotional text | 170 characters | No | Changes without a new build. Use it for seasonal messages |
| Description | 4,000 characters | No | Write for conversion, not keywords |
| What's New | 4,000 characters | No | Real change notes build trust |
| In-app purchase display names | Shown on the product page | Yes (promoted IAPs can appear in search) | Name them by benefit ("Pro: unlimited builds") |

The earlier "30 chars for the name, unverified" is now confirmed by both the guideline and App Store Connect help.

- Apple doesn't reward keyword density, so repeating a word across fields wastes characters.
- Localise metadata per market. Localisation also opens extra keyword slots (some markets index more than one localisation; for example the US store also indexes Spanish (Mexico) per common ASO practice, **unverified**).
- Ratings and reviews feed discovery. Ask for a review after a success moment (`SKStoreReviewController` / `StoreKit.requestReview`), not on first launch.
- Category choice matters for browse and top charts: pick the primary category where you can rank, not the most crowded one.

### Google Play

| Field | Limit | Indexed? |
|---|---|---|
| App name | 30 characters | Yes |
| Short description | 80 characters | Yes |
| Full description | 4,000 characters | **Yes**, so use keywords naturally |
| Phone screenshots | 2–8 | – |
| Feature graphic | 1024×500 | – (shown on some surfaces) |
| Icon | 512×512 PNG | – |

- Use **Store Listing Experiments** for A/B tests and **Custom Store Listings** for segments (countries, pre-registration, inactive users, ad campaigns).
- **Android vitals** (crash and ANR rates) affect visibility; bad vitals can reduce discovery and show warnings on the listing.
- **Promotional content / LiveOps** cards can feature events and offers on Play surfaces (eligibility varies).

## Screenshots and creatives

**App Store sizes (portrait; landscape is the reverse):**

| Display group | Accepted sizes | Status |
|---|---|---|
| iPhone, large Dynamic Island (6.9") | 1320×2868, 1290×2796, 1260×2736 | The large-display set to provide |
| iPhone, medium Dynamic Island (6.1") | 1206×2622, 1179×2556 | Listed as required on Apple's spec page |
| Older iPhone sizes (6.5", 5.8", 5.5", 4.7") | various | Optional; scaled from the sets above |
| **iPhone Duo** (new) | 1398×2034 outer, 2007×2853 inner | Required from **2027-04** for apps built with the iOS 27.1 SDK or later |
| iPad 13" | 2064×2752 or 2048×2732 | Required if the app runs on iPad |

- Up to **10 screenshots per size**, `.png`/`.jpg`, **no transparency** (alpha channels are rejected).
- If the UI is the same across sizes, upload the largest set and let App Store Connect scale it.
- iPad needs its own assets. Don't stretch phone screenshots.
- Play has separate phone, 7" and 10" tablet sets, plus optional foldable sets.

**App previews (video):** up to 3 per size on iOS, 15–30 seconds, captured from the app (from general knowledge, **unverified** for 2026). Play uses a YouTube link. Show the core loop in the first 3 seconds; many users watch muted.

**The first three frames do most of the work.** Most users never scroll to the fourth.
- **Frame 1:** the core promise. Make it match the subtitle.
- **Frames 2–3:** use cases, outcomes or proof.
- **Later frames:** depth, trust signals (ratings, press) and feature coverage.

**Captions:**
- Fewer than about 5 words, large text (about 60pt+ on export).
- Apply the "squint test": the message should still read at thumbnail size.

**Avoid:**
- Unverifiable superlatives like "best" or "#1".
- Prices and discounts in creative assets. Apple **guideline 2.3.14** (2026-10) can get you rejected for these.
- Showing other platforms' devices or UI in iOS screenshots.

### Icon
- Simple shape, one focal symbol, strong contrast; test at 60×60 px.
- No words (they're unreadable) and no photos.
- iOS 26+ / iOS 27 support layered "Liquid Glass" icons with light, dark and tinted variants made in Icon Composer (from general knowledge of WWDC25, **unverified** details). Provide dark and tinted variants so the icon doesn't look broken on users' home screens.
- Android: adaptive icon (foreground + background layers) and a monochrome layer for themed icons.

## Screenshot storyboard template (copy per app)

| # | Headline (≤5 words) | Sub-line | Screen shown | Purpose |
|---|---|---|---|---|
| 1 | *[Core promise = subtitle]* | *[who it's for]* | Hero screen, real data | Stop the scroll |
| 2 | *[Outcome #1]* | *[how]* | Main workflow mid-use | Show value |
| 3 | *[Outcome #2 / unique angle]* | *[what others lack]* | Differentiating feature | Answer "why this one" |
| 4 | *[Speed / ease]* | | Onboarding or one-tap action | Lower effort fears |
| 5 | *[Trust]* | *[privacy, offline, no ads]* | Settings / privacy screen | Remove objections |
| 6 | *[Extras]* | | Widgets, watch, desktop companion | Depth |

Worked example for a gaming-utility companion app:

| # | Headline | Screen |
|---|---|---|
| 1 | Plan every build faster | Build planner with a real loadout |
| 2 | Live server status | Status dashboard |
| 3 | Syncs with your PC app | Phone + desktop side by side |
| 4 | Works offline | Planner in airplane mode |
| 5 | No ads. No tracking. | Privacy screen |

Worked example for a habit tracker:

| # | Headline | Screen |
|---|---|---|
| 1 | Build habits that stick | Today list with three ticked habits |
| 2 | Streaks you can see | Calendar heatmap |
| 3 | Reminders that fit your day | Reminder time picker |
| 4 | Widgets for one-tap check-ins | Home-screen widget |
| 5 | Private by default | No-account, on-device data explainer |

## Listing copy templates

**iOS:**
```text
Name (≤30):      BuildPal: Loadout Planner
Subtitle (≤30):  Plan gear & track drops
Keywords (≤100 bytes, no spaces, no repeats of name/subtitle words):
                 build,calculator,stats,raid,guide,checklist,tracker,companion,offline,notes
Promotional (≤170): New: sync builds from the desktop app in one tap.
Description:
  Line 1–2: the promise and who it's for (shown above the fold).
  3–5 short benefit bullets.
  Social proof (only verifiable claims).
  Subscription terms: price per period, trial length, auto-renewal, how to cancel.
  Links: Terms of Use, Privacy Policy.
```

**Google Play:**
```text
Title (≤30):              BuildPal: Loadout Planner
Short description (≤80):  Plan builds, track drops and sync with your PC. Works offline.
Full description (≤4000): Same structure as iOS, but work target keywords into the text
                          naturally (Play indexes it). No keyword stuffing.
```

Byte-count check for the iOS keyword field (non-Latin scripts take 2–3 bytes per character):

Not run — check before use.
```ts
const kw = "build,calculator,stats,raid,guide,checklist,tracker,companion,offline,notes";
console.log(new TextEncoder().encode(kw).length, "bytes (max 100)");
```

## Keyword research in 30 minutes

1. List 20 seed phrases users would type (problem words, not your brand).
2. Type each into App Store and Play search. Note the autocomplete suggestions and the top 5 apps.
3. Drop phrases where the top results are huge brands with 100K+ ratings. Keep long-tail phrases where the top apps are weak.
4. Put the single strongest phrase in the name, the next in the subtitle, and the rest as single words in the keyword field.
5. Re-check rankings 2–4 weeks after release and swap out keywords that don't rank.

**Tools:** AppTweak, Appfigures, Sensor Tower, AppFollow, Astro (Mac app for indie devs). Free tiers or trials cover a first listing. Apple's search ads keyword planner shows popularity scores.

## Ratings and reviews
- Use the **system prompt** only (`requestReview` / Play In-App Review API). Custom "rate us 5 stars" gates that filter unhappy users break Apple's rules.
- Ask after a success moment (third saved build, a completed sync), never after an error.
- Reply to reviews, especially 1–2 star ones with a fix shipped. On iOS you can reset the rating summary with a new version (use sparingly).
- Route support requests to an in-app "Contact us" so complaints reach you before they reach the store (see [[Customer Support and Refunds Playbook]]).

## In-app events and featuring
- **App Store In-App Events:** time-limited event cards (challenges, live events, premieres) that appear in search and on the product page.
- **Getting featured:** Apple's "Get featured" nomination form in App Store Connect; tell the editors about launches and big updates 2–3 months ahead. Accessibility, localisation and good use of new OS features help (opinion).
- **Google Play:** Play Console's featuring/promotional content options vary by eligibility; strong vitals and ratings are prerequisites.

## Testing

- **iOS:**
  - **Product Page Optimization** tests icon and screenshot variants (up to three treatments against the original, from general knowledge).
  - **Custom Product Pages** serve ad- or campaign-specific pages, for example one per Apple Search Ads keyword theme.
- **Google Play:** Store Listing Experiments (graphics and text, per locale), Custom Store Listings.
- **Rules for every test:**
  - one hypothesis per test, with install conversion as the metric;
  - get enough traffic to detect a 5–8% lift. Small wins on low traffic are usually noise;
  - refresh creatives periodically, for example around seasonal events, to counter fatigue.

## Decision guide

| Situation | Focus |
|---|---|
| Zero ratings, brand-new app | Long-tail keywords, strong first 3 screenshots, ask early happy users for reviews |
| Good traffic, poor conversion | Screenshots and icon tests |
| Good conversion, low traffic | Keywords, localisation, Search Ads, content marketing |
| Big seasonal moment (game update, holiday) | Promotional text, In-App Events, refreshed screenshot 1 |
| Ranking dropped | Check vitals, ratings trend, keyword changes, competitors' updates |

## Practical tips from indie devs

- Indie developers say combining ASO with **Apple Search Ads** gives the most consistent results, even on small budgets (anecdotal).
- Target niche, long-tail keywords that you can actually rank for.
- Appfigures frames ASO as a second-stage lever. Get the first users through community and content, then compound with ASO (see [[Indie Dev Playbook]]).

## Asking for a review in code

Not run — check before use.

```ts
// src/review.ts — Expo: ask after the 3rd successful action, at most once per version
import * as StoreReview from "expo-store-review";
import * as Application from "expo-application";
import AsyncStorage from "@react-native-async-storage/async-storage";

export async function maybeAskForReview(successCount: number) {
  if (successCount < 3) return;
  const version = Application.nativeApplicationVersion ?? "0";
  const key = `review_asked_${version}`;
  if (await AsyncStorage.getItem(key)) return;
  if (!(await StoreReview.hasAction())) return;   // no store available (e.g. emulator)
  await StoreReview.requestReview();              // system prompt; the OS may silently show nothing
  await AsyncStorage.setItem(key, "1");
}
```

The OS decides whether the prompt appears (iOS shows it at most 3 times in 365 days per user, general knowledge, **unverified**), so never attach a reward or a "did you rate us?" follow-up.

## Screenshot production pipeline

| Step | Tool options | Tip |
|---|---|---|
| Capture raw screens with seeded demo data | Maestro flow with `takeScreenshot`, Xcode simulator `xcrun simctl io booted screenshot`, `adb exec-out screencap -p` | Use a demo account so data looks real but contains no personal info |
| Frame and caption | Figma template, Rotato, AppLaunchpad, fastlane `frameit` | Keep one master file per locale |
| Export at exact sizes | Figma export presets per display group | Flatten: no alpha channel |
| Localise | One caption sheet per locale | Shorter captions for German/French |
| Upload | App Store Connect / Play Console, or fastlane `deliver` / `supply` | Version the source files in the repo |

Not run — check before use.

```sh
# Capture a clean status bar on the iOS simulator before screenshots
xcrun simctl status_bar booted override --time "9:41" --batteryState charged --batteryLevel 100 --cellularBars 4
xcrun simctl io booted screenshot frame1.png

# Android: demo mode for a clean status bar
adb shell settings put global sysui_demo_allowed 1
adb shell am broadcast -a com.android.systemui.demo -e command clock -e hhmm 0941
adb exec-out screencap -p > frame1.png
```

## Worked example

**Listing for "RepLog"** — an example Android-first workout logger (free, with a $2.99/month or $19.99/year Pro tier; store-generated local prices elsewhere).

**Step 1 — seed phrases (problem words).** "workout log", "gym tracker", "lifting log", "strength training", "rep counter", "fitness tracker", "workout planner".

**Step 2 — check search.** In Play search, "workout log" returns a mix of big brands and many small apps with weak listings; "fitness tracker" is dominated by wearable makers' apps with millions of installs → drop it as a primary term, keep "tracker" as a supporting word.

**Step 3 — Google Play fields.**

Not run — check before use.

```text
Title (≤30):              RepLog: Gym Workout Log
Short description (≤80):  Log sets and reps in seconds, see your strength progress, beat last week.
Full description:         Line 1: "The fastest way to log your gym workouts and see your progress."
                          Then bullets: one-tap set logging, rest timer, progress charts per lift,
                          works offline, no account needed to start. Then pricing: free core logging;
                          Pro adds unlimited routines, charts history and cloud backup.
```

**Step 4 — iOS fields (when iOS ships).** Name "RepLog: Gym Workout Log" (23), subtitle "Sets, reps and strength charts" (30), keywords `lifting,strength,training,fitness,exercise,planner,routine,rest,timer,progress,weight` (check bytes with the snippet above; drop any word already in the name or subtitle — "workouts" vs "workout" counts as near-duplicate, so pick one).

**Step 5 — screenshots (first three).**

| # | Caption | Screen |
|---|---|---|
| 1 | Log a set in one tap | Active workout screen mid-session |
| 2 | See every lift improve | Progress chart for one exercise |
| 3 | Rest timer built in | Rest countdown with next set preview |

Avoid: gym chains' or equipment makers' logos, other apps' or wearables' trademarks (don't imply an integration you don't have), stock photos you have no rights to, and any price in the image.

**Step 6 — honest claims.** Say clearly in the full description what is free and what needs Pro, and don't promise health outcomes ("lose 10 kg"). Reviews from users who feel tricked by a hidden paywall are the main rating risk for subscription apps.

**Step 7 — measure.** After 2 weeks, Play Console → Store listing acquisition: if store listing visitors → installers is below the category median shown there, run a Store Listing Experiment on screenshot 1 only.

## What great looks like (listing acceptance bar)

An AI preparing a store listing can check its output against this list before handing it over.

- [ ] **Promise in 3 places agrees:** subtitle / short description, screenshot 1 caption and the first line of the description say the same thing in different words.
- [ ] **Every caption passes the squint test** at 25% zoom and is ≤5 words; text is not covered by the Dynamic Island, notch or device frame.
- [ ] **Screens are real UI** from the current build with seeded demo data (no lorem ipsum, no personal data, no "Test User 1"). Apple guideline 2.3.3 expects screenshots to show the app in use, not only title art or splash screens.
- [ ] **Dark-mode check:** if the app supports dark mode, at least one screenshot shows it; the icon has dark and tinted variants.
- [ ] **Accessibility shown, not just claimed:** if the listing says "VoiceOver friendly" or "large text", the app actually passes the checks in [[Mobile Accessibility and Localisation for Expo and Flutter]]. Apple added Accessibility Nutrition Labels to product pages (announced 2025; declare only features the main flows support, **unverified** current form).
- [ ] **Privacy answers match the code:** App Privacy labels and the Play Data safety form list every SDK's data (analytics, crash, ads, purchases). Mismatches cause rejections and policy strikes ([[Shipping to the App Stores]]).
- [ ] **Age rating answered with the new descriptors** (Apple added content descriptors in App Store Connect; completion deadline reported as 2027-01-12, **unverified**), and the Play content rating (IARC) questionnaire is complete.
- [ ] **Subscription terms** stated in the description: price per period, trial length, auto-renewal, how to cancel, links to Terms and Privacy.
- [ ] **No banned content in creatives:** prices/discounts on iOS (2.3.14), "#1"/"best" without proof, other platforms' devices, third-party trademarks, celebrity likeness.
- [ ] **Localised for the top 5 markets** by expected installs, with captions rewritten (not machine-translated word-for-word) and keyword fields researched per locale.
- [ ] **Source files versioned** in the repo (`store/` folder with captions, Figma links and export script) so the next update takes an hour, not a day.

## Asset spec quick reference (both stores)

| Asset | App Store | Google Play |
|---|---|---|
| App icon | 1024×1024 PNG, no transparency, no rounded corners (the system masks it); Icon Composer layered file for iOS 26+ glass, dark and tinted looks (**unverified** exact export rules) | 512×512 32-bit PNG for the listing; in-app adaptive icon 108×108 dp with a ~66 dp safe zone plus a monochrome layer (general knowledge) |
| Phone screenshots | Sizes in the table above; up to 10 per size | 2–8; JPEG or 24-bit PNG; each side 320–3,840 px, long side no more than 2× the short side (general knowledge, **unverified** 2026) |
| Tablet screenshots | iPad 13" set if the app runs on iPad | 7" and 10" sets recommended to be eligible for tablet featuring |
| Feature graphic | – | 1024×500, required; keep key art in the centre, no critical text at the edges |
| Video | App previews, up to 3 per size, captured from the app | One YouTube URL; ads off, no age-restriction, landscape works best (general knowledge) |
| Wear / TV / Auto | Separate sets per platform | Separate form-factor sets (see [[Wearables and TV Apps]]) |

## Automating screenshots so they stay fresh

Hand-made screenshots go stale within two releases. Automate the raw capture and keep the framing in a template.

**Option A — Maestro (any stack).** One flow per locale, run on a simulator and an emulator in CI.

Not run — check before use.

```yaml
# .maestro/screenshots.yaml — capture the first three store frames with demo data
appId: com.example.replog
env:
  DEMO: "1"
---
- launchApp:
    clearState: true
    arguments:
      demoMode: "true"        # app reads this and loads seeded data, hides debug UI
- assertVisible: "Today"
- takeScreenshot: store/raw/01-log-a-set
- tapOn: "Progress"
- assertVisible: "Bench press"
- takeScreenshot: store/raw/02-progress
- tapOn: "Start workout"
- tapOn: "Rest timer"
- takeScreenshot: store/raw/03-rest-timer
```

**Option B — fastlane `snapshot` (iOS, XCUITest) and `screengrab` (Android, Espresso),** then `frameit` for device frames and `deliver` / `supply` for upload. Best for native projects that already have UI tests.

**Demo-mode switch in the app (Expo example).** Seeded data must never ship as a reachable backdoor in production; gate it on a build profile.

Not run — check before use.

```ts
// src/demo.ts — only active in the "screenshots" EAS build profile
import Constants from "expo-constants";

export const isDemo =
  Constants.expoConfig?.extra?.buildProfile === "screenshots";

export const demoWorkouts = [
  { id: "w1", name: "Push day", sets: 18, date: "2026-11-28" },
  { id: "w2", name: "Pull day", sets: 16, date: "2026-11-26" },
];
```

## Second worked example — an indie puzzle game on both stores

**App:** "Tilefall", an example premium-feel free-to-play puzzle game with a remove-ads purchase and an optional hint pack. Different from the utility example above: games compete on feel, so video and icon carry more weight than keywords.

| Field | iOS | Google Play |
|---|---|---|
| Name / title | `Tilefall: Calm Block Puzzle` (27) | `Tilefall: Calm Block Puzzle` |
| Subtitle / short description | `Relaxing tile matching levels` (29) | `Slide, match and clear calm block puzzles. 500 levels, play offline.` |
| Keywords (iOS) | `brain,logic,offline,relax,zen,match,merge,sudoku,casual,daily,challenge` | – (Play reads the full description) |
| Category | Games › Puzzle (secondary: Casual) | Puzzle; tags chosen in Play Console |

**Creatives.**
1. **Preview video (iOS) / YouTube (Play):** first 2 seconds show a satisfying clear combo with sound designed to work muted (visual juice: particles, screen shake from [[Game Feel and Juice]]).
2. **Screenshot 1:** a mid-level board with a combo about to land, caption "Clear the board, calmly".
3. **Screenshot 2:** level map, caption "500 hand-made levels".
4. **Screenshot 3:** "Play offline, no timers" over a level in airplane mode.
5. **Icon:** one tile shape, bright on dark; test at 60 px against the top 10 puzzle icons and make sure it stands out by colour.

**Game-specific rules to respect.**
- Show real gameplay, not pre-rendered cinematics that look nothing like the game (Apple 2.3.3 / Play "misleading claims").
- If there are random rewards bought with money, disclose odds in the app before purchase (Apple 3.1.1; Play has a matching randomized-items policy) and check local loot-box rules (for example Belgium treats paid loot boxes as gambling, general knowledge).
- In-App Events (iOS) and Play promotional content for a weekly "challenge" give the listing fresh content without a new build.
- Ratings come faster from a review prompt after a "level 10 cleared" success moment than after day 1.

## Replying to reviews (templates)

| Review type | Reply pattern (≤350 characters on Play; keep short on iOS too) |
|---|---|
| Bug report | "Thanks, [name]. We reproduced the crash on Android 16 and fixed it in 2.3.1, rolling out now. If it still happens, tap Settings › Contact so we can see your logs." |
| Paywall complaint | "Logging and the rest timer stay free forever. Pro adds charts history and backup; you can cancel any time in your store account settings." |
| Feature request | "Good idea. It's on the list; we post updates in What's New." |
| Abuse / off-topic | Do not reply; report it through the console. |

Never offer rewards for changing a rating, never argue, never post personal data from the user's account.

## Common AI mistakes on ASO tasks

| Mistake | Fix |
|---|---|
| Fills the iOS keyword field with spaces after commas and repeats words from the name | Single words, commas only, no repeats; count bytes |
| Writes captions longer than 8 words | ≤5 words; move detail into a sub-line or cut it |
| Invents ratings or "Featured by Apple" badges | Only verifiable claims |
| Puts "50% off" or "Free trial" text on iOS screenshots | Banned by 2.3.14 (2026-10); keep pricing in the description and paywall |
| Uses mocked UI that the app does not have | Capture real screens from a demo build |
| Uses one English set for every locale | Localise top markets; check text expansion with [[Localisation Layout - RTL and Text Expansion]] |
| Picks the most crowded category | Pick where the app can rank; check top 50 rating counts |

## Pitfalls
- **Keyword field is 100 bytes.** In Japanese, Chinese or Korean, that's far fewer than 100 characters.
- **Name changes need a new version on iOS,** but promotional text doesn't. Plan keyword tests around releases.
- **Screenshots with alpha channels are rejected.** Export flattened PNG/JPG.
- **Don't mention other platforms or prices** in iOS creatives (2.3.14), and don't use competitors' names as keywords.
- **Device frames that hide the UI.** Big frames shrink the actual screen; test at thumbnail size.
- **Translating screenshots word-for-word.** Captions need cultural adaptation and shorter text in German/French.
- **Changing everything at once.** You won't know what helped.

## Checklist
- [ ] Name, subtitle, keywords: no duplicated words; byte count checked.
- [ ] First three screenshots tell the promise, outcome and differentiator.
- [ ] Screenshots flattened, correct sizes, no prices, no other platforms.
- [ ] iPad set if the app runs on iPad; plan iPhone Duo for 2027.
- [ ] Icon tested at small size; dark/tinted (iOS) and monochrome (Android) variants.
- [ ] Description covers subscription terms and links.
- [ ] Review prompt after a success moment.
- [ ] Ranking check booked for 2–4 weeks after launch.
- [ ] Companion apps: requirement for the desktop app stated in the first lines.
- [ ] No third-party trademarks (GPU vendors, games) in name, keywords or screenshots.

## FAQ

**Does the iOS description affect search ranking?**
No; Apple indexes the name, subtitle, keyword field and some in-app purchase names. Google Play does index the full description, so write keywords in naturally there.

**Can I put "free" or a price in my screenshots?**
Not on iOS: guideline 2.3.14 (2026-10) rejects prices and discounts in creative assets. Keep pricing in the description and paywall.

**How many screenshots should I make?**
At least 5 per required size, with the first 3 doing the selling. You can upload up to 10 per size on iOS and 8 phone screenshots on Play.

**Should I use a competitor's name as a keyword?**
No. It's a common rejection reason on iOS and a trademark risk everywhere.

**When should I run A/B tests on the listing?**
Only when you have enough traffic to detect a 5–8% lift, usually thousands of page views per variant. Below that, fix obvious problems by judgement.

**Do I need iPhone Duo screenshots now?**
Not yet; they become required from 2027-04 for apps built with the iOS 27.1 SDK or later. Plan them into your template.

**How do I ask for reviews without breaking rules?**
Use only the system prompt (`requestReview` / Play In-App Review API) after a success moment; never filter unhappy users to a different flow.

**How often should I change keywords?**
Review 2–4 weeks after launch, then every few releases. Change one field at a time so you know what moved rankings.

**Should screenshots look like the "sleek" reference apps?**
Borrow the composition (one idea per frame, generous margins, real UI large on the canvas) from [[Sleek Mobile App UI References]], but the screens themselves must be your actual UI.

**Do custom product pages need their own deep links?**
Yes, if an ad sends users to a page about one feature, the app should open on that feature after install where possible (deferred deep link via your attribution or link provider). See [[Push Notifications and Deep Links]].

**Do games and utilities need different listings?**
Yes. Games sell feel, so the video and screenshot 1 matter most. Utilities sell outcomes, so keyword coverage and clear benefit captions matter most.

**How do I keep screenshots in sync with UI changes?**
Automate raw capture with Maestro or fastlane and re-run it in the release pipeline whenever the main screens change.

## Unverified / changes fast
- App preview count and length limits; PPO treatment limit.
- Liquid Glass icon variant requirements for iOS 27.
- Extra indexed localisations per storefront.
- Apple Search Ads' current product name (reportedly renamed "Apple Ads" in 2025).
- iOS review-prompt frequency cap (3 per 365 days, general knowledge).
- `simctl status_bar` and Android demo-mode commands can change between OS versions.
- Play screenshot pixel and ratio limits, adaptive-icon safe zone, and YouTube preview rules are general knowledge, not re-checked 2026-12-01.
- Accessibility Nutrition Labels and the new age-rating content descriptors (deadline reported as 2027-01-12) were seen only in news summaries on 2026-12-01.

## Real-world references
- [[Platform Policies and Guidelines Directory]] — App Review Guidelines and Play policy pages in one place.
- [[Official Documentation Directory]] — App Store Connect and Play Console help.
- [[Screen Blueprints - Common App and Web Screens]] — screen layouts worth showing in screenshots.
- Apple screenshot specifications: https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications
- Apple Product Page Optimization: https://developer.apple.com/app-store/product-page-optimization/
- Google Play store listing experiments: https://support.google.com/googleplay/android-developer/answer/6227309
- Google Play In-App Review API: https://developer.android.com/guide/playcore/in-app-review

## Sources
- https://developer.apple.com/app-store/review/guidelines/ — 2.3.7, 2.3.14 (checked 2026-11)
- https://developer.apple.com/help/app-store-connect/reference/app-information/app-information — name/subtitle limits (2026-11)
- https://developer.apple.com/help/app-store-connect/reference/app-information/platform-version-information — keyword/promo/description limits (2026-11)
- https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications — sizes incl. iPhone Duo (2026-11)
- https://support.google.com/googleplay/android-developer/answer/9859152?hl=en — Play listing limits (2026-11)
- https://www.appfollow.io/blog/app-screenshots-guide-for-app-store-optimization/ (vendor, 2026-11)
- https://www.apptweak.com/en/aso-blog/how-to-optimize-your-app-screenshots (vendor, 2026-11)
- https://www.apptweak.com/en/aso-blog/app-store-optimization-aso-checklist-for-ios (vendor, 2026-11)
- https://www.apptweak.com/en/aso-blog/app-store-product-page-optimization (vendor, 2026-11)
- https://dev.to/asoplaybook/app-store-subtitle-examples-stop-repeating-your-app-name-3df2 (2026-11)
- https://appfigures.com/resources/videos/how-to-make-app-store-screenshots-that-rank-and-convert (2026-11)
- https://appfigures.com/resources/guides/your-first-1000-users (2026-11)
- https://ppc.land/apples-rule-2-3-14-bans-discount-prices-in-app-store-creative-assets/ (2026-11)
- https://developer.apple.com/forums/thread/800398 (2026-11)
- https://developer.apple.com/forums/thread/804729 (2026-11)

- https://www.macobserver.com/news/apple-app-review-guidelines-2026-changes-explained/ — 2026 guideline revisions, age-rating descriptors (news summary, 2026-12-01)
- https://docs.maestro.dev/ — `takeScreenshot` command (general knowledge, 2026-12-01)

## Related
- [[Sleek Mobile App UI References]] · [[Mobile App UI References]] · [[Mobile Game UI References]] · [[Game Feel and Juice]] · [[Mobile Testing in Depth]]
- [[Shipping to the App Stores]] · [[Indie Dev Playbook]] · [[Monetisation and Payments]] · [[Mobile Accessibility and Localisation for Expo and Flutter]] · [[Retention Onboarding and Push]] · [[App Dev Tools & Store Assets]] · [[Marketing a PC Utility]] · [[Customer Support and Refunds Playbook]] · [[App Development MOC]]
