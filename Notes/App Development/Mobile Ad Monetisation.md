---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [app-dev, mobile, ads, admob, monetisation, consent, privacy]
source: claude-chat
cssclasses: [sec-appdev]
type: guide
summary: "Ads in mobile apps done properly: when ads beat subscriptions, ad formats and placement rules, AdMob vs AppLovin MAX vs LevelPlay mediation, the UMP consent → ATT → SDK init order, TCF v2.3, app-ads.txt, SKAdNetwork, Play Data safety, eCPM ranges, revenue maths and full Expo and Flutter rewarded-ad code."
use-when: ["adding AdMob or another ad network to an Expo or Flutter app", "deciding between ads, subscriptions or a hybrid", "setting up GDPR/UK consent with UMP and Apple's ATT prompt", "choosing a mediation platform", "estimating ad revenue from DAU and eCPM", "fixing low fill, limited ads or an AdMob policy warning"]
stack: [admob, google-mobile-ads, ump, applovin-max, unity-levelplay, react-native-google-mobile-ads, google_mobile_ads, expo, flutter, att, skadnetwork]
level: intermediate
---

# Mobile Ad Monetisation

> [!summary] TL;DR
> - **Ads only work at volume.** Revenue ≈ DAU × impressions per DAU × eCPM ÷ 1000. 5,000 UK/US DAU × 3 rewarded views × $12 ≈ **$180/day**; 500 DAU earns pocket money. For a utility with a few thousand engaged users, a subscription or lifetime unlock nearly always earns more.
> - **Start with rewarded ads only** (user chooses to watch for a clear reward), add a **"Remove ads" non-consumable**, and never show ads to paying users. Interstitials only at natural breaks with a frequency cap; banners earn little.
> - **Order on launch:** UMP consent (EEA, UK, Switzerland; US states messages) → if `canRequestAds` then ATT prompt on iOS → initialise the Mobile Ads SDK → preload ads. **TCF v2.3** strings are mandatory from 2026-03-01; without consent for Purpose 1 you get **Limited Ads** (much lower revenue).
> - **Stack:** AdMob alone to start; AdMob mediation or **AppLovin MAX** / **Unity LevelPlay** with bidding once you pass roughly 10k DAU. Expo: `react-native-google-mobile-ads` (dev build); Flutter: `google_mobile_ads` 8.x (min Flutter 3.38.1).
> - **eCPM guide (vendor data, 2026):** rewarded in tier-1 (US, UK…) about $15–30, global $8–18; US interstitial about $14; banners a dollar or two. Your own numbers will differ; UK is usually below US.

## Use this note when
- You are adding ads to a mobile app or game, or checking whether ads are worth it.
- **Read instead:** [[Monetisation and Payments]] for choosing a business model and subscriptions; [[In-app Purchases and Subscriptions]] for the "Remove ads" purchase code; [[Dark Patterns and Ethical Monetization]] for where ad pressure turns manipulative; [[GDPR and Data Protection for Small Apps]] for the wider UK GDPR picture; [[Web Analytics, Privacy and Cookie Consent]] for web consent; [[Mobile Game Trends 2025-2026]] for hybrid-casual game monetisation; [[Monetisation]] for Roblox.

## Should this app have ads?

| Situation | Ads? | Better option |
|---|---|---|
| Paid utility or security tool (authenticator, file encryptor) | **No.** Ads destroy trust and add tracking SDKs | Subscription or lifetime ([[Selling a Security App]]) |
| Productivity / habit app, < 20k MAU | Usually no | Freemium + Pro; maybe one rewarded "extra export" |
| Casual or hybrid-casual game | Yes: rewarded + capped interstitials + "Remove ads" | Hybrid with IAP |
| Free tool with huge, low-intent traffic (wallpapers, quotes, converters) | Yes | Ads + "Remove ads" IAP |
| Kids' app | Avoid | Paid up front or parental-gated IAP; ads bring COPPA/Families rules |
| Gaming companion with event spikes | Rewarded only, maybe | Pro subscription for alerts and sync |

**Back-of-envelope:**

Not run — check before use.
```text
ARPDAU (ads)  = impressions_per_DAU × eCPM / 1000
Daily revenue = DAU × ARPDAU × fill_rate × (1 − consent_loss)

Example (UK/US mix, rewarded only):
  DAU 5,000 × 2.5 views × $12 eCPM / 1000 × 0.95 fill × 0.85 (some limited ads)
  ≈ $121/day ≈ $3,600/month before tax
Compare: 5,000 DAU → ~25,000 MAU; 2% paying $4.99/month after a 15% store fee ≈ $2,100/month
```

Ads also cost: SDK size (+5–15 MB with mediation adapters), crashes from third-party SDKs, privacy-label entries, consent UX and review friction.

## Ad formats and where they go

| Format | Typical use | eCPM (relative) | Rules that bite |
|---|---|---|---|
| **Rewarded** | "Watch to get 1 extra slot / 2× coins / unlock a theme for 24 h" | Highest | Must be opt-in, reward stated before the ad, reward granted in the callback, not on ad close alone |
| **Rewarded interstitial** | Offered at a break with an intro screen and skip option | High | Needs an intro screen that lets the user opt out |
| **Interstitial** | Level end, after saving, between sessions | Medium–high | No surprise interstitials on launch, exit or while the user is mid-action; cap frequency (for example ≥ 2–3 min apart) |
| **App open** | Cold start / return from background | Medium | Only after a loading screen; never on first launch; not before consent |
| **Native** | Styled card in a feed | Medium | Must be labelled "Ad"/"Sponsored" with AdChoices; never look like content |
| **Banner (adaptive, anchored, collapsible)** | Bottom of a list or game screen | Low | No banners next to tappable controls (accidental clicks); not over content |

AdMob policy violations that get accounts limited: **clicking your own live ads**, encouraging clicks ("tap the ad to support us"), ads near buttons, ads on screens with no content, and ads in apps aimed at children without the right settings. Always develop with **test ad unit IDs** and registered **test devices**.

## Choosing a network and mediation

| Option | What it is | When |
|---|---|---|
| **AdMob only** | Google demand, simplest setup, UMP built in | First launch, < ~10k DAU |
| **AdMob mediation** | AdMob as mediator with bidding + waterfall partners (AppLovin, Meta Audience Network, Unity, Liftoff, Mintegral, Pangle…) | You want more demand and already use AdMob |
| **AppLovin MAX** | Mediation platform with strong in-app bidding; AdMob joins as a network | Games and high-volume apps; good A/B testing tools |
| **Unity LevelPlay** (ironSource) | Mediation focused on games | Unity games; Unity Ads demand |
| **Direct sold / house ads** | Cross-promote your own apps | Fill gaps, promote Pro |

How mediation works: each impression runs an **auction** among bidding networks (real-time bids) and then a **waterfall** of networks with floor prices. More bidders → higher eCPM, but each network adds an SDK + adapter, a privacy-manifest entry, and its own consent handling (adapters read the TCF string; check each network's docs).

Payments: AdMob pays monthly once you pass the payment threshold (commonly cited as $100 or local equivalent, **unverified** for other currencies). Everyone fills in AdMob's tax info: US developers give a W-9; developers elsewhere give a W-8BEN-style form so US withholding is handled under their country's treaty. Ad income is normally taxable business income wherever you live (for example Self Assessment trading income in the UK, Schedule C in the US); see [[UK Tax and Business Basics for Selling Software]] for one worked country.

## Consent, tracking and privacy

### The launch sequence

Not run — check before use.
```mermaid
flowchart TD
    A[App start] --> B[UMP requestConsentInfoUpdate]
    B --> C{Form required?}
    C -- yes --> D[loadAndShowConsentFormIfRequired]
    C -- no --> E
    D --> E{canRequestAds?}
    E -- no --> X[No ads this session; keep app usable]
    E -- yes --> F{iOS and ATT not determined?}
    F -- yes --> G[requestTrackingAuthorization]
    F -- no --> H
    G --> H[MobileAds initialize]
    H --> I[Preload rewarded ad]
```

### UMP and TCF v2.3
- **Google's User Messaging Platform (UMP) SDK** shows Google-certified consent messages: the **GDPR message** for the EEA, UK and Switzerland, and a **US states regulations** message (CCPA/CPRA and other state laws, via IAB GPP). Create messages in AdMob → Privacy & messaging.
- Google requires a Google-certified CMP for EEA/UK/CH traffic. UMP is certified for **TCF v2.3 across all SDK versions**. Since **2026-03-01**, TCF v2.3 is mandatory for new TC strings; v2.2 strings created before that still work during the transition. Missing or malformed "Disclosed vendors" sections show as TCF error 1.4 in AdMob reports.
- **Limited Ads** serve when there's no consent for TCF Purpose 1 (store/access information on a device). They're non-personalised and use no device identifiers, so eCPMs drop sharply; fill drops too.
- You must offer a way to **change consent later**: check `privacyOptionsRequirementStatus` and show a "Privacy settings" row in Settings that calls `showPrivacyOptionsForm`.
- A third-party IAB-registered CMP also works; AdMob reads its TC string automatically.

### iOS App Tracking Transparency (ATT)
- Needed before accessing the IDFA for personalised ads or attribution. Add `NSUserTrackingUsageDescription` to Info.plist with an honest reason.
- **Show UMP first, then ATT.** UMP can show an **IDFA explainer** message just before the system prompt. Don't ask for ATT on first launch before any value; asking after onboarding gets better opt-in. Opt-in rates are commonly reported around 25–40% (**unverified**, varies by category).
- Ads still serve without ATT consent (non-IDFA), at lower eCPM on iOS.
- **SKAdNetwork / AdAttributionKit:** add each network's `SKAdNetworkItems` identifiers to Info.plist so ad networks can attribute installs privately. Google and each mediation partner publish their ID lists; AdAttributionKit (iOS 17.4+) is Apple's newer framework alongside SKAdNetwork.
- **Privacy manifests:** the Google Mobile Ads SDK and major mediation SDKs ship their own `PrivacyInfo.xcprivacy`; your App Store privacy label must still declare **Advertising Data, Device ID, Product Interaction, Coarse Location** and "used for tracking" if applicable (see [[Shipping to the App Stores]]).

### Android and Google Play
- Declare **"Contains ads"** in Play Console. Fill the **Data safety** form for the ad SDKs (device or other IDs, app interactions, diagnostics; shared with third parties for advertising).
- Apps targeting Android 13+ that use the advertising ID need the `com.google.android.gms.permission.AD_ID` permission (the Google Mobile Ads SDK merges it in; remove it with a manifest `tools:node="remove"` only if you truly don't use the ID).
- **Families policy:** if any target audience is under 13, you may only use **Families Self-Certified Ads SDKs**, set `tagForChildDirectedTreatment`, and cap content ratings (`maxAdContentRating`). Apple's Kids category effectively rules out third-party behavioural ads.

### app-ads.txt
Host `https://yourdomain.com/app-ads.txt` on the **developer website listed in both store listings**. Without it AdMob limits serving after a grace period.

Not run — check before use.
```text
# https://loadoutpal.app/app-ads.txt  (copy your exact line from AdMob → Apps → app-ads.txt)
google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0
# add one line per mediation partner, as each partner's docs specify
```

## Code: Expo / React Native

Not run — check before use.
```sh
npx expo install react-native-google-mobile-ads expo-tracking-transparency expo-build-properties
# native module: rebuild the development build afterwards (does not work in Expo Go)
```

Not run — check before use.
```ts
// app.config.ts (excerpt) — app IDs are public identifiers, not secrets, but keep them per environment
export default {
  // ...
  ios: {
    infoPlist: {
      NSUserTrackingUsageDescription:
        "Lets us show ads that are more relevant to you. You can still use every feature if you say no.",
    },
  },
  plugins: [
    ["react-native-google-mobile-ads", {
      androidAppId: process.env.ADMOB_ANDROID_APP_ID,   // ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY
      iosAppId: process.env.ADMOB_IOS_APP_ID,
      userTrackingUsageDescription: "Lets us show ads that are more relevant to you.",
      skAdNetworkItems: ["cstr6suwn9.skadnetwork"],      // Google's ID; add each partner's list
    }],
    "expo-tracking-transparency",
  ],
};
```

Not run — check before use.
```ts
// src/ads/initAds.ts
import { Platform } from "react-native";
import mobileAds, { AdsConsent, MaxAdContentRating } from "react-native-google-mobile-ads";
import { getTrackingPermissionsAsync, requestTrackingPermissionsAsync } from "expo-tracking-transparency";

let ready = false;

export async function initAds({ isPro }: { isPro: boolean }): Promise<boolean> {
  if (isPro) return false;                                  // never load ads for paying users
  if (ready) return true;

  // 1. Consent (shows the GDPR / US-states form only where required)
  const consent = await AdsConsent.gatherConsent();          // requestInfoUpdate + loadAndShowConsentFormIfRequired
  if (!consent.canRequestAds) return false;

  // 2. ATT on iOS, after UMP
  if (Platform.OS === "ios") {
    const { status } = await getTrackingPermissionsAsync();
    if (status === "undetermined") await requestTrackingPermissionsAsync();
  }

  // 3. SDK config + init
  await mobileAds().setRequestConfiguration({
    maxAdContentRating: MaxAdContentRating.T,
    tagForChildDirectedTreatment: false,
    tagForUnderAgeOfConsent: false,
    testDeviceIdentifiers: __DEV__ ? ["EMULATOR"] : [],
  });
  await mobileAds().initialize();
  ready = true;
  return true;
}

export async function privacyOptionsRequired() {
  const info = await AdsConsent.getConsentInfo();
  return info.privacyOptionsRequirementStatus === "REQUIRED";
}
export const showPrivacyOptions = () => AdsConsent.showPrivacyOptionsForm();
```

Not run — check before use.
```tsx
// src/ads/useRewarded.ts — preload, show on demand, grant only on EARNED_REWARD
import { useEffect, useRef, useState, useCallback } from "react";
import { RewardedAd, RewardedAdEventType, AdEventType, TestIds } from "react-native-google-mobile-ads";

const UNIT_ID = __DEV__ ? TestIds.REWARDED : process.env.EXPO_PUBLIC_ADMOB_REWARDED_ID!; // unit IDs are public

export function useRewarded(enabled: boolean, onReward: (amount: number) => void) {
  const adRef = useRef<RewardedAd | null>(null);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(() => {
    const ad = RewardedAd.createForAdRequest(UNIT_ID);
    adRef.current = ad;
    const subs = [
      ad.addAdEventListener(RewardedAdEventType.LOADED, () => setLoaded(true)),
      ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, (r) => onReward(r.amount)),
      ad.addAdEventListener(AdEventType.CLOSED, () => { setLoaded(false); subs.forEach((u) => u()); load(); }),
      ad.addAdEventListener(AdEventType.ERROR, () => { setLoaded(false); }),   // retry later with backoff
      ad.addAdEventListener(AdEventType.PAID, (v) => {
        // impression-level revenue → analytics (value in micros or units per SDK docs)
        // track("ad_revenue", { value: v.value, currency: v.currency, precision: v.precision, format: "rewarded" });
      }),
    ];
    ad.load();
  }, [onReward]);

  useEffect(() => { if (enabled) load(); }, [enabled, load]);

  return { loaded, show: () => adRef.current?.show() };
}
```

UI rule: show the reward button only when `loaded` is true, label it with the reward ("Watch an ad for 1 extra loadout slot"), and keep the non-ad path ("Go Pro") next to it.

For anything valuable, **grant rewards on the server** using AdMob **server-side verification (SSV)** callbacks (signed by Google, verify with Google's published keys) rather than trusting the client callback.

## Code: Flutter

Not run — check before use.
```yaml
# pubspec.yaml (excerpt)
dependencies:
  google_mobile_ads: ^8.0.0          # includes the UMP API; min Flutter 3.38.1
  app_tracking_transparency: ^2.0.0  # community plugin; check current version
```

Android `AndroidManifest.xml` needs `<meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY"/>`; iOS `Info.plist` needs `GADApplicationIdentifier`, `NSUserTrackingUsageDescription` and `SKAdNetworkItems`.

Not run — check before use.
```dart
// lib/ads/ads_service.dart
import 'dart:async';
import 'dart:io';
import 'package:app_tracking_transparency/app_tracking_transparency.dart';
import 'package:flutter/foundation.dart';
import 'package:google_mobile_ads/google_mobile_ads.dart';

class AdsService {
  static final _rewardedId = kDebugMode
      ? (Platform.isAndroid ? 'ca-app-pub-3940256099942544/5224354917' : 'ca-app-pub-3940256099942544/1712485313') // Google test IDs
      : const String.fromEnvironment('ADMOB_REWARDED_ID');   // --dart-define-from-file

  bool _ready = false;
  RewardedAd? _rewarded;

  Future<bool> init({required bool isPro}) async {
    if (isPro) return false;
    if (_ready) return true;

    // 1. UMP consent
    final done = Completer<void>();
    ConsentInformation.instance.requestConsentInfoUpdate(
      ConsentRequestParameters(),
      () => ConsentForm.loadAndShowConsentFormIfRequired((_) => done.complete()),
      (_) => done.complete(),                       // on error, fall through to canRequestAds()
    );
    await done.future;
    if (!await ConsentInformation.instance.canRequestAds()) return false;

    // 2. ATT after UMP
    if (Platform.isIOS &&
        await AppTrackingTransparency.trackingAuthorizationStatus == TrackingStatus.notDetermined) {
      await AppTrackingTransparency.requestTrackingAuthorization();
    }

    // 3. Init
    await MobileAds.instance.updateRequestConfiguration(RequestConfiguration(
      maxAdContentRating: MaxAdContentRating.t,
      tagForChildDirectedTreatment: TagForChildDirectedTreatment.no,
    ));
    await MobileAds.instance.initialize();
    _ready = true;
    loadRewarded();
    return true;
  }

  void loadRewarded() {
    RewardedAd.load(
      adUnitId: _rewardedId,
      request: const AdRequest(),
      rewardedAdLoadCallback: RewardedAdLoadCallback(
        onAdLoaded: (ad) {
          ad.onPaidEvent = (ad, valueMicros, precision, currency) {
            // analytics.track('ad_revenue', {...})
          };
          _rewarded = ad;
        },
        onAdFailedToLoad: (err) => _rewarded = null,   // retry later with backoff
      ),
    );
  }

  bool get rewardedReady => _rewarded != null;

  void showRewarded(void Function(num amount) onReward) {
    final ad = _rewarded;
    if (ad == null) return;
    ad.fullScreenContentCallback = FullScreenContentCallback(
      onAdDismissedFullScreenContent: (ad) { ad.dispose(); _rewarded = null; loadRewarded(); },
      onAdFailedToShowFullScreenContent: (ad, _) { ad.dispose(); _rewarded = null; loadRewarded(); },
    );
    ad.show(onUserEarnedReward: (_, reward) => onReward(reward.amount));
  }

  Future<bool> privacyOptionsRequired() async =>
      await ConsentInformation.instance.getPrivacyOptionsRequirementStatus() ==
      PrivacyOptionsRequirementStatus.required;

  void showPrivacyOptions() => ConsentForm.showPrivacyOptionsForm((_) {});
}
```

## Placement playbook

1. **Rewarded first**, tied to a real need: extra slots, a temporary Pro feature, a retry, double rewards. 1–5 views per DAU is healthy.
2. **"Remove ads" IAP** (non-consumable, $2.99–$5.99 or local equivalent) or include it in Pro; RevenueCat entitlement `no_ads` checked before any `load`.
3. **Interstitials** only at natural breaks, never in the first session, with a cap (one per 3 minutes, max N per session) held in remote config so you can tune it.
4. **Measure retention, not just ad revenue.** Track D1/D7 by ad exposure; an interstitial that lifts revenue 10% but drops D7 by 3 points usually loses money.
5. **Log impression-level revenue** (`PAID` / `onPaidEvent`) to analytics so LTV includes ads (see [[Analytics Crash Reporting and Experiments]]).
6. **Turn on mediation and bidding** when you have volume; add 2–3 bidders first, check eCPM and crash rate per network, then expand.

## Decision guide

| If… | Then… |
|---|---|
| Fewer than ~2k DAU | Don't bother with ads unless it's a game; sell Pro |
| Game or high-volume free tool | Rewarded + capped interstitials + "Remove ads" |
| Mostly UK/EU users | Expect lower revenue from consent refusals; make the consent message clear and the non-ad path attractive |
| iOS-heavy | Ask ATT after value; still expect many "don't allow" |
| > ~10k DAU | Add mediation with bidding (AdMob mediation or AppLovin MAX) |
| Any child audience | Families-certified SDKs, child-directed tags, or no ads |
| Rewards have real value | Server-side verification before granting |
| Paying users | No ads, ever |

## Worked example

**App:** "LoadoutPal", a free gaming loadout planner (Expo SDK 58) with a Pro subscription. After 3 months: 4,000 DAU, 60% UK/EU, 70% Android, 1.5% of MAU paying. Question: should free users see ads, and how?

**Step 1 — run the numbers before writing code.**

```text
Rewarded only, realistic: 4,000 DAU × 30% who ever tap "watch" × 2 views × $10 eCPM / 1000 × 0.9 fill × 0.8 (Limited Ads share)
  ≈ $17/day ≈ $520/month
Pro today: ~16,000 MAU × 1.5% × $4.99 × 0.85 / 1.2 (VAT on the UK/EU share, simplified) ≈ $850/month
```

Rewarded ads add roughly half again on top, **if** they don't cannibalise Pro or hurt retention. Interstitials might add more but risk D7.

**Step 2 — choose the placement.** One rewarded placement only: "Watch an ad to save 1 extra loadout today" when a free user hits the 5-loadout limit, shown next to "Go Pro (unlimited)". No interstitials, no banners in v1.

**Step 3 — gate everything on entitlement and consent.** `initAds({ isPro })` from the code above runs only after RevenueCat's `getCustomerInfo()` resolves; Pro users never load the SDK's ads. In the UK/EU, UMP runs first; if `canRequestAds` is false the button simply says "Go Pro" and no ad option appears.

**Step 4 — keep the cap remotely tunable.**

Not run — check before use.

```ts
// src/ads/limits.ts — PostHog feature flag payload or Firebase Remote Config value
type AdLimits = { rewardedPerDay: number; interstitialsEnabled: boolean };
const DEFAULTS: AdLimits = { rewardedPerDay: 3, interstitialsEnabled: false };

export function getAdLimits(flagPayload: unknown): AdLimits {
  const p = (flagPayload ?? {}) as Partial<AdLimits>;
  return {
    rewardedPerDay: Number.isInteger(p.rewardedPerDay) ? Math.min(Math.max(p.rewardedPerDay!, 0), 10) : DEFAULTS.rewardedPerDay,
    interstitialsEnabled: p.interstitialsEnabled === true,
  };
}
```

**Step 5 — store paperwork.** Play Console: "Contains ads" = yes, Data safety updated for the Google Mobile Ads SDK. iOS: ATT purpose string, `SKAdNetworkItems`, privacy label entries. Publish `app-ads.txt` on the domain in both listings.

**Step 6 — A/B test it honestly.** 50% of free users see the rewarded option (PostHog flag) for 3 weeks. Primary metric: total revenue per free user (ads + Pro conversions); guardrails: D7 retention and Pro conversion rate. If Pro conversion drops more than ad revenue gains, remove ads.

**Step 7 — what would change the answer.** For a **security tool** (authenticator, file encryptor, password manager): no ads at all (trust, tracking SDKs). For a Roblox game: different system entirely ([[Monetisation]]).

## What great looks like (ads acceptance bar)

- [ ] **Consent first, every launch:** no ad SDK network calls before UMP returns `canRequestAds` (verified with a proxy capture on a fresh EEA-simulated install).
- [ ] **Paying users never see or load ads**; the entitlement check completes before any `load()`.
- [ ] **Rewarded flows are honest:** reward named before the ad, granted only on the earned-reward callback (or server SSV), and a non-ad alternative is shown alongside.
- [ ] **Ads never break the layout:** banners sit inside safe areas, don't cover content or sit next to tappable controls, and the layout doesn't jump when an ad loads (reserve the space).
- [ ] **Native ads look native but are clearly labelled** "Ad"/"Sponsored" with AdChoices, matching the app's typography and radius ([[Sleek Mobile App UI References]] for card styling).
- [ ] **Startup unaffected:** SDK initialised after the first frame and consent; cold start within the budget in [[Performance and App Size]].
- [ ] **Pacing is server-tunable** (caps per session/day, cooldowns) and retention guardrails are tracked per ad exposure cohort.
- [ ] **Paperwork complete:** app-ads.txt, privacy label, Data safety, "Contains ads", SKAdNetwork IDs, Families settings if relevant.
- [ ] **Crash rate per ad network** monitored; a misbehaving adapter can be disabled remotely through mediation settings.

## Interstitial pacing that respects users

Not run — check before use.

```ts
// src/ads/pacing.ts — decide whether an interstitial may show at a natural break
type PacingConfig = {
  minSecondsBetween: number;     // e.g. 180
  maxPerSession: number;         // e.g. 3
  minSessionsBeforeFirst: number; // e.g. 2 (never in the first session)
};

export class InterstitialPacer {
  private lastShownAt = 0;
  private shownThisSession = 0;
  constructor(private cfg: PacingConfig, private sessionCount: number) {}

  canShow(now = Date.now(), userIsMidTask = false): boolean {
    if (userIsMidTask) return false;
    if (this.sessionCount < this.cfg.minSessionsBeforeFirst) return false;
    if (this.shownThisSession >= this.cfg.maxPerSession) return false;
    return now - this.lastShownAt >= this.cfg.minSecondsBetween * 1000;
  }

  markShown(now = Date.now()) {
    this.lastShownAt = now;
    this.shownThisSession += 1;
  }
}
```

Load the config from remote config with safe defaults (as in `getAdLimits` above) so caps can be tightened without a release.

## Server-side verification (SSV) for rewarded ads

When a reward has real value (currency, extra AI generations, leaderboard boosts), let AdMob call your server and grant there.

Not run — check before use. Follows AdMob's documented SSV scheme as generally known (ECDSA signature over the query string, keys published by Google); check the current SSV docs for the key URL and parameter order.

```ts
// server/admob-ssv.ts (Node 20+)
import { createPublicKey, verify } from "node:crypto";

const KEYS_URL = "https://www.gstatic.com/admob/reward/verifier-keys.json";
let cache: { keys: Record<string, string>; at: number } | null = null;

async function getKey(keyId: string) {
  if (!cache || Date.now() - cache.at > 24 * 3600_000) {
    const json = await (await fetch(KEYS_URL)).json();
    cache = { keys: Object.fromEntries(json.keys.map((k: any) => [String(k.keyId), k.pem])), at: Date.now() };
  }
  return cache.keys[keyId];
}

export async function verifySsv(rawQuery: string): Promise<URLSearchParams | null> {
  // Signature and key_id are the last two params; the signed message is everything before "&signature="
  const sigIndex = rawQuery.indexOf("&signature=");
  if (sigIndex < 0) return null;
  const message = rawQuery.slice(0, sigIndex);
  const params = new URLSearchParams(rawQuery);
  const signature = params.get("signature");
  const keyId = params.get("key_id");
  if (!signature || !keyId) return null;
  const pem = await getKey(keyId);
  if (!pem) return null;
  const ok = verify("sha256", Buffer.from(message), createPublicKey(pem), Buffer.from(signature, "base64url"));
  return ok ? params : null;
}
// Route: GET /api/admob/ssv?... → verifySsv(req.url.split("?")[1]) → grant once per transaction_id
// (store transaction_id with a unique constraint), using custom_data or user_id set on the ad request.
```

Set the user ID / custom data on the rewarded ad (`serverSideVerificationOptions`) so the callback can be matched to your user; never put secrets in custom data.

## Second worked example — a free utility with a "Remove ads" unlock (Flutter)

**App:** an example offline unit and recipe converter with 50k MAU, mostly low-intent search traffic, short sessions (~40 s). Subscriptions don't fit; ads plus a one-off unlock do.

| Decision | Choice | Why |
|---|---|---|
| Formats | One **anchored adaptive banner** at the bottom of the results screen only; **no interstitials** | Sessions are short; interstitials would hurt ratings |
| Placement | Banner below the converter result, with 8 dp padding from the last tappable element, inside the safe area | Avoid accidental clicks and policy warnings |
| Reserve space | A fixed-height container sized to the adaptive banner height before load | No layout jump |
| Remove ads | Non-consumable `remove_ads` at a low one-off price (store-localised), plus "Tip jar" consumables | Converts the small share who use it daily |
| Consent | UMP + Limited Ads accepted; no ATT prompt (not worth it for banners) | Simpler UX; small iOS eCPM loss |
| Kids | Target audience 13+; content rating T | Avoid Families requirements |
| Measurement | ARPDAU, banner viewability, remove-ads conversion, rating trend | Ratings matter more than banner pennies |

If ratings fall after adding the banner, remove it from the main screen and keep it only on a secondary "history" screen.

## Common AI mistakes with mobile ads

| Mistake | Fix |
|---|---|
| Initialises `MobileAds` in `main()` before consent | UMP first, then init |
| Uses real ad unit IDs in debug builds | Google test IDs + test devices |
| Grants the reward in `onAdDismissed` | Earned-reward callback or SSV |
| Shows an interstitial on app launch or on back press | Natural breaks only, never on launch/exit |
| Places a banner flush against the bottom tab bar or a primary button | Spacing, or another screen |
| Forgets `app-ads.txt` and SKAdNetwork IDs | Paperwork checklist |
| Loads ads for Pro users because entitlements load later | Await entitlement first |
| Adds five mediation networks on day one | AdMob alone, then 2–3 bidders with monitoring |

## Pitfalls
- **Initialising the SDK before consent.** Policy breach in EEA/UK; always gather consent first, then init.
- **ATT before UMP.** Users get two prompts in the wrong order and you lose personalised demand. UMP first.
- **Clicking your own live ads / showing ads in dev builds.** Invalid traffic → account limited. Use test IDs and test devices.
- **Missing app-ads.txt** or the wrong developer website in the listing. Serving gets limited.
- **No "Privacy settings" entry.** Users must be able to change consent; reviewers check.
- **Granting rewards on ad close.** Users close early and still get the reward, or the reward is lost on a crash; grant on the earned-reward callback (or SSV).
- **Ads for Pro users** because the entitlement loads after ads init. Await the entitlement check first.
- **Too many mediation adapters** with mismatched versions. Crashes and size bloat; add networks one at a time.
- **Forgetting privacy labels / Data safety** for ad SDKs. Rejections or store warnings.
- **Treating vendor eCPM charts as forecasts.** Use your own first-month numbers.

## Checklist
- [ ] Model check: ads beat subscription at your realistic DAU?
- [ ] AdMob app + ad units created; test IDs in dev; test devices registered.
- [ ] UMP GDPR and US-states messages published; consent gathered before init.
- [ ] iOS: `NSUserTrackingUsageDescription`, ATT after UMP, `SKAdNetworkItems` for every network.
- [ ] app-ads.txt live on the developer website from the store listings.
- [ ] "Privacy settings" row in Settings when required.
- [ ] Rewarded flow grants on earned reward; SSV for valuable rewards.
- [ ] "Remove ads" / Pro entitlement stops all ad loading.
- [ ] Interstitial caps in remote config; none in the first session.
- [ ] Privacy label, Data safety, "Contains ads", Families settings correct.
- [ ] Impression-level revenue logged to analytics.

## Quick reference

| Item | Value |
|---|---|
| RN package | `react-native-google-mobile-ads` (+ `expo-tracking-transparency`), dev build required |
| Flutter package | `google_mobile_ads` 8.0.0 (min Flutter 3.38.1, Xcode 14.1+ per changelog) |
| Consent | UMP SDK; GDPR (EEA/UK/CH) + US states messages; TCF v2.3 from 2026-03-01 |
| No Purpose 1 consent | Limited Ads |
| iOS tracking | ATT + `NSUserTrackingUsageDescription`; `SKAdNetworkItems`; AdAttributionKit |
| Android | "Contains ads", Data safety, `AD_ID` permission, Families policy |
| Seller file | `app-ads.txt` on developer website |
| Rewarded eCPM (tier-1) | ~$15–30 (vendor ranges; US Android ~$16.5, iOS ~$19.6) |
| Rewarded eCPM (global) | ~$8–18 |
| US interstitial | ~$14 |

## FAQ

**How many daily users do I need before ads are worth it?**
Roughly several thousand engaged DAU for meaningful income; under about 2,000 DAU a Pro unlock nearly always earns more, unless it's a game.

**Can I show ads before the consent form?**
No. In the EEA, UK and Switzerland you must gather consent with a certified CMP (UMP) first, then initialise the SDK.

**Do I have to show the ATT prompt?**
Only if you want IDFA-based personalised ads or attribution on iOS. Ads still serve without it, at lower eCPM. Show it after UMP and after some value.

**What is Limited Ads?**
Non-personalised ads with no device identifiers, served when users don't consent to TCF Purpose 1. Revenue and fill drop sharply.

**Rewarded or interstitial first?**
Rewarded: users choose it, it earns the highest eCPM and hurts retention least. Add capped interstitials later only if tests show retention holds.

**Why is my AdMob serving limited?**
Common causes: missing or wrong `app-ads.txt`, invalid traffic (including your own clicks), policy warnings, or a new account still building history. Check the AdMob Policy centre.

**Should a paid utility or security app have ads?**
No. Ads add tracking SDKs and cost trust; use a subscription or lifetime unlock instead.

**How do I make ads look less cheap in a polished app?**
Use rewarded and native formats over banners, style native ad cards with the app's own typography and spacing (still labelled), reserve space so nothing jumps, and keep ads off the first session and the paywall.

**Do I need server-side verification for rewarded ads?**
Only when the reward has value outside the session (currency, AI credits, leaderboard effects). For "one extra slot today" the client callback is enough.

**Does ad income need declaring?**
Yes, in most countries it is ordinary business income (for example UK Self Assessment trading income, US Schedule C, or your EU country's self-employment return). Complete AdMob's tax info so US withholding is handled correctly. [[UK Tax and Business Basics for Selling Software]] walks through one country.

## Unverified / changes fast
- All eCPM figures: vendor/agency blogs (Playwire, MonetizeMore, Appodeal and others) disagree by 2× or more; no official AdMob or AppLovin 2026 benchmarks found. UK-specific figures not found.
- AdMob payment threshold in GBP.
- ATT opt-in rates.
- Exact `react-native-google-mobile-ads` API names (`gatherConsent`, config plugin keys) for the current version, and the current `app_tracking_transparency` plugin version.
- Whether Google changed UMP/TCF requirements after 2026-03.
- SKAdNetwork ID lists (change when networks update them).
- Worked-example revenue figures are illustrative.
- AdMob SSV key URL, signature encoding and parameter layout in the SSV sketch are general knowledge (not re-checked 2026-12-01).

## Real-world references
- [[Platform Policies and Guidelines Directory]] — AdMob, Play Families and Apple ATT policy pages.
- [[Official Documentation Directory]] — AdMob, UMP and AppLovin MAX docs.
- [[Reference Repos - Godot, Unity and Indie Games]] — indie games with real ad integrations.
- AdMob Help, EU user consent: https://support.google.com/admob/answer/9760862
- Google Mobile Ads for React Native (UMP/GDPR): https://developers.google.com/admob/react-native/privacy/gdpr
- `google_mobile_ads` on pub.dev: https://pub.dev/packages/google_mobile_ads
- Apple App Tracking Transparency: https://developer.apple.com/documentation/apptrackingtransparency

## Sources
- https://support.google.com/admob/answer/9760862 — EU user consent and certified CMP requirement (checked 2026-11)
- https://support.google.com/admob/answer/16368266 — TCF v2.3 mandatory for TC strings from 2026-03-01, Limited Ads risk, disclosed vendors / error 1.4 (checked 2026-11)
- https://support.google.com/admob/answer/10113207 — Limited Ads when no Purpose 1 consent (checked 2026-11)
- https://developers.google.com/admob/flutter/privacy/gdpr — UMP in Flutter (checked 2026-11)
- https://developers.google.com/admob/react-native/privacy/gdpr — UMP in React Native (checked 2026-11)
- https://pub.dev/packages/google_mobile_ads/changelog — 8.0.0, min Flutter 3.38.1 (checked 2026-11)
- https://www.playwire.com/blog/admob-ecpm-benchmarks-what-publishers-should-expect — tier-1 and global rewarded ranges (vendor, checked 2026-11)
- https://www.monetizemore.com/blog/how-much-ad-revenue-can-apps-generate/ — 2026 revenue estimates (vendor, checked 2026-11)
- https://developer.apple.com/documentation/apptrackingtransparency — ATT (from knowledge)
- https://support.google.com/admob/answer/9363762 — app-ads.txt (from knowledge)

- https://developers.google.com/admob/android/ssv (general knowledge, not re-fetched)

## Related
- [[Sleek Mobile App UI References]] · [[Performance and App Size]] · [[Mobile Game UI References]]
- [[Monetisation and Payments]] · [[In-app Purchases and Subscriptions]] · [[Dark Patterns and Ethical Monetization]] · [[GDPR and Data Protection for Small Apps]] · [[Shipping to the App Stores]] · [[Analytics Crash Reporting and Experiments]] · [[Mobile Game Trends 2025-2026]] · [[Free vs Pro Feature Splits]] · [[UK Tax and Business Basics for Selling Software]] · [[App Development MOC]]
