---
created: 2026-11-27
updated: 2026-12-01
tags: [app-dev, backend]
source: claude-chat
cssclasses: [sec-appdev]
type: guide
summary: "Hosted backends for a solo app developer (Supabase, Firebase, Convex, plus self-host options) with worked examples: Supabase RLS and storage policies, native Sign in with Apple, policy tests, Firebase rules, Convex functions, idempotent RevenueCat/Stripe webhooks, auth provider comparison and in-app account deletion."
use-when: ["choosing between Supabase, Firebase and Convex", "writing row-level security policies or Firebase rules", "adding Sign in with Apple or Google to a mobile app", "handling RevenueCat or Stripe webhooks safely", "implementing in-app account deletion for Apple and Google"]
stack: [supabase, postgres, firebase, convex, clerk, better-auth, expo, nextjs, typescript, sql]
level: intermediate
verified: 2026-11-28
---

# Backend Services and Auth

> [!summary] TL;DR
> - **Default for indies: Supabase** (Postgres + RLS + Auth + Storage + Edge Functions): portable SQL, low lock-in. **Firebase** if you want the Google mobile suite (FCM, Crashlytics, Remote Config). **Convex** for realtime collaborative TypeScript apps.
> - **The client only ever holds a user token.** Anything needing a secret key (service role, LLM, Stripe, RevenueCat secret) runs in a server function.
> - **RLS rules:** `to authenticated` on every policy, `(select auth.uid())` not bare `auth.uid()`, index `user_id`, never `or auth.uid() is null`, views `with (security_invoker = true)`. Test as a second user.
> - **Webhooks:** verify, record the event ID for idempotency, re-fetch current state instead of trusting event order, return 200 fast.
> - **Account deletion** inside the app (Apple 5.1.1(v)) plus a web deletion link (Google Play); revoke Sign in with Apple tokens.
> - **Supabase free projects pause after a week idle**: upgrade before launch.

## Use this note when
- You're picking a backend or writing auth, data rules, storage, webhooks or account deletion.
- **Read instead:** [[Choosing a Backend as a Solo Dev]] and [[Backend & Data MOC]] for broader backend architecture; [[Databases SQL Engines and NoSQL]] and [[Schema Design Indexes and Migrations]] for database design; [[Auth Protocols OAuth OIDC JWT and Passkeys]] for protocol detail; [[In-app Purchases and Subscriptions]] for store-side purchase verification; [[Offline-first and Sync]] for sync; [[App Security Basics]] for secrets and tokens; [[Deploying Backends Docker PaaS and VPS]] if you outgrow BaaS.

## Backend-as-a-service compared

| | Supabase | Firebase | Convex |
|---|---|---|---|
| Data model | Postgres (SQL, row-level security) | Firestore NoSQL documents | Reactive document DB, TypeScript functions |
| Where access rules live | SQL policies on each table | `firestore.rules` / `storage.rules` files | Inside your query/mutation functions |
| Realtime | Yes (Postgres changes) | Yes | Core feature (queries live-update) |
| Offline | DIY or a sync engine (PowerSync) | Built into mobile SDKs | Optimistic updates, online-first |
| Pricing model | Plan + provisioned resources | Pay per read/write/op | Usage-based (function calls, storage, egress) |
| Free tier | 500 MB DB, 50K MAU auth, 1 GB storage, 2 projects. **Pauses after 1 week of inactivity** | Firestore 1 GiB, 50K reads/day, 20K writes/day; Auth 50K MAU | 1M function calls, 0.5 GB DB, 1 GB egress, 1–6 devs |
| First paid tier | Pro from $25/mo (Team $599/mo) | Blaze pay-as-you-go (may include $300 credit) | Professional $25/dev/mo (Business from $2,500/mo minimum) |
| Lock-in | Low (it's Postgres; can self-host) | High | Medium-high |
| Sweet spot | Default for SQL-minded indies, SaaS | Mobile-first apps that want the Google suite (FCM, Crashlytics, Remote Config) | Realtime and collaborative TS apps |

**Notes:**
- **Firebase costs:** bills grow with reads. Cheap at low traffic, but hard to predict as usage scales. Model your reads per screen.
- **Firebase extras that are free:** Analytics, Crashlytics (mobile), Cloud Messaging and A/B Testing.
- **Remote Config:** fetches above 100K/day start being charged from 2026-09-01.
- **Firebase AI Logic:** billed under Gemini/Google Cloud pricing (see [[Building with AI]]).
- **Cost-saving claims:** "Supabase is 30–50% cheaper than Firebase" appears in blogs but is **unverified**.
- Pricing figures above were not re-checked in this pass. Always check the live pricing pages; free-tier limits change often.

**Other options:** Appwrite (open-source BaaS, self-host or cloud), PocketBase (single Go binary with SQLite; **its GitHub repo was archived on 2026-10-26**, so don't start new projects on it until a maintained successor is confirmed — see [[Reference Repos - Backends and APIs]]), AWS Amplify, or your own API with Hono/Fastify on Postgres (see [[Node and TypeScript APIs with Hono and Fastify]] and [[ASP.NET Core Minimal API Zero to Deployed]]).

## Decision guide

| If… | Pick |
|---|---|
| You know SQL, want portability, building SaaS + mobile | Supabase |
| You want offline that "just works" on mobile and the Google suite | Firebase (Firestore) |
| Realtime collaboration is the product, TypeScript end to end | Convex |
| You want to self-host on a $5 VPS | Self-hosted Supabase/Appwrite, or your own ASP.NET Core + SQLite/Postgres API (PocketBase was archived 2026-10-26) |
| C#/.NET team | ASP.NET Core API + Postgres, or Supabase from .NET |
| Zero-knowledge / end-to-end encrypted data (private journals, file lockers, password managers) | Any of them as dumb encrypted storage; encryption happens on the client ([[Password Manager Architecture]] shows the pattern in full) |

## Architecture at a glance

```mermaid
flowchart LR
    App[Mobile / web app] -- user JWT --> API[(Supabase PostgREST<br/>RLS enforced)]
    App -- user JWT --> Edge[Edge Function / Next.js route]
    Edge -- service key, server only --> API
    Edge --> LLM[LLM API]
    RC[RevenueCat] -- webhook --> Edge
    Stripe -- webhook --> Edge
    App -- signed upload --> Store[(Storage bucket<br/>policies)]
```

The rule of thumb: **the client only ever holds a user token**. Anything that needs a secret key (service role, LLM key, Stripe secret, RevenueCat secret) runs in a function.

## Data modelling for a typical indie app

```mermaid
erDiagram
    profiles ||--o{ notes : owns
    profiles ||--o| entitlements : has
    profiles {
        uuid user_id PK "= auth.users.id"
        text display_name
        timestamptz created_at
    }
    notes {
        uuid id PK "client-generated UUID"
        uuid user_id FK
        text body
        timestamptz updated_at
        timestamptz deleted_at "soft delete for sync"
    }
    entitlements {
        uuid user_id PK
        text tier
        timestamptz expires_at
    }
    webhook_events {
        text id PK "provider event id, for idempotency"
        text source
        timestamptz received_at
    }
```

Modelling rules that pay off later:
- **Client-generated UUIDs** for user content, so offline-created rows don't collide (see [[Offline-first and Sync]]).
- **`updated_at` + `deleted_at` on every synced table.** Soft deletes let other devices learn about deletions.
- **Entitlements in their own table, written only by the server** from RevenueCat/Stripe webhooks. Never let the client write "I'm Pro".
- **One `user_id` column per user-owned table**, indexed, because every policy filters on it.
- **Push tokens in their own table** (`user_id`, `token`, `platform`, `app_version`, `last_seen_at`), deleted on sign-out.

## Worked example: Supabase auth + row-level security

### 1. Schema and policies (SQL migration)

Not run — check before use.
```sql
-- notes: user-owned rows
create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  body text not null default '',
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index notes_user_id_idx on public.notes using btree (user_id);

alter table public.notes enable row level security;

create policy "notes: select own" on public.notes
  for select to authenticated
  using ( (select auth.uid()) = user_id );

create policy "notes: insert own" on public.notes
  for insert to authenticated
  with check ( (select auth.uid()) = user_id );

create policy "notes: update own" on public.notes
  for update to authenticated
  using ( (select auth.uid()) = user_id )
  with check ( (select auth.uid()) = user_id );

create policy "notes: delete own" on public.notes
  for delete to authenticated
  using ( (select auth.uid()) = user_id );

-- entitlements: readable by the owner, writable only by the server (no insert/update policy)
create table public.entitlements (
  user_id uuid primary key references auth.users(id) on delete cascade,
  tier text not null default 'free',
  expires_at timestamptz
);
alter table public.entitlements enable row level security;
create policy "entitlements: read own" on public.entitlements
  for select to authenticated
  using ( (select auth.uid()) = user_id );

-- webhook idempotency log: no policies at all, so only the service key can touch it
create table public.webhook_events (
  id text primary key,
  source text not null,
  received_at timestamptz not null default now()
);
alter table public.webhook_events enable row level security;
```

Why it's written this way (all from Supabase's RLS guide):
- **`(select auth.uid())`** instead of bare `auth.uid()` lets Postgres evaluate it once per statement rather than per row. It's a large speed-up on big tables.
- **`to authenticated`** on every policy. Without a role, a policy applies to `public`, which includes anonymous requests.
- **Index the policy column** (`user_id`).
- **Never add `or auth.uid() is null`.** It returns every row to anonymous callers.
- **The service-role / secret key bypasses RLS.** Use it only on the server, never in an app or browser.
- **Views bypass RLS by default.** On Postgres 15+, create views `with (security_invoker = true)`.
- **Security-definer functions** must pin `search_path` (for example `set search_path = ''`), and shouldn't live in an exposed schema.

Enforcing a free-tier limit on the server (users without Pro can keep at most 3 non-deleted notes):

Not run — check before use.
```sql
create or replace function public.enforce_free_note_limit()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  is_pro boolean;
  n int;
begin
  select (e.tier = 'pro' and (e.expires_at is null or e.expires_at > now()))
    into is_pro from public.entitlements e where e.user_id = new.user_id;
  if coalesce(is_pro, false) then return new; end if;
  select count(*) into n from public.notes where user_id = new.user_id and deleted_at is null;
  if n >= 3 then raise exception 'free_limit_reached' using errcode = 'P0001'; end if;
  return new;
end $$;

create trigger notes_free_limit before insert on public.notes
for each row execute function public.enforce_free_note_limit();
```

### 2. Storage policies (user folders)

Store each user's files under `<user-id>/filename` in a private bucket:

Not run — check before use.
```sql
create policy "avatars: upload to own folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.jwt()->>'sub')
  );

create policy "avatars: read own files" on storage.objects
  for select to authenticated
  using ( bucket_id = 'avatars' and (select auth.jwt()->>'sub') = owner_id );
```

- Keep buckets private and hand out **signed URLs** with short expiry for viewing.
- Resize/compress images on the client before upload. Storage egress is what costs money (see [[File Storage and CDNs]]).

### 3. Client usage (Expo/React Native)

Not run — check before use.
```ts
// src/api/supabase.ts
import { createClient } from "@supabase/supabase-js";
import * as SecureStore from "expo-secure-store";

// Publishable (anon) key is safe in the app ONLY because RLS is on for every table.
export const supabase = createClient(process.env.EXPO_PUBLIC_SUPABASE_URL!, process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!, {
  auth: {
    storage: {
      getItem: (k) => SecureStore.getItemAsync(k),
      setItem: (k, v) => SecureStore.setItemAsync(k, v),
      removeItem: (k) => SecureStore.deleteItemAsync(k),
    },
    autoRefreshToken: true,
    persistSession: true,
  },
});

// RLS scopes this to the signed-in user automatically
const { data, error } = await supabase
  .from("notes")
  .select("id, body, updated_at")
  .is("deleted_at", null)
  .order("updated_at", { ascending: false });
```

Large Supabase sessions can exceed what some platforms accept in a single secure-storage entry (Expo warns that big values can be rejected). If you hit that, store an encryption key in SecureStore and the encrypted session in AsyncStorage/MMKV.

### 4. Native Sign in with Apple → Supabase

Not run — check before use. (Uses `expo-apple-authentication` and Supabase's `signInWithIdToken`; check both docs for your versions.)
```tsx
// src/features/auth/AppleButton.tsx (iOS)
import * as AppleAuthentication from "expo-apple-authentication";
import * as Crypto from "expo-crypto";
import { supabase } from "@/api/supabase";

export function AppleButton() {
  return (
    <AppleAuthentication.AppleAuthenticationButton
      buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
      buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
      cornerRadius={8}
      style={{ height: 48 }}
      onPress={async () => {
        const rawNonce = Crypto.randomUUID();
        const hashedNonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
        try {
          const cred = await AppleAuthentication.signInAsync({
            requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
                              AppleAuthentication.AppleAuthenticationScope.EMAIL],
            nonce: hashedNonce,
          });
          if (!cred.identityToken) throw new Error("No identity token");
          const { error } = await supabase.auth.signInWithIdToken({
            provider: "apple", token: cred.identityToken, nonce: rawNonce,
          });
          if (error) throw error;
          // Apple returns the full name only on the FIRST sign-in: save it to profiles now.
        } catch (e: any) {
          if (e.code !== "ERR_REQUEST_CANCELED") console.warn("Apple sign-in failed");
        }
      }}
    />
  );
}
```

Google sign-in on mobile follows the same `signInWithIdToken({ provider: "google", token })` pattern with a native Google sign-in library. Email magic links need a deep link back into the app (see [[Push Notifications and Deep Links]]).

### 5. Test your policies
- Create two test users. Sign in as user A, try to read and update user B's rows: you should get zero rows or an error.
- Run the Supabase Security Advisor (dashboard) for tables with RLS disabled.
- Add a pgTAP or plain SQL test in CI that runs `set role authenticated; set request.jwt.claims = ...` and checks counts.

Not run — check before use.
```sql
-- supabase/tests/notes_rls.test.sql (run with `supabase test db`)
begin;
select plan(2);

-- user A owns one note; user B owns one note (seeded with the service role)
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.local'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.local');
insert into public.notes (user_id, body) values
  ('00000000-0000-0000-0000-00000000000a', 'A note'),
  ('00000000-0000-0000-0000-00000000000b', 'B note');

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';

select is((select count(*) from public.notes)::int, 1, 'user A sees only their own note');
select is((select count(*) from public.notes where user_id = '00000000-0000-0000-0000-00000000000b')::int, 0,
          'user A cannot see user B notes');

select * from finish();
rollback;
```

## Worked example: Firebase security rules

Not run — check before use.
```js
// firestore.rules
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Each user owns /users/{uid} and its subcollections
    match /users/{userId}/{document=**} {
      allow read, update, delete: if request.auth != null && request.auth.uid == userId;
      allow create: if request.auth != null
                    && request.auth.uid == userId
                    && request.resource.data.keys().hasOnly(['body', 'updatedAt'])
                    && request.resource.data.body is string
                    && request.resource.data.body.size() < 10000;
    }
    // Entitlements are written only by the Admin SDK (server), which ignores rules
    match /entitlements/{userId} {
      allow read: if request.auth != null && request.auth.uid == userId;
      allow write: if false;
    }
  }
}
```

Not run — check before use.
```js
// storage.rules
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /user/{userId}/{fileName} {
      allow read, write: if request.auth != null && request.auth.uid == userId
                         && request.resource.size < 5 * 1024 * 1024;
    }
  }
}
```

- Firebase warns that a deployed app is publicly reachable even before launch, so replace test-mode rules before the first build goes out.
- Role checks with `get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role` work, but each `get()` is a billed read.
- Test with the Firebase Emulator Suite and `@firebase/rules-unit-testing` in CI.

## Worked example: Convex functions

Not run — check before use.
```ts
// convex/schema.ts
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  notes: defineTable({
    ownerId: v.string(),          // identity.tokenIdentifier
    body: v.string(),
    updatedAt: v.number(),
  }).index("by_owner", ["ownerId"]),
});
```

Not run — check before use.
```ts
// convex/notes.ts
import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (identity === null) return [];
    return await ctx.db
      .query("notes")
      .withIndex("by_owner", (q) => q.eq("ownerId", identity.tokenIdentifier))
      .order("desc")
      .take(100);
  },
});

export const add = mutation({
  args: { body: v.string() },
  handler: async (ctx, { body }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (identity === null) throw new Error("Unauthenticated call to mutation");
    if (body.length > 10_000) throw new Error("Too long");
    return await ctx.db.insert("notes", {
      ownerId: identity.tokenIdentifier,
      body,
      updatedAt: Date.now(),
    });
  },
});
```

Not run — check before use.
```tsx
// React / React Native client
import { useQuery, useMutation } from "convex/react";
import { api } from "../convex/_generated/api";
const notes = useQuery(api.notes.listMine);      // live-updates automatically
const addNote = useMutation(api.notes.add);
```

- In Convex, **authorisation is your code**. Every query and mutation must check `ctx.auth`. There is no separate rules file to forget, but also no safety net.
- Use `tokenIdentifier` (subject + issuer) as the owner key. It stays unique across auth providers.
- Argument validators (`v.*`) are your input validation. Add length limits.

## Webhooks (RevenueCat, Stripe)

Webhooks are how the server learns about purchases, renewals and refunds. Handle them in a function, verify them, and make them idempotent.

Not run — check before use.
```ts
// app/api/webhooks/revenuecat/route.ts (Next.js Route Handler)
import { createClient } from "@supabase/supabase-js";
const admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!); // server only

export async function POST(req: Request) {
  // 1. Verify: RevenueCat sends the Authorization value you set in its dashboard
  if (req.headers.get("authorization") !== `Bearer ${process.env.RC_WEBHOOK_SECRET}`) {
    return new Response("unauthorised", { status: 401 });
  }
  const { event } = await req.json();

  // 2. Idempotency: delivery is at-least-once, so skip events we've already seen
  const { error: dup } = await admin.from("webhook_events").insert({ id: event.id, source: "revenuecat" });
  if (dup) return new Response("duplicate", { status: 200 });

  // 3. Don't branch on every event type: re-fetch the subscriber's current state
  const r = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(event.app_user_id)}`, {
    headers: { Authorization: `Bearer ${process.env.RC_SECRET_API_KEY}` },
  });
  const { subscriber } = await r.json();
  const pro = subscriber?.entitlements?.pro;
  await admin.from("entitlements").upsert({
    user_id: event.app_user_id,              // set Purchases.logIn(<supabase user id>) in the app
    tier: pro && (!pro.expires_date || new Date(pro.expires_date) > new Date()) ? "pro" : "free",
    expires_at: pro?.expires_date ?? null,
  });
  return new Response("ok", { status: 200 });   // must be 200, within 60 s
}
```

RevenueCat specifics (from its webhook docs):
- Any non-200 response counts as a failure. It retries up to 5 times with backoff (about 2.5 → 40 minutes apart).
- Respond within 60 seconds, and defer heavy work.
- Duplicates can happen, so track the event `id`.
- Optional HMAC signing: verify the `X-RevenueCat-Webhook-Signature` header against the **raw** body before parsing JSON.
- Event types include `INITIAL_PURCHASE`, `RENEWAL`, `CANCELLATION`, `UNCANCELLATION`, `NON_RENEWING_PURCHASE`, `EXPIRATION`, `BILLING_ISSUE`, `PRODUCT_CHANGE`, `TRANSFER` and `TEST`. Common fields include `id`, `type`, `app_user_id`, `product_id`, `entitlement_ids`, `period_type`, `environment` and `expiration_at_ms`.
- Anonymous IDs start with `$RCAnonymousID:`; skip or log them rather than writing entitlements for an unknown user.

**Stripe:** verify with `stripe.webhooks.constructEvent(rawBody, signatureHeader, endpointSecret)` on the raw request body, then apply the same idempotency table.

Not run — check before use.
```ts
// app/api/webhooks/stripe/route.ts
import Stripe from "stripe";
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function POST(req: Request) {
  const raw = await req.text();                                       // raw body, not req.json()
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(raw, req.headers.get("stripe-signature")!, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch { return new Response("bad signature", { status: 400 }); }
  const { error: dup } = await admin.from("webhook_events").insert({ id: event.id, source: "stripe" });
  if (dup) return new Response("duplicate");
  if (event.type === "checkout.session.completed" || event.type.startsWith("customer.subscription.")) {
    await syncStripeEntitlement(event);   // re-fetch the subscription, upsert entitlements
  }
  return new Response("ok");
}
```

## Auth options

| Option | Type | Pros | Cons |
|---|---|---|---|
| **Supabase Auth** | Bundled with Supabase | Works with row-level security, 50K MAU free, native Apple/Google ID-token sign-in | Only sensible if you use Supabase |
| **Firebase Auth** | Bundled with Firebase | 50K MAU free, many providers | SAML/OIDC free only for 50 MAU; phone auth billed per SMS |
| **Clerk** | Managed SaaS | Best drop-in UI, orgs, strong React Native/Expo SDKs | Per-user pricing at scale, lock-in |
| **Better Auth** | Open-source TS library | Users live in your own DB, plugins, no per-user fees | You run and secure it |
| **Auth0 / WorkOS** | Managed | Enterprise SSO, SAML | Cost; more than a consumer app needs |

Several sources note that teams who migrate later usually started on Clerk. Factor in cost at scale early.

## Mobile auth must-haves (checked against the current guidelines)

- **Login services, Apple guideline 4.8:** if you use a third-party or social login (Google, Facebook…) for the user's primary account, you must **also offer an equivalent login option** that:
  - limits data collection to name and email;
  - lets users keep their email private;
  - doesn't collect app interactions for advertising without consent.
  - The current text no longer names Sign in with Apple specifically, but Sign in with Apple is the easiest way to meet all three properties.
  - Not needed if you only use your own email/password accounts, or for enterprise/education accounts, government ID logins, or clients of a specific third-party service.
- **Account deletion, Apple 5.1.1(v):** if users can create an account, they must be able to **start deletion inside the app**.
  - It must delete the account record and associated personal data (including user-generated content), not just deactivate it.
  - A website may finish the flow only if the app links straight to it. Non-regulated apps can't require a call or email.
  - If you use Sign in with Apple, **revoke the user's tokens** with the Sign in with Apple REST API.
  - For subscriptions, tell the user that billing continues through Apple, and offer "Manage subscriptions".
- **Account deletion, Google Play:** an in-app deletion path **plus a web link** where people can request deletion without reinstalling. Enter that link in the Data safety form. You may keep some data for fraud, security or legal reasons if you disclose it.
- **AI data sharing:** disclose any personal data sent to third-party AI services and get explicit permission. This is Apple guideline 5.1.2(i), added 2025-11.

A minimal deletion function for Supabase:

Not run — check before use.
```ts
// supabase/functions/delete-account/index.ts (Deno Edge Function)
import { createClient } from "npm:@supabase/supabase-js@2";

Deno.serve(async (req) => {
  const jwt = req.headers.get("Authorization")?.replace("Bearer ", "");
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: { user } } = await admin.auth.getUser(jwt);
  if (!user) return new Response("unauthorised", { status: 401 });
  // delete storage files, then the auth user (FKs with "on delete cascade" remove their rows)
  await admin.storage.from("avatars").remove([`${user.id}/avatar.jpg`]);
  await admin.auth.admin.deleteUser(user.id);
  // if Sign in with Apple: call Apple's revoke endpoint with the stored refresh token here
  return new Response("deleted", { status: 200 });
});
```

Calling it from the app, then cleaning up locally:

Not run — check before use.
```ts
export async function deleteAccount() {
  const { error } = await supabase.functions.invoke("delete-account", { method: "POST" });
  if (error) throw error;
  await Purchases.logOut().catch(() => {});        // RevenueCat
  await wipeLocalDatabase();                        // SQLite, outbox, caches
  await supabase.auth.signOut();
  track("account_deleted", {});
}
```

## Serverless pieces

- Use serverless functions (Vercel/Netlify functions, Supabase Edge Functions, Firebase Cloud Functions, Convex actions) for webhooks (Stripe, RevenueCat), LLM calls and account deletion.
- **Never put LLM or payment secret keys in the client app.** Proxy them through a function (see [[Building with AI]] and [[App Security Basics]]).
- **Cron jobs:** Supabase `pg_cron`, Vercel Cron or Convex scheduled functions for clean-ups (expired soft deletes, stale uploads, push reminders). See [[Background Jobs and Queues]].

## Worked example: one entitlement for a .NET desktop app and its phone companion

**Situation:** you sell an example Windows screenshot tool's Pro licence on the website (Stripe or a merchant of record) and a $1.99 phone unlock through RevenueCat. Goal: either purchase unlocks Pro on both devices, with a small ASP.NET Core API instead of a BaaS.

**Step 1 — tables (Postgres).** `users(id, email_hash)`, `entitlements(user_id, source, tier, expires_at)` with `source in ('stripe','revenuecat','licence_key')`, `webhook_events(id, source)`. Pro is active if **any** row for the user is active.

**Step 2 — sign-in on both clients.** Email magic link or Sign in with Apple via Supabase Auth (keeps the RLS options open), or your own passwordless email codes. The desktop app stores the refresh token in Windows Credential Manager; the phone in `expo-secure-store`. The phone calls `Purchases.logIn(userId)` so RevenueCat webhooks carry the same ID.

**Step 3 — the entitlement endpoint.**

Not run — check before use.

```csharp
// Program.cs (ASP.NET Core minimal API, .NET 10)
var builder = WebApplication.CreateBuilder(args);
builder.Services.AddAuthentication().AddJwtBearer(o =>
{
    o.Authority = builder.Configuration["Auth:Issuer"];          // e.g. your Supabase project's auth issuer
    o.Audience = "authenticated";
});
builder.Services.AddAuthorization();
builder.Services.AddScoped<IEntitlementRepo, EntitlementRepo>();
var app = builder.Build();
app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/v1/me/entitlement", async (ClaimsPrincipal user, IEntitlementRepo repo) =>
{
    var userId = user.FindFirstValue("sub");
    if (userId is null) return Results.Unauthorized();
    var rows = await repo.ForUserAsync(Guid.Parse(userId));
    var active = rows.Where(r => r.ExpiresAt is null || r.ExpiresAt > DateTimeOffset.UtcNow).ToList();
    return Results.Ok(new
    {
        pro = active.Any(r => r.Tier == "pro"),
        sources = active.Select(r => r.Source),               // "stripe", "revenuecat", ...
        expiresAt = active.Max(r => r.ExpiresAt)
    });
}).RequireAuthorization();

app.Run();
```

**Step 4 — webhooks.** Port the RevenueCat and Stripe handlers above to C#: verify (Authorization header / `Stripe-Signature` with `EventUtility.ConstructEvent` from Stripe.net on the raw body), insert the event ID into `webhook_events` (unique key = idempotency), re-fetch current state, upsert the `entitlements` row for that source.

**Step 5 — offline grace.** Both clients cache the last entitlement response with its fetch time and keep Pro for 7 days offline (a product decision, not a rule), so someone working on a plane doesn't lose Pro.

**Step 6 — test.** Buy on phone → desktop shows Pro after its next check. Refund in Stripe test mode → webhook flips the row → both clients drop Pro after the next fetch. Replay the same webhook twice → one row change.

### Another example: a Discord bot with a paid tier

A Discord bot sells "Premium" through Stripe on a small website. Same pattern, different client: the bot process is the server (it holds the service key in env), Discord user IDs map to rows in a `guild_entitlements(guild_id, tier, expires_at)` table written only by the Stripe webhook, and every slash command checks that table before running a premium feature. No RLS is needed for the bot itself because it uses the service key on the server, but the website's dashboard (which reads the same table with a user JWT) still needs `to authenticated` policies scoped to guilds the user manages.

## What great looks like (backend for a store-ready app)

- [ ] **Old app versions keep working:** the API and schema stay backwards compatible for every app version still above the minimum supported version; breaking changes go to a new endpoint or a new column, never a rename.
- [ ] **A minimum-version / force-update switch** exists from v1 so a critical bug can be closed without waiting for users to update.
- [ ] **Every write from a phone is idempotent** (client-generated IDs or an `Idempotency-Key` header), because mobile networks retry.
- [ ] **One error shape** (`{ error: { code, message, retryable } }`) with stable machine codes the app maps to friendly, localised messages.
- [ ] **Pagination everywhere** lists can grow (cursor-based), with sensible maximum page sizes.
- [ ] **Rate limits** per user and per IP on auth, AI, upload and invite endpoints; 429 responses include `Retry-After`.
- [ ] **Authorisation is tested** (RLS/pgTAP, rules-unit-testing, or API tests with two users) in CI.
- [ ] **Observability:** structured logs with request IDs, error alerts, and a dashboard for webhook failures ([[Observability Logs Metrics Traces and Uptime]]).
- [ ] **Backups and a restore drill** done once before launch ([[Backups and Disaster Recovery]]).
- [ ] **Region and data residency** chosen deliberately (EU/UK users → EU region where possible) and stated in the privacy policy.

## Designing APIs for mobile clients

Mobile apps can't be updated instantly: some users stay on old versions for months. Design for that.

| Concern | Practice |
|---|---|
| Versioning | Additive changes only within a version; `/v1/...` paths or a `X-App-Version` header the server uses to shape responses |
| Unknown fields | Clients ignore unknown fields; servers reject unknown fields on input (schema validation) |
| Enums | Clients treat unknown enum values as a safe default ("other") instead of crashing |
| Dates | ISO 8601 UTC strings from the server; client formats for display |
| Money | Integer minor units + currency code; never floats |
| Partial failure | Batch endpoints return per-item results |
| Retries | Idempotency keys on POST; exponential backoff with jitter on the client; respect `Retry-After` |
| Payload size | Only fields the screen needs; compress; paginate |
| Auth expiry | 401 with a code that tells the client to refresh, then retry once |

### Minimum version and force update (Expo example)

Not run — check before use.

```ts
// server: GET /v1/config → { minVersion: "1.4.0", latestVersion: "1.6.2", message?: string }
// app: src/config/useVersionGate.ts
import * as Application from "expo-application";
import { useQuery } from "@tanstack/react-query";

const cmp = (a: string, b: string) => {
  const pa = a.split(".").map(Number), pb = b.split(".").map(Number);
  for (let i = 0; i < 3; i++) if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) - (pb[i] ?? 0);
  return 0;
};

export function useVersionGate() {
  const current = Application.nativeApplicationVersion ?? "0.0.0";
  const { data } = useQuery({
    queryKey: ["config"],
    queryFn: async () => (await fetch(`${process.env.EXPO_PUBLIC_API_URL}/v1/config`)).json(),
    staleTime: 60 * 60_000,
  });
  if (!data) return { state: "ok" as const };              // fail open if config is unreachable
  if (cmp(current, data.minVersion) < 0) return { state: "blocked" as const, message: data.message };
  if (cmp(current, data.latestVersion) < 0) return { state: "update_available" as const };
  return { state: "ok" as const };
}
// "blocked" → full-screen "Please update" with a store link; "update_available" → a dismissible banner.
```

Use the hard block only for security or data-corruption bugs; it is a poor experience otherwise. On Android, Google Play's in-app updates API offers immediate/flexible update flows; on iOS, link to the App Store page.

### Error responses the app can handle

Not run — check before use.

```ts
// server/errors.ts — one shape for every route (Hono/Next.js/Edge Functions alike)
export type ApiError = { error: { code: string; message: string; retryable: boolean; requestId: string } };

export const errors = {
  unauthenticated: (rid: string): ApiError => ({ error: { code: "auth.expired", message: "Please sign in again.", retryable: false, requestId: rid } }),
  rateLimited: (rid: string): ApiError => ({ error: { code: "rate_limited", message: "Too many requests. Try again shortly.", retryable: true, requestId: rid } }),
  limitReached: (rid: string): ApiError => ({ error: { code: "plan.limit_reached", message: "Free plan limit reached.", retryable: false, requestId: rid } }),
};
// The app maps `code` to localised copy and actions (e.g. plan.limit_reached → open paywall with placement "limit").
```

## Second worked example — backend for a mobile game's accounts and cloud saves

**Game:** an example Godot or Unity mobile game that wants optional accounts, cloud saves, a weekly leaderboard and receipt-validated purchases, run by one developer.

| Piece | Choice | Notes |
|---|---|---|
| Identity | Anonymous device account first; link to Sign in with Apple / Google Play Games / Game Center later | Players hate forced sign-up; linking keeps progress |
| Saves | Supabase table `saves(user_id, slot, blob bytea, version, play_time_s, updated_at)` with RLS, or platform saved-games services | Conflict UI from [[Offline-first and Sync]] |
| Leaderboard | Server function validates score plausibility, writes `scores`; materialised weekly view | Anti-cheat rules in [[App Security Basics]] |
| Purchases | RevenueCat (game engines have plugins) or engine IAP + server validation | Consumables via a ledger |
| Remote config | A `config` table or Firebase Remote Config for difficulty and event dates | Cache on device |
| Ops | `pg_cron` for weekly leaderboard reset; alerts on function errors | Keep it boring |

The same backend shape works for a Roblox-adjacent companion or a Discord bot's economy, as long as the server stays the authority for anything with value.

## Common AI mistakes in backend and auth code

| Mistake | Fix |
|---|---|
| Uses the Supabase service-role key in the mobile app "to fix RLS errors" | Write correct policies; service key only on the server |
| `create policy ... using (true)` | `(select auth.uid()) = user_id` and `to authenticated` |
| Breaking API changes (renamed fields) deployed while old apps are live | Additive changes, versioned endpoints, minimum-version gate |
| Non-idempotent POSTs from the app | Client IDs / idempotency keys |
| Webhook handler that does slow work before returning 200 | Record, enqueue, return fast |
| Stores Apple's name/email only after a second sign-in | Save on first sign-in (Apple sends the name once) |
| Treats Firebase/Supabase free tiers as production | Paid plan before launch; backups |
| Returns raw database errors to the client | Mapped error codes; log details server-side |

## Pitfalls
- **Supabase free projects pause after a week of inactivity.** A paused project breaks a live app. Upgrade before launch or keep it active.
- **RLS on, but no policies = nobody can read.** That's the safe default. Add policies deliberately.
- **Forgetting RLS on one new table** exposes it to anyone with the publishable key. Make "enable RLS" part of every migration template.
- **Firebase `allow read, write: if true`** left over from test mode is the most common Firebase breach.
- **Webhook ordering isn't guaranteed.** Re-fetch current state instead of applying events in order.
- **RevenueCat app user IDs:** call `Purchases.logIn(userId)` with your backend's user ID, or webhooks arrive with anonymous IDs you can't map.
- **Apple only sends the user's name once.** Save it on first sign-in or it's gone.
- **Parsing the Stripe body as JSON before verifying.** Signature checks need the raw body.
- **Trusting client-side limits.** Enforce free-tier limits in the database or server (trigger above).

## Checklist
- [ ] Every table: RLS enabled, policies `to authenticated`, `user_id` indexed.
- [ ] Policy tests in CI (pgTAP or rules-unit-testing).
- [ ] Entitlements written only by the server; webhook endpoints verified and idempotent.
- [ ] Sign in with Apple offered if any social login is.
- [ ] In-app account deletion + web deletion page; Apple token revocation.
- [ ] Storage buckets private; signed URLs; size limits.
- [ ] Paid plan before launch (Supabase pause).
- [ ] Backups understood (see [[Backups and Disaster Recovery]]).

## Quick reference

| Task | Supabase | Firebase | Convex |
|---|---|---|---|
| Local dev | `supabase start` | `firebase emulators:start` | `npx convex dev` |
| New migration / rules | `supabase migration new x` | edit `firestore.rules` | edit `convex/schema.ts` |
| Deploy | `supabase db push` | `firebase deploy --only firestore:rules` | `npx convex deploy` |
| Types | `supabase gen types typescript` | – | generated `_generated/` |
| Test rules | `supabase test db` (pgTAP) | `@firebase/rules-unit-testing` | unit-test functions |
| Server key | service role / secret key | Admin SDK service account | deploy key |

## FAQ

**Supabase, Firebase or Convex for my first app?**
Supabase if you know or want SQL and low lock-in; Firebase if you want offline that just works plus FCM/Crashlytics; Convex if realtime collaboration is the product. All three are fine at indie scale.

**Is PocketBase still an option?**
Its GitHub repository was archived on 2026-10-26 and is read-only; the README says it moved to `ganigeorgiev.com/pocketbase/pocketbase`. Check activity at the new location before betting a new product on it.

**Can I use Supabase from a .NET desktop app?**
Yes: via PostgREST over `HttpClient`, the community Supabase C# client, or your own ASP.NET Core API that validates Supabase JWTs. RLS still applies when you call with the user's token.

**Do I need Sign in with Apple?**
If a third-party login like Google sets up the primary account, Apple guideline 4.8 requires an equivalent privacy-preserving option, and Sign in with Apple is the easiest one. Email-only accounts don't need it.

**How do I stop users giving themselves Pro?**
Entitlements are written only by the server from webhooks; clients read them. Enforce limits in the database (trigger) or server, never in the app.

**What happens if a webhook is missed?**
RevenueCat retries up to 5 times; Stripe retries for days. Also re-fetch subscriber state when the app opens, so a missed event self-heals.

**Do I need account deletion if I use only Sign in with Apple?**
Yes, if users can create an account at all; and you must revoke their Apple tokens when they delete.

**When should I leave BaaS for my own API?**
When pricing, limits or custom logic hurt more than running a server. A small ASP.NET Core or Hono API on Postgres is a common next step; see [[Deploying Backends Docker PaaS and VPS]].

**How do I avoid breaking old app versions?**
Additive schema and API changes only, clients that ignore unknown fields, and a minimum-version gate for emergencies. Test the previous store build against the new backend before deploying.

**Should players or users need an account on first launch?**
Rarely. Start anonymous (local data or anonymous auth) and offer an account when there's something worth saving; link identities so nothing is lost ([[Retention Onboarding and Push]]).

## Unverified / changes fast
- All free-tier and paid-tier numbers in the comparison table (not re-checked in this pass).
- "Supabase is 30–50% cheaper" claims.
- `expo-apple-authentication` and `signInWithIdToken` option names (from docs as remembered).
- pgTAP test inserting into `auth.users` directly may need extra columns in newer Supabase versions.
- PocketBase's status and release activity at its new home after the GitHub archive.
- JWT validation settings for Supabase-issued tokens in ASP.NET Core (issuer URL and signing keys depend on the project's JWT signing setup).
- Google Play in-app updates API names and platform saved-games services in the game example are general knowledge (not re-checked 2026-12-01).

## Real-world references
- [[Reference Repos - Backends and APIs]] — backend repos, including self-host options.
- [[Architecture Case Studies - Web, Backend and SaaS]] — how SaaS products structure auth and data.
- [[Postmortems - Security Breaches in Password Managers and Auth]] — auth failures worth learning from.
- [[Standards, RFCs and Specs Every App Developer Meets]] — OAuth 2.0, OIDC, JWT.
- Supabase RLS guide: https://supabase.com/docs/guides/database/postgres/row-level-security
- Firebase Security Rules: https://firebase.google.com/docs/rules
- RevenueCat webhooks: https://www.revenuecat.com/docs/integrations/webhooks
- PocketBase GitHub repository (archived 2026-10-26): https://github.com/pocketbase/pocketbase

## Sources
- https://supabase.com/pricing (checked 2026-11)
- https://supabase.com/docs/guides/database/postgres/row-level-security — RLS rules and performance (2026-11)
- https://supabase.com/docs/guides/storage/security/access-control (2026-11)
- https://firebase.google.com/pricing (2026-11)
- https://firebase.google.com/docs/firestore/security/rules-conditions (2026-11)
- https://firebase.google.com/docs/rules/basics (2026-11)
- https://www.convex.dev/pricing (2026-11)
- https://convex.dev/compare/supabase/ (vendor, 2026-11)
- https://docs.convex.dev/functions/query-functions (2026-11)
- https://docs.convex.dev/auth/functions-auth (2026-11)
- https://docs.convex.dev/database/schemas (2026-11)
- https://www.revenuecat.com/docs/integrations/webhooks (2026-11)
- https://www.revenuecat.com/docs/integrations/webhooks/event-types-and-fields (2026-11)
- https://docs.expo.dev/versions/latest/sdk/securestore/ (2026-11)
- https://developer.apple.com/app-store/review/guidelines/ (2026-11)
- https://developer.apple.com/support/offering-account-deletion-in-your-app/ (2026-11)
- https://support.google.com/googleplay/android-developer/answer/13327111?hl=en (2026-11)
- https://devtoolpicks.com/blog/convex-vs-supabase-vs-firebase-indie-hackers-2026 (2026-11)
- https://dev.to/royce_fabbd83cb268312e928/convex-vs-supabase-vs-firebase-for-saas-starters-2026-jnb (2026-11)
- https://www.bytebase.com/blog/supabase-vs-firebase.md (2026-11)
- https://makerkit.dev/blog/tutorials/better-auth-vs-clerk (2026-11)
- https://www.alexcloudstar.com/blog/better-auth-vs-clerk-vs-supabase-auth-2026/ (2026-11)
- https://clerk.com/articles/clerk-vs-supabase-auth (vendor, 2026-11)
- https://developer.apple.com/news/?id=ey6d8onl (2026-11)
- https://github.com/pocketbase/pocketbase — archived 2026-10-26, README points to new home (checked 2026-11-28)

## Related
- [[Observability Logs Metrics Traces and Uptime]] · [[Discord Bot Architecture and Scaling]] · [[Template - ASP.NET Core API]]
- [[Choosing an App Stack]] · [[Monetisation and Payments]] · [[In-app Purchases and Subscriptions]] · [[Building with AI]] · [[Offline-first and Sync]] · [[App Security Basics]] · [[Full-stack Starter Template for a Solo Dev]] · [[Analytics Crash Reporting and Experiments]] · [[Choosing a Backend as a Solo Dev]] · [[Auth Protocols OAuth OIDC JWT and Passkeys]] · [[Backend & Data MOC]] · [[App Development MOC]]
