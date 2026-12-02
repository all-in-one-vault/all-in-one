---
created: 2026-11-27
updated: 2026-12-01
tags: [app-dev, shipping]
source: claude-chat
cssclasses: [sec-appdev]
type: checklist
summary: "Apple App Review and Google Play policy changes from 2025-11 to 2026-11, login and account-deletion rules, privacy manifests, beta testing, phased and staged rollouts, step-by-step first-release checklists for iOS and Play, a reviewer-notes template and common rejection fixes."
use-when: ["preparing a first iOS or Google Play release", "checking which 2026 policy changes affect an app", "writing App Review notes or answering a rejection", "planning TestFlight and Play closed testing", "setting up phased or staged rollouts"]
stack: [ios, android, app-store-connect, google-play-console, eas, fastlane]
level: intermediate
verified: 2026-11-28
---

# Shipping to the App Stores

> [!summary] TL;DR
> - **Apple 2026 crackdowns:** 4.3(b) rejects undifferentiated clones (flashlights, wallpapers, simple timers, fortune telling); **2.5.19** bans hidden or dormant features; **2.3.14** bans prices and discounts in screenshots; **5.1.2(i)** requires consent before sending personal data to third-party AI.
> - **Both stores require in-app account deletion**; Google Play also wants a **web** deletion link in the Data safety form.
> - **Google Play:** target **API 36** for new apps and updates from **2026-08-31**; **Play Billing Library 8+** for updates; new personal accounts need **12 testers × 14 continuous days** in a closed test (plan about 3 weeks).
> - **Release safely:** TestFlight internal → external → App Review → **phased release** (iOS, 7 days); Play internal → closed → production with a **staged rollout**.
> - Check developer.apple.com/news and the Play Console policy inbox before every release: rules changed several times in 2026.

## Use this note when
- You are about to submit, or you just got rejected.
- **Read instead:** [[App Store Optimisation]] for listing text and screenshots; [[In-app Purchases and Subscriptions]] for IAP setup; [[Store Fees and Alternative Distribution 2026]] for commissions and EU/Japan distribution; [[Desktop App Release Checklist]] and [[Code Signing and SmartScreen]] for Windows; [[Beta Testing and Manual QA]] for how to run a beta well.

## Release pipeline at a glance

```mermaid
flowchart LR
    Dev[Dev build<br/>simulator/device] --> CI[CI: tests + production build]
    CI --> TF[TestFlight internal<br/>no review]
    CI --> PI[Play internal track]
    TF --> TFX[TestFlight external<br/>Beta App Review]
    PI --> PC[Play closed track<br/>12 testers x 14 days<br/>new personal accounts]
    TFX --> ASR[App Review] --> AS[App Store<br/>phased release]
    PC --> PPR[Production access + review] --> GP[Google Play<br/>staged rollout]
```

## Apple: App Review Guidelines, 2025–2026 changes

**2025-11-13:**
- **1.2.1(a):** creator apps need age-restriction mechanisms.
- **4.1(c):** you can't use another developer's icon, brand or name without permission.
- **4.7:** HTML5/JS mini apps and mini games are in scope.
- **5.1.2(i):** you must disclose and get explicit permission before sharing personal data with third parties, **including third-party AI**.

**2026-02-06:** random and anonymous chat apps fall under the user-generated content rules.

**2026-06-08/09:**
- **4.3(b) spam:** no apps "indistinguishable" from what's widely available. New dating, flashlight, sound-effect, wallpaper, simple-timer and fortune-telling apps are rejected unless meaningfully different.
- Apple may remove existing apps that aren't updated or don't attract customers. It hasn't defined a time window.
- **1.2:** you must have a plan to moderate content.
- **4.5.3:** no using Live Activities to spam, phish or send unsolicited messages.

**2026-10-16:**
- **New 2.3.14:** search and product-page creative assets must relate to the app and suit all audiences. **No specific or discounted prices** and no unverifiable claims in these assets.
- **New 2.5.19:** no hidden, dormant or undocumented features. Obfuscating them risks account termination.
- **3.1.1(a):** external purchase link entitlements rewritten (see [[Store Fees and Alternative Distribution 2026]]).

**Other dates:**
- Updated Developer Program License Agreement terms took effect 2026-10-01.
- New age-rating content descriptors in App Store Connect from 2026-11-16.
- EU: Apple's single business model with the 5% Core Technology Commission (announced 2026-08, reported effective 2026-10-01).
- Japan: MSCA changes announced 2025-12-17 (alternative marketplaces, 10% / 15% / 5% rates).

### Login and account rules (re-checked against the current guidelines)
- **4.8 Login Services:** if a third-party or social login (Google, Facebook…) sets up the user's primary account, you must also offer an equivalent login option that limits data to name and email, lets users hide their email, and doesn't collect interactions for ads without consent. The text no longer names Sign in with Apple, but it's the simplest way to comply. Exemptions include apps that use only your own account system, enterprise/education accounts, government or industry e-ID, and clients for a specific third-party service.
- **5.1.1(v) Account sign-in:**
  - don't force a login if the app has no significant account-based features;
  - if users can create an account, they must be able to **delete it from inside the app**;
  - don't store social-network tokens off the device.
- Apple's account-deletion page adds: delete the whole account and its personal data, not just deactivate; a web flow is fine only if the app links directly to it; revoke Sign in with Apple tokens via the REST API; warn subscribers that Apple billing continues.
- Details and code: [[Backend Services and Auth]].

### Privacy requirements (Apple)
- **App Privacy label** ("nutrition label") in App Store Connect: every data type your app *and its SDKs* collect, whether linked to the user, and whether used for tracking.
- **Privacy manifests** (`PrivacyInfo.xcprivacy`): required since 2024-05 for apps and listed third-party SDKs; declare "required reason" APIs (for example `UserDefaults`, file timestamps, system boot time, disk space). Expo and most SDKs ship manifests; check the merged one in your archive (from general knowledge, **unverified** for 2026 changes).
- **App Tracking Transparency:** required before tracking users across other companies' apps or websites (IDFA, data brokers).
- **Export compliance:** answer the encryption questions; HTTPS-only apps usually qualify for the exemption (`ITSAppUsesNonExemptEncryption = NO`). Apps with custom encryption (file encryptors, password managers, private messengers) may need documentation; check before claiming the exemption.

## Google Play: key requirements

- **Target API level:**
  - From **2026-08-31**, new apps and updates must target **Android 16 (API 36)**.
  - Existing apps must target at least API 35. Apps targeting API 33 or lower are hidden from users on newer Android versions.
  - Google advises starting the migration about 3 months early.
- **Play Billing Library:** version 7 can't publish updates after 2026-08-31 (extension window closed 2026-11-01). Use 8 (deadline 2027-08-31) or 9 (deadline 2028-08-31).
- **New personal developer accounts** (created after 2023-11-13):
  - must run a **closed test with at least 12 opted-in testers for 14 continuous days** before applying for production access;
  - open and internal tests don't count;
  - organisation accounts are exempt, but need a D-U-N-S number;
  - **plan about 3 weeks** for a first launch.
- **Account deletion:** an in-app path **and** a web link for deletion requests, declared in the Data safety form. Enforcement (including removal) has applied since 2024-05-31.
- **Data safety form:** declare collection and sharing for every SDK, encryption in transit, and deletion options. It must match the privacy policy.
- **Android developer verification:**
  - live from **2026-09-30** in Brazil, Indonesia, Singapore and Thailand;
  - global rollout in **2027+**;
  - sideloading remains possible through an "advanced flow" (one source reports a 24-hour lock) and through ADB.
- **Foreground services:** declare each type (`dataSync`, `mediaPlayback`, `connectedDevice`…) with a justification in the Play Console.
- **New fee model:** 10% service fee + 5% Play Billing fee in the US/EEA/UK from 2026-06-30 (see [[Store Fees and Alternative Distribution 2026]]).

## Build toolchain requirements (checked 2026-11-28)

| Store | Requirement | Since | What to do |
|---|---|---|---|
| App Store Connect | Uploads must be built with **Xcode 26 or later** using the iOS 26 / iPadOS 26 / tvOS 26 / visionOS 26 / watchOS 26 SDK | 2026-04-28 | Expo SDK 54+ build images use Xcode 26 by default; older SDKs could opt in. Only the build SDK changed; your app can still support older iOS versions |
| App Store Connect | iOS and iPadOS apps must have a **minimum deployment target of iOS 13 or later** | 2026-09-09 | Check `IPHONEOS_DEPLOYMENT_TARGET`; Expo and Flutter defaults are already far above this |
| Google Play | New apps and updates target **Android 16 (API 36)** | 2026-08-31 | Extension requests allowed distribution until 2026-11-01 |
| Google Play | Existing apps target at least **API 35**, or they become invisible to new users on newer Android versions | 2026-08-31 | Ship at least one update a year |
| Google Play | Wear OS and Android Automotive apps target **API 35**; Android TV and Android XR target **API 34** | 2026-08-31 | See [[Wearables and TV Apps]] |

Some developers reported TestFlight refusing builds with older SDKs slightly before Apple's stated date, so don't wait for the deadline. Apple's next yearly SDK requirement (Xcode 27 / iOS 27 SDK) is expected around April 2027 based on the pattern, not announced (**unverified**).

## Beta testing

| | TestFlight (iOS) | Google Play testing tracks |
|---|---|---|
| Internal | Up to 100 team members, no review, available right after processing | Internal track: up to 100 testers, fast, doesn't count toward the 12-tester rule |
| External | Up to **10,000 testers** per app, via email or public link | Closed track (counts for the new-account rule), then open track |
| Review | First build of each version needs **Beta App Review** | Production review after closed testing |
| Expiry | Builds expire **90 days** after upload | n/a |
| Feedback | Screenshots + comments from the TestFlight app | Private feedback in Play Console; your own form |

**Tools:** `eas submit` pushes builds to TestFlight and to a Play track from the CLI (see the `submit` block in [[Mobile Frameworks]]). Alternatives: **fastlane** (`pilot`, `supply`, `deliver`), Xcode Cloud, or Gradle Play Publisher. Automate uploads with an **App Store Connect API key** and a **Play service account**, both kept in CI secrets only.

**Finding 12 Play testers:** friends and family, your Discord or subreddit community (with mod permission), a waitlist from your landing page, or tester-exchange communities. Testers must stay opted in for the full 14 days; ask them to open the app a few times.

## Step-by-step: first iOS release

1. [ ] Enrol in the Apple Developer Program (individual or organisation). Organisations need a D-U-N-S number.
2. [ ] Accept the Paid Apps agreement and fill in banking and tax in App Store Connect. **Enrol in the Small Business Program** straight away if you expect under $1M/yr (15% commission; see [[Store Fees and Alternative Distribution 2026]]).
3. [ ] Register the bundle ID and capabilities (Sign in with Apple, push, App Groups, iCloud, Associated Domains).
4. [ ] Create the app record: name (2–30 chars), primary language, SKU, bundle ID.
5. [ ] Create in-app purchases/subscriptions and a subscription group. Submit them **with** the first binary.
6. [ ] Upload a build (Xcode Archive, `eas submit`, or Xcode Cloud). Answer export-compliance (encryption) questions.
7. [ ] TestFlight: internal testers first, then an external group (needs Beta App Review).
8. [ ] Fill the listing: subtitle, keywords, description, screenshots, support URL, privacy policy URL (see [[App Store Optimisation]]).
9. [ ] App Privacy ("nutrition label"): declare every SDK's data, including analytics, crash reporting and AI providers.
10. [ ] Age rating questionnaire (new descriptors since 2026-11-16).
11. [ ] Review notes: a **demo account**, steps to reach paywalled features, and an explanation of anything non-obvious (AI features, background modes).
12. [ ] Choose manual release + **phased release** for updates, so you can pause a bad rollout.

## Step-by-step: first Google Play release

1. [ ] Create a Play Console developer account. Decide personal vs organisation now: personal accounts need the 12-tester closed test.
2. [ ] Complete identity verification (and, where it applies, Android developer verification).
3. [ ] Create the app: default language, name (≤30 chars), free/paid (a free app can't later become paid).
4. [ ] Enable **Play App Signing** and upload your first `.aab` to the internal track.
5. [ ] Store listing: short description (≤80), full description (≤4,000), 2–8 phone screenshots, feature graphic, icon.
6. [ ] App content: privacy policy, ads declaration, **Data safety** form (including the account-deletion web link), target audience, content rating.
7. [ ] Recruit 12+ testers into the closed track and keep them opted in for 14 continuous days (new personal accounts only).
8. [ ] Apply for production access, then roll out with a **staged rollout** (for example 10% → 50% → 100%).
9. [ ] Set up Real-time Developer Notifications if you sell subscriptions (RevenueCat needs them for accurate Android data).

## Rollouts and hotfixes

| | Apple phased release | Google staged rollout |
|---|---|---|
| How | 7-day automatic ramp of automatic updates (1%, 2%, 5%, 10%, 20%, 50%, 100%); anyone can still update manually | You set the percentage; raise it when vitals look healthy |
| Pause | Up to 30 days total | Halt rollout any time |
| Rollback | Not possible; ship a new version | Not possible to downgrade users; halt and ship a fix |
| Urgent fix | **Expedited review** request (limited use) | Usually fast review; staged again |
| JS-only fix (Expo) | `eas update` to the production channel (no review), if the runtime version matches | Same |

Apple's phased percentages are from general knowledge (**unverified** for 2026). OTA updates must stay within the app's reviewed purpose; don't use them to add major features that bypass review.

## Reviewer notes template

```text
Demo account: review@yourdomain.app / (password set in App Store Connect "Sign-in required" fields)
How to test the main feature: Tap "New loadout" → choose a game → add items → Save.
How to reach Pro: Settings → Upgrade. Sandbox purchases work; or use the demo account, which has Pro.
AI features: The "Suggest build" button sends the loadout text (no personal data) to Anthropic's Claude API
  via our server. Users consent on first use (screen: "AI suggestions"); disclosed in the privacy policy.
Background modes: none.
Companion app: works standalone in demo mode; the PC link is optional (video: https://yourdomain.app/review-video).
Account deletion: Settings → Account → Delete account.
```

Put the actual demo password in App Store Connect's sign-in fields, never in a public repo.

## Pre-submission checklist (every release)

- [ ] Privacy policy URL, privacy labels / Data safety form accurate, including any AI providers.
- [ ] Demo account and notes for the reviewer if the app has a login.
- [ ] Purchases restorable, prices and terms shown clearly on the paywall, links to Terms and Privacy on the paywall.
- [ ] In-app account deletion works end to end (and the Play web link loads).
- [ ] No placeholder content, broken links or hidden features (2.5.19).
- [ ] Screenshots follow the 2.3.14 creative rules (no prices or discounts in assets).
- [ ] Android: targets API 36, Billing Library 8+, closed test done (new personal accounts).
- [ ] Release build tested on a real device (R8/minification and production env vars can break things that worked in debug).
- [ ] Crash reporting and analytics wired up, source maps / dSYMs uploaded (see [[Analytics Crash Reporting and Experiments]]).
- [ ] Version and build numbers bumped (`autoIncrement` in EAS does this).
- [ ] "What's New" text written (see [[Versioning, Changelogs and Release Notes]]).

## Common rejection reasons and fixes

| Rejection | Usual cause | Fix |
|---|---|---|
| 2.1 App completeness | Crash on launch, broken login, missing demo account | Test the release build; give reviewers a working account |
| 2.3 Accurate metadata | Screenshots show features that don't exist, or other platforms | Use real screens from this build |
| 2.5.19 Hidden features | Feature flags turning on unreviewed functions | Document every feature; ship flags that only gate reviewed features |
| 3.1.1 In-app purchase | Unlocking digital content via an outside payment in-app (outside allowed link-out cases) | Use IAP, or follow the 3.1.1(a) link entitlement rules |
| 3.1.2 Subscriptions | Paywall missing price, duration or terms links | Show price per period, trial terms and Terms/Privacy links |
| 4.2 Minimum functionality | A website wrapped in a webview | Add native value: offline, push, widgets, device features |
| 4.3 Spam | Template or clone app | Differentiate clearly. Say what's unique in the review notes |
| 4.8 Login services | Google sign-in without an equivalent private option | Add Sign in with Apple |
| 5.1.1(v) | No in-app account deletion | Add it (see [[Backend Services and Auth]]) |
| 5.1.2(i) | AI provider not disclosed or no consent | Consent screen + privacy policy + privacy label |
| 2.3.14 | Price or "50% off" in screenshots | Remove prices from creative assets |

**Answering a rejection:** reply in Resolution Center politely, quote the guideline, explain exactly what changed or why the app complies, attach a screen recording. If you disagree, you can appeal to the App Review Board.

## Worked example

**App:** "Focus Remote" (Expo SDK 58), the phone companion to an example Windows focus-timer tray tool. First release on Google Play from a **personal** developer account created in 2026, then iOS. One $1.99 in-app purchase (store-generated local prices elsewhere). Starting date for the plan: Monday 2027-01-04 (example dates).

**Timeline.**

| Date | Step | Why it's here |
|---|---|---|
| Week 1 (01-04) | Play Console account, identity verification; Apple Developer Program enrolment | Identity checks can take days |
| Week 1 | App record on Play, Play App Signing on, first `.aab` to internal track via `eas submit` | Gets the pipeline proven early |
| Week 2 (01-11) | Closed track with 15 testers from the desktop app's Discord (3 spare in case people drop) | 12 must stay opted in for **14 continuous days** |
| Weeks 2–4 | Fix beta feedback; testers keep updating | Clock runs during the build |
| Week 4 (01-25) | 14 days complete → apply for production access; answer Google's questions about the test | Google asks what you learned from testers |
| Week 5 | Production review, staged rollout 10% | Watch Android vitals for 48 h |
| Week 6 | 50% → 100% | |
| Week 6 | iOS: TestFlight external group → App Review with demo mode | Apple reviewers have no Windows PC |

**Reviewer notes for this app (iOS).** The companion is useless without the PC app, so give reviewers a way to see it work:

Not run — check before use.

```text
This app is a remote control for our Windows focus-timer app (free download at https://yourdomain.app).
Reviewers without a Windows PC: tap "Try demo" on the first screen. Demo mode simulates a paired PC
with three timer presets, so every screen and the in-app purchase can be tested.
Video of the real pairing flow with a PC: https://yourdomain.app/review-video
In-app purchase: "Remote Pro" (non-consumable, $1.99) unlocks custom presets and session history. Restore: Settings → Restore.
Local network: the app asks for Local Network access only when the user taps "Pair with PC".
No account, no personal data collected. Crash reports are opt-in.
```

**Data safety / privacy label for this app.**

| Data | Collected? | Notes |
|---|---|---|
| Purchase history | Yes (by the store/RevenueCat) | Required for restore |
| Crash logs | Optional (opt-in) | Sentry, not linked to identity |
| Device or other IDs | RevenueCat anonymous app user ID | Not used for tracking |
| Location, contacts, personal info | No | |
| Account deletion | Not applicable (no accounts) | State "no account creation" in the form |

**Things that would get this app rejected, and the fix.**
- Listing doesn't say a PC is required → 2.1/4.2 risk. Say it in the first lines of the description.
- Demo mode hidden behind a gesture → 2.5.19 hidden features. Make "Try demo" a visible button.
- Screenshot showing "$1.99" → 2.3.14. Remove prices from images.
- Asking for Local Network permission on launch → poor UX and review questions. Ask at "Pair with PC".

## What great looks like (release acceptance bar)

- [ ] **Reproducible release:** production builds come from CI on a tagged commit with pinned toolchain versions; build numbers auto-increment; the same commit can be rebuilt.
- [ ] **Store gates pass first time:** Xcode 26+ SDK, Android API 36, Play Billing Library 8+, privacy manifest present, 64-bit only, no private API use.
- [ ] **Reviewer can test everything in under 5 minutes** with the notes alone: demo account or demo mode, purchase path, any hardware/companion dependency explained with a video.
- [ ] **Privacy answers are traceable:** a table in the repo lists each SDK, the data it collects and the matching App Privacy / Data safety answers; reviewed whenever dependencies change.
- [ ] **Age rating and age-assurance obligations** checked for the app's content and audience (new Apple descriptors; US state laws; Play Families if children may use it).
- [ ] **Release safety:** phased/staged rollout with written halt thresholds; crash and ANR dashboards open for 48 h after each stage.
- [ ] **Release notes are human:** "What's New" lists user-visible changes in plain language, localised for shipped languages.
- [ ] **Rollback plan:** for JS-only regressions an OTA rollback; otherwise a hotfix branch and an expedited-review request template ready.

## Late-2026 requirements and deadlines to watch

| Item | Date | What to do | Status |
|---|---|---|---|
| Apple age-rating content descriptors | Available from 2026-11-16; all apps must complete them by **2027-01-12** (reported) | Answer the new questionnaire in App Store Connect for every app, including ones you aren't updating | Reported in news summaries (2026-12-01); **unverified** against Apple's page |
| US state app-store age laws (Texas SB 2420; Utah and Louisiana laws in 2026) | Texas law back in effect after an appeals court stayed the injunction (Apple and Google notices, 2026) | If you're in scope, use Apple's **Declared Age Range API** (iOS 26+) and **Significant Change API** (PermissionKit), and Google's **Play Age Signals API** (beta); gate features or ask for parental consent as the law requires | Court status changes; check Apple's and Google's developer notices and get legal advice |
| iOS 26 SDK visuals | Since the 2026-04-28 SDK requirement | Native components adopt Liquid Glass by default; re-test contrast and custom bars | Confirmed via Apple requirements page snippets |
| iOS 27 SDK | Expected as the upload requirement around 2027-04 (pattern) | Apps built with it adopt the scene-based lifecycle (Expo SDK 58 already generates `SceneDelegate`) and iPhone resizing behaviours | **Unverified** date |
| Play Billing Library 8 | Floor since 2026-08-31 (extension ended 2026-11-01) | Plan the move to v9 before 2027-08-31 | Google deprecation FAQ |
| Android 17 / API 37 target | No dated requirement found as of 2026-12-01 | Expect the usual August cycle | **Unverified** |

## Age assurance in code (iOS, sketch)

Not run — check before use. API shape from Apple's 2025-2026 announcements as generally known; confirm names in the current DeclaredAgeRange documentation.

```swift
import DeclaredAgeRange

/// Ask the system for an age range only when a feature needs it (e.g. open chat), not at launch.
func ageGate() async -> Bool {
    do {
        let response = try await AgeRangeService.shared.requestAgeRange(ageGates: 13, 16, 18)
        switch response {
        case .sharing(let range):
            // range.lowerBound / upperBound; parental controls info may be included
            return (range.lowerBound ?? 0) >= 18
        case .declinedSharing:
            return false        // treat as not verified: hide the gated feature, explain why
        @unknown default:
            return false
        }
    } catch {
        return false
    }
}
```

On Android, Google's Play Age Signals API (beta) plays the same role for users in affected US states; check its current status and terms before relying on it. Neither API is needed for apps without age-restricted features or legal obligations; don't collect age "just in case".

## Release automation (CI)

EAS Workflows or GitHub Actions can build and submit on a tag. Example with GitHub Actions + EAS:

Not run — check before use.

```yaml
# .github/workflows/release-mobile.yml
name: release-mobile
on:
  push:
    tags: ["mobile-v*"]
jobs:
  build-submit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with: { node-version: 24, cache: npm }
      - uses: expo/expo-github-action@v8
        with: { eas-version: latest, token: "${{ secrets.EXPO_TOKEN }}" }
      - run: npm ci
      - run: npx tsc --noEmit && npx jest --ci
      # Build both platforms and auto-submit to TestFlight and the Play internal track
      - run: eas build --profile production --platform all --non-interactive --auto-submit --no-wait
```

For native projects, fastlane lanes (`gym` + `pilot` for iOS, `gradle` + `supply` for Android) do the same. Keep the App Store Connect API key and the Play service-account JSON in CI secrets only; scope them to the release job.

## Second worked example — a community app with user-generated content

**App:** an example Flutter app for a gaming community: members post build guides with screenshots, comment and follow each other; the community also runs a Discord bot ([[Discord Bot Features That Make a Great Bot]]). UGC triggers extra review requirements.

| Requirement | Where | Implementation |
|---|---|---|
| Filter objectionable content | Apple 1.2 | Server-side text filter + image moderation API on upload; posts held for review if flagged |
| Report content and users | Apple 1.2; Play UGC policy | "Report" on every post, comment and profile, with reasons; reports reach a moderation queue within 24 h |
| Block abusive users | Apple 1.2 | Block hides their content and prevents contact |
| Published contact info | Apple 1.2 | Support email in the app and listing |
| Moderation plan | Apple 1.2 (2026-06 wording) | Written policy, moderators named, response times; mention it in review notes |
| Age rating | Apple descriptors; IARC | UGC raises the rating; answer honestly |
| Terms / community rules | Both | Shown at sign-up; users must accept |
| Account deletion | Apple 5.1.1(v); Play | Deletes posts or anonymises them per the privacy policy |
| Chat features | Apple 2026-02 rule for random/anonymous chat | Avoid random-match chat in v1 |

**Review notes addition:** "The app contains user-generated build guides. Moderation: automated text and image screening on upload, user reporting and blocking on every item, human review of reports within 24 hours. Demo account `review@…` can post and report; a sample reported post is visible under Settings › Moderation (reviewer account only)."

Moderation tools and rate limits can share code with the Discord bot's moderation ([[Discord Bot Security, Permissions and Abuse Prevention]]).

## Common AI mistakes when preparing a release

| Mistake | Fix |
|---|---|
| Pins an old Xcode/EAS image "for stability" | Uploads fail since 2026-04-28 without the iOS 26 SDK |
| Sets `targetSdkVersion` below 36 via build properties | Play blocks the upload |
| Writes "Data Not Collected" while shipping analytics/crash SDKs | Declare every SDK's data |
| Puts the demo password in the repo or public notes | App Store Connect sign-in fields only |
| Uses feature flags to enable unreviewed features after approval | Guideline 2.5.19 risk |
| Forgets that first IAPs must ship with a binary | Attach products to the version |
| Treats the Play 14-day test as optional | Mandatory for new personal accounts |
| Submits on a Friday before a launch date | Submit a week ahead; plan for one rejection |

## Pitfalls
- **Submitting IAP products after the binary.** First-time products must be attached to an app version.
- **Starting the Play closed test late.** It's the longest fixed wait; start it with the first usable build.
- **Different behaviour in review.** Reviewers are in the US on fresh devices. Region-locked or server-flagged features must work for them.
- **Feature flags that reveal new features after approval.** 2.5.19 makes this an account-level risk.
- **Data safety form out of date** after adding an SDK. Re-check it every release that changes dependencies.
- **Expired TestFlight builds** (90 days) leave testers stranded. Upload regularly during long betas.
- **Old build images.** Pinning an old EAS or CI image with Xcode 16 or earlier fails App Store Connect uploads since 2026-04-28.
- **Companion apps without a demo mode.** Reviewers can't pair with your PC; give them a visible demo or a video.

## FAQ

**How long does App Review take?**
Often about a day for most submissions, longer for first submissions and around holidays (general experience, not an Apple guarantee). Submit at least a week before any launch date.

**Do I need a Mac to submit to the App Store?**
Not with EAS Build and `eas submit`, which build and upload from Expo's servers. You need an Apple Developer account and ideally an iPhone to test.

**What's the 12 testers / 14 days rule?**
New personal Play developer accounts must run a closed test with at least 12 opted-in testers for 14 continuous days before applying for production. Organisation accounts are exempt.

**Which SDK must my iOS build use now?**
Xcode 26 or later with the iOS 26 SDK, required for uploads since 2026-04-28. Your app can still support older iOS versions at runtime (iOS 13 is the floor from 2026-09-09).

**Which Android API level must I target?**
API 36 for new apps and updates since 2026-08-31; Wear OS 35 and Android TV 34.

**Can I ship fixes without review using EAS Update?**
Yes for JS-only bug fixes within the app's reviewed purpose. New native code or major new features need a store build and review.

**My app was rejected for 4.3 spam. What now?**
Explain in Resolution Center what's unique (audience, workflow, integration with your desktop app), and change the listing so the difference is obvious. If it really is a clone of common apps, differentiate before resubmitting.

**Do I need account deletion if my app has no accounts?**
No; the rule applies when users can create an account. Say "no account creation" in Google's Data safety form.

**Do I need to do anything about the Texas app-store age law?**
Possibly. The app stores carry most of the verification work, but developers of apps distributed in Texas may need to use the age-range signals (Apple Declared Age Range, Google Play Age Signals) to apply age-appropriate restrictions and parental consent for significant changes. Status has changed with court rulings; read Apple's and Google's latest developer notices and get legal advice for your app.

**My app looks different after rebuilding with the iOS 26 SDK. Why?**
Native components adopt the Liquid Glass design by default when built with the new SDK. Re-test custom navigation bars, tab bars and contrast; a temporary opt-out existed for compatibility (check Apple's current guidance before relying on it).

**What should "What's New" say?**
Two to four plain bullets of user-visible changes ("Faster sync on slow connections"), not "bug fixes and performance improvements" every time. See [[Versioning, Changelogs and Release Notes]].

## Unverified / changes fast
- Apple's phased-release percentages and pause limit (from general knowledge).
- Privacy manifest requirement changes after 2024.
- TestFlight internal tester cap (100) and Play internal track cap (100), from general knowledge.
- Android developer verification's global dates (2027+) and the "24-hour lock" for advanced sideloading.
- Typical App Review times; the expected 2027 Xcode 27 SDK requirement.
- Worked-example dates are for illustration.
- Age-rating descriptor completion deadline (2027-01-12) and the 2026-10-16 guideline revision details come from news summaries found on 2026-12-01.
- Texas SB 2420 status (in effect after the injunction was stayed, per Apple and Google notices) can change with further rulings; `DeclaredAgeRange` API names in the sketch are general knowledge.
- Expo `expo-github-action` version and `eas build --auto-submit` flag usage are general knowledge.

## Real-world references
- [[Platform Policies and Guidelines Directory]] — App Review Guidelines, Play Developer Policy Center and related pages.
- [[Official Documentation Directory]] — App Store Connect, Play Console and EAS Submit docs.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — why staged rollouts and pause buttons matter.
- Apple upcoming requirements: https://developer.apple.com/news/upcoming-requirements/
- Google Play target API requirements: https://developer.android.com/google/play/requirements/target-sdk
- Google Play testing requirements for new personal accounts: https://support.google.com/googleplay/android-developer/answer/14151465
- App Review Guidelines: https://developer.apple.com/app-store/review/guidelines/

## Sources
- https://developer.apple.com/App-store/review/guidelines/ — current guidelines (checked 2026-11)
- https://developer.apple.com/support/offering-account-deletion-in-your-app/ (2026-11)
- https://developer.apple.com/news/?id=ey6d8onl (2026-11)
- https://developer.apple.com/news/ (2026-11)
- https://developer.apple.com/help/app-store-connect/reference/app-information/app-information (2026-11)
- https://developer.apple.com/app-store/small-business-program/ (2026-11)
- https://macrumors.com/2026/06/09/app-store-guidelines-low-quality-apps/ — 4.3(b), 4.5.3 (2026-11)
- https://ppc.land/apples-rule-2-3-14-bans-discount-prices-in-app-store-creative-assets/ (2026-11)
- https://support.google.com/googleplay/android-developer/answer/11926878?hl=en (2026-11)
- https://developer.android.com/google/play/requirements/target-sdk — API 36 (2026-11)
- https://support.google.com/googleplay/android-developer/answer/14151465?hl=en — 12 testers (2026-11)
- https://support.google.com/googleplay/android-developer/answer/13327111?hl=en — account deletion (2026-11)
- https://support.google.com/googleplay/android-developer/answer/9859152?hl=en — listing limits (2026-11)
- https://developer.android.com/google/play/billing/deprecation-faq — Billing Library deadlines (2026-11)
- https://www.revenuecat.com/blog/engineering/google-play-14-day/ (2026-11)
- https://android-developers.googleblog.com/2026/03/android-developer-verification-rolling-out-to-all-developers.html (2026-11)
- https://support.google.com/android-developer-console/answer/16561738 (2026-11)
- https://www.androidauthority.com/android-sideloading-changes-timeline-3679204/ (2026-11)
- https://developer.apple.com/help/app-store-connect/test-a-beta-version/overview-of-testflight/ (2026-11)
- https://developer.apple.com/testflight/ (2026-11)
- https://docs.expo.dev/submit/testflight/ (2026-11)
- https://docs.expo.dev/eas/json/ (2026-11)
- https://developer.apple.com/news/upcoming-requirements/ — Xcode 26 / iOS 26 SDK from 2026-04-28; iOS 13 minimum target from 2026-09-09 (checked 2026-11-28)
- https://expo.dev/blog/app-store-connect-minimum-sdk-26 — Expo SDK 54+ and Xcode 26 (2026-11-28)
- https://developer.android.com/google/play/requirements/target-sdk — API 36/35/34 by form factor, extension to 2026-11-01 (2026-11-28)

- https://developer.apple.com/news/?id=btkirlj8 and https://developer.apple.com/news/?id=2ezb6jhj — Texas requirements, Declared Age Range API (search snippets, 2026-12-01)
- https://support.google.com/googleplay/android-developer/answer/16569691 — Play Age Signals API (beta), Texas law in effect (search snippet, 2026-12-01)
- https://www.macobserver.com/news/apple-app-review-guidelines-2026-changes-explained/ — 2026 guideline revisions, descriptor deadline (2026-12-01)
- https://support.google.com/googleplay/android-developer/answer/16561298 — API 36 for new apps and updates from 2026-08-31 (re-checked 2026-12-01)
- https://expo.dev/changelog/sdk-58.md — iOS 27 SDK scene lifecycle (2026-12-01)

## Related
- [[Release Readiness Checklist - Any App]] · [[Definition of Done Checklists per App Type]] · [[Discord Bot Features That Make a Great Bot]] · [[Versioning, Changelogs and Release Notes]]
- [[App Store Optimisation]] · [[In-app Purchases and Subscriptions]] · [[Store Fees and Alternative Distribution 2026]] · [[Monetisation and Payments]] · [[Backend Services and Auth]] · [[Mobile App Build Walkthrough with Expo]] · [[Indie Dev Playbook]] · [[Building with AI]] · [[Performance and App Size]] · [[Beta Testing and Manual QA]] · [[GDPR and Data Protection for Small Apps]] · [[App Development MOC]]
- [[Over-the-air Updates and Release Channels]] — shipping JS/Dart fixes between store releases · [[Location, Maps and Geofencing in Mobile Apps]] — background-location review requirements
