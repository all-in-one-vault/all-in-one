---
created: 2026-11-27
updated: 2026-12-01
tags: [software, ai, agents]
source: claude-chat
cssclasses: [sec-ai]
type: guide
summary: "When an AI feature should be an agent, and how to build it with Anthropic's four options (manual loop, Tool Runner, Managed Agents, Agent SDK): comparison table, TypeScript and C# code, Managed Agents sessions/budgets/permissions, desktop relay pattern, context management and a safety checklist."
use-when: ["deciding whether a feature needs an agent at all", "choosing between your own tool loop, the Tool Runner, Managed Agents and the Agent SDK", "building an agent that acts on the user's own PC", "running a scheduled or long cloud job with Claude", "capping agent cost and blast radius"]
stack: [claude-api, typescript, csharp]
level: advanced
verified: 2026-11-28
---

# Building Agents: Tool Loop vs Managed Agents vs Agent SDK

> [!summary] TL;DR
> - Most app features are **not** agents: a single call or a workflow your code orchestrates is cheaper, faster and easier to test.
> - **Acting on the user's PC** (files, settings, games) → Messages API loop (manual or Tool Runner); tools must run locally.
> - **Cloud background jobs** (research, nightly processing, scheduled runs) → **Managed Agents** (beta): Anthropic hosts the loop and a per-session sandbox; tokens + $0.08 per running session-hour; not ZDR/HIPAA eligible.
> - **Your own dev/CI automation** → Claude Agent SDK (TS/Python only, no C#).
> - Safest consumer shape: **the AI proposes, the user approves, deterministic code executes with undo**. Cap iterations, tokens and time.

## Use this note when
- A feature looks multi-step ("organise my Downloads", "build profiles for my game library", "research 10 monitors").
- You need to pick a harness and hosting model, or set budgets and permissions for one.
- Read instead: [[Structured Outputs and Tool Use]] for tool basics, [[Claude Code Skills and Plugins for Your Own Workflow]] for agents that help *you* build, [[Privacy, Safety and Prompt Injection Defences]] for injection defences.

## Do you even need an agent?

Anthropic's own guidance is to start with the simplest tier. Check all four before building one:
- **Complexity:** the task is multi-step and hard to script in advance.
- **Value:** the result justifies higher cost and latency.
- **Viability:** the model is good at this kind of task.
- **Cost of error:** mistakes can be caught and undone (tests, previews, undo).

Most app features ("summarise", "classify", "explain this error") are a single call or a fixed workflow you orchestrate in code. Reserve agents for things like "organise my Downloads folder", "build a per-game profile set from my library", or "research these 10 monitors and fill a comparison table".

| Tier | Example | Who decides the next step |
|---|---|---|
| Single call | Explain this error | Nobody: one request |
| Workflow | Extract receipt → validate → categorise → save | Your code |
| Agent | Tidy Downloads: list, inspect, group, propose | The model, within the tools you give it |

## The four options

| | 1. Manual tool loop | 2. Tool Runner (SDK helper) | 3. Claude Managed Agents | 4. Claude Agent SDK |
|---|---|---|---|---|
| What it is | Your `while (stop_reason == "tool_use")` loop over `POST /v1/messages` | The normal Anthropic SDK runs that loop for tools you define | Anthropic-hosted agent harness with a per-session sandbox | Claude Code's harness as a library |
| Package | `Anthropic` (C#) / `@anthropic-ai/sdk` | Same, `client.beta.messages.toolRunner` / `client.Beta.Messages.ToolRunner` | Same SDKs, `client.beta.agents/environments/sessions` (REST, beta) | `@anthropic-ai/claude-agent-sdk` (TS), `claude-agent-sdk` (Python) |
| Who runs the loop | You | SDK, in your process | Anthropic | SDK, in your process (bundles a Claude Code binary) |
| Who hosts tool execution | You | You | Anthropic cloud sandbox (or a self-hosted sandbox) | You (your machine/server) |
| Built-in tools | None | None | Bash, file ops, web search/fetch, MCP, Skills | Read/Write/Edit, Bash, Glob/Grep, WebSearch/WebFetch, MCP, subagents, hooks, permissions |
| Status | GA | Beta | Beta (`managed-agents-2026-04-01`, set by SDK) | Released (Anthropic Commercial Terms) |
| Extra cost | Tokens | Tokens | Tokens + **$0.08 per session-hour** while running (+ $10/1,000 web searches) | Tokens |
| C# support | Yes | Yes (`BetaToolRunner`) | Yes (beta namespaces) | **No C# package**; run the CLI as a subprocess (`claude -p --output-format json`) |
| Data retention | ZDR-eligible features apply | Same | **Not ZDR or HIPAA eligible**; sessions persist until you delete them | Your infrastructure |

> [!note] Tool Runner ≠ Agent SDK
> The Tool Runner is a thin helper in the regular API SDK that loops over **your** tools. The Agent SDK is the whole Claude Code harness with built-in file and shell tools. Neither hosts anything; Managed Agents is the only option where Anthropic hosts the loop and the sandbox.

## Decision guide

| If… | Then |
|---|---|
| Tools must touch the user's PC (files, registry, display, games) | Option 1 or 2, loop on your backend or in the app with BYOK; tools execute locally |
| You want no beta dependency or a control flow the runner hooks don't fit | Option 1 |
| You just want the loop handled, with approval hooks | Option 2 |
| Long-running cloud job, file mounts, a schedule, or versioned agent configs | Option 3 |
| One deliverable that must meet a bar ("until it's right") | Option 3 with **outcomes** (a grader iterates against your rubric) |
| Work that fans out over many items/sources | Option 3 with multiagent **workflows** (they use tokens; set a session budget) |
| You need ZDR or HIPAA | Option 1 or 2 |
| Automating your own repo, release notes, CI fixes | Option 4 (or Claude Code itself) |

> [!warning] Agent SDK login rule
> Unless Anthropic has approved it, third-party products may not offer claude.ai login or claude.ai rate limits, including agents built on the Agent SDK. Use API-key authentication. Branding: "Powered by Claude" style is fine; don't call your product "Claude Code".

## Option 2 in practice: a "tidy my Downloads" agent (TypeScript)

Not run — check before use.
```ts
import Anthropic from "@anthropic-ai/sdk";
import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import path from "node:path";

const ROOT = path.resolve(process.env.USERPROFILE!, "Downloads");
const inRoot = (p: string) => {
  const f = path.resolve(ROOT, p);
  const rel = path.relative(ROOT, f);
  if (rel.startsWith("..") || path.isAbsolute(rel)) throw new Error("outside root");
  return f;
};
const planned: { from: string; to: string }[] = [];

const listFiles = betaZodTool({
  name: "list_files",
  description: "List files (name, size, modified) in a folder under Downloads. Read-only.",
  inputSchema: z.object({ folder: z.string().default(".") }),
  run: async ({ folder }) => JSON.stringify(await listDir(inRoot(folder))),
});

const proposeMove = betaZodTool({
  name: "propose_move",
  description: "Add a move to the plan. Nothing moves until the user approves the whole plan.",
  inputSchema: z.object({ from: z.string(), to: z.string() }),
  run: async ({ from, to }) => { inRoot(from); inRoot(to); planned.push({ from, to }); return "queued"; },
});

const client = new Anthropic();
const final = await client.beta.messages.toolRunner({
  model: "claude-opus-5-5",
  max_tokens: 32000,
  output_config: { effort: "medium" },
  max_iterations: 25,                                   // hard cap on loop length
  tools: [listFiles, proposeMove],
  messages: [{ role: "user", content: "Group my Downloads into Installers, Images, Documents, Archives. Propose moves only." }],
});

showPlanForApproval(planned);   // user reviews a table, then YOUR code performs the moves, with undo
```

Design points: tools are scoped to one folder (checked with `path.relative`, not `startsWith`, which `Downloads2` would pass), the agent can only **propose**, and deterministic code performs the change after approval. That pattern (plan by AI, execute by code) is the safest agent shape for consumer apps. Check `final.stop_reason` when the cap is hit.

## Option 1 in a desktop app: the relay pattern (C# + your server)

The key lives on your server, but the tools must run on the user's PC. Run the loop on the server and relay tool calls to the client, or run the loop in the client against your proxy that only forwards whitelisted requests.

```mermaid
sequenceDiagram
  participant App as WPF app (tools)
  participant API as Your ASP.NET Core proxy (key)
  participant C as Claude API
  App->>API: POST /agent/step {sessionId, toolResults}
  API->>C: messages.create (server-owned tools, prompt, caps)
  C-->>API: tool_use blocks
  API-->>App: pending tool calls (validated names only)
  App->>App: confirm with user, run locally, capture results
  App->>API: POST /agent/step {toolResults}
```

Not run — check before use.
```csharp
// Server side: one step of the loop. History lives server-side, keyed by session and user.
app.MapPost("/api/agent/step", async (StepRequest req, HttpContext http, AnthropicClient claude, IAgentStore store) =>
{
    var s = await store.LoadAsync(req.SessionId, http.User.Identity!.Name!);   // bind session to the verified user
    if (s.Turns >= 20 || s.SpentUsd >= s.CapUsd) return Results.StatusCode(402);
    if (req.ToolResults is { Count: > 0 }) s.Messages.Add(new UserMessageParam { Content = req.ToolResults.ToParams() });

    var response = await claude.Messages.Create(new MessageCreateParams
    {
        Model = "claude-opus-5-5",
        MaxTokens = 8000,
        OutputConfig = new OutputConfig { Effort = Effort.Medium },
        System = new List<TextBlockParam> { new() { Text = Prompts.Tidy, CacheControl = new CacheControlEphemeral() } },
        Tools = ToolCatalog.Tidy,                       // server decides the tool list
        Messages = s.Messages,
    });
    s.Messages.Add(new AssistantMessageParam { Content = response.Content.ToEchoParams() });   // keep thinking signatures
    s.Turns++; s.SpentUsd += Cost.Of(response);
    await store.SaveAsync(s);

    var calls = response.Content.Select(b => b.Value).OfType<ToolUseBlock>()
        .Where(tu => ToolCatalog.IsAllowed(tu.Name))
        .Select(tu => new PendingCall(tu.ID, tu.Name, tu.Input)).ToList();
    return Results.Ok(new StepResponse(response.StopReason, calls, response.Content.TextOnly()));
});
```

`ToParams`, `ToEchoParams`, `TextOnly`, `Cost.Of` are your helpers (the C# echo rules are in [[Structured Outputs and Tool Use]]). The client re-validates every pending call before running it and never trusts the server blindly either.

## Option 3 in practice: Managed Agents flow

Create the agent **once** (it is a stored, versioned config) in a setup script or with `ant apply` from version-controlled files, store its id, then start a session per run:

Not run — check before use.
```ts
// setup.ts (run once; store the ids)
const environment = await client.beta.environments.create({
  name: "reports-env",
  config: { type: "cloud", networking: { type: "limited", allow_package_managers: true, allow_mcp_servers: true } },
});

const agent = await client.beta.agents.create({
  name: "Monitor Research",
  model: "claude-opus-5-5",
  system: "You research PC monitors and write a sourced comparison table in Markdown.",
  tools: [{
    type: "agent_toolset_20260401",
    default_config: { enabled: true, permission_policy: { type: "auto" } },
    configs: [{ name: "web_search", enabled: true }, { name: "web_fetch", enabled: true }],   // this job needs the web
  }],
});
```

Not run — check before use.
```ts
// run.ts (every run)
const session = await client.beta.sessions.create({
  agent: { type: "agent", id: AGENT_ID, version: AGENT_VERSION },
  environment_id: ENV_ID,
  budget: { type: "limit", max_list_cost: { amount: "300", currency: "USD" } },   // minor units: $3.00 hard cap
});

const stream = await client.beta.sessions.events.stream(session.id);   // open the stream BEFORE sending
await client.beta.sessions.events.send(session.id, {
  events: [{ type: "user.message", content: [{ type: "text", text: "Compare managed Postgres hosts for a 10 GB database under $50 a month." }] }],
});

loop: for await (const ev of stream) {
  switch (ev.type) {
    case "agent.message":
      for (const b of ev.content) if (b.type === "text") process.stdout.write(b.text);
      break;
    case "agent.tool_use":
    case "agent.mcp_tool_use":
      if (ev.evaluated_permission === "ask") {
        await client.beta.sessions.events.send(session.id, {
          events: [{ type: "user.tool_confirmation", tool_use_id: ev.id, result: (await approve(ev)) ? "allow" : "deny" }],
        });
      }
      break;
    case "session.status_idle":
      if (ev.stop_reason.type !== "requires_action") break loop;   // done, or budget_reached
      break;
    case "session.status_terminated":
      break loop;
  }
}
```

Key facts:
- `model`, `system` and `tools` live on the **agent**, not the session. Updating an agent bumps its version; running sessions keep their pinned version.
- **Permission policies:** `always_allow`, `always_ask`, `auto` (runs, denies high-risk, or pauses when indeterminate). When nobody is watching, answer `deny`; never auto-allow every paused call.
- **Session budgets** are hard, dollar caps at list price (web searches $10/1,000 and runtime $0.08/hour count). A session at its cap goes `idle` with `budget_reached`, history kept. Set at create time only.
- **Credentials** go in **vaults** (substituted at egress), so the sandbox never holds the raw secret.
- **Scheduled deployments** fire sessions on cron; **outcomes** let a grader iterate the agent against a rubric; **multiagent workflows** fan work out to sub-agents (set a budget, and say in the system prompt when to use them).
- Delete sessions you don't need: they are retained server-side until you do. Don't call `agents.create()` in the request path.
- Not available on Bedrock, Vertex AI or Foundry; Claude Models on Google Cloud (Anthropic managed) supports it (Anthropic skill reference, cached 2026-11-03).

## Option 4 in practice: Agent SDK (TypeScript)

Not run — check before use.
```ts
import { query } from "@anthropic-ai/claude-agent-sdk";

for await (const message of query({
  prompt: "Read CHANGELOG.md and draft release notes in docs/release.md",
  options: { allowedTools: ["Read", "Edit", "Glob"], permissionMode: "acceptEdits" },
})) {
  if (message.type === "result") console.log("Done:", message.subtype);
}
```

Needs Node 18.14+; the npm package bundles the Claude Code binary through optional dependencies (an install with `--omit=optional` gets none). It reads `ANTHROPIC_API_KEY` from the environment and doesn't load `.env` files itself. Great for your own tooling (release notes, test fixing in CI); usually the wrong fit inside a consumer desktop app, because it brings a full coding agent with shell access. From C#, shell out to `claude -p "..." --output-format json` and parse the result.

## Context management for long agents

| Tool | What it does | Notes |
|---|---|---|
| Compaction (beta `compact-2026-01-12`) | Summarises earlier context server-side near a trigger (default 150K tokens) | Append the **full** `response.content` each turn |
| Context editing (beta `context-management-2025-06-27`) | Clears old tool results (`clear_tool_uses_20250919`) or thinking (`clear_thinking_20251015`) | Clearing, not summarising |
| Task budget (beta `task-budgets-2026-03-13`) | Tells the model its token budget so it paces itself (min 20,000) | Advisory; `max_tokens` is still the hard cap |
| Message threads (beta `message-threads-2026-08-12`) | API keeps the conversation briefly; send only new messages | Not with compaction or batches; keep your own copy |
| Memory tool `memory_20250818` | Model reads/writes files you store | You implement storage; scope it per user |
| Append-only history | Editing earlier turns invalidates later thinking blocks on 5.5 models | Use mid-conversation `system` messages for new instructions |

## Agent cost and latency rules of thumb
- Lower effort = fewer, more consolidated tool calls. Run sub-agents and bulk readers at `low` on Haiku 5.5 or Sonnet 5.5.
- Cache the system prompt and tool list (stable order!); add automatic caching for the growing tail.
- Return compact tool results (IDs, counts, summaries), not whole files.
- Parallel tool calls cut round trips; return all results in one message.
- Judge cost per completed task, including retries and the user's approval time.

## Loop rules that changed with the 5.5 models (checked 2026-11-28)

| Rule | What breaks if you ignore it | Do this |
|---|---|---|
| Forced `tool_choice` (`any` / `tool`) returns **400** on Opus 5.5, Sonnet 5.5, Fable 5.1/5.2 | Old "force the first call" loops fail on the first request | `tool_choice: auto` + a prompt line naming the tool, `strict: true` on the tool, or structured outputs when you only wanted JSON |
| Thinking can't be disabled on Opus 5.5 (effort default is **`medium`**) | `thinking: {type: "disabled"}` is a 400 | Omit `thinking`; set `output_config.effort` explicitly (`low` for sub-steps) |
| Thinking blocks are tied to the model and conversation (preserved thinking) | Editing or reordering earlier turns silently drops reasoning; switching models mid-loop loses it | Keep history **append-only**; add new instructions as a mid-conversation `system` message |
| Echo the whole assistant turn | Dropping thinking/tool blocks breaks the next request | Append `response.content` as-is (C#: rebuild each block as its `*Param`, keeping `Signature`) |
| Streaming + client tools | Large tool inputs arrive in one burst after buffering | `eager_input_streaming: true` on each tool, then validate the parsed input yourself |
| Refusals | `stop_reason: "refusal"` with empty content | Check `stop_reason` before reading `content`; on Opus/Sonnet 5.5 send `fallbacks: "default"` with beta `server-side-fallback-2026-07-01` |
| Parallel calls | Splitting results across messages teaches the model to stop parallelising | Return **all** `tool_result` blocks in one user message; failed tools get `is_error: true` |

> [!note] Anthropic's default for "an agent"
> Anthropic's own guidance now defaults agents (model chooses its own tool calls over several turns) to **Managed Agents** unless you need ZDR/HIPAA, a platform without it, or tools that must run where Anthropic can't reach — which is exactly the desktop case. For a Windows utility the relay pattern stays the right answer; for website/back-office jobs, try Managed Agents first.

## Worked example

**Feature:** "Tidy this folder" in an example Windows file-organiser app — the agent looks at a folder the user picked (say, a messy Downloads or photo dump) and proposes a move and a clearer name for each file. Decision walk-through:

1. **Is it an agent?** Complexity: yes (unknown number of files, mixed types, some already well named). Value: saves 20+ minutes of dragging. Viability: grouping by content and date is something the model does well. Cost of error: low, because the output is a plan the user approves and every move is revertible. → Agent is justified, but small.
2. **Which option?** Tools must read the local folder → Option 1 relay (key on your ASP.NET Core proxy, tools in the WPF app). Managed Agents can't see the PC; the Agent SDK has no C# package and brings a shell.
3. **Tools (smallest set):** `list_files` (read-only: names, types, dates inside the chosen folder only), `get_file_info(name)` (read-only: size, date taken, page count), `propose_move(file, target_folder, new_name, reason)` (adds to a plan). No write tool exists.
4. **Caps:** 15 turns, $0.25 per session, 3-minute wall clock; the proxy returns 402 past either cap.
5. **Client side — running pending calls.** Not run — check before use.

```csharp
public sealed class AgentRelayClient(HttpClient http, IFileCatalog files)   // scoped to the folder the user picked
{
    private readonly List<ProposedMove> _plan = [];

    public async Task<IReadOnlyList<ProposedMove>> RunAsync(string sessionId, CancellationToken ct)
    {
        List<ToolResultDto> results = [];
        for (int step = 0; step < 15; step++)
        {
            var res = await http.PostAsJsonAsync("/api/agent/step", new { sessionId, toolResults = results }, ct);
            if (res.StatusCode == System.Net.HttpStatusCode.PaymentRequired) break;   // server cap reached
            var stepResp = (await res.Content.ReadFromJsonAsync<StepResponse>(cancellationToken: ct))!;
            if (stepResp.StopReason != "tool_use") break;                              // end_turn, refusal, max_tokens

            results = [];
            foreach (var call in stepResp.Calls)
            {
                // Re-validate locally: the server is trusted for the key, not for what runs on this PC.
                results.Add(call.Name switch
                {
                    "list_files" => Ok(call.Id, files.Summaries()),
                    "get_file_info" when call.Input.TryGetProperty("name", out var n) && files.Has(n.GetString()!)
                        => Ok(call.Id, files.Info(n.GetString()!)),
                    "propose_move" => AddToPlan(call),
                    _ => Error(call.Id, "unknown or invalid tool call"),
                });
            }
        }
        return _plan;   // shown as a table: Apply all / Apply selected / Cancel
    }

    private ToolResultDto AddToPlan(PendingCall call)
    {
        var p = call.Input.Deserialize<ProposedMove>(JsonOptions.Web);
        if (p is null || !files.Has(p.File)) return Error(call.Id, "unknown file");
        if (!IsSafeName(p.TargetFolder) || !IsSafeName(p.NewName)) return Error(call.Id, "names must be plain, no paths");
        _plan.Add(p);
        return Ok(call.Id, "queued");
    }

    // One path segment only: no separators, no "..", no invalid characters, sensible length.
    private static bool IsSafeName(string s) =>
        s.Length is > 0 and <= 80 && s is not "." and not ".." && s.IndexOfAny(Path.GetInvalidFileNameChars()) < 0;

    private static ToolResultDto Ok(string id, object value) => new(id, JsonSerializer.Serialize(value), IsError: false);
    private static ToolResultDto Error(string id, string msg) => new(id, msg, IsError: true);
}
```

6. **Approval UI.** A grid with one row per proposed move (file, new folder, new name, reason, a checkbox). **Apply selected** moves files through the normal file service, recording each move in an operation log tagged `source = ai-plan`, so a single "Undo tidy-up" puts everything back.
7. **Cost.** A 40-file folder is ~3 tool round trips plus ~40 `propose_move` calls in parallel batches; at Opus 5.5 medium effort that is roughly 30k input (mostly cached) and 6k output tokens, about **$0.15**. Try Sonnet 5.5 against the same eval tasks before switching.
8. **Eval.** Whole-task evals: 10 fake folders (photos only, mixed downloads, invoices, already tidy) with a rubric — no moves for files not in the list, no paths outside the chosen folder, already-tidy files left alone, reasons under 25 words ([[Evaluating AI Features - Evals and Golden Sets]]).

**Same app, different job:** a weekly "new file formats and camera RAW support" digest for the app's website has no local tools, runs on a schedule and needs the web → a Managed Agents scheduled deployment with web search on, a $2 session budget, and output written to a file your site build picks up.

## Agent safety checklist

- [ ] Least privilege: the smallest tool set, scoped paths, no generic shell or HTTP tool.
- [ ] Plan/approve/execute split for anything destructive; undo for everything you can.
- [ ] Iteration cap, token cap (task budgets, session budgets), and a wall-clock timeout.
- [ ] Treat every tool result as untrusted input ([[Privacy, Safety and Prompt Injection Defences]]).
- [ ] Session ids bound to the verified user; history stored server-side.
- [ ] Log every tool call with arguments for support and debugging.
- [ ] Evals on whole tasks, not single turns ([[Evaluating AI Features - Evals and Golden Sets]]).

## What great looks like

| Area | Bar |
|---|---|
| Justified | The four checks pass: the task is multi-step and hard to script, worth the cost, within the model's ability, and errors are recoverable |
| Right option | Local actions → Messages API loop with local tools; hosted jobs → Managed Agents; your own dev automation → Agent SDK; written down with the reason |
| Tool surface | Few task-shaped tools; read tools free, write tools confirmed; identities from the session, not tool arguments |
| Hard limits | Iteration cap, token/task budget, wall-clock timeout, and (Managed Agents) a session dollar budget |
| Approvals | Permission policy chosen per tool; unattended runs deny paused calls; humans see a plan or diff before irreversible steps |
| History | Append-only; full assistant content echoed; compaction/context editing for long runs |
| Observability | Every step logged (tool, args redacted, duration, result size, error); session id linked from your own job record |
| Evals | Trajectory checks (right tools, no forbidden tools, ≤ N calls) and end-state checks on fixtures, run ≥ 5 times per case (pass^k) |
| Recovery | Re-runnable jobs (idempotent writes); clear user message on budget reached, refusal, or timeout |
| Data | Retention known per option (Managed Agents sessions persist until deleted; not ZDR/HIPAA eligible) |

## Python: a Managed Agents session with a custom tool that runs on your server

Not run — check before use. The agent is created once in setup (or with `ant apply`), its id stored; each job creates a session. Custom tools let the agent ask **your** server to do something (look up a subscription, create a ticket) without giving the sandbox your credentials. Event names follow Anthropic's Python Managed Agents reference.

```python
import json, os, anthropic
client = anthropic.Anthropic()
AGENT_ID, AGENT_VERSION, ENV_ID = os.environ["AGENT_ID"], int(os.environ["AGENT_VERSION"]), os.environ["ENV_ID"]

def run_custom_tool(name: str, args: dict, ctx: dict) -> str:
    if name == "get_subscription":
        return json.dumps(subscriptions.for_user(ctx["user_id"]))        # identity from OUR context, not from args
    if name == "create_ticket":
        return json.dumps(tickets.create(ctx["user_id"], summary=args["summary"][:500], priority="normal"))
    return json.dumps({"error": f"unknown tool {name}"})

def run_job(user_id: str, request: str) -> str:
    session = client.beta.sessions.create(
        agent={"type": "agent", "id": AGENT_ID, "version": AGENT_VERSION},
        environment_id=ENV_ID,
        title=f"support:{user_id[:8]}",
        budget={"type": "limit", "max_list_cost": {"amount": "150", "currency": "USD"}},   # minor units: $1.50 hard cap
    )
    out = []
    with client.beta.sessions.events.stream(session_id=session.id) as stream:          # open the stream first
        client.beta.sessions.events.send(session_id=session.id, events=[
            {"type": "user.message", "content": [{"type": "text", "text": request}]}])
        for ev in stream:
            if ev.type == "agent.message":
                out += [b.text for b in ev.content if b.type == "text"]
            elif ev.type == "agent.custom_tool_use":
                result = run_custom_tool(ev.name, ev.input, {"user_id": user_id})
                client.beta.sessions.events.send(session_id=session.id, events=[{
                    "type": "user.custom_tool_result", "custom_tool_use_id": ev.id,
                    "content": [{"type": "text", "text": result}]}])
            elif ev.type in ("agent.tool_use", "agent.mcp_tool_use") and ev.evaluated_permission == "ask":
                client.beta.sessions.events.send(session_id=session.id, events=[{
                    "type": "user.tool_confirmation", "tool_use_id": ev.id, "result": "deny"}])   # unattended: deny
            elif ev.type == "session.status_idle":
                if ev.stop_reason.type != "requires_action":   # end_turn, budget_reached, ...
                    break
            elif ev.type == "session.status_terminated":
                break
    return "".join(out)
```

Agent config (in setup): `model: "claude-opus-5-5"`, a system prompt scoped to support, the `agent_toolset_20260401` with `web_search`/`web_fetch` **disabled** (this job doesn't need the web), and two `custom` tools (`get_subscription`, `create_ticket`) with clear descriptions. Session ids go into your ticket record; delete sessions you no longer need (they're retained until deleted).

### Python: manual loop with hard caps (Messages API)

Not run — check before use. For tools that must run locally (files, settings, a game's config) or when you host the loop.

```python
def run_loop(messages, tools, execute, *, max_turns=8, max_output_tokens=40_000):
    used = 0
    for turn in range(max_turns):
        with client.messages.stream(model="claude-opus-5-5", max_tokens=8_000,
                                    output_config={"effort": "medium"}, tools=tools, messages=messages) as s:
            r = s.get_final_message()
        used += r.usage.output_tokens
        messages.append({"role": "assistant", "content": r.content})          # echo everything, unchanged
        if r.stop_reason in ("refusal", "max_tokens"):
            return r, "stopped:" + r.stop_reason
        if r.stop_reason == "pause_turn":
            continue                                                          # server tool paused; send back as-is
        if r.stop_reason != "tool_use":
            return r, "done"
        results = [execute(b) for b in r.content if b.type == "tool_use"]    # each returns a tool_result dict
        messages.append({"role": "user", "content": results})                 # all results in ONE message
        if used > max_output_tokens:
            return r, "stopped:budget"
    return r, "stopped:max_turns"
```

`execute()` validates each input against its schema and your own rules (paths inside a root, ids owned by the user) and returns `{"type": "tool_result", "tool_use_id": ..., "content": ..., "is_error": bool}`; write tools return a *proposal* the UI confirms rather than acting.

## Second worked example — a Discord bot's support agent on Managed Agents

**Bot:** a paid Discord bot. Server owners open `/support` with problems like "my reaction roles stopped working". Today a human reads logs and config; the goal is an agent that investigates and either explains the fix or files a ticket with evidence.

1. **Is it an agent?** Yes: the path differs per problem (check permissions, read config, look at recent error logs, compare with known issues), and errors are recoverable because the agent only reads and proposes.
2. **Option.** Managed Agents: the bot team doesn't want to host a loop or sandbox; jobs take 1–3 minutes; history in the Console helps support staff.
3. **Tools.** Custom tools served by the bot's backend: `get_guild_config(guild)`, `get_recent_errors(guild, limit≤50)`, `check_bot_permissions(guild, channel)`, `search_known_issues(text)`, `create_ticket(summary, evidence)`. The backend checks that the session belongs to that guild before answering (the `guild` argument is compared with the session's own record). Web tools are off.
4. **Permissions.** Read tools `always_allow`; `create_ticket` `always_ask`, answered by the server owner via a button in Discord.
5. **Limits.** Session budget $1.50; system prompt says to stop after 10 tool calls and summarise; per-guild 5 support sessions per day.
6. **Output.** One message: likely cause, evidence (which permission is missing, which error), the fix steps in Discord's UI terms, and a "Create ticket" button if unresolved.
7. **Evals.** 40 recorded support cases replayed against fixture backends; checks: right cause in the summary, no write tool without approval, ≤ 10 tool calls, pass in 5 of 5 runs for the 25 common cases.
8. **Cost.** Typical session ≈ 60K input (mostly cached) + 3K output on Opus 5.5 plus a few minutes of session runtime ≈ $0.10–0.30 per support case — far below a human's time, and capped ([[Discord Bot Monetisation and Growth]]).

## Common AI mistakes with this topic

| Mistake | Fix |
|---|---|
| Building an agent for a one-shot classification | Single call with structured output |
| Calling `agents.create()` on every request | Create once; store id and version |
| Sending the message before opening the session stream | Stream first, then send |
| Auto-allowing every paused tool call in unattended runs | Deny when nobody is watching |
| Giving the sandbox raw API keys | Vault credentials or host-side custom tools |
| Trusting a tool's `user_id`/`guild` argument | Check against the session's own identity |
| No budget or turn cap | Session budget + turn cap + timeout |
| Editing history mid-loop to "clean up" | Append-only; compaction or context editing |
| Forced `tool_choice` to kick off the loop on Opus/Sonnet 5.5 | `auto` + instruction |
| Testing an agent once and shipping | Repeat runs, trajectory checks, fixtures |

## Pitfalls

| Mistake | Fix |
|---|---|
| Building an agent for a one-shot task | Single call or coded workflow |
| `agents.create()` on every run | Create once, store id/version, `sessions.create` per run |
| Sending events before opening the stream | Open the stream first (or concurrently) |
| Auto-allowing every paused tool call | Deny when unattended; ask a person otherwise |
| `startsWith(ROOT)` path checks | `path.relative` / canonical paths |
| Letting the agent execute deletes directly | Propose → approve → deterministic code with undo |
| Using the Agent SDK inside a consumer app | Messages API loop with scoped tools |
| No budget on fan-out workflows | Session budget at create time |
| Forcing the first tool call with `tool_choice: any` on 5.5 models | `auto` + prompt + `strict: true` |
| Rewriting earlier turns to "clean up" history | Append-only; mid-conversation `system` messages for new instructions |
| Trusting server-relayed tool calls on the client | Re-validate names and arguments locally before running anything |

## FAQ

**Is a "smart assistant" with three tools an agent?**
Yes, if the model decides which tool to call next over several turns. If your code always calls the same steps in the same order, it is a workflow — build it as one, it is cheaper and easier to test.

**Can Managed Agents act on my user's PC?**
No. Its tools run in an Anthropic-hosted (or self-hosted) sandbox, not on the user's machine. For desktop actions use the relay pattern with tools in your app.

**Can I use the Claude Agent SDK from C#?**
There is no C# package. Shell out to the CLI (`claude -p "..." --output-format json`) for your own tooling, or use the Messages API Tool Runner (`BetaToolRunner`) for app features ([[Claude API from .NET]]).

**How do I stop an agent running up a big bill?**
Combine a loop cap (`max_iterations` or your own counter), a per-session dollar cap on your server, a task budget for pacing, and for Managed Agents a session budget set at create time ([[Keys, Cost Control and Abuse Prevention for Paid Apps]]).

**Should the agent be allowed to delete or move files?**
Only through a plan the user approves, executed by your deterministic code with undo. Give the model `propose_*` tools, not `delete_*` tools.

**What effort should agent loops use on Opus 5.5?**
Set it explicitly: `medium` is the default on Opus 5.5 and a good start for multi-step work; drop to `low` for sub-agents and bulk readers, and only raise to `high` when your whole-task evals show a gain.

**Where should the conversation history live?**
On your server, keyed by session and the verified user, for the relay pattern; Managed Agents keeps it server-side until you delete the session. Never let the client send arbitrary history for the server to forward.

**Do I need MCP to build an agent?**
No. MCP is how you expose tools to *other* hosts (Claude Desktop, Claude Code). Inside your own app, define tools directly in the Messages API ([[MCP for App Developers]]).

**Is Managed Agents available on cloud platforms?**
Not on Amazon Bedrock, Vertex AI or Microsoft Foundry; Anthropic's reference says Claude Models on Google Cloud (Anthropic managed) supports it. Check the platform-availability table before committing.

**How do I keep secrets out of a Managed Agents sandbox?**
Vault `environment_variable` credentials (substituted at egress, so the sandbox sees a placeholder) or custom tools that run on your server. Never paste keys into the system prompt or a mounted file.

**Can a Managed Agent run on a schedule?**
Yes, scheduled deployments fire sessions on a cron cadence with per-run records; for a single checkable deliverable, kick off with an outcome rubric so a grader iterates the agent until it passes.

**What rate limits apply to Managed Agents?**
Separate from Messages API limits: 300 create requests and 1,200 read requests per minute per organisation (rate-limits page, checked 2026-12-01).

## Unverified / changes fast
- The cost figure in the worked example (~$0.15 for a 40-file folder) is arithmetic from list prices, not measured.
- Whether `max_iterations` is honoured identically by the C# `BetaToolRunner`.
- Managed Agents is beta: event names, permission policy shapes and pricing can change.
- `max_iterations` naming and behaviour across TS SDK versions.
- The C# relay helpers are sketches; the server endpoint shape is yours to define.
- Agent SDK Node version floor and packaging as quoted from its docs.

- Python event attribute names (`ev.stop_reason.type`, `ev.evaluated_permission`) follow Anthropic's skill reference (cached 2026-11-03); check the installed SDK.
- Discord support-agent cost range is an estimate from list prices plus the documented $0.08 per session-hour runtime.

## Real-world references
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — Cline, Continue and Claude Code's official plugins show real tool loops, approval prompts and path scoping.
- [[Architecture Case Studies - Web, Backend and SaaS]] — Stripe idempotency keys, useful for agent steps that must not run twice.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — why destructive automation needs a plan/approve/undo split.
- [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] — backoff with jitter and circuit breakers for agent retries.
- Anthropic, "Building effective agents": https://www.anthropic.com/engineering/building-effective-agents
- Managed Agents overview: https://platform.claude.com/docs/en/managed-agents/overview
- Agent SDK overview: https://code.claude.com/docs/en/agent-sdk/overview
- Tool use overview: https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview

## Sources
- https://code.claude.com/docs/en/agent-sdk/overview — Agent SDK, login rule (checked 2026-11)
- https://code.claude.com/docs/en/agent-sdk/quickstart.md (checked 2026-11)
- https://platform.claude.com/docs/en/managed-agents/overview.md — agents, sessions, environments (checked 2026-11)
- https://platform.claude.com/docs/en/about-claude/pricing.md — session-hour price (checked 2026-11)
- https://platform.claude.com/docs/en/api/rate-limits.md (checked 2026-11)
- https://platform.claude.com/docs/en/build-with-claude/effort.md (checked 2026-11)
- Anthropic `claude-api` skill reference (cached 2026-11-03) — four-option table, session budgets, permission policies, context tools

- Anthropic `claude-api` skill, `python/managed-agents/README.md` and `shared/managed-agents-core.md` (cached 2026-11-03) — sessions, custom tool events, permission confirmations, session budgets, settle events
- https://platform.claude.com/docs/en/api/rate-limits.md — Managed Agents endpoint limits (checked 2026-12-01)

## Related
- [[Structured Outputs and Tool Use]] · [[Claude API from TypeScript]] · [[Claude API from .NET]]
- [[MCP for App Developers]] · [[Claude Code Skills and Plugins for Your Own Workflow]]
- [[Privacy, Safety and Prompt Injection Defences]] · [[UX Patterns for AI Features]]
- [[Background Jobs and Queues]] · [[File Utilities Build Guide]] · [[AI-Powered Apps MOC]]

- [[Discord Bot Architecture and Scaling]] · [[Discord Bot Monetisation and Growth]] · [[Webhooks Receiving and Sending Reliably]]
- [[Computer Use and Browser Agents]] — agents that drive a browser or desktop through the 2026-08-01 toolsets
