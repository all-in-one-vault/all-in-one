---
created: 2026-12-01
updated: 2026-12-01
tags: [selling, browser-extensions, plugins, vscode, jetbrains, obsidian, figma, licensing]
source: claude-chat
cssclasses: [sec-selling]
type: guide
summary: "How to charge for a browser extension or an editor/design-tool plugin when most of these stores have no payments: a store-by-store table (Chrome, Firefox, Edge, Safari, VS Code/Open VSX, JetBrains 85/15, Obsidian, Figma 15%, Raycast, WordPress.org, Roblox Studio, Blender), the three ways to get paid (store-native, own checkout + licence such as ExtensionPay at 5% on Stripe, account-based SaaS), who handles VAT and sales tax in each case side by side for UK / US / EU, entitlement-check code for an MV3 extension, a VS Code extension and a JetBrains plugin, a tested payout comparison script, policy traps per store, and worked examples for a Chrome productivity extension and a VS Code + JetBrains plugin pair."
use-when: ["planning how to make money from a browser extension", "selling a VS Code, JetBrains, Obsidian or Figma plugin", "choosing between ExtensionPay, a merchant of record and a store's own payments", "adding a Pro unlock to an extension or plugin without breaking store rules", "working out who owes VAT or sales tax on plugin sales"]
stack: [typescript, chrome-mv3, vscode-api, kotlin, intellij-platform, python]
level: intermediate
verified: 2026-12-01
---

# Selling Browser Extensions and Editor Plugins - Chrome, Firefox, VS Code, JetBrains, Obsidian and Figma

> Store policies and fees change; re-read each store's current developer terms before building a paywall. Not tax advice.

> [!summary] TL;DR
> - **Most extension and plugin stores don't sell anything for you.** Chrome Web Store, Firefox Add-ons, Edge Add-ons, the VS Code Marketplace, Open VSX, Obsidian's directory and Raycast's store list free items only (Chrome's own payments were retired years ago). You take payment elsewhere and unlock features with a licence or an account.
> - **Stores that do sell:** **JetBrains Marketplace** (paid plugins; JetBrains keeps **15%**, handles billing, licensing and tax), **Figma Community** (flat **15%** including processing; minimum $2; one-time or subscription; approved sellers only, and new-seller approvals have been limited), **Apple App Store** for Safari web extensions (15% small business / 30%), **Roblox Creator Store** for Studio plugins (USD 4.99–249.99).
> - **Three ways to get paid elsewhere:** (1) **own checkout + licence key** (a merchant of record such as Paddle or Polar, or **ExtensionPay**: 5% on top of Stripe, supports Chrome, Firefox, Edge and other Chromium browsers, one-time and subscriptions); (2) **account-based SaaS**: the plugin is free, the paid value is a server feature (sync, AI, publishing); (3) **store-native** where it exists.
> - **Tax depends on who is the seller of record:** with ExtensionPay or direct Stripe *you* are, so UK VAT (registration over £90k), EU VAT via OSS from the first cross-border sale for non-EU sellers, and US state sales tax once you cross nexus thresholds are your job; with an MoR or a selling store, they handle it.
> - **Client code can be read and patched,** so a client-only Pro check is a speed bump. Put valuable Pro features behind your server, or accept some piracy for cheap one-time unlocks ([[Licensing and Anti-Piracy]]).
> - **Policy traps:** no remotely hosted code in MV3 extensions; WordPress.org bans "trialware" locked inside the plugin; Obsidian bans client-side telemetry and self-updaters and requires disclosing network use and payments; listings must describe paid features honestly.

## Use this note when

- You built (or plan) a browser extension, an editor plugin, or a design/creative-tool plugin and want income from it.
- You are choosing a payment rail for an extension or plugin.
- A store reviewer rejected or flagged a paywall.

Read instead:
- Building the extension itself (MV3, permissions, cross-browser) → [[Browser Extensions Build Guide]] and [[Template - Chrome MV3 Extension]].
- Building VS Code and Obsidian plugins → [[VS Code and Obsidian Plugins Build Guide]], [[Template - VS Code Extension]], [[Template - Obsidian Plugin]].
- Figma, Blender and Roblox Studio plugin builds and their stores → [[Figma, Blender and Roblox Studio Plugins Build Guide]].
- Raycast and PowerToys extensions → [[Raycast and PowerToys Command Palette Extensions]].
- Licence-key design (Ed25519, activation limits) → [[Licensing and Anti-Piracy]].
- Free vs paid splits → [[Free vs Pro Feature Splits]].

## 1. Store-by-store: can it sell, and what are the rules?

Status as checked 2026-12-01; items marked **unverified** were not confirmed on the store's own page this session.

| Store | Developer fee | Native paid listings or IAP? | Cut | Paywall rules to know |
|---|---|---|---|---|
| **Chrome Web Store** | **$5 one-time** registration | No (Chrome Web Store Payments retired; the 2020 dashboard dropped paid items, and the service was later shut down: **unverified** shutdown date) | — | MV3: no remotely hosted code; listing must describe functionality; single purpose; limited-use data rules |
| **Firefox Add-ons (AMO)** | Free | No | — | Source code review for minified code; disclose data collection; monetisation must be disclosed (**unverified** exact wording) |
| **Microsoft Edge Add-ons** | Free (Partner Center) | No | — | Similar to Chrome; separate listing |
| **Safari (App Store)** | Apple Developer Program **$99/year** | Yes: sell the containing app or use IAP | 15% (Small Business Program, ≤ $1M) / 30% | App Review guidelines apply; external purchase links only where allowed ([[Mobile Companion App Selling Tied to a Desktop Licence]]) |
| **Opera add-ons** | Free | No | — | Review queue can be slow |
| **VS Code Marketplace** | Free (publisher account) | No paid listings (**unverified**, believed true) | — | Disclose paid features; licence keys from your own checkout are common |
| **Open VSX** | Free (Eclipse account) | No | — | Used by Cursor, VSCodium and other forks |
| **JetBrains Marketplace** | Free | **Yes**: paid plugins and freemium, billed and licensed by JetBrains | **15%** (developer receives 85% of list price excl. tax per developer agreement; JetBrains may set other terms) | Must use JetBrains licensing for paid plugins sold there |
| **Obsidian community directory** | Free | No payments; **paid plugins are labelled** in the directory (since the 2026 Community launch) | — | Developer policies: no obfuscation, no dynamic ads, no client-side telemetry, no self-updating, disclose network use and payments/accounts |
| **Figma Community** | Free | **Yes**: one-time or subscription, minimum **$2**, 7-day trial default on subscriptions | **15% flat** (covers processing and payouts) | Individual approved sellers only; Figma paused approving new sellers for paid *files* (status for plugins **unclear**); Figma handles refunds (24-hour automatic window) |
| **Raycast Store** | Free | No (store and SDK free; Raycast earns from its own Pro plan; **unverified** that paid extensions are banned) | — | Review guidelines; Raycast may build overlapping features |
| **WordPress.org plugin directory** | Free | No | — | **Trialware not permitted**: no locked features inside the hosted plugin; upsells allowed within limits; interfaces to paid external services allowed if disclosed |
| **Roblox Creator Store (Studio plugins)** | Seller account (ID, Stripe) | **Yes**: USD **4.99–249.99** | Fee split **unverified** | Individual-owned plugins only; 30-day escrow ([[Figma, Blender and Roblox Studio Plugins Build Guide]]) |
| **Blender extensions platform** | Free | No (free only); sell on Superhive or Gumroad | Marketplace fee varies | GPL: code using `bpy` must be GPL-compatible |

## 2. Ways to get paid

| Model | How it works | Good for | Watch out for |
|---|---|---|---|
| **Store-native** (JetBrains, Figma, Safari/App Store, Roblox) | Store bills, licenses and pays out | Plugins for those tools | Store cut 15–30%; store rules decide refunds and pricing |
| **Own checkout + licence key** | MoR or processor sells a key; the plugin verifies it (offline signature or online check) | One-time Pro unlocks, desktop-like plugins | Keys can be shared; client checks can be patched |
| **ExtensionPay** (extensions) | Library + hosted payment page on your Stripe account; extension calls `getUser()` to see if paid | Fastest route for Chrome/Firefox/Edge extensions | 5% fee plus Stripe fees; **you** are seller of record (tax work); depends on a small third party |
| **Account-based SaaS** | Plugin signs in to your service; paid features run on your server | Sync, AI, collaboration, publishing | Server costs; privacy disclosures; store rules on network use |
| **Sponsorware / donations** | GitHub Sponsors, Ko-fi, Open Collective; features released to sponsors first | Open-source plugins | Small income; honour the store's rules on locked features |
| **Companion upsell** | Free plugin funnels users to a paid desktop app or SaaS | Plugins tied to a product | Clear disclosure in listing |
| **Paid support / custom builds** | Businesses pay for support or private versions | B2B plugins | Time-heavy ([[Selling to Businesses]]) |

### Decision guide

| If… | Then |
|---|---|
| Plugin for JetBrains IDEs | Sell on JetBrains Marketplace (store-native licensing, tax handled) |
| Figma plugin and you are an approved seller | Figma payments; otherwise free plugin + paid service with clear disclosure (check Figma's current rules) |
| Chrome/Firefox/Edge extension, Pro features run locally, price under ~$10 | ExtensionPay for speed, or an MoR with a licence API if you want tax handled |
| Extension or plugin whose value is a server feature (AI, sync) | Account-based SaaS through an MoR ([[Selling a SaaS End to End - Trials, Seats, Usage Billing and Dunning]]) |
| VS Code extension for developers at companies | Licence keys via an MoR with business invoices; team licences ([[Selling to Businesses]]) |
| Obsidian plugin | Free plugin + paid service or licence key, disclosed in README and listing; no client telemetry |
| WordPress plugin | Free version on WordPress.org without locked features; Pro add-on sold from your site (licensing services exist for this) |
| Safari users matter | Separate Safari web extension in a Mac/iOS app via App Store, priced with Apple's cut |

## 3. Tax: who is the seller of record? (UK / US / EU)

Not tax advice; see [[VAT and Sales Tax for Software Sellers]] and [[US Sales Tax Deep Dive for Selling Direct]].

| Rail | UK buyers | US buyers | EU buyers | Your filings |
|---|---|---|---|---|
| **JetBrains / Figma / App Store / Roblox** (store sells) | Store collects/remits UK VAT | Store handles marketplace-facilitator sales tax where applicable | Store collects/remits EU VAT | Income tax on payouts only ([[Getting Paid - Payouts, Currency, Platform Tax Forms and Reporting]]) |
| **MoR** (Paddle, Polar, Creem, Dodo, Stripe Managed Payments) | MoR collects/remits | MoR collects/remits | MoR collects/remits | Income tax only |
| **ExtensionPay or direct Stripe** (you sell) | UK-based seller: register for VAT once UK taxable turnover passes **£90,000**. Non-UK seller: digital services to UK consumers are taxable from the first sale (no threshold for non-established sellers; **check**) | Sales tax only in states where you cross economic nexus (commonly $100k sales; some states tax digital products/SaaS, others don't) | Non-EU seller: EU VAT on B2C digital sales from the **first sale**, via the non-Union OSS. EU-based seller: home VAT under the **€10,000** cross-border threshold, OSS above it | VAT/OSS returns, US state returns where registered, income tax |

Practical point: for cheap extensions sold worldwide, the tax admin of direct selling can cost more than the MoR's higher fee. Run the payout script below and add an honest estimate of your filing time.

## 4. Payout comparison script

Run on 2026-12-01 with Python 3.15.0; outputs shown for a £29 one-time sale to a UK buyer and a $4.99 monthly subscription to a US buyer. Fee figures are inputs (Stripe US 2.9% + 30¢, ExtensionPay 5% on top, Paddle-style MoR 5% + 50¢ on the checkout total, stores 15% on the tax-exclusive price); edit them for your account. Currency fixed fees are applied as-is (pence or cents), which is close enough for comparison.

```python
#!/usr/bin/env python3
"""Compare net payout per sale for selling an extension or plugin through different rails.

Usage: python plugin_payout.py --price 29 --buyer UK
       python plugin_payout.py --price 4.99 --buyer US --monthly

Prices are what the buyer pays. For UK/EU consumers the shown price includes VAT, so tax is
backed out first; for US buyers sales tax is added on top (not part of your revenue) and only
matters when YOU are the seller of record and have nexus (ignored here, flagged in notes).
Fee figures are inputs to check, not facts: see the note's Unverified section.
"""
import argparse

VAT = {"UK": 0.20, "EU": 0.21, "US": 0.0}  # EU uses 21% (Netherlands) as an example rate

# name: (percent, fixed, who_handles_tax, note)
RAILS = {
    "Own Stripe checkout (direct)": (0.029, 0.30, "you", "Stripe US standard 2.9%+30c (UK domestic cards ~1.5%+20p); you register for VAT/OSS/US nexus"),
    "ExtensionPay (on your Stripe)": (0.05 + 0.029, 0.30, "you", "5% ExtensionPay + Stripe US 2.9%+30c; you are seller of record"),
    "MoR (Paddle-style 5%+50c)": (0.05, 0.50, "MoR", "MoR collects and remits VAT/sales tax"),
    "JetBrains Marketplace (15%)": (0.15, 0.0, "JetBrains", "85/15 per developer agreement; JetBrains handles billing and licensing"),
    "Figma Community (15%)": (0.15, 0.0, "Figma", "flat 15% incl. processing; approved sellers only"),
    "Apple App Store Small Business (15%)": (0.15, 0.0, "Apple", "Safari web extension sold as an app or IAP"),
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--price", type=float, required=True)
    ap.add_argument("--buyer", choices=VAT.keys(), default="UK")
    ap.add_argument("--monthly", action="store_true", help="show yearly net for a monthly subscription")
    a = ap.parse_args()

    vat = VAT[a.buyer]
    net_of_vat = a.price / (1 + vat)
    print(f"Buyer pays {a.price:.2f} ({a.buyer}); price excl. VAT {net_of_vat:.2f}\n")
    print(f"{'rail':<40}{'fee':>7}{'you get':>9}{'share':>7}  tax handled by")
    for name, (pct, fixed, tax, note) in RAILS.items():
        if tax == "you":
            # Direct seller: you owe VAT out of the gross (once registered); fee charged on the gross.
            fee = a.price * pct + fixed
            you = a.price - fee - (a.price - net_of_vat)
        elif tax == "MoR":
            # Paddle-style MoRs charge their % on the checkout total incl. tax, then remit the tax.
            fee = a.price * pct + fixed
            you = net_of_vat - fee
        else:
            # Stores take their cut from the tax-exclusive price (common model; check each).
            fee = net_of_vat * pct + fixed
            you = net_of_vat - fee
        yearly = f"  ({you * 12:.2f}/yr)" if a.monthly else ""
        print(f"{name:<40}{fee:>7.2f}{you:>9.2f}{you / net_of_vat:>7.0%}  {tax}{yearly}")
    print("\nDirect rails ignore VAT registration thresholds, OSS filing time and US sales-tax nexus work.")


if __name__ == "__main__":
    main()
```

Output (2026-12-01):

```text
Buyer pays 29.00 (UK); price excl. VAT 24.17

rail                                        fee  you get  share  tax handled by
Own Stripe checkout (direct)               1.14    23.03    95%  you
ExtensionPay (on your Stripe)              2.59    21.58    89%  you
MoR (Paddle-style 5%+50c)                  1.95    22.22    92%  MoR
JetBrains Marketplace (15%)                3.62    20.54    85%  JetBrains
Figma Community (15%)                      3.62    20.54    85%  Figma
Apple App Store Small Business (15%)       3.62    20.54    85%  Apple

Direct rails ignore VAT registration thresholds, OSS filing time and US sales-tax nexus work.
----
Buyer pays 4.99 (US); price excl. VAT 4.99

rail                                        fee  you get  share  tax handled by
Own Stripe checkout (direct)               0.44     4.55    91%  you  (54.54/yr)
ExtensionPay (on your Stripe)              0.69     4.30    86%  you  (51.55/yr)
MoR (Paddle-style 5%+50c)                  0.75     4.24    85%  MoR  (50.89/yr)
JetBrains Marketplace (15%)                0.75     4.24    85%  JetBrains  (50.90/yr)
Figma Community (15%)                      0.75     4.24    85%  Figma  (50.90/yr)
Apple App Store Small Business (15%)       0.75     4.24    85%  Apple  (50.90/yr)

Direct rails ignore VAT registration thresholds, OSS filing time and US sales-tax nexus work.
```

Reading it: at $4.99 the gap between rails is about 6% of revenue; at £29 direct Stripe looks 3 points better than an MoR **before** you count VAT registration, OSS returns and dispute handling ([[Fraud, Card Testing and Chargeback Prevention for Direct Sellers]]). Paddle needs custom pricing for products under $10 ([[Payment Providers Compared - Fees Table]]). The "store" rows don't include the store's own buyer reach, which is often the real reason to use them.

## 5. Entitlement checks: code

### Chrome MV3 extension: check Pro from your server, cache with expiry

Not run — check before use. The service worker asks your API whether this user has Pro (after sign-in or licence entry) and caches the answer for 24 hours; content scripts ask the service worker. Values only; no remote code.

```ts
// src/background/entitlement.ts (MV3 service worker)
const API = "https://api.example.com";
const TTL_MS = 24 * 60 * 60 * 1000;
const OFFLINE_GRACE_MS = 7 * TTL_MS;

type Entitlement = { pro: boolean; checkedAt: number; plan?: string };

async function fetchEntitlement(): Promise<Entitlement> {
  const { authToken } = await chrome.storage.local.get("authToken");   // set after sign-in or key entry
  if (!authToken) return { pro: false, checkedAt: Date.now() };
  const res = await fetch(`${API}/v1/entitlement`, { headers: { Authorization: `Bearer ${authToken}` } });
  if (!res.ok) throw new Error(`entitlement ${res.status}`);
  const data = (await res.json()) as { pro: boolean; plan?: string };
  return { pro: data.pro, plan: data.plan, checkedAt: Date.now() };
}

export async function getEntitlement(): Promise<Entitlement> {
  const { entitlement } = (await chrome.storage.local.get("entitlement")) as { entitlement?: Entitlement };
  if (entitlement && Date.now() - entitlement.checkedAt < TTL_MS) return entitlement;
  try {
    const fresh = await fetchEntitlement();
    await chrome.storage.local.set({ entitlement: fresh });
    return fresh;
  } catch {
    // Offline or API down: keep last known Pro status for a grace period, then fall back to free.
    if (entitlement && Date.now() - entitlement.checkedAt < OFFLINE_GRACE_MS) return entitlement;
    return { pro: false, checkedAt: Date.now() };
  }
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type === "getEntitlement") {
    getEntitlement().then(sendResponse);
    return true; // keep the channel open for the async response
  }
});
```

Server-side, the `/v1/entitlement` endpoint reads your entitlement table, which your MoR or ExtensionPay webhooks keep up to date (purchase, renewal, refund, dispute). Features that cost money to run (AI calls) must be checked **on the server for every request**, not only in the extension ([[Keys, Cost Control and Abuse Prevention for Paid Apps]]).

With **ExtensionPay**, the library's `extpay.getUser()` returns the payment status and `extpay.openPaymentPage()` opens checkout (API names from ExtensionPay's docs as known; **check current docs**).

### VS Code extension: offline-verifiable licence in SecretStorage

Not run — check before use. Verifies an Ed25519-signed licence (format from [[Licensing and Anti-Piracy]]) using Node's built-in `crypto`; stores the key in VS Code's `SecretStorage`, not in settings.

```ts
// src/licence.ts
import * as vscode from "vscode";
import { createPublicKey, verify } from "node:crypto";

// SPKI PEM of your Ed25519 public key (public, safe to ship).
const PUBLIC_KEY_PEM = `-----BEGIN PUBLIC KEY-----
YOUR_PUBLIC_KEY_PEM_BODY
-----END PUBLIC KEY-----`;

type LicencePayload = { email: string; plan: "pro" | "team"; seats?: number; expires?: string };

export function parseLicence(text: string): LicencePayload | null {
  // Format: base64url(payloadJson).base64url(signature)
  const [p, s] = text.trim().split(".");
  if (!p || !s) return null;
  const payload = Buffer.from(p, "base64url");
  const ok = verify(null, payload, createPublicKey(PUBLIC_KEY_PEM), Buffer.from(s, "base64url"));
  if (!ok) return null;
  const data = JSON.parse(payload.toString("utf8")) as LicencePayload;
  if (data.expires && new Date(data.expires) < new Date()) return null;
  return data;
}

export async function enterLicence(ctx: vscode.ExtensionContext) {
  const text = await vscode.window.showInputBox({ prompt: "Paste your licence key", ignoreFocusOut: true, password: true });
  if (!text) return;
  const lic = parseLicence(text);
  if (!lic) return vscode.window.showErrorMessage("That licence key isn't valid.");
  await ctx.secrets.store("licence", text.trim());
  await vscode.commands.executeCommand("setContext", "myExt.pro", true);   // enables Pro menu items via `when` clauses
  vscode.window.showInformationMessage(`Pro unlocked for ${lic.email}. Thank you!`);
}

export async function isPro(ctx: vscode.ExtensionContext): Promise<boolean> {
  const text = await ctx.secrets.get("licence");
  return !!text && parseLicence(text) !== null;
}
```

Cursor, VSCodium and other forks run the same extension from Open VSX, so this licence works there too.

### JetBrains plugin: use JetBrains licensing

Not run — check before use. Paid plugins on JetBrains Marketplace declare a product descriptor in `plugin.xml` and check the licence through the platform's licensing facade; JetBrains provides the full sample code in its Marketplace docs ("Add marketplace license verification calls to the plugin code"), including signature verification of the confirmation stamp. Outline only:

```xml
<!-- plugin.xml -->
<idea-plugin>
  <id>com.example.myplugin</id>
  <name>My Plugin</name>
  <product-descriptor code="PMYPLUGIN" release-date="20261201" release-version="20261"/>
</idea-plugin>
```

```kotlin
// Check (simplified). Use JetBrains' published sample for full stamp verification.
import com.intellij.ui.LicensingFacade

object Licence {
    private const val PRODUCT_CODE = "PMYPLUGIN"
    fun isLicensed(): Boolean? {
        val facade = LicensingFacade.getInstance() ?: return null      // null: licensing not ready yet
        val stamp = facade.getConfirmationStamp(PRODUCT_CODE) ?: return false
        // Verify the stamp's signature with JetBrains' certificates as shown in their sample.
        return stamp.isNotBlank()
    }
}
```

The product code is assigned when you set up paid status with JetBrains; freemium plugins can mark only some features as paid (check the current "freemium" docs).

## 6. Listing, disclosure and policy checklist

- [ ] Listing says clearly which features are paid, the price (or "from $X"), and that an account or licence is needed.
- [ ] Privacy disclosures cover payment and licence checks (what is sent to your server and when).
- [ ] No remote code (MV3); config values only.
- [ ] Obsidian: README states payments, accounts and network use; no client-side telemetry; no self-updater.
- [ ] WordPress.org: no locked features in the hosted plugin; upsells within guideline 11 limits; external paid services disclosed.
- [ ] Figma: use Figma payments only if approved; otherwise check current rules before linking to outside payment.
- [ ] Permissions: Pro features don't request extra permissions at install for free users (use optional permissions).
- [ ] Refunds: policy linked from listing and checkout; licence revoked on refund ([[Customer Support and Refunds Playbook]]).
- [ ] Prices shown VAT-inclusive to UK/EU consumers on your own checkout page ([[Checkout Conversion and Abandoned-Cart Recovery]]).

## 7. Pricing patterns that work for plugins

| Product | Common price shape | Notes |
|---|---|---|
| Browser productivity extension | $3–8/month or $20–60/year; or $10–30 one-time for local-only Pro | Subscriptions only when there's ongoing cost (sync, AI) ([[Subscriptions vs One-Time vs Lifetime Deals]]) |
| Developer tools (VS Code / JetBrains) | $5–15/month per user, team plans, or $30–100/year; JetBrains plugins often annual with discounts on renewal | Businesses expect invoices and seat management |
| Obsidian plugin with service | $4–10/month for sync/publish-like services | Many users prefer local-first; one-time unlocks are popular |
| Figma plugin | $2–15 one-time or $3–10/month | Store minimum $2 |
| Roblox Studio plugin | USD 4.99–29.99 typical within the 4.99–249.99 range | Audience is creators, many young; keep refunds simple |
| WordPress Pro add-on | $39–199/year per site tier | Site-count tiers |

## What great looks like

- [ ] The payment rail matches the store's rules and the product's value (local feature vs server feature).
- [ ] You know who the seller of record is and which tax filings follow from it.
- [ ] Entitlements live on your server (or the store's licensing), with webhook-driven updates for refund and dispute.
- [ ] Costly or valuable features are checked server-side per request.
- [ ] The plugin works offline for paid users with a grace period.
- [ ] Listings and READMEs disclose paid features, accounts and network use.
- [ ] Payout per sale was calculated for each candidate rail, including tax admin time.
- [ ] Licence keys are stored in secure storage (SecretStorage, browser storage for tokens only, never in synced settings).
- [ ] A cross-browser or cross-editor plan exists (Edge/Firefox; Open VSX for forks).

## Worked example 1: a Chrome productivity extension with a Pro tier

**Context.** A tab-management extension with 40,000 weekly users on Chrome and Edge and 4,000 on Firefox. Pro features: cloud sync of saved sessions and an AI tab-grouping button. Price: $4/month or $36/year (£3.50/£30, €4/€33).

**Rail choice.** ExtensionPay was the quickest (a day of work), but Pro includes server costs (sync storage, AI calls) and buyers are 45% UK/EU. As seller of record via ExtensionPay/Stripe, the developer (US-based) would owe EU VAT via non-Union OSS from the first EU sale and UK VAT from the first UK sale, plus US state sales tax tracking. Choice: an MoR (Polar or Paddle) with an account-based entitlement, because sync and AI need accounts anyway.

**Build.**
- Sign-in with email magic link from the options page; the service worker stores the session token in `chrome.storage.local`.
- Checkout opens in a new tab with the user id in metadata; MoR webhooks update `entitlements`.
- `getEntitlement()` (code above) gates UI; the sync and AI endpoints check the entitlement and quotas on every call.
- Firefox build uses the same API; Safari skipped for now (would need a Mac app and Apple's cut).

**Listing.** Description states: "Free: unlimited tab groups on this device. Pro ($4/month): sync across browsers and AI grouping. Requires an account." Privacy disclosure lists the account email and session data stored for sync.

**Numbers after three months (illustrative).** 1.1% of weekly users on Pro (≈ 480), about 62% yearly; net after MoR fees ≈ 92% of tax-exclusive revenue; zero VAT/sales-tax filings for the developer. See [[Free vs Pro Feature Splits]] for how the free tier stayed generous.

## Worked example 2: a VS Code + JetBrains plugin pair for SQL formatting

**Context.** A SQL formatter/linter plugin with team rules, used by developers at companies. VS Code version: 25,000 installs (Marketplace + Open VSX). JetBrains version: 6,000 downloads.

**Rail choice.**
- **JetBrains:** sell on JetBrains Marketplace as a freemium plugin (formatting free; team rule sharing and CI rule packs paid). JetBrains handles billing, licences, trials, tax and company invoices; 85% to the developer.
- **VS Code:** no paid listings, so sell licence keys (individual) and team licences (seats) through an MoR with invoice support ([[Selling to Businesses]]); Ed25519-signed keys verified offline (code above); team licences check a seat endpoint weekly.
- One account system links both: a buyer who pays on JetBrains can't automatically use VS Code Pro (separate stores), so the pricing page explains the two options and offers a "both editors" team plan sold via the MoR (keys for VS Code, plus a JetBrains coupon where JetBrains' tools allow; **check** the Marketplace's discount features).

**Tax and paperwork side by side.**
- JetBrains sales: JetBrains is the seller; the developer receives payouts and reports income (UK Self Assessment, US Schedule C, EU national income tax).
- MoR sales: MoR is the seller; same income reporting.
- Neither rail requires VAT or US sales tax registration by the developer.

**Policy.** VS Code Marketplace listing and README state the paid features and price; the free formatter works without an account; no telemetry without opt-in. Open VSX listing mirrors it.

**Result (illustrative).** 70% of revenue from team plans; JetBrains 30% of revenue from 20% of installs (higher willingness to pay and easier purchasing through existing JetBrains accounts).

## Common AI mistakes

| Mistake | Why it's wrong | Do instead |
|---|---|---|
| Saying Chrome Web Store can sell paid extensions | Its payments were retired | Own checkout, ExtensionPay or MoR |
| Telling a JetBrains plugin to use its own licence keys while listed as paid on the Marketplace | Paid Marketplace plugins use JetBrains licensing | Use the licensing facade |
| Loading Pro code from a server in an MV3 extension | Remote code is banned | Ship all code; gate with entitlements |
| Locking features in a WordPress.org plugin | Trialware is not allowed | Separate Pro add-on |
| Client-only Pro checks for AI features | Anyone can call your API or patch the check | Server-side check per request |
| Assuming ExtensionPay handles VAT | You're the seller of record | Plan for VAT/OSS/sales tax or use an MoR |
| Storing licence keys in synced settings | Leaks keys across machines and into dotfile repos | SecretStorage / local storage |
| Ignoring Open VSX | Cursor and VSCodium users can't install it | Publish to both |
| Adding analytics to an Obsidian plugin | Client-side telemetry is banned | No telemetry; ask users for feedback instead |
| Requesting all permissions up front for Pro features | Scares free users, review flags | Optional permissions on upgrade |

## FAQ

**Can I sell a Chrome extension on the Chrome Web Store directly?**
No native payments; list it free and sell Pro through your own checkout or ExtensionPay.

**Is ExtensionPay safe to depend on?**
It runs on your own Stripe account (funds go to you), which limits the risk; but it is a small third party, so keep your own record of paid users and a migration path ([[Platform Risk - Surviving API, Policy and Store Changes]]).

**Can I charge for an Obsidian plugin?**
The directory shows paid labels, and developers can set pricing tags in the developer dashboard; payment happens outside Obsidian. Follow the developer policies (disclosure, no telemetry, no self-update).

**What does JetBrains take?**
The developer agreement gives developers 85% of the list price (excluding taxes) for paid plugins, so JetBrains keeps 15%; JetBrains says terms may vary for some vendors.

**What does Figma take?**
A flat 15% covering transaction and operational costs, including card processing and payouts.

**Do I need a company to sell plugins?**
No; sole traders and sole proprietors can sell. Stores and MoRs will ask for tax forms (W-9 or W-8BEN) and identity checks ([[Getting Paid - Payouts, Currency, Platform Tax Forms and Reporting]], [[Legal and Ops for Indie Software]]).

**How do refunds work on each rail?**
Stores (JetBrains, Figma, Apple) run their own refund processes; MoRs refund on request per their policy; with ExtensionPay/Stripe you refund in Stripe. Always revoke on refund.

## Pitfalls

- **One store only** when users are spread across browsers or editors. Fix: Edge, Firefox, Open VSX.
- **Paywall added after a free launch without warning.** Fix: grandfather existing users for the features they used ([[Post-Launch Updates and Pricing Changes]]).
- **Review rejections over vague listings.** Fix: clear paid-feature wording.
- **Licence check on every keystroke.** Fix: cache with TTL and offline grace.
- **Tax surprise with direct selling.** Fix: decide seller-of-record before launch.
- **Store-native refunds not wired to your entitlements.** Fix: listen to store notifications or rely on store licensing only.

## Unverified / changes fast

- Chrome Web Store Payments shutdown date; Firefox AMO monetisation disclosure wording; VS Code Marketplace "no paid listings" (believed true); Raycast paid-extension policy — **not confirmed on official pages** this session.
- JetBrains 85/15: from the Marketplace help page example and Developer Agreement v1.3 text via search summary; newer agreement versions not read.
- Figma 15%, $2 minimum, 24-hour refund window and seller approvals: Figma help centre via search summary 2026-12-01; whether new plugin sellers are being approved is **unclear**.
- ExtensionPay 5% fee and browser support: fetched from extensionpay.com on 2026-12-01.
- Obsidian paid-plugin labels and planned "Access Disclosure" system: from Obsidian's 2026 "future of plugins" post via search summary.
- Roblox Creator Store fee split: **unverified**.
- JetBrains licensing API names (`LicensingFacade`, `getConfirmationStamp`) and `product-descriptor` attributes: from general knowledge; use JetBrains' sample.
- UK VAT on non-UK sellers' digital sales from the first sale: general knowledge; confirm on GOV.UK.

## Real-world references

- JetBrains Marketplace docs: "Revenue sharing and fees", "Billing and licensing", "Plugin monetization".
- Figma help: "About selling Community resources"; Figma Creator Agreement.
- Obsidian docs: Developer policies; Obsidian blog "The future of plugins" (2026).
- WordPress developer docs: Detailed Plugin Guidelines (guidelines 5 and 11).
- extensionpay.com (pricing and supported browsers); Chrome for Developers: Chrome Web Store registration.
- Example extension repos: [[Reference Repos - Browser Extensions]]; teardown of paid extensions: [[Browser Extension Teardowns]].

## Sources

- plugins.jetbrains.com/docs/marketplace/revenue-sharing-and-fees.html and JetBrains Developer Agreement v1.3 — 15% commission example, 85% of list price; checked 2026-12-01 via search summary.
- help.figma.com "About selling Community resources" — flat 15%, $2 minimum, subscriptions with 7-day trial, approved individual sellers, 24-hour refunds; checked 2026-12-01 via search summary.
- docs.obsidian.md Developer policies and obsidian.md/blog/future-of-plugins — prohibited practices, network-use disclosure, paid labels; checked 2026-12-01 via search summary.
- developer.wordpress.org Detailed Plugin Guidelines — trialware ban, upsell limits, external services; checked 2026-12-01 via search summary.
- extensionpay.com — 5% fee, Stripe, browsers, plans; fetched 2026-12-01.
- developer.chrome.com/docs/webstore/register — one-time registration fee; Chromium blog 2020-03 on paid items in the new dashboard; checked 2026-12-01 via search summary.
- Payout script: run locally 2026-12-01 (Python 3.15.0).

## Related

- [[Browser Extensions Build Guide]] · [[VS Code and Obsidian Plugins Build Guide]] · [[Figma, Blender and Roblox Studio Plugins Build Guide]] · [[Raycast and PowerToys Command Palette Extensions]]
- [[Licensing and Anti-Piracy]] · [[Free vs Pro Feature Splits]] · [[Payment Providers Compared - Fees Table]] · [[Where to Sell Desktop Software]]
- [[VAT and Sales Tax for Software Sellers]] · [[US Sales Tax Deep Dive for Selling Direct]] · [[Getting Paid - Payouts, Currency, Platform Tax Forms and Reporting]]
- [[Checkout Conversion and Abandoned-Cart Recovery]] · [[Fraud, Card Testing and Chargeback Prevention for Direct Sellers]] · [[Selling Apps MOC]]
