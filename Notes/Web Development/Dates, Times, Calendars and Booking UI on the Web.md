---
created: 2026-12-01
updated: 2026-12-01
tags: [web-development, dates, time-zones, temporal, intl, date-picker, calendar, booking, scheduling, ics, postgres]
source: claude-chat
cssclasses: [sec-webdev]
type: guide
summary: "Get dates and times right in web apps: what to store (instants, local dates, wall-clock + IANA zone for recurring events), Temporal (Chrome 144, Firefox 139, desktop Safari 27.3; polyfill elsewhere) vs date-fns 4 + @date-fns/tz, Intl formatting, native inputs vs react-day-picker 10 / React Aria date pickers, FullCalendar 7 and Schedule-X calendars, a DST-safe availability and slot engine, double-booking prevention with a Postgres exclusion constraint, booking holds, .ics files and add-to-calendar links, reminders and testing with fake clocks — with complete code."
use-when: ["showing dates and times to users in different time zones", "adding a date picker, date range picker or calendar view to a web app", "building a booking or appointment page with availability slots", "preventing double bookings and handling daylight-saving changes", "generating .ics invites and add-to-calendar links", "scheduling recurring events or reminders"]
stack: [typescript, javascript, temporal, intl, date-fns, react, react-day-picker, react-aria, fullcalendar, schedule-x, postgres]
level: intermediate
verified: 2026-12-01
---

# Dates, Times, Calendars and Booking UI on the Web

> [!summary] TL;DR
> - **Store the right kind of time.** A moment that happened or will happen once → `timestamptz` (UTC instant). A birthday, due date or holiday → `date` (no zone). A recurring meeting "every Monday 09:00 in London" → **wall-clock time + IANA zone + rule**, expanded into instants as needed. Never store offsets like `+01:00` as a zone.
> - **Use Temporal where it exists, polyfill where it doesn't.** Temporal ships in Chrome/Edge 144+, Firefox 139+ and (per caniuse, 2026-12-01) desktop Safari 27.3, but not yet iOS Safari — ship `temporal-polyfill` (1.0.9) behind a check, or use **date-fns 4 + `@date-fns/tz`** if you want no polyfill.
> - **Format with `Intl`**, always passing an explicit `timeZone` and the user's locale. Show the zone name next to any time that is not in the viewer's zone ("09:00 GMT").
> - **Booking engines compute slots on the server** in the host's zone, step through days with zone-aware arithmetic (DST days are 23 or 25 hours), subtract busy intervals, and **guarantee no double booking with a Postgres exclusion constraint** on `tstzrange`.
> - Pickers: native `<input type="date">` is fine for simple forms; use **react-day-picker 10** (shadcn's Calendar) or **React Aria DatePicker** for ranges, disabled days and full keyboard/screen-reader support. Calendars: **FullCalendar 7** or **Schedule-X 4**.
> - Every confirmation gets an **.ics attachment** (RFC 5545, with stable `UID`) and add-to-calendar links; reminders are jobs keyed by the event instant.

## Use this note when
- Showing times to users across zones (events, deadlines, logs, "last seen").
- Choosing a date picker, range picker or month/week calendar component.
- Building appointments, bookings, reservations, office hours, game-night schedulers.
- Handling recurring events, reminders and DST changes.
- Wrong note? The long list of time falsehoods: [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]]. Translating and formatting UI per locale: [[Internationalisation for Websites and Web Apps]]. Running reminders reliably: [[Background Jobs and Queues]] and [[Notification System Backend - Inbox, Preferences and Fan-out]]. Form wiring and validation: [[Forms and Validation with React Hook Form and Zod]]. Timers inside desktop/mobile clients: [[Background Scheduling and Timers in Client Apps]].

## The four kinds of time

| Kind | Example | Store as (Postgres) | Temporal type | Common bug |
|---|---|---|---|---|
| **Instant** | Order placed, message sent, one-off webinar start | `timestamptz` | `Temporal.Instant` / `ZonedDateTime` | Storing local time in `timestamp` (no zone) |
| **Local date** | Birthday, invoice due date, "Christmas Day" | `date` | `Temporal.PlainDate` | Storing midnight UTC → shows the previous day in the Americas |
| **Wall-clock time + zone** | "Opens 09:00 Mon–Fri, Europe/London"; recurring standup | `time` + `text` IANA zone (+ rule) | `PlainTime` + zone → `ZonedDateTime` | Converting to UTC once → shifts by an hour after DST |
| **Duration** | Session length 45 min, subscription 1 month | `interval` or integer minutes | `Temporal.Duration` | Treating "1 month" as 30 days; "1 day" as 24 hours across DST |

Rules:
- **Zones are IANA names** (`Europe/London`, `America/New_York`, `Asia/Kolkata`), never abbreviations (`EST`, `BST` are ambiguous) and never fixed offsets for people or places.
- Postgres `timestamptz` stores an instant (internally UTC) and **does not remember the zone** you inserted with. If the original zone matters (an event's local zone), store it in a separate column.
- Keep **one clock source**: the server's UTC clock. Never trust client time for anything that matters (expiry, ordering, rate limits).

## Temporal vs libraries (checked 2026-12-01)

| Option | Status | Size | Use when |
|---|---|---|---|
| **Temporal (native)** | Chrome/Edge 144+, Firefox 139+, desktop Safari 27.3 per caniuse; **iOS Safari not yet**; ~72 % global support | 0 kB where native | New code, with a polyfill fallback |
| **`temporal-polyfill`** (FullCalendar team) | 1.0.9 (npm 2026-11-29) | ~20 kB gzip (**unverified** exact) | Fallback for iOS Safari and older browsers; Node versions without Temporal |
| **`@js-temporal/polyfill`** (TC39 champions) | 0.5.1 (last publish 2025-03) | Larger | Spec-reference behaviour; less active |
| **date-fns 4 + `@date-fns/tz`** | 4.4.0 / 1.5.0 | Tree-shakable | No polyfill wanted; existing date-fns code |
| **Luxon** | not checked | ~20 kB | Existing Luxon code; zone-aware DateTime API |
| **Day.js / Moment** | Moment is in maintenance mode | — | Do not start new code on Moment |
| **`Date` + `Intl` only** | Everywhere | 0 kB | Formatting instants; simple comparisons. Not for zone arithmetic |

Polyfill loader (load only where needed):

Not run — check before use.

```ts
// src/lib/temporal.ts
export async function ensureTemporal(): Promise<void> {
  if (typeof (globalThis as any).Temporal !== "undefined") return;
  await import("temporal-polyfill/global");   // defines globalThis.Temporal
}
// Call once at app start (or before the booking widget mounts): await ensureTemporal();
```

TypeScript: Temporal types ship in TS's `esnext` lib in recent versions; with the polyfill you can also import types from `temporal-polyfill` — **check** your TS version's lib support (`"lib": ["ES2024", "ESNext.Temporal"]` naming varies).

## Formatting with Intl

Not run — check before use.

```ts
// src/lib/format-time.ts
const cache = new Map<string, Intl.DateTimeFormat>();
function dtf(locale: string, opts: Intl.DateTimeFormatOptions) {
  const key = locale + JSON.stringify(opts);
  let f = cache.get(key);
  if (!f) { f = new Intl.DateTimeFormat(locale, opts); cache.set(key, f); }   // constructing formatters is slow; cache them
  return f;
}

/** "Sat 7 Feb, 09:00 GMT" — always pass the zone the time belongs to. */
export function formatEventTime(epochMs: number, timeZone: string, locale = navigator.language) {
  return dtf(locale, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone, timeZoneName: "short" })
    .format(epochMs);
}

/** "09:00–10:30" in one zone, using the built-in range formatter. */
export function formatRange(startMs: number, endMs: number, timeZone: string, locale = navigator.language) {
  return dtf(locale, { hour: "2-digit", minute: "2-digit", timeZone }).formatRange(startMs, endMs);
}

/** Local date (no zone) — format a PlainDate without shifting it. */
export function formatPlainDate(iso: string /* "2026-12-25" */, locale = navigator.language) {
  return Temporal.PlainDate.from(iso).toLocaleString(locale, { dateStyle: "long" });
}

/** "3 minutes ago" / "in 2 days" */
const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
export function relative(epochMs: number, now = Date.now()) {
  const s = Math.round((epochMs - now) / 1000);
  const abs = Math.abs(s);
  if (abs < 60) return rtf.format(s, "second");
  if (abs < 3600) return rtf.format(Math.round(s / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(s / 3600), "hour");
  return rtf.format(Math.round(s / 86400), "day");
}

/** Viewer's zone (fallback to UTC). Store it on the profile so emails/reminders use it too. */
export const viewerZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
```

- Server-rendered pages do not know the viewer's zone. Either render in the **event's** zone with the zone name (always correct), or render a `<time datetime="2026-02-07T09:00:00Z">` and reformat on the client after hydration (avoid hydration mismatch warnings by rendering the zone-explicit text first).
- Relative times need refreshing (every 30–60 s) and an absolute `title` tooltip.
- `Intl.DurationFormat` ("1 hr 30 min") is newly available in modern browsers — **check Baseline status** before relying on it.

## Date inputs and pickers

| Need | Use | Notes |
|---|---|---|
| Simple single date in a form (DOB, due date) | `<input type="date">` | Native, accessible, mobile wheels; value is `YYYY-MM-DD` (a PlainDate). Styling is limited; display format follows the browser locale |
| Date + time, one zone | `<input type="datetime-local">` | Value has **no zone** — combine with an explicit zone select on the server |
| Range (check-in/out, report period) | **react-day-picker 10** (`mode="range"`) or **React Aria `DateRangePicker`** | Disable past/blocked days; show nights count |
| Fully accessible, keyboard-first date field with segments | **React Aria Components** `DatePicker` (1.22.x) + `@internationalized/date` (3.12.x) | Locale-aware segments, non-Gregorian calendars, excellent screen-reader support |
| shadcn/ui project | shadcn `Calendar` (wraps react-day-picker) inside a `Popover` | Check which react-day-picker major your shadcn version targets |
| Svelte | Bits UI / Melt UI date pickers (built on `@internationalized/date`) | **check** current versions |
| Time slots for booking | **Buttons, not a picker** | A list of available times is clearer and accessible |

Not run — check before use. React 19, `react-day-picker` 10.x (**check** v10 changes; examples below follow the v9 API, which v10 is believed to keep for these props).

```tsx
"use client";
import { useState } from "react";
import { DayPicker, type DateRange } from "react-day-picker";
import "react-day-picker/style.css";

export function StayPicker({ blocked, onChange }: { blocked: Date[]; onChange: (r: { from: string; to: string } | null) => void }) {
  const [range, setRange] = useState<DateRange | undefined>();
  const today = new Date();

  const toIsoDate = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;  // local calendar date, not UTC

  return (
    <DayPicker
      mode="range"
      selected={range}
      onSelect={(r) => {
        setRange(r);
        onChange(r?.from && r?.to ? { from: toIsoDate(r.from), to: toIsoDate(r.to) } : null);
      }}
      disabled={[{ before: today }, ...blocked]}
      excludeDisabled                 // a range cannot span a blocked day
      min={1} max={14}                // nights
      numberOfMonths={2}
      weekStartsOn={1}
      footer={range?.from && range?.to ? `${range.from.toLocaleDateString()} – ${range.to.toLocaleDateString()}` : "Pick check-in and check-out"}
    />
  );
}
```

**Never** call `date.toISOString().slice(0, 10)` to get a calendar date: it converts to UTC first and returns yesterday for users east… or west of Greenwich, depending on the hour. Build the string from local getters (as above) or use `Temporal.PlainDate`.

## Calendar views (month / week / resource)

| Library | Version (npm 2026-12-01) | Licence | Strengths |
|---|---|---|---|
| **FullCalendar** `@fullcalendar/core` + plugins | 7.1.5 | MIT standard; **premium** plugins (resource timeline, etc.) need a commercial licence | Mature, month/week/day/list, drag-to-reschedule, time zones via plugin, React/Vue/Angular wrappers |
| **Schedule-X** `@schedule-x/react` | 4.1.0 | MIT core; some premium plugins | Modern look, Temporal-based, drag/resize, React/Vue/Svelte/Angular |
| **react-big-calendar** | not checked | MIT | Google-Calendar-like views for React; you supply a localiser |
| **Build your own** | — | — | Agenda/list views are easy and the most accessible; month grids are not |

Always provide an **agenda/list view** as well as the grid: it is what screen-reader and phone users actually use.

## The booking engine (server side)

### Schema

Not run — check before use. Postgres 16–19.

```sql
create extension if not exists btree_gist;   -- lets the exclusion constraint mix = and &&

create table hosts (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  time_zone  text not null check (time_zone <> '')   -- IANA, validated in the app
);

-- Weekly working hours in the HOST's zone (wall-clock, not UTC)
create table availability_rules (
  host_id    uuid not null references hosts(id) on delete cascade,
  weekday    smallint not null check (weekday between 1 and 7),   -- ISO: 1 = Monday
  start_time time not null,
  end_time   time not null check (end_time > start_time)
);

-- One-off overrides: days off, extra hours (local dates in host zone)
create table availability_overrides (
  host_id    uuid not null references hosts(id) on delete cascade,
  on_date    date not null,
  start_time time,            -- null + null = whole day off
  end_time   time
);

create table event_types (
  id               uuid primary key default gen_random_uuid(),
  host_id          uuid not null references hosts(id) on delete cascade,
  slug             text not null,
  duration_min     int  not null check (duration_min between 5 and 480),
  buffer_before    int  not null default 0,
  buffer_after     int  not null default 10,
  min_notice_min   int  not null default 240,     -- no bookings in the next 4 h
  max_days_ahead   int  not null default 60,
  slot_step_min    int  not null default 15,
  unique (host_id, slug)
);

create table bookings (
  id             uuid primary key default gen_random_uuid(),
  host_id        uuid not null references hosts(id),
  event_type_id  uuid not null references event_types(id),
  status         text not null check (status in ('held','confirmed','canceled')),
  during         tstzrange not null,              -- [start, end) incl. buffers
  starts_at      timestamptz not null,
  ends_at        timestamptz not null,
  guest_name     text not null,
  guest_email    text not null,
  guest_tz       text not null,                   -- for emails and reminders
  hold_expires   timestamptz,
  ics_uid        text not null unique,
  sequence       int  not null default 0,         -- bump on reschedule/cancel (RFC 5545)
  created_at     timestamptz not null default now(),
  -- The guarantee: no two live bookings for one host overlap. Canceled rows are ignored.
  exclude using gist (host_id with =, during with &&) where (status in ('held','confirmed'))
);
create index bookings_host_time on bookings using gist (host_id, during);
```

The exclusion constraint makes double booking **impossible** even if two guests click the same slot in the same millisecond: the second insert fails with SQLSTATE `23P01` (exclusion_violation), which the API turns into "That time was just taken — pick another".

### Slot generation (DST-safe)

Not run — check before use. TypeScript with Temporal (native or `temporal-polyfill`).

```ts
// server/slots.ts
type Rule = { weekday: number; start: string; end: string };                 // "09:00", "17:00"
type Override = { date: string; start: string | null; end: string | null };  // "2026-12-24"
type Busy = { start: number; end: number };                                  // epoch ms, includes buffers
type EventType = { durationMin: number; bufferBefore: number; bufferAfter: number; minNoticeMin: number; maxDaysAhead: number; stepMin: number };

export function generateSlots(opts: {
  hostZone: string; rules: Rule[]; overrides: Override[]; busy: Busy[]; type: EventType;
  fromDate: string; toDate: string;   // local dates in the HOST zone, inclusive
  now?: Temporal.Instant;
}): Array<{ start: string; end: string }> {
  const { hostZone, rules, overrides, busy, type } = opts;
  const now = opts.now ?? Temporal.Now.instant();
  const earliest = now.add({ minutes: type.minNoticeMin });
  const latest = now.add({ hours: 24 * type.maxDaysAhead });
  const out: Array<{ start: string; end: string }> = [];
  const busySorted = [...busy].sort((a, b) => a.start - b.start);
  const overlaps = (s: number, e: number) => busySorted.some((b) => b.start < e && s < b.end);

  for (let day = Temporal.PlainDate.from(opts.fromDate);
       Temporal.PlainDate.compare(day, Temporal.PlainDate.from(opts.toDate)) <= 0;
       day = day.add({ days: 1 })) {

    const ov = overrides.find((o) => o.date === day.toString());
    const windows: Array<[string, string]> = ov
      ? (ov.start && ov.end ? [ [ov.start, ov.end] ] : [])                   // override: custom hours or day off
      : rules.filter((r) => r.weekday === day.dayOfWeek).map((r) => [r.start, r.end] as [string, string]);

    for (const [ws, we] of windows) {
      // Wall-clock → instant in the HOST zone. "compatible" picks the later time in a spring-forward gap
      // and the earlier one in a fall-back overlap.
      const windowStart = day.toZonedDateTime({ timeZone: hostZone, plainTime: Temporal.PlainTime.from(ws) });
      const windowEnd = day.toZonedDateTime({ timeZone: hostZone, plainTime: Temporal.PlainTime.from(we) });

      for (let s = windowStart; ; s = s.add({ minutes: type.stepMin })) {
        const e = s.add({ minutes: type.durationMin });
        if (Temporal.ZonedDateTime.compare(e, windowEnd) > 0) break;
        const sInst = s.toInstant(), eInst = e.toInstant();
        if (Temporal.Instant.compare(sInst, earliest) < 0 || Temporal.Instant.compare(sInst, latest) > 0) continue;
        const blockStart = sInst.subtract({ minutes: type.bufferBefore }).epochMilliseconds;
        const blockEnd = eInst.add({ minutes: type.bufferAfter }).epochMilliseconds;
        if (overlaps(blockStart, blockEnd)) continue;
        out.push({ start: sInst.toString(), end: eInst.toString() });       // ISO instants ("...Z")
      }
    }
  }
  return out;
}
```

Why this is DST-safe: the loop walks **calendar days** (`PlainDate.add({days:1})`) and converts each day's wall-clock window into instants in the host's zone. Adding 24 hours to an instant instead would drift by an hour on DST days. Use **exact minutes** (`ZonedDateTime.add({minutes})`) within a day so a 30-minute meeting is always 30 real minutes.

Busy intervals = confirmed + unexpired held bookings (with their buffers) + external calendar busy times (Google/Microsoft free/busy APIs, synced by a job) — fetch them for `[fromDate, toDate]` in one query using `during && tstzrange($1, $2)`.

### Booking with a hold

Not run — check before use. Hono 4 + `postgres` driver + Zod 4.

```ts
// server/book.ts
import { Hono } from "hono";
import { z } from "zod";
import postgres from "postgres";
import { randomUUID } from "node:crypto";

const sql = postgres(process.env.DATABASE_URL!);
export const book = new Hono();

const Body = z.object({
  eventTypeId: z.uuid(),
  start: z.iso.datetime({ offset: true }),      // instant from the slots API
  guestName: z.string().trim().min(1).max(120),
  guestEmail: z.email(),
  guestTz: z.string().refine((tz) => { try { new Intl.DateTimeFormat("en", { timeZone: tz }); return true; } catch { return false; } }, "bad zone"),
});

book.post("/bookings", async (c) => {
  const b = Body.parse(await c.req.json());
  const [et] = await sql`select * from event_types where id = ${b.eventTypeId}`;
  if (!et) return c.json({ error: "not_found" }, 404);

  const start = Temporal.Instant.from(b.start);
  const end = start.add({ minutes: et.duration_min });
  // Re-check the slot is valid NOW (rules, notice, horizon) by regenerating slots for that day — never trust the client.
  if (!(await isOfferedSlot(et, start))) return c.json({ error: "slot_unavailable" }, 409);

  const blockStart = start.subtract({ minutes: et.buffer_before }).toString();
  const blockEnd = end.add({ minutes: et.buffer_after }).toString();
  try {
    const [row] = await sql`
      insert into bookings (host_id, event_type_id, status, during, starts_at, ends_at,
                            guest_name, guest_email, guest_tz, hold_expires, ics_uid)
      values (${et.host_id}, ${et.id}, 'held', tstzrange(${blockStart}, ${blockEnd}, '[)'),
              ${start.toString()}, ${end.toString()}, ${b.guestName}, ${b.guestEmail}, ${b.guestTz},
              now() + interval '10 minutes', ${randomUUID() + "@booking.example.com"})
      returning id, hold_expires`;
    return c.json(row, 201);     // next: payment or email confirmation flips status to 'confirmed'
  } catch (e: any) {
    if (e.code === "23P01") return c.json({ error: "slot_taken" }, 409);
    throw e;
  }
});

declare function isOfferedSlot(et: unknown, start: Temporal.Instant): Promise<boolean>;
```

- A **job** deletes or cancels holds whose `hold_expires < now()` every minute (and the slots query ignores expired holds), so abandoned checkouts free the time. See [[Background Jobs and Queues]].
- Paid bookings: create the hold, start checkout, confirm in the payment webhook — [[Webhooks Receiving and Sending Reliably]].
- Reschedule = update `during`/`starts_at`/`ends_at`, bump `sequence`, re-send the .ics with the same `UID`.

## .ics files and add-to-calendar links

Not run — check before use. RFC 5545; CRLF line endings, lines folded at 75 octets.

```ts
// server/ics.ts
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const utc = (iso: string) => iso.replace(/[-:]/g, "").replace(/\.\d+/, "");          // 2026-02-07T09:00:00Z -> 20260207T090000Z

function fold(line: string): string {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const parts: string[] = []; let cur = "";
  for (const ch of line) {                                   // fold on characters, never split a UTF-8 sequence
    if (new TextEncoder().encode(cur + ch).length > (parts.length ? 74 : 75)) { parts.push(cur); cur = ""; }
    cur += ch;
  }
  parts.push(cur);
  return parts.join("\r\n ");
}

export function bookingIcs(b: {
  uid: string; sequence: number; start: string; end: string; title: string; description: string;
  location: string; organizerEmail: string; attendeeEmail: string; method: "REQUEST" | "CANCEL";
}): string {
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Example Booking//EN", "CALSCALE:GREGORIAN", `METHOD:${b.method}`,
    "BEGIN:VEVENT",
    `UID:${b.uid}`, `SEQUENCE:${b.sequence}`, `DTSTAMP:${utc(new Date().toISOString())}`,
    `DTSTART:${utc(b.start)}`, `DTEND:${utc(b.end)}`,
    `SUMMARY:${esc(b.title)}`, `DESCRIPTION:${esc(b.description)}`, `LOCATION:${esc(b.location)}`,
    `ORGANIZER:mailto:${b.organizerEmail}`,
    `ATTENDEE;ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE:mailto:${b.attendeeEmail}`,
    `STATUS:${b.method === "CANCEL" ? "CANCELLED" : "CONFIRMED"}`,
    "BEGIN:VALARM", "TRIGGER:-PT15M", "ACTION:DISPLAY", "DESCRIPTION:Reminder", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}

export function googleCalendarLink(title: string, startIso: string, endIso: string, details: string, location: string) {
  const u = new URL("https://calendar.google.com/calendar/render");
  u.searchParams.set("action", "TEMPLATE");
  u.searchParams.set("text", title);
  u.searchParams.set("dates", `${utc(startIso)}/${utc(endIso)}`);
  u.searchParams.set("details", details);
  u.searchParams.set("location", location);
  return u.toString();
}
```

- Attach as `text/calendar; method=REQUEST; charset=UTF-8` (filename `invite.ics`) — see [[Transactional Email for Apps]].
- One-off instants in UTC (`Z`) are simplest and correct. **Recurring** events must use `DTSTART;TZID=Europe/London:20260209T090000` plus `RRULE:FREQ=WEEKLY;BYDAY=MO` and a `VTIMEZONE` block (or rely on clients knowing IANA IDs — most do, but strict validators want `VTIMEZONE`).
- Cancellations: same `UID`, higher `SEQUENCE`, `METHOD:CANCEL`, `STATUS:CANCELLED`.
- Outlook web and Office 365 deeplinks exist (`outlook.live.com/calendar/0/deeplink/compose?...`) — **check** current parameters; the .ics works everywhere.

## Recurring events

| Approach | When |
|---|---|
| Store **rule + zone + wall time** (`RRULE`, `DTSTART` local, `TZID`), expand on read for the visible window | Calendars, office hours, game nights |
| Materialise instances for the next N weeks in a table (job extends the horizon) | You need per-instance edits, attendance, reminders and SQL queries |
| Exceptions | `EXDATE` (skip) and per-instance overrides keyed by `(series_id, original_start)` |

Libraries: `rrule` (JS) — **check** maintenance status and Temporal support; `rrule-temporal` and Schedule-X's recurrence plugin are alternatives (**unverified**). Always expand in the **series' zone**, not UTC, or "09:00 every Monday" becomes 08:00 or 10:00 after the clocks change.

## Reminders
- Schedule reminders as jobs at `starts_at - 24h` and `starts_at - 1h` (instants). Store the job ids on the booking; cancel/reschedule them on changes.
- Render reminder text in the **recipient's** zone (`guest_tz`), with the zone name.
- Quiet hours and channel preferences: [[Notification System Backend - Inbox, Preferences and Fan-out]].
- Discord: post `<t:1770454800:F>` (full date/time) or `<t:…:R>` (relative) — Discord renders it in each viewer's local zone automatically. See [[Discord Bot UX - Commands, Components V2, Modals and Embeds]].

## Testing time

| Test | How |
|---|---|
| DST spring forward and fall back | Generate slots for `Europe/London` on 2026-03-29 and 2026-10-25, `America/New_York` on 2026-03-08 and 2026-11-01 — assert counts and that no slot starts in the missing hour |
| Zones with odd offsets | `Asia/Kolkata` (+05:30), `Asia/Kathmandu` (+05:45), `Australia/Lord_Howe` (30-minute DST) |
| Date line | `Pacific/Kiritimati` (+14) vs `Pacific/Pago_Pago` (−11): same instant, different dates |
| Fake "now" | Pass `now` into functions (as `generateSlots` does); Vitest `vi.useFakeTimers()` + `vi.setSystemTime()` for UI |
| Browser zone | Playwright `test.use({ timezoneId: "America/Los_Angeles", locale: "en-US" })` |
| Server zone | Run CI with `TZ=Pacific/Auckland` to catch code that accidentally uses server local time |
| Concurrency | Fire two bookings for the same slot in parallel; assert one 201 and one 409 |

Exact DST transition dates above follow current rules — **check** them against the tz database if a test fails. More testing patterns: [[Solo Developer Testing Strategy]].

## What great looks like
- [ ] Each field's kind of time is decided: instant (`timestamptz`), local date (`date`), wall time + IANA zone, or duration.
- [ ] No abbreviations or fixed offsets stored as zones; zones validated with `Intl.DateTimeFormat`.
- [ ] All formatting via cached `Intl` formatters with explicit `timeZone`; zone names shown when not the viewer's zone.
- [ ] Temporal used with a polyfill for iOS Safari, or date-fns + `@date-fns/tz` consistently — never hand-rolled offset maths.
- [ ] Calendar dates never derived from `toISOString()`.
- [ ] Pickers are keyboard and screen-reader accessible; time slots are buttons in a list.
- [ ] Slots computed on the server in the host zone, day by day; booking re-validated on submit.
- [ ] Postgres exclusion constraint prevents overlaps; 23P01 mapped to a friendly 409.
- [ ] Holds expire; payment/email confirms; reschedule bumps `SEQUENCE`; .ics with stable `UID`.
- [ ] Reminders scheduled as jobs and re-scheduled on change; text in the recipient's zone.
- [ ] DST, odd-offset and date-line tests; CI runs with a non-UTC `TZ`.

## Worked example: booking page for a coaching and tutoring SaaS

A SaaS lets tutors publish a booking page; students in any country book 30- or 60-minute lessons, some paid.

1. **Tutor setup**: time zone picked from a searchable IANA list (default from the browser), weekly hours per weekday, days off as overrides, buffers and minimum notice per lesson type.
2. **Public page** (Next.js 16): Server Component loads tutor + lesson types. A client island shows a month calendar (react-day-picker, days with no slots disabled) and, after choosing a day, a list of slot buttons **in the student's zone**, with a "Times shown in Europe/Berlin · change" link.
3. **Slots API**: `/api/slots?type=…&from=2026-12-01&to=2026-12-31` → `generateSlots` in the tutor zone, minus busy times (bookings + Google Calendar free/busy synced every 5 minutes by a job). Cached 30 s per tutor.
4. **Book**: POST creates a `held` booking (exclusion constraint), redirects paid lessons to checkout; webhook confirms. Free lessons confirm via email link.
5. **Emails**: confirmation with .ics (`METHOD:REQUEST`), Google link, reschedule and cancel links (signed tokens). Times in the student's zone in their email, the tutor's zone in theirs.
6. **Reminders**: 24 h and 1 h jobs; cancelled on reschedule.
7. **Tests**: DST week in the tutor's zone and the student's zone being on different DST schedules (UK and US change on different dates in March and October/November).
8. **Embeds**: tutors can put the booking page on their own site with an inline iframe — [[Embeddable Widgets and Script Snippets for Other Websites]].

## Worked example 2: game-night scheduler for a Discord community

A Discord bot with a web dashboard lets organisers schedule weekly raids and tournaments; members span the UK, the US and Australia.

1. **Data**: `series (guild_id, title, local_time '20:00', zone 'America/New_York', rrule 'FREQ=WEEKLY;BYDAY=FR')`; a job materialises the next 8 weeks of `occurrences (series_id, starts_at timestamptz)` and extends weekly.
2. **Dashboard**: organiser picks zone, weekday and time; preview shows the next 4 occurrences in **three zones side by side** (organiser, UTC, viewer) so DST surprises are visible.
3. **Discord posts**: the bot posts "Raid night <t:1770944400:F> (<t:1770944400:R>)" — every member sees their own local time. RSVP buttons write to `rsvps`.
4. **DST**: because instances are generated from wall time in `America/New_York`, the raid stays at 20:00 New York time; members in London see it move by an hour for a few weeks in March and October/November when the US and UK change on different dates. The dashboard warns organisers about those weeks.
5. **Reminders**: jobs 1 hour before each occurrence ping the RSVP'd members; quiet hours respected per member's stored zone.
6. **Calendar subscription**: a per-guild ICS feed URL (`/guilds/:id/calendar.ics?token=…`) with `RRULE` + `TZID` so members can subscribe in Google/Apple calendars; token is revocable and unguessable.

Bot architecture: [[Discord Bot Architecture and Scaling]].

## Common AI mistakes

| Mistake | Why it is wrong | Fix |
|---|---|---|
| `new Date("2026-12-25")` for a birthday | Parsed as UTC midnight → previous day in the Americas | Keep as string / `PlainDate`; Postgres `date` |
| `toISOString().slice(0,10)` for "today" | UTC date, wrong for half the world part of the day | Local getters or `Temporal.Now.plainDateISO(zone)` |
| Storing `"EST"` or `"+05:00"` as a user's zone | Ambiguous; ignores DST | IANA zone names |
| Adding `24 * 60 * 60 * 1000` to move a day | Wrong on DST days | Calendar arithmetic (`PlainDate.add({days:1})`, date-fns `addDays` with `TZDate`) |
| Converting recurring local times to UTC once | Drifts by an hour after DST | Store wall time + zone + rule; expand per occurrence |
| Generating slots in the browser | Client clock and zone can be wrong; anyone can book anything | Server computes and re-validates slots |
| Preventing double bookings with a `select` then `insert` | Race condition | Exclusion constraint (or a unique slot table) |
| Formatting with `toLocaleString()` without `timeZone` | Uses the server's zone during SSR | Explicit `timeZone` everywhere |
| Using Moment.js in new code | Maintenance mode, large, mutable | Temporal or date-fns 4 |
| Assuming Temporal exists on all browsers | iOS Safari lacks it (2026-12-01) | Feature-detect and polyfill |
| .ics with LF line endings and no `UID`/`DTSTAMP` | Some clients reject or duplicate events | CRLF, folded lines, stable `UID`, `DTSTAMP`, `SEQUENCE` |
| Custom date-picker `div`s with click handlers only | Not keyboard or screen-reader accessible | react-day-picker / React Aria, or native inputs |

## FAQ

**Should the database or the app server run in UTC?** Both. Set `TZ=UTC` on servers and `timezone = 'UTC'` in Postgres; convert only at the edges (UI, emails).

**How do I know the user's zone?** `Intl.DateTimeFormat().resolvedOptions().timeZone` in the browser; save it on the profile (editable) so emails and jobs can use it. Do not use IP geolocation for zones.

**What about `datetime-local` inputs?** The value is a wall time with no zone. Send it with an explicit zone (`{ local: "2026-02-07T09:00", zone: "Europe/London" }`) and convert on the server with Temporal.

**Is `timestamp without time zone` ever right?** Rarely: for wall-clock values that are not instants (a recurring local time can also use `time`). For anything that happened or will happen once, use `timestamptz`.

**How do I show "Open now"?** Convert `now` to the venue's zone, compare against its hours for that weekday (and overrides), and handle hours past midnight (Fri 18:00 – Sat 02:00) by splitting into two windows.

**Week starts Monday or Sunday?** Depends on locale. `new Intl.Locale(locale).getWeekInfo?.()` (or `.weekInfo`) gives `firstDay` where supported — **check** support; otherwise configure per locale.

### More FAQ

**Leap seconds?** Ignore them; JavaScript and Postgres timestamps do.

**How far ahead can I trust zone rules?** Governments change DST rules with weeks of notice. Keep the tz database updated (browsers and Node update with releases; Postgres uses the system or bundled tzdata) and store wall time + zone for future local events so a rule change is applied automatically.

**Booking across multiple hosts (round-robin)?** Compute slots per host, union them, assign at booking time to the least-loaded available host inside the same transaction; the exclusion constraint still protects each host.

## Pitfalls
- **"Midnight" doesn't exist** on some DST days in some zones (e.g. historical changes at 00:00); prefer `startOfDay` APIs over constructing `T00:00`.
- **Hydration mismatches**: server renders UTC, client renders local → React warnings and flicker. Render zone-explicit text on the server, or defer to the client.
- **Caching slot responses too long**: a slot taken 10 seconds ago still shows; keep TTL short and handle 409 gracefully.
- **Recurring events with `UNTIL` in local time**: RFC 5545 requires `UNTIL` in UTC when `DTSTART` has a `TZID` — **check** your library's output.
- **Calendar sync loops** with external calendars: tag your own events (e.g. an `X-` property or extended property) and skip them when importing busy times.
- **Email clients rendering .ics** differently: always include the plain-text time with zone in the email body too.
- **Daylight-saving gaps** in rules: a 02:30 slot on a spring-forward day does not exist — `compatible` disambiguation moves it; decide whether to skip instead (`disambiguation: "reject"` and catch).

## Unverified / changes fast
- Temporal support: Chrome/Edge 144, Firefox 139, desktop Safari 27.3, iOS Safari not supported (caniuse, 2026-12-01; global ~72 %). Safari data changes with each release — **check** caniuse.com/temporal.
- `temporal-polyfill` 1.0.9, `@js-temporal/polyfill` 0.5.1, `date-fns` 4.4.0, `@date-fns/tz` 1.5.0, `react-day-picker` 10.0.2, `react-aria-components` 1.22.1, `@internationalized/date` 3.12.4, `@fullcalendar/core` 7.1.5, `@schedule-x/react` 4.1.0 (npm, 2026-12-01).
- react-day-picker 10 API differences from v9 — **not reviewed**; the example uses v9-era props.
- FullCalendar premium plugin licensing and Schedule-X premium features — **check** vendor sites.
- `Intl.DurationFormat` and `Intl.Locale.prototype.getWeekInfo` browser support — **check** Baseline.
- Outlook deeplink parameters and Google Calendar template URL parameters — stable for years but undocumented in places; **check**.
- DST transition dates in the test table — computed from current rules; **check** against tzdb.

## Real-world references
- **Cal.com** (open source scheduling): availability schedules per zone, overrides, buffers, round-robin; a good codebase to study (check its licence before copying code).
- **Calendly**: shows slots in the invitee's zone with a zone switcher — the UX baseline users expect.
- **Google Calendar and Apple Calendar** event storage: wall time + TZID for recurring events.
- **Discord timestamps** (`<t:unix:style>`): server sends instants; clients localise — the simplest correct pattern.
- **TC39 Temporal proposal** docs and cookbook: real examples of zone-aware arithmetic.

## Sources
- caniuse.com/temporal and web-features explorer — browser support, fetched 2026-12-01.
- InfoQ (2026-02) on Chrome 144 shipping Temporal; MDN Temporal reference — 2026.
- npm registry (`npm view`) for all package versions — 2026-12-01.
- RFC 5545 (iCalendar): `UID`, `DTSTAMP`, `SEQUENCE`, line folding at 75 octets, CRLF, `METHOD` — stable.
- PostgreSQL docs: range types, exclusion constraints, `btree_gist`, SQLSTATE 23P01 — stable.
- ECMA-402 (Intl): `DateTimeFormat.formatRange`, `RelativeTimeFormat` — stable.
- IANA Time Zone Database — authoritative zone names and rules.

## Related
- [[Web Development MOC]] · [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] · [[Internationalisation for Websites and Web Apps]] · [[Forms and Validation with React Hook Form and Zod]]
- [[Web Accessibility WCAG 2.2 AA]] · [[Data Fetching and State on the Web]] · [[Data Tables, Filters and Dashboards in React]]
- [[Background Jobs and Queues]] · [[Notification System Backend - Inbox, Preferences and Fan-out]] · [[Transactional Email for Apps]] · [[Webhooks Receiving and Sending Reliably]]
- [[Schema Design Indexes and Migrations]] · [[Databases SQL Engines and NoSQL]] · [[Payments Backend Deep Dive - Stripe Paddle and Polar]]
- [[Discord Bot Architecture and Scaling]] · [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] · [[Embeddable Widgets and Script Snippets for Other Websites]] · [[Maps and Location on the Web with MapLibre and Leaflet]]
