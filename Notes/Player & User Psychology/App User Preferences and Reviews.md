---
created: 2026-11-27
updated: 2026-12-01
tags: [psychology, apps, reviews]
source: claude-chat
cssclasses: [sec-psych]
type: reference
summary: "What makes users leave 1-star vs 5-star reviews for apps, games and desktop utilities in 2026 (stability, hidden costs, privacy, ads, broken promises), what they expect (speed, honest pricing, quick value, privacy), how and when to ask for ratings on iOS, Android, Windows and Roblox, and what desktop, gaming-tool, security-app, Discord and mobile users specifically care about."
use-when: ["planning how to get good reviews", "deciding when to show a rating prompt", "responding to bad reviews", "choosing subscription vs one-time pricing for user goodwill", "checking what users of a desktop utility, security app or Discord bot hate"]
stack: [ios, android, windows, csharp, roblox, web]
level: beginner
verified: 2026-11-28
---

# App User Preferences and Reviews

> [!summary] TL;DR
> - **Stability is the number one review lever.** The most frequent complaints are bugs, crashes and missing features; the most *damaging* are **privacy/ethics issues and hidden costs** (Khalid et al.).
> - **Broken promises** hurt most: ads added after an update, features moved behind a paywall, surprise subscriptions.
> - Ask for a rating **after a success moment**, never after an error, using the platform's native prompt (iOS and Android limit how often it shows).
> - Deliver value **before** asking for anything: permissions, sign-up, payment or rating.
> - Subscription users are price-sensitive and rotate. RevenueCat 2026: hard-paywall trial-to-paid 10.7% vs freemium 2.1%; annual retention ~27–28%; AI apps churn faster.
> - Desktop utility users hate **bloat, background CPU, forced accounts, telemetry they didn't agree to and nag screens**. Gaming-utility users also fear **anti-cheat bans and FPS loss**. Password-manager users judge on **trust**.

## Use this note when

- You are about to launch and want reviews to start well.
- You are deciding pricing or ads and want to avoid a ratings crash.
- Reviews are bad and you need to know what to fix first.
- **Read instead:** store listing and keywords → [[App Store Optimisation]]; support playbook → [[Customer Support and Refunds Playbook]]; feedback loops → [[User Feedback Loops and Building in Public]]; pricing → [[Pricing Models for Desktop Utilities]].

## The psychology of reviews

- **Negativity bias**: people are more motivated to write when something goes wrong. Online ratings tend to be **J-shaped** (many 5s, some 1s, few in between), because mostly very happy or very angry people bother (Hu, Pavlou & Zhang 2009).
- **Expectation gap**: a review is satisfaction minus expectation. Over-promising in screenshots or ads creates 1-stars even for a decent app.
- **Peak-end**: users rate based on the most intense moment and the latest one. A crash during the review prompt is the worst case.
- **Reciprocity**: a helpful reply from the developer often turns a 1-star into an update; people want to be heard.
- **Social proof**: ratings drive installs, so early reviews matter disproportionately.

## What drives 1-star reviews

**Academic evidence (most reliable):**
- Khalid et al. (IEEE Software), 6,390 low-rated iOS reviews across 20 free apps: the most *frequent* complaints were **functional errors, feature requests and crashes**. The most *damaging* to rating were **privacy/ethics issues and hidden costs**.
- Large-scale in-app ad study: nearly half of 1–3 star reviews in the sample talked about **ad volume and frequency** (32 apps, so narrow).

**Vendor analyses (less rigorous, unverified methods):**
- Crashes/freezes ~23% and subscription/pricing ~14% of 1-star complaints in one analysis.
- Complaints cluster after updates that add ads, move features behind a paywall, or start an unexpected subscription. **Broken promises** hurt most.
- A Shopify-app review study found poor *support* was the main complaint, more than missing features.

## What drives 5-star reviews (inferred from the inverse plus best practice)

- It works, fast, every time (stability first)
- Core value delivered quickly, free to try
- Fair, clearly explained pricing. No surprise charges
- Responsive developer replies to reviews and bug fixes shipped
- Ask for a rating **after a success moment** (level cleared, task done), never after an error
- Small delights that show care ([[Delight and Polish Details]])

## What specific user groups care about

| Group | Loves | Hates |
|---|---|---|
| Desktop utility users | Tiny, fast, portable or clean installer, one-time price, keyboard shortcuts, dark mode | Bloat, background CPU/RAM, forced account, telemetry by default, nag screens, auto-start without asking, bundled offers |
| Gaming utility users (overlays, FPS, audio and display tools) | Per-game automation, zero FPS cost, works with anti-cheat, hotkeys | Anything that triggers anti-cheat ([[Anti-Cheat Compatibility Checklist]]), overlays that stutter, "placebo" tweaks ([[Performance Tweaks - Real vs Placebo]]) |
| Security app users (password managers, 2FA apps, encryptors) | Trust signals (audits, open formats, clear security model), fast autofill or code entry, easy import/export | Breaches and vague disclosure, price hikes on a tool they depend on, lock-in ([[Password Manager Teardowns]]) |
| Mobile habit and fitness app users | Quick check-in, widgets, streaks that forgive a missed day, data export | Paywalled history, guilt-trip notifications, lost data after an update |
| Discord server admins (bot users) | Minimal permissions, reliable uptime, clear logs, free core moderation | Bots that go offline, surprise premium paywalls on existing features, permission creep |
| Mobile gamers | Fair F2P, optional ads, regular updates | Forced ads, pay-to-win, fake ads, energy walls |
| Roblox players | Updates, codes, fair odds, friends | Pay-to-win, scams, broken saves, laggy servers |
| Subscription app users | Clear value each month, easy cancel | Surprise renewals, price hikes, trials that auto-charge without reminder |

## Onboarding expectations

- Commonly cited: ~25% of users open an app only once (Localytics; older figure, likely changed).
- Users expect to reach value in under a minute or two. Long flows are only fine if each screen personalises or shows value. Adapty's State of Onboarding 2026 even reports that its longest flows earned more per open (methodology not visible).
- Adapty's subscriptions report: ~44.5% of purchases happen on Day 0. The onboarding paywall is the main conversion moment.
- Ask for notifications/tracking **in context** with a pre-prompt explaining the benefit. See [[First-Time User Experience]].

## Speed and performance

- Slow loads, freezes and battery drain are repeatedly named as top uninstall/1-star drivers (vendor data).
- Treat cold-start time, crash-free rate and frame rate as product features. See [[Engagement Metrics and Benchmarks]] and [[Performance and App Size]].
- For tray utilities: idle CPU near 0% and low RAM are features users check in Task Manager and mention in reviews.

## Privacy

- Apple ATT opt-in (Adjust, Q2 2025): ~**35%** average among users shown the prompt. Gaming is higher (~38–39%), with sports ~50% and hypercasual ~43%.
- AppsFlyer reports ~50% globally (different definition, so not directly comparable).
- Privacy complaints have an outsized effect on ratings (Khalid et al.). Collect only what you need and say why.
- Kids' apps/games: COPPA-style rules apply. Epic paid a $275M COPPA penalty. See [[Dark Patterns and Ethical Monetization]] and [[GDPR and Data Protection for Small Apps]].
- Desktop: make telemetry opt-in (or at least clearly opt-out at first run) and list exactly what is sent.

## Subscription fatigue

- Deloitte Digital Media Trends 2025–2026: ~60% of US consumers say they would cancel their favourite streaming service over a $5/month increase, and ~75% are frustrated by price hikes. People "rotate" subscriptions. Ad-supported tiers are growing (68% of SVOD homes also have an AVOD service).
- RevenueCat SOSA 2026 (115k+ apps, $16B+ revenue):
  - Hard paywall: median Day-35 trial-to-paid **10.7%** vs freemium **2.1%**. 1-year retention of yearly subscribers is similar (27% vs 28%).
  - Trials of 17+ days: 42.5% median conversion vs 25.5% for ≤4-day trials. RevenueCat warns this does not prove longer is better.
  - Lower-priced apps retain better (36% vs 23% median).
  - AI apps churn faster (annual retention 21.1% vs 30.7% non-AI).
- Implications: offer annual plans and honest trials, send a trial-ending reminder, make cancelling easy, and consider a cheap tier or an ad-supported tier. For desktop utilities, a **one-time licence** (optionally with paid major upgrades) often earns more goodwill than a subscription ([[Pricing Models for Desktop Utilities]]).
- Legal backdrop: easy cancel and renewal reminders are being written into law (US ROSCA enforcement, state laws, EU DFA proposal). See [[Dark Patterns and the Law - Regulation Tracker]].

## How and when to ask for ratings

| Platform | API | Limits |
|---|---|---|
| iOS / iPadOS | `SKStoreReviewController` / SwiftUI `requestReview` | System shows the prompt at most 3 times in 365 days per user; it may not show at all |
| Android | Google Play In-App Review API (`ReviewManager`) | Quota-limited by Google; no guarantee it shows; don't call from a button |
| Windows (Microsoft Store) | `StoreContext.RequestRateAndReviewAppAsync()` | Shows the Store's rating dialog in-app |
| Roblox | No rating API; players vote thumbs up/down and favourite from the game page | Can remind politely in-game; never reward votes (against Roblox rules, **verify current wording**) |
| Web/SaaS | Your own prompt linking to G2, Trustpilot, Product Hunt | Ask happy users only, e.g. after NPS 9–10 |

**Good moments:** after the 3rd successful use, after a level clear, after a profile auto-applied 10 times, after export succeeded. **Bad moments:** first launch, after an error, during a task, right after a price change.

### Code: rating prompt on Windows (C#)

Not compiled. For a packaged WinUI 3 / WPF app distributed through the Microsoft Store. In desktop (non-UWP) apps you must initialise the `StoreContext` with the window handle.

```csharp
using Windows.Services.Store;
using WinRT.Interop;

public sealed class RatingPrompter
{
    private const int SuccessesBeforeAsk = 3;

    public async Task MaybeAskAsync(int successfulUses, bool alreadyAsked, IntPtr hwnd)
    {
        if (alreadyAsked || successfulUses < SuccessesBeforeAsk) return;

        var context = StoreContext.GetDefault();
        InitializeWithWindow.Initialize(context, hwnd); // required outside UWP
        StoreRateAndReviewResult result = await context.RequestRateAndReviewAppAsync();

        // Save that we asked, whatever the result, so we never nag
        Settings.RatingPromptShown = true;
        if (result.Status == StoreRateAndReviewStatus.Error)
            Log.Warn($"Rate prompt failed: {result.ExtendedError}");
    }
}
```

`Settings` and `Log` are your app's own services ([[Notifications Settings Logging and System Integration]]).

## Responding to reviews

- Reply to every 1–2 star review within a few days: thank, acknowledge, give a fix or workaround, invite them to support. Users can update their rating.
- Ship the fix and mention it in release notes ([[Versioning, Changelogs and Release Notes]]).
- Tag reviews by theme weekly (crash, price, ads, feature, privacy, support) and fix the biggest theme first.
- Google has said replying to reviews is associated with rating increases (**exact figure unverified**).

## Measuring

- Average rating **of the last 30–90 days** (stores weight recent ratings), not lifetime.
- Review theme counts per week.
- Rating prompt shown → rating given (where the platform reports it).
- Support tickets per 1,000 active users.
- Refund rate after price changes.

## Research on replies and recovery

- **Developer replies change ratings.** Hassan, Tantithamthavorn, Bezemer and Hassan, "Studying the dialogue between users and developers of free apps in the Google Play Store", *Empirical Software Engineering* (2018), found that users were far more likely to raise their rating after a developer reply than without one (the paper reports a several-fold increase in the chance of a rating change; **exact multiplier from knowledge, unverified**). Replies that asked for details or gave a fix worked better than generic thanks.
- **Service recovery paradox.** McCollough and Bharadwaj (1992) proposed that customers whose problem is fixed well can end up happier than those who never had a problem. A meta-analysis (de Matos, Henrique and Rossi, *Journal of Service Research*, 2007) found the effect on **satisfaction** but not reliably on **repurchase or loyalty**. Fix fast, but don't plan on bugs as a loyalty strategy.
- **Review volume matters as much as stars.** Experiments on purchase decisions (for example, Watson, Ghosh and Trusov, *Journal of Marketing*, 2018, from knowledge) show that people weigh the number of reviews as well as the average; a 4.6 from 12 reviews is trusted less than a 4.4 from 900.
- **Recency.** Apple lets developers reset the summary rating on a new version, and Google Play weights recent ratings (from knowledge). An old bad patch can be recovered from; a current one can't be hidden.

## Fake reviews and review gating: the law in 2026

| Rule | Where | What it bans | Status |
|---|---|---|---|
| FTC Trade Regulation Rule on Consumer Reviews and Testimonials (16 CFR Part 465) | US | Buying or selling fake reviews, AI-generated fake reviews, insider reviews without disclosure, review suppression (threats, intimidation), fake social-media indicators | Final rule August 2024, in effect from October 2024 (from knowledge); penalties per violation |
| Digital Markets, Competition and Consumers Act 2024, Schedule 20 | UK | Fake reviews, incentivised reviews without disclosure, concealing negative reviews, presenting reviews misleadingly | In force since **2025-04-06**; the CMA can fine directly, up to 10% of global turnover |
| Unfair Commercial Practices Directive (as amended by the Omnibus Directive) | EU | Claiming reviews are from real users without checking; fake reviews | In force since 2022 |
| Apple App Review Guidelines 5.6.1 | iOS | Custom review prompts; manipulating ratings | Use the system API (from knowledge) |
| Google Play policy | Android | Incentivised ratings, review gating | Ongoing (from knowledge) |
| Roblox | Roblox | Rewarding thumbs-up or favourites | **Verify current wording** |

**Review gating** (asking "Do you love us?" and sending only "Yes" users to the store) is treated as concealing negative reviews under the UK DMCC rules and as review suppression risk under the FTC rule. Don't do it, even on your own website testimonial page.

## Worked example

**A review plan for an example clipboard-history tray app on the Microsoft Store, from launch to 90 days.** (A mobile app follows the same plan with the iOS and Android APIs in the table above.)

**Goal:** 50 ratings averaging 4.5+ in 90 days, with no prompt ever shown after an error.

**1. When to ask (state machine stored in settings):**

| Condition | Value |
|---|---|
| Successful pastes from history since install | ≥ 10 |
| Days since install | ≥ 3 |
| Errors in the last 24 h (clipboard access failed, crash recovered) | 0 |
| App version already prompted | No |
| User currently in a full-screen app or game | No (wait until it exits) |

When all are true, call `RequestRateAndReviewAppAsync()` from the C# sample above, once, a few seconds after a paste from history completes and the palette has closed. That's a calm success moment.

**2. What to log (opt-in telemetry, counts only):**

| Event | Property |
|---|---|
| `rate_prompt_eligible` | version |
| `rate_prompt_shown` | version, successes count bucket |
| `rate_prompt_result` | Succeeded / Canceled / Error (Store result status) |
| `review_theme_tagged` | crash / price / privacy / feature / support (tagged by hand weekly) |

**3. Weekly review triage (15 minutes every Monday):**
- Export Store reviews from Partner Center. Tag each 1–3 star review with one theme.
- Reply to every 1–2 star review within 72 hours: one line of thanks, the cause if known, the fix version or workaround, a support email.
- If "privacy" appears twice in a week ("it saved my password"), it jumps the queue; a privacy scare spreads fast and should lead to a fix plus a clear changelog line ([[Secure Clipboard and Auto-Clear]]).

**4. Expected numbers (to test, not benchmarks):** if 40% of installs reach 10 pastes from history and the Store shows the dialog to most of them, and 10–20% of those rate, 1,000 installs give roughly 40–80 ratings.

**5. What we will not do:** no "Rate us 5 stars for a free Pro week", no review gate, no prompt on first launch, no prompt after the price page.

## What great looks like (review and preference acceptance checklist)

| # | Check | Pass condition |
|---|---|---|
| 1 | Prompt timing | Rating prompt only after N successes (N ≥ 3), never in session 1, never within 24 h of an error, at most once per version |
| 2 | Native API only | iOS `requestReview`, Android In-App Review, Windows `RequestRateAndReviewAppAsync`; no custom star widgets that pre-filter |
| 3 | No gating | Every user who sees a review ask sees the same path to the public store |
| 4 | Reply SLA | Every 1–2 star review gets a useful reply within 72 hours |
| 5 | Theme tracking | Reviews tagged weekly into a fixed taxonomy; top theme becomes next week's fix |
| 6 | Promise log | A written list of what the store page and changelog promise; every update checked against it |
| 7 | Price-change plan | Existing users grandfathered or given 30+ days' notice before any price rise |
| 8 | Privacy statement | A one-screen list of what data is collected and why, linked from settings |

## Code: native rating prompts on iOS and Android

Not run — check before use.

```swift
// SwiftUI (iOS 16+): ask after a success moment, at most once per app version.
import SwiftUI
import StoreKit

struct TaskDoneView: View {
    @Environment(\.requestReview) private var requestReview
    @AppStorage("successCount") private var successCount = 0
    @AppStorage("lastPromptVersion") private var lastPromptVersion = ""
    @AppStorage("lastErrorAt") private var lastErrorAt: Double = 0

    var body: some View {
        Text("Done!")
            .task {
                successCount += 1
                let version = Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? ""
                let noRecentError = Date().timeIntervalSince1970 - lastErrorAt > 86_400
                if successCount >= 3, lastPromptVersion != version, noRecentError {
                    try? await Task.sleep(for: .seconds(2)) // let the success moment land first
                    requestReview()
                    lastPromptVersion = version
                }
            }
    }
}
```

```kotlin
// Android (Play In-App Review, com.google.android.play:review-ktx). Call from a calm moment, never from a button.
import android.app.Activity
import com.google.android.play.core.review.ReviewManagerFactory

fun maybeAskForReview(activity: Activity, prefs: android.content.SharedPreferences) {
    val successes = prefs.getInt("successes", 0)
    val askedVersion = prefs.getLong("askedVersion", -1)
    val currentVersion = activity.packageManager
        .getPackageInfo(activity.packageName, 0).longVersionCode
    if (successes < 3 || askedVersion == currentVersion) return

    val manager = ReviewManagerFactory.create(activity)
    manager.requestReviewFlow().addOnCompleteListener { request ->
        if (request.isSuccessful) {
            manager.launchReviewFlow(activity, request.result).addOnCompleteListener {
                // The API never tells you whether a review was left. Just record that you asked.
                prefs.edit().putLong("askedVersion", currentVersion).apply()
            }
        }
    }
}
```

## Code: tagging reviews into themes (Python)

A keyword tagger is crude but gets a weekly theme count in minutes. Check a sample by hand; refine keywords monthly.

```python
# tag_reviews.py — Not run — check before use. Input: CSV with columns rating,text
import csv, sys
from collections import Counter

THEMES = {
    "crash":   ["crash", "freez", "close itself", "won't open", "black screen", "bug"],
    "price":   ["price", "expensive", "subscription", "charged", "refund", "paywall", "trial"],
    "ads":     ["ad ", "ads", "advert", "commercial"],
    "privacy": ["privacy", "permission", "track", "data", "telemetry", "spy"],
    "perf":    ["slow", "lag", "battery", "cpu", "ram", "fps"],
    "support": ["support", "no reply", "email", "contact"],
    "feature": ["please add", "wish", "missing", "would be nice", "feature"],
}

def tag(text: str) -> list[str]:
    t = text.lower()
    return [name for name, words in THEMES.items() if any(w in t for w in words)] or ["other"]

counts = Counter()
with open(sys.argv[1], newline="", encoding="utf-8") as f:
    for row in csv.DictReader(f):
        if int(row["rating"]) <= 3:
            counts.update(tag(row["text"]))

for theme, n in counts.most_common():
    print(f"{theme:8} {n}")
```

## Asking users what they prefer (without fooling yourself)

| Method | Good for | Watch out for |
|---|---|---|
| **Kano survey** (Kano et al., 1984): ask how users feel if a feature is present and if it is absent | Sorting features into must-be, performance, delighters, indifferent | Needs 30+ answers per segment; delighters become must-bes over time |
| **NPS** ("How likely to recommend, 0–10") | Tracking a trend; finding happy users to ask for reviews | Weak predictor of growth on its own (contested in research); never use it to gate who sees the store link |
| **CSAT after a task** ("Did this do what you needed?") | Task success; pinpointing broken flows | Ask rarely (max once a week per user) |
| **Feature voting board** | Prioritising a backlog with a community (Discord servers do this well) | Loud minority; weight votes by active users |
| **Exit survey** on cancel or uninstall | Learning why people leave | One optional question; never block the exit |
| **Five-second test** on a store page | Checking the store page sets the right expectation | Small samples; directional only |

Rule: what users **say** they want predicts less than what they **do**. Use surveys to find hypotheses, then test with behaviour.

## Second worked example: reviews and reputation for a Discord bot

Discord's App Directory has no star ratings, so reputation lives on bot lists (top.gg and similar), in the support server, and in server owners' word of mouth.

1. **Where reviews happen:** bot-list pages, the support server's #feedback channel, and a `/feedback` command that opens a modal (one 1–5 rating + one optional text field).
2. **When to ask:** after the server's bot has run 50 successful actions and at least 7 days have passed, post one ephemeral message to the admin who installed it: "Glad it's working. If you have a minute, a review on [bot list] helps other servers find us." Once per server, ever.
3. **No vote bribes for reviews.** Bot lists have their own rules on vote rewards (some allow small in-bot rewards for **votes**, which are separate from written reviews); read each list's current terms and never reward a positive written review.
4. **Replies:** reply to every negative bot-list review with the cause and the fix version; link the changelog channel.
5. **Themes to tag:** offline/uptime, permissions ("why does it need Administrator?"), premium paywall moves, spam/DMs, missing feature. Permission complaints are fixed by asking for least privilege ([[Discord Bot Security, Permissions and Abuse Prevention]]).
6. **Broken-promise rule:** never move an existing free feature behind premium. Add new premium features instead; announce changes 30 days ahead in the support server.
7. **Measure:** feedback modal average (target 4.3+), negative-review themes per month, kick rate after each release ([[Engagement Metrics and Benchmarks]]).

## Common AI mistakes with reviews and preferences

- **Generating a "Do you like the app?" pre-prompt** that routes only happy users to the store. That is review gating; it breaks store rules and UK/US law.
- **Calling the review API from a button.** Android and iOS may show nothing; use a natural moment.
- **Assuming the API reports whether a review was left.** Neither iOS nor Android tells you.
- **Writing reward-for-review flows** ("Rate us for 100 gems"). Banned by stores and by the FTC and DMCC review rules.
- **Treating NPS as a growth forecast.** Use it as one signal among behaviour metrics.
- **Ignoring support quality.** Many low reviews are support failures, not product failures.

## Pitfalls

- **Prompting on first launch.** Fix: after N successes only.
- **Custom "Do you love us? Yes/No" gates that send only happy users to the store.** Fix: Apple and Google discourage or forbid review gating; use the native prompt for everyone at a good moment.
- **Silently adding ads or paywalls in an update.** Fix: announce, grandfather existing users, keep promises.
- **Ignoring support.** Fix: fast human replies; support quality drives ratings as much as features.
- **Telemetry by default in a privacy-sensitive tool.** Fix: opt-in and transparent.

## Checklist

- [ ] Crash-free rate and cold start measured before launch
- [ ] Rating prompt only after success moments, max once per version
- [ ] Clear pricing page; trial reminders; easy cancel
- [ ] Privacy: minimum data, opt-in telemetry, plain-language explanation
- [ ] Reply process for low reviews
- [ ] No surprise ads or paywall moves in updates
- [ ] No review gating, no incentivised ratings, no fake or staff reviews without disclosure

## FAQ

**What's the single biggest thing I can do for my rating?**
Ship a stable build. Crashes and functional errors are the most frequent complaints, and a crash during a key moment wipes out goodwill.

**Can I offer a reward for a review?**
No. Incentivised reviews without disclosure are banned under the UK DMCC Act (since 2025-04-06) and the FTC review rule, and stores forbid them. On Roblox, don't reward thumbs-up votes.

**Should I reply to every bad review?**
Reply to every 1–2 star review with something useful: cause, fix or workaround, support contact. Research on Google Play found replies make rating changes much more likely.

**How soon after install should I ask?**
After several successes, usually days, not minutes. For the clipboard tool: 10 pastes from history over 3+ days with no errors; for a habit app, a 7-day streak.

**Do subscriptions hurt reviews?**
Surprise renewals and price hikes do. Honest trials with a reminder, easy cancel and grandfathering existing users keep reviews calm. Desktop users often prefer a one-time licence ([[Pricing Models for Desktop Utilities]]).

**What do security-app users (password managers, 2FA apps) judge first?**
Trust: a clear security model, audits, export, and how breaches are disclosed. See [[Password Manager Teardowns]] and [[Postmortems - Security Breaches in Password Managers and Auth]].

**My app isn't in a store. How do I get reviews?**
Ask happy users (for example after an NPS of 9–10) to post on a neutral site you don't control, and show real testimonials with permission. Never filter out negative ones.

**Is telemetry worth the review risk?**
For privacy-sensitive tools, make it opt-in and show exactly what's sent. Telemetry found by users in a firewall log turns into 1-star reviews.

**How do I get reviews for a Discord bot?**
Ask the installing admin once, after the bot has clearly worked (for example 50 successful actions over 7 days), and point to a bot list. Never reward positive reviews, and reply to the negative ones with fixes.

**Should I run a Kano survey or just ask what features people want?**
Kano gives you categories (must-be vs delighter) rather than a wish list, which is more useful for planning. Ask 30+ active users per segment, and confirm with behaviour before building.

## Unverified / changes fast

- Bot-list rules on vote rewards differ by list and change; read each list's current terms.
- Swift and Kotlin samples follow the documented APIs as known on 2026-12-01 but were not compiled.
- Vendor complaint-share figures and the Localytics "25% open once" figure are old or method-unclear.
- Store rating API limits and review policies change; re-check Apple, Google and Microsoft docs.
- Roblox wording on rewarding votes not re-checked.
- Hassan et al. (2018) multiplier, Watson et al. (2018) and FTC review rule dates are from knowledge.
- The worked example's rating yield is a rough estimate.

## Real-world references

- [[Platform Policies and Guidelines Directory]]: Microsoft Store, Apple, Google Play and the UK CMA top rules (including fake reviews under the DMCC Act).
- [[Indie Desktop App Case Studies]] and [[Paid Utility Teardowns]]: how small utilities earned their reviews.
- [[Customer Support and Refunds Playbook]]: the support side of review recovery.
- Khalid, H. et al. (2015), "What Do Mobile App Users Complain About?", *IEEE Software* 32(3): https://www.swag.uwaterloo.ca/www/assets/other/papers/khalid-ieeesw-2014.pdf
- FTC, Consumer Reviews and Testimonials rule: https://www.ftc.gov/legal-library/browse/rules/rule-use-consumer-reviews-testimonials (URL from knowledge)
- CMA guidance on fake reviews under the DMCC Act: https://www.gov.uk/government/publications/unfair-commercial-practices-cma207
- Microsoft Learn, request ratings and reviews: https://learn.microsoft.com/windows/uwp/monetize/request-ratings-and-reviews

## Sources

- https://www.swag.uwaterloo.ca/www/assets/other/papers/khalid-ieeesw-2014.pdf (Khalid et al.)
- https://ar5iv.arxiv.org/html/2008.12112 (in-app ads and reviews)
- https://unstar.app/de/blog/top-reasons-users-leave-negative-reviews
- https://www.enterpret.com/guides/the-6-types-of-complaints-that-drive-low-app-store-ratings
- https://community.shopify.com/t/i-read-483-one-star-and-two-star-reviews-across-126-apps-support-is-the-complaint-not-features/667666
- https://uplandsoftware.com/localytics/?p=1576
- https://adapty.io/state-of-onboarding/report/
- https://adapty.io/blog/mobile-app-monetization-2026/
- https://www.adjust.com/blog/att-opt-in-rates-2025
- https://www.appsflyer.com/company/newsroom/pr/post-att-growth/
- https://www.deloitte.com/us/en/insights/industry/technology/digital-media-trends-consumption-habits-survey/digital-media-monitor-dashboard.html
- https://www.tvtechnology.com/platform/streaming/deloitte-streaming-churn-rises-73-percent-of-subs-are-frustrated-with-svod-price-hikes
- https://www.revenuecat.com/state-of-subscription-apps-2026/
- https://revenuecat.com/blog/growth/subscription-app-trends-benchmarks-2026
- https://www.revenuecat.com/blog/growth/free-trial-length
- https://developer.apple.com/documentation/storekit/requesting-app-store-reviews (iOS limits; from knowledge, not re-checked)
- https://developer.android.com/guide/playcore/in-app-review (Android quota; from knowledge, not re-checked)
- https://learn.microsoft.com/windows/uwp/monetize/request-ratings-and-reviews (Windows API; from knowledge, not re-checked)
- Hu, Pavlou & Zhang (2009), J-shaped review distribution, *Communications of the ACM* (from knowledge)
- Kano, N. et al. (1984), "Attractive quality and must-be quality", *Journal of the Japanese Society for Quality Control* 14(2) (from knowledge)
- https://developer.apple.com/documentation/storekit/requestreviewaction (SwiftUI `requestReview`; from knowledge)

## Related

- [[Player & User Psychology MOC]]
- [[First-Time User Experience]] · [[Engagement Metrics and Benchmarks]] · [[Dark Patterns and Ethical Monetization]]
- [[App Store Optimisation]] · [[Customer Support and Refunds Playbook]] · [[Pricing Models for Desktop Utilities]]
- [[Password Manager Teardowns]] · [[Anti-Cheat Compatibility Checklist]] · [[Paid Utility Teardowns]]
- [[Discord Bot Teardowns - What the Top Bots Do Right]] · [[Discord Bot Security, Permissions and Abuse Prevention]]
