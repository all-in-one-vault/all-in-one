---
created: 2026-11-27
updated: 2026-12-01
tags: [software, ai, ux]
source: claude-chat
cssclasses: [sec-ai]
type: guide
summary: "UX patterns that make probabilistic, slow, sometimes-wrong and sometimes-refused AI output feel normal in Windows apps: expectations, streaming and thinking states, preview/confirm/undo, citations, structured confidence, a designed message for every failure state, feedback loops, quotas and accessibility, with WinUI/WPF view-model code."
use-when: ["designing the UI around an AI feature", "showing streaming output and a real Stop button", "handling refusals, truncation, quota and outages gracefully", "adding undo and confirmation for AI-proposed changes", "showing sources or confidence for AI answers"]
stack: [csharp, wpf, winui, typescript]
level: intermediate
verified: 2026-11-28
---

# UX Patterns for AI Features

> [!summary] TL;DR
> - Design **every** state: streaming, thinking, refusal, truncated, quota, busy, outage, offline, invalid output, injection suspected, wrong answer. Keep a **non-AI path** always.
> - Stream tokens, show a "Thinking…" state with elapsed time (thinking is hidden by default on 5.5 models), and give a **Stop** that really cancels the request.
> - **AI proposes, the user approves, code applies, undo is always there.** Auto-run reads, confirm writes, double-confirm destructive or paid actions.
> - Show sources for grounded answers; use structured confidence (`high/medium/low`, `needs_clarification`) instead of fake percentages.
> - One entry point + shortcut, a capability line, a cloud/on-device badge, a global off switch.

## Use this note when
- You're designing or reviewing the screens around an AI feature.
- Read instead: [[UI Patterns That Keep Users]], [[Laws of UX]], [[Motion and Micro-interactions]], [[Accessibility Checklist]] for general UI; [[AI Feature Ideas Users Love and Hate]] for which features to build.

AI output is probabilistic, sometimes slow, occasionally wrong and occasionally refused. Good AI UX makes all four feel normal. Microsoft's HAX guidelines (18 guidelines grouped by initially / during interaction / when wrong / over time) are a solid checklist; this note turns them, and Claude's specific behaviours, into patterns for Windows apps.

## 1. Set expectations up front
- Say what the feature can do in one line next to the entry point ("Explains error messages and suggests fixes"), and what it can't.
- Show where it runs: a small "Cloud AI" / "On-device" badge, with a link to what is sent ([[Privacy, Safety and Prompt Injection Defences]]).
- Give example prompts or task buttons instead of an empty chat box.
- One entry point plus a shortcut (for example Ctrl+Space in your tray app), and a global off switch in Settings.
- First-run: a one-screen consent explaining what is sent and an "Enable AI features" choice ([[First-Time User Experience]]).

## 2. Streaming and progress
- Stream tokens as they arrive ([[Claude API from .NET]], [[Claude API from TypeScript]]); first text in under ~1–2 s feels responsive.
- On the 5.5 models thinking is hidden by default (`display: "omitted"`), which looks like a pause before text. Show a "Thinking…" state with elapsed time, or request `display: "summarized"` thinking and show a collapsible "Reasoning summary".
- For agents, show the step list as it happens ("Reading Downloads… 214 files", "Proposed 37 moves") and a **Stop** button that really cancels the request. Sonnet/Opus 5.5 progress notes between tool calls are available with `display: "updates"` (beta).
- Keep the UI usable while it streams; don't lock the window.
- Batch UI updates (every ~50 ms) so long answers don't stutter the UI thread.

Not run — check before use.
```xml
<!-- WinUI 3: answer pane with stop and status -->
<StackPanel Spacing="8">
  <TextBlock Text="{x:Bind ViewModel.Status, Mode=OneWay}" Style="{StaticResource CaptionTextBlockStyle}"/>
  <ScrollViewer MaxHeight="360">
    <TextBlock Text="{x:Bind ViewModel.Answer, Mode=OneWay}" TextWrapping="Wrap" IsTextSelectionEnabled="True"
               AutomationProperties.LiveSetting="Polite"/>
  </ScrollViewer>
  <StackPanel Orientation="Horizontal" Spacing="8">
    <Button Content="Stop" Command="{x:Bind ViewModel.StopCommand}" Visibility="{x:Bind ViewModel.IsStreaming, Mode=OneWay}"/>
    <Button Content="Copy" Command="{x:Bind ViewModel.CopyCommand}"/>
    <Button Content="Retry" Command="{x:Bind ViewModel.RetryCommand}"/>
  </StackPanel>
</StackPanel>
```

### View model: streaming, thinking timer, stop and every failure state (C#, CommunityToolkit.Mvvm)

Not run — check before use.
```csharp
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;

public sealed partial class ExplainViewModel(IAiClient ai, DispatcherQueue ui) : ObservableObject
{
    [ObservableProperty] private string _answer = "";
    [ObservableProperty] private string _status = "";
    [ObservableProperty] private bool _isStreaming;
    [ObservableProperty] private AiState _state = AiState.Idle;
    private CancellationTokenSource? _cts;

    [RelayCommand]
    private async Task ExplainAsync(string log)
    {
        _cts = new CancellationTokenSource();
        Answer = ""; IsStreaming = true; State = AiState.Thinking;
        var started = DateTime.UtcNow;
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(1));
        _ = Task.Run(async () =>
        {
            while (State == AiState.Thinking && await timer.WaitForNextTickAsync())
                ui.TryEnqueue(() => Status = $"Thinking… {(int)(DateTime.UtcNow - started).TotalSeconds}s");
        });

        try
        {
            await foreach (var chunk in ai.ExplainAsync(log, _cts.Token))
            {
                if (State == AiState.Thinking) { State = AiState.Streaming; Status = ""; }
                Answer += chunk;
            }
            State = AiState.Done;
        }
        catch (OperationCanceledException) { State = AiState.Stopped; Status = "Stopped."; }
        catch (QuotaExceededException q) { State = AiState.Quota; Status = $"You've used this month's AI actions. Resets {q.ResetsOn:d MMM}."; }
        catch (AiBusyException) { State = AiState.Busy; Status = "AI is busy. Try again in a moment."; }
        catch (AiRefusedException) { State = AiState.Refused; Status = "I can't help with that here. I can explain error messages and suggest fixes."; }
        catch (AiTruncatedException) { State = AiState.Truncated; Status = "Answer cut short."; }   // show Continue
        catch (HttpRequestException) { State = AiState.Offline; Status = "AI features need a connection. Everything else still works."; }
        finally { IsStreaming = false; }
    }

    [RelayCommand] private void Stop() => _cts?.Cancel();
}

public enum AiState { Idle, Thinking, Streaming, Done, Stopped, Quota, Busy, Refused, Truncated, Offline }
```

Your proxy maps Claude outcomes to these: `stop_reason: "refusal"` → a refusal event, `max_tokens` → truncated, your 402 → quota, 429/5xx → busy. MVVM setup: [[MVVM and Dependency Injection]].

## 3. Preview, confirm, undo
- **Never apply silently.** Show the AI's proposal as a diff (text), a before/after (settings), or a table (file moves).
- **Accept / Edit / Reject** on every proposal; apply with deterministic code.
- **Undo** for every applied change, including multi-step agent work (store an operation log).
- Show consequences before risky actions: "This will move 37 files. You can undo for 7 days."
- Confirmation fatigue is real: auto-run read-only actions, confirm writes, double-confirm destructive or paid ones.
- For changes that could leave the user stuck (switching the audio output device, display settings), a timed revert ("Keep these settings? Reverting in 15 s") like Windows' own resolution dialog.

Not run — check before use.
```csharp
public sealed record AppliedChange(string Id, string Description, Func<Task> Undo, DateTimeOffset At);

public sealed class UndoLog
{
    private readonly Stack<AppliedChange> _stack = new();
    public async Task ApplyAsync(string description, Func<Task> apply, Func<Task> undo)
    {
        await apply();
        _stack.Push(new AppliedChange(Guid.NewGuid().ToString("n"), description, undo, DateTimeOffset.Now));
    }
    public async Task<string?> UndoLastAsync()
    {
        if (!_stack.TryPop(out var c)) return null;
        await c.Undo();
        return c.Description;
    }
}
```

## 4. Citations and grounding
- For answers from the user's data or the web, show sources inline (Claude's citations give the cited text and location; see [[RAG - Embeddings, Chunking and Vector Stores]]).
- Make every citation clickable to the exact note, page or line.
- If there are no sources, say the answer is general knowledge, or don't answer.

## 5. Confidence and uncertainty
- Models don't produce calibrated probabilities. Instead of fake percentages, use **structured signals**: a `confidence: high|medium|low` enum or a `needs_clarification` field in the schema ([[Structured Outputs and Tool Use]]), and ask the model to say what's missing.
- Low confidence → ask a clarifying question or offer 2–3 options rather than one answer.
- Mark AI-generated content visibly when it's mixed with user content (a subtle "AI" chip on suggested tags).

## 6. Failure states (design each one)

| State | Cause | What the user should see |
|---|---|---|
| **Refusal** | `stop_reason: "refusal"` (classifier) | "I can't help with that here." plus what the feature is for; no lecture, no retry loop |
| **Truncated** | `stop_reason: "max_tokens"` | "Answer cut short" + **Continue** button |
| **Quota reached** | Your 402 / budget | Remaining quota, reset date, upgrade or BYOK option ([[Keys, Cost Control and Abuse Prevention for Paid Apps]]) |
| **Busy / rate-limited** | 429 / overloaded | "AI is busy, retrying…" with automatic backoff; then a manual retry |
| **Provider outage or spend cap** | 429 with `enforced_spend_limit_reached`, 5xx | "AI features are temporarily unavailable"; the rest of the app keeps working |
| **Offline** | No network | Offer local mode if you have one; queue non-urgent jobs |
| **Invalid output** | JSON parse or validation failed | Retry once silently, then fall back to the manual UI |
| **Injection suspected** | Screen flagged content | "This page contains instructions aimed at the AI; I ignored them." |
| **Wrong answer** | Model error | Thumbs down + "What was wrong?" feeds your eval set ([[Evaluating AI Features - Evals and Golden Sets]]) |
| **Slow (long turn)** | Hard task, high effort | Progress + elapsed time; offer "notify me when done" for > 30 s jobs |

Always keep a **non-AI path**: the manual settings page, normal search, the regular editor.

## 7. Feedback and learning over time
- Thumbs up/down per answer, optional reason; log the prompt version with it.
- Track Accept/Undo rates per feature: a high undo rate is your best quality alarm.
- If you personalise (remember preferences), show and let users edit or clear what's remembered.
- Announce behaviour changes (new model, new data use) in release notes ([[Post-Launch Updates and Pricing Changes]]).

## 8. Quotas and pricing in the UI
- Show remaining AI actions before the user hits zero ("12 of 120 left this month").
- Spend cheap requests freely (Haiku-backed tagging can be unmetered); meter the expensive ones.
- Don't make the free tier feel like a meter running on every click ([[Paywalls and Upgrade Prompts in Desktop Apps]]).

## 9. Accessibility
- Announce streaming completion to screen readers (live region / `AutomationProperties.LiveSetting`) instead of every token.
- Voice input and output need visible state (listening, speaking) and captions ([[Voice and Vision Features]]).
- Keyboard: open, accept, reject, undo and stop all have shortcuts.
- Don't rely on colour alone for confidence chips; add text.

## 10. Chat vs task UI

| Prefer task buttons when… | Prefer chat when… |
|---|---|
| The job is known (explain, tag, tune) | Users explore open questions |
| Output is a click target or a change | Multi-turn clarification is normal |
| Users are non-technical | Users are power users / devs |

Most utilities should start with task buttons and add a scoped chat later.

## 11. Disclosure and labelling

- **EU AI Act Article 50** has applied since 2026-08-02: tell people they are interacting with an AI system when it isn't obvious, and label AI-generated images, audio and video (machine-readable marking is the provider's job; keep it intact). A small "AI" chip on generated content and "AI-generated — check before acting" under answers covers most utility cases.
- **Roblox** requires an "AI-powered conversation, not human" notice at the start of and throughout AI conversations ([[AI Inside Roblox Games]]).
- Put the label next to the content, not only in a settings page; users who copy an answer elsewhere should still have seen it.

## 12. Microcopy library

Short, calm, specific copy per state. Replace product names; keep the shape.

| State | Title | Body | Buttons |
|---|---|---|---|
| First run | Turn on AI help? | AudioTray can explain errors and set up app volumes from a sentence. Requests are sent to our server and Anthropic; nothing is stored. | Turn on · Not now · What's sent? |
| Thinking | Thinking… 4s | — | Stop |
| Proposal | Here's what I'd change | Spotify volume 80% → 30%. Games unchanged. | Apply · Edit · Cancel |
| Timed revert | Keep these settings? | Reverting in 15 s. | Keep · Revert now |
| Refusal | I can't help with that here | I can help with audio devices, app volumes and hotkeys. | Open settings |
| Truncated | That answer was cut short | — | Continue |
| Quota | You've used this month's AI actions | 120 of 120 used. Resets on 1 Dec. | Upgrade · Use my own key |
| Busy | AI is busy right now | Retrying in a few seconds… | Retry now |
| Outage | AI features are unavailable | Everything else in AudioTray still works. | Dismiss |
| Offline | You're offline | AI help needs a connection. Manual settings work as usual. | Open settings |
| No match | I couldn't find a setting for that | Try "turn Discord down to 50%" or browse settings. | Browse settings |
| Feedback | Thanks — what was wrong? | Wrong setting · Too slow · Didn't understand · Other | Send |

Rules: no apologies longer than three words, no blame ("you asked for something not allowed"), never show raw API error text, and every dead end offers the non-AI path.

## Worked example

**Feature:** the "Describe it" box in AudioTray, an example Windows audio-switcher tray tool (natural-language settings, [[AI Feature Ideas Users Love and Hate]]), designed state by state.

**Entry point.** A text box at the top of the tray flyout with placeholder text "Describe what you want — e.g. 'headset for Discord, speakers for music'", a small "Cloud AI" badge linking to "What's sent", and `Ctrl+Space` to focus it. Settings → AI has the global off switch; when off, the box becomes a normal settings search.

**Happy path.**
1. User types "turn Spotify down to 30 but keep games loud" and presses Enter.
2. 0–0.8 s: the box shows a subtle progress bar; no spinner text is needed for a sub-second Haiku call.
3. A **proposal card** appears: "Spotify volume 80% → 30%. Games and other apps unchanged." with **Apply / Edit / Cancel**.
4. Apply → change made through the normal settings store → toast "Keep these settings? Reverting in 15 s" (Keep / Revert now).
5. After Keep, the card collapses to "Applied · Undo" for 10 minutes.

The proposal card in WPF. Not run — check before use.

```xml
<!-- ProposalCard.xaml (WPF). DataContext: ProposalViewModel -->
<Border CornerRadius="8" Padding="12" Background="{DynamicResource CardBackgroundBrush}"
        AutomationProperties.Name="AI proposal" AutomationProperties.LiveSetting="Polite">
  <StackPanel>
    <StackPanel Orientation="Horizontal">
      <TextBlock Text="AI suggestion" FontWeight="SemiBold"/>
      <Border Margin="8,0,0,0" Padding="4,0" CornerRadius="4" Background="{DynamicResource ChipBrush}">
        <TextBlock Text="AI" FontSize="11"/>   <!-- text label, not colour alone -->
      </Border>
    </StackPanel>
    <TextBlock Text="{Binding Summary}" TextWrapping="Wrap" Margin="0,6,0,0"/>
    <TextBlock Text="{Binding Explanation}" TextWrapping="Wrap" Opacity="0.75" FontSize="12"/>
    <StackPanel Orientation="Horizontal" Margin="0,10,0,0">
      <Button Content="_Apply" Command="{Binding ApplyCommand}" IsDefault="True" Margin="0,0,8,0"/>
      <Button Content="_Edit" Command="{Binding EditCommand}" Margin="0,0,8,0"/>
      <Button Content="Cancel" Command="{Binding CancelCommand}" IsCancel="True"/>
    </StackPanel>
  </StackPanel>
</Border>
```

**Every other state.**

| Trigger | What the box does |
|---|---|
| Model returns no action ("make my headset louder than 100%") | "No match" copy with two example phrasings and "Browse settings" |
| Low confidence | Offers 2 options as chips ("Spotify only" / "All music apps") instead of one card |
| Refusal | Refusal copy once; no retry button |
| 402 quota | Settings search still works without AI (Haiku settings search is unmetered anyway, so this mostly affects heavier features) |
| Busy / offline | Falls back to plain keyword search over setting names, with a one-line note |
| User presses Esc while waiting | Cancels the request (token cancelled, proxy aborts the stream) |

**Accessibility.** The card is a polite live region, so screen readers announce "AI suggestion: Spotify volume 80 to 30 percent" once; Apply is the default button (Enter), Cancel is Esc; the countdown toast announces only at start and at 5 s.

**Measure.** Accept rate, undo-within-60s, revert-on-timeout, off-switch rate and "No match" rate per week. A rising "No match" rate tells you which settings descriptions to improve; a rising timeout-revert rate usually means the preview didn't make the change clear enough.

## What great looks like

Acceptance bar for any AI surface. Every line can be checked in a test, a screen recording or the event log.

| Area | Target | How to check |
|---|---|---|
| First feedback | Visual response to the action in < 100 ms (button state, skeleton) | Screen recording at 60 fps |
| First token / first visible progress | < 2 s for chat answers; < 1 s for Haiku-backed inline features | Log `t_first_token - t_click` per call, p50 and p90 |
| Stop | Network request aborted within 300 ms of Stop; partial text kept and marked "Stopped" | Proxy log shows the upstream stream closed |
| Every state designed | Refusal, truncated, quota, busy, outage, offline, invalid output, injection, slow, wrong | Storybook / preview page that renders each state from a fixture |
| Undo | Every AI-applied change reversible for at least the session | Test: apply then undo restores byte-identical state |
| Non-AI path | Reachable from every dead end in one click | Manual walk-through with AI switched off |
| Disclosure | "AI" label next to generated content; conversation notice where required | Screenshot review |
| Accessibility | Completion announced once; all actions keyboard-reachable; contrast ≥ 4.5:1 | Screen-reader pass (Narrator / VoiceOver / TalkBack) |
| No raw errors | No stack traces, status codes or provider messages in UI copy | Grep UI strings; fault-injection test |
| Feedback captured | Thumbs + reason stored with prompt version and model | Database row per rating |

## Platform recipes

Same rules, different surfaces. Pick the row for your project; the code below covers the web and Discord rows.

| Surface | Streaming | Stop | Progress for long jobs | Gotchas |
|---|---|---|---|---|
| Windows desktop (WPF/WinUI) | Token stream via proxy, UI updates batched ~50 ms | `CancellationToken` through to `HttpClient` | Status line + elapsed time | Marshal to the UI thread; don't block it |
| Web / SaaS (React) | SSE from your proxy, append to state in `requestAnimationFrame` batches | `AbortController` → proxy aborts upstream | Step list, "notify me" for > 30 s | Don't re-render the whole transcript per token; memoise old messages |
| Mobile (iOS / Android) | Stream when foregrounded; for long jobs use server job + push notification | Cancel on screen exit unless the user chose "keep working" | Push when done | OS may suspend sockets in background; design for resume |
| Discord bot | Defer within 3 s, then edit the reply at most ~once per second | A "Stop" button component that cancels the task | Edit with "Working… step 2/4" | Message edit rate limits; 2,000-character content limit; mentions must be disabled |
| Roblox experience | No token streaming to clients; show a typing indicator, then the full filtered line | Walk-away cancels server request | NPC idle animation while waiting | Text must be filtered before display; AI-conversation disclosure required ([[AI Inside Roblox Games]]) |
| CLI | Print tokens to stdout; status to stderr | Ctrl+C cancels and exits non-zero | Spinner on stderr only when stdout is a TTY | Keep stdout clean for piping; `--json` for scripts |

### Web: React hook with real Stop (TypeScript)

Not run — check before use. Talks to your own proxy (never the Claude API from the browser) that relays `text` deltas as server-sent events and closes the upstream request when the client disconnects ([[Claude API from TypeScript]]).

```tsx
import { useCallback, useRef, useState } from "react";

type Phase = "idle" | "waiting" | "streaming" | "done" | "stopped" | "refused" | "truncated" | "quota" | "busy" | "error";

export function useAiAnswer() {
  const [text, setText] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const ctrl = useRef<AbortController | null>(null);
  const buffer = useRef("");
  const frame = useRef<number | null>(null);

  const flush = () => { frame.current = null; setText((t) => t + buffer.current); buffer.current = ""; };

  const ask = useCallback(async (question: string) => {
    ctrl.current?.abort();
    const c = new AbortController(); ctrl.current = c;
    setText(""); setPhase("waiting");
    try {
      const res = await fetch("/api/ai/answer", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ question }), signal: c.signal,
      });
      if (res.status === 402) return setPhase("quota");
      if (res.status === 429 || res.status === 503) return setPhase("busy");
      if (!res.ok || !res.body) return setPhase("error");
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let pending = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        pending += value;
        const events = pending.split("\n\n"); pending = events.pop() ?? "";
        for (const ev of events) {
          const data = ev.replace(/^data: /, "");
          const msg = JSON.parse(data) as { type: "text" | "end"; text?: string; stop_reason?: string };
          if (msg.type === "text") {
            setPhase("streaming");
            buffer.current += msg.text ?? "";
            frame.current ??= requestAnimationFrame(flush);   // batch renders to one per frame
          } else if (msg.type === "end") {
            flush();
            setPhase(msg.stop_reason === "refusal" ? "refused" : msg.stop_reason === "max_tokens" ? "truncated" : "done");
          }
        }
      }
    } catch (e) {
      if ((e as Error).name === "AbortError") { flush(); setPhase("stopped"); } else setPhase("error");
    }
  }, []);

  const stop = useCallback(() => ctrl.current?.abort(), []);
  return { text, phase, ask, stop };
}
```

Render rules: `waiting` shows "Thinking… Ns" with a timer; `streaming` shows text with `aria-live="polite"` on a wrapper that only announces when `phase` becomes `done`; `stopped` keeps the partial text with a "Stopped" chip; `truncated` shows **Continue**; `refused`, `quota`, `busy` and `error` use the microcopy table above.

### Discord: deferred reply, throttled edits and a Stop button (Python, discord.py)

Not run — check before use. `ai_stream()` is your own async generator over the proxy's text deltas.

```python
import asyncio, time, discord
from discord import app_commands

MAX = 1900  # leave room under Discord's 2,000-character message limit

class StopView(discord.ui.View):
    def __init__(self, task_ref: dict, owner_id: int):
        super().__init__(timeout=120)
        self.task_ref, self.owner_id = task_ref, owner_id

    @discord.ui.button(label="Stop", style=discord.ButtonStyle.secondary)
    async def stop(self, interaction: discord.Interaction, _: discord.ui.Button):
        if interaction.user.id != self.owner_id:
            return await interaction.response.send_message("Only the person who asked can stop this.", ephemeral=True)
        if (t := self.task_ref.get("task")):
            t.cancel()
        await interaction.response.defer()

@app_commands.command(name="ask", description="Ask the server's AI helper")
@app_commands.checks.cooldown(1, 20.0)
async def ask(interaction: discord.Interaction, question: str):
    await interaction.response.defer(thinking=True)          # must happen within 3 seconds
    ref: dict = {}
    view = StopView(ref, interaction.user.id)
    none = discord.AllowedMentions.none()

    async def run():
        text, last_edit = "", 0.0
        async for delta in ai_stream(question, user_id=interaction.user.id):
            text += delta
            if time.monotonic() - last_edit > 1.2:              # throttle edits
                await interaction.edit_original_response(content=text[:MAX] + " ▍", view=view, allowed_mentions=none)
                last_edit = time.monotonic()
        footer = "\n-# AI-generated — check before acting"
        await interaction.edit_original_response(content=text[:MAX] + footer, view=None, allowed_mentions=none)

    ref["task"] = asyncio.create_task(run())
    try:
        await ref["task"]
    except asyncio.CancelledError:
        await interaction.edit_original_response(content="Stopped.", view=None)
    except QuotaExceeded:
        await interaction.edit_original_response(content="This server has used today's AI answers. Resets at midnight UTC.", view=None)
    except Exception:
        await interaction.edit_original_response(content="The AI helper is unavailable right now. Try again in a minute.", view=None)
```

`QuotaExceeded` is your proxy client's exception. Long answers: post the rest as a follow-up or attach a `.md` file rather than splitting into many messages. Full Discord UX rules: [[Discord Bot UX - Commands, Components V2, Modals and Embeds]].

## Second worked example — "Ask the docs" panel in a SaaS dashboard

**Feature:** a right-side panel in a web dashboard that answers "how do I…" questions from the product docs with citations ([[RAG - Embeddings, Chunking and Vector Stores]]). Sonnet 5.5 at `low` effort, streaming through a Hono proxy.

1. **Entry.** A "?" button in the top bar and `Shift+/`. Empty state shows 3 example questions tailored to the current page ("How do I invite a teammate?" on the Team page).
2. **Waiting.** Skeleton lines plus "Searching docs…" (retrieval) then "Writing answer…" (first token). Two phases tell the user it isn't stuck.
3. **Streaming answer.** Markdown rendered incrementally; citation chips `[1] Invite members` appear inline and link to the docs page, opening in a new tab.
4. **No good source.** If retrieval returns nothing above threshold, the model is not called: "I couldn't find this in the docs" + "Contact support" (saves a call and avoids a guessed answer).
5. **Action offer.** When the answer describes a settings change, a button "Open Team settings" deep-links there; the AI never changes settings itself in this panel.
6. **Feedback.** Thumbs on each answer; thumbs-down asks "Wrong / Outdated / Didn't answer / Other" and stores the question, retrieved chunk ids, prompt version and model.
7. **Failure states.** Quota (per workspace, shown as "AI answers left this month: 340"), busy (auto-retry once after 2 s), outage (panel shows docs search only).
8. **Metrics.** Answer rate (non-"couldn't find"), citation click-through, thumbs-down rate, support tickets per 1,000 active users before and after launch. Target: ticket rate down without thumbs-down above ~10%.

## Common AI mistakes with this topic

| Mistake | Why it hurts | Do instead |
|---|---|---|
| A Stop button that only hides the text | The request keeps running and billing | Abort the fetch; proxy closes the upstream stream |
| `setState` per token in React | Janky UI on long answers | Batch into one render per animation frame |
| Spinner with no text for a 20-second agent turn | Users assume it froze | Elapsed time + step list; "notify me" |
| Showing `display: "summarized"` thinking by default to everyone | Noise; looks like the AI is unsure | Collapsed "How I got this" for power users only |
| Generic "Something went wrong" for every failure | Users can't recover | One designed message per state (table above) |
| Retrying a refusal automatically | Same result, double cost | Show the refusal once with the feature's scope |
| Chat box as the only entry point | Blank-page problem | Task buttons and example prompts |
| Discord bot editing the message on every token | Hits rate limits; message flickers | Edit at most about once per second |
| Fake confidence percentages | Not calibrated | Structured `high/medium/low` + "what's missing" |
| AI label only in settings or terms | Fails disclosure expectations | Label next to the content |

## Pitfalls

| Mistake | Fix |
|---|---|
| Spinner with no text for 20 s | Thinking state + elapsed time + streaming |
| Stop button that only hides the panel | Cancel the token; server aborts the stream |
| Retrying refusals automatically | Show the refusal state once |
| Silent auto-apply | Preview, confirm, undo |
| "87% confident" | Structured high/medium/low with reasons |
| Error toasts with raw API messages | Designed copy per state ([[Error Handling Result Types and Resilience]]) |
| AI everywhere (sparkle buttons) | One entry point + shortcut |
| Confidence shown by colour only | Text label plus colour |
| Countdown toast that announces every second | Announce at start and near the end only |
| Dead-end error states | Every state links to the non-AI path |

## Pattern checklist

- [ ] Clear capability line, examples, privacy badge, off switch.
- [ ] Streams, shows thinking/progress, Stop really cancels.
- [ ] Proposals are previewed; apply is deterministic; undo exists.
- [ ] Sources shown for grounded answers.
- [ ] Every failure state in the table above has a designed message.
- [ ] Feedback captured and routed to evals.
- [ ] Keyboard and screen reader paths tested ([[Accessibility Testing for Windows Apps]]).
- [ ] AI-generated content labelled next to the content (EU AI Act Article 50, Roblox notices).
- [ ] Microcopy written for every state; no raw API errors shown.

## FAQ

**Should every AI answer stream?**
Anything a person waits on for more than about a second, yes. Sub-second classifications (settings search on Haiku) can just show the result with a thin progress bar.

**How do I show that the model is "thinking" on Opus 5.5?**
Thinking is hidden by default, so show "Thinking… Ns" with an elapsed timer, or request `display: "summarized"` and offer a collapsible reasoning summary. Never leave a silent spinner.

**Is a confidence percentage useful?**
No — model probabilities aren't calibrated. Use a structured `high/medium/low` or `needs_clarification` field and change the UI (options instead of one answer) when confidence is low.

**When do I need a confirmation dialog?**
For anything that changes, sends, deletes or spends. Read-only actions run automatically; destructive or paid ones get a second confirmation with consequences spelled out.

**What should happen when the AI refuses?**
Show one calm message saying what the feature can help with, offer the non-AI path, and don't auto-retry. Log the category for prompt fixes.

**Chat box or buttons for a utility?**
Buttons and a single "describe it" box first; a scoped chat later if support questions show open-ended needs.

**How do I label AI content without cluttering the UI?**
A small text chip ("AI") on generated items and a one-line note under longer answers. Keep it consistent everywhere AI content appears.

**How do I know the UX is working?**
Accept rate, undo rate, off-switch rate and thumbs-down reasons per feature, reviewed weekly. Clicks on the AI button alone tell you nothing ([[AI Feature Ideas Users Love and Hate]]).

**What should a mobile app do with a 2-minute AI job?**
Run it as a server-side job, show progress while the app is open, and send a push notification when done. Mobile OSes can suspend sockets in the background, so don't rely on one long stream surviving app switches.

**How should a Discord bot show streaming?**
Defer the interaction (within 3 seconds), then edit the reply at most about once per second with the text so far and a cursor, plus a Stop button limited to the asker. Disable mentions on AI text.

**Can Roblox NPCs stream text token by token?**
Not as a client stream from Claude: your server calls your proxy, gets the full line, filters it, then shows it (optionally with a typewriter effect on the already-filtered text). Never display unfiltered AI text to players.

**Should a CLI stream?**
Yes when stdout is a terminal; write tokens to stdout and status to stderr. With `--json` or when piped, print one final JSON object so scripts can parse it.

**How do I show progress for an agent that calls tools?**
Turn each tool call into a human step ("Searching orders…", "Found 3 refunds"). On Sonnet/Opus 5.5 the model's between-tool progress notes can be requested with `thinking.display: "updates"` (beta `thinking-display-updates-2026-08-18`).

## Unverified / changes fast
- `display: "updates"` is beta (`thinking-display-updates-2026-08-18`).
- The view-model code is a sketch; exception types are your proxy client's own.
- EU AI Act Article 50 scope for small utilities (from law-firm summaries checked 2026-11-28).

- Discord edit pacing ("about once per second") is a safe practice, not a documented limit; Discord's per-route rate limits are returned in headers and change.
- `display: "updates"` beta header name from Anthropic's skill reference (cached 2026-11-03).
- Latency targets in "What great looks like" are product targets from common UX guidance, not measured Claude numbers.

## Real-world references
- [[UI Component Behaviour Specs - Navigation, Overlays and Data]] — toasts, dialogs and live regions behaving the way users expect.
- [[UI Component Behaviour Specs - Inputs and Selection]] — text boxes, chips and keyboard behaviour for the "describe it" box.
- [[Screen Blueprints - Common App and Web Screens]] — settings, onboarding and empty-state layouts to adapt for AI screens.
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — Raycast, Open WebUI and Continue for real streaming and approval UIs.
- [[Reference Repos - Windows Desktop Apps]] — WPF/WinUI apps with flyouts and toasts.
- Microsoft HAX Toolkit guidelines: https://www.microsoft.com/en-us/haxtoolkit/ai-guidelines/
- Google PAIR People + AI Guidebook: https://pair.withgoogle.com/guidebook/

## Sources
- https://www.microsoft.com/en-us/haxtoolkit/ai-guidelines/ — HAX guidelines (checked 2026-11)
- https://www.microsoft.com/en-us/research/publication/guidelines-for-human-ai-interaction/ (checked 2026-11)
- https://platform.claude.com/docs/en/build-with-claude/refusals-and-fallback.md (checked 2026-11)
- https://platform.claude.com/docs/en/api/rate-limits.md (checked 2026-11)
- https://platform.claude.com/docs/en/build-with-claude/effort.md (checked 2026-11)
- https://letsdatascience.com/news/consumers-demand-control-over-ai-features-and-data-c11fbbfb (checked 2026-11)
- Anthropic `claude-api` skill reference (cached 2026-11-03) — thinking display defaults

- Anthropic `claude-api` skill reference (cached 2026-11-03) — thinking display modes (`omitted` default, `summarized`, `updates` beta), streaming helpers
- https://discord.com/developers/docs/interactions/receiving-and-responding — 3-second initial response window and deferred responses (not re-checked 2026-12-01)

## Related
- [[AI Feature Ideas Users Love and Hate]] · [[Claude API from .NET]] · [[Claude API from TypeScript]]
- [[Structured Outputs and Tool Use]] · [[Evaluating AI Features - Evals and Golden Sets]] · [[Voice and Vision Features]]
- [[UI Patterns That Keep Users]] · [[Laws of UX]] · [[Motion and Micro-interactions]] · [[Accessibility Checklist]]
- [[MVVM and Dependency Injection]] · [[AI-Powered Apps MOC]]

- [[Discord Bot UX - Commands, Components V2, Modals and Embeds]] · [[Sleek SaaS and Web App UI References]] · [[Sleek Mobile App UI References]] · [[What Makes a UI Feel Sleek - Patterns and Recipes]]
- [[Chat Memory and Long Conversations]] — memory UX (visible writes, memory page, temporary chat) · [[Document Extraction Pipelines - PDFs, Receipts and Forms]] — review screens for extracted data
