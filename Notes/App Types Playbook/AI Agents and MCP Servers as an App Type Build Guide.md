---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [software, app-types, ai, agents, mcp]
source: claude-chat
cssclasses: [sec-apptypes]
type: guide
summary: "Treat an AI agent or MCP server as the product itself: the five shapes (local MCP server shipped with an app, remote MCP SaaS, Claude Code plugin/skill pack, standalone agent app, agent inside a bot), how each is distributed (MCP Registry server.json, MCPB bundles, connector directories, plugin marketplaces), pricing and cost control, trust and safety rules, and a remote MCP server with licence keys and rate limits. Links to the AI-Powered Apps notes for the protocol and SDK detail."
use-when: ["deciding whether an AI idea should be an MCP server, a plugin or a full agent app", "planning how to distribute and sell an MCP server", "building a paid remote MCP server with keys and quotas", "packaging a local MCP server for one-click install", "checking an agent product against safety and cost rules"]
stack: [csharp, dotnet, typescript, mcp, claude-api, aspnetcore]
level: intermediate
---

# AI Agents and MCP Servers as an App Type Build Guide

> [!summary] TL;DR
> - This note is about the **product shape**, not the protocol. For MCP itself read [[MCP for App Developers]] (spec **2026-07-28**, C# SDK 2.x, TS SDK v2) and [[Building an MCP Server for Your App]]; for agent loops read [[Building Agents - Tool Loop vs Managed Agents vs Agent SDK]].
> - **Five shapes:** (1) **local MCP server** shipped inside your desktop app, (2) **remote MCP server** as a paid SaaS, (3) **Claude Code plugin / skill pack**, (4) **standalone agent app** (desktop/CLI/web), (5) **agent inside a bot** (Discord, Teams, Telegram).
> - **Cheapest to ship and easiest to sell:** shape 1 as a **Pro feature** of an app you already sell, or shape 2 with **licence keys + quotas**. Full agent apps are the most work and carry the model bill.
> - **Distribution:** list in the **MCP Registry** (`server.json`), ship an **MCPB bundle** for one-click Claude Desktop installs, publish npm/NuGet packages, and submit remote servers to **connector directories**. Plugins go in a **plugin marketplace** repo.
> - **Trust is the product:** read-only tools by default, destructive tools marked and confirmed, no secrets reaching the model, prompt-injection defences, and a clear "what this can do" page ([[Privacy, Safety and Prompt Injection Defences]]).

## Use this note when
- You have an AI idea and need to pick its shape, distribution and pricing.
- Wrong note? Protocol, SDKs, host configs: [[MCP for App Developers]]. Step-by-step local server: [[Building an MCP Server for Your App]]. Agent loop code: [[Building Agents - Tool Loop vs Managed Agents vs Agent SDK]]. Claude API from C#/TS: [[Claude API from .NET]], [[Claude API from TypeScript]]. AI features inside a normal app: [[AI-Powered Apps MOC]].

Part of [[App Types Playbook MOC]].

---

## The five shapes

| Shape | Who runs the model | Who pays for tokens | Distribution | Best for |
|---|---|---|---|---|
| **1. Local MCP server** in your app (stdio) | User's AI host (Claude Desktop, Claude Code, IDE) | User | Your installer + MCPB + registry | Letting AI drive your app (a focus timer's "start preset") |
| **2. Remote MCP server** (Streamable HTTP + OAuth/keys) | User's AI host | User; you pay hosting | Connector directories, registry, your site | Data/services you host (APIs, search, analytics) |
| **3. Claude Code plugin / skill pack** | Claude Code | User | Git-based plugin marketplace | Dev workflows, house styles, project templates ([[Claude Code Skills and Plugins for Your Own Workflow]]) |
| **4. Standalone agent app** | **You** (your key, or BYO key) | You (or user with BYO) | Normal app channels | End-user tasks with their own UI |
| **5. Agent in a bot** | You | You | Bot platforms | Communities, support desks ([[Discord Bots Build Guide]], [[Telegram and Slack Bots Build Guide]]) |

## Decision guide

| If... | Then |
|---|---|
| You already sell a desktop app with useful actions | **Shape 1**, gated as Pro. A weekend of work ([[Building an MCP Server for Your App]]) |
| Your value is data or a service only you host | **Shape 2**, priced per seat or per call |
| Your users are developers in Claude Code | **Shape 3** (skills + optional MCP server in one plugin) |
| Users aren't AI-host users (gamers, small businesses) | **Shape 4** or **5**: they need your UI |
| The task needs long runs, files, a sandbox | Shape 4 on **Managed Agents** or the **Agent SDK** ([[Building Agents - Tool Loop vs Managed Agents vs Agent SDK]]) |
| You can't afford unpredictable token bills | Shapes 1–3 (user's host pays) or BYO key in shape 4 |
| The tool touches secrets (2FA codes, API tokens, private files) | Expose **only** non-secret metadata; never secret values ([[Privacy, Safety and Prompt Injection Defences]]) |

---

## Folder layout (one product, several shells)

Not run — check before use.
```text
FocusTimer/
  src/Focus.Core/             # the engine (presets, timer, notifications) - no AI code
  src/Focus.Mcp.Local/        # stdio MCP server (shape 1), talks to the tray app over a pipe
  src/Focus.Mcp.Remote/       # ASP.NET Core Streamable HTTP server (shape 2), if you host anything
  plugin/                     # Claude Code plugin (shape 3)
    .claude-plugin/plugin.json
    skills/focus-presets/SKILL.md
    .mcp.json
  mcpb/manifest.json          # one-click bundle for Claude Desktop
  server.json                 # MCP Registry entry
  evals/golden.jsonl          # tool-use test prompts and expected calls
```
Same core/shell rule as every other guide: AI shells are thin wrappers over a tested engine.

---

## Distribution

### MCP Registry (`server.json`)
The official registry at `registry.modelcontextprotocol.io` lists servers by a namespaced name and points to where the package lives (npm, NuGet, PyPI, Docker/OCI, or a remote URL). You publish with the `mcp-publisher` CLI after proving you own the namespace (GitHub login for `io.github.<you>/...`, or DNS for your domain). Schema URL and field names below are from memory, **unverified** — validate with the CLI.

Not run — check before use.
```json
{
  "$schema": "https://static.modelcontextprotocol.io/schemas/2025-09-29/server.schema.json",
  "name": "io.github.yourname/focus-timer",
  "description": "Start and check focus-timer sessions from any MCP host.",
  "version": "1.2.0",
  "repository": { "url": "https://github.com/yourname/focus-timer", "source": "github" },
  "packages": [
    {
      "registryType": "nuget",
      "identifier": "FocusTimer.Mcp",
      "version": "1.2.0",
      "transport": { "type": "stdio" }
    }
  ],
  "remotes": [
    { "type": "streamable-http", "url": "https://mcp.example.com/mcp" }
  ]
}
```
NuGet-packaged .NET MCP servers can run with **`dnx`** (the .NET 10 "run a tool package" command), the .NET equivalent of `npx` (**unverified** host support).

### MCPB bundle (one-click install in Claude Desktop)
An `.mcpb` file (formerly DXT) is a zip with `manifest.json`, your server binary or script, and an icon. Users double-click it; the host shows the declared tools and asks for any `user_config` values (stored in the OS keychain for sensitive ones). Field names from memory, **unverified** — use the `mcpb` CLI (`mcpb init`, `mcpb pack`).

Not run — check before use.
```json
{
  "manifest_version": "0.2",
  "name": "focus-timer",
  "display_name": "Focus Timer",
  "version": "1.2.0",
  "description": "Start saved focus presets and check the current session.",
  "author": { "name": "Your Name" },
  "server": {
    "type": "binary",
    "entry_point": "server/FocusTimer.Mcp.exe",
    "mcp_config": { "command": "${__dirname}/server/FocusTimer.Mcp.exe", "args": [] }
  },
  "tools": [
    { "name": "list_presets", "description": "List saved focus presets" },
    { "name": "start_preset", "description": "Start a saved focus preset" }
  ],
  "compatibility": { "platforms": ["win32"] }
}
```
Sign the exe inside the bundle ([[Code Signing and SmartScreen]]).

### Claude Code plugin
A Git repo with `.claude-plugin/marketplace.json` lists plugins; each plugin has `.claude-plugin/plugin.json` and folders for `skills/`, `commands/`, `agents/`, `hooks/` and an optional `.mcp.json` (layout from memory, **unverified**). Users add your marketplace and install the plugin. Good for "house style" bundles: your Roblox UI skill + Rojo MCP + review agent.

### Remote server directories
Remote servers can be submitted to AI hosts' connector directories (for Claude, the connectors directory; review requirements **unverified**). Expect: OAuth 2.1 authorisation per the MCP spec, a privacy policy, tool annotations, and a support contact.

---

## Minimal working example: paid remote MCP server with licence keys and quotas (C#)

The spec's standard for HTTP auth is **OAuth 2.1** (you're the resource server; see [[Auth Protocols OAuth OIDC JWT and Passkeys]]). Many indie servers start with **per-customer API keys** for their own clients and add OAuth before listing in directories. This example shows the key + quota layer; swap the key check for JWT validation later. ModelContextProtocol.AspNetCore API shape from the 1.x/2.x docs as remembered, **unverified**.

Not run — check before use.
```csharp
// dotnet add package ModelContextProtocol.AspNetCore
using System.ComponentModel;
using System.Security.Cryptography;
using System.Text;
using System.Threading.RateLimiting;
using ModelContextProtocol.Server;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddMcpServer()
    .WithHttpTransport()
    .WithTools<PriceTools>();

builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = 429;
    o.AddPolicy("per-key", ctx => RateLimitPartition.GetTokenBucketLimiter(
        ctx.Items["licence"] as string ?? "anon",
        _ => new TokenBucketRateLimiterOptions
        {
            TokenLimit = 60, TokensPerPeriod = 60, ReplenishmentPeriod = TimeSpan.FromMinutes(1),
            QueueLimit = 0, AutoReplenishment = true,
        }));
});

var app = builder.Build();

// Licence check: keys are stored as SHA-256 hashes (env var for the demo; a database in real life)
var validKeyHashes = (Environment.GetEnvironmentVariable("LICENCE_KEY_HASHES") ?? "")
    .Split(',', StringSplitOptions.RemoveEmptyEntries).ToHashSet(StringComparer.OrdinalIgnoreCase);

app.Use(async (ctx, next) =>
{
    if (!ctx.Request.Path.StartsWithSegments("/mcp")) { await next(); return; }
    var auth = ctx.Request.Headers.Authorization.ToString();
    var key = auth.StartsWith("Bearer ", StringComparison.Ordinal) ? auth[7..] : "";
    var hash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(key)));
    if (key.Length < 20 || !validKeyHashes.Contains(hash))
    {
        ctx.Response.StatusCode = 401;
        ctx.Response.Headers.WWWAuthenticate = "Bearer";
        return;
    }
    ctx.Items["licence"] = hash[..16];   // partition key for quotas, never log the raw key
    await next();
});

app.UseRateLimiter();
app.MapMcp("/mcp").RequireRateLimiting("per-key");
app.Run();

[McpServerToolType]
public sealed class PriceTools
{
    [McpServerTool(ReadOnly = true, Idempotent = true),
     Description("Look up the current price (USD, EUR and GBP, tax included) of a product SKU in the shop catalogue.")]
    public static string GetPrice([Description("Product SKU, e.g. FOCUS-PRO-1Y")] string sku)
    {
        // Validate inputs like any public API: length, charset, allow-list
        if (sku.Length > 32 || !sku.All(c => char.IsLetterOrDigit(c) || c == '-'))
            return "Invalid SKU.";
        return sku switch
        {
            "FOCUS-PRO-1Y" => "USD 9.99 / EUR 9.99 / GBP 8.99 per year",
            "FOCUS-PRO-LIFE" => "USD 29.99 / EUR 29.99 / GBP 24.99 one-off",
            _ => "Unknown SKU.",
        };
    }
}
```
Production additions: monthly call quotas per licence (not just per minute), usage metering to bill overage, audit log of tool calls (no raw prompts unless the user opts in), HTTPS only, and `Origin` checks per the spec's security guidance ([[API Security Hardening Checklist]]).

---

## Pricing and cost control

| Model | Fits | Watch out |
|---|---|---|
| **Pro feature** of an existing app | Shape 1 | Keep it a bonus; core app must stand alone ([[Free vs Pro Feature Splits]]) |
| **Per seat / month** | Shape 2 for teams | Fair-use quota in the terms |
| **Per call / credits** | Shape 2 with expensive back-ends | Show usage in a dashboard; hard caps |
| **BYO API key** | Shape 4 | Store the key in the OS credential store, never your server; explain costs |
| **Hosted model, subscription** | Shape 4/5 | Your margin = price − tokens. Cap per-user spend, cache prompts, pick cheaper models for routine steps ([[Prompt Caching, Batches and Token Counting]], [[Choosing Models and Providers]]) |

Hard rules from [[Keys, Cost Control and Abuse Prevention for Paid Apps]]: never ship your model API key in a client; per-user budgets; kill switch; alert on spend spikes.

## Trust and safety rules (for every shape)
- **Tool annotations honestly set:** `ReadOnly`, `Destructive`, `Idempotent`, `OpenWorld`. Hosts use them to decide what needs confirmation.
- **Narrow tools beat broad ones:** `start_preset(name)` not `run_command(cmd)`. Never expose shell, arbitrary file paths or SQL.
- **Treat everything the model passes as untrusted input** (it may be steered by a web page or email): validate, allow-list, size-limit.
- **Treat tool output as untrusted for the model too:** mark data from the web or user files as data, not instructions ([[Privacy, Safety and Prompt Injection Defences]]).
- **No secrets in tool results**; redact paths, tokens and personal data.
- **Local servers:** stdio only, or bind HTTP to `127.0.0.1` with a random token; never listen on all interfaces.
- **Explain what it can do** on a public page, and how to remove it.

## Quality: evals before launch
- Keep a **golden set** of 30–100 prompts with the tool calls you expect, and run it on every release and model change ([[Evaluating AI Features - Evals and Golden Sets]]).
- Tool **descriptions are your UI**: the model picks tools from them. Test renamed or reworded tools against the golden set.
- Version tools like an API: add new tools, deprecate old ones for a release, then remove ([[Designing APIs and SDKs]]).

---

## Feature ideas for this type
1. **"Ask your PC" MCP server**: read-only system info, installed apps, disk usage, with one confirmed cleanup tool (like Windows' own Copilot actions, but local).
2. **Habit-tracker MCP**: log a habit or read this week's streaks from any AI host ([[Habit and Streak Design]]).
3. **Roblox project skill pack**: Claude Code plugin with your UI style skill, Rojo commands and a security review agent (community Roblox skill packs of this kind already exist).
4. **Store analytics remote MCP**: "how many Pro sales this week?" over your licence server, admin-only.
5. **Changelog agent**: reads git log, drafts release notes in your style, opens a PR (Release Drafter + AI).
6. **Support-desk bot** answering from your docs with citations and human handover ([[RAG - Embeddings, Chunking and Vector Stores]]).
7. **Discord moderation MCP**: a read-only queue of flagged messages for a server's moderators, with one confirmed "timeout user" tool ([[Discord Bots Build Guide]]).
8. **Mod-compat checker agent**: reads a mod list and game build, reports likely breakages ([[Game Mods and Modding Tools Build Guide]]).
9. **Design-token sync MCP**: pulls Figma variables and writes XAML/CSS token files ([[Figma, Blender and Roblox Studio Plugins Build Guide]]).
10. **Personal ops agent** for a solo dev: weekly review from issues, sales and crash reports ([[Solo Dev Weekly Operating System]]).

## Good existing examples to study
- Official **MCP reference servers** (filesystem, git, fetch) for tool design.
- **GitHub's MCP server** and **Figma's Dev Mode MCP server** for remote/auth patterns.
- **Roblox Studio MCP** and **Blender MCP** for "app exposes itself to AI" done by the host vendor.
- Claude Code plugin marketplaces for skill/agent packaging. See also [[AI App Teardowns]].

---

## Worked example: a local MCP server that lets Claude drive a tray helper

Goal: a **shape 1** product in one evening. An example focus-timer tray app already has saved presets ("Deep work 50/10", "Pomodoro 25/5"). We add a tiny stdio MCP server, `FocusTimer.Mcp.exe`, that an AI host launches. It does not run a timer itself; it asks the running tray app over a **named pipe**, so there is one owner of the timer state and the AI shell stays thin. Tools: `list_presets` (read-only), `start_preset` (changes state, idempotent), `get_status` (read-only).

### Steps
1. **Create the project** next to the tray app: `dotnet new console -n FocusTimer.Mcp -f net10.0`, then `dotnet add package ModelContextProtocol --prerelease` (drop `--prerelease` if a stable 2.x is on NuGet when you build) and `dotnet add package Microsoft.Extensions.Hosting`.
2. **Send all logs to stderr.** stdout is the protocol channel; one stray `Console.WriteLine` corrupts the stream and the host shows "server disconnected".
3. **Add a pipe server to the tray app** that accepts one JSON line and answers one JSON line. Lock the pipe to the current user so other accounts on the PC cannot drive it.
4. **Write the MCP tools** as small typed methods with honest annotations and clear descriptions (the model chooses tools from these strings).
5. **Test with the MCP Inspector**: `npx @modelcontextprotocol/inspector dotnet run --project src/FocusTimer.Mcp`. Call each tool by hand, then try bad input (`"name": "../../x"`, a 5,000-character string).
6. **Register in hosts.** Claude Code: `claude mcp add focus-timer -- "C:\Program Files\FocusTimer\FocusTimer.Mcp.exe"`. Claude Desktop: add it under `mcpServers` in `%APPDATA%\Claude\claude_desktop_config.json`, or ship the MCPB bundle from the Distribution section.
7. **Gate it as Pro**: the tray app answers `{"error":"pro_required"}` on the pipe for free users, and the tool returns a friendly sentence with the upgrade link. The licence check stays in the tray app ([[In-App Licensing Engineering]]).
8. **Ship**: publish self-contained (`dotnet publish -c Release -r win-x64 --self-contained -p:PublishSingleFile=true`), sign the exe, add it to the installer, add a `server.json` entry and an `.mcpb` file to the release.

### Tray side: the pipe listener
Not run — check before use.
```csharp
// Inside the WPF tray app. Started once at app start-up on a background task.
using System.IO.Pipes;
using System.Security.AccessControl;
using System.Security.Principal;
using System.Text.Json;

public sealed class McpBridge(PresetService presets, LicenceState licence)
{
    public const string PipeName = "FocusTimer.Mcp.v1";

    public async Task RunAsync(CancellationToken ct)
    {
        var security = new PipeSecurity();
        security.AddAccessRule(new PipeAccessRule(
            WindowsIdentity.GetCurrent().User!, PipeAccessRights.ReadWrite, AccessControlType.Allow));

        while (!ct.IsCancellationRequested)
        {
            await using var pipe = NamedPipeServerStreamAcl.Create(
                PipeName, PipeDirection.InOut, 4, PipeTransmissionMode.Byte,
                PipeOptions.Asynchronous | PipeOptions.CurrentUserOnly, 4096, 4096, security);
            await pipe.WaitForConnectionAsync(ct);

            using var reader = new StreamReader(pipe);
            await using var writer = new StreamWriter(pipe) { AutoFlush = true };
            var line = await reader.ReadLineAsync(ct);
            if (line is null || line.Length > 2048) continue;          // size limit before parsing

            var req = JsonSerializer.Deserialize<BridgeRequest>(line);
            object reply = req?.Op switch
            {
                "list"   => new { presets = presets.Names() },
                "status" => new { active = presets.ActiveName, minutesLeft = presets.MinutesLeft },
                "start" when !licence.IsPro => new { error = "pro_required" },
                "start"  => presets.TryStart(req.Name ?? "", out var why)
                              ? new { ok = true } : new { error = why },
                _        => new { error = "unknown_op" },
            };
            await writer.WriteLineAsync(JsonSerializer.Serialize(reply));
        }
    }
}

public sealed record BridgeRequest(string Op, string? Name);
```

### MCP side: the stdio server
Not run — check before use.
```csharp
// FocusTimer.Mcp/Program.cs
using System.ComponentModel;
using System.IO.Pipes;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using ModelContextProtocol.Server;

var builder = Host.CreateApplicationBuilder(args);
builder.Logging.AddConsole(o => o.LogToStandardErrorThreshold = LogLevel.Trace); // stdout is the protocol
builder.Services.AddMcpServer()
    .WithStdioServerTransport()
    .WithTools<FocusTools>();
await builder.Build().RunAsync();

[McpServerToolType]
public sealed class FocusTools
{
    [McpServerTool(ReadOnly = true, Idempotent = true),
     Description("List the focus presets saved in the focus timer, by name.")]
    public static Task<string> ListPresets() => Ask(new { op = "list" });

    [McpServerTool(ReadOnly = true, Idempotent = true),
     Description("Show which focus preset is running and how many minutes are left.")]
    public static Task<string> GetStatus() => Ask(new { op = "status" });

    [McpServerTool(Destructive = false, Idempotent = true),
     Description("Start a saved focus preset by its exact name. Use list_presets first.")]
    public static Task<string> StartPreset(
        [Description("Exact preset name, e.g. 'Deep work 50/10'")] string name)
    {
        if (name.Length is 0 or > 64 || name.Any(char.IsControl))
            return Task.FromResult("Preset names are 1-64 printable characters.");
        return Ask(new { op = "start", name });
    }

    private static async Task<string> Ask(object request)
    {
        try
        {
            await using var pipe = new NamedPipeClientStream(".", "FocusTimer.Mcp.v1",
                PipeDirection.InOut, PipeOptions.Asynchronous | PipeOptions.CurrentUserOnly);
            await pipe.ConnectAsync(TimeSpan.FromSeconds(2));
            using var reader = new StreamReader(pipe);
            await using var writer = new StreamWriter(pipe) { AutoFlush = true };
            await writer.WriteLineAsync(JsonSerializer.Serialize(request));
            var reply = await reader.ReadLineAsync() ?? "{}";
            return reply.Contains("pro_required")
                ? "Starting presets from AI tools is a Pro feature (see the app's Upgrade page)."
                : reply;
        }
        catch (TimeoutException)
        {
            return "The focus timer is not running. Ask the user to start it from the Start menu.";
        }
    }
}
```

### What "done" looks like
- Inspector shows three tools with the right annotations; bad names return a sentence, not an exception.
- In Claude Desktop, "start my deep work session" calls `list_presets` then `start_preset` and the tray icon tooltip shows the countdown.
- With the tray app closed, the tool answers "The focus timer is not running" within about 2 seconds instead of hanging.
- Free users get the upgrade sentence; Pro users get `{"ok":true}`.
- A golden set of 30 prompts (`evals/golden.jsonl`) passes on the models you support ([[Evaluating AI Features - Evals and Golden Sets]]).

Why a pipe and not direct calls: two processes running their own timers drift apart and both fire notifications, and the tray app already owns the licence state, the settings file and the session history ([[IPC and Background Workers]], [[Tray Startup Single Instance and Hotkeys]]).

## What great looks like (acceptance bar)
| Area | Bar |
|---|---|
| Tool set | 3–15 tools, each one job, verb_noun names (`search_issues`, `create_draft`), no catch-all `run`/`query` tools |
| Descriptions | Each tool says what it does, when to use it, what it returns and its limits in 1–3 sentences; parameters have descriptions, enums and examples; tested against a golden set |
| Outputs | Concise and structured (`structuredContent` with an output schema where the host supports it, plus a short text summary); paginated with a cursor; large data summarised with a way to fetch more |
| Errors | Returned as tool results with `isError` and an actionable message ("No issue with key ABC-12. Use search_issues first."), not stack traces or protocol errors |
| Safety | Annotations set honestly (`readOnlyHint`, `destructiveHint`, `idempotentHint`, `openWorldHint`); destructive tools need explicit confirmation parameters or host confirmation; inputs validated and size-limited |
| Auth (remote) | OAuth 2.1 per the MCP authorization spec (protected resource metadata, audience-bound tokens), or licence keys for simple cases; per-user quotas and a kill switch |
| Latency | Tool calls under ~2 s typical; long jobs return a job ID and a `get_job_status` tool, or use progress notifications |
| Observability | Every call logged with user, tool, duration, result size and error (no secrets or personal data); usage dashboard for paid plans |
| Install | One command or one click per host (MCPB bundle, `npx`, Registry entry, connector directory); README with config snippets for the major hosts |
| Evals | Golden set run on every release and model change; pass rate tracked |

## What the best agent products and MCP servers do (feature benchmark)
| Feature | Seen in | Lesson |
|---|---|---|
| Tools that mirror real user workflows, not raw endpoints | GitHub, Linear, Sentry MCP servers | Design tools around jobs ("triage this issue"), not tables |
| Browser automation exposed as tools | Playwright MCP, browser agents | Accessibility-tree snapshots beat screenshots for reliability |
| Up-to-date docs on demand | Context7-style documentation servers | Fixes the model's stale-knowledge problem directly |
| Agent that plans, edits, runs tests and asks before risky steps | Claude Code, Cursor agent mode | Permission prompts and diffs build trust |
| Payments and commerce tools with strict limits | Stripe agent toolkit | Money tools need idempotency keys and caps |
| Thousands of integrations behind one server | Zapier MCP, Composio | Breadth sells to non-developers |
| Remote servers with OAuth and per-tool scopes | Atlassian, Notion, Linear remote MCP | Enterprise adoption needs auth that admins understand |
| Skills/plugins that package know-how, not just tools | Claude Code plugins and skills | Instructions + tools + checks is a product |

## Remote MCP server in TypeScript (Streamable HTTP, bearer auth, structured output)
Uses the **TypeScript SDK v2** split packages (stable line, spec 2026-07-28): `@modelcontextprotocol/server` 2.4.0 for `McpServer`, `@modelcontextprotocol/node` 2.1.2 for `NodeStreamableHTTPServerTransport`, and `@modelcontextprotocol/express` 2.0.2 for `createMcpExpressApp` (Host/Origin validation and JSON body parsing). Versions are from npm on 2026-12-01; class names, the `registerTool` config shape (`inputSchema`/`outputSchema` as `z.object(...)`, `annotations`) and the `createMcpExpressApp` options were checked against the published 2.x type definitions and READMEs that day. v1 code (`@modelcontextprotocol/sdk/server/mcp.js`, raw-shape schemas) still exists but is the old line; see [[MCP for App Developers]]. Stateless mode: one server + transport per request.

Not run — check before use.
```ts
// server.ts — npm i @modelcontextprotocol/server @modelcontextprotocol/node @modelcontextprotocol/express express zod
// TypeScript 6+: add "types": ["node"] to tsconfig compilerOptions (per the v2 server README).
import * as z from "zod/v4";
import { McpServer } from "@modelcontextprotocol/server";
import { NodeStreamableHTTPServerTransport } from "@modelcontextprotocol/node";
import { createMcpExpressApp } from "@modelcontextprotocol/express";

function buildServer(user: { id: string; plan: "free" | "pro" }) {
  const server = new McpServer({ name: "acme-issues", version: "1.3.0" });

  server.registerTool("search_issues", {
    title: "Search issues",
    description: "Search the user's Acme issues by text. Returns up to 20 issues with key, title, status and URL. Use get_issue for full details.",
    inputSchema: z.object({
      query: z.string().min(2).max(200).describe("Words to search for, e.g. 'login timeout'"),
      status: z.enum(["open", "closed", "any"]).default("open"),
      cursor: z.string().optional().describe("Pass next_cursor from a previous call to get more"),
    }),
    outputSchema: z.object({
      issues: z.array(z.object({ key: z.string(), title: z.string(), status: z.string(), url: z.string() })),
      next_cursor: z.string().optional(),
    }),
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, async ({ query, status, cursor }) => {
    const page = await searchIssues(user.id, query, status, cursor);          // your API, scoped to this user
    return {
      content: [{ type: "text", text: page.issues.length ? `${page.issues.length} issue(s) found.` : "No issues matched. Try fewer words." }],
      structuredContent: page,
    };
  });

  server.registerTool("close_issue", {
    title: "Close issue",
    description: "Close one issue by key. Only use when the user explicitly asked to close it.",
    inputSchema: z.object({
      key: z.string().regex(/^[A-Z]+-\d+$/).describe("Issue key like ABC-123"),
      reason: z.enum(["done", "duplicate", "wontfix"]),
    }),
    annotations: { destructiveHint: true, idempotentHint: true, readOnlyHint: false },
  }, async ({ key, reason }) => {
    if (user.plan === "free") return { isError: true, content: [{ type: "text", text: "Closing issues needs the Pro plan." }] };
    const ok = await closeIssue(user.id, key, reason);
    return ok ? { content: [{ type: "text", text: `Closed ${key} (${reason}).` }] }
              : { isError: true, content: [{ type: "text", text: `No issue ${key} found for this account. Use search_issues first.` }] };
  });

  return server;
}

// Public server: bind all interfaces but allow only your own hostname (DNS-rebinding / Host header protection).
const app = createMcpExpressApp({ host: "0.0.0.0", allowedHosts: ["mcp.acme.example"], jsonLimit: "256kb" });
app.post("/mcp", async (req, res) => {
  const user = await authenticate(req.header("authorization"));              // validate OAuth access token (audience = this server) or licence key
  if (!user) { res.status(401).set("WWW-Authenticate", 'Bearer resource_metadata="https://mcp.acme.example/.well-known/oauth-protected-resource"').end(); return; }
  if (!(await withinQuota(user.id))) { res.status(429).json({ error: "quota exceeded" }); return; }
  const server = buildServer(user);
  const transport = new NodeStreamableHTTPServerTransport({ sessionIdGenerator: undefined });   // stateless
  res.on("close", () => { void transport.close(); void server.close(); });
  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
});
app.listen(8080);

declare function searchIssues(u: string, q: string, s: string, c?: string): Promise<{ issues: { key: string; title: string; status: string; url: string }[]; next_cursor?: string }>;
declare function closeIssue(u: string, k: string, r: string): Promise<boolean>;
declare function authenticate(h?: string): Promise<{ id: string; plan: "free" | "pro" } | null>;
declare function withinQuota(u: string): Promise<boolean>;
```
The express adapter also exports `requireBearerAuth` (with your `OAuthTokenVerifier`) and `mcpAuthMetadataRouter` (serves the RFC 9728 protected-resource metadata), which can replace the hand-written 401 above; the SDK's `examples/bearer-auth` folder shows the wiring. The `WWW-Authenticate` header with `resource_metadata` is how the MCP authorization spec points clients at your OAuth protected-resource metadata (as remembered from the 2025-06 spec revision; check the current spec). Validate the token's audience so tokens issued for other services are rejected.

## Second worked example: read-only live-ops MCP server for a Roblox game (Open Cloud)
A different kind of project: a Roblox game team wants to ask an AI assistant "how many players have the winter pass?" or "show player 123's saved inventory" without giving it write access to live data. The server wraps **Roblox Open Cloud** with an API key scoped to read-only DataStore access for one experience, and exposes two narrow tools. See [[Open Cloud and External Tools for Roblox]] for key scopes.

Not run — check before use.
```ts
// roblox-liveops-mcp.ts — stdio server for a developer's own machine (key from env, never in tool output)
// npm i @modelcontextprotocol/server zod   (TS SDK v2; same import paths as the SDK README's quick-start)
import * as z from "zod/v4";
import { McpServer } from "@modelcontextprotocol/server";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";

const KEY = process.env.ROBLOX_OPEN_CLOUD_KEY!;        // scoped: universe X, DataStore read only
const UNIVERSE = process.env.ROBLOX_UNIVERSE_ID!;
const BASE = `https://apis.roblox.com/cloud/v2/universes/${UNIVERSE}`;   // v2 DataStore endpoints (from memory, unverified)

async function rbx(path: string) {
  const r = await fetch(`${BASE}${path}`, { headers: { "x-api-key": KEY } });
  if (r.status === 429) throw new Error("Roblox rate limit hit; wait a minute and retry.");
  if (!r.ok) throw new Error(`Roblox Open Cloud returned ${r.status}.`);
  return r.json();
}

const server = new McpServer({ name: "roblox-liveops", version: "0.2.0" });

server.registerTool("get_player_data", {
  title: "Get player save data",
  description: "Read one player's saved profile from the PlayerData DataStore. Read-only. Returns the JSON value (truncated to 8 KB).",
  inputSchema: z.object({ userId: z.number().int().positive().describe("Roblox user ID (number), not the username") }),
  annotations: { readOnlyHint: true, openWorldHint: true },
}, async ({ userId }) => {
  try {
    const entry = await rbx(`/data-stores/PlayerData/entries/${userId}`);
    const text = JSON.stringify(entry.value ?? entry, null, 2);
    return { content: [{ type: "text", text: text.length > 8192 ? text.slice(0, 8192) + "\n…(truncated)" : text }] };
  } catch (e) {
    return { isError: true, content: [{ type: "text", text: String((e as Error).message) }] };
  }
});

server.registerTool("list_datastores", {
  title: "List DataStores",
  description: "List DataStore names in this experience so you know what can be read.",
  inputSchema: z.object({}),
  annotations: { readOnlyHint: true },
}, async () => {
  const res = await rbx(`/data-stores?maxPageSize=50`);
  return { content: [{ type: "text", text: (res.dataStores ?? []).map((d: any) => d.id ?? d.name).join("\n") || "No DataStores found." }] };
});

await server.connect(new StdioServerTransport());
```
Rules for this shape: personal data in player saves is still personal data, so keep it local, log access, and do not paste it into third-party tools beyond the assistant the developer chose ([[GDPR and Data Protection for Small Apps]]). A write tool (for example "grant compensation item") should be a separate server or behind an explicit confirmation parameter with an audit log, never in the same read-only key. Roblox Open Cloud endpoint paths and response shapes are from memory (**unverified**); check the Open Cloud reference.

## Tool-use eval harness (minimal)
Not run — check before use.
```ts
// evals.ts — run golden prompts against your tools via the Claude API and check which tool was chosen
// See [[Evaluating AI Features - Evals and Golden Sets]] for scoring; model id from your config, never hard-coded in tests.
type Case = { prompt: string; expectTool: string; expectArgs?: Record<string, unknown> };
const cases: Case[] = [
  { prompt: "find open bugs about login timeouts", expectTool: "search_issues", expectArgs: { status: "open" } },
  { prompt: "close ABC-12, it's a duplicate", expectTool: "close_issue", expectArgs: { key: "ABC-12", reason: "duplicate" } },
  { prompt: "what's the weather", expectTool: "none" },
];
// For each case: send the prompt with your tool definitions, read the first tool_use block (or none),
// compare name and key args, and print a pass rate. Fail the release if it drops below the last baseline.
```

## Common AI mistakes when building agents and MCP servers
1. **One giant tool** (`execute_sql`, `run_shell`, `call_api(endpoint, body)`) instead of narrow, validated tools.
2. **Mirroring every REST endpoint as a tool**, flooding the model's context with 80 tools.
3. **Vague descriptions** ("Gets data") that make the model guess.
4. **Returning huge raw JSON** instead of concise, paginated, structured results.
5. **Throwing exceptions** for expected failures instead of `isError` results the model can recover from.
6. **Secrets in tool output** (API keys, tokens, full file paths, emails).
7. **Remote servers without auth or quotas**, or accepting tokens issued for other audiences.
8. **Binding a local HTTP server to `0.0.0.0`.**
9. **No evals**, so a tool rename silently breaks behaviour.
10. **Shipping your model API key** in a desktop agent instead of BYO key or a backend.

---

## Pitfalls
- **Building a full agent app when an MCP server would do** → months of UI work and a token bill. Start with shape 1 or 2.
- **One giant "do anything" tool** → unsafe and the model misuses it. Small, typed, annotated tools.
- **Remote server without auth** "for now" → scraped and abused in days. Keys or OAuth from day one; rate limits always.
- **Logging raw prompts and tool args** → you're now storing personal data ([[GDPR and Data Protection for Small Apps]]).
- **Breaking tool names on update** → users' saved workflows fail. Deprecate first.
- **Ignoring spec changes**: 2026-07-28 removed the `initialize` handshake and made requests stateless; old SDKs negotiate older versions. Pin SDK versions and test with the MCP Inspector ([[MCP for App Developers]]).
- **Unsigned server exes** inside MCPB bundles → SmartScreen and AV warnings ([[Antivirus False Positives]]).
- **Pricing below token cost** for hosted agents → every active user loses you money. Model the worst-case user.
- **Tool sprawl**: too many tools lower accuracy; group by job and keep the list short.
- **Audience-unchecked tokens** on remote servers allow token reuse from other services.
- **Unbounded outputs** blow the model's context; truncate and paginate.
- **Live game or customer data** through an agent needs read-only scopes and audit logs.

## Checklist
- [ ] Shape chosen with the decision guide; engine is separate from AI shells
- [ ] Tools narrow, typed, annotated; destructive ones need confirmation
- [ ] Inputs validated; outputs redacted; untrusted content labelled
- [ ] Local: stdio or localhost + token. Remote: HTTPS, auth, per-key quotas, `Origin` checks
- [ ] Golden-set evals pass on the target models
- [ ] `server.json` validated and published; MCPB built and signed; plugin manifest tested
- [ ] Public "what it can do / how to remove it" page; privacy policy for remote servers
- [ ] Cost model covers the heaviest realistic user
- [ ] Tool names, descriptions and schemas reviewed as UI; enums and examples on parameters
- [ ] Structured, paginated outputs; `isError` results with actionable messages
- [ ] Remote: OAuth (audience-checked) or licence keys, quotas, kill switch, usage logs
- [ ] Golden-set evals in CI with a baseline pass rate

## Quick reference
| Thing | Value |
|---|---|
| Current MCP spec | `2026-07-28` (stateless requests, `server/discover`, `MCP-Protocol-Version` header on HTTP) |
| Registry | `registry.modelcontextprotocol.io`, `server.json`, `mcp-publisher` CLI |
| One-click bundle | `.mcpb` (formerly DXT), `mcpb pack` |
| C# packages | `ModelContextProtocol`, `ModelContextProtocol.AspNetCore` |
| TS packages | v2: `@modelcontextprotocol/server` (2.4.0), `@modelcontextprotocol/client`, adapters `@modelcontextprotocol/node` / `express` / `hono` / `fastify`; v1 was the single `@modelcontextprotocol/sdk` |
| Test tool | MCP Inspector |
| Tool annotations | `readOnlyHint`, `destructiveHint`, `idempotentHint`, `openWorldHint` |
| Claude Code add (stdio) | `claude mcp add <name> -- <command> [args]` |
| Claude Code add (remote) | `claude mcp add --transport http <name> <url>` |
| Claude Desktop config (Windows) | `%APPDATA%\Claude\claude_desktop_config.json`, key `mcpServers` |
| Inspector | `npx @modelcontextprotocol/inspector <command> [args]` |

## FAQ

**Do I need anyone's approval to ship a local MCP server?** No. A stdio server inside your own installer needs no review; users add it themselves or double-click your `.mcpb`. Review only applies if you want a listing in a host's connector directory, and that mostly concerns remote servers.

**Who pays for the tokens?** For shapes 1–3 the user's AI subscription or key pays; you only pay hosting for remote servers. For shapes 4–5 you pay unless you use a BYO-key design, so cap spend per user ([[Keys, Cost Control and Abuse Prevention for Paid Apps]]).

**Can I charge for an MCP server?** Yes. Common patterns are a Pro feature of a paid app (licence checked in the app, as in the worked example) or a remote server with per-customer keys and quotas. The MCP Registry lists free and paid servers; payment happens on your own site ([[Licence Server and Activation Backend]]).

**How do updates reach users?** Local servers update with your app's normal updater ([[Auto-Update Options]]); keep tool names stable and deprecate before removing. Remote servers update when you deploy, so version tools and test the golden set before each deploy.

**Is stdio or HTTP better for a local server?** stdio. The host starts and stops it, nothing listens on a port, and no other program on the PC can call it. Use localhost HTTP only when several hosts must share one long-running process, and then require a random token.

**What permissions should the tools have?** The fewest that do the job: read-only by default, one narrow tool per action, no shell, no arbitrary paths. Mark anything that changes state, and let the host ask for confirmation on destructive tools ([[Privacy, Safety and Prompt Injection Defences]]).

**Should an app that holds secrets (a 2FA authenticator, a password manager) expose an MCP server at all?** Only for non-secret metadata such as "how many accounts lack a backup" or "is the app locked". Never return secrets, usernames, notes or TOTP seeds, and never let a tool unlock the app ([[Privacy, Safety and Prompt Injection Defences]]).

**What limits do hosts impose?** Hosts cap tool output size and time out slow calls (the exact numbers differ per host and change, **unverified**). Keep results short and paged, return in a few seconds, and stream progress for long jobs.

**How do I test without burning tokens?** Use the MCP Inspector for every tool by hand, unit-test the engine without MCP at all, and run the golden-set eval only on release candidates.
**How many tools should an MCP server have?**
As few as cover the main jobs: often 3–15. If you need more, split into separate servers or use a small "discover" tool plus focused tools.

**Should tool errors be protocol errors or results?**
Expected failures (not found, permission, quota) should be tool results with `isError: true` and a helpful message, so the model can try something else. Reserve protocol errors for malformed requests.

**Can an MCP server expose a live game's data safely?**
Yes with read-only, narrowly scoped keys (Roblox Open Cloud scopes, database read replicas), truncated outputs, audit logs and a separate, confirmed path for any write.

---

## Unverified / changes fast
- `server.json` schema URL and field names; `mcp-publisher` namespace verification steps.
- MCPB manifest version and fields; Claude Desktop's handling of `user_config` secrets.
- Claude Code plugin folder layout and marketplace file names.
- Connector directory submission rules; ModelContextProtocol.AspNetCore attribute property names in v2; `dnx` support in AI hosts.
- Everything about model pricing — check [[Choosing Models and Providers]] and the claude-api reference before quoting numbers.
- The MCPB README (checked 2026-11-28) names `mcpb init` and `mcpb pack`, and server types including `uv` from manifest v0.4; so the `"manifest_version": "0.2"` in the example above may be behind. Run `mcpb init` to get the current version.
- Host limits on tool result size and call timeouts.
- TS SDK v2 code above was checked against the 2.x type definitions and READMEs on 2026-12-01 but not compiled or run; `structuredContent` support differs by host.
- MCP authorization spec details (`resource_metadata` header) in the 2026-07-28 revision.
- Roblox Open Cloud v2 DataStore endpoint paths and response shapes.

## Real-world references
- [[Reference Repos - Developer Tools, Editors and AI Apps]] — MCP servers, agent apps and editors worth reading before you design tools.
- [[Official Documentation Directory]] — where the MCP, Claude API and .NET docs live.
- [[Platform Policies and Guidelines Directory]] — directory and store rules that apply to remote servers and bot-hosted agents.
- [[CLAUDE.md and AGENTS.md Templates per Project Type]] and [[Template - .NET CLI Tool]] — starting files for the MCP server project (stdio servers share the CLI tool layout).
- MCP specification and docs: https://modelcontextprotocol.io
- MCP Registry: https://github.com/modelcontextprotocol/registry
- MCPB bundles: https://github.com/modelcontextprotocol/mcpb
- Official C# SDK: https://github.com/modelcontextprotocol/csharp-sdk

## Sources
- https://modelcontextprotocol.io/specification/versioning — current protocol version 2026-07-28, per-request version negotiation, `server/discover`, `MCP-Protocol-Version` header, handshake-based versions 2025-11-25 and earlier (checked 2026-11-28).
- The vault's AI-Powered Apps notes for SDK versions and security rules (checked 2026-11 by their own sources): [[MCP for App Developers]], [[Building an MCP Server for Your App]].
- https://github.com/modelcontextprotocol/registry and https://github.com/modelcontextprotocol/mcpb — registry and bundle tooling. The mcpb README was fetched 2026-11-28: confirmed `mcpb init`, `mcpb pack`, the former `dxt` name, and `uv` server type from v0.4.
- https://modelcontextprotocol.io/specification — MCP specification incl. tools, annotations and authorization (from memory, not re-fetched 2026-12-01).
- https://github.com/modelcontextprotocol/typescript-sdk — TypeScript SDK v2 README (split packages, quick-start), `packages/server/README.md` and `packages/middleware/express/README.md`; npm tarballs of `@modelcontextprotocol/server` 2.4.0, `/node` 2.1.2 and `/express` 2.0.2 (type definitions for `registerTool`, `NodeStreamableHTTPServerTransport`, `createMcpExpressApp` options) — checked 2026-12-01.
- https://create.roblox.com/docs/cloud — Roblox Open Cloud reference (from memory).

## Related
- [[MCP for App Developers]] · [[Building an MCP Server for Your App]] · [[Building Agents - Tool Loop vs Managed Agents vs Agent SDK]]
- [[AI-Powered Apps MOC]] · [[Claude API from .NET]] · [[Claude API from TypeScript]] · [[Structured Outputs and Tool Use]]
- [[Privacy, Safety and Prompt Injection Defences]] · [[Keys, Cost Control and Abuse Prevention for Paid Apps]] · [[Evaluating AI Features - Evals and Golden Sets]]
- [[Claude Code Skills and Plugins for Your Own Workflow]] · [[UX Patterns for AI Features]] · [[AI App Teardowns]]
- [[App Types Playbook MOC]]
