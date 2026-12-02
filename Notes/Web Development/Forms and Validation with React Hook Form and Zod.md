---
created: 2026-11-27
updated: 2026-12-01
tags: [web-development, forms, validation, zod, react-hook-form]
source: claude-chat
cssclasses: [sec-webdev]
type: guide
summary: "Build web forms that are fast, accessible and safe: one Zod 4 schema shared by the browser (React Hook Form) and the server (Server Action or API), field-level errors, spam protection, and the native-HTML option for simple forms."
use-when: ["building a contact, waitlist, signup, checkout or settings form", "validating input in a Next.js Server Action or API route", "showing accessible field errors", "stopping spam on a public form", "upgrading from Zod 3 to Zod 4"]
stack: [react, react-hook-form, zod, nextjs, typescript]
level: intermediate
verified: 2026-11-28
---

# Forms and Validation with React Hook Form and Zod

> [!summary] TL;DR
> - **Write one Zod 4 schema** and use it on both sides. The browser check is for speed and UX; the **server check is the only one that counts**.
> - **Simple forms** (contact, waitlist, login): native `<form action={serverAction}>` + `useActionState` + Zod on the server. No form library needed.
> - **Complex forms** (multi-step, dynamic arrays, live validation): **React Hook Form 7** + `@hookform/resolvers/zod`.
> - Zod 4 (stable 2025; **4.6.x** around 2026-09/10) is faster and smaller; use `z.email()`, `{ error: "..." }`, `z.flattenError()`.
> - Every public form needs **rate limiting** and a spam check (honeypot + Cloudflare Turnstile or similar).

## Use this note when
- Any form goes on a website you control.
- A Server Action accepts `FormData` and you're unsure how to validate it.
- Errors are not announced to screen readers or show in the wrong place.

Read instead: [[TypeScript and React Patterns for Websites]] for the React 19 form hooks, [[Web Security - OWASP Top 10 2025, CSP and Headers]] for CSRF and injection, [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]] for login forms.

## Zod 4 essentials (vs Zod 3)

| Zod 3 | Zod 4 |
|---|---|
| `z.string().email()` | `z.email()` (top-level formats: `z.url()`, `z.uuid()`, `z.iso.date()`) — the old method still works but is deprecated |
| `{ message: "..." }` | `{ error: "..." }` (message still accepted, deprecated) |
| `error.flatten()` | `z.flattenError(error)`; nested: `z.treeifyError(error)`; human text: `z.prettifyError(error)` |
| `.merge()` | `.extend()` or spread shapes |
| `z.string().nonempty()` | `z.string().min(1)` |
| — | `zod/mini` tree-shakable build for tiny client bundles |
| — | Built-in JSON Schema: `z.toJSONSchema(schema)` |

4.5 (2026-08-28) added schema compilation for faster parsing (**check docs before relying on it**).

## Pattern A: native form + Server Action (most website forms)

Not run — check before use.

```ts
// lib/schemas/contact.ts — shared schema
import { z } from "zod";

export const ContactSchema = z.object({
  name: z.string().trim().min(1, { error: "Please enter your name" }).max(80),
  email: z.email({ error: "Enter a valid email address" }),
  topic: z.enum(["support", "sales", "bug"], { error: "Choose a topic" }),
  message: z.string().trim().min(10, { error: "At least 10 characters" }).max(5000),
  website: z.string().max(0).optional(),          // honeypot: must stay empty
});
export type Contact = z.infer<typeof ContactSchema>;
```
```ts
// app/contact/actions.ts
"use server";
import { z } from "zod";
import { headers } from "next/headers";
import { ContactSchema } from "@/lib/schemas/contact";
import { rateLimit } from "@/lib/ratelimit";       // e.g. Upstash/Redis or a DB counter
import { sendMail } from "@/lib/mail";

export type ContactState = {
  ok: boolean;
  fieldErrors?: Partial<Record<"name" | "email" | "topic" | "message", string[]>>;
  formError?: string;
  values?: Record<string, string>;
};

export async function sendContact(_prev: ContactState, formData: FormData): Promise<ContactState> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (!(await rateLimit(`contact:${ip}`, { limit: 5, windowSec: 3600 }))) {
    return { ok: false, formError: "Too many messages. Try again later." };
  }

  const raw = Object.fromEntries(formData) as Record<string, string>;
  const parsed = ContactSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, fieldErrors: z.flattenError(parsed.error).fieldErrors, values: raw };
  }
  if (parsed.data.website) return { ok: true };    // bot filled the honeypot: pretend success

  await sendMail({ to: process.env.CONTACT_INBOX!, replyTo: parsed.data.email, subject: `[${parsed.data.topic}] ${parsed.data.name}`, text: parsed.data.message });
  return { ok: true };
}
```
```tsx
// app/contact/contact-form.tsx
"use client";
import { useActionState } from "react";
import { sendContact, type ContactState } from "./actions";

function Field({ name, label, error, children }: { name: string; label: string; error?: string[]; children: React.ReactNode }) {
  return (
    <div className="grid gap-1">
      <label htmlFor={name} className="font-medium">{label}</label>
      {children}
      {error && <p id={`${name}-error`} className="text-sm text-red-700">{error[0]}</p>}
    </div>
  );
}

export function ContactForm() {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendContact, { ok: false });
  if (state.ok) return <p role="status">Thanks — we'll reply within 2 working days.</p>;
  const e = state.fieldErrors ?? {};
  const v = state.values ?? {};

  return (
    <form action={action} noValidate className="grid max-w-lg gap-4">
      {state.formError && <p role="alert" className="text-red-700">{state.formError}</p>}

      <Field name="name" label="Name" error={e.name}>
        <input id="name" name="name" autoComplete="name" defaultValue={v.name} required
          aria-invalid={!!e.name} aria-describedby={e.name ? "name-error" : undefined} />
      </Field>

      <Field name="email" label="Email" error={e.email}>
        <input id="email" name="email" type="email" autoComplete="email" defaultValue={v.email} required
          aria-invalid={!!e.email} aria-describedby={e.email ? "email-error" : undefined} />
      </Field>

      <Field name="topic" label="Topic" error={e.topic}>
        <select id="topic" name="topic" defaultValue={v.topic ?? ""} aria-invalid={!!e.topic}
          aria-describedby={e.topic ? "topic-error" : undefined}>
          <option value="" disabled>Choose…</option>
          <option value="support">Support</option><option value="sales">Sales</option><option value="bug">Bug report</option>
        </select>
      </Field>

      <Field name="message" label="Message" error={e.message}>
        <textarea id="message" name="message" rows={6} defaultValue={v.message} required
          aria-invalid={!!e.message} aria-describedby={e.message ? "message-error" : undefined} />
      </Field>

      {/* Honeypot: hidden from people and assistive tech */}
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <button disabled={pending} className="btn-primary">{pending ? "Sending…" : "Send message"}</button>
    </form>
  );
}
```
Works without JavaScript too (progressive enhancement): the form posts, the action runs, the page re-renders with errors.

## Pattern B: React Hook Form + Zod (complex forms)

```bash
npm i react-hook-form @hookform/resolvers zod
```
```tsx
"use client";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const ProfileSchema = z.object({
  displayName: z.string().min(2).max(32),
  hotkeys: z.array(z.object({
    action: z.string().min(1),
    combo: z.string().regex(/^(Ctrl|Alt|Shift|Win)(\+(Ctrl|Alt|Shift|Win))*\+[A-Z0-9]$/, { error: "Like Ctrl+Alt+F" }),
  })).max(10),
  breakMinutes: z.coerce.number().int().min(1).max(60),
});
type Profile = z.infer<typeof ProfileSchema>;

export function ProfileForm({ onSave }: { onSave: (p: Profile) => Promise<void> }) {
  const { register, control, handleSubmit, formState: { errors, isSubmitting } } = useForm<Profile>({
    resolver: zodResolver(ProfileSchema),
    defaultValues: { displayName: "", hotkeys: [{ action: "Start focus", combo: "Ctrl+Alt+F" }], breakMinutes: 5 },
    mode: "onBlur",                  // validate when leaving a field, not on every key
  });
  const { fields, append, remove } = useFieldArray({ control, name: "hotkeys" });

  return (
    <form onSubmit={handleSubmit(onSave)} noValidate className="grid gap-4">
      <label htmlFor="displayName">Display name</label>
      <input id="displayName" {...register("displayName")} aria-invalid={!!errors.displayName} aria-describedby="dn-err" />
      {errors.displayName && <p id="dn-err" role="alert">{errors.displayName.message}</p>}

      <fieldset>
        <legend>Hotkeys</legend>
        {fields.map((f, i) => (
          <div key={f.id} className="flex gap-2">
            <input aria-label={`Action ${i + 1}`} {...register(`hotkeys.${i}.action`)} />
            <input aria-label={`Keys ${i + 1}`} {...register(`hotkeys.${i}.combo`)} aria-invalid={!!errors.hotkeys?.[i]?.combo} />
            <button type="button" onClick={() => remove(i)}>Remove</button>
            {errors.hotkeys?.[i]?.combo && <p role="alert">{errors.hotkeys[i]?.combo?.message}</p>}
          </div>
        ))}
        <button type="button" onClick={() => append({ action: "", combo: "" })}>Add hotkey</button>
      </fieldset>

      <label htmlFor="breakMinutes">Break length (minutes)</label>
      <input id="breakMinutes" type="number" inputMode="numeric" {...register("breakMinutes")} />

      <button disabled={isSubmitting}>{isSubmitting ? "Saving…" : "Save"}</button>
    </form>
  );
}
```
`onSave` should call a Server Action or API that runs `ProfileSchema.parse()` again on the server.

With `z.coerce`, the schema's input type differs from its output type. If TypeScript complains, type the form as `useForm<z.input<typeof ProfileSchema>, unknown, z.output<typeof ProfileSchema>>`.

## Validating API routes and query strings
```ts
// app/api/scores/route.ts
import { z } from "zod";
const Body = z.object({ game: z.string().max(40), score: z.number().int().nonnegative().max(10_000_000) });

export async function POST(req: Request) {
  const json = await req.json().catch(() => null);
  const r = Body.safeParse(json);
  if (!r.success) return Response.json({ errors: z.flattenError(r.error).fieldErrors }, { status: 400 });
  // ... authorise, then store r.data
  return Response.json({ ok: true }, { status: 201 });
}
```
Validate **environment variables** the same way at startup (`lib/env.ts` with `z.object({ DATABASE_URL: z.url(), ... }).parse(process.env)`).

## Spam and abuse
| Layer | How |
|---|---|
| Honeypot field | Hidden input bots fill (above) |
| Time trap | Reject submits under ~2 s after render (store render time in a signed hidden field) |
| Rate limit | Per IP + per email, e.g. 5/hour |
| Challenge | Cloudflare Turnstile (free, privacy-friendly) or hCaptcha — verify the token **on the server** |
| Email verification | Double opt-in for newsletters (UK PECR/EU rules for marketing email) |

## Decision guide
| Form | Use |
|---|---|
| Contact / waitlist / newsletter | Pattern A |
| Login / signup | Your auth library's form + server validation |
| Settings page with 5–10 fields | Pattern A, or RHF if you want live validation |
| Multi-step wizard, dynamic rows, conditional fields | RHF + Zod (or TanStack Form v1, or Conform for Server-Action-first) |
| Astro site | Astro Actions with a Zod `input` schema, or a form post to a serverless function |
| Static site with no server | Form service (Formspree, Netlify Forms, Basin) — check privacy terms |

## Checklist
- [ ] Every input has a visible `<label>` (placeholder is not a label)
- [ ] Correct `type`, `autocomplete`, `inputmode` on every field
- [ ] Server re-validates with the same schema; never trusts client types
- [ ] Errors: `aria-invalid`, `aria-describedby`, focus moves to first error or a summary with `role="alert"`
- [ ] Values are kept after a failed submit
- [ ] Submit button shows pending state and can't double-submit
- [ ] Rate limit + spam check on every public form
- [ ] Error messages say how to fix it ("Enter an email like name@example.com")

## Quick reference
| Zod 4 | Example |
|---|---|
| Optional with default | `z.string().default("free")` |
| Coerce form strings | `z.coerce.number()`, `z.coerce.boolean()` (careful: `"false"` → `true`) |
| Checkbox | `z.literal("on").optional().transform(Boolean)` |
| Cross-field | `.refine((d) => d.password === d.confirm, { error: "Passwords don't match", path: ["confirm"] })` |
| File | `z.file().max(5_000_000).mime(["image/png", "image/jpeg"])` |
| Strip unknown keys | default on `z.object`; `z.strictObject` to reject them |

## Server-side spam checks with code
Not run — check before use.

### Verify a Cloudflare Turnstile token
```ts
// lib/turnstile.ts — server only
export async function verifyTurnstile(token: string | null, ip?: string): Promise<boolean> {
  if (!token) return false;
  const body = new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY ?? "", response: token });
  if (ip) body.set("remoteip", ip);
  const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
  const data = (await r.json()) as { success: boolean; "error-codes"?: string[]; hostname?: string };
  return data.success === true;     // optionally also check data.hostname === your domain
}
```
The widget adds a hidden `cf-turnstile-response` field to the form. Read it with `formData.get("cf-turnstile-response")`. Tokens are single-use and expire after about 300 seconds, so a user who leaves the form open needs the widget to refresh (it does by default). The CSP must allow `https://challenges.cloudflare.com` in `script-src` and `frame-src` ([[Web Security - OWASP Top 10 2025, CSP and Headers]]).

### A signed time trap (no database)
```ts
// lib/timetrap.ts — HMAC-signed render timestamp
import { createHmac, timingSafeEqual } from "node:crypto";
const key = () => process.env.FORM_SIGNING_SECRET ?? "";

export function issueStamp(now = Date.now()) {
  const sig = createHmac("sha256", key()).update(String(now)).digest("base64url");
  return `${now}.${sig}`;
}
export function stampIsHuman(stamp: string | null, minMs = 2000, maxMs = 2 * 60 * 60 * 1000) {
  if (!stamp) return false;
  const [t, sig] = stamp.split(".");
  const expected = createHmac("sha256", key()).update(t ?? "").digest("base64url");
  if (!sig || sig.length !== expected.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return false;
  const age = Date.now() - Number(t);
  return age >= minMs && age <= maxMs;
}
```
Render `<input type="hidden" name="stamp" value={issueStamp()} />` and reject anything submitted faster than two seconds. Combined with a honeypot this stops most dumb bots before you need a challenge at all.

## Accessible error handling in detail
- **Focus the first invalid field** after a failed submit. With React Hook Form, `shouldFocusError: true` is the default. With Pattern A, add a small effect in the client form: when `state.fieldErrors` changes, `document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()`.
- **Error summary for long forms** (checkout, account settings): a `role="alert"` box at the top listing each error as a link to its field (`<a href="#email">Email: enter a valid address</a>`). This is the GOV.UK pattern and works well with screen readers.
- **Do not disable the submit button** to signal "form incomplete" — people cannot find out why. Disable only while pending.
- **Live validation timing:** validate a field on blur the first time, then on change once it has an error, so the message disappears as soon as it is fixed. RHF: `mode: "onBlur", reValidateMode: "onChange"`.
- **Error text in your language:** Zod 4 ships locales — `z.config(z.locales.en())` (or `de`, `fr` …) sets default messages for every schema; still write custom `error` text for anything a customer sees.
- WCAG 2.2 criteria that touch forms: 1.3.5 Identify Input Purpose (`autocomplete`), 3.3.1 Error Identification, 3.3.3 Error Suggestion, 3.3.7 Redundant Entry, 3.3.8 Accessible Authentication (allow paste and password managers). See [[Web Accessibility WCAG 2.2 AA]].

## Other form libraries in 2026
| Library | Shape | Pick when |
|---|---|---|
| **React Hook Form 7** | Uncontrolled inputs, resolver for any schema | Default for complex client forms |
| **TanStack Form v1** | Fully typed, framework-agnostic (React, Vue, Solid, Svelte, Angular) | You want type-safe field paths and the same library in a non-React app |
| **Conform** | Server-Action-first, progressive enhancement, Zod integration | Next.js/React Router forms that must work without JS |
| **Native + Zod** (Pattern A) | No library | Contact, waitlist, login |
| **Formik** | Older, controlled | Only on existing projects |

## File uploads
- Validate on the server with `z.file().max(bytes).mime([...])`, and check the **real** type from the first bytes (magic numbers) for anything you process, because the browser's MIME is user-controlled.
- Platform request limits: Next.js Server Actions default body limit is **1 MB** (`serverActions.bodySizeLimit` in `next.config.ts`); Vercel functions cap the request body at about **4.5 MB**. For crash dumps or screenshots in a support form, upload directly to object storage with a presigned URL ([[File Storage and CDNs]]).

## Worked example
**Goal:** the **Support** page on the Astro 7 site of an example habit-tracker app: name, email, topic, app version, message and an optional log file, with Turnstile, honeypot, time trap and rate limiting, using **Astro Actions** so the rest of the site stays static.

Not run — check before use.

**Step 1 — make just this page on-demand.** Keep `output: "static"` with an adapter (Cloudflare/Netlify), and add `export const prerender = false;` to `src/pages/support.astro`.

**Step 2 — the action with a Zod schema.**
```ts
// src/actions/index.ts
import { defineAction, ActionError } from "astro:actions";
import { z } from "astro/zod";
import { verifyTurnstile } from "../lib/turnstile";
import { stampIsHuman } from "../lib/timetrap";
import { rateLimit } from "../lib/ratelimit";
import { sendMail } from "../lib/mail";

export const server = {
  support: defineAction({
    accept: "form",
    input: z.object({
      name: z.string().trim().min(1, { error: "Please enter your name" }).max(80),
      email: z.email({ error: "Enter an email like name@example.com" }),
      topic: z.enum(["sync", "reminders", "billing", "bug", "other"]),
      appVersion: z.string().regex(/^\d+\.\d+\.\d+$/, { error: "Like 2.4.1 (Settings → About)" }).optional(),
      message: z.string().trim().min(20, { error: "Tell us a bit more (20+ characters)" }).max(5000),
      log: z.file().max(2_000_000).mime(["text/plain"]).optional(),
      website: z.string().max(0).optional(),            // honeypot
      stamp: z.string(),
      "cf-turnstile-response": z.string(),
    }),
    handler: async (input, ctx) => {
      const ip = ctx.request.headers.get("cf-connecting-ip") ?? "unknown";
      if (!(await rateLimit(`support:${ip}`, { limit: 5, windowSec: 3600 })))
        throw new ActionError({ code: "TOO_MANY_REQUESTS", message: "Too many messages. Try again in an hour." });
      if (input.website || !stampIsHuman(input.stamp)) return { ok: true };   // silently drop bots
      if (!(await verifyTurnstile(input["cf-turnstile-response"], ip)))
        throw new ActionError({ code: "FORBIDDEN", message: "Please complete the check and try again." });

      await sendMail({
        to: import.meta.env.SUPPORT_INBOX,
        replyTo: input.email,
        subject: `[${input.topic}] v${input.appVersion ?? "?"} — ${input.name}`,
        text: input.message,
        attachment: input.log,
      });
      return { ok: true };
    },
  }),
};
```
Never ask for, or accept, passwords or sign-in codes in a support form. Put that sentence in the form's help text too — phishing emails often copy support pages, and users need to know what you will never ask for.

**Step 3 — the page reads the result after a no-JS post.**
```astro
---
// src/pages/support.astro
export const prerender = false;
import { actions, isInputError } from "astro:actions";
import { issueStamp } from "../lib/timetrap";
const result = Astro.getActionResult(actions.support);
const fieldErrors = result?.error && isInputError(result.error) ? result.error.fields : {};
---
{result?.data?.ok ? <p role="status">Thanks — we reply within 2 working days.</p> : (
<form method="POST" action={actions.support} enctype="multipart/form-data" novalidate>
  {result?.error && !isInputError(result.error) && <p role="alert">{result.error.message}</p>}
  <label for="email">Email</label>
  <input id="email" name="email" type="email" autocomplete="email" required
         aria-invalid={fieldErrors.email ? "true" : undefined} aria-describedby="email-err" />
  {fieldErrors.email && <p id="email-err">{fieldErrors.email[0]}</p>}
  <!-- name, topic, appVersion, message, log … same pattern -->
  <p class="hint">We will never ask for your password or a sign-in code.</p>
  <input type="hidden" name="stamp" value={issueStamp()} />
  <div aria-hidden="true" class="hp"><input name="website" tabindex="-1" autocomplete="off" /></div>
  <div class="cf-turnstile" data-sitekey={import.meta.env.PUBLIC_TURNSTILE_SITE_KEY}></div>
  <button>Send to support</button>
</form>)}
<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>
```

**Step 4 — progressive enhancement.** Optionally intercept submit in a `<script>` and call `actions.support(new FormData(form))` to show inline errors without a reload; the no-JS path keeps working.

**Step 5 — secrets.** `TURNSTILE_SECRET_KEY`, `FORM_SIGNING_SECRET`, `SUPPORT_INBOX` and the mail API key live in the host's environment settings, not in the repo. Only `PUBLIC_TURNSTILE_SITE_KEY` is public by design.

**Step 6 — test.** Submit with JS off, with a 3 MB file, with the honeypot filled (dev tools), twice within a second, and with a screen reader to hear the error.

## Pitfalls
- **Forgetting `enctype="multipart/form-data"`** on a form with a file input — the file arrives as its name only.
- **Verifying Turnstile only in the browser** — the token is meaningless until the server calls `siteverify`.
- **Client-only validation.** Anyone can POST to your Server Action. Always parse on the server.
- **`z.coerce.boolean()` on checkbox strings** — any non-empty string is `true`. Use a literal or `z.stringbool()`.
- **Showing every error on page load** (`mode: "onChange"` from the start). Validate on blur/submit.
- **Clearing the form after an error.** Return the submitted values and use `defaultValue`.
- **Leaking internals in error messages** ("duplicate key value violates unique constraint"). Map to friendly text.
- **Spreading `Object.fromEntries(formData)` straight into the DB.** Mass assignment: parse with a schema that lists allowed fields.

## FAQ
**Do I need React Hook Form for a contact form?** No. Native form + Server Action (or Astro Action) + Zod is less code and works without JavaScript.

**Is a CAPTCHA required?** Not always. Honeypot + time trap + rate limit stops most spam; add Turnstile when spam gets through or the form triggers emails to third parties.

**Can I use the same Zod schema in the Windows app?** Not directly in C#, but export it with `z.toJSONSchema()` and validate with a JSON Schema library there, so rules stay in one place.

**How do I validate a checkbox like "I agree to the terms"?** `z.literal("on", { error: "Please accept the terms" })` for required, or `z.stringbool()` when you need a real boolean.

**Where do the newsletter double opt-in rules come from?** UK PECR and the EU ePrivacy rules for marketing email. Store the consent time and source; see [[GDPR and Data Protection for Small Apps]].

**Why does `useActionState` lose my input values on error?** React 19 resets uncontrolled forms after an action. Return the submitted values from the action and use `defaultValue`, as in Pattern A.

**Should error messages say whether an email has an account?** No, on login and password reset: say "If that email has an account, we've sent a link" to avoid account enumeration.

**What is the safest way to accept a licence key in a form?** Trim and upper-case it, validate the format with a regex in Zod, then check it with the licensing API on the server with rate limiting. Never echo full keys into logs.

## What great looks like
- [ ] **One schema per form**, imported by client and server; the server rejects anything the schema does not list.
- [ ] **Works without JavaScript** for simple public forms (contact, signup, search), enhanced when JS loads.
- [ ] **Every field has a visible label, the right `type`/`autocomplete`/`inputmode`, and an example or hint where the format is not obvious.**
- [ ] **Errors appear next to the field, are announced, say how to fix the problem, and focus moves to the first error** (or an error summary on long forms).
- [ ] **Nothing typed is lost**: after a server error, after a validation error, after an accidental reload on long forms (draft saved locally).
- [ ] **Submitting is safe**: pending state, no double submit, idempotent server handling for payments and orders.
- [ ] **Abuse controls** on every public endpoint: rate limit, honeypot/time trap, a challenge when needed.
- [ ] **Password managers and autofill work** (correct `autocomplete`, no blocked paste, no split fields that defeat autofill except OTP).
- [ ] **Mobile-friendly**: 16 px+ inputs, 44–48 px targets, the right keyboard per field, nothing hidden behind the on-screen keyboard.

## `autocomplete` and keyboard cheat sheet
| Field | `type` | `autocomplete` | `inputmode` / notes |
|---|---|---|---|
| Full name | `text` | `name` | One field; do not split first/last unless required |
| Email | `email` | `email` (login: `username` or `email`) | `spellcheck="false"`, `autocapitalize="off"` |
| New password | `password` | `new-password` | Allow paste; show/hide toggle; min 8+, max ≥ 64 |
| Current password | `password` | `current-password` | Never block paste |
| One-time code | `text` | `one-time-code` | `inputmode="numeric"`, `pattern="\d{6}"`, one field preferred |
| Phone | `tel` | `tel` | Accept spaces and `+`; normalise on the server (libphonenumber) |
| Postcode / ZIP | `text` | `postal-code` | Not `number` (leading zeros, letters in UK/Canada) |
| Country | `select` or combobox | `country` | ISO 3166-1 alpha-2 values |
| Card number | Payment provider's hosted field | — | Never handle raw card numbers yourself |
| Quantity / age | `text` | `off` | `inputmode="numeric"`; avoid `type="number"` spinners for non-quantities |
| Amount of money | `text` | `transaction-amount` | `inputmode="decimal"`; parse with locale awareness |
| Date of birth | three fields or `date` | `bday` / `bday-day` etc. | Memorable dates are easier as separate day/month/year fields |
| Search | `search` | `off` | `enterkeyhint="search"` |

## shadcn form fields (Field components) with React Hook Form
shadcn's newer docs build forms from `Field`, `FieldLabel`, `FieldDescription` and `FieldError` with RHF's `Controller` (the older `Form`/`FormField` wrapper still exists in many projects — check which one `components/ui` contains).

Not run — check before use.
```tsx
"use client";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const Schema = z.object({
  workspace: z.string().trim().min(2, { error: "At least 2 characters" }).max(40)
    .regex(/^[a-z0-9-]+$/, { error: "Lowercase letters, numbers and hyphens only" }),
});

export function WorkspaceForm({ onSubmit }: { onSubmit: (v: z.infer<typeof Schema>) => Promise<void> }) {
  const form = useForm({ resolver: zodResolver(Schema), defaultValues: { workspace: "" }, mode: "onBlur", reValidateMode: "onChange" });
  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="grid gap-4">
      <Controller name="workspace" control={form.control} render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor="workspace">Workspace URL</FieldLabel>
          <Input id="workspace" {...field} aria-invalid={fieldState.invalid} autoComplete="off" spellCheck={false} />
          <FieldDescription>Your team will sign in at example.app/<strong>{field.value || "your-team"}</strong></FieldDescription>
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )} />
      <Button type="submit" disabled={form.formState.isSubmitting}>Continue</Button>
    </form>
  );
}
```

## Async validation without hammering the server
"Is this username taken?" should run after the user pauses, cancel stale requests, and still be re-checked on submit (two people can claim the same name between check and submit — rely on a unique index).
```ts
// Zod 4 async refine with a debounced, abortable check. Not run — check before use.
let controller: AbortController | undefined;
async function isAvailable(slug: string) {
  controller?.abort(); controller = new AbortController();
  await new Promise((r) => setTimeout(r, 350));                 // debounce
  if (controller.signal.aborted) return true;                   // superseded: let the newer check decide
  const r = await fetch(`/api/slug-available?slug=${encodeURIComponent(slug)}`, { signal: controller.signal }).catch(() => null);
  return r ? (await r.json()).available === true : true;        // network error: do not block, server checks on submit
}
export const ClientSchema = z.object({
  workspace: z.string().min(2).refine(isAvailable, { error: "That URL is taken" }),
});
```
Use `zodResolver(ClientSchema)` on the client, and the plain (sync) schema plus a database unique constraint on the server.

## Multi-step wizard pattern
- One Zod schema per step, plus a combined schema for the final server check: `const Full = Step1.extend(Step2.shape).extend(Step3.shape)`.
- Validate only the current step before moving on (`await form.trigger(["fieldA", "fieldB"])` in RHF).
- Keep the step in the URL (`?step=2`) so Back works and a refresh does not restart.
- Save a draft to `sessionStorage` on change (debounced) and clear it on success; never put passwords or payment data in it.
- Show progress as "Step 2 of 3 — Team", with steps as a list (`<ol>`) and `aria-current="step"` on the active one.
- The final submit sends everything to one Server Action that parses `Full`; partial server saves per step only if the process is long (job applications, onboarding with uploads).

## File uploads straight to storage with progress
Large files should bypass your server: the server issues a short-lived presigned URL after checking auth, size and type; the browser uploads directly.

Not run — check before use.
```ts
// Server Action: authorise and presign (S3/R2-compatible)
"use server";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { z } from "zod";
const s3 = new S3Client({ region: "auto", endpoint: process.env.S3_ENDPOINT, credentials: { accessKeyId: process.env.S3_KEY!, secretAccessKey: process.env.S3_SECRET! } });
const Req = z.object({ name: z.string().max(200), size: z.number().int().positive().max(50_000_000), type: z.enum(["image/png", "image/jpeg", "application/zip"]) });

export async function presignUpload(input: unknown) {
  const user = await requireUser();
  const f = Req.parse(input);
  const key = `uploads/${user.id}/${crypto.randomUUID()}`;               // never trust the client's filename as a path
  const url = await getSignedUrl(s3, new PutObjectCommand({ Bucket: process.env.S3_BUCKET!, Key: key, ContentType: f.type, ContentLength: f.size }), { expiresIn: 300 });
  return { url, key };
}
```
```ts
// Client: XMLHttpRequest still gives upload progress events (fetch upload progress is not universally available)
export function putWithProgress(url: string, file: File, onProgress: (pct: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("content-type", file.type);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => (xhr.status < 300 ? resolve() : reject(new Error(`Upload failed: ${xhr.status}`)));
    xhr.onerror = () => reject(new Error("Network error"));
    xhr.send(file);
  });
}
```
After upload, call a second action with the `key` so the server records it, verifies the object's size/type (HEAD request) and, for images, re-encodes before use. Show progress with `<progress value={pct} max={100}>` and a text percentage for screen readers.

## Money, dates and numbers in forms
- Parse money as integer minor units on the server (`1999` = 19.99). Accept the user's locale format on input (`1.234,56` in many EU locales) and show prices with `Intl.NumberFormat(locale, { style: "currency", currency })`.
- Store instants as UTC ISO strings; show them in the user's time zone with `Intl.DateTimeFormat`. A "date" without time (birthday, due date) is a plain `YYYY-MM-DD` string, not a `Date` at midnight UTC ([[Falsehoods and Pitfalls - Time, Text, Numbers and Files]]).
- `z.iso.date()` validates `YYYY-MM-DD`; `z.iso.datetime({ offset: true })` validates timestamps with offsets.

## Second worked example: a SaaS onboarding wizard
**Goal:** the first-run onboarding for an example team status-page SaaS (Next.js 16): Step 1 workspace name and URL, Step 2 invite teammates, Step 3 first monitor (URL + check interval). Must survive refresh, work on phones, and never create half a workspace.

Not run — check before use.

**Step 1 — schemas.**
```ts
// lib/schemas/onboarding.ts
import { z } from "zod";
export const Workspace = z.object({
  name: z.string().trim().min(2).max(60),
  slug: z.string().trim().min(2).max(40).regex(/^[a-z0-9-]+$/),
});
export const Invites = z.object({
  emails: z.array(z.email({ error: "Check this address" })).max(20).default([]),
});
export const Monitor = z.object({
  url: z.url({ protocol: /^https?$/, error: "Start with https://" }),
  intervalSec: z.coerce.number().int().refine((n) => [60, 300, 900].includes(n), { error: "Choose an interval" }),
});
export const Onboarding = Workspace.extend(Invites.shape).extend(Monitor.shape);
```

**Step 2 — invite emails as a token field.** One `<textarea>` that accepts pasted lists (comma, space or newline separated) is faster than one input per email; split on the client for preview chips, validate each, and show which ones failed by name.

**Step 3 — state.** RHF holds all three steps in one form instance; the step index is URL state (`?step=`); a debounced `sessionStorage` draft restores values after refresh.

**Step 4 — the single server action** parses `Onboarding`, then in one database transaction creates the workspace, the owner membership, the monitor and pending invites; emails are queued after the transaction commits, so a failure never leaves a workspace without its owner. Slug collisions return a field error for `slug` and send the user back to step 1 with their other answers intact.

**Step 5 — security checks.** The monitor URL is fetched by the server later, so block private and link-local IP ranges at check time (SSRF) — validating the URL format is not enough ([[Web Security - OWASP Top 10 2025, CSP and Headers]]). Invites are rate-limited per workspace per day.

**Step 6 — UX polish.** A progress list (`<ol>` with `aria-current="step"`), "Skip for now" on the invites step, a summary screen before "Create workspace", and a success screen that shows the first check running live.

## Common AI mistakes
| Mistake | Fix |
|---|---|
| Validating only with `zodResolver` in the browser | Parse again on the server with the same schema |
| `type="number"` for postcodes, phone numbers or card numbers | `type="text"`/`tel` + `inputmode` |
| Placeholder as the only label | Visible `<label>`; placeholders for examples only |
| `onPaste={e => e.preventDefault()}` on password or email-confirm fields | Allow paste (WCAG 3.3.8, password managers) |
| Clearing the form or resetting the wizard after a server error | Return values and keep state |
| Disabling the submit button until the form is valid | Keep it enabled; show errors on submit |
| Building `Object.fromEntries(formData)` straight into a DB insert | Parse with a schema that lists allowed fields |
| Uploading large files through a Server Action | Presigned direct upload |
| `z.string().email()` in new Zod 4 code | `z.email()` |
| Showing "Email not registered" on login/reset | Neutral message to avoid account enumeration |

## More FAQ
**Should I validate on every keystroke?** No. Validate on blur first, then on change once a field has an error. Exceptions: password strength meters and character counters, which help while typing.

**How do I stop a double charge when a buyer double-clicks "Pay"?** Disable while pending on the client, and on the server use an idempotency key per checkout attempt (Stripe and Paddle both support them).

**Is a CAPTCHA an accessibility problem?** Image puzzles are. Turnstile's mostly-invisible check is far better; always keep a non-visual path and avoid making users solve puzzles to log in (WCAG 3.3.8).

**How should a form behave inside a modal?** Focus the first field on open, keep focus inside, close on Escape only if nothing has been typed (or confirm), and return focus to the trigger. On phones prefer a full page or a bottom sheet over a centred modal.

**What about forms in Discord bots?** Discord modals have their own limits (five components per modal, text inputs only plus newer select types) — see [[Discord Bot UX - Commands, Components V2, Modals and Embeds]]. Validate server-side the same way.

## Unverified / changes fast
- Astro Actions APIs (`accept: "form"`, `isInputError`, `getActionResult`, `z.file()` via `astro/zod`) are as in Astro 5–6 docs; Astro 7 is believed unchanged here — **unverified**.
- Next.js Server Action 1 MB default body limit and Vercel 4.5 MB request cap: from memory, **unverified** 2026-11-28.
- Turnstile token lifetime (~300 s): **unverified**.
- Zod latest 4.6.x and the 4.5 compilation feature: **unverified** against the official changelog.
- `@hookform/resolvers` Zod 4 typing details change between releases.
- `z.file()`/`z.stringbool()` exact names: confirm in zod.dev.
- shadcn `Field`/`FieldLabel`/`FieldError` component names and API: from memory of the late-2025 shadcn forms docs, **unverified** 2026-12-01 — check `components/ui` after `npx shadcn@latest add field`.
- Zod 4 `z.url({ protocol })` option and `z.iso.datetime({ offset: true })`: confirm in zod.dev.
- `fetch()` upload progress support: not universally available as of 2026-12-01 (**unverified** per engine).

## Real-world references
- [[UI Component Behaviour Specs - Inputs and Selection]] — exact behaviour for text fields, selects, checkboxes and error states.
- [[Screen Blueprints - Common App and Web Screens]] — contact, signup and checkout layouts.
- [[Template - Astro Marketing Site]] and [[Template - Next.js SaaS App]] — Build Kit starters with a validated contact form.
- [[Cookbook - React and Frontend Recipes]] — form and field components.
- [[Secure Coding Quick Checks by Stack]] — input validation and mass-assignment checks.
- Zod docs: https://zod.dev — schemas, error customisation, locales, JSON Schema.
- Astro Actions guide: https://docs.astro.build/en/guides/actions/ — `defineAction`, form posts.
- GOV.UK Design System error summary: https://design-system.service.gov.uk/components/error-summary/ — accessible error pattern.
- [[Forms and Validation UX]] — the design side: layout, wording and error tone.
- [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] — dates, money and names in form data.

## Sources
- https://docs.astro.build/en/guides/upgrade-to/v7/ — no Actions breaking changes listed (checked 2026-11-28)
- https://zod.dev/v4 — Zod 4 changes, `z.email()`, `error` param, `flattenError` (checked 2026-11)
- https://infoq.com/news/2026/10/zod-schema-compliation — Zod 4.5 schema compilation, 4.6 (checked 2026-11)
- https://releasebot.io/updates/colinhacks/zod — 4.6.x release dates (checked 2026-11)
- https://react-hook-form.com/docs — `useForm`, `useFieldArray` (checked 2026-11)
- https://developers.cloudflare.com/turnstile/ — server-side token verification (checked 2026-11)
- https://ui.shadcn.com/docs/forms — Field components with React Hook Form (checked from memory 2026-12-01, **unverified**)
- https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#autofill — `autocomplete` tokens (checked from memory)
- https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum — 3.3.8 paste and password managers

## Related
- [[Dates, Times, Calendars and Booking UI on the Web]] (date pickers, booking forms) · [[Drag and Drop, Sortable Lists and Kanban Boards on the Web]] (file drop zones) (added 2026-12-01)
- [[Rich Text and Markdown Editors on the Web]] (added 2026-12-01)
- [[Web Development MOC]] · [[TypeScript and React Patterns for Websites]] · [[Data Fetching and State on the Web]]
- [[Web Security - OWASP Top 10 2025, CSP and Headers]] · [[Web Accessibility WCAG 2.2 AA]] · [[API Security Hardening Checklist]]
