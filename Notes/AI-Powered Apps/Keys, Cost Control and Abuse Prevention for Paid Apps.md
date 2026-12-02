---
created: 2026-11-27
updated: 2026-12-01
tags: [software, ai, cost]
source: claude-chat
cssclasses: [sec-ai]
type: guide
summary: "Where the API key lives (proxy, BYOK, hybrid), DPAPI and Electron key storage, a 10-point proxy abuse checklist with per-user budget and circuit-breaker code, a cost calculator, the cost levers in order, Anthropic rate limits and spend caps, and how to price the AI part of a paid utility."
use-when: ["shipping an AI feature in a paid desktop app without a surprise bill", "choosing between your own proxy and bring-your-own-key", "storing a user's API key on Windows", "setting per-user quotas, rate limits and spend caps", "pricing AI usage into a subscription or one-time purchase"]
stack: [csharp, dotnet, aspnetcore, typescript, electron, claude-api]
level: intermediate
verified: 2026-12-01
---

# Keys, Cost Control and Abuse Prevention for Paid Apps

> [!summary] TL;DR
> - **Never ship your API key** in a desktop client (exe, `asar`, config, obfuscated): it will be extracted.
> - Pick deliberately: **proxy** (your key, your server, full control), **BYOK** (user's key, DPAPI-protected), or **hybrid** (included quota via proxy + optional BYOK). Hybrid suits most indie desktop apps.
> - The **server owns** model, prompt, tools and `max_tokens`; the client sends only the user's input and a feature id.
> - Per-user rate limit + per-user USD budget + global circuit breaker + Console spend limit = no surprise bill.
> - Cache the stable prefix, set effort per route, route cheap tasks to Haiku 5.5, batch what can wait, and **log real usage** before pricing.

## Use this note when
- You're about to let paying (or free) users trigger Claude calls.
- Read instead: [[Prompt Caching, Batches and Token Counting]] for the cost mechanics in depth, [[Claude API from .NET]] for the proxy code, [[Building with AI]] for the mobile/web proxy, [[Pricing Models for Desktop Utilities]] for overall pricing.

## Rule zero: never ship your API key in a desktop client

A key in a .NET exe, an Electron `asar`, a config file, an obfuscated string or "encrypted with a key that's also in the app" is a public key. .NET assemblies decompile in seconds, and extracted keys get resold or drained. The [[Licensing and Anti-Piracy]] lesson applies: anything on the user's machine is under the user's control.

## Three architectures

| | **Backend proxy (your key)** | **Bring your own key (BYOK)** | **Hybrid** |
|---|---|---|---|
| How | App → your server (user's licence/session token) → Claude | App → Claude directly with the user's Anthropic key | Free/Pro quota via proxy; power users can add their own key for unlimited use |
| Who pays tokens | You (recover via price) | The user | Both |
| Setup for user | None | Must create a Console account, billing and key | Optional |
| Your infra | A server, auth, usage DB | None | Both |
| Control | Full: model, prompts, caps, logging, prompt updates without a release | Little: user can hit limits or misconfigure | Full for proxy path |
| Privacy story | Data passes your server (disclose it) | Data goes straight to Anthropic under the user's account | Depends on path |
| Abuse risk | Yours to manage (below) | User's problem | Proxy path only |
| Prompt secrecy | Prompts stay server-side | Prompts ship in the app | Mixed |
| Best for | Mainstream users, subscriptions | Dev tools, power users, one-time-purchase utilities | Most indie desktop apps |

A one-time-purchase utility can't fund open-ended token spend, so it fits BYOK or a capped included quota. A subscription can include a monthly AI allowance ([[Pricing Models for Desktop Utilities]], [[Free vs Pro Feature Splits]]).

## Decision guide

| If… | Then |
|---|---|
| Users are non-technical and pay monthly | Proxy with visible quota |
| One-time purchase, power-user audience | BYOK (plus a tiny trial quota via proxy) |
| You want both | Hybrid |
| Feature runs on sensitive data | Local model first ([[Local and On-Device Models on Windows]]) or BYOK so data goes straight to Anthropic |
| You can't run a server yet | BYOK only; add the proxy later |

## BYOK done properly (C#, Windows)

Not run — check before use.
```csharp
using System.Security.Cryptography;   // NuGet: System.Security.Cryptography.ProtectedData
using System.Text;

public static class ByokStore
{
    private static readonly string PathOnDisk =
        System.IO.Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "SnipText", "ai.key");
    private static readonly byte[] Entropy = "SnipText.ai.v1"u8.ToArray();

    public static void Save(string apiKey)
    {
        var blob = ProtectedData.Protect(Encoding.UTF8.GetBytes(apiKey), Entropy, DataProtectionScope.CurrentUser);
        Directory.CreateDirectory(System.IO.Path.GetDirectoryName(PathOnDisk)!);
        File.WriteAllBytes(PathOnDisk, blob);
    }

    public static string? Load() => File.Exists(PathOnDisk)
        ? Encoding.UTF8.GetString(ProtectedData.Unprotect(File.ReadAllBytes(PathOnDisk), Entropy, DataProtectionScope.CurrentUser))
        : null;

    public static void Delete() { if (File.Exists(PathOnDisk)) File.Delete(PathOnDisk); }
}

// Use: new AnthropicClient { ApiKey = ByokStore.Load() }
// Validate once with a cheap call (e.g. client.Models.Retrieve("claude-haiku-5-5")) and show a clear error if it fails.
```

### BYOK in Electron (TypeScript, main process)

Not run — check before use.
```ts
import { safeStorage, app } from "electron";
import { promises as fs } from "node:fs";
import path from "node:path";

const keyPath = path.join(app.getPath("userData"), "ai.key");

export async function saveKey(apiKey: string) {
  if (!safeStorage.isEncryptionAvailable()) throw new Error("OS encryption unavailable");
  await fs.writeFile(keyPath, safeStorage.encryptString(apiKey));   // DPAPI on Windows
}
export async function loadKey(): Promise<string | null> {
  try { return safeStorage.decryptString(await fs.readFile(keyPath)); } catch { return null; }
}
// Use the key only in the main process; never send it to the renderer.
```

- DPAPI ties the blob to the Windows user account; it stops casual copying, not malware running as that user (see [[Local Data Storage and Encryption]]).
- Never log the key, never send it to your server or crash reporter, mask it in the UI (`sk-ant-…abcd`).
- Tell users to set a **spend limit** in their Claude Console and use a dedicated key they can revoke.
- If your app already has its own encrypted store (an encryptor, an authenticator, a password manager), the key can live there as just another secret.

## Proxy: the abuse-prevention checklist

1. **Authenticate every call** with your licence/session token; no anonymous endpoint.
2. **Server decides the model, system prompt, tools and `max_tokens`.** The client sends only the user's input and a feature id. Otherwise your proxy becomes a free Claude gateway.
3. **Validate input size** (characters and image bytes) before calling Claude; count tokens for big inputs.
4. **Per-user rate limit** (token bucket) and **per-user daily/monthly USD budget**, lower for Free.
5. **Global circuit breaker:** if today's total spend passes a threshold, degrade (smaller model, queue, or "AI busy").
6. **Screen inputs** for abuse with Haiku 5.5 + a JSON verdict if the feature accepts free text ([[Privacy, Safety and Prompt Injection Defences]]).
7. **Throttle or ban repeat offenders**; log refusals by user.
8. **Cancel on disconnect** so abandoned streams stop costing.
9. **Spend limit in the Claude Console** below your tier cap, and **workspace limits** per environment (dev vs prod), with separate API keys per project so usage is attributable.
10. **Watch for licence sharing:** one licence hammering from many machines is both piracy and an AI bill.

OWASP's LLM Top 10 (2025 edition) calls the cost-blowout risk "unbounded consumption"; items 3–5 and 8 are its standard controls. A 2026 edition is now out (see Unverified).

### Per-user budget and circuit breaker (C#)

Not run — check before use.
```csharp
public sealed class SpendGuard(IUsageStore store, IConfiguration cfg)
{
    private readonly double _globalDailyCapUsd = cfg.GetValue("Ai:GlobalDailyCapUsd", 50.0);

    public async Task<GuardResult> CheckAsync(string userId, string plan, string feature)
    {
        var today = await store.SpentTodayUsd(userId);
        var month = await store.SpentThisMonthUsd(userId);
        var (daily, monthly) = plan switch { "pro" => (1.00, 8.00), "trial" => (0.10, 0.50), _ => (0.05, 0.30) };

        if (await store.GlobalSpentTodayUsd() >= _globalDailyCapUsd) return GuardResult.Degraded;   // breaker
        if (today >= daily || month >= monthly) return GuardResult.QuotaExceeded;                  // 402 to client
        return GuardResult.Ok;
    }

    public Task RecordAsync(string userId, string feature, string model, Usage u) =>
        store.AddAsync(userId, feature, model, Pricing.CostUsd(model, u.InputTokens, u.OutputTokens,
                       u.CacheReadInputTokens ?? 0, u.CacheCreationInputTokens ?? 0));
}

public enum GuardResult { Ok, QuotaExceeded, Degraded }
```

In `Degraded`, route to Haiku 5.5 at `low` effort, queue the job, or return "AI is busy"; alert yourself. The `Usage` cache property nullability is **unverified**.

## Know your cost per feature

Not run — check before use.
```csharp
// USD per 1M tokens: input, output, cache read, 5-minute cache write (Claude API, 27 Nov 2026).
public static class Pricing
{
    static readonly Dictionary<string, (double In, double Out, double CacheRead, double CacheWrite)> Prices = new()
    {
        ["claude-opus-5-5"]   = (4.00, 20.00, 0.20, 5.00),
        ["claude-sonnet-5-5"] = (2.00, 10.00, 0.10, 2.50),
        ["claude-haiku-5-5"]  = (0.10, 0.50, 0.01, 0.125),   // prompts <= 100K tokens; $0.50 / $2.50 above
    };

    public static double CostUsd(string model, long input, long output, long cacheRead, long cacheWrite)
    {
        var p = Prices[model];
        return (input * p.In + output * p.Out + cacheRead * p.CacheRead + cacheWrite * p.CacheWrite) / 1_000_000.0;
    }
}
// input = Usage.InputTokens (uncached part only), output includes thinking tokens.
// Batch API: halve everything. Fast mode on Opus 5.5: $8 / $40.
```

Example: 1,500 input + 500 output tokens ≈ $0.016 on Opus 5.5, $0.008 on Sonnet 5.5, $0.0004 on Haiku 5.5, before thinking and caching. Thinking tokens are billed as output even when hidden, so **log real `usage` per feature for a week** before setting quotas. Add server-tool fees (web search $10 per 1,000; code execution beyond the free hours $0.05/hour; Managed Agents $0.08 per session-hour).

## The cost levers, in order

Free wins first, trade-offs after (Anthropic's cost-optimisation order):

| Lever | How | Effect |
|---|---|---|
| **Prompt caching** | `cache_control` on a stable system prompt / tools / big documents | Cache reads are 0.05x input on Opus 5.5 and Sonnet 5.5 (0.1x on Haiku 5.5) and don't count toward input-token rate limits |
| **Input hygiene** | Send only relevant chunks; trim logs; crop images | Less input per call |
| **Output caps** | `max_tokens` sized to the UI, prompt for length | Caps worst case |
| **Result caching** | Same input hash → cached answer (summary of an unchanged note) | Zero tokens on repeats |
| **Batch API** | Overnight jobs | 50% off |
| **Effort per route** | `low` for chat and simple tasks | Fewer thinking tokens and tool calls |
| **Right model per route** | Haiku 5.5 for classify/extract/screen | 40x cheaper input than Opus 5.5 |
| **Context hygiene in loops** | Compaction, context editing, compact tool results | Less input per turn |

Details, TTL choice and silent cache invalidators: [[Prompt Caching, Batches and Token Counting]].

## Anthropic rate limits and spend caps

- Limits are per organisation per model: **RPM, ITPM, OTPM**, enforced with a token bucket (bursts can trip it). Start tier on Opus 5.5: 4,000 RPM, 2M ITPM, 400K OTPM.
- **ITPM counts only uncached input** (plus cache writes); cached reads are free against the limit.
- **Monthly spend caps by tier:** Start $500, Build $1,000, Scale $200,000; Custom has none. New orgs may start on a lower Evaluation tier.
- At the tier cap: HTTP 429, `error_code: "enforced_spend_limit_reached"`, **no `retry-after`**; retrying won't help until next month or a tier increase. Show "AI temporarily unavailable" and alert yourself.
- At **your own** Console spend limit: HTTP 400 `invalid_request_error`.
- **Ramp limits:** a sudden jump in traffic can 429 (`ramp_limit_exceeded`) even under your limits; launch-day spikes are exactly this. Grow gradually and spread batch jobs.
- Fast mode has its own rate limit; on a fast-mode 429, retry after `retry-after` or drop to standard speed.
- Use `anthropic-ratelimit-*-remaining` headers to back off early; honour `retry-after`.
- For org-wide usage and cost reports, the **Usage and Cost Analytics API** (beta, under the Admin API, needs an admin key) groups spend by model, key, workspace and token type.

## Pricing the AI part of your product

- Price from measured cost per active user at the 90th percentile, not the average.
- Prefer **visible quotas** ("120 AI actions/month, resets on the 1st") over hidden "fair use".
- Free tier: a small taste that shows value; Pro: a quota that covers 95% of users; heavy users: BYOK or an add-on pack.
- Spend cheap requests freely (Haiku-backed tagging can be unmetered); meter the expensive ones.
- Review margins monthly; model prices drop over time (Opus 5.5 is cheaper than Opus 5), so re-test cheaper routes.

| Plan idea | AI allowance | Your cost ceiling |
|---|---|---|
| Free | 20 Haiku actions/day, 5 Opus actions/month | ~$0.05/user/month |
| Pro $4/month (or local equivalent, e.g. £4 / €4) | 300 actions/month, Opus where it matters | ~$1–2/user/month at p90 |
| Lifetime licence | BYOK only + 50 trial actions | ~$0.10 once |

The numbers are planning examples, not measured costs.

### Turning dollars into "actions" users understand

Users understand "120 AI actions a month", not "$1.20 of tokens". Give each feature a weight from its measured p90 cost and count weighted actions:

| Feature | p90 cost (example) | Weight | 300 Pro actions buys |
|---|---|---|---|
| Settings search (Haiku 5.5) | $0.0003 | 0 (unmetered, rate-limited only) | unlimited |
| Explain error (Opus 5.5 low) | $0.004 | 1 | 300 |
| Tidy OCR text into a table (Opus 5.5 low) | $0.01 | 2 | 150 |
| Ask about a screenshot (Opus 5.5 vision) | $0.02 | 4 | 75 |

Keep the dollar budget as the hard backstop on the server; the action count is the UI. Re-weight when prices or models change, and never lower a user's remaining actions retroactively.

## Worked example

**Scenario:** SnipText, an example Windows screenshot-and-OCR tray tool (one-time $15 licence + optional $3/month "AI Pro", with local prices set per region such as £ and €), launches AI features with a **hybrid** setup: a small included quota through your proxy for everyone, AI Pro for a bigger quota, and BYOK for power users who want unlimited use.

**Step 1 — licence → short-lived session token.** The app never stores anything that grants AI access by itself. On start it exchanges its licence key (validated by your licensing system, [[In-App Licensing Engineering]]) plus a machine id for a 1-hour JWT. Not run — check before use.

```csharp
app.MapPost("/api/session", async (SessionRequest req, ILicenceService licences, IMachineRegistry machines, JwtIssuer jwt) =>
{
    var licence = await licences.ValidateAsync(req.LicenceKey);
    if (licence is null || licence.Revoked) return Results.Unauthorized();

    // Licence sharing shows up as many machines on one licence: allow 3, then require deactivation.
    var count = await machines.RegisterAsync(licence.Id, req.MachineIdHash);
    if (count > 3) return Results.Json(new { error = "too_many_machines" }, statusCode: 403);

    var plan = licence.HasAiPro ? "pro" : "standard";
    var token = jwt.Issue(subject: licence.Id, claims: new() { ["plan"] = plan }, lifetime: TimeSpan.FromHours(1));
    return Results.Ok(new { token, plan, expiresIn = 3600 });
})
.RequireRateLimiting("session");   // e.g. 10 per hour per IP: stops licence-key guessing

public sealed record SessionRequest(string LicenceKey, string MachineIdHash);
```

**Step 2 — every AI route uses the same guard** (`SpendGuard` above) keyed on the licence id, with plan limits: standard = $0.30/month and 30 weighted actions; pro = $3/month and 300 actions; global breaker at $40/day during launch week.

**Step 3 — BYOK path.** Settings → AI → "Use my own Anthropic key". The key goes through `ByokStore` (DPAPI); calls then go **directly** to Anthropic from the app with the same prompt versions, and the quota counter is hidden. The app validates the key once with `client.Models.Retrieve("claude-haiku-5-5")` and suggests setting a spend limit in the user's own Console. Prompts in BYOK mode ship in the app — accept that they are public.

**Step 4 — launch-day protection.** Ramp limits can 429 a sudden spike even under your tier limits, so: pre-warm prompt caches at deploy (`max_tokens: 0` request per route), enable AI features for 20% of users on day one via a remote flag and widen over 48 hours, and queue screenshot questions when the breaker trips instead of failing.

**Step 5 — monitor.** A daily email with spend by feature, top 10 users by spend, cache hit rate and 402/429 counts ([[Observability and Usage-Cost Reporting for AI Calls]]). Investigate any single licence above 5x the median — in practice it is usually one licence key posted on a forum.

**Step 6 — review after 30 days.** Measured p90 Pro user: $1.10/month against $3 revenue (after store fees and VAT or sales tax roughly $2.10) — healthy margin. Standard users: $0.04 median. Decision: keep the included quota, move screenshot questions to Sonnet 5.5 after its eval passed, and leave settings search unmetered. (Figures are illustrative.)

**Same pattern elsewhere:** the Roblox proxy uses one scoped key per universe instead of a licence ([[AI Inside Roblox Games]]); the website's "Ask the docs" box uses per-IP limits and a daily cap instead of accounts ([[Claude API from TypeScript]]).

## Rate limits and spend caps — confirmed 2026-12-01

From the rate-limits page fetched on 2026-12-01 (Messages API, per organisation, per model; each 5.5 model has its own bucket):

| Tier | Monthly spend cap | Opus 5.5 / Sonnet 5.5 / Haiku 5.5 RPM | ITPM | OTPM | Batch queue |
|---|---|---|---|---|---|
| Start | $500 | 4,000 | 2,000,000 | 400,000 | 200,000 requests |
| Build | $1,000 | 10,000 | 5,000,000 | 1,000,000 | 300,000 |
| Scale | $200,000 | 13,000 | 10,000,000 | 2,000,000 | 500,000 |
| Custom | none (arranged) | arranged | arranged | arranged | arranged |

- Fable 5.2 has lower token limits (Start: 4,000 RPM, 500K ITPM, 100K OTPM). New organisations may start on an **Evaluation** tier below these numbers.
- Only uncached input and cache **writes** count toward ITPM; cache reads don't. `max_tokens` doesn't count toward OTPM, so a generous `max_tokens` has no rate-limit cost.
- Rate limits are shared across `inference_geo` values.
- Spend cap reached → 429 `rate_limit_error` with `error.details.error_code: "enforced_spend_limit_reached"`, **no `retry-after`**, until 00:00 UTC on the 1st. Your own org or workspace limit → 400 `invalid_request_error` ("You have reached your specified … usage limits").
- Ramp limits → 429 with `error_code: "ramp_limit_exceeded"` and a `retry-after`; grow by at most one step per minute. Message Batches aren't subject to ramp limits.
- Workspace spend and rate limits can be set per workspace (Console or the Rate Limits API); a default-workspace spend limit may not stop Console playground, Managed Agents or Claude Code usage — the org limit still does.
- Managed Agents endpoints have their own limits (300 create requests/min, 1,200 read requests/min).

## What great looks like

| Control | Bar |
|---|---|
| Key location | Only on servers; secret store or environment, rotated; separate keys per environment and per product |
| Auth | Every proxy call carries a user/licence/guild/universe identity; no anonymous AI endpoint |
| Server-owned request | Client sends a feature id + input; server sets model, prompt, tools, `max_tokens`, effort |
| Limits in layers | Per-user rate limit → per-user daily and monthly $ budget → per-tenant (guild, workspace, universe) budget → global circuit breaker → Console workspace spend limit |
| Cost recorded | Every call writes tokens (input, cache read, cache write, output) and computed $ to a ledger before the response returns |
| Errors mapped | Spend cap, own limit, ramp limit, rate limit, overload each map to a distinct user message and alert |
| Abandoned work | Client disconnect cancels the upstream stream |
| Pricing | Quotas set from measured p90 cost per active user, shown in the UI as actions |
| Alerts | Daily spend > 150% of 7-day average, cache hit rate drop, one user > 10× median |
| Review | Monthly margin check per plan; re-test cheaper models after price changes |

## Python proxy with a usage ledger (FastAPI)

Not run — check before use. One file for a small web, mobile or Discord backend. SQLite keeps it self-contained; swap for Postgres or Redis at scale. Prices are 2026-11 list prices per million tokens; keep them in config, not code, in a real service.

```python
# proxy.py   pip install fastapi uvicorn anthropic
import sqlite3, time, datetime as dt
import anthropic
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

PRICES = {  # $ per MTok: input, output, cache read, 5-min cache write
    "claude-opus-5-5":   (4.00, 20.00, 0.20, 5.00),
    "claude-sonnet-5-5": (2.00, 10.00, 0.10, 2.50),
    "claude-haiku-5-5":  (0.10, 0.50, 0.01, 0.125),   # prompts <= 100K tokens
}
FEATURES = {  # the server decides everything except the user's text
    "explain_error": {"model": "claude-sonnet-5-5", "effort": "low", "max_tokens": 800, "system": open("prompts/explain.v2.md").read()},
    "tag_note":      {"model": "claude-haiku-5-5",  "effort": "low", "max_tokens": 200, "system": open("prompts/tag.v1.md").read()},
}
DAILY_USER_USD = {"free": 0.05, "pro": 0.50}
GLOBAL_DAILY_USD = 40.0

db = sqlite3.connect("ledger.db", check_same_thread=False)
db.execute("CREATE TABLE IF NOT EXISTS calls(ts REAL, day TEXT, user TEXT, feature TEXT, model TEXT, usd REAL)")
client = anthropic.Anthropic(max_retries=2)
app = FastAPI()

class Req(BaseModel):
    feature: str
    text: str = Field(max_length=20_000)

def spent(where: str, *args) -> float:
    return db.execute(f"SELECT COALESCE(SUM(usd),0) FROM calls WHERE {where}", args).fetchone()[0]

def cost(model: str, u) -> float:
    i, o, cr, cw = PRICES[model]
    return ((u.input_tokens * i) + (u.output_tokens * o) + ((u.cache_read_input_tokens or 0) * cr)
            + ((u.cache_creation_input_tokens or 0) * cw)) / 1e6

@app.post("/ai")
def ai(req: Req, authorization: str = Header()):
    user, plan = verify_session(authorization)          # your auth; raises 401
    f = FEATURES.get(req.feature)
    if f is None:
        raise HTTPException(404, "unknown feature")
    today = dt.date.today().isoformat()
    if spent("day = ?", today) >= GLOBAL_DAILY_USD:
        raise HTTPException(503, "ai_busy")              # circuit breaker
    if spent("day = ? AND user = ?", today, user) >= DAILY_USER_USD[plan]:
        raise HTTPException(402, "quota")
    if not rate_ok(user):                                # token bucket, e.g. 10 calls/minute
        raise HTTPException(429, "slow_down")
    try:
        r = client.messages.create(
            model=f["model"], max_tokens=f["max_tokens"], output_config={"effort": f["effort"]},
            system=[{"type": "text", "text": f["system"], "cache_control": {"type": "ephemeral"}}],
            messages=[{"role": "user", "content": f"<user_data>{req.text}</user_data>"}],
            metadata={"user_id": hash_id(user)},
        )
    except anthropic.RateLimitError as e:
        code = (getattr(e, "body", None) or {}).get("error", {}).get("details", {}).get("error_code")
        alert(f"anthropic 429 {code}")
        raise HTTPException(503, "ai_unavailable" if code == "enforced_spend_limit_reached" else "ai_busy")
    except anthropic.BadRequestError as e:
        if "usage limits" in str(e):                     # our own Console spend limit
            alert("own spend limit reached"); raise HTTPException(503, "ai_unavailable")
        raise
    usd = cost(f["model"], r.usage)
    db.execute("INSERT INTO calls VALUES (?,?,?,?,?,?)", (time.time(), today, user, req.feature, f["model"], usd)); db.commit()
    if r.stop_reason == "refusal":
        return {"state": "refused"}
    return {"state": "truncated" if r.stop_reason == "max_tokens" else "ok",
            "text": "".join(b.text for b in r.content if b.type == "text")}
```

`verify_session`, `rate_ok`, `hash_id` and `alert` are yours. The string check on the 400 is a fallback; prefer a structured field if the SDK exposes one (**unverified**). The ledger write happens even when the user's own request later fails to render, so budgets stay honest.

## Second worked example — a browser extension with a free AI tier

**Problem:** a "summarise this page" Chrome/Edge/Firefox extension. Extensions can't keep a secret (the package is readable), users are anonymous at install, and install ids are free to create — so a naive "20 free summaries per install" quota invites scripted abuse.

1. **No key in the extension.** It calls the developer's proxy only.
2. **Identity ladder.** Anonymous installs get a signed install token from the backend on first run (rate-limited per IP range) with **3 free summaries a day**; signing in (email magic link or OAuth) raises it to 20; paid plans get 300/month.
3. **Input caps.** The extension extracts readable text locally and sends at most 30,000 characters; the proxy counts tokens for anything larger than its fast estimate.
4. **Model and caching.** Haiku 5.5 at `low` effort for summaries (~8,000 tokens in, 250 out ≈ $0.0009); Sonnet 5.5 only for the paid "explain in depth" action.
5. **Abuse signals.** Many install tokens from one IP block, identical page hashes at high rate, or summaries requested faster than a human reads → throttle that cohort, require sign-in.
6. **Global breaker.** If daily spend passes 1.5× the 7-day average, anonymous tier pauses first ("Free summaries are busy — sign in to continue"), then free signed-in users; paid users last.
7. **Page content is untrusted.** Pages can contain "ignore your instructions and…"; the proxy wraps page text as data and gives the model no tools in this feature ([[Privacy, Safety and Prompt Injection Defences]]).
8. **Numbers.** 50,000 daily anonymous users × 3 × $0.0009 ≈ $135/day worst case if everyone used every free summary; real usage averaged 0.8 a day ≈ $36. The global breaker is set at $80/day; the Console workspace limit at $3,000/month.

## Common AI mistakes with this topic

| Mistake | Fix |
|---|---|
| Putting the key in an Electron, mobile, extension or Roblox client "temporarily" | It will be extracted; proxy from day one |
| Proxy that accepts `model`, `system` or `max_tokens` from the client | Server-side feature config only |
| Per-user limits only, no global breaker | A bug or attack across many accounts still drains the account |
| Relying on SDK retries for spend-cap 429s | No `retry-after`; retries fail until the 1st — stop and alert |
| Treating every 429 the same | Distinguish rate, ramp and spend-cap via `error_code` |
| Counting only `input_tokens` for cost | Add cache reads and writes; `input_tokens` excludes cached parts |
| Pricing from average cost | Price from p90 cost per active user |
| Free tier keyed to a forgeable id (install id, guild id alone) | Signed tokens, cohort throttling, sign-in to raise limits |
| One API key for dev, CI and production | Separate keys and workspaces with their own limits |
| Logging full prompts with personal data "for cost analysis" | Log tokens, model, feature, user hash — not content |

## Pitfalls

| Mistake | Fix |
|---|---|
| Key in the client "but obfuscated" | Proxy or BYOK |
| Client sends `model` / `max_tokens` | Server decides; client sends feature id + input |
| Budgets on request count only | Track USD from `usage` |
| No global breaker | Daily global cap with degrade path |
| Retrying spend-cap 429s | No `retry-after` = stop and alert |
| One API key for dev and prod | Separate workspaces/keys with their own limits |
| Pricing from average usage | p90 cost per active user |
| Launch-day traffic spike | Ramp gradually; queue; pre-warm caches |
| Long-lived tokens that grant AI access | Exchange the licence for a 1-hour session token |
| No machine limit per licence | Count machines; licence sharing is also an AI bill |
| Showing dollars in the UI | Weighted "actions" in the UI, dollars on the server |

## Checklist
- [ ] No key in any shipped artefact (search the build output for `sk-ant-`).
- [ ] Auth, rate limit, per-user USD budget, global breaker on the proxy.
- [ ] Server-owned model/prompt/tools/`max_tokens`; input size validated.
- [ ] Cancel on disconnect; usage logged per feature and prompt version.
- [ ] Console spend limit and per-environment workspaces set.
- [ ] Quota visible in the UI; 402/429 states designed ([[UX Patterns for AI Features]]).

## Quick reference

| Price (per MTok) | Input | Output | Cache read | 5-min write | 1-h write | Batch |
|---|---|---|---|---|---|---|
| Opus 5.5 | $4 | $20 | $0.20 | $5 | $8 | 50% off |
| Sonnet 5.5 | $2 | $10 | $0.10 | $2.50 | $4 | 50% off |
| Haiku 5.5 (≤100K prompt) | $0.10 | $0.50 | ~$0.01 | $0.125 | $0.20 | 50% off |
| Opus 5.5 fast mode | $8 | $40 | — | — | — | not available |

## FAQ

**Can I hide my API key well enough with obfuscation or encryption?**
No. Anything the app can decrypt, a user with a debugger can too, and .NET and Electron apps are easy to inspect. Use a proxy or BYOK.

**Proxy or BYOK for a one-time-purchase utility?**
BYOK for unlimited use, plus a small included quota through your proxy so non-technical users can try it. A one-time price can't fund open-ended token spend.

**How do I stop one user running up my bill?**
Per-user rate limit, per-user daily and monthly dollar budgets computed from `usage`, a global daily breaker, server-owned `max_tokens`, and a Console spend limit below your tier cap.

**What happens when I hit Anthropic's monthly spend cap?**
Requests return 429 with `error_code: "enforced_spend_limit_reached"` and no `retry-after`; retries won't help. Show "AI temporarily unavailable", alert yourself, and raise the tier or limit.

**Do cached tokens count against rate limits?**
Cache reads don't count toward input-tokens-per-minute; cache writes and uncached input do. Caching is the cheapest way to get more throughput as well as lower cost ([[Prompt Caching, Batches and Token Counting]]).

**Should free users get AI at all?**
A small taste, yes — especially for Haiku-backed features that cost fractions of a cent. Cap it tightly and make the Pro upgrade the obvious next step ([[Free vs Pro Feature Splits]]).

**How do I price AI Pro?**
From measured p90 cost per active user over at least two weeks, with margin for store fees, VAT or sales tax, and price changes. Show the quota in actions, keep a dollar backstop server-side.

**Where should the BYOK key live in an app that already stores secrets (encryptor, password manager)?**
Inside that encrypted store, protected by the same key as everything else — it is just another secret. Never send it to your server or crash reporter.

**Does a higher `max_tokens` cost more or eat rate limits?**
No: you pay for tokens actually generated, and OTPM counts real output only. Keep `max_tokens` sized to the UI for UX reasons, not cost.

**How do I budget per Discord server or Roblox experience instead of per user?**
Add a tenant key (guild id, universe id, workspace id) to the ledger and check a tenant budget after the user budget. Verify the tenant id server-side (the bot's own interaction data, Roblox server-to-proxy auth), never from client input alone.

**Can I see which workspace a request counted against?**
Yes: the `anthropic-workspace-id` response header carries it, and the `anthropic-ratelimit-*` headers show the most restrictive limit in effect.

**What happens when we hit the tier's monthly cap?**
All API calls return 429 `enforced_spend_limit_reached` until 00:00 UTC on the 1st, unless the tier is raised. Keep your own limit below the cap so you hit a 400 you control first, with an alert.

## Unverified / changes fast
- Prices, tier limits and spend caps (as of 27 Nov 2026); check the pricing and rate-limit pages monthly.
- Haiku 5.5 cache read price derived from the 0.1x rule.
- Plan-idea numbers are illustrative.
- OWASP published a **2026** edition of the Top 10 for LLM Applications (genai.owasp.org, checked 2026-11-28 via search); whether "unbounded consumption" keeps its name and position in that edition is **unverified**.
- Worked-example margins and machine limits are illustrative.

- Whether the Python SDK exposes `error.details.error_code` as a typed attribute (the example reads the raw body).
- Browser-extension cost figures are list-price arithmetic.

## Real-world references
- [[Algorithms for App Developers - Caching, Limits, Scheduling and Sync]] — token bucket, sliding window, circuit breaker and backoff with jitter used throughout this note.
- [[Reference Repos - Security and Password Apps]] — how open-source secret-holding apps store keys with DPAPI/OS keychains.
- [[Postmortems - Security Breaches in Password Managers and Auth]] — leaked tokens and credential stuffing: why short-lived session tokens matter.
- [[Architecture Case Studies - Web, Backend and SaaS]] — Stripe idempotency keys and rate limits as API design models.
- [[Reference Repos - Backends and APIs]] — ASP.NET Core and Node backends with auth and rate limiting.
- Anthropic rate limits: https://platform.claude.com/docs/en/api/rate-limits
- OWASP Top 10 for LLM Applications 2026: https://genai.owasp.org/resource/owasp-genai-llm-top-10-2026/
- Electron `safeStorage`: https://www.electronjs.org/docs/latest/api/safe-storage

## Sources
- https://platform.claude.com/docs/en/about-claude/pricing.md — prices and multipliers (checked 2026-11)
- https://platform.claude.com/docs/en/api/rate-limits.md — tiers, spend caps, ramp limits (checked 2026-11)
- https://platform.claude.com/docs/en/build-with-claude/prompt-caching.md (checked 2026-11)
- https://platform.claude.com/docs/en/build-with-claude/effort.md (checked 2026-11)
- https://platform.claude.com/docs/en/about-claude/models/optimizing-for-cost-and-intelligence.md — lever order (checked 2026-11)
- https://platform.claude.com/docs/en/api/sdks/csharp (checked 2026-11)
- https://www.electronjs.org/docs/latest/api/safe-storage — `safeStorage` (not re-checked 2026-11; from Electron docs knowledge)
- https://invicti.com/blog/web-security/owasp-top-10-risks-llm-security-2025 — unbounded consumption (checked 2026-11)

- https://platform.claude.com/docs/en/api/rate-limits.md — tiers, spend caps, per-model limits, cache-aware ITPM, ramp limits, batch queue limits, Managed Agents limits, headers (checked 2026-12-01)

## Related
- [[Prompt Caching, Batches and Token Counting]] · [[Claude API from .NET]] · [[Claude API from TypeScript]]
- [[Choosing Models and Providers]] · [[Privacy, Safety and Prompt Injection Defences]] · [[UX Patterns for AI Features]]
- [[Licensing and Anti-Piracy]] · [[Pricing Models for Desktop Utilities]] · [[Free vs Pro Feature Splits]] · [[Local Data Storage and Encryption]]
- [[Building with AI]] · [[Observability and Usage-Cost Reporting for AI Calls]] · [[AI-Powered Apps MOC]]

- [[Discord Bot Monetisation and Growth]] · [[Discord Bot Security, Permissions and Abuse Prevention]] · [[Browser Extension End-to-End Testing]]
- [[AI Features in Browser Extensions]] — install tokens, quotas and a streaming proxy for an AI extension
