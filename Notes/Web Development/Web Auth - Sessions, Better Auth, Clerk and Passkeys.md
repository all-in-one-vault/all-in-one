---
created: 2026-11-27
updated: 2026-12-01
tags: [web-development, auth, sessions, passkeys, better-auth, clerk, supabase]
source: claude-chat
cssclasses: [sec-webdev]
type: guide
summary: "Adding login to a website in 2026: sessions vs JWTs, cookie settings, and when to use Better Auth (self-hosted, now also maintains Auth.js), Clerk (50k free retained users), Supabase Auth or passkeys, with a full Better Auth + Next.js 16 setup."
use-when: ["adding sign-up and login to a Next.js, SvelteKit or Astro site", "choosing between Better Auth, Auth.js, Clerk and Supabase Auth", "deciding sessions vs JWT", "adding passkeys or social login", "protecting pages and Server Actions"]
stack: [better-auth, authjs, clerk, supabase, nextjs, webauthn, typescript]
level: intermediate
verified: 2026-11-28
---

# Web Auth — Sessions, Better Auth, Clerk and Passkeys

> [!summary] TL;DR
> - For websites, use **server sessions in an HttpOnly cookie**. JWTs in `localStorage` are the wrong default.
> - **Better Auth** (stable 1.7.x, 1.8 in beta, 2026-11) is the default self-hosted choice for TypeScript sites. The Better Auth team has maintained **Auth.js** since 2025-09-22 and recommends Better Auth for new projects.
> - **Clerk** if you want hosted UI, orgs and MFA with zero work: free **Hobby** plan covers **50,000 monthly retained users** per app (since 2026-02-05). **Supabase Auth** if your database is Supabase.
> - Offer **passkeys** plus a fallback (email magic link or password + TOTP). Social login (Google, GitHub, Discord for gamers) cuts friction.
> - **Check auth inside every Server Action, route handler and loader** — not only in `proxy.ts`/middleware.

## Use this note when
- You are adding accounts to a site (SaaS, licence portal, community, game leaderboard).
- You are picking an auth provider and comparing cost.
- You need the exact cookie flags and route protection code.

Read instead: [[Auth Protocols OAuth OIDC JWT and Passkeys]] for protocol detail (OAuth 2.1, PKCE, JWT pitfalls), [[Backend Services and Auth]] for mobile and BaaS auth, [[Password Manager Features - Generator, Breach Check, TOTP, Passkeys]] for passkeys from the password-manager side.

## Sessions vs JWT for websites

| | Server session (opaque id in cookie) | Stateless JWT |
|---|---|---|
| Where | Cookie holds a random id; session row in DB/Redis | Token holds signed claims |
| Logout / revoke | Delete the row — instant | Hard; need short expiry + deny list |
| Size | ~40 bytes | 500 B – several KB per request |
| Stealing via XSS | HttpOnly cookie can't be read by JS | If in `localStorage`, any XSS steals it |
| Best for | Websites and web apps on one domain | Service-to-service APIs, short-lived access tokens for mobile/desktop |

Most libraries (Better Auth, Auth.js database strategy) use sessions, sometimes with a short-lived signed **cookie cache** to avoid a DB hit per request.

### The cookie
```http
Set-Cookie: __Host-session=Yx8...; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=2592000
```
- `__Host-` prefix: forces `Secure`, `Path=/`, no `Domain` — can't be overwritten by a subdomain.
- `HttpOnly`: JavaScript can't read it.
- `SameSite=Lax`: blocks most cross-site POSTs (CSRF), still allows normal link clicks. Use `Strict` for admin panels.
- Rotate the session id at login and privilege change; expire idle sessions.

## Provider comparison (checked 2026-11)

| Option | Type | Price | Strengths | Watch out |
|---|---|---|---|---|
| **Better Auth** | Open-source library, your DB | Free (MIT) | Email/password, social, magic link, passkeys, 2FA, orgs via plugins; works with Next.js, SvelteKit, Astro, Hono, Expo | You run the DB, email sending, and security updates |
| **Auth.js (NextAuth v5)** | Open-source library | Free | Huge OAuth provider list | v5 stayed "beta" for years; now maintained by the Better Auth team, which steers new projects to Better Auth |
| **Clerk** | Hosted | Hobby free up to 50,000 MRU/app; Pro about $25/month ($20 annual) + about $0.02 per extra user | Drop-in `<SignIn/>`, user management UI, orgs, MFA, bot protection | Vendor lock-in; "retained user" = returns a day+ after signing up |
| **Supabase Auth** | Hosted with Supabase Postgres | Free tier commonly listed as 50,000 MAU (**unverified** on Supabase's page) | Row-level security ties auth to data | Best only if you use Supabase |
| **WorkOS AuthKit / Auth0 / Cognito / Firebase Auth** | Hosted | Varies | Enterprise SSO (WorkOS), mature (Auth0) | Cost at scale (Auth0); clunky DX (Cognito) |
| **Roll your own** | — | — | — | Don't, except for learning. Use a library |

## Decision guide
| Situation | Pick |
|---|---|
| Your own Postgres/SQLite, TypeScript stack, want control | **Better Auth** |
| Want auth done today, will pay later if it grows | **Clerk** |
| Already on Supabase | **Supabase Auth** with `@supabase/ssr` |
| Existing NextAuth/Auth.js app that works | Keep it; plan a migration with the official guide |
| B2B customers asking for SAML SSO | WorkOS or Clerk/Better Auth SSO plugin |
| Desktop app licence login via browser | OAuth device/loopback flow — see [[Auth Protocols OAuth OIDC JWT and Passkeys]] and [[Licensing and Anti-Piracy]] |

## Better Auth + Next.js 16: full setup

Not run — check before use.

```bash
npm install better-auth
# Passkeys live in a plugin; in recent versions it may be a separate package — check the docs
npm install @better-auth/passkey
```
```bash
# .env.local  (placeholders — never commit real values)
BETTER_AUTH_SECRET=GENERATE_A_32_BYTE_RANDOM_STRING
BETTER_AUTH_URL=http://localhost:3000
DATABASE_URL=postgres://USER:PASSWORD@HOST:5432/DB
GITHUB_CLIENT_ID=YOUR_GITHUB_CLIENT_ID
GITHUB_CLIENT_SECRET=YOUR_GITHUB_CLIENT_SECRET
DISCORD_CLIENT_ID=YOUR_DISCORD_CLIENT_ID
DISCORD_CLIENT_SECRET=YOUR_DISCORD_CLIENT_SECRET
```
```ts
// lib/auth.ts
import "server-only";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins";
import { passkey } from "@better-auth/passkey";
import { Pool } from "pg";
import { sendEmail } from "@/lib/mail";

export const auth = betterAuth({
  database: new Pool({ connectionString: process.env.DATABASE_URL }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    minPasswordLength: 12,
    sendResetPassword: async ({ user, url }) => sendEmail(user.email, "Reset your password", url),
  },
  emailVerification: {
    sendVerificationEmail: async ({ user, url }) => sendEmail(user.email, "Verify your email", url),
    sendOnSignUp: true,
  },
  socialProviders: {
    github: { clientId: process.env.GITHUB_CLIENT_ID!, clientSecret: process.env.GITHUB_CLIENT_SECRET! },
    discord: { clientId: process.env.DISCORD_CLIENT_ID!, clientSecret: process.env.DISCORD_CLIENT_SECRET! },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,      // 30 days
    updateAge: 60 * 60 * 24,           // refresh expiry daily on use
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  rateLimit: { enabled: true, window: 60, max: 20 },
  plugins: [passkey({ rpName: "Example App" }), twoFactor(), nextCookies()],  // nextCookies last
});
export type Session = typeof auth.$Infer.Session;
```
```bash
# Create the tables Better Auth needs (users, sessions, accounts, verification, passkeys...)
npx @better-auth/cli generate   # emits SQL/ORM schema
npx @better-auth/cli migrate    # applies it with the built-in Kysely adapter
```
```ts
// app/api/auth/[...all]/route.ts
import { auth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";
export const { GET, POST } = toNextJsHandler(auth);
```
```ts
// lib/auth-client.ts
import { createAuthClient } from "better-auth/react";
import { passkeyClient } from "@better-auth/passkey/client";
import { twoFactorClient } from "better-auth/client/plugins";
export const authClient = createAuthClient({ plugins: [passkeyClient(), twoFactorClient()] });
```
```tsx
// app/login/login-buttons.tsx
"use client";
import { authClient } from "@/lib/auth-client";

export function LoginButtons() {
  return (
    <div className="grid gap-2">
      <button onClick={() => authClient.signIn.passkey()}>Sign in with a passkey</button>
      <button onClick={() => authClient.signIn.social({ provider: "discord", callbackURL: "/dashboard" })}>Continue with Discord</button>
      <button onClick={() => authClient.signIn.social({ provider: "github", callbackURL: "/dashboard" })}>Continue with GitHub</button>
    </div>
  );
}
```
```ts
// lib/session.ts — use in Server Components, Server Actions, route handlers
import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}
export async function requireUser() {
  const s = await getSession();
  if (!s) redirect("/login");
  return s.user;
}
```
```ts
// proxy.ts — optimistic redirect only (fast, no DB); real checks happen in pages/actions
import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

export function proxy(req: NextRequest) {
  if (!getSessionCookie(req)) return NextResponse.redirect(new URL("/login", req.url));
  return NextResponse.next();
}
export const config = { matcher: ["/dashboard/:path*", "/account/:path*"] };
```
```tsx
// app/dashboard/page.tsx
import { requireUser } from "@/lib/session";
export default async function Dashboard() {
  const user = await requireUser();
  return <h1>Welcome back, {user.name}</h1>;
}
```
Adding passkeys to an existing account: `authClient.passkey.addPasskey()` from a settings page after the user is signed in.

## Clerk in 30 seconds
```bash
npm install @clerk/nextjs
```
```ts
// proxy.ts
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
const isProtected = createRouteMatcher(["/dashboard(.*)"]);
export default clerkMiddleware(async (auth, req) => { if (isProtected(req)) await auth.protect(); });
export const config = { matcher: ["/((?!_next|.*\\..*).*)", "/(api|trpc)(.*)"] };
```
Wrap `app/layout.tsx` in `<ClerkProvider>`, drop in `<SignIn />`, and read `const { userId } = await auth()` in server code. Keys go in `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY`.

## Passkeys: what to know
- A passkey is a WebAuthn credential synced by the platform (iCloud Keychain, Google Password Manager, Windows Hello, or a password manager).
- **Relying Party ID** = your domain (`example.com`). A passkey made on `localhost` won't work in production; one made on `app.example.com` with RP ID `example.com` works on subdomains.
- Offer passkey creation **after** first sign-in ("Sign in faster next time?"), then "Sign in with a passkey" with conditional UI (`autocomplete="username webauthn"`) on the login field.
- Keep a recovery path: verified email + second factor. Never make passkey the only key with no recovery.

## Security checklist
- [ ] HttpOnly, Secure, SameSite=Lax cookies; `__Host-` prefix where the library allows
- [ ] Passwords hashed by the library (scrypt/Argon2id); min length 12; check against breached lists if possible
- [ ] Rate limits on sign-in, sign-up, reset and verification endpoints
- [ ] Same response for "no such user" and "wrong password" (no account enumeration)
- [ ] Email verification before sensitive actions
- [ ] Session rotation on login; "sign out everywhere" button
- [ ] Auth + **authorisation** (does this user own this row?) in every action and handler
- [ ] OAuth callback URLs registered exactly; `state` and PKCE handled by the library
- [ ] Secrets only in env vars; `BETTER_AUTH_SECRET` unique per environment
- [ ] 2FA available (TOTP) for admin accounts at least

## Quick reference
| Task | Better Auth | Clerk | Supabase |
|---|---|---|---|
| Get session (server) | `auth.api.getSession({ headers })` | `await auth()` | `supabase.auth.getUser()` |
| Get session (client) | `authClient.useSession()` | `useUser()` | `supabase.auth.getSession()` |
| Sign out | `authClient.signOut()` | `<SignOutButton/>` | `supabase.auth.signOut()` |
| Protect route | `requireUser()` in page | `auth.protect()` | check `getUser()` + RLS |

## Better Auth on Astro 7
An example sales sites are Astro, so the licence portal may live there too. Better Auth's handler is framework-agnostic (`auth.handler(request)`).

Not run — check before use.
```ts
// src/pages/api/auth/[...all].ts
import type { APIRoute } from "astro";
import { auth } from "../../../lib/auth";
export const prerender = false;
export const ALL: APIRoute = (ctx) => auth.handler(ctx.request);
```
```ts
// src/middleware.ts — load the session once per request, expose on locals
import { defineMiddleware } from "astro:middleware";
import { auth } from "./lib/auth";
export const onRequest = defineMiddleware(async (ctx, next) => {
  if (ctx.isPrerendered) return next();             // static pages have no request headers
  const s = await auth.api.getSession({ headers: ctx.request.headers });
  ctx.locals.user = s?.user ?? null;
  ctx.locals.session = s?.session ?? null;
  return next();
});
```
Type `locals` in `src/env.d.ts` (`declare namespace App { interface Locals { user: … } }`). Account pages set `export const prerender = false` and redirect when `Astro.locals.user` is null. Astro 7's new `src/fetch.ts` (advanced routing) can also host this logic; middleware is still supported — **unverified** whether either is preferred for auth in v7.

## Magic links and email OTP (good for buyers)
People who buy a desktop app once a year forget passwords. A magic link plus optional passkey is the lowest-support option.
```ts
// lib/auth.ts (excerpt) — Better Auth magic link plugin
import { magicLink } from "better-auth/plugins";
plugins: [
  magicLink({
    expiresIn: 60 * 10,                               // 10 minutes
    sendMagicLink: async ({ email, url }) => sendEmail(email, "Your sign-in link", url),
  }),
  passkey({ rpName: "ClipKeep", rpID: "example.com" }),
  nextCookies(),
]
// client: await authClient.signIn.magicLink({ email, callbackURL: "/account" });
```
Email security scanners (Microsoft Defender Safe Links, Mimecast) **pre-open links**, which can burn single-use tokens. Mitigate with a landing page that needs a click ("Continue to sign in") before the token is consumed, or use a 6-digit email OTP instead (`emailOTP` plugin).

## Session lifetimes that make sense
| Site part | Absolute lifetime | Idle timeout | Re-auth for |
|---|---|---|---|
| Customer licence portal | 30 days | 7 days | Changing email, deleting account, viewing full licence key |
| Admin panel | 12 hours | 30 min | Every refund or key reissue (step-up with TOTP or passkey) |
| Community/forum | 90 days | 30 days | Password change |

Better Auth: `session.expiresIn` and `updateAge` control absolute/sliding expiry; "fresh" session checks (`freshAge`) gate sensitive endpoints — confirm option names in the docs.

## CSRF and origins
Better Auth checks the `Origin` header against `baseURL` plus `trustedOrigins` for state-changing requests. If you serve the portal on `account.example.com` and the marketing site on `example.com`, list both in `trustedOrigins`. Do **not** add `*`. Combined with `SameSite=Lax` cookies this covers CSRF for form posts; see [[Web Security - OWASP Top 10 2025, CSP and Headers]].

## Deleting accounts (GDPR, UK GDPR, US state privacy laws)
Give users a self-serve "Delete my account" that removes the user, sessions, accounts and passkeys, and keeps only what law requires (tax records for as long as your tax authority requires — e.g. 6 years in the UK; check your own country — ideally kept in the payment provider, not your DB). Better Auth has `user.deleteUser` with an optional verification email — enable it. See [[GDPR and Data Protection for Small Apps]] and [[UK Tax and Business Basics for Selling Software]].

## Worked example
**Goal:** the website of ClipKeep, an example Windows clipboard-history app with optional end-to-end encrypted sync, has a **customer portal** (`/account`) for licences and billing, and the desktop app needs a "Sign in to activate" button. Key rule: **the website account is not the encryption key.** The sync passphrase never touches the website, and the website login can never decrypt anything.

Not run — check before use.

**Step 1 — decide the factors.** Magic link (primary), passkey (offered after first sign-in), TOTP 2FA (optional, required for the admin role). No social login: for a product that promises privacy, fewer third parties is a selling point ([[Selling a Security App]]).

**Step 2 — configure Better Auth** with the magic-link, passkey and two-factor plugins (snippets above), Postgres, `requireEmailVerification`, and rate limits tightened for `/sign-in/magic-link` (e.g. 3 per 10 minutes per IP and per email).

**Step 3 — link the desktop app with a device code (no password typed into the app).**
```ts
// app/api/device/start/route.ts — the app calls this, shows the user a code
import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";
const alphabet = "BCDFGHJKLMNPQRSTVWXZ23456789";           // no vowels/0/1: no rude words, no O/0 confusion
const code = () => Array.from(randomBytes(8), (b) => alphabet[b % alphabet.length]).join("").replace(/(.{4})/, "$1-");

export async function POST() {
  const deviceSecret = randomBytes(32).toString("base64url");   // app keeps this, polls with it
  const userCode = code();
  await db.deviceLink.create({ data: { userCode, deviceSecretHash: sha256(deviceSecret), expiresAt: new Date(Date.now() + 10 * 60_000) } });
  return Response.json({ userCode, deviceSecret, verifyUrl: "https://example.com/link", interval: 5 });
}
```
```ts
// app/link/actions.ts — the signed-in user types the code shown in the app
"use server";
import { z } from "zod";
import { requireUser } from "@/lib/session";
import { db } from "@/lib/db";
export async function approve(_: unknown, fd: FormData) {
  const user = await requireUser();
  const userCode = z.string().trim().toUpperCase().regex(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/).parse(fd.get("code"));
  const link = await db.deviceLink.findUnique({ where: { userCode } });
  if (!link || link.expiresAt < new Date() || link.userId) return { ok: false, error: "Code not found or expired" };
  await db.deviceLink.update({ where: { userCode }, data: { userId: user.id } });
  return { ok: true };
}
```
```ts
// app/api/device/poll/route.ts — app polls every `interval` seconds with its deviceSecret
export async function POST(req: Request) {
  const { deviceSecret } = await req.json();
  const link = await db.deviceLink.findFirst({ where: { deviceSecretHash: sha256(String(deviceSecret)) } });
  if (!link || link.expiresAt < new Date()) return Response.json({ status: "expired" }, { status: 410 });
  if (!link.userId) return Response.json({ status: "pending" });
  await db.deviceLink.delete({ where: { id: link.id } });            // one use
  const token = await issueDeviceToken(link.userId);                 // long-lived, revocable, scoped to licence checks
  return Response.json({ status: "approved", token });
}
```
This is the shape of the OAuth 2.0 Device Authorization Grant (RFC 8628). If your Better Auth version ships a device-authorization plugin, prefer it over hand-rolled code — **unverified** which version adds it. Rate-limit `/link` approvals per user, and show the device name and IP region on the approval page so users can spot phishing ("Did you just click Sign in on a PC called GAMING-RIG?").

**Step 4 — store the device token in Windows Credential Manager** (DPAPI-protected) on the app side — see [[Desktop Hardening - Memory, Clipboard, Lock and Unlock]].

**Step 5 — portal pages** call `requireUser()` and list devices from the licensing table; "Sign out everywhere" deletes all sessions **and** revokes device tokens.

**Step 6 — test.** Expired code, reused code, two apps racing the same code, magic link opened by a link scanner, and sign-in with JS disabled (magic link should still work).

## Pitfalls
- **Using the website login to protect end-to-end encrypted data** — a site breach would then expose it. Keep zero-knowledge: the encryption key comes only from a passphrase (or device key) on the user's device.
- **Single-use magic links consumed by email scanners** — add a confirm click or use OTP codes.
- **Auth only in middleware/`proxy.ts`.** Server Actions and API routes can be called directly. Re-check inside.
- **Storing tokens in `localStorage`.** One XSS = account takeover. Use HttpOnly cookies.
- **Checking authentication but not authorisation** — logged in ≠ allowed to edit invoice 123 (OWASP A01).
- **Different `BETTER_AUTH_URL`/callback URLs between preview and production** breaking OAuth. Set per environment.
- **Trusting the client's `userId`** in a request body. Take it from the session.
- **Leaving default email templates and no SPF/DKIM** — verification emails land in spam. Use a transactional sender (Resend, Postmark, SES).

## FAQ
**Does a simple app-selling site need accounts at all?** Often no. Paddle, Polar and Stripe give customers a hosted portal and email the licence key. Add accounts only for device management, cloud sync or a community.

**Better Auth or Clerk for a one-person business?** Better Auth if you already run a database and want no per-user bill; Clerk if you want hosted UI and MFA today and accept lock-in. Both are fine at indie scale.

**Is Auth.js dead?** No, but since 2025-09-22 it is maintained by the Better Auth team, which recommends Better Auth for new projects. Keep working Auth.js apps; don't start new ones on it.

**Can passkeys be the only sign-in method?** Not yet for a consumer product: some users have no synced passkey provider. Offer passkeys plus magic link or OTP, and a recovery path.

**Where should the desktop app keep its login?** A revocable device token (not the session cookie) in the OS credential store, refreshed or revoked from the portal.

**How do I stop account enumeration on magic-link sign-in?** Always reply "If that email has an account, a link is on its way", with the same timing for both cases.

**Do I need SameSite=Strict?** Lax is right for most sites because it still lets people arrive logged in from an email link. Use Strict for admin panels.

**What breaks auth on preview deploys?** OAuth callback URLs and `BETTER_AUTH_URL` that point at production, and passkeys bound to the production RP ID. Use a separate preview environment with its own secrets.

## What great looks like
- [ ] **One sign-in screen** that handles new and returning users: email field first (with `autocomplete="username webauthn"` for passkey autofill), social buttons, and a clear "We'll email you a link" or password step — no separate maze of sign-up pages.
- [ ] **Session cookie** is HttpOnly, Secure, SameSite=Lax (Strict for admin), rotated at login, with sliding and absolute expiry.
- [ ] **Authorisation is enforced on the server for every read and write**, scoped by user or organisation, with a test that one tenant cannot read another's data.
- [ ] **Account security page**: active sessions with "sign out" per device and "sign out everywhere", passkeys list (add/rename/remove), 2FA with backup codes, connected social accounts.
- [ ] **Recovery path** that does not lock out honest users and cannot be abused (verified email + second factor, rate limited, notifies the old email).
- [ ] **Security emails**: new sign-in from a new device, password/email changed, 2FA turned off — each with a "This wasn't me" link.
- [ ] **No account enumeration** in sign-in, sign-up, reset and magic-link responses (same text, similar timing).
- [ ] **Rate limits and bot protection** on every auth endpoint; lockouts are temporary and per account + IP, never permanent.
- [ ] **Deleting an account works** end to end, including sessions, passkeys, OAuth links and personal data in other tables.

## Better Auth on SvelteKit 3
Not run — check before use.
```ts
// src/lib/server/auth.ts
import { betterAuth } from "better-auth";
import { sveltekitCookies } from "better-auth/svelte-kit";
import { getRequestEvent } from "$app/server";
import { Pool } from "pg";
import { env } from "$app/env/private";           // SvelteKit 3: $env/* deprecated in favour of $app/env/private|public

export const auth = betterAuth({
  database: new Pool({ connectionString: env.DATABASE_URL }),
  emailAndPassword: { enabled: true, requireEmailVerification: true },
  socialProviders: { discord: { clientId: env.DISCORD_CLIENT_ID, clientSecret: env.DISCORD_CLIENT_SECRET } },
  plugins: [sveltekitCookies(getRequestEvent)],   // lets form actions set auth cookies
});
```
```ts
// src/hooks.server.ts
import { svelteKitHandler } from "better-auth/svelte-kit";
import { building } from "$app/env";              // renamed from $app/environment in SvelteKit 3
import { auth } from "#lib/server/auth.js";

export async function handle({ event, resolve }) {
  const session = await auth.api.getSession({ headers: event.request.headers });
  event.locals.user = session?.user ?? null;
  event.locals.session = session?.session ?? null;
  return svelteKitHandler({ event, resolve, auth, building });
}
```
Protect pages in `+page.server.ts` / `+layout.server.ts` `load` functions (`if (!locals.user) redirect(303, "/login")`) **and** inside every form action. A layout `load` alone does not protect actions or `+server.ts` endpoints. Exact Better Auth SvelteKit helper names and SvelteKit 3 module names: **check both docs** — the helpers above were written for SvelteKit 2 and adjusted for v3 renames.

## Authorisation: the part libraries do not do for you
Authentication says who someone is. Authorisation decides what they may do, per request, on the server.

Not run — check before use.
```ts
// lib/authz.ts — one place for rules, used by every action and handler
type Role = "owner" | "admin" | "member" | "viewer";
type Action = "project:read" | "project:write" | "billing:manage" | "member:invite";

const grants: Record<Role, Action[]> = {
  owner:  ["project:read", "project:write", "billing:manage", "member:invite"],
  admin:  ["project:read", "project:write", "member:invite"],
  member: ["project:read", "project:write"],
  viewer: ["project:read"],
};

export async function requireCan(userId: string, orgId: string, action: Action) {
  const m = await db.membership.findUnique({ where: { userId_orgId: { userId, orgId } } });
  if (!m || !grants[m.role as Role].includes(action)) throw new ForbiddenError(action);
  return m;
}

// Every query is scoped by the org the user was authorised for — never by an id from the request alone
export async function getProject(userId: string, orgId: string, projectId: string) {
  await requireCan(userId, orgId, "project:read");
  return db.project.findFirst({ where: { id: projectId, orgId } });   // orgId in the WHERE stops IDOR
}
```
- Return 404 (not 403) for resources in other tenants, so ids cannot be probed.
- Write one test per rule: "viewer cannot write", "member of org A cannot read project in org B".
- For bigger systems, Postgres row-level security (Supabase makes this the default) or a policy library (CASL, Cerbos, OpenFGA) keeps rules out of scattered `if`s. Better Auth's organization plugin gives members, roles and invitations; you still enforce them per query.

## Sign-in page UX
- **Order:** passkey autofill on the email field → email → "Continue" → magic link/OTP or password depending on the account; social buttons above or below with a divider. Most products put the provider the audience uses most first (Discord for gaming communities, Google/Microsoft for B2B, Apple on iOS-heavy audiences).
- **Copy:** "Continue with Discord", not "Login with Discord"; "Check your email — we sent a link to a…@example.com" with a resend button that unlocks after 30 seconds.
- **Errors:** specific for format ("Enter an email like name@example.com"), neutral for existence ("If an account exists, we've sent a link").
- **Remember the last method** (`localStorage` flag "last used: Discord") and highlight it — returning users stop creating duplicate accounts.
- **Account linking:** when a social login's verified email matches an existing account, ask the user to sign in the old way first and then link, rather than auto-merging (auto-merge on unverified emails enables account takeover).

## OAuth scopes: ask for the minimum
| Provider | Sign-in only | Extra scopes and why you might need them |
|---|---|---|
| Discord | `identify` (+ `email` if you email users) | `guilds` to list servers for a bot dashboard; never `guilds.join` unless the feature is "join our server" |
| GitHub | `read:user`, `user:email` | `repo` only for code features — triggers a scary consent screen |
| Google | `openid email profile` | Drive/Calendar scopes need verification and a security assessment for sensitive scopes |
| Microsoft | `openid email profile` | Graph scopes per feature; admin consent for some |

Checking Discord "Manage Server" for a bot dashboard: fetch `/users/@me/guilds` with the user's access token and test the permissions bitfield — `(BigInt(g.permissions) & 0x20n) === 0x20n` (MANAGE_GUILD) or the owner flag. Cache the result for a minute; re-check before every settings write ([[Discord Bot Security, Permissions and Abuse Prevention]]).

## Second worked example: one account for a mobile app and its website
**Goal:** an example language-learning app with an Expo (React Native) client and a Next.js 16 website (billing, account, web version of lessons). Users sign in once with the same account on both; Apple users can use Sign in with Apple. Mobile specifics: [[Mobile Companion Apps Build Guide]] and [[Template - Expo Mobile App]].

Not run — check before use.

**Step 1 — one auth server.** Better Auth runs inside the Next.js app at `https://example.com/api/auth`. The Expo app talks to it with Better Auth's Expo integration (`@better-auth/expo` on the server, `expoClient` on the app), which stores the session token in `expo-secure-store` (Keychain/Keystore) instead of cookies.
```ts
// server: lib/auth.ts (excerpt)
import { expo } from "@better-auth/expo";
export const auth = betterAuth({
  // ...database, email, social providers
  socialProviders: {
    apple: { clientId: process.env.APPLE_CLIENT_ID!, clientSecret: process.env.APPLE_CLIENT_SECRET! },
    google: { clientId: process.env.GOOGLE_CLIENT_ID!, clientSecret: process.env.GOOGLE_CLIENT_SECRET! },
  },
  trustedOrigins: ["https://example.com", "linguaapp://"],   // the app's deep-link scheme
  plugins: [expo(), nextCookies()],
});
```
```ts
// app: lib/auth-client.ts
import { createAuthClient } from "better-auth/react";
import { expoClient } from "@better-auth/expo/client";
import * as SecureStore from "expo-secure-store";
export const authClient = createAuthClient({
  baseURL: "https://example.com",
  plugins: [expoClient({ scheme: "linguaapp", storagePrefix: "lingua", storage: SecureStore })],
});
```

**Step 2 — store rules.** Apple requires Sign in with Apple in iOS apps that offer other third-party social logins (with listed exceptions), and requires in-app account deletion for apps with account creation. Build both on day one ([[Shipping to the App Stores]]).

**Step 3 — web ↔ app hand-off.** "Open in app" links on the website use a universal link (`https://example.com/lesson/42` claimed by the app through `apple-app-site-association` / `assetlinks.json`), never a URL carrying the session token. If the user is signed out in the app, the app asks them to sign in; tokens never travel in URLs.

**Step 4 — billing lives on one side per platform.** In-app purchases on iOS/Android via the stores (RevenueCat simplifies this); web purchases via Stripe or Paddle. The account's entitlement table merges both so a subscriber is "Pro" everywhere ([[In-app Purchases and Subscriptions]], [[Payments Backend Deep Dive - Stripe Paddle and Polar]]).

**Step 5 — sessions per device.** The account page lists "iPhone 16 — Lingua app", "Chrome on Windows" with revoke buttons; revoking deletes the session row so the app's next request fails and it shows the sign-in screen.

**Step 6 — test.** Sign in with Apple using "Hide My Email" (relay address), then sign in on the web with Google using the real address: the accounts must not silently merge. Delete the account in the app and confirm the web session dies too.

## Common AI mistakes
| Mistake | Fix |
|---|---|
| Storing a JWT in `localStorage` for a website | HttpOnly session cookie |
| Protecting routes only in `proxy.ts`/middleware | Check in every page, action, handler and loader |
| `if (session)` with no ownership check before update/delete | Authorise against the resource's owner/org |
| Hand-rolling password hashing or session tokens | Use the library |
| Auto-linking social accounts by email without verification | Require sign-in to the existing account first |
| Sending tokens in redirect URLs to a mobile app | Universal links + the app's own sign-in; tokens stay in secure storage |
| Requesting broad OAuth scopes "for later" | Minimum scopes; incremental consent when a feature needs more |
| Different `BETTER_AUTH_SECRET` handling per environment copied from `.env.example` | Generate a unique secret per environment |
| Using Auth.js for a brand-new project because older tutorials do | Better Auth (or a hosted provider) for new work |
| Treating "email verified" as a permanent truth | Re-verify on email change and notify the old address |

## More FAQ
**Should I build organisations/teams from the start?** If the product will ever be sold to teams, yes: model `organization` and `membership` tables on day one (even with one member) — retrofitting tenancy is painful. Better Auth's organization plugin or Clerk Organizations cover the basics.

**How do I support SSO (SAML/OIDC) for business customers?** Use a provider that does it (WorkOS, Clerk, Better Auth's SSO plugin) and keep email/password as a fallback for non-SSO tenants. Enforce SSO per organisation once configured.

**What is "step-up" authentication?** Asking for a fresh passkey/2FA check before a sensitive action (change email, view API keys, delete workspace) even when a session exists. Store the time of the last strong check and require it within N minutes.

**How long should password reset links live?** 15–60 minutes, single use, invalidated when the password changes, and all other sessions signed out after a reset.

**Can I use the same session cookie across `app.example.com` and `example.com`?** Only with a `Domain=example.com` cookie, which rules out the `__Host-` prefix and exposes the cookie to every subdomain. Prefer serving auth on one host and redirecting, or separate sessions per host.

**How do Discord Activities or embedded apps authenticate?** Through the Embedded App SDK's OAuth flow inside Discord, exchanging the code on your server — see [[Discord Activities, User Apps and the Embedded App SDK]].

## Unverified / changes fast
- Better Auth option names `freshAge`, `trustedOrigins`, `deleteUser` and the `magicLink`/`emailOTP` plugin import paths: from docs as remembered; **unverified** for 1.7/1.8.
- Better Auth device-authorization plugin availability: **unverified**.
- Astro 7 `src/fetch.ts` vs middleware for auth: **unverified**.
- Better Auth: **1.7.29** is the latest stable and **1.8.0-beta.12** the latest beta (both 2026-11-28, GitHub releases, checked 2026-12-01). Patches ship several times a week; pin `^1.7` and update regularly.
- Passkey plugin package name/import path (`@better-auth/passkey` vs `better-auth/plugins`): **unverified** — check the current docs.
- Clerk prices and the 50,000 MRU figure change; Supabase free MAU **unverified**.
- Clerk matcher pattern may differ in the latest SDK.
- Better Auth SvelteKit helpers (`sveltekitCookies`, `svelteKitHandler`) and their SvelteKit 3 compatibility: **unverified** 2026-12-01.
- SvelteKit 3 `$app/env/private` export shape (`env.X` vs named exports): from the migration guide summary, **unverified**.
- Better Auth Expo plugin option names (`scheme`, `storagePrefix`, `storage`): **unverified** for 1.7.x.
- Apple Sign in with Apple requirement exceptions (guideline 4.8): check the current App Review Guidelines.

## Real-world references
- [[Postmortems - Security Breaches in Password Managers and Auth]] — what went wrong at real auth and password-manager companies.
- [[Reference Repos - Security and Password Apps]] — Bitwarden and other open-source auth and end-to-end encryption code to study.
- [[Standards, RFCs and Specs Every App Developer Meets]] — OAuth 2.1, RFC 8628 device flow, WebAuthn.
- [[Template - Next.js SaaS App]] — Build Kit starter with Better Auth wired in.
- [[Secure Coding Quick Checks by Stack]] — auth and session checks for TypeScript.
- Better Auth docs: https://better-auth.com/docs — plugins (passkey, magic link, two-factor), Next.js and Astro integration.
- OWASP Session Management Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html — lifetimes and cookie rules.
- passkeys.dev: https://passkeys.dev — WebAuthn implementation guidance and UX.
- [[Discord Bot Security, Permissions and Abuse Prevention]] — permission checks for bot dashboards that use Discord login.
- [[Template - Expo Mobile App]] — the mobile client in the shared-account example.

## Sources
- https://docs.astro.build/en/guides/upgrade-to/v7/ — `src/fetch.ts` reserved for advanced routing (checked 2026-11-28)
- https://better-auth.com/blog/authjs-joins-better-auth — Auth.js now maintained by Better Auth (checked 2026-11)
- https://github.com/nextauthjs/next-auth/discussions/13252 — Auth.js announcement (checked 2026-11)
- https://better-auth.com/docs — setup, Next.js integration, CLI (checked 2026-11)
- https://clerk.com/changelog/2026-02-05-new-plans-more-value — 50,000 MRU free (checked 2026-11)
- https://clerk.com/pricing — Pro price (checked 2026-11)
- https://supabase.com/pricing — Auth MAU (checked 2026-11)
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Cookies — cookie prefixes and flags
- https://github.com/better-auth/better-auth/releases — v1.7.29 latest stable, v1.8.0-beta.12 (2026-11-28) (checked 2026-12-01)
- https://svelte.dev/docs/kit/migrating-to-sveltekit-3 — `$app/environment` → `$app/env`, `$env/*` deprecated, `#lib` (checked 2026-12-01)
- https://discord.com/developers/docs/topics/permissions — MANAGE_GUILD = `0x20` (checked from memory)
- https://developer.apple.com/app-store/review/guidelines/ — 4.8 Login Services, 5.1.1(v) account deletion (checked from memory, **unverified** current numbering)

## Related
- [[Web Development MOC]] · [[Auth Protocols OAuth OIDC JWT and Passkeys]] · [[Backend Services and Auth]]
- [[Web Security - OWASP Top 10 2025, CSP and Headers]] · [[Forms and Validation with React Hook Form and Zod]]
- [[GDPR and Data Protection for Small Apps]] · [[Licensing and Anti-Piracy]]
