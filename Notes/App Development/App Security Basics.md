---
created: 2026-11-27
updated: 2026-12-01
tags: [app-dev, security]
source: claude-chat
cssclasses: [sec-appdev]
type: checklist
summary: "The security minimum for shipping mobile, web and cross-platform apps: which keys are safe to ship, server-side secrets, token storage per platform, biometric unlock, App Attest / Play Integrity, screen and clipboard protection, deep-link and WebView hardening, a MASVS-mapped checklist and a pre-release audit."
use-when: ["deciding whether a key can ship inside an app", "storing auth tokens on iOS, Android, web or desktop", "adding biometric unlock or app attestation", "doing a security pass before release", "reviewing AI-generated code for leaked secrets"]
stack: [expo, react-native, ios, android, flutter, nextjs, supabase, firebase, tauri, electron]
level: intermediate
verified: 2026-11-28
---

# App Security Basics

> [!summary] TL;DR
> - **Rule zero: the app bundle is public.** Anything shipped (JS bundles, `EXPO_PUBLIC_*`, `NEXT_PUBLIC_*`, `Info.plist`, compiled code) can be extracted. Only ship keys designed to be public.
> - **Secrets live on the server.** LLM keys, Stripe secrets, Supabase service-role keys, RevenueCat secret keys and signing keys never enter an app.
> - **Tokens:** refresh tokens in Keychain/Keystore (or `httpOnly` cookies on the web); short-lived access tokens in memory.
> - **Authorisation where the data is:** RLS policies, Firebase rules, or checks in every server function. Test as a second user.
> - **Attestation (App Attest, Play Integrity, Firebase App Check) raises the bar for scripted abuse** but isn't authentication; pair it with user auth and rate limits.
> - Scale to risk: the eight **OWASP MASVS** areas as a checklist; a password manager needs far more than a habit tracker.

## Use this note when
- You're about to ship and want the minimum security bar for a normal app.
- **Read instead:** [[Security Apps MOC]] for security *products*, especially [[Password Manager Architecture]] and [[Crypto Libraries - Don't Roll Your Own]]; [[API Security Hardening Checklist]] for server APIs; [[Auth Protocols OAuth OIDC JWT and Passkeys]] for protocol detail; [[Secure Auto-Update and Supply-Chain Safety]] and [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]] for desktop; [[Privacy, Safety and Prompt Injection Defences]] for AI features.

## Rule zero: the app bundle is public

Anything you ship in an app or a web bundle can be extracted: JS bundles, `Info.plist`, `strings.xml`, compiled Dart/Swift/Kotlin, environment variables inlined at build time (`EXPO_PUBLIC_*`, `NEXT_PUBLIC_*`). Obfuscation slows people down; it doesn't hide secrets.

| Key / value | Safe to ship in the app? | Why |
|---|---|---|
| Supabase URL + anon/publishable key | **Yes**, *if RLS is on for every table* | It only grants what your policies allow |
| Firebase web/app config | **Yes**, *if rules are locked down* | Same idea; add App Check against abuse |
| RevenueCat public SDK key | Yes | Designed for clients |
| PostHog project key, Sentry DSN | Yes | Write-only ingestion keys (they can be spammed, not read) |
| Google Maps / Places key | Yes, *if restricted* to your bundle ID / package + SHA-1 and to specific APIs | Unrestricted keys get abused and billed |
| Supabase service-role / secret key | **Never** | Bypasses RLS completely |
| LLM API keys (Anthropic, OpenAI, Gemini server keys) | **Never** | Anyone can spend your money |
| Stripe secret key, webhook secrets | **Never** | Payments and refunds |
| RevenueCat secret API key | **Never** | Can grant entitlements |
| Signing keys, Play service account JSON, App Store Connect API key, APNs `.p8`, FCM service account | **Never** (CI or server secret stores only) | Lets someone publish as you or push to all your users |

## Architecture: keep secrets on the server

```mermaid
flowchart LR
    subgraph Device["Device (assume hostile)"]
        App[App code + public keys]
        KS[(Keychain / Keystore:<br/>refresh token)]
    end
    App -- short-lived access token --> API[Your server route]
    API -- secret keys from env --> LLM[LLM / Stripe / RevenueCat APIs]
    API -- service key --> DB[(Database)]
    App -- access token --> DB
```

- The app authenticates the **user**, never itself, to third-party APIs that cost money.
- The server checks the user's token, applies rate limits and per-user budgets, then calls the paid API (worked example in [[Building with AI]]).
- **Abuse resistance:** App Attest (iOS), Play Integrity (Android) and Firebase App Check let the server check that requests come from your genuine app. They raise the bar for scripted abuse but aren't authentication; combine them with user auth and rate limits.

## Threat model for a typical indie app

| Attacker | Wants | Main defence |
|---|---|---|
| Curious user with a proxy (mitmproxy, Charles) | Free Pro, other users' data | Server-side entitlements, RLS, no secrets in the bundle |
| Script kiddie with your extracted keys | Free AI tokens, spam | Server proxy, per-user rate limits and budgets, attestation |
| Someone on the same Wi-Fi | Read companion traffic | TLS everywhere; paired and encrypted LAN links (see [[Cross-platform Companion Apps]]) |
| Thief with an unlocked phone | Account takeover, data | Re-auth for sensitive actions, biometric app lock option, remote sign-out |
| Malicious app on the same device | Intercept deep links, read files | Verified https links, no exported components, private storage |
| Compromised dependency | Run code in your app or CI | Lockfiles, Dependabot/Renovate, minimal dependencies, CI secret scoping |

More in [[Security Mistakes, Incidents and Threat Model]].

## Auth tokens: where they live

| Platform | Store tokens in | Don't use |
|---|---|---|
| iOS | Keychain (via `expo-secure-store`, or directly), accessibility "when unlocked" | `UserDefaults`, plain files |
| Android | Android Keystore-backed storage (`expo-secure-store` uses SharedPreferences encrypted with Keystore) | Plain `SharedPreferences`, external storage |
| Flutter | `flutter_secure_storage` (Keychain/Keystore) | `shared_preferences` |
| Web | `httpOnly`, `Secure`, `SameSite` cookies set by the server | `localStorage` for refresh tokens (readable by any XSS) |
| Desktop (Tauri/Electron) | OS credential store (Windows Credential Manager, macOS Keychain, libsecret) via a plugin/keytar-style library | Plain JSON in the app data folder |
| .NET MAUI | `SecureStorage` (Keychain / Keystore) | `Preferences` |

`expo-secure-store` notes from Expo's docs:
- `requireAuthentication: true` gates a value behind biometrics/passcode. Values become **unreadable if biometrics change** (a new fingerprint), so keep a recovery path.
- Large values can be rejected by the platform, so store an encryption key there and the encrypted blob elsewhere.
- iOS Keychain items can survive uninstall/reinstall, but don't rely on it; on Android they're deleted on uninstall.
- Exclude SecureStore data from Android Auto Backup (Expo's config plugin does this by default), because the encrypted entries can't be restored on another device.

**Token hygiene:**
- Short-lived access tokens (minutes to an hour) and rotating refresh tokens. Supabase, Firebase and Clerk do this for you.
- Revoke sessions on sign-out and password change; offer "sign out of all devices".
- Never log tokens (or full request headers) to analytics, Sentry breadcrumbs or the console in release builds.
- Re-authenticate before dangerous actions (account deletion, changing email, exporting all data).
- Consider **passkeys** for sign-in where the auth provider supports them (see [[Auth Protocols OAuth OIDC JWT and Passkeys]]).

## Biometric app lock (local convenience)

Biometrics unlock something **on the device**; they don't prove anything to your server.

Not run — check before use.
```ts
// src/lib/appLock.ts (Expo)
import * as LocalAuthentication from "expo-local-authentication";
import * as SecureStore from "expo-secure-store";

export async function canUseBiometrics() {
  return (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
}

export async function unlockApp(): Promise<boolean> {
  const res = await LocalAuthentication.authenticateAsync({
    promptMessage: "Unlock LoadoutPal",
    fallbackLabel: "Use passcode",
    disableDeviceFallback: false,       // allow device passcode if biometrics fail
  });
  return res.success;
}

// Store a secret that can only be read after biometric/passcode auth
export async function saveLockedSecret(key: string, value: string) {
  await SecureStore.setItemAsync(key, value, {
    requireAuthentication: true,
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}
```

iOS needs `NSFaceIDUsageDescription` in `Info.plist` (the `expo-local-authentication` config plugin adds it from `faceIDPermission`).

## App attestation

| Platform | API | What the server learns | Notes |
|---|---|---|---|
| iOS | **App Attest** (DeviceCheck framework) | The request came from your genuine app on a real Apple device | Key per install; verify the attestation with Apple's root on your server |
| Android | **Play Integrity API** | App is the Play-installed binary, device passes integrity checks | Quotas apply; standard vs classic requests |
| Both | **Firebase App Check** | Wraps App Attest / Play Integrity (and reCAPTCHA on web) into a token Firebase services and your backend can check | Easiest path if on Firebase |

Use attestation to protect expensive endpoints (AI proxy, free-trial creation, referral rewards). Fail *soft* at first (log and rate-limit), because some legitimate devices fail checks.

## Screen, clipboard and backgrounding

- **Hide sensitive screens in the app switcher:** iOS shows a snapshot of the last screen; cover it with a blur view when the app resigns active. Android: `FLAG_SECURE` on sensitive activities also blocks screenshots and screen recording. In Expo, `expo-screen-capture` (`preventScreenCaptureAsync`) does both on Android and blocks recording on iOS (screenshots can't be blocked on iOS).
- **Clipboard:** copied passwords or codes should be cleared after ~60 s; on iOS use local-only, expiring pasteboard items for secrets; on Android 13+ mark clip data as sensitive (`ClipDescription.EXTRA_IS_SENSITIVE`) so the preview is hidden.
- **Keyboard:** set `secureTextEntry` on password fields and disable autocorrect/suggestions on secret fields so keyboards don't learn them.
- **Logs:** strip `console.log` from release builds (Babel plugin `transform-remove-console`) or route through a logger with levels.

## OWASP MASVS: what each area means for a small app

The OWASP Mobile Application Security Verification Standard groups requirements into eight areas. Its companion, the MASTG, explains how to test them, and defines testing profiles (L1 baseline, L2 defence-in-depth, R resilience).

| MASVS area | What it covers | Practical minimum |
|---|---|---|
| **MASVS-STORAGE** | Sensitive data at rest | Secrets in Keychain/Keystore only; no PII in logs, screenshots of sensitive screens hidden in the app switcher, backups excluded |
| **MASVS-CRYPTO** | Using cryptography correctly | Platform crypto or audited libraries (libsodium, CryptoKit, Tink); no home-made algorithms; random IVs/nonces; keys never hard-coded |
| **MASVS-AUTH** | Authentication and authorisation | Server-side authorisation on every request (RLS/rules/checks); biometric unlock as a *local* convenience, not the only server check |
| **MASVS-NETWORK** | Data in transit | HTTPS only (App Transport Security on, no cleartext on Android); consider certificate pinning only if you can rotate pins safely |
| **MASVS-PLATFORM** | Interaction with the OS | Validate deep links and intents; don't export Android components you don't need; sanitise WebView content and disable JS bridges you don't use |
| **MASVS-CODE** | Code quality and dependencies | Keep SDKs current (Next.js now has monthly security releases); lockfiles; Dependabot/Renovate; input validation (Zod) everywhere |
| **MASVS-RESILIENCE** | Resisting reverse engineering and tampering | Optional for most apps; useful for anti-cheat-sensitive or license-checked apps. Never treat it as a substitute for server checks |
| **MASVS-PRIVACY** | Users' personal data | Collect the minimum; privacy labels / Data safety accurate; consent before sharing with AI providers (Apple 5.1.2(i)); in-app account deletion |

## Network security

- **iOS:** App Transport Security is on by default; don't add `NSAllowsArbitraryLoads`. Exceptions only for specific local hosts during development.
- **Android:** cleartext is blocked by default from API 28; keep `usesCleartextTraffic="false"` and use a Network Security Config for debug-only user CAs.
- **Certificate pinning:** most small apps should skip it. If you pin (password manager, banking-grade app), pin the public key of an intermediate or your own CA, ship at least one backup pin, and have a kill switch via remote config.
- **LAN companions:** never plain `ws://` with secrets; see [[Cross-platform Companion Apps]].

## Deep links, intents and WebViews

- Treat every incoming URL, notification payload and intent extra as untrusted input. Allow-list routes and parameter formats (example in [[Push Notifications and Deep Links]]).
- Prefer verified Universal Links / App Links to custom schemes, which any app can claim.
- **Android:** set `android:exported="false"` on activities, services and receivers that don't need to be launched by other apps.
- **WebViews:** load only your own https origins; disable JavaScript if not needed; never expose a native bridge (`addJavascriptInterface`, `postMessage` handlers) to untrusted pages; open external links in the system browser.

## Web-specific basics (Next.js, web dashboards)

- Server Actions and Route Handlers are public HTTP endpoints: authenticate, authorise and validate in each one.
- Set security headers (Content-Security-Policy, `X-Content-Type-Options`, `Referrer-Policy`, `frame-ancestors`).
- CSRF: Server Actions include origin checks; custom POST routes with cookie auth need their own protection (SameSite cookies + origin checks).
- Escape user content; avoid `dangerouslySetInnerHTML`. Markdown from an LLM is user content too.

## AI-specific risks

- **Prompt injection** from user input or third-party content: screen inputs, mark untrusted content, give the model no tools or secrets it doesn't need (details in [[Building with AI]]).
- **Cost abuse:** per-user rate limits and daily budgets on the server.
- **Data leakage:** don't put other users' data, internal notes or keys in prompts; models can be talked into repeating context.

## Supply chain and repo hygiene

- [ ] `.env*` in `.gitignore`; only `.env.example` committed.
- [ ] Secret scanning in CI (gitleaks or GitHub secret scanning). If a key leaks, **rotate it**: deleting the commit isn't enough.
- [ ] Lockfile committed; `npm ci` / `pnpm install --frozen-lockfile` in CI.
- [ ] Automated dependency updates, with tests gating merges.
- [ ] 2FA on Apple, Google, GitHub, Expo, Supabase, Vercel, Stripe and domain registrar accounts. These accounts *are* your app.
- [ ] Signing keys backed up offline; Play App Signing enabled so a lost upload key can be reset.
- [ ] CI secrets scoped to the jobs that need them; pull requests from forks don't get secrets.

Scan a built bundle for leaked secrets:

Not run — check before use.
```sh
# Expo: export the JS bundle, then grep it
npx expo export --platform android --output-dir dist-check
grep -rEn "sk_live_|sk_test_|sk-ant-|service_role|-----BEGIN|AIza[0-9A-Za-z_-]{35}" dist-check || echo "no obvious secrets"
# Repo history
gitleaks detect --no-banner
```

## Pre-release security checklist

- [ ] No secret keys in the app bundle (search the built bundle for `sk_`, `sk-ant-`, `service_role`, `-----BEGIN`).
- [ ] RLS enabled on every table / rules locked down; tested as a second user.
- [ ] All paid APIs called through the server with auth, rate limits and budgets.
- [ ] Tokens in secure storage; nothing sensitive in AsyncStorage/`localStorage`.
- [ ] HTTPS everywhere; no debug endpoints or verbose errors in production.
- [ ] Deep links validated; WebViews locked down; no unneeded exported components.
- [ ] Release-build logs scrubbed of tokens and personal data.
- [ ] Sensitive screens hidden in the app switcher; clipboard cleared for secrets.
- [ ] Account deletion deletes server data and revokes Sign in with Apple tokens.
- [ ] Privacy policy matches what the SDKs actually collect.
- [ ] API keys for Maps etc. restricted to your app IDs.

## Testing your own app like an attacker (one afternoon)

| Check | Tool | Pass when |
|---|---|---|
| Secrets in the bundle | `npx expo export` + grep (above); `apktool d app.apk` then grep `res/` and `assets/` | Only public keys found |
| Traffic | mitmproxy or Charles with the proxy CA installed on a **debug** build | All traffic HTTPS; no tokens in URLs; server rejects edited `isPro` or other users' IDs |
| Entitlement bypass | Flip the local "pro" flag in a debug build; call Pro endpoints | Server refuses Pro-only actions |
| RLS | Sign in as user B, request user A's row IDs | Empty results / 403 |
| Deep links | `adb shell am start -d "yourapp://admin"` and odd paths | Ignored or routed to home |
| Exported components | `adb shell dumpsys package com.example.app` and the merged manifest | Only the launcher activity and verified link handlers exported |
| Backups | `adb backup` is deprecated; check `android:allowBackup` / data-extraction rules in the merged manifest | Secrets excluded |
| App-switcher snapshot | Background the app on a sensitive screen | Blurred or blank |

Only test apps and servers you own. For deeper testing, the OWASP MASTG has step-by-step tests per MASVS control.

## Worked example

**System:** an example Windows tray utility (a screenshot tool with a "capture from phone" remote) exposes a LAN API for the Expo phone companion (see [[Cross-platform Companion Apps]]). Goal: a security pass before release.

**Step 1 — threat model in five lines.**
1. Anyone on the same Wi-Fi can reach the port.
2. A malicious app on the phone could try to read the pairing token.
3. A replayed "take screenshot" request could be sent later (and leak a fresh capture of the screen).
4. The API runs inside a process the user trusts, so a bug could be a foothold on the PC.
5. The phone app bundle is public.

**Step 2 — pairing token, stored and checked properly.**
- Desktop generates 32 random bytes per paired phone (`RandomNumberGenerator.GetBytes(32)`), shows them via QR once, and stores only a **hash** of the token (protected with DPAPI or in Windows Credential Manager).
- Phone stores the token in `expo-secure-store` with `WHEN_UNLOCKED_THIS_DEVICE_ONLY`.
- Every request carries it; the desktop compares hashes in constant time.

Not run — check before use.

```csharp
// desktop/src/SnapTool.Companion/PairingStore.cs (fragment)
using System.Security.Cryptography;
using System.Text;

public sealed class PairingStore
{
    private readonly Dictionary<string, byte[]> _hashes = new(); // deviceId -> SHA-256(token), loaded from protected storage

    public static (string token, byte[] hash) NewToken()
    {
        var raw = RandomNumberGenerator.GetBytes(32);
        var token = Convert.ToBase64String(raw);
        return (token, SHA256.HashData(raw));
    }

    public bool IsValid(string deviceId, string presentedToken)
    {
        if (!_hashes.TryGetValue(deviceId, out var expected)) return false;
        byte[] raw;
        try { raw = Convert.FromBase64String(presentedToken); } catch (FormatException) { return false; }
        var actual = SHA256.HashData(raw);
        return CryptographicOperations.FixedTimeEquals(actual, expected); // constant-time compare
    }

    public void Revoke(string deviceId) => _hashes.Remove(deviceId);     // "Forget this phone" button
}
```

**Step 3 — transport.** Plain HTTP on the LAN exposes the token to anyone sniffing the Wi-Fi. Options in order of effort: (a) TLS with a self-signed certificate whose fingerprint is in the pairing QR, pinned by the phone; (b) an authenticated-encryption layer (for example libsodium secretbox with a key from pairing) over HTTP. Pick one; don't ship plaintext tokens.

**Step 4 — replay protection.** Each request includes a timestamp and a random `requestId` (the protocol schema already has one); the desktop rejects requests older than 30 s and `requestId`s it has seen in the last 5 minutes.

**Step 5 — shrink the attack surface on the PC.**
- Bind only when "Phone companion" is enabled in settings; off by default.
- Validate every body against the JSON Schema; reject unknown fields; cap body size (e.g. 8 KB).
- Never run shell commands or file paths from request data; capture modes map to a fixed allow-list (full screen, active window, region preset) only.
- Rate-limit pairing attempts (e.g. 5 per minute) and show a desktop toast on each new pairing.

**Step 6 — test it.** From a second laptop on the same network: call `/api/profiles` without a token (expect 401), with a revoked token (401), with a replayed request (409/401), and with a 1 MB body (413). Run the phone app through mitmproxy to confirm no token appears in plaintext.

## What great looks like (security acceptance bar)

An app passes when an AI or reviewer can confirm each item with evidence (a command output, a screenshot or a test):

- [ ] **Bundle scan clean:** the exported JS bundle / APK / IPA contains only public keys (grep output attached to the release PR).
- [ ] **Second-user test passes:** user B cannot read, update or delete user A's rows through the API or the database client (automated RLS/rules tests in CI).
- [ ] **Server enforces every paid limit:** editing the client (debug flag, proxy) never unlocks Pro features or extra AI quota.
- [ ] **OAuth uses the system browser + PKCE;** no embedded WebView logins; redirect URIs are verified links or unique custom schemes.
- [ ] **Tokens:** refresh tokens only in Keychain/Keystore/`httpOnly` cookies; nothing sensitive in AsyncStorage, `shared_preferences`, `UserDefaults` or `localStorage`.
- [ ] **No secrets in logs:** release builds strip debug logs; Sentry `beforeSend` scrubs auth headers; analytics schema reviewed.
- [ ] **Network:** HTTPS only, ATS and Android cleartext defaults intact; LAN features authenticated and encrypted.
- [ ] **Platform surface:** only the launcher and verified link handlers exported on Android; deep links and notification payloads allow-listed; WebViews limited to own origins.
- [ ] **Account lifecycle:** sign-out wipes local data and push tokens; account deletion removes server data, revokes Sign in with Apple tokens and cancels nothing silently (tell users to cancel store subscriptions).
- [ ] **Accounts that *are* the app** (Apple, Google, GitHub, Expo, backend, registrar, payment) have 2FA, and signing keys are backed up offline.
- [ ] **Dependency hygiene:** lockfile, automated updates, and a monthly check of security advisories for the framework ([[Dependency and Supply-Chain Hygiene]]).

## OAuth and social sign-in on mobile, done right

| Rule | Why | How |
|---|---|---|
| System browser (ASWebAuthenticationSession / Custom Tabs), never an embedded WebView | Providers block WebView logins; users can't verify the URL; the app could read the password | `expo-auth-session` / `expo-web-browser`, AppAuth (native), `flutter_appauth` |
| PKCE on every authorisation-code flow | Stops intercepted codes being redeemed | Built into the libraries above; never use the implicit flow |
| Native SDK sign-in for Apple and Google | Better UX, required behaviour on iOS | `expo-apple-authentication`, Credential Manager on Android (Google), `sign_in_with_apple` |
| Nonce for Sign in with Apple / Google ID tokens | Prevents token replay | Hash a random nonce, pass it, verify on the server/Supabase |
| Verify ID tokens on the server | Client-side checks can be skipped | Supabase `signInWithIdToken`, Firebase Auth, or your server verifying issuer, audience, expiry, signature |
| Offer Sign in with Apple if you offer other third-party sign-in on iOS | Guideline 4.8 | Or another privacy-preserving option meeting 4.8's criteria |

Not run — check before use.

```ts
// Sign in with Apple → Supabase, with a hashed nonce (Expo)
import * as AppleAuthentication from "expo-apple-authentication";
import * as Crypto from "expo-crypto";
import { supabase } from "@/api/supabase";

export async function signInWithApple() {
  const rawNonce = Crypto.randomUUID();
  const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
  const cred = await AppleAuthentication.signInAsync({
    requestedScopes: [AppleAuthentication.AppleAuthenticationScope.EMAIL],
    nonce: hashedNonce,                     // Apple embeds the hash in the ID token
  });
  if (!cred.identityToken) throw new Error("No identity token");
  const { error } = await supabase.auth.signInWithIdToken({
    provider: "apple",
    token: cred.identityToken,
    nonce: rawNonce,                        // Supabase hashes and compares
  });
  if (error) throw error;
}
```

## Native and Flutter storage notes

| Stack | Secure storage | Watch out for |
|---|---|---|
| SwiftUI / iOS | Keychain Services (`kSecAttrAccessibleWhenUnlockedThisDeviceOnly` for device-bound secrets); CryptoKit for encryption; Secure Enclave keys for signing | Keychain items can survive reinstall; clear on first launch if that matters |
| Compose / Android | Android Keystore keys (StrongBox where available) + encrypt data yourself or with Tink, stored in DataStore/Room | Jetpack Security's `EncryptedSharedPreferences` was deprecated in 2025 (general knowledge, **unverified**); don't start new code on it |
| Flutter | `flutter_secure_storage` (Keychain/Keystore); `--obfuscate --split-debug-info` for release | Obfuscation is not secrecy; Dart AOT snapshots can still be analysed |
| React Native / Expo | `expo-secure-store` | Size limits; biometric-bound items invalidated by biometric changes |
| .NET MAUI | `SecureStorage` | On Windows uses DPAPI-protected storage per user |

## Server-side purchase and score validation

Two common "free stuff" attacks on small apps:

1. **Fake purchases.** Never unlock from a client "purchase succeeded" alone in a way the server trusts. Validate with RevenueCat (server webhook / REST), App Store Server API (signed JWS transactions) or Google Play Developer API (`purchases.subscriptionsv2.get`), then write entitlements server-side ([[In-app Purchases and Subscriptions]]).
2. **Fake scores / progress** in games and leaderboards. The client reports *inputs or events*, the server checks plausibility (time per level, max points per second, sequence numbers) and stores the score. Attestation tokens (App Attest / Play Integrity) on the submit call raise the bar further.

## Play Integrity and App Attest: server flow

```mermaid
sequenceDiagram
    participant App
    participant S as Your server
    participant G as Google / Apple
    App->>S: GET /challenge (user session)
    S-->>App: nonce (random, short-lived, bound to user + action)
    App->>G: request integrity token / attestation with nonce
    G-->>App: signed token
    App->>S: POST /redeem-trial {token}
    S->>G: decode / verify token (Play Integrity decode API, or verify App Attest with Apple's root CA)
    S->>S: check nonce, package/bundle ID, app recognition, device verdict
    S-->>App: allow / soft-deny (rate-limit, ask for more checks)
```

Start in **monitor mode** (log verdicts, don't block) for a week, then block only the clearest failures on the most expensive endpoints.

## Second worked example — a mobile game with a global leaderboard

**Game:** an example free mobile arcade game (Flutter or Unity) with weekly leaderboards and a small cash-free prize (a cosmetic). Cheaters post impossible scores within a day of launch.

| Layer | Defence |
|---|---|
| Client | Sends a run summary: seed, duration, events count, final score, app version; signs nothing secret (any key in the client can be extracted) |
| Server plausibility | Reject scores above the theoretical maximum for the run's duration and seed; reject durations under the minimum; replay the seed's deterministic simulation for top-100 entries if the game supports it |
| Attestation | Play Integrity / App Attest token required on score submission; soft-fail to "unverified" leaderboard |
| Rate limits | Max N submissions per user per hour; new accounts need X minutes of play before ranking |
| Moderation | Report button on leaderboard entries; admin panel to remove scores and ban accounts |
| Transparency | Rules page; appeals by email |

See [[Testing in Game Engines]] for deterministic simulation tests and [[Anti-Cheat Compatibility Checklist]] for the PC side.

## Common AI mistakes in security-relevant code

| Mistake | Fix |
|---|---|
| `const OPENAI_KEY = "sk-..."` in a React Native file "for testing" | Server route; never commit keys, even test ones |
| Disables ATS / adds `usesCleartextTraffic="true"` to fix a dev error | Fix the server's TLS or add a debug-only exception for `localhost` |
| Uses a WebView for Google sign-in | System browser + PKCE or native SDK |
| Stores the session in AsyncStorage because SecureStore "is async" | SecureStore adapter (it is async too) |
| Writes Supabase policies with `using (true)` to make queries work | Proper `auth.uid()` policies; test as a second user |
| Trusts `isPro` from the request body | Look up entitlements server-side |
| Logs full request/response objects in release | Log IDs and status codes only |
| Adds root detection and calls it security | Server checks; root signals only feed fraud scoring |
| Generates its own AES-ECB / custom XOR "encryption" | Platform crypto or libsodium/Tink ([[Crypto Libraries - Don't Roll Your Own]]) |

## Pitfalls
- **"It's only the anon key"** is true only while RLS is on everywhere. One new table without RLS exposes it to the world.
- **Biometrics don't protect server data.** They only unlock something on the device; the server must still check a token.
- **Certificate pinning can brick your app** if the certificate rotates and you didn't ship backup pins. Most small apps should skip it.
- **Expo `EXPO_PUBLIC_` and Next `NEXT_PUBLIC_` variables are public by design.** A secret given that prefix is a leaked secret.
- **AI coding agents** often hard-code keys to "make it work". Review every diff (see [[Building with AI]]).
- **Root/jailbreak detection as security.** It's bypassable and annoys legitimate users; use it only as a signal.
- **Trusting client-side "isPro".** Anyone can flip it with a debugger; enforce limits on the server.
- **LAN APIs without auth.** "It's only on my Wi-Fi" isn't a defence; cafés, shared houses and compromised IoT devices share networks.
- **Storing pairing tokens in plain text on the PC.** Store a hash, or protect with DPAPI / Credential Manager.

## FAQ

**Is the Supabase anon key a secret?**
No. It's designed to ship in apps, and it only grants what your RLS policies allow. The service-role key is the secret one.

**How do I call the Claude or OpenAI API from my app safely?**
Through your own server route that checks the user's token, rate-limits, enforces a per-user budget and holds the key in server env. See [[Building with AI]].

**Should I add certificate pinning?**
Most small apps shouldn't, because a certificate rotation without backup pins can brick the app. Security apps and LAN companions using self-signed certificates are the exception.

**Do I need root or jailbreak detection?**
Usually not. It's bypassable and annoys legitimate users; use it as a signal for fraud scoring, never as your only defence.

**Is biometric unlock enough to protect private data (a journal, a password vault, encrypted files)?**
It protects local access only. Combine it with encryption keys stored behind device authentication and, for synced data, server-side auth. See [[Password Manager Architecture]] for a full worked design.

**Where do I store tokens in a .NET MAUI app?**
`SecureStorage` (Keychain / Keystore), not `Preferences`. On Windows desktop, use Credential Manager or DPAPI.

**What's the minimum security review before launch?**
The pre-release checklist above plus one afternoon of "Testing your own app like an attacker". For an app that stores other people's secrets (password manager, 2FA, file encryptor), also do [[Security Code Review Checklist - Apps That Hold Secrets]].

**I leaked a key in a commit. Is deleting the commit enough?**
No. Rotate the key immediately; history, forks and caches keep the old value.

**Is an embedded WebView OK for my own website's login?**
It's acceptable for your own first-party origin only if you control both sides, but the system browser with PKCE is still better (password managers, passkeys and SSO work there). Never use a WebView for third-party identity providers.

**Do I need attestation for a small free app?**
Only for endpoints that cost money or grant value (AI calls, trials, referral rewards, leaderboards). Start with rate limits; add attestation when abuse appears.

**What changes for apps used by children?**
Collect the minimum, no third-party tracking or behavioural ads, parental consent where the law requires it (COPPA in the US, GDPR-K in the EU, UK Children's Code), and the store-specific Kids/Families rules. Age-assurance APIs (Apple Declared Age Range, Google Play Age Signals) exist for state app-store laws such as Texas SB 2420 — see [[Shipping to the App Stores]].

## Unverified / changes fast
- `expo-screen-capture` behaviour on iOS 27 and `expo-local-authentication` option names (from memory).
- Play Integrity quotas and request types in 2026.
- MASTG profile names (L1/L2/R) as of 2026.
- Replay window (30 s) and pairing rate limit numbers in the worked example are suggestions, not standards.
- `EncryptedSharedPreferences` deprecation, `signInWithIdToken` nonce handling and Play Integrity decode flow are general knowledge (not re-checked 2026-12-01).

## Real-world references
- [[Postmortems - Security Breaches in Password Managers and Auth]] — real incidents and what failed.
- [[Postmortems - Supply Chain and Update Failures]] — dependency and CI compromises.
- [[Reference Repos - Security and Password Apps]] — open-source security apps to study.
- [[Standards, RFCs and Specs Every App Developer Meets]] — TLS, OAuth, JWT and WebAuthn specs.
- OWASP MASVS: https://mas.owasp.org/MASVS/
- OWASP MASTG: https://mas.owasp.org/MASTG/
- .NET `CryptographicOperations.FixedTimeEquals`: https://learn.microsoft.com/en-us/dotnet/api/system.security.cryptography.cryptographicoperations.fixedtimeequals

## Sources
- https://mas.owasp.org/MASVS/ — MASVS areas (checked 2026-11)
- https://docs.expo.dev/versions/latest/sdk/securestore/ — SecureStore behaviour (2026-11)
- https://supabase.com/docs/guides/database/postgres/row-level-security (2026-11)
- https://firebase.google.com/docs/rules/basics (2026-11)
- https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/mitigate-jailbreaks.md (2026-11)
- https://nextjs.org/blog — monthly security releases (2026-11)
- https://developer.apple.com/app-store/review/guidelines/ — 5.1.2(i), 5.1.1(v) (2026-11)
- https://developer.apple.com/support/offering-account-deletion-in-your-app/ (2026-11)
- https://developer.apple.com/documentation/devicecheck — App Attest (general knowledge, not re-fetched)
- https://developer.android.com/google/play/integrity — Play Integrity (general knowledge, not re-fetched)
- https://firebase.google.com/docs/app-check — App Check (general knowledge, not re-fetched)

- https://supabase.com/docs/guides/auth/social-login/auth-apple (general knowledge, not re-fetched)
- https://www.rfc-editor.org/rfc/rfc8252 — OAuth 2.0 for Native Apps (system browser, PKCE) (general knowledge)
- https://developer.apple.com/news/?id=btkirlj8 — Texas age requirements, Declared Age Range API (search snippet, 2026-12-01)

## Related
- [[Secure Coding Quick Checks by Stack]] · [[Reviewing AI-Generated Code Checklist]] · [[Dependency and Supply-Chain Hygiene]] · [[Testing in Game Engines]]
- [[Backend Services and Auth]] · [[Building with AI]] · [[Full-stack Starter Template for a Solo Dev]] · [[Offline-first and Sync]] · [[Push Notifications and Deep Links]] · [[Security Apps MOC]] · [[Password Manager Architecture]] · [[Crypto Libraries - Don't Roll Your Own]] · [[Security Mistakes, Incidents and Threat Model]] · [[API Security Hardening Checklist]] · [[Local Data Storage and Encryption]] · [[App Development MOC]]
