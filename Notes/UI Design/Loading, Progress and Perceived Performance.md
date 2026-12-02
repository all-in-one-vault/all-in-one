---
created: 2026-12-01
updated: 2026-12-01
tags: [ui, loading, progress, skeleton, spinner, optimistic-ui, perceived-performance, accessibility]
source: claude-chat
cssclasses: [sec-uidesign]
type: guide
summary: "How to design waiting: which loading pattern to use by expected duration (none, inline spinner, skeleton, progress bar, background job), timing thresholds and anti-flicker rules, optimistic updates with rollback, progress that never lies, cancel and retry, screen-reader announcements, and copy-paste code for React 19/Tailwind, View Transitions, WinUI/WPF, SwiftUI, Compose, Roblox loading screens and Discord deferred replies."
use-when: ["deciding between a spinner, skeleton screen, progress bar or optimistic update", "a screen feels slow even though the backend is fast enough", "building a loading screen for a game or Roblox experience", "showing progress for uploads, exports, installs or long jobs", "making loading states accessible to screen readers", "replying to a slow Discord slash command"]
stack: [html, css, tailwind, react, winui, wpf, xaml, csharp, swiftui, kotlin, compose, luau, roblox, discord-js]
level: intermediate
verified: 2026-12-01
---

# Loading, Progress and Perceived Performance

Users do not experience milliseconds; they experience **waiting**. Two apps with identical back-end speed can feel fast and slow depending on what the UI does in the gap: whether it acknowledges the action instantly, shows the shape of what is coming, keeps the user's place, tells the truth about progress, and lets them leave. This note is a design system for waiting. Measuring and reducing real latency is in [[Web Performance and Core Web Vitals]], [[Performance and Startup Time for Desktop Apps]] and [[Performance Budgets and Measurement Recipes]]; the "something happened" messages after the wait are in [[Notifications, Toasts and Alerts - Designing a Feedback System]].

> [!summary] TL;DR
> - **Pick the pattern by expected wait:** < 100 ms → nothing (just do it); 100 ms–1 s → **acknowledge** (pressed state, inline spinner in the button, no layout change); 1–3 s → **skeleton** of the real layout (content) or inline spinner (actions); 3–10 s → **determinate progress** with a label; > 10 s → **background job** with progress, a cancel button, and a notification when done.
> - **Anti-flicker rule:** don't show a loader before ~300 ms, and once shown keep it at least ~500 ms. Fast responses then show no loader at all and slow ones don't flash.
> - **Optimistic UI** for small, likely-to-succeed actions (like, rename, reorder, toggle): update immediately, send in the background, roll back with an explanation if it fails. Never for payments, deletes without undo, or anything irreversible.
> - **Progress must never lie or go backwards.** Use determinate bars when you can measure (bytes, items, steps); otherwise indeterminate plus a stage label ("Compressing… 2 of 3"). Avoid fake bars that stall at 99 %.
> - **Keep the user's place:** reserve space (no layout shift), keep old content visible while refreshing (stale-while-revalidate), and never blank a whole page to reload one panel.
> - **Accessibility:** `aria-busy="true"` on the region being replaced, a polite live region that announces start and completion (not every percent), `role="progressbar"` with `aria-valuenow`, and no animation for users who ask for reduced motion.

## Use this note when
- A screen, button, upload, export, installer or game load needs a waiting state.
- Something "feels slow" and you need to decide whether to fix latency, perception, or both.
- You are choosing between spinner, skeleton, progress bar and optimistic update.
- Read instead: [[Web Performance and Core Web Vitals]] to make the page actually faster (LCP, INP, CLS); [[Illustration and Empty-State Art Direction]] for empty, error and offline full-page states; [[Motion and Micro-interactions]] for animation timing in general; [[Offline-first and Sync]] for apps that should work without waiting at all; [[Component State Matrix]] for the loading state of every component.

## 1. The time thresholds

These are long-standing human-factors numbers (Miller 1968; Card, Moran & Newell; popularised by Nielsen). Treat them as design targets, not laws.

| Wait | What the user perceives | UI response |
|---|---|---|
| < 100 ms | Instant; cause and effect feel connected | Show the result. No loader. Pressed state only |
| 100–300 ms | A slight delay; still "the system reacting" | Pressed/active state; optionally change the control's label ("Saving…") |
| 300 ms–1 s | Flow is kept, but delay is noticed | Inline indicator in place (button spinner, row shimmer). No page-level loader |
| 1–3 s | Attention starts to wander | Skeleton for content; spinner in the triggering control for actions |
| 3–10 s | Users want to know *how long* | Determinate progress with label and, if possible, remaining time |
| > 10 s | Users switch tasks | Background job: progress somewhere persistent (toast, tray, taskbar, job list), cancel, notify when done |

The **Doherty threshold** (≈400 ms, from a 1982 IBM paper) is the classic claim that productivity rises sharply when the system responds faster than the user can think; see [[Laws of UX]]. Interaction to Next Paint (INP) — Google's responsiveness metric — calls ≤ 200 ms "good", which is the web's practical target for showing *some* visual response to every tap or keypress.

### Anti-flicker timing

```
action ──► 0 ms: pressed state
           │
           ├─ result before 300 ms ─► show result, no loader ever appears
           │
           └─ 300 ms: show loader ──► keep at least 500 ms ──► show result
```

Why: a spinner that appears for 80 ms reads as a glitch; a skeleton that flashes and is replaced 50 ms later is worse than nothing. Both numbers are conventions (React's old Suspense guidance and many design systems use similar values); tune per product.

## 2. The patterns

| Pattern | Use for | Don't use for | Notes |
|---|---|---|---|
| **Pressed / busy control** | Any button action | — | Button keeps its width; label changes ("Save" → "Saving…"); spinner replaces the icon, not the text; disable repeat clicks but keep focus |
| **Inline spinner** | Small regions (a row, a card, a field validating) | Whole pages | 16–20 px, placed where the result will appear |
| **Skeleton screen** | Content with a known layout (lists, cards, profiles, dashboards) | Unknown layouts; very fast loads; actions | Mirrors the final layout exactly (same sizes) so nothing jumps; neutral blocks, optional slow shimmer |
| **Placeholder / blur-up** | Images and media | — | Reserve aspect ratio; dominant-colour or blurhash/thumbhash placeholder; fade in ≤ 200 ms |
| **Stale-while-revalidate** | Refreshing data the user has seen before | First load | Keep old content, show a small "Updating…" indicator; swap when ready |
| **Determinate progress bar** | Uploads, downloads, exports, installs, multi-step jobs | Unknown durations | Label + percent or "12 of 40 files"; remaining time only if stable |
| **Indeterminate progress** | Unknown duration, but the user must wait in place | Waits > 10 s without stage info | Pair with a stage label that changes ("Connecting…", "Reading files…") |
| **Step list** | Multi-stage jobs (install, deploy, migration) | Single-step work | Each step: pending ○ / running spinner / done ✓ / failed ✕ with detail |
| **Optimistic update** | Like, follow, rename, reorder, toggle, send message | Payments, irreversible actions, server-validated values (stock, price) | Roll back with an inline error + retry |
| **Background job** | Anything > 10 s | Things the user must see finish before continuing | Job list or tray/taskbar progress, cancel, completion notification |
| **Full-screen loader** | App/game boot, first-time data download | In-app navigation | Show brand + progress + tips; never > 10 s without progress; allow cancel/offline mode where possible |

### Decision guide

1. Can it be instant? Prefetch on hover/focus, cache, precompute, start work earlier (e.g. upload on file pick, not on submit). If yes → no loader.
2. Is the result small and very likely to succeed? → **optimistic update**.
3. Is it content with a predictable layout? → **skeleton** (first load) or **stale-while-revalidate** (refresh).
4. Is it an action? → **busy control**, then the result in place.
5. Will it take > 3 s? → **determinate progress** if measurable, else indeterminate + stage labels.
6. Will it take > 10 s? → **background job** with cancel and notification.

## 3. Skeleton screens done right

- **Same geometry as the final UI.** Text lines at the real line height (e.g. 12 px bar in a 20 px line box), avatars as circles of the real size, images at their real aspect ratio. A skeleton that does not match causes a layout shift when content arrives (CLS).
- **Neutral and quiet.** Light theme: `#E5E7EB`-ish blocks on `#FFFFFF`; dark: `#27272A` on `#18181B`. Contrast low but visible (blocks are decorative; WCAG 1.4.11 does not require 3:1 for them, but users must still see something is there).
- **Shimmer optional and slow:** a 1.2–1.8 s linear sweep, or a gentle 1.5–2 s opacity pulse; **off** under `prefers-reduced-motion: reduce` (show static blocks).
- **Show what you already know.** Render the page title, filters, tabs and any cached data immediately; skeleton only the unknown parts.
- **Limit the count.** 3–8 skeleton rows/cards are enough; don't fill a 100-row table with skeletons.
- **Text-first loading:** where possible stream the text and show images later (blur-up), rather than holding everything behind one skeleton.
- **Not for actions.** A skeleton after pressing "Save" makes no sense; use the busy control.

## 4. Progress that tells the truth

| Rule | Why | How |
|---|---|---|
| Never go backwards | Destroys trust | Clamp to the max value seen; if work grows, change the label ("Found 40 more files") rather than the bar |
| Measure real units | Bytes, items, steps are honest | Weighted steps when phases differ (download 70 %, unpack 20 %, verify 10 %) |
| Label with the unit | "73 %" alone is abstract | "Uploading 3 of 5 · 18.2 MB of 25 MB" |
| Time remaining only when stable | Jumping ETAs are worse than none | Smooth over 5–10 s (EMA); show "About 2 min left"; hide if variance is high |
| Avoid the 99 % stall | The last step is often the slowest | Give finalisation its own labelled step ("Finalising…") |
| Speed up the end, not the start | Research on progress-bar perception (Harrison et al., 2007/2010) found accelerating progress feels faster | Front-load slower phases where you control the order; don't fake it |
| Cancel is always possible for long work | Users must regain control | Cancel button + confirm only if work is lost; clean up partial output |
| Keep it visible when the user leaves | Background work disappears otherwise | Taskbar progress (Windows), Dock badge (macOS), notification progress (Android), job list (web) |

### Errors during waiting
- Distinguish **slow** from **failed**: after a timeout threshold, say so ("This is taking longer than usual") and offer Retry / Keep waiting.
- Partial success is a real state: "Uploaded 4 of 5 — 1 failed (too large). Retry failed".
- Network loss mid-job: pause and resume automatically if possible; say "Paused — offline".

## 5. Optimistic UI

Optimistic updates make apps feel instant by assuming success.

**Good candidates:** toggles (like, star, follow), renames, reorders (drag and drop), marking read, sending chat messages (show as "sending" with a faint state), adding to a list.

**Bad candidates:** payments and purchases, anything with scarce inventory, permission changes, destructive actions without undo, values the server computes (prices, totals, rankings).

**Rules:**
1. Update the UI immediately, including counts.
2. Mark the item as pending if the difference matters (a chat message at 60 % opacity with a clock icon).
3. On failure: roll back **visibly** (animate back), show an inline or toast error with Retry, keep the user's input (never lose typed text).
4. Reconcile with the server response (server IDs, timestamps, conflict resolution).
5. Queue offline actions and replay them ([[Offline-first and Sync]]).

## 6. Accessibility of loading states

| Need | Implementation |
|---|---|
| Screen readers know a region is loading | `aria-busy="true"` on the container while content is replaced; set to `false` when done |
| Announce start and finish, not every tick | One polite live region (`role="status"`) created at page load: "Loading results…" then "24 results loaded" |
| Progress bars are readable | Native `<progress>` or `role="progressbar"` with `aria-valuenow/min/max` and `aria-valuetext="18 of 25 megabytes"`; announce at most every 10–25 % |
| Busy buttons stay usable | Keep focus on the button; use `aria-disabled="true"` (not `disabled`, which drops focus) and ignore repeat clicks |
| Motion sensitivity | Stop shimmer and spinning under `prefers-reduced-motion`; replace spinners with static "Loading…" text or a slow pulse |
| Time limits | Don't auto-cancel or auto-redirect after loading without warning (WCAG 2.2.1) |
| Focus after load | Don't steal focus when content arrives; on navigation, move focus to the new page heading |

## 7. Platform equivalents

| Platform | Indeterminate | Determinate | Skeleton | Background progress |
|---|---|---|---|---|
| Web | CSS spinner, `<progress>` without value | `<progress value max>` | Custom blocks; React Suspense fallbacks | Job list, toast with progress, Badging API (PWA) |
| WinUI 3 | `ProgressRing IsIndeterminate="True"` | `ProgressBar Value`/`ProgressRing Value` | Community/custom shimmer (**unverified** current toolkit control) | Taskbar progress (`ITaskbarList3` / WPF `TaskbarItemInfo`) |
| WPF | `ProgressBar IsIndeterminate` | `ProgressBar Value` | Custom | `TaskbarItemInfo.ProgressState/ProgressValue` |
| SwiftUI | `ProgressView()` | `ProgressView(value:total:)` | `.redacted(reason: .placeholder)` | Live Activities (iOS), Dock badge/progress (macOS) |
| Compose | `CircularProgressIndicator()` | `LinearProgressIndicator(progress = { p })` | Custom shimmer / placeholder modifier | Foreground service notification with progress |
| Roblox | Custom rotating `ImageLabel` | Custom bar with `ContentProvider:PreloadAsync` callback | Custom frames | Custom HUD bar |
| Discord bots | "Bot is thinking…" via `deferReply()` | Edit the reply with a text/emoji bar | — | Follow-up messages |

## 8. Code

### React 19 + Tailwind v4: anti-flicker loader, skeleton and optimistic toggle

Not run — check before use. Versions on npm 2026-12-01: `react` 19.3.1.

```tsx
// useDelayedFlag.ts — show only after `delay`, keep for at least `minShow`
import { useEffect, useRef, useState } from "react";

export function useDelayedFlag(active: boolean, delay = 300, minShow = 500) {
  const [visible, setVisible] = useState(false);
  const shownAt = useRef<number | null>(null);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    if (active) {
      t = setTimeout(() => { shownAt.current = Date.now(); setVisible(true); }, delay);
    } else if (shownAt.current !== null) {
      const left = Math.max(0, minShow - (Date.now() - shownAt.current));
      t = setTimeout(() => { shownAt.current = null; setVisible(false); }, left);
    }
    return () => clearTimeout(t);
  }, [active, delay, minShow]);
  return visible;
}
```

```tsx
// Skeleton.tsx — geometry-matched, reduced-motion aware
export function SkeletonLine({ w = "100%", h = 12 }: { w?: string; h?: number }) {
  return <span aria-hidden="true" className="block rounded bg-zinc-200 motion-safe:animate-pulse dark:bg-zinc-800" style={{ width: w, height: h }} />;
}

export function ProjectCardSkeleton() {
  return (
    <div aria-hidden="true" className="flex h-[88px] items-center gap-3 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
      <span className="size-10 shrink-0 rounded-lg bg-zinc-200 motion-safe:animate-pulse dark:bg-zinc-800" />
      <div className="flex-1 space-y-2"><SkeletonLine w="55%" h={14} /><SkeletonLine w="35%" /></div>
    </div>
  );
}

export function ProjectList({ loading, items }: { loading: boolean; items: { id: string; name: string; updated: string }[] }) {
  const showSkeleton = useDelayedFlag(loading);
  return (
    <section aria-labelledby="projects-h" aria-busy={loading}>
      <h2 id="projects-h" className="mb-3 text-lg font-semibold">Projects</h2>
      <p role="status" className="sr-only">{loading ? "Loading projects…" : `${items.length} projects loaded`}</p>
      <div className="grid gap-3">
        {showSkeleton
          ? Array.from({ length: 4 }, (_, i) => <ProjectCardSkeleton key={i} />)
          : items.map(p => (
              <a key={p.id} href={`/p/${p.id}`} className="flex h-[88px] items-center gap-3 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
                <span className="grid size-10 place-items-center rounded-lg bg-indigo-100 font-semibold text-indigo-700">{p.name[0]}</span>
                <span><span className="block font-medium">{p.name}</span><span className="text-sm text-zinc-500">Updated {p.updated}</span></span>
              </a>
            ))}
      </div>
    </section>
  );
}
```

`motion-safe:` is Tailwind's variant for `prefers-reduced-motion: no-preference`, so the pulse disappears for users who ask for less motion. Note the `role="status"` region is always rendered; only its text changes.

```tsx
// StarButton.tsx — optimistic toggle with rollback (React 19 useOptimistic + transition)
import { useOptimistic, useState, useTransition } from "react";

export function StarButton({ id, starred, count }: { id: string; starred: boolean; count: number }) {
  const [state, setState] = useState({ starred, count });
  const [optimistic, setOptimistic] = useOptimistic(state, (s, next: boolean) => ({ starred: next, count: s.count + (next ? 1 : -1) }));
  const [, startTransition] = useTransition();
  const [error, setError] = useState("");

  function toggle() {
    const next = !optimistic.starred;
    setError("");
    startTransition(async () => {
      setOptimistic(next);
      const res = await fetch(`/api/items/${id}/star`, { method: next ? "PUT" : "DELETE" });
      if (res.ok) setState({ starred: next, count: state.count + (next ? 1 : -1) });
      else setError("Couldn't update the star. Try again."); // optimistic value is dropped automatically
    });
  }

  return (
    <span className="inline-flex items-center gap-2">
      <button onClick={toggle} aria-pressed={optimistic.starred}
        className="inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-sm aria-pressed:border-amber-400 aria-pressed:bg-amber-50">
        <span aria-hidden="true">{optimistic.starred ? "★" : "☆"}</span> Star <span className="tabular-nums text-zinc-500">{optimistic.count}</span>
      </button>
      {error && <span role="alert" className="text-sm text-red-700">{error}</span>}
    </span>
  );
}
```

```tsx
// SaveButton.tsx — busy control that keeps its width and focus
export function SaveButton({ busy, onClick }: { busy: boolean; onClick: () => void }) {
  return (
    <button onClick={() => !busy && onClick()} aria-disabled={busy}
      className="relative inline-grid h-10 place-items-center rounded-md bg-indigo-600 px-4 font-medium text-white aria-disabled:cursor-progress aria-disabled:opacity-80">
      <span className={busy ? "invisible" : ""}>Save changes</span>
      {busy && (
        <span className="absolute inset-0 grid place-items-center">
          <span className="inline-flex items-center gap-2">
            <span aria-hidden="true" className="size-4 rounded-full border-2 border-white/40 border-t-white motion-safe:animate-spin" />
            Saving…
          </span>
        </span>
      )}
    </button>
  );
}
```

The hidden-but-present label (`invisible`) keeps the button the same width in both states.

### View Transitions: keep context while content changes

Same-document view transitions are Baseline Newly Available since 2025-10-14 (Firefox 144 shipped them; web.dev, checked 2026-12-01). Use them to cross-fade or morph between the skeleton and the content, or between list and detail, so the change reads as continuous.

Not run — check before use.

```ts
function swapContent(update: () => void) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!document.startViewTransition || reduce) { update(); return; }
  document.startViewTransition(update);
}
```

```css
::view-transition-old(root), ::view-transition-new(root) { animation-duration: 180ms; }
.result-card { view-transition-name: match-element; } /* auto-naming; check support before relying on it */
```

### Determinate upload progress (XHR, because `fetch` upload progress is not universally available)

Not run — check before use.

```ts
export function upload(file: File, url: string, onProgress: (sent: number, total: number) => void, signal: AbortSignal) {
  return new Promise<Response | void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.upload.onprogress = e => e.lengthComputable && onProgress(e.loaded, e.total);
    xhr.onload = () => (xhr.status < 300 ? resolve() : reject(new Error(`HTTP ${xhr.status}`)));
    xhr.onerror = () => reject(new Error("Network error"));
    signal.addEventListener("abort", () => { xhr.abort(); reject(new DOMException("Cancelled", "AbortError")); });
    const body = new FormData(); body.append("file", file);
    xhr.send(body);
  });
}
// UI: <progress max={total} value={sent} aria-valuetext={`${mb(sent)} of ${mb(total)} megabytes`} />
// Announce in the status region only at 0, 25, 50, 75, 100 %.
```

### WinUI 3: busy button, determinate progress and taskbar progress

Not run — check before use.

```xml
<StackPanel Spacing="12">
  <Button x:Name="ExportButton" Click="Export_Click" MinWidth="140">
    <Grid>
      <TextBlock x:Name="ExportLabel" Text="Export" />
      <ProgressRing x:Name="ExportRing" Width="16" Height="16" IsActive="False" Visibility="Collapsed" />
    </Grid>
  </Button>
  <ProgressBar x:Name="ExportProgress" Minimum="0" Maximum="100" Visibility="Collapsed"
               AutomationProperties.Name="Export progress" />
  <TextBlock x:Name="ExportStatus" AutomationProperties.LiveSetting="Polite" />
</StackPanel>
```

```csharp
private CancellationTokenSource? _cts;

private async void Export_Click(object sender, RoutedEventArgs e)
{
    if (_cts is not null) { _cts.Cancel(); return; }      // second click = cancel
    _cts = new CancellationTokenSource();
    ExportLabel.Text = "Cancel";
    ExportProgress.Visibility = Visibility.Visible;
    ExportStatus.Text = "Exporting…";
    var progress = new Progress<(int done, int total)>(p =>
    {
        ExportProgress.Value = 100.0 * p.done / p.total;
        ExportStatus.Text = $"Exporting {p.done} of {p.total} clips";
    });
    try
    {
        await _exporter.ExportAsync(progress, _cts.Token);   // your work, off the UI thread
        ExportStatus.Text = "Export finished";
    }
    catch (OperationCanceledException) { ExportStatus.Text = "Export cancelled"; }
    finally
    {
        _cts = null; ExportLabel.Text = "Export";
        ExportProgress.Visibility = Visibility.Collapsed;
    }
}
```

For taskbar progress in WinUI 3 there is no built-in property; call `ITaskbarList3::SetProgressValue` through COM interop with the window handle (CsWin32 can generate the interop) — **unverified** helper availability in Windows App SDK 1.8. In WPF use `TaskbarItemInfo`:

```xml
<Window.TaskbarItemInfo>
  <TaskbarItemInfo ProgressState="{Binding TaskbarState}" ProgressValue="{Binding Fraction}" />
</Window.TaskbarItemInfo>
```

### SwiftUI: redacted skeleton and determinate progress

Not run — check before use.

```swift
struct InboxView: View {
    @State private var items: [Message] = Message.placeholders   // 6 fake rows with realistic lengths
    @State private var loading = true

    var body: some View {
        List(items) { m in
            VStack(alignment: .leading, spacing: 4) {
                Text(m.sender).font(.headline)
                Text(m.preview).font(.subheadline).foregroundStyle(.secondary).lineLimit(2)
            }
        }
        .redacted(reason: loading ? .placeholder : [])
        .accessibilityElement(children: loading ? .ignore : .contain)
        .accessibilityLabel(loading ? "Loading messages" : "")
        .task {
            items = await api.inbox()
            withAnimation(.easeOut(duration: 0.2)) { loading = false }
            AccessibilityNotification.Announcement("\(items.count) messages loaded").post()
        }
    }
}

struct ExportProgressView: View {
    let done: Int; let total: Int
    var body: some View {
        ProgressView(value: Double(done), total: Double(total)) {
            Text("Exporting")
        } currentValueLabel: {
            Text("\(done) of \(total) photos")
        }
    }
}
```

### Jetpack Compose: pull-to-refresh with stale content and a determinate bar

Not run — check before use. `PullToRefreshBox` is Material 3 (check your BOM version).

```kotlin
@Composable
fun FeedScreen(state: FeedState, onRefresh: () -> Unit) {
    PullToRefreshBox(isRefreshing = state.refreshing, onRefresh = onRefresh) {
        LazyColumn {
            if (state.items.isEmpty() && state.loading) {
                items(6) { SkeletonRow() }                       // first load only
            } else {
                items(state.items, key = { it.id }) { FeedRow(it) } // refresh keeps old items visible
            }
        }
    }
}

@Composable
fun UploadBar(sent: Long, total: Long) {
    val fraction = if (total > 0) sent.toFloat() / total else 0f
    Column(Modifier.semantics(mergeDescendants = true) {
        progressBarRangeInfo = ProgressBarRangeInfo(fraction, 0f..1f)
        stateDescription = "${sent / 1_000_000} of ${total / 1_000_000} megabytes"
    }) {
        Text("Uploading video")
        LinearProgressIndicator(progress = { fraction }, modifier = Modifier.fillMaxWidth())
    }
}
```

### Discord (discord.js v14): defer slow commands

Discord requires an initial response to an interaction within 3 seconds; `deferReply()` shows "Bot is thinking…" and gives up to 15 minutes to edit the reply (limits as documented by Discord; re-check the developer docs).

Not run — check before use.

```js
client.on("interactionCreate", async (interaction) => {
  if (!interaction.isChatInputCommand() || interaction.commandName !== "report") return;
  await interaction.deferReply({ flags: MessageFlags.Ephemeral }); // within 3 s
  const steps = ["Fetching messages", "Counting activity", "Rendering chart"];
  for (let i = 0; i < steps.length; i++) {
    await interaction.editReply(`${"▰".repeat(i + 1)}${"▱".repeat(steps.length - i - 1)}  ${steps[i]}…`);
    await runStep(i);
  }
  await interaction.editReply({ content: "Report ready:", files: [await chartFile()] });
});
```

Edit at most every second or two to stay within rate limits.

## Worked example — a SaaS analytics report page (web)

**Context:** an example uptime-monitoring SaaS ("Pingpost") has a report page: filters, 4 KPI tiles, a chart and a table of incidents. Data comes from three endpoints with different speeds (KPIs ~200 ms, chart ~800 ms, incidents ~2 s). Users also export a PDF that takes 5–40 s.

**Waiting map:**

| Element | Expected | Pattern | Detail |
|---|---|---|---|
| Page shell, title, filters | Instant (static) | Render immediately | Filters usable before data arrives |
| KPI tiles | 200 ms | Anti-flicker skeleton (often never shown) | Tiles keep fixed height 96 px |
| Chart | 800 ms | Skeleton chart (axis lines + grey area) | Same height 320 px; cross-fade in 180 ms |
| Incidents table | 2 s | 6 skeleton rows | Header row real; skeleton rows 44 px |
| Changing a filter | 200–2000 ms | Stale-while-revalidate | Old data at 60 % opacity + "Updating…" chip; `aria-busy` on the region |
| Export PDF | 5–40 s | Background job | Button → "Preparing…" then toast with progress, Cancel, then "Download" when ready; job also listed in a Downloads menu |
| Retry after error | — | Inline per-panel error | "Couldn't load incidents. Retry" inside the table area; other panels stay |

**Timings:** loader delay 300 ms, minimum 500 ms; skeleton pulse 1.6 s; cross-fade 180 ms; export toast persists until done or dismissed.

**Copy:** "Updating…", "Preparing your PDF — about 20 seconds", "PDF ready. Download", "Export failed: report too large. Try a shorter date range."

**Result:** the page shows something meaningful in under 100 ms; the slowest panel no longer blocks the fastest; the export no longer traps users on the page.

## Second worked example — a Roblox experience loading screen (Luau)

**Context:** an example Roblox obby/simulator with heavy textures shows a custom loading screen. Goals: appear on the first frame, show real progress, give something to read, allow skipping when the essentials are loaded, and never trap players for long on slow phones.

**Design:** full-screen frame with the game logo, a determinate bar driven by `ContentProvider:PreloadAsync` callbacks for a curated list of essential assets (UI images, the spawn area's meshes, core sounds), a rotating tip line, and a "Skip" button that appears after 5 s. Remaining assets keep streaming in the background.

Not run — check before use. `ReplicatedFirst:RemoveDefaultLoadingScreen()` and `ContentProvider:PreloadAsync(contentIdList, callback)` are documented Roblox APIs (callback receives content id and status); confirm current behaviour on the Creator Hub.

```lua
--!strict
-- ReplicatedFirst/LoadingScreen.client.lua  (runs before most of the game replicates)
local ReplicatedFirst = game:GetService("ReplicatedFirst")
local ContentProvider = game:GetService("ContentProvider")
local Players = game:GetService("Players")
local TweenService = game:GetService("TweenService")

ReplicatedFirst:RemoveDefaultLoadingScreen()

local player = Players.LocalPlayer
local gui = Instance.new("ScreenGui")
gui.Name = "Loading"; gui.IgnoreGuiInset = true; gui.DisplayOrder = 100; gui.ResetOnSpawn = false
gui.Parent = player:WaitForChild("PlayerGui")

local bg = Instance.new("Frame"); bg.Size = UDim2.fromScale(1, 1)
bg.BackgroundColor3 = Color3.fromHex("14121F"); bg.Parent = gui

local title = Instance.new("TextLabel")
title.AnchorPoint = Vector2.new(0.5, 0.5); title.Position = UDim2.fromScale(0.5, 0.4)
title.Size = UDim2.fromScale(0.8, 0.12); title.BackgroundTransparency = 1
title.Text = "SKY TOWER"; title.TextScaled = true; title.Font = Enum.Font.FredokaOne
title.TextColor3 = Color3.fromHex("FFFFFF"); title.Parent = bg

local track = Instance.new("Frame")
track.AnchorPoint = Vector2.new(0.5, 0); track.Position = UDim2.fromScale(0.5, 0.58)
track.Size = UDim2.new(0.5, 0, 0, 14); track.BackgroundColor3 = Color3.fromHex("2B2840"); track.Parent = bg
Instance.new("UICorner", track).CornerRadius = UDim.new(1, 0)
local fill = Instance.new("Frame"); fill.Size = UDim2.fromScale(0, 1)
fill.BackgroundColor3 = Color3.fromHex("7C5CFF"); fill.Parent = track
Instance.new("UICorner", fill).CornerRadius = UDim.new(1, 0)

local status = Instance.new("TextLabel")
status.AnchorPoint = Vector2.new(0.5, 0); status.Position = UDim2.fromScale(0.5, 0.62)
status.Size = UDim2.new(0.6, 0, 0, 24); status.BackgroundTransparency = 1
status.Font = Enum.Font.GothamMedium; status.TextSize = 18; status.TextColor3 = Color3.fromHex("C9C6DD")
status.Text = "Loading…"; status.Parent = bg

local tip = status:Clone(); tip.Position = UDim2.fromScale(0.5, 0.8); tip.TextSize = 16
tip.TextColor3 = Color3.fromHex("9A97B0"); tip.Text = "Tip: jump twice near a wall to wall-hop."; tip.Parent = bg

local skip = Instance.new("TextButton")
skip.AnchorPoint = Vector2.new(1, 1); skip.Position = UDim2.new(1, -24, 1, -24)
skip.Size = UDim2.fromOffset(120, 44); skip.Text = "Skip"; skip.Font = Enum.Font.GothamBold; skip.TextSize = 18
skip.TextColor3 = Color3.fromHex("14121F"); skip.BackgroundColor3 = Color3.fromHex("FFFFFF"); skip.Visible = false; skip.Parent = bg
Instance.new("UICorner", skip).CornerRadius = UDim.new(0, 10)

-- Curated essentials only (UI, spawn area, core sounds). Everything else streams later.
local essentials: { Instance | string } = {}
for _, name in { "UIAssets", "SpawnArea", "CoreSounds" } do
	local folder = ReplicatedFirst:FindFirstChild(name) or workspace:FindFirstChild(name)
	if folder then table.insert(essentials, folder) end
end

local done, total = 0, 0
for _, item in essentials do
	if typeof(item) == "Instance" then total += #item:GetDescendants() + 1 else total += 1 end
end
total = math.max(total, 1)

local finished = false
local function close()
	if finished then return end
	finished = true
	local t = TweenService:Create(bg, TweenInfo.new(0.35), { BackgroundTransparency = 1 })
	for _, d in bg:GetDescendants() do
		if d:IsA("TextLabel") or d:IsA("TextButton") then
			TweenService:Create(d, TweenInfo.new(0.25), { TextTransparency = 1, BackgroundTransparency = 1 }):Play()
		elseif d:IsA("Frame") then
			TweenService:Create(d, TweenInfo.new(0.25), { BackgroundTransparency = 1 }):Play()
		end
	end
	t:Play(); t.Completed:Wait(); gui:Destroy()
end
skip.Activated:Connect(close)

task.delay(5, function() if not finished then skip.Visible = true end end)
task.delay(20, function() if not finished then status.Text = "Still loading — you can skip and play now." end end)

task.spawn(function()
	ContentProvider:PreloadAsync(essentials, function(_contentId: string, _status: Enum.AssetFetchStatus)
		done += 1
		local p = math.clamp(done / total, 0, 1)                    -- never goes backwards
		TweenService:Create(fill, TweenInfo.new(0.15), { Size = UDim2.fromScale(p, 1) }):Play()
		status.Text = string.format("Loading world… %d%%", math.floor(p * 100))
	end)
	if not game:IsLoaded() then game.Loaded:Wait() end
	status.Text = "Ready!"
	task.wait(0.3)
	close()
end)
```

**Why these choices:** progress comes from real asset callbacks (honest); the bar is clamped (never backwards); Skip appears at 5 s and a hint at 20 s, so slow devices aren't trapped; the essentials list is short, because preloading everything makes the screen slower without making the game better. Pair with [[Performance, Streaming and Mobile]] for streaming settings.

## What great looks like (acceptance checklist)
- [ ] Every action shows a visible response within 100 ms (pressed state at minimum); INP ≤ 200 ms on the target devices.
- [ ] No loader appears for responses under ~300 ms; shown loaders stay ≥ ~500 ms.
- [ ] Skeletons match final geometry; CLS from content arrival is ~0.
- [ ] Refreshes keep old content visible; only the changing region shows a busy state.
- [ ] Optimistic updates roll back visibly with a reason and Retry; user input is never lost.
- [ ] Progress bars are determinate whenever work is measurable, never go backwards, and label units.
- [ ] Anything over ~10 s runs in the background with cancel and a completion notification.
- [ ] Slow-but-working and failed are different states with different copy.
- [ ] Screen readers hear "loading" and "loaded"/"failed" once each; progress uses proper roles.
- [ ] All loading animation stops or simplifies under reduced motion.

## Common AI mistakes

| Mistake | Why it's wrong | Fix |
|---|---|---|
| Full-page spinner on every navigation | Blanks known context; feels slow | Keep the shell; skeleton or stale content per region |
| Spinner shown immediately on every fetch | Flicker on fast responses | 300 ms delay + 500 ms minimum |
| Skeletons with arbitrary shapes | Layout jumps when content lands | Match real sizes and counts |
| `disabled` on a busy button | Focus is lost; screen readers skip it | `aria-disabled` + ignore clicks |
| Fake progress that animates to 90 % and waits | Users learn the bar lies | Real units or indeterminate + stage labels |
| Optimistic updates for purchases | Users think they bought something they didn't | Confirm from the server before showing success |
| Announcing every percent to screen readers | Noise | Announce start, milestones, finish |
| No cancel on long operations | Users kill the app | Cancel with cleanup |
| Treating timeouts as generic errors | Users retry blindly | "Taking longer than usual" + options |
| Loading screen in a Roblox game that waits for `game:IsLoaded()` with no feedback | Players leave | Real progress, tips, skip after a few seconds |
| Discord command doing slow work before replying | Interaction fails after 3 s | `deferReply()` first |

## FAQ

**Skeleton or spinner?** Skeleton for content with a known layout that takes about 1–3 s; spinner for actions and small regions. For very fast loads, neither.

**Do skeleton screens really feel faster?** Studies are mixed; the consistent findings are that preserving layout and showing partial content beats a blank page with a spinner, and that heavy shimmer can feel slower. Keep skeletons calm and geometry-accurate.

**Should I show time remaining?** Only when it is stable; otherwise show units ("3 of 5 files"). If you show it, smooth it and round it ("About 2 minutes left").

**How long can a loading screen be?** Aim for under 5 s to first interaction; past 10 s give progress and a reason, and let players or users do something (read tips, change settings, start offline).

**What about AI responses that stream?** Streaming text is a form of progressive loading: show a typing/working state within 300 ms, then stream tokens; offer Stop. See [[UX Patterns for AI Features]].

**Can I use optimistic UI with eventual consistency?** Yes, but show pending state where conflicts are likely (shared documents) and reconcile on the server's answer.

**What's the right spinner speed?** About one rotation per 0.8–1.2 s; slower reads as stuck, faster as frantic.

**Should installers show a progress bar?** Yes, determinate per stage with a log available ("Show details") for power users; see [[Onboarding Patterns That Work]] and [[Onboarding and First-Run Experience Design]] for the first-run that follows.

## Pitfalls
- **Loading states nobody designed** — check every component's loading state in [[Component State Matrix]].
- **Hydration flashes** (server HTML replaced by a client skeleton): render server content, then hydrate; don't render a skeleton on the client for data the server already sent.
- **Images without dimensions** cause layout shift; always set `width`/`height` or `aspect-ratio`.
- **Infinite scroll without a loading row** — show a row skeleton and "Loading more…", plus an end-of-list message.
- **Long tasks blocking the main thread** make spinners freeze; move work off the UI thread (Web Workers, `Task.Run`, coroutines).
- **Loaders inside loaders** (page skeleton + card spinners + button spinners at once): one loading signal per region.
- **Progress bars in OS notifications** updated too often drain battery; update every 1–2 s.

## Unverified / changes fast
- Same-document View Transitions Baseline Newly Available since 2025-10-14 (web.dev post, checked 2026-12-01); `view-transition-name: match-element` support level — check before relying on it.
- Discord interaction limits (3 s initial response, 15 min token) — from Discord docs as remembered; re-check.
- WinUI 3 taskbar-progress helper in current Windows App SDK — **unverified**; COM interop works.
- `PullToRefreshBox` API shape changes between Material 3 releases — check your Compose BOM.
- The 300 ms / 500 ms anti-flicker values are conventions, not standards.

## Real-world references
- [[Web Performance and Core Web Vitals]] — LCP, INP, CLS targets and fixes.
- [[Performance and Startup Time for Desktop Apps]] — cold start, splash screens and warm-up.
- [[Performance, Streaming and Mobile]] — Roblox streaming and load times.
- [[Sleek SaaS and Web App UI References]] — skeleton and empty-state examples from Linear, Vercel and others.
- Nielsen Norman Group, "Response Times: The 3 Important Limits"; Harrison, Amento, Kuznetsov & Bell, "Rethinking the Progress Bar" (UIST 2007); web.dev on View Transitions.

## Sources
- [web.dev: Same-document view transitions are now Baseline Newly available](https://web.dev/blog/same-document-view-transitions-are-now-baseline-newly-available) — Firefox 144, 2025-10-14, checked 2026-12-01.
- npm registry — `react` 19.3.1, `sonner` 2.0.8 (2026-12-01).
- Roblox Creator Hub: `ContentProvider:PreloadAsync`, `ReplicatedFirst:RemoveDefaultLoadingScreen` (API names from documentation as remembered; not re-checked 2026-12-01).
- web.dev: Interaction to Next Paint (good ≤ 200 ms) — long-standing threshold, not re-checked.

## Related
- [[UI Design MOC]] · [[Component State Matrix]] · [[Motion and Micro-interactions]] · [[Notifications, Toasts and Alerts - Designing a Feedback System]]
- [[Illustration and Empty-State Art Direction]] · [[Accessibility Checklist]] · [[Laws of UX]] · [[Data Tables and Data Grid Design]]
- [[Web Performance and Core Web Vitals]] · [[Offline-first and Sync]] · [[UX Patterns for AI Features]] · [[Game UI Types and HUD Design]]
