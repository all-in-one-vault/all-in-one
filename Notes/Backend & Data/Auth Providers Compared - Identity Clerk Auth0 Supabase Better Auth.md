---
created: 2026-11-28
updated: 2026-12-01
tags: [software, backend, auth]
source: claude-chat
cssclasses: [sec-backend]
type: reference
summary: "Choosing who runs sign-in for desktop apps and APIs: ASP.NET Core Identity, OpenIddict, Keycloak/Zitadel, Clerk, Auth0, Supabase Auth, Better Auth, Entra External ID and others, with Nov 2026 free tiers and prices, desktop (PKCE/loopback) fit, passkeys/MFA, lock-in and exit plans, plus AddJwtBearer settings per provider."
use-when: ["picking an auth provider for a desktop app with sync", "comparing Clerk vs Auth0 vs Supabase Auth pricing", "deciding between hosted auth and ASP.NET Core Identity", "planning to move off an auth provider later", "configuring an API to accept a provider's tokens"]
stack: [csharp, dotnet, aspnet-core, oidc, clerk, auth0, supabase, better-auth, keycloak]
level: intermediate
verified: 2026-11-28
---

# Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth

> [!summary] TL;DR
> - **Desktop app + your own .NET API:** a hosted OIDC provider that supports **native public clients with PKCE and loopback redirects** (Auth0, Entra External ID, Keycloak/Zitadel self-hosted) or **OpenIddict** in your API. Clerk and Better Auth are strongest for web/TS apps — check native-app support before choosing them for WPF.
> - Free tiers (2026-11-27): **Clerk 50,000 monthly retained users per app** (no MFA/passkeys on free; Pro $25/mo), **Auth0 25,000 MAU** (Essentials from $35/mo, Professional from $240/mo B2C), **Supabase Pro includes 100,000 MAU** ($25/mo org plan), **Better Auth** and **ASP.NET Core Identity** free (you host).
> - **ASP.NET Core Identity** (.NET 10, passkeys built in) is the cheapest and simplest when you have **one first-party app + one API**; it isn't a standards-based OIDC server.
> - Keep your **user table keyed on `(issuer, sub)`**, store your own profile data, and know how to **export users (and password hashes)** before you commit. That's your exit plan.
> - For end-to-end encrypted apps (journals, notes, password managers): whoever runs login, **encryption keys stay client-side**.

## Use this note when
- You're adding accounts and don't want to build login yourself.
- You're comparing auth vendors by price and features.
- You're worried about being stuck with an auth vendor.
- Wrong note? How OAuth/OIDC/PKCE/JWT work and the desktop sign-in code: [[Auth Protocols OAuth OIDC JWT and Passkeys]]. BaaS auth with row-level security: [[Backend Services and Auth]]. Passkeys inside a password manager: [[Password Manager Features - Generator, Breach Check, TOTP, Passkeys]]. Licence keys without accounts: [[Licence Server and Activation Backend]].

## The options at a glance (checked 2026-11-27 where marked)

| Option | Type | Free | Paid entry | Desktop (PKCE + loopback) | Passkeys / MFA | Lock-in |
|---|---|---|---|---|---|---|
| **ASP.NET Core Identity** (+ `MapIdentityApi`) | Library in your API | Free | Your hosting | Not OIDC; app posts credentials to your API or uses a web page you host | **Passkeys built in (.NET 10)**, TOTP 2FA | None (your DB) |
| **OpenIddict** | OIDC server library in your ASP.NET app | Free (OSS) | Your time | **Yes** (you configure it) | Via Identity | None |
| **Keycloak** | Self-hosted IdP (Java) | Free (OSS) | Your hosting (~1 GB RAM+) | Yes | Yes (WebAuthn, OTP) | Low (standard OIDC; export realm) |
| **Zitadel / Authentik** | Self-hosted or cloud IdP | Free self-host; cloud tiers (*not checked*) | Varies | Yes | Yes | Low |
| **Auth0** (Okta) | Hosted IdP | **25,000 MAU** (passwordless, unlimited social, 1 enterprise connection, custom domain with card verification) | **Essentials from $35/mo**, **Professional from $240/mo** (B2C) | **Yes** (native apps, PKCE) | Yes (MFA features vary by plan) | Medium |
| **Clerk** | Hosted auth, web-first | **50,000 MRU per app** (retained users, not MAU); no MFA/passkeys, 7-day fixed sessions, 3 social connections | **Pro $25/mo** ($20 annual), 50,000 MRU included, then **$0.02/MRU** (volume discounts) | Web-first; native via its OAuth/OIDC provider features (*verify for desktop*) | Pro: MFA, passkeys | Medium–high (SDK-centric) |
| **Supabase Auth** | Part of Supabase | Free plan (projects pause after a week idle; MAU limit *not confirmed this pass*) | **Pro $25/mo per org**, **100,000 MAU** included | Supports PKCE flows (*check native loopback config*) | MFA (TOTP), passkeys status *unverified* | Medium (users in your Supabase Postgres `auth` schema) |
| **Better Auth** | TS library in your app | Free (OSS); joined **Vercel** (announced 2026-07-07) | Your hosting | Via its OIDC-provider plugin (*verify public client + loopback*) | Passkey + 2FA plugins | Low (your DB) |
| **Microsoft Entra External ID** | Hosted (Azure) | Free tier for first N MAU (*not checked*) | Per MAU (*not checked*) | Yes (MSAL) | Yes | Medium |
| **Firebase Auth** | Hosted (Google) | Generous free tier (*not checked*) | Identity Platform pricing | Mobile/web SDKs; desktop via REST/OIDC is awkward | MFA on Identity Platform | Medium |
| **WorkOS AuthKit, Logto, Stack Auth, Kinde** | Hosted | Various free tiers (*not checked*) | Varies | Check per vendor | Varies | Medium |

MAU = monthly active users. Clerk's **MRU** counts users who return after their first day, which can be cheaper than MAU for apps with many one-time sign-ups (per Clerk's pricing page).

## What matters for *your* apps

| Requirement | Why | Who handles it well |
|---|---|---|
| Native desktop sign-in (system browser, PKCE, `http://127.0.0.1:<port>`) | RFC 8252; no embedded WebViews | Auth0, Entra, Keycloak, Zitadel, OpenIddict |
| Access tokens your **.NET API** can validate (JWKS, `aud`) | `AddJwtBearer` | All OIDC providers; Supabase via its JWKS (*verify*); Clerk session JWTs |
| Passkeys | Modern UX, phishing-resistant | Identity (.NET 10), Clerk Pro, Auth0, Keycloak, Better Auth |
| Offline use | Desktop apps run offline for days | Long-lived **refresh tokens** with rotation; check each provider's refresh token lifetime limits |
| Cost at 10k–100k users | Hobby product economics | Self-host / Identity cheapest; Clerk/Supabase generous; Auth0 jumps at paid tiers |
| Data residency (EU) | GDPR simplicity | Self-host in EU; check vendor regions |
| Admin UI for support | "I can't log in" tickets | Hosted IdPs, Keycloak |
| Exit plan | Vendors change pricing | Your DB (Identity, Better Auth, Keycloak) or vendors with password-hash export |

## Cost at three sizes (estimates from the 2026-11 prices above)

| Monthly active / retained users | Clerk | Auth0 | Supabase (Auth part of Pro) | Identity / Better Auth / Keycloak |
|---|---|---|---|---|
| 5,000 | $0 (Hobby) — but no MFA/passkeys; $25 Pro if needed | $0 | $0–25 | Hosting only |
| 40,000 | $0 Hobby or $25 Pro | Above free 25k → paid plan (Essentials pricing scales with MAU; *exact figure not checked*) | $25 | Hosting only |
| 100,000 | $25 + 50,000 × $0.02 = **~$1,025/mo** (before volume discounts above 100k) | Paid plan, likely hundreds+/mo (*not checked*) | $25 (100k included) + overage beyond | Hosting only (bigger box) |

These are rough; check vendor calculators. For a paid desktop utility, 100,000 *active* signed-in users is a great problem to have, but note how per-user pricing changes the maths compared with a €10 VPS.

## Configure your API for each provider

All of these end in the same ASP.NET Core 10 setup (see [[ASP.NET Core Minimal API Zero to Deployed]]); only `Authority`/`Audience` differ.

Not run — check before use.
```csharp
builder.Services.AddAuthentication().AddJwtBearer(o =>
{
    o.Authority = builder.Configuration["Auth:Authority"];
    o.Audience  = builder.Configuration["Auth:Audience"];
    o.MapInboundClaims = false;
    o.TokenValidationParameters.ValidAlgorithms = ["RS256", "ES256"];
    o.TokenValidationParameters.ClockSkew = TimeSpan.FromMinutes(1);
});
```

| Provider | `Auth:Authority` (issuer) | `Auth:Audience` | Notes |
|---|---|---|---|
| Auth0 | `https://YOUR_TENANT.eu.auth0.com/` (or your custom domain) | The **API identifier** you create in Auth0 (e.g. `https://api.example.com`) | Request `audience=` in the authorize call or you get opaque tokens |
| Clerk | Your Clerk Frontend API / issuer URL | Clerk session tokens may not carry `aud` by default; validate `azp` against allowed origins or use a JWT template (*verify*) | Web-first token model |
| Supabase | `https://YOUR_PROJECT.supabase.co/auth/v1` | `authenticated` | Newer projects use asymmetric signing keys with a JWKS endpoint; older ones used a shared HS256 secret (*verify which your project uses*) |
| Keycloak | `https://auth.example.com/realms/myapp` | Client ID of the API (add an audience mapper) | |
| Zitadel | `https://YOUR_INSTANCE.zitadel.cloud` | Project ID / client ID | |
| Entra External ID | `https://YOUR_TENANT.ciamlogin.com/YOUR_TENANT_ID/v2.0` (*check format*) | API app's client ID / App ID URI | Use MSAL in the desktop app |
| OpenIddict (yours) | `https://api.example.com/` | `api` | You define scopes and resources |

If a provider only issues HS256 tokens with a shared secret, treat that secret as highly sensitive, never ship it to clients, and prefer asymmetric keys when available ([[Auth Protocols OAuth OIDC JWT and Passkeys]]).

### Map external identities to your users

Not run — check before use.
```csharp
// One row per (issuer, sub). Create on first authenticated call; never key on email.
public sealed class AppUser
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public string Issuer { get; set; } = "";
    public string Subject { get; set; } = "";
    public string? Email { get; set; }
    public bool EmailVerified { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
}
// b.Entity<AppUser>().HasIndex(u => new { u.Issuer, u.Subject }).IsUnique();

public static async Task<AppUser> EnsureUserAsync(ClaimsPrincipal p, AppDb db, CancellationToken ct)
{
    var iss = p.FindFirstValue("iss")!; var sub = p.FindFirstValue("sub")!;
    var u = await db.AppUsers.SingleOrDefaultAsync(x => x.Issuer == iss && x.Subject == sub, ct);
    if (u is not null) return u;
    u = new AppUser { Issuer = iss, Subject = sub, Email = p.FindFirstValue("email"),
                      EmailVerified = p.FindFirstValue("email_verified") == "true", CreatedAt = DateTimeOffset.UtcNow };
    db.AppUsers.Add(u);
    try { await db.SaveChangesAsync(ct); }
    catch (DbUpdateException) { db.ChangeTracker.Clear(); u = await db.AppUsers.SingleAsync(x => x.Issuer == iss && x.Subject == sub, ct); }
    return u;
}
```

Access tokens often **don't contain `email`**; call the userinfo endpoint once at sign-up, or have the desktop app send the id_token's verified email to a `/me/profile` endpoint that re-validates it.

## ASP.NET Core Identity: when it's enough

- One desktop app (or one web app) + your API, no third-party clients, no "Sign in with X" requirement beyond what Identity's external login handlers give you.
- You want **passkeys** cheaply (.NET 10) and your data in your Postgres.
- `MapIdentityApi` issues ASP.NET-specific bearer tokens (not JWT/OIDC). The desktop app posts email + password (or uses a hosted web page for passkeys) to your API. That violates the "no password grant" spirit of OAuth 2.1 only in the sense that your *own* first-party app collects the password for your *own* server — acceptable for a first-party app, but you lose SSO and third-party integrations.
- Add **OpenIddict** later if you need real OIDC (multiple apps, third parties, standard tokens) — it sits on top of Identity.

## Self-hosted IdP (Keycloak) in Compose

Not run — check before use.
```yaml
# compose fragment — Keycloak behind Caddy at auth.example.com; pin versions; check env names for your release
  keycloak:
    image: quay.io/keycloak/keycloak:26.0        # pick the current major
    command: ["start", "--optimized"]
    environment:
      KC_DB: postgres
      KC_DB_URL: jdbc:postgresql://db:5432/keycloak
      KC_DB_USERNAME: keycloak
      KC_DB_PASSWORD: ${KEYCLOAK_DB_PASSWORD}
      KC_HOSTNAME: https://auth.example.com
      KC_PROXY_HEADERS: xforwarded
      KC_HTTP_ENABLED: "true"
      KC_BOOTSTRAP_ADMIN_USERNAME: admin          # first start only; then create a real admin with MFA and delete this
      KC_BOOTSTRAP_ADMIN_PASSWORD: ${KEYCLOAK_BOOTSTRAP_PASSWORD}
    depends_on: [db]
```

Keycloak wants ~1 GB+ RAM; on a €5 VPS shared with your API and Postgres, that's tight. Back up its database like your own ([[Backups and Disaster Recovery]]) and keep it patched — it's a security-critical service.

## Exit plan (decide before you sign up)

| Question | Why |
|---|---|
| Can I export users **with password hashes** (and in what format, e.g. bcrypt)? | Otherwise every user must reset their password when you move |
| Can I import hashes into the next system? | Identity, Keycloak and most IdPs can import bcrypt (with custom hashers where needed) |
| Are social logins tied to my own OAuth app credentials? | Use your own Google/Microsoft/GitHub client IDs, not the vendor's shared ones, so identities survive a move |
| Is my user ID the vendor's `sub`? | Map to your own `users.id` (above) so a move only changes the `(issuer, sub)` link |
| Can I use a **custom domain** for the login pages? | A move then doesn't change URLs users and password managers know |
| Passkeys are bound to the **RP ID** (domain) | Passkeys created on `vendor.example` don't move; on `auth.yourdomain.com` they might (depends on the new system) |

## Decision guide

| If… | Then… |
|---|---|
| One desktop app + .NET API, tight budget | ASP.NET Core Identity (+ passkeys), or OpenIddict if you want proper OIDC |
| Desktop app, want hosted, standard OIDC, < 25k MAU | Auth0 Free |
| Web/TS app (Next.js, Astro) + simple pricing | Clerk (Hobby → Pro) or Better Auth |
| Already on Supabase | Supabase Auth |
| Need SSO/SAML for business customers | Auth0, WorkOS, Zitadel, Keycloak |
| EU data residency + control | Keycloak/Zitadel self-hosted in EU, or Identity |
| End-to-end encrypted app (journal, notes, password manager) | Any of the above for login, **plus** client-side key derivation; consider passkey PRF (fido2-net-lib) |
| Only licence keys, no accounts | No auth provider: [[Licence Server and Activation Backend]] |

## Worked example

**Situation (example):** a private journal app (WPF desktop first) needs accounts for end-to-end encrypted sync. Budget is a single Hetzner box. Expected users in year one: 3,000. Later you may want "Sign in with Microsoft" and a web app. Decision: start on **ASP.NET Core Identity** in your own Postgres, design so you can add Auth0 or Keycloak as a second issuer without breaking anyone.

**Step 1 — score the options against your actual needs** (1 = poor, 3 = good).

| Need | Identity | Auth0 Free | Clerk Hobby | Keycloak self-host |
|---|---|---|---|---|
| WPF sign-in via system browser or first-party form | 3 | 3 | 1 (web-first) | 3 |
| Passkeys on the free path | 3 (.NET 10) | 2 | 1 (Pro only) | 3 |
| Cost at 3,000 → 30,000 users | 3 | 2 (25k MAU cap) | 3 | 3 (RAM cost) |
| Ops burden for one person | 3 | 3 | 3 | 1 |
| Exit plan | 3 | 2 | 1 | 3 |
| **Total** | **15** | 12 | 9 | 13 |

**Step 2 — Identity with its own token issuer, plus room for a second issuer.** Use a policy scheme that picks the handler by the token's `iss`, so adding Auth0 later is additive.

Not run — check before use.
```csharp
builder.Services.AddIdentityApiEndpoints<IdentityUser>(o =>
    {
        o.Password.RequiredLength = 12;
        o.Lockout.MaxFailedAccessAttempts = 5;
        o.SignIn.RequireConfirmedEmail = true;
    })
    .AddEntityFrameworkStores<AppDb>();

builder.Services.AddAuthentication(o => o.DefaultScheme = "multi")
    .AddPolicyScheme("multi", "Identity or external OIDC", o =>
    {
        o.ForwardDefaultSelector = ctx =>
        {
            var auth = ctx.Request.Headers.Authorization.ToString();
            if (auth.StartsWith("Bearer ey", StringComparison.Ordinal))     // a JWT: external IdP
                return "external";
            return IdentityConstants.BearerScheme;                          // Identity's opaque bearer token
        };
    })
    .AddJwtBearer("external", o =>
    {
        o.Authority = builder.Configuration["Auth:External:Authority"];   // empty until you add Auth0/Keycloak
        o.Audience = builder.Configuration["Auth:External:Audience"];
        o.MapInboundClaims = false;
        o.TokenValidationParameters.ValidAlgorithms = ["RS256", "ES256"];
    });

app.MapGroup("/v1/account").MapIdentityApi<IdentityUser>();
```

**Step 3 — every request resolves to your own `AppUser`.** For Identity tokens the issuer is your API (`https://api.example.com`), subject is the Identity user ID; for external tokens it's `(iss, sub)`. The journal rows reference `AppUser.Id` only.

Not run — check before use.
```csharp
static (string Iss, string Sub) Identify(ClaimsPrincipal p) =>
    p.FindFirstValue("iss") is { } iss
        ? (iss, p.FindFirstValue("sub")!)
        : ("https://api.example.com", p.FindFirstValue(ClaimTypes.NameIdentifier)!);
```

**Step 4 — keep encryption keys out of auth entirely.** The account password unlocks the API session; the journal's encryption key is derived client-side (Argon2id) from a separate passphrase, which the server never sees. An Identity password reset can't decrypt anything. [[Password Manager Architecture]] covers the same split in depth.

**Step 5 — the migration rehearsal (do it once, on staging).**
1. Create an Auth0 tenant on a custom domain (`auth.example.com`) with your own Microsoft and Google OAuth client IDs.
2. Export Identity users: `select id, email, email_confirmed, password_hash from "AspNetUsers"`. Identity v3 hashes are PBKDF2 (`AspNetCore.Identity` format), which Auth0's bulk import supports only via a custom-hash definition (**unverified** — check Auth0's custom password hash docs), otherwise users reset on first sign-in.
3. Link each imported user's Auth0 `sub` to the existing `AppUser` row (`issuer=https://auth.example.com/`).
4. Ship a desktop release that signs in via PKCE + loopback; old versions keep using Identity tokens until you switch Identity off.

**Step 6 — TypeScript side (if a web app arrives).** Better Auth in a Hono or Next.js app can share the same Postgres, but give it its own schema and map its users into `AppUser` the same way.

Not run — check before use.
```ts
import { betterAuth } from "better-auth";
import { Pool } from "pg";

export const auth = betterAuth({
  database: new Pool({ connectionString: process.env.AUTH_DATABASE_URL }),   // separate schema/role from the sync API
  emailAndPassword: { enabled: true, requireEmailVerification: true, minPasswordLength: 12 },
  // passkey and two-factor come from Better Auth plugins; check current plugin names and imports
});
```

## Pitfalls
- **Choosing a web-first SDK for a WPF app** and discovering native flows are second-class. Fix: confirm PKCE + loopback support with a spike first.
- **Keying users on email.** Emails change and can be unverified. Fix: `(issuer, sub)`.
- **Vendor's shared social-login credentials.** Fix: your own OAuth apps.
- **Free tier without MFA** for your own admin account. Fix: MFA on every admin login, even if users don't have it.
- **Per-MAU surprise** after a viral free tier. Fix: model costs at 10× users before launch.
- **Short refresh-token lifetimes** on some plans logging desktop users out every few days. Fix: check limits; configure rotation with long absolute lifetime.
- **Self-hosting an IdP and not patching it.** Fix: hosted, or a patch schedule.

## Checklist
- [ ] Spike: desktop sign-in with PKCE + loopback works against the chosen provider
- [ ] API validates issuer, audience, algorithms
- [ ] Users mapped by `(issuer, sub)` to your own IDs
- [ ] Own OAuth client IDs for social login; custom domain if possible
- [ ] Export (with hashes) tested once
- [ ] Cost modelled at 10× expected users
- [ ] Provider listed as a processor; DPA accepted ([[GDPR and Data Protection for Small Apps]])
- [ ] Admin accounts use MFA

## FAQ

**Which is cheapest at 50,000 users?** Identity, Better Auth or Keycloak (hosting only). Clerk Hobby is also $0 up to 50,000 retained users since 2026-02-05, but without MFA or passkeys; Pro is $25/mo. Auth0 Free stops at 25,000 MAU.

**Do I need an auth provider at all for a licence-key-only utility?** No. A desktop utility or CLI can activate with a key and a machine fingerprint. Add accounts only when you add sync, teams or a customer portal. See [[Licence Server and Activation Backend]].

**Is it safe to let the desktop app collect the password and post it to my API?** For your own first-party app talking to your own server over TLS, yes; that's what `MapIdentityApi` expects. It's not acceptable for third-party clients — those need OIDC with PKCE. See [[Auth Protocols OAuth OIDC JWT and Passkeys]].

**What if the provider goes down?** Users already signed in keep working until their access token expires (keep 5–15 minutes) and refresh fails. Desktop apps should keep working offline with the last known entitlement. Hosted IdP outages do happen; see the Okta incidents in [[Postmortems - Security Breaches in Password Managers and Auth]].

**Where are users' personal data stored, for GDPR?** With a hosted provider, in their region (Auth0 and Clerk let you pick or default to US/EU; check). List them as a processor and sign their DPA. With Identity or Keycloak it's your own database. See [[GDPR and Data Protection for Small Apps]].

**How do I back up auth?** If it's in your Postgres, it's in your normal `pg_dump`/WAL backups. For Keycloak, back up its database and export realms. For hosted providers, schedule a user export (with hashes where offered) monthly. See [[Backups and Disaster Recovery]].

**Can teams and seats live in the provider?** Clerk Organizations and Auth0 Organizations exist, but keep the source of truth for seats and roles in your own tables, linked to billing. See [[Multi-Tenant and Team Accounts]].

**Are passkeys portable if I switch providers?** Only if the RP ID (domain) stays the same and the new system can import the credential public keys. Use your own domain from day one.

## What great looks like

Before calling an auth integration finished, an AI should be able to tick every row with evidence:

| Area | Acceptance check |
|---|---|
| Identity key | Users table has a unique `(issuer, subject)`; email is an attribute, never the join key |
| Token validation | API rejects: wrong `iss`, wrong `aud`, expired token, `alg: none`, token signed by another tenant of the same vendor. One test each |
| Key rotation | JWKS fetched and cached by the library (not a pasted public key); a test with a second key ID passes |
| Session lifetime | Documented: access token lifetime, refresh token lifetime/rotation, idle and absolute session timeouts |
| Sign-out | Revokes the refresh token / server session, not just a client-side delete |
| Account recovery | A tested path when a user loses their passkey/2FA device, with rate limits and an audit log entry |
| Admin protection | All admin accounts use MFA (passkey preferred); admin role is in *your* DB, not a client-editable claim |
| Abuse controls | Sign-up and sign-in rate-limited; bot protection on sign-up for free products |
| Exit plan | A user export was run once and the import path is written down |
| Privacy | Provider listed as processor with a signed DPA; region chosen; account deletion also deletes at the provider |
| Cost | Monthly cost modelled at 1×, 10× and 100× expected users |

## Choosing by project type (not only desktop)

| Project | Best-fit default | Why | Watch out |
|---|---|---|---|
| **Web SaaS on Next.js/Astro/SvelteKit + TS API** | Better Auth (own DB) or Clerk | First-class web SDKs, organisations, passkeys | Clerk's per-MRU cost at scale; Better Auth needs you to patch and run it |
| **Discord bot with a web dashboard** | "Sign in with Discord" (OAuth2 code flow) through Better Auth, Auth.js or your own small handler | Users already have Discord; you need their Discord user ID and the guilds they manage | Scope minimisation (`identify guilds`); permission checks per guild on *every* dashboard write; see [[Discord Bot Security, Permissions and Abuse Prevention]] |
| **Mobile app (Expo / native)** | Supabase Auth, Clerk Expo SDK, Auth0, Better Auth's Expo client | Native SDKs handle secure storage and deep-link redirects | Apple requires *Sign in with Apple* if you offer other third-party social logins on iOS (App Store Guideline 4.8; check current wording) |
| **Desktop app + .NET API** | ASP.NET Core Identity, OpenIddict, Auth0 | See the tables above | Loopback redirect support |
| **Game (Steam/console/indie)** | Platform identity first (Steam session tickets, Epic Account Services, console IDs) verified server-side; optional email account for cross-platform | Players won't create another account | Link multiple platform identities to one internal player ID; see [[Game Backends beyond Roblox]] |
| **Browser extension** | OIDC with PKCE via `chrome.identity.launchWebAuthFlow`, or sharing the web app's session via your API | Extensions are public clients | Never embed client secrets in the extension package |
| **CLI tool** | OAuth 2.0 Device Authorization Grant (RFC 8628) or loopback PKCE | No browser inside the terminal | Store tokens in the OS keychain, not a dotfile in plain text |
| **B2B SaaS selling to companies** | Auth0, WorkOS, Zitadel, Keycloak | SAML/OIDC SSO and SCIM provisioning | SSO is often what pushes you onto a paid tier; price it into the enterprise plan |

## Validating provider tokens outside .NET

The `AddJwtBearer` section covers ASP.NET Core. The same checks in Node and Python:

Not run — check before use.
```ts
// Node (Hono or Fastify): validate an OIDC access token with jose; JWKS is fetched and cached for you
import { createRemoteJWKSet, jwtVerify } from "jose";

const ISSUER = process.env.OIDC_ISSUER!;              // e.g. https://YOUR_TENANT.eu.auth0.com/  (trailing slash matters for Auth0)
const AUDIENCE = process.env.OIDC_AUDIENCE!;          // your API identifier
const jwks = createRemoteJWKSet(new URL(".well-known/jwks.json", ISSUER));

export async function verifyAccessToken(authHeader?: string) {
  if (!authHeader?.startsWith("Bearer ")) throw new Error("missing token");
  const { payload } = await jwtVerify(authHeader.slice(7), jwks, {
    issuer: ISSUER,
    audience: AUDIENCE,
    algorithms: ["RS256", "ES256"],                   // never accept "none" or HS256 for third-party tokens
    clockTolerance: 30,
  });
  return { issuer: payload.iss!, subject: payload.sub!, scope: String(payload.scope ?? "") };
}
```

Not run — check before use.
```python
# Python (FastAPI): PyJWT with a cached JWKS client
import os
import jwt
from jwt import PyJWKClient
from fastapi import Depends, HTTPException, Request

ISSUER = os.environ["OIDC_ISSUER"]
AUDIENCE = os.environ["OIDC_AUDIENCE"]
jwks = PyJWKClient(f"{ISSUER.rstrip('/')}/.well-known/jwks.json", cache_keys=True)

def current_identity(request: Request) -> dict:
    auth = request.headers.get("authorization", "")
    if not auth.startswith("Bearer "):
        raise HTTPException(401)
    token = auth[7:]
    try:
        key = jwks.get_signing_key_from_jwt(token).key
        claims = jwt.decode(token, key, algorithms=["RS256", "ES256"], audience=AUDIENCE, issuer=ISSUER, leeway=30)
    except jwt.PyJWTError:
        raise HTTPException(401)
    return {"issuer": claims["iss"], "subject": claims["sub"]}
```

Then map `(issuer, subject)` to your internal user ID exactly as in "Map external identities to your users" above. Some providers publish JWKS somewhere other than `/.well-known/jwks.json`; read `jwks_uri` from the issuer's `/.well-known/openid-configuration` when unsure.

## Second worked example — Discord bot dashboard login

**Situation (example):** a moderation bot gets a web dashboard where server admins change settings. Stack: Hono API + Postgres + a small React front end. No passwords at all.

1. **Register an OAuth2 redirect** in the Discord Developer Portal (`https://dash.example.com/auth/discord/callback`). Scopes: `identify guilds`. Do not request `email` unless you will email people.
2. **Authorization code flow with `state` and PKCE.** The server exchanges the code with the client secret (confidential client; the secret never reaches the browser).
3. **Session, not JWT in localStorage.** Create a server-side session row and set an `HttpOnly; Secure; SameSite=Lax` cookie. Store Discord's access/refresh tokens encrypted at rest, only if you need to call Discord on the user's behalf later; otherwise discard them after reading the guild list.
4. **Users table:** `unique (issuer = 'discord', subject = discord_user_id)`. Discord user IDs are snowflakes; store as `bigint` or text, never as a JS `number` (precision loss above 2^53).
5. **Authorise per guild on every write.** The guild list from login is a snapshot. On each settings change, confirm via the bot's own gateway/REST view that the user still has Manage Server in that guild and that the bot is still in it. Cache that check for seconds, not hours.
6. **Audit log:** every settings change writes `(guild_id, actor_user_id, change, at)`; show it in the dashboard. See [[Admin Back-Office]] for the audit table pattern.
7. **Exit plan is trivial:** identities are Discord's; your data is keyed by `(discord, user_id)`. If you later add email login, it becomes a second identity linked to the same internal user.

More on the bot side: [[Discord Bot Architecture and Scaling]] and [[Discord Bot Full Build Walkthrough - Feature-Rich Community Bot]].

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Decoding a JWT (`jwt.decode` without verification / `jwt-decode` in Node) and trusting the claims | Verify signature, `iss`, `aud`, `exp` with the provider's JWKS |
| Using an ID token as an API access token | APIs accept access tokens with your API's `aud`; ID tokens are for the client |
| Storing tokens in `localStorage` for a first-party web app | Server session + HttpOnly cookie (BFF pattern) |
| Reading roles from a user-editable metadata field (e.g. public/unsafe metadata) | Roles live in your DB or in provider fields only the backend can write |
| Linking accounts automatically on matching email from an unverified provider | Link only verified emails, and ask the user to confirm |
| Copying the vendor's sample with dev keys and leaving them in production config | Separate dev/prod instances, keys from env/secret store |
| Rolling your own password hashing | Use Identity / Better Auth / the vendor; Argon2id or PBKDF2 with current parameters if you must |
| Forgetting to delete the user at the provider when the account is deleted | Deletion job calls the provider's delete-user API and logs it |

## More FAQ

**Clerk or Better Auth for a new Next.js SaaS?** Clerk if speed to launch and a hosted admin UI matter more than per-user cost; Better Auth if you want users in your own Postgres, no per-user fees and are happy to update a library. Both support organisations and passkeys (Clerk on Pro).

**Do I need Sign in with Apple?** On iOS, if the app offers third-party or social login as the primary way to sign in, Apple's guideline generally requires an equivalent privacy-focused option such as Sign in with Apple; there are exceptions (your own account system only, enterprise, etc.). Check the current App Review Guideline 4.8 before submission (**unverified** wording).

**How do Discord bots authenticate to my API (bot → API, no user)?** That is machine-to-machine: a shared secret or a client-credentials token for the bot process, scoped to bot-only endpoints, plus the user's Discord ID passed as data, not as proof of identity. Rate-limit by user ID.

**Where do UK, EU and US rules differ for login data?** Login data is personal data everywhere. UK and EU GDPR treat the provider as a processor needing a contract and transfer safeguards (UK IDTA/Addendum, EU SCCs or the EU–US Data Privacy Framework for certified US vendors). US state laws (CCPA/CPRA and others) need service-provider contract terms. See [[GDPR and Data Protection for Small Apps]].

## Unverified / changes fast
- Apple App Review Guideline 4.8 current wording on Sign in with Apple.
- Discord OAuth2 scopes and token lifetimes (as remembered).
- Supabase Free MAU limit and passkey support; Supabase JWKS/asymmetric key status for your project.
- Clerk's native/desktop OAuth support and `aud` handling.
- Auth0 paid pricing beyond the "from" figures; refresh-token limits per plan.
- Entra External ID, Firebase, WorkOS, Logto, Stack Auth, Kinde pricing (not checked).
- Better Auth licence and OIDC-provider plugin maturity after the Vercel move.
- Keycloak env var names for your version.
- Auth0 bulk import support for ASP.NET Core Identity PBKDF2 hashes via custom hash definitions.
- Better Auth plugin names and options for passkeys and two-factor in its current release.

## Real-world references
- [[Postmortems - Security Breaches in Password Managers and Auth]] — Okta (2022, 2023), Storm-0558 signing-key theft, Uber MFA fatigue: what goes wrong at the identity layer.
- [[Reference Repos - Backends and APIs]] — Supabase `auth` (MIT) and the ASP.NET Core samples show how sign-in is wired in real projects.
- [[Reference Repos - Security and Password Apps]] — how Bitwarden and other end-to-end encrypted apps separate account login from data encryption.
- [[Standards, RFCs and Specs Every App Developer Meets]] — OAuth 2.1 draft, RFC 8252 (native apps), RFC 7636 (PKCE), WebAuthn Level 3.
- Clerk changelog, 50,000 free MRUs — https://clerk.com/changelog/2026-02-05-new-plans-more-value
- Auth0 pricing — https://auth0.com/pricing
- ASP.NET Core passkeys — https://learn.microsoft.com/en-us/aspnet/core/security/authentication/passkeys

## Sources
- https://clerk.com/pricing — Clerk Hobby 50,000 MRU, Pro $25 ($20 annual), $0.02/MRU overage, free-tier limits (checked 2026-11-27)
- https://clerk.com/changelog/2026-02-05-new-plans-more-value — free allowance raised from 10,000 to 50,000 MRU on 2026-02-05 (seen via search 2026-11-28)
- https://auth0.com/pricing — Auth0 Free 25,000 MAU and features, Essentials from $35, Professional from $240 (checked 2026-11-27)
- https://supabase.com/pricing — Supabase Pro $25/org, 100k MAU (checked via search 2026-11-27)
- https://www.better-auth.com/ — Better Auth features and plugins (checked 2026-11-27)
- https://www.better-auth.com/blog/better-auth-joins-vercel — joined Vercel, 2026-07-07 (checked 2026-11-27)
- https://learn.microsoft.com/en-us/aspnet/core/security/authentication/passkeys — Identity passkeys (.NET 10) (earlier pass)
- https://datatracker.ietf.org/doc/html/rfc8252 — native app requirements (earlier pass)

## Related
- [[Discord Bot Architecture and Scaling]] · [[Discord Bot Security, Permissions and Abuse Prevention]] · [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]]
- [[Backend & Data MOC]] · [[Auth Protocols OAuth OIDC JWT and Passkeys]] · [[Backend Services and Auth]]
- [[ASP.NET Core Minimal API Zero to Deployed]] · [[Node and TypeScript APIs with Hono and Fastify]] · [[API Security Hardening Checklist]]
- [[Password Manager Architecture]] · [[Transactional Email for Apps]] · [[GDPR and Data Protection for Small Apps]]
- [[Choosing a Backend as a Solo Dev]]
- [[Multi-Tenant and Team Accounts]] — organisations, roles, invites and seats on top of any provider
