---
created: 2026-11-27
updated: 2026-12-01
tags: [app-dev, monetisation, iap, subscriptions]
source: claude-chat
cssclasses: [sec-appdev]
type: guide
summary: "How to sell in-app purchases and subscriptions on iOS and Android in 2026: product setup, StoreKit 2 and Play Billing Library 8/9 code, RevenueCat as the shortcut, server-side verification and notifications, testing and the edge cases reviewers check."
use-when: ["adding a Pro subscription or lifetime unlock to a mobile app", "choosing between RevenueCat and raw StoreKit 2 / Play Billing", "writing the server side that grants entitlements", "testing purchases in sandbox and TestFlight", "handling refunds, grace periods, upgrades and restores"]
stack: [swift, storekit2, kotlin, play-billing, react-native, expo, revenuecat, typescript]
level: intermediate
verified: 2026-11-27
---

# In-app Purchases and Subscriptions

> [!summary] TL;DR
> - **Default for a solo dev:** RevenueCat over StoreKit 2 and Play Billing. Free up to **$2,500 monthly tracked revenue, then 1%** (checked 2026-11). It gives one entitlement model, webhooks, analytics and paywall experiments.
> - **Go raw** (StoreKit 2 + Play Billing Library) only if you are on one platform, want zero vendor fees, or need full control. Budget a week per platform plus server work.
> - **Gate features on an entitlement** (`pro`), never on a product ID. Re-check entitlements at app start and on the server.
> - **The server is the source of truth:** App Store Server Notifications V2 and Google Real-time Developer Notifications (or RevenueCat webhooks) write an `entitlements` table. The client never writes "I'm Pro".
> - **Play Billing Library 8+ is required** to publish Android updates after 2026-08-31; version 9 (9.0.0 on 2026-05-19, 9.1.0 on 2026-06-18) is current and supported until 2028-08-31.
> - **Reviewers test:** visible price and period, restore purchases, Terms and Privacy links, a closable paywall, and that a cancelled purchase is not an error.

## Use this note when
- You are adding a paid tier to a mobile app built with Expo, SwiftUI, Compose or Flutter.
- You need to decide what lives on the client and what lives on the server.
- **Read instead:** [[Store Fees and Alternative Distribution 2026]] for what the stores take, [[Monetisation and Payments]] for which model and price to pick plus paywall design, [[Paywalls and Upgrade Prompts in Desktop Apps]] and [[Licensing and Anti-Piracy]] for desktop, [[Monetisation]] for Roblox game passes.

## Product types

| Type | Apple name | Google name | Use for |
|---|---|---|---|
| One-time, stays forever | Non-consumable | One-time product (non-consumable use) | Lifetime Pro, theme packs, "remove ads" |
| One-time, used up | Consumable | One-time product, consumed | Credits, AI tokens, coins, boosts |
| Auto-renewing | Auto-renewable subscription (in a subscription group) | Subscription with **base plans** and **offers** | Pro monthly/annual |
| Fixed period, no renewal | Non-renewing subscription | Prepaid base plan | Season pass, event access |

**Naming that survives:** use stable, platform-neutral IDs such as `pro_monthly`, `pro_annual`, `pro_lifetime`, `credits_100`. Product IDs can never be reused after deletion on Apple.

**Apple subscription groups:** a user can hold only one subscription per group. Rank levels inside the group (Pro Annual and Pro Monthly at the same level; Pro Plus higher) so upgrades and downgrades work automatically.

**Google base plans and offers:** one subscription (`pro`) can have several base plans (`monthly`, `annual`, `prepaid-30d`) and offers (free trial, intro price, win-back). Each purchase uses an **offer token**.

## Decision guide: RevenueCat or raw?

| If… | Pick | Why |
|---|---|---|
| Expo / React Native or Flutter, both stores | **RevenueCat** | One SDK, one entitlement, cross-platform restore |
| You also sell on the web (Stripe) and want one entitlement | **RevenueCat** (Stripe integration) or your own entitlements table | Unified customer |
| You want paywall A/B tests without app updates | RevenueCat Experiments, Superwall or Adapty | Remote paywalls |
| iOS-only SwiftUI app, simple Pro unlock | **StoreKit 2 directly** + `SubscriptionStoreView` | Very little code, no fee |
| Android-only, simple | Play Billing Library directly | No fee |
| Revenue over ~$100K/month | Re-evaluate: 1% is now real money; raw + your own server may pay off | Cost |
| You need accounting-grade revenue reports fast | RevenueCat or Adapty | Built-in charts |

Alternatives to RevenueCat: **Adapty**, **Qonversion**, **Superwall** (paywalls, often paired with RevenueCat), **Glassfy**. Pick one tool to own each paywall experiment.

## Store setup (both paths)

**App Store Connect**
1. Accept the **Paid Apps agreement**; add bank and tax details. Enrol in the **Small Business Program**.
2. Create a subscription group (`Pro`) and products. Each needs a reference name, product ID, duration, price, and a localized display name and description.
3. Add an introductory offer (free trial or pay-as-you-go) if you want one. Offer codes and promotional offers come later.
4. Fill the **review screenshot** for each product. First-time products must be submitted with an app version.
5. Set the **App Store Server Notifications V2** URL (production and sandbox) to your server or to RevenueCat.
6. Create an **In-App Purchase key** (for the App Store Server API) and keep it in your server secret store only.

**Google Play Console**
1. Set up a payments profile. Upload an `.aab` with the billing permission (the library adds it) to a testing track; products can't be created before that.
2. Create the subscription, base plans and offers; create one-time products.
3. Create a Google Cloud service account with Play Console access (for the Developer API) and a **Pub/Sub topic** for **Real-time Developer Notifications (RTDN)**; link it in Monetization setup.
4. Add **license testers** (Play Console → Settings → License testing).

## Path A: RevenueCat (Expo / React Native)

The full step-by-step setup with code lives in [[Monetisation and Payments]] (`src/lib/purchases.ts`: `configure`, `logIn`, `getOfferings`, `purchasePackage`, `restorePurchases`). Key rules:
- `Purchases.configure` once at start with the **public** SDK key per platform; `Purchases.logIn(<your user id>)` after sign-in so webhooks map to real users.
- Use `react-native-purchases-ui` (`RevenueCatUI.presentPaywallIfNeeded({ requiredEntitlementIdentifier: "pro" })`) if you want server-configured paywalls.
- Listen for changes so the UI updates after a renewal or refund:

Not run — check before use.
```tsx
// src/lib/useEntitlement.ts
import { useEffect, useState } from "react";
import Purchases, { type CustomerInfo } from "react-native-purchases";

export function useIsPro() {
  const [isPro, setIsPro] = useState<boolean | null>(null); // null = still loading
  useEffect(() => {
    const apply = (info: CustomerInfo) => setIsPro(!!info.entitlements.active["pro"]);
    Purchases.getCustomerInfo().then(apply).catch(() => setIsPro(false));
    Purchases.addCustomerInfoUpdateListener(apply);
    return () => { Purchases.removeCustomerInfoUpdateListener(apply); };
  }, []);
  return isPro;
}
```

Server side: the RevenueCat webhook → `entitlements` table pattern (verify the `Authorization` header, idempotency table, re-fetch the subscriber) is in [[Backend Services and Auth]].

## Path B: StoreKit 2 (Swift)

StoreKit 2 (iOS 15+) is async/await, returns **JWS-signed transactions** that the framework verifies for you, and exposes the current entitlements directly. The original StoreKit APIs (`SKPaymentQueue`, receipts, `verifyReceipt`) are deprecated; don't start new code on them.

Not run — check before use.
```swift
// Services/Store.swift
import StoreKit
import Observation

@MainActor @Observable
final class Store {
    private(set) var products: [Product] = []
    private(set) var isPro = false
    private var updatesTask: Task<Void, Never>?

    static let ids = ["pro_monthly", "pro_annual", "pro_lifetime"]

    init() {
        // Transactions can arrive at any time: renewals, Ask to Buy approvals, purchases on other devices, refunds.
        updatesTask = Task { [weak self] in
            for await result in Transaction.updates {
                await self?.handle(result)
            }
        }
    }

    func load() async {
        do {
            products = try await Product.products(for: Self.ids)
                .sorted { $0.price < $1.price }
        } catch {
            products = []          // show "Store unavailable, try again" rather than an empty paywall
        }
        await refreshEntitlements()
    }

    /// appAccountToken links the purchase to your backend user (a UUID you store per user).
    func buy(_ product: Product, appAccountToken: UUID) async throws -> Bool {
        let result = try await product.purchase(options: [.appAccountToken(appAccountToken)])
        switch result {
        case .success(let verification):
            await handle(verification)
            return isPro
        case .userCancelled, .pending:
            return false           // pending = Ask to Buy / SCA; Transaction.updates delivers it later
        @unknown default:
            return false
        }
    }

    func restore() async throws {
        try await AppStore.sync()  // shows a sign-in prompt; only call from a user tap
        await refreshEntitlements()
    }

    private func handle(_ result: VerificationResult<Transaction>) async {
        guard case .verified(let transaction) = result else { return }  // unverified: ignore
        await refreshEntitlements()
        await transaction.finish()                                        // always finish
    }

    func refreshEntitlements() async {
        var pro = false
        for await result in Transaction.currentEntitlements {
            if case .verified(let t) = result,
               t.revocationDate == nil,
               Self.ids.contains(t.productID) {
                pro = true
            }
        }
        isPro = pro
    }
}
```

SwiftUI ships ready-made store views (iOS 17+): `SubscriptionStoreView(groupID:)` and `ProductView(id:)` render compliant paywalls with prices, terms and restore. Add `.subscriptionStorePolicyDestination(url:for:)` for Terms and Privacy and `.storeButton(.visible, for: .restorePurchases)`.

**Local testing:** add a **StoreKit configuration file** (File → New → StoreKit Configuration File, synced from App Store Connect) and select it in the scheme. You can speed up renewals, force failures, and test refunds and Ask to Buy without a network. Then test with **sandbox accounts** on TestFlight.

## Path C: Play Billing Library (Kotlin)

Version 8 removed old APIs (for example `queryPurchaseHistoryAsync`) and added automatic service reconnection; version 9 is current. Check the release notes for exact method shapes before copying.

Not run — check before use. (Shape follows Billing Library 8; confirm against the 9.x reference.)
```kotlin
// billing/BillingRepository.kt
class BillingRepository(context: Context, private val onPro: (Boolean) -> Unit) : PurchasesUpdatedListener {

    private val client = BillingClient.newBuilder(context)
        .setListener(this)
        .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
        .enableAutoServiceReconnection()        // Billing Library 8+
        .build()

    fun connect(onReady: () -> Unit) {
        client.startConnection(object : BillingClientStateListener {
            override fun onBillingSetupFinished(result: BillingResult) {
                if (result.responseCode == BillingClient.BillingResponseCode.OK) onReady()
            }
            override fun onBillingServiceDisconnected() { /* auto-reconnect handles it */ }
        })
    }

    fun loadSubscription(onLoaded: (ProductDetails?) -> Unit) {
        val params = QueryProductDetailsParams.newBuilder()
            .setProductList(listOf(
                QueryProductDetailsParams.Product.newBuilder()
                    .setProductId("pro")
                    .setProductType(BillingClient.ProductType.SUBS)
                    .build()))
            .build()
        client.queryProductDetailsAsync(params) { _, result ->
            onLoaded(result.productDetailsList.firstOrNull())
        }
    }

    fun buy(activity: Activity, details: ProductDetails, basePlanId: String, obfuscatedUserId: String) {
        val offer = details.subscriptionOfferDetails
            ?.firstOrNull { it.basePlanId == basePlanId } ?: return
        val flow = BillingFlowParams.newBuilder()
            .setProductDetailsParamsList(listOf(
                BillingFlowParams.ProductDetailsParams.newBuilder()
                    .setProductDetails(details)
                    .setOfferToken(offer.offerToken)
                    .build()))
            .setObfuscatedAccountId(obfuscatedUserId)   // hash of your user id, never an email
            .build()
        client.launchBillingFlow(activity, flow)
    }

    override fun onPurchasesUpdated(result: BillingResult, purchases: MutableList<Purchase>?) {
        if (result.responseCode != BillingClient.BillingResponseCode.OK || purchases == null) return
        purchases.filter { it.purchaseState == Purchase.PurchaseState.PURCHASED }.forEach { p ->
            // Send p.purchaseToken to YOUR server: it verifies with the Play Developer API,
            // grants the entitlement, then acknowledges. Unacknowledged purchases are refunded after 3 days.
            sendTokenToServer(p.purchaseToken, p.products)
        }
    }

    fun refresh() {
        client.queryPurchasesAsync(
            QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.SUBS).build()
        ) { _, list -> onPro(list.any { it.purchaseState == Purchase.PurchaseState.PURCHASED }) }
    }

    private fun sendTokenToServer(token: String, products: List<String>) { /* POST to /api/play/verify */ }
}
```

**Testing:** license testers get test cards (always approves, always declines, slow). Renewals are accelerated (a monthly sub renews every few minutes, up to six times). Test on an internal track build signed by Play.

## The server side (raw path)

```mermaid
sequenceDiagram
    participant App
    participant Store as App Store / Google Play
    participant S as Your server
    participant DB as entitlements table
    App->>Store: purchase
    Store-->>App: signed transaction / purchase token
    App->>S: POST transaction or token + user JWT
    S->>Store: verify (App Store Server API / Play Developer API)
    S->>DB: upsert tier, expires_at
    S-->>App: entitlement
    Store-->>S: later: renewal, refund, billing issue (ASSN V2 / RTDN)
    S->>DB: update
```

### Apple: App Store Server Notifications V2

Not run — check before use. (Uses Apple's official `@apple/app-store-server-library`; check its README for the current constructor.)
```ts
// app/api/webhooks/apple/route.ts (Next.js Route Handler)
import { SignedDataVerifier, Environment } from "@apple/app-store-server-library";
import { readFileSync } from "node:fs";
import { grantFromAppleTransaction, alreadyProcessed } from "@/lib/entitlements";

const roots = [readFileSync("certs/AppleRootCA-G3.cer")];            // download from apple.com/certificateauthority
const verifier = new SignedDataVerifier(
  roots, true,
  process.env.APPLE_ENV === "production" ? Environment.PRODUCTION : Environment.SANDBOX,
  process.env.APPLE_BUNDLE_ID!,                                        // com.yourname.app
  Number(process.env.APPLE_APP_ID),                                    // required in production
);

export async function POST(req: Request) {
  const { signedPayload } = await req.json();
  let n;
  try { n = await verifier.verifyAndDecodeNotification(signedPayload); }
  catch { return new Response("bad signature", { status: 400 }); }

  if (await alreadyProcessed(n.notificationUUID!)) return new Response("ok");

  const signedTx = n.data?.signedTransactionInfo;
  if (signedTx) {
    const tx = await verifier.verifyAndDecodeTransaction(signedTx);
    // tx.appAccountToken = the UUID you passed at purchase -> your user
    // n.notificationType: SUBSCRIBED, DID_RENEW, DID_FAIL_TO_RENEW, EXPIRED, REFUND, REVOKE, GRACE_PERIOD_EXPIRED...
    await grantFromAppleTransaction(tx, n.notificationType!);
  }
  return new Response("ok");   // non-2xx makes Apple retry
}
```

For a purchase the app reports directly, call the **App Store Server API** (`Get Transaction Info` / `Get All Subscription Statuses`) with your In-App Purchase key rather than trusting the client.

### Google: Real-time Developer Notifications

Not run — check before use.
```ts
// app/api/webhooks/google/route.ts  (Pub/Sub push subscription -> this URL)
import { google } from "googleapis";
const auth = new google.auth.GoogleAuth({ scopes: ["https://www.googleapis.com/auth/androidpublisher"] });
const play = google.androidpublisher({ version: "v3", auth });

export async function POST(req: Request) {
  // Configure the push subscription with OIDC auth and verify the bearer token here (omitted for brevity).
  const body = await req.json();
  const msg = JSON.parse(Buffer.from(body.message.data, "base64").toString("utf8"));
  const sub = msg.subscriptionNotification;
  if (!sub) return new Response("ok");                     // test or one-time notifications handled elsewhere

  const { data } = await play.purchases.subscriptionsv2.get({
    packageName: msg.packageName,
    token: sub.purchaseToken,
  });
  // data.subscriptionState e.g. SUBSCRIPTION_STATE_ACTIVE, _IN_GRACE_PERIOD, _ON_HOLD, _EXPIRED
  // data.externalAccountIdentifiers?.obfuscatedExternalAccountId -> your user
  // data.lineItems[0].expiryTime
  await upsertEntitlementFromPlay(data);
  if (data.acknowledgementState === "ACKNOWLEDGEMENT_STATE_PENDING") {
    await play.purchases.subscriptions.acknowledge({
      packageName: msg.packageName, subscriptionId: data.lineItems![0].productId!, token: sub.purchaseToken,
    });
  }
  return new Response("ok");
}
```

## Subscription states to handle

| State | Apple signal | Google signal | What to do |
|---|---|---|---|
| Active | `SUBSCRIBED`, `DID_RENEW` | `SUBSCRIPTION_STATE_ACTIVE` | Grant Pro |
| Billing retry / grace period | `DID_FAIL_TO_RENEW` with grace period | `IN_GRACE_PERIOD` | **Keep Pro**; show "update payment method" |
| On hold / account hold | `EXPIRED` after retry | `ON_HOLD` | Remove Pro, keep data, show fix link |
| Cancelled but not expired | `DID_CHANGE_RENEWAL_STATUS` (auto-renew off) | `CANCELED` with future expiry | Keep Pro until expiry; offer a win-back later |
| Refunded / revoked | `REFUND`, `REVOKE` (Family Sharing) | voided purchase | Remove access; never delete user data |
| Upgraded / downgraded | `DID_CHANGE_RENEWAL_PREF` | new purchase token, `linkedPurchaseToken` | Replace the old record |
| Price increase | `PRICE_INCREASE` | price-change state | Show the consent sheet where required |

Turn on **billing grace periods** in both consoles. RevenueCat's data shows Android billing failures cause about a third of Play cancellations, so grace periods and retries recover real money (see [[Monetisation and Payments]]).

## Path D: .NET MAUI (for a C# developer)

There is no first-party Microsoft purchase API for MAUI. Options:

| Option | Notes |
|---|---|
| Community plugin `Plugin.InAppBilling` (James Montemagno) | Wraps StoreKit and Play Billing; check it supports Play Billing Library 8+ and .NET 10/11 before relying on it (**unverified** for 2026-11) |
| RevenueCat via community bindings | No official RevenueCat MAUI SDK found (**unverified**); bindings may lag native SDK releases |
| Platform code per target | Call StoreKit 2 (via Swift interop or bindings) and Play Billing (Java/Kotlin bindings) from `Platforms/iOS` and `Platforms/Android` | Most control, most work |

Whatever the client, keep the server side identical: App Store Server Notifications V2 + RTDN (or RevenueCat webhooks) write the `entitlements` table, and the app reads it. This is one reason the vault recommends Expo for small companions (see [[Choosing an App Stack]]).

## Worked example

**Product:** "Remote Pro", a $1.99 **non-consumable** (the matching local tier, e.g. £1.99 or €1.99, elsewhere) in the Expo phone companion for an example screenshot-tool tray app. It also unlocks if the paired PC reports an active desktop Pro licence. No accounts in v1.

**Step 1 — store products.** App Store Connect: non-consumable `remote_pro`, price tier for $1.99 (store-generated local prices for other regions), review screenshot of the paywall. Play Console: one-time product `remote_pro`, same price. RevenueCat: entitlement `remote_pro` attached to both products; offering `default` with one package `lifetime`.

**Step 2 — anonymous users are fine.** Without accounts, RevenueCat creates an anonymous app user ID. Restore works through the store account (Apple ID / Google account), which is what users expect for a one-off unlock. If you add accounts later, call `Purchases.logIn(userId)` and RevenueCat merges the anonymous purchases.

**Step 3 — one function decides access.**

Not run — check before use.

```ts
// src/lib/access.ts
import Purchases from "react-native-purchases";
import { getPairedDesktopEntitlement } from "@/companion/entitlement"; // asks the PC over the paired LAN link

export type Access = { pro: boolean; via: "store" | "desktop" | null };

export async function resolveAccess(): Promise<Access> {
  try {
    const info = await Purchases.getCustomerInfo();
    if (info.entitlements.active["remote_pro"]) return { pro: true, via: "store" };
  } catch { /* offline: fall through to cached value below */ }

  const desktop = await getPairedDesktopEntitlement().catch(() => null);
  if (desktop?.pro) return { pro: true, via: "desktop" };

  return { pro: false, via: null };
}
```

Cache the last `Access` with a timestamp in AsyncStorage (not a secret, just a convenience) so the app works offline for a few days.

**Step 4 — paywall copy that passes review.** "Remote Pro — $1.99, one-time purchase. Unlocks remote capture, capture history and timed shots. Already have Pro on your PC? It unlocks this automatically when paired." Buttons: Buy, Restore Purchases, Terms, Privacy, close (X). No link to buy the desktop licence from inside the iOS app.

**Step 5 — the desktop-licence unlock and Apple's rules.** Recognising a licence bought elsewhere is common ("multiplatform services", guideline 3.1.3(b)), as long as the iOS app also offers the item via IAP and doesn't steer users to buy outside. That's why the $1.99 IAP exists even though most users will unlock via the PC. **Check the current 3.1.3 wording before submitting.**

**Step 6 — test matrix.**

| Case | Expected |
|---|---|
| Buy in sandbox | Pro immediately; `purchase_completed` event |
| Cancel the purchase sheet | No error shown; `paywall_closed` |
| Delete and reinstall, tap Restore | Pro returns |
| Second phone, same Apple ID / Google account, Restore | Pro |
| Refund (Play test card / StoreKit config "Refund") | Pro removed at next launch |
| Paired PC with desktop Pro, no IAP | Pro via desktop |
| Unpaired after that | Pro removed (unless bought via IAP) |
| Offline launch with cached Pro | Pro stays for the grace window |

## What great looks like (purchase acceptance bar)

- [ ] **Paywall loads instantly** from cached offerings; if the store is unreachable it says so with a retry, never an empty screen or a spinner forever.
- [ ] **Prices come from the store** (`product.displayPrice`, `formattedPrice`, RevenueCat `priceString`), with per-period equivalents ("£2.49/month, billed yearly") computed from store values.
- [ ] **Every state has UI:** loading, ready, purchasing, pending (Ask to Buy / SCA), success, cancelled (silent), failed (plain-language reason), already owned, restored, nothing to restore.
- [ ] **Success feels good:** a haptic, a short confirmation, and the unlocked feature visibly appears; no app restart needed.
- [ ] **Entitlements update live** on renewal, refund, expiry, Family Sharing revoke and purchases from another device.
- [ ] **Server and client agree** within a minute of any store event (webhook-driven), and server-gated features check the server.
- [ ] **Manage subscription** is one tap from Settings (`.manageSubscriptionsSheet` / Play subscriptions deep link).
- [ ] **Accessible paywall:** plan options are real buttons with labels that include price and period; works at the largest text size; close button reachable and labelled.
- [ ] **Honest design:** visible close, no fake countdowns, no pre-selected expensive plan hidden in small print, trial end date stated ([[Dark Patterns and Ethical Monetization]]).
- [ ] **Visual polish** comparable to the paywalls in [[Sleek Mobile App UI References]]: one clear headline, 3 benefits, plan cards with the recommended plan highlighted, consistent with the app's theme in light and dark mode.

## Path E: Flutter

Two common options: `purchases_flutter` (RevenueCat) or the first-party `in_app_purchase` plugin (raw StoreKit/Play Billing with your own server).

Not run — check before use. API names follow `purchases_flutter` as generally known; check the current package docs.

```dart
// lib/purchases/purchases_service.dart
import 'dart:io';
import 'package:purchases_flutter/purchases_flutter.dart';

class PurchasesService {
  static const entitlement = 'pro';

  Future<void> init(String? appUserId) async {
    final key = Platform.isIOS ? const String.fromEnvironment('RC_IOS_KEY')
                               : const String.fromEnvironment('RC_ANDROID_KEY'); // public SDK keys
    await Purchases.configure(PurchasesConfiguration(key)..appUserID = appUserId);
  }

  Stream<bool> watchIsPro() async* {
    yield _isPro(await Purchases.getCustomerInfo());
    final controller = StreamController<bool>();
    void listener(CustomerInfo info) => controller.add(_isPro(info));
    Purchases.addCustomerInfoUpdateListener(listener);
    yield* controller.stream;
  }

  Future<bool> buy(Package p) async {
    try {
      final result = await Purchases.purchasePackage(p);
      return _isPro(result.customerInfo);
    } on PlatformException catch (e) {
      if (PurchasesErrorHelper.getErrorCode(e) == PurchasesErrorCode.purchaseCancelledError) {
        return false;                 // cancelled: not an error, show nothing
      }
      rethrow;                        // show a plain-language message
    }
  }

  bool _isPro(CustomerInfo info) => info.entitlements.active.containsKey(entitlement);
}
```

(Imports for `StreamController` and `PlatformException` come from `dart:async` and `package:flutter/services.dart`.) Expose `watchIsPro()` through a Riverpod `StreamProvider` so every gated widget rebuilds when the entitlement changes.

## StoreKit 2 SwiftUI paywall with the system view

Not run — check before use.

```swift
import StoreKit
import SwiftUI

struct ProPaywall: View {
    @Environment(\.dismiss) private var dismiss
    var body: some View {
        SubscriptionStoreView(groupID: "YOUR_GROUP_ID") {
            VStack(spacing: 12) {
                Image(systemName: "sparkles").font(.system(size: 44)).foregroundStyle(.tint)
                Text("Plan faster with Pro").font(.largeTitle.bold())
                VStack(alignment: .leading, spacing: 6) {
                    Label("Unlimited loadouts", systemImage: "infinity")
                    Label("Sync across devices", systemImage: "arrow.triangle.2.circlepath")
                    Label("Event reminders", systemImage: "bell")
                }
            }
            .padding()
        }
        .subscriptionStoreControlStyle(.prominentPicker)
        .storeButton(.visible, for: .restorePurchases)
        .subscriptionStorePolicyDestination(url: URL(string: "https://example.app/terms")!, for: .termsOfService)
        .subscriptionStorePolicyDestination(url: URL(string: "https://example.app/privacy")!, for: .privacyPolicy)
        .onInAppPurchaseCompletion { _, result in
            if case .success(.success(_)) = result { dismiss() }
        }
    }
}
```

The system view handles localised prices, trial text, eligibility for introductory offers and accessibility, which removes a whole class of review rejections.

## Consumables: a server-side credit ledger

Credits (AI generations, coins, hints) must be granted exactly once per store transaction and spent on the server.

Not run — check before use.

```sql
create table public.credit_ledger (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  delta int not null,                          -- +100 on purchase, -1 per use
  reason text not null check (reason in ('purchase','spend','refund','promo')),
  store_txn_id text unique,                    -- unique: a transaction can grant only once
  created_at timestamptz not null default now()
);
alter table public.credit_ledger enable row level security;
create policy "ledger: read own" on public.credit_ledger
  for select to authenticated using ((select auth.uid()) = user_id);

create view public.credit_balance with (security_invoker = true) as
  select user_id, coalesce(sum(delta), 0)::int as balance
  from public.credit_ledger group by user_id;

-- Spend atomically from a server function (service role or security definer with checks)
create or replace function public.spend_credit(p_user uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare bal int;
begin
  perform pg_advisory_xact_lock(hashtext(p_user::text));        -- serialise spends per user
  select coalesce(sum(delta), 0) into bal from public.credit_ledger where user_id = p_user;
  if bal < 1 then return false; end if;
  insert into public.credit_ledger (user_id, delta, reason) values (p_user, -1, 'spend');
  return true;
end $$;
```

On refund notifications (Apple `REFUND`, Play voided purchases), insert a negative `refund` row; allow balances to go negative rather than deleting history. On Apple, consumables need `finish()` only after the server has recorded the grant.

## Offers, family sharing and price changes

| Feature | Apple | Google | Notes |
|---|---|---|---|
| Free trial / intro price | Introductory offer per subscription group (once per user per group) | Offer on a base plan, eligibility rules | Show the trial end date and price after |
| Promo for existing/lapsed users | Promotional offers (signed by your server); win-back offers (iOS 18+) | Developer-determined offers; win-back offers | Target only users with a fixed reason to return |
| Codes | Offer codes (subscriptions and, since 2025, other IAP types — **unverified**) | Promo codes | Good for creators and support |
| Family Sharing | Opt-in per product; `REVOKE` when removed | Family library for some products | Decide before launch; can't easily undo |
| Price increases | Notice to users; consent required above thresholds/in some regions | Price-change flow with opt-in or opt-out depending on size and region | Consider grandfathering existing subscribers |
| Upgrades / downgrades | Ranks in the subscription group; upgrade immediate, downgrade at renewal | Replacement modes (`WITH_TIME_PRORATION`, `CHARGE_FULL_PRICE`, etc.) | Test each path |

## Second worked example — an AI photo app with subscription plus credits

**App:** an example Expo app that generates stylised portraits. Costs per generation are real (GPU/API), so pricing mixes a subscription and consumable top-ups.

| Product | Type | Grants |
|---|---|---|
| `studio_monthly`, `studio_annual` | Auto-renewing subscription (group "Studio") | Entitlement `studio`: 100 generations/month, HD export |
| `credits_20`, `credits_60` | Consumable | +20 / +60 credits in the ledger |

1. **Server owns usage:** the AI proxy route checks the JWT, then either the monthly allowance (from `entitlements` + a usage counter reset per billing period) or `spend_credit()`. Never trust a client counter ([[Building with AI]]).
2. **Grants:** RevenueCat webhook `NON_RENEWING_PURCHASE` (consumables) inserts a ledger row keyed by the store transaction ID; `INITIAL_PURCHASE`/`RENEWAL` resets the monthly allowance.
3. **Refunds:** negative ledger entry; if the balance goes negative, block new generations until topped up, but keep the user's existing images.
4. **Paywall placements:** when the free 3 generations are used (`feature_gate`), and in Settings. The paywall shows both the subscription and the top-up packs, with the subscription recommended.
5. **Review notes:** a demo account with credits; explain that generations run on the server and what content filters apply (Apple 1.2 user-generated content and AI guidelines; content moderation on outputs).
6. **Analytics:** `generation_requested`, `generation_failed {reason}`, `credits_purchased`, `allowance_exhausted`; AI cost per paying user per month on a dashboard.

## Common AI mistakes in purchase code

| Mistake | Fix |
|---|---|
| Uses StoreKit 1 (`SKPaymentQueue`, `verifyReceipt`) | StoreKit 2 + App Store Server API |
| Forgets `transaction.finish()` or Play acknowledgement | Finish after granting; acknowledge within 3 days (RevenueCat does it) |
| Shows an error alert when the user cancels | Treat cancellation as a normal outcome |
| Gates features on product IDs scattered through the UI | One entitlement check (`pro`) |
| Hard-codes "$4.99/month" text | Store-provided localised strings |
| Grants consumables on the client and stores the balance locally | Server ledger with unique transaction IDs |
| Doesn't listen for `Transaction.updates` at launch | Start the listener in the app's init |
| Uses `queryPurchaseHistoryAsync` | Removed in Billing Library 8; use `queryPurchasesAsync` + server records |
| Paywall without Restore / Terms / Privacy | Required for review |

## Pitfalls
- **Unlocking from the purchase callback only.** Refunds, renewals and other devices change state later. Listen to `Transaction.updates` / `addCustomerInfoUpdateListener` and re-check at launch.
- **Not finishing (Apple) or not acknowledging (Google).** Unfinished StoreKit transactions are re-delivered forever; unacknowledged Play purchases are **refunded automatically after 3 days**.
- **Treating a cancel as an error.** Show nothing; log `paywall_closed`, not a crash.
- **Hiding Restore.** Apple rejects paywalls without a working Restore button.
- **Using emails as account identifiers** in `obfuscatedAccountId` or analytics. Use a hash or your user UUID.
- **Judging churn from sandbox.** Renewals are accelerated to minutes.
- **Mixing consumables with entitlements.** Credits belong in a server-side balance, granted once per transaction ID (idempotent), not in "isPro".
- **Testing in Expo Go.** Native purchase SDKs need a development build; Expo Go only has RevenueCat's Preview API mode.
- **Forgetting the Billing Library deadline.** Version 7 can't publish updates after 2026-08-31.
- **Client-side receipt validation as security.** It stops casual users, not attackers. Server verification is what counts.

## Checklist
- [ ] Paid Apps agreement, banking, tax done; Small Business Program enrolled.
- [ ] Products created on both stores with matching IDs; subscription group ranked.
- [ ] Entitlement `pro` mapped to every product that unlocks Pro.
- [ ] App logs in the user to RevenueCat / passes `appAccountToken` / `obfuscatedAccountId`.
- [ ] Server endpoint for ASSN V2 and RTDN (or RevenueCat webhook) verified, idempotent, returns 200.
- [ ] Grace period enabled on both stores.
- [ ] Paywall shows price, period, trial terms, auto-renew text, Restore, Terms, Privacy, a close button.
- [ ] Tested: buy, cancel, restore on a second device, refund, renewal, billing failure, upgrade.
- [ ] Release build tested on TestFlight and a Play internal track.
- [ ] Analytics: `paywall_viewed`, `purchase_completed` from the server event (see [[Analytics Crash Reporting and Experiments]]).

## Quick reference

| Task | Apple | Google | RevenueCat |
|---|---|---|---|
| Load products | `Product.products(for:)` | `queryProductDetailsAsync` | `Purchases.getOfferings()` |
| Buy | `product.purchase(options:)` | `launchBillingFlow` | `Purchases.purchasePackage` |
| Current access | `Transaction.currentEntitlements` | `queryPurchasesAsync` | `getCustomerInfo().entitlements.active` |
| Live changes | `Transaction.updates` | `PurchasesUpdatedListener` + RTDN | `addCustomerInfoUpdateListener` |
| Restore | `AppStore.sync()` | `queryPurchasesAsync` | `restorePurchases()` |
| Link to user | `appAccountToken` (UUID) | `setObfuscatedAccountId` | `Purchases.logIn(id)` |
| Server events | App Store Server Notifications V2 | RTDN via Pub/Sub | Webhooks |
| Manage subscription | `.manageSubscriptionsSheet` | Deep link to Play subscriptions | `showManageSubscriptions()` |
| Local test | StoreKit configuration file | License testers | Sandbox toggle |

## FAQ

**RevenueCat or raw StoreKit/Play Billing?**
RevenueCat for cross-platform apps and anything with subscriptions: free until $2,500 monthly tracked revenue, then 1%. Raw APIs make sense for a single-platform app with a simple unlock.

**Do I need a server for in-app purchases?**
Not for a simple non-consumable with RevenueCat or StoreKit 2's local verification. You need one for subscriptions that gate server features, consumable credits, or cross-device entitlements tied to your own accounts.

**What happens if I don't acknowledge a Play purchase?**
Google refunds it automatically after 3 days. RevenueCat acknowledges for you.

**Which Play Billing Library version do I need?**
8 or later to publish updates after 2026-08-31; 9 is current and supported until 2028-08-31.

**Can I unlock features bought on my website inside the iOS app?**
Generally yes for multiplatform services, as long as you also offer the item through IAP in the app and don't steer users to outside purchases except where the rules allow (US link-outs). Check guidelines 3.1.1 and 3.1.3.

**How do I test subscription renewals quickly?**
StoreKit configuration files and Apple sandbox accelerate renewals to minutes; Play license testers renew monthly subscriptions every few minutes, up to six times.

**Should a lifetime unlock be a non-consumable or a subscription?**
A non-consumable. It restores through the store account and needs no renewal handling.

**What store fee applies to my purchases?**
About 15% for small developers on both stores (Apple Small Business Program; Play's 10% service + 5% billing fee). Details in [[Store Fees and Alternative Distribution 2026]].

**Should I build my own paywall or use the system / RevenueCat paywall?**
System (`SubscriptionStoreView`) or RevenueCat Paywalls get you a compliant, localised, accessible paywall in an hour and allow remote changes. Build your own when the brand matters a lot, then check it against the acceptance bar above.

**How do I handle Ask to Buy or pending payments?**
Treat `.pending` (StoreKit) and `PENDING` purchase state (Play) as "waiting for approval": show a calm message, don't unlock, and let the update listener grant access when approved.

**Flutter: `in_app_purchase` or `purchases_flutter`?**
`purchases_flutter` (RevenueCat) for subscriptions across both stores with little server work; `in_app_purchase` when you want no vendor and will build server verification yourself.

## Unverified / changes fast
- Exact Play Billing Library 9 method signatures (code above follows version 8's shape).
- `@apple/app-store-server-library` constructor arguments in its current release.
- RevenueCat pricing ($2,500 MTR free, then 1%): the older `/plans` page still showed $1,000; the pricing page shows $2,500.
- Unity forum mention of a "December 2026" deadline for Billing Library 9 (Google's table says 2028-08-31).
- Whether Apple's StoreKit got new purchase APIs at WWDC26 (not checked in this pass).
- MAUI purchase options (`Plugin.InAppBilling` support for Billing Library 8+, RevenueCat bindings).
- Exact guideline 3.1.3(b) wording for multiplatform unlocks.
- `purchases_flutter` API names, `SubscriptionStoreView` modifiers, offer codes for non-subscription IAPs, and Play replacement-mode names are general knowledge (not re-checked 2026-12-01).
- Play Billing Library deadlines re-checked 2026-12-01 (v7 cut-off 2026-08-31 with extension to 2026-11-01; v8 until 2027-08-31; v9 until 2028-08-31).

## Real-world references
- [[Platform Policies and Guidelines Directory]] — App Review 3.1.x and Play payments policy.
- [[Reference Repos - Mobile Apps]] — apps with real paywall and restore flows.
- [[Official Documentation Directory]] — StoreKit, Play Billing and RevenueCat docs.
- StoreKit documentation: https://developer.apple.com/documentation/storekit
- Google Play Billing integration guide: https://developer.android.com/google/play/billing/integrate
- RevenueCat docs: https://www.revenuecat.com/docs
- App Store Server Notifications: https://developer.apple.com/documentation/appstoreservernotifications

## Sources
- https://www.revenuecat.com/pricing — free to $2,500 MTR, then 1% (checked 2026-11)
- https://www.revenuecat.com/blog/company/navigating-revenuecats-new-pricing-for-existing-users/ — 2023 pricing change (2026-11)
- https://developer.android.com/google/play/billing/deprecation-faq — v7/v8/v9 deadlines (2026-11)
- https://www.revenuecat.com/blog/engineering/play-billing-v9 — Billing Library 9 release (2026-11)
- https://revenuecat.com/blog/engineering/play-billing-8-migration/ — v8 removed and added APIs (2026-11)
- https://www.revenuecat.com/docs/getting-started/installation/expo — Expo setup, Preview API mode (2026-11)
- https://www.revenuecat.com/docs/integrations/webhooks — webhook retries and fields (2026-11)
- https://developer.apple.com/storekit/ — StoreKit 2 overview (from general knowledge; not re-fetched)
- https://developer.apple.com/documentation/appstoreservernotifications — ASSN V2 (not re-fetched)
- https://github.com/apple/app-store-server-library-node — server library (not re-fetched)
- https://developer.android.com/google/play/billing/rtdn-reference — RTDN payloads (not re-fetched)

- https://www.revenuecat.com/docs/getting-started/installation/flutter (general knowledge, not re-fetched)
- https://developer.apple.com/documentation/storekit/subscriptionstoreview (general knowledge, not re-fetched)

## Related
- [[Sleek Mobile App UI References]] · [[Building with AI]] · [[Mobile App Build Walkthrough with Flutter]]
- [[Store Fees and Alternative Distribution 2026]] · [[Monetisation and Payments]] · [[Backend Services and Auth]] · [[Shipping to the App Stores]] · [[Mobile App Build Walkthrough with Expo]] · [[Analytics Crash Reporting and Experiments]] · [[Free vs Pro Feature Splits]] · [[Dark Patterns and Ethical Monetization]] · [[App Development MOC]]
