---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [software, architecture, validation, trust-boundaries, parsing, schemas, zod, pydantic, fluentvalidation]
source: claude-chat
cssclasses: [sec-architecture]
type: guide
summary: "Where input is checked and by whom: the five validation layers (shape at the boundary, domain invariants, business rules needing data, UI feedback, storage constraints), 'parse, don't validate' so checked data has its own type, one schema shared between client and server, stable error shapes mapped to fields, and the trust boundaries of desktop apps, web APIs, Discord bots, browser extensions and Roblox remotes, with C# (.NET 10), TypeScript (Zod 4), Python (Pydantic 2) and Luau code."
use-when: ["deciding where validation code should live in a new feature", "the same rule is checked in the UI, the API and the database and the three disagree", "malformed JSON, imports, webhook payloads or RemoteEvent arguments crash or corrupt the app", "designing error responses that a form can map back to fields", "an AI-generated feature validates in the UI only"]
stack: [csharp, dotnet, typescript, zod, python, pydantic, luau, roblox]
level: intermediate
---

# Validation Architecture - Trust Boundaries and Parse, Don't Validate

> [!summary] TL;DR
> - **Validate at every trust boundary, once, by parsing into a type that proves it was checked.** Inside the boundary, code takes `EmailAddress`, `Quantity` or a parsed `CreateOrderCommand`, never raw `string`/`dict`/`any`. That is "parse, don't validate".
> - **Five layers, five jobs:** (1) **shape** at the boundary (types, required fields, lengths, formats) via a schema; (2) **domain invariants** in constructors/factories (can never be bypassed); (3) **business rules that need data** (unique name, enough stock, permission) in use cases; (4) **UI feedback** (a copy of layer 1 for speed, never the only check); (5) **storage constraints** (NOT NULL, UNIQUE, CHECK, FK) as the last net.
> - **One schema, many uses.** Define the boundary schema once (Zod / Pydantic / JSON Schema / C# record + validator) and derive types, form rules, OpenAPI and docs from it, so client and server never disagree. See [[Code Generation - Source Generators, Schemas and API Clients]].
> - **Errors are data with stable codes and field paths** (`{ path: "items[2].qty", code: "too_small", params: { min: 1 } }`), returned as RFC 9457 problem details from APIs and mapped onto form fields in UIs.
> - **Every boundary is a trust boundary**: HTTP requests, webhook payloads, files the user opens, imports, clipboard and drag-drop, IPC from other processes, config files, environment variables, LLM output, Discord interaction options, browser-extension messages and **every Roblox RemoteEvent argument**.

## Use this note when

- Starting a feature that takes input from anywhere outside the code (user, network, disk, another process, an AI model).
- A bug report says "it accepted a negative quantity", "import crashed on row 4,113", "the API returned 500 for a missing field".
- Validation logic is duplicated across view model, controller and SQL, with different limits in each.
- **Read instead:** [[Forms and Validation UX]] and [[Forms and Validation with React Hook Form and Zod]] for how errors look and when to show them, [[Domain Modelling for Apps]] for value objects and invariants in depth, [[Authorization Architecture - Roles, Permissions and Policies]] for "may this user do this" (a different question from "is this input valid"), [[Error Handling Result Types and Resilience]] for result types, [[Client-Server Architecture and Remote Security]] for Roblox remote security as a whole.

## Validation vs parsing

| "Validate" style | "Parse" style |
|---|---|
| `bool IsValid(string email)` then keep passing `string` around | `EmailAddress.TryParse(string) → Result<EmailAddress>` |
| Every function re-checks (or forgets to) | Only the parser checks; the type is the proof |
| Callers can skip the check | The constructor is private; you cannot get an `EmailAddress` without parsing |
| Errors are booleans | Errors are structured (`code`, `path`, `params`) |
| Shape and meaning mixed | Shape parsed at the boundary; meaning enforced by the domain type |

The payoff: functions deep in the app stop defending against inputs that cannot exist. A `Quantity` is always 1–999; a `ParsedImportRow` always has a valid date.

## The five layers

| # | Layer | Checks | Where | Can it be skipped by an attacker? | Tooling |
|---|---|---|---|---|---|
| 1 | **Boundary shape** | Types, required, length, ranges, enums, formats, max collection sizes, unknown fields | API endpoint/handler entry, file loader, IPC receiver, RemoteEvent handler | No (it is server/receiver side) | Zod 4, Pydantic 2, System.Text.Json + DataAnnotations/FluentValidation/MiniValidation, JSON Schema, t.guard-style Luau checks |
| 2 | **Domain invariants** | Rules that must *always* hold for the type (end ≥ start, total = sum of lines, quantity > 0) | Constructors, factories, aggregate methods | No | Value objects, private setters, closed hierarchies |
| 3 | **Contextual business rules** | Need data or time: name unique, stock available, coupon not expired, rate limits, ownership | Use case / application service | No | Plain code with repositories; DB constraints back them |
| 4 | **UI feedback** | Same as layer 1 (+ some layer 3 checks via async calls) for instant feedback | View model, form library | **Yes** (client is untrusted) | Shared schema, React Hook Form, CommunityToolkit `ObservableValidator` |
| 5 | **Storage constraints** | NOT NULL, UNIQUE, CHECK, FK, column lengths | Database schema | No | SQL DDL, EF Core config |

Rules of thumb:

- **Layer 1 rejects garbage fast and cheaply**, before any DB call. It does not know about other records.
- **Layer 2 is the only one that can never be bypassed** by an import, a sync merge, a test fixture or a future endpoint. Put "must always be true" rules there.
- **Layer 3 races.** "Is the name unique?" checked in code can pass for two concurrent requests. Back it with a UNIQUE constraint (layer 5) and map the constraint violation to the same error code.
- **Layer 4 duplicates layer 1 for UX only.** If deleting the UI validation would let bad data in, the architecture is wrong.
- **Layer 5 is the net**, not the primary check: a constraint error message is not a user-facing message.

## Trust boundaries by app type

| App type | Boundaries to parse at | Notes |
|---|---|---|
| Web API / SaaS | HTTP body, query, route, headers; webhook payloads; queue messages; uploaded files | Body size limits before parsing; reject unknown fields on commands |
| Desktop app | Files the user opens (including "your own" save format), imports, clipboard, drag-drop, command-line args, named-pipe/IPC messages, config/settings files, registry values, update manifests | A settings file edited by hand is untrusted; an elevated helper must parse every IPC message ([[Multi-Process Desktop Architecture]]) |
| Mobile app | Deep link parameters, push payloads, share-extension input, API responses | Deep links are attacker-controlled URLs |
| Browser extension | Messages from content scripts (they run in hostile pages), `postMessage`, storage written by older versions, web page DOM | Service worker must validate every `runtime.onMessage` payload and check `sender` |
| Discord bot | Slash-command options (typed but still user text), modal inputs, button `custom_id`s (client-supplied!), message content, webhook payloads | `custom_id` can be forged by modified clients; parse and re-authorise |
| Roblox game | **Every RemoteEvent/RemoteFunction argument**, attributes set by the client on its own character, `MessagingService` payloads, DataStore data from older versions | Clients send any Lua value: wrong types, NaN, inf, huge strings, tables with metatables stripped, Instances they should not reference |
| CLI | Arguments, env vars, stdin, config files | Fail with exit code 2 and a usage message |
| AI features | LLM output (structured output or tool calls), retrieved documents | Model output is untrusted input; parse with the same schema rigor |
| Game mods / plugins | Plugin manifests, mod config, scripting API calls | See [[Plugin and Extension Architectures]] |

## Error shape

Use one shape everywhere, so the UI can map any error to a field:

```json
{
  "type": "https://example.com/problems/validation",
  "title": "The request has invalid fields.",
  "status": 422,
  "errors": [
    { "path": "items[2].quantity", "code": "too_small", "message": "Must be at least 1.", "params": { "min": 1 } },
    { "path": "couponCode", "code": "coupon_expired", "message": "This coupon expired on 2026-11-30." }
  ]
}
```

- `path` uses one convention (dot + brackets) across languages.
- `code` is stable and machine-readable; `message` is for humans and may be localised client-side by code ([[Localisation for Desktop Apps]]).
- 400 for malformed JSON/shape you cannot even read; 422 for well-formed but invalid (pick one convention and document it). RFC 9457 defines `application/problem+json`; the `errors` extension member is a convention, not part of the RFC.

## Code: TypeScript with Zod 4 (shared client + server)

Not run — check before use. One schema module imported by a Next.js/Hono server and a React form.

```ts
// Not run — check before use. TypeScript 7, zod 4.x.
// packages/contracts/src/order.ts — shared by server and client.
import { z } from "zod";

export const Sku = z.string().trim().regex(/^[A-Z0-9-]{3,32}$/, { error: "Use 3–32 capital letters, digits or dashes." }).brand<"Sku">();
export const Quantity = z.int().min(1).max(999).brand<"Quantity">();
export const CouponCode = z.string().trim().toUpperCase().max(24).optional();

export const OrderLine = z.object({ sku: Sku, quantity: Quantity }).strict();

export const CreateOrder = z.object({
  customerEmail: z.email().max(254),
  lines: z.array(OrderLine).min(1).max(100),
  couponCode: CouponCode,
  deliverAfter: z.iso.date().optional(),            // "2026-12-24"
}).strict()                                         // reject unknown keys on commands
  .superRefine((o, ctx) => {
    const skus = new Set<string>();
    o.lines.forEach((l, i) => {
      if (skus.has(l.sku)) ctx.addIssue({ code: "custom", path: ["lines", i, "sku"], message: "Duplicate product.", params: { code: "duplicate" } });
      skus.add(l.sku);
    });
  });

export type CreateOrder = z.infer<typeof CreateOrder>;

export interface FieldError { path: string; code: string; message: string; params?: Record<string, unknown> }

/** Convert Zod issues into the app-wide error shape. */
export function toFieldErrors(error: z.ZodError): FieldError[] {
  return error.issues.map(i => ({
    path: i.path.reduce<string>((acc, p) => typeof p === "number" ? `${acc}[${p}]` : acc ? `${acc}.${String(p)}` : String(p), ""),
    code: (i as { params?: { code?: string } }).params?.code ?? i.code,
    message: i.message,
  }));
}
```

Server boundary (Hono), with layer 3 rules in the use case:

```ts
// Not run — check before use. hono 4.x.
import { Hono } from "hono";
import { CreateOrder, toFieldErrors, type FieldError } from "@app/contracts/order";

type Result<T> = { ok: true; value: T } | { ok: false; errors: FieldError[]; status: number };

export function ordersRoutes(useCases: { createOrder(cmd: CreateOrder, userId: string): Promise<Result<{ id: string }>> }) {
  const app = new Hono<{ Variables: { userId: string } }>();

  app.post("/orders", async (c) => {
    let raw: unknown;
    try { raw = await c.req.json(); }
    catch { return c.json({ type: "about:blank", title: "Body is not valid JSON.", status: 400 }, 400); }

    const parsed = CreateOrder.safeParse(raw);                         // layer 1
    if (!parsed.success) {
      return c.json({ type: "https://example.com/problems/validation", title: "Invalid fields.", status: 422,
                      errors: toFieldErrors(parsed.error) }, 422, { "content-type": "application/problem+json" });
    }
    const res = await useCases.createOrder(parsed.data, c.get("userId")); // layers 2–3 inside
    if (!res.ok) return c.json({ type: "https://example.com/problems/validation", title: "Order rejected.",
                                 status: res.status, errors: res.errors }, res.status as 409 | 422);
    return c.json(res.value, 201);
  });
  return app;
}
```

Client form (React Hook Form) uses the same schema for instant feedback and maps server errors back:

```ts
// Not run — check before use. react-hook-form 7.x, @hookform/resolvers 5.x (Zod 4 support: check).
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CreateOrder, type FieldError } from "@app/contracts/order";

export function useOrderForm() {
  const form = useForm({ resolver: zodResolver(CreateOrder), mode: "onBlur" });
  const applyServerErrors = (errors: FieldError[]) =>
    errors.forEach(e => form.setError(e.path as never, { type: e.code, message: e.message }));
  return { form, applyServerErrors };
}
```

Branded types (`Sku`, `Quantity`) mean a function taking `Quantity` cannot be called with a raw `number`: the brand is the proof of parsing.

## Code: C# (.NET 10) boundary + value objects + use case

Not run — check before use. Minimal API with built-in validation support for DataAnnotations (added in .NET 10 for minimal APIs; **verify** the exact `AddValidation()` behaviour), value objects for invariants, and a use case for contextual rules.

```csharp
// Not run — check before use. .NET 10, C# 14.
using System.ComponentModel.DataAnnotations;

// ----- Layer 2: domain types that cannot hold invalid values -----
public readonly record struct Quantity
{
    public int Value { get; }
    private Quantity(int value) => Value = value;
    public static Result<Quantity> Create(int value) =>
        value is >= 1 and <= 999
            ? Result.Ok(new Quantity(value))
            : Result.Fail<Quantity>(new FieldError("quantity", "out_of_range", "Must be 1–999.", new() { ["min"] = 1, ["max"] = 999 }));
}

public sealed record Sku
{
    public string Value { get; }
    private Sku(string v) => Value = v;
    public static Result<Sku> Create(string? raw)
    {
        var v = raw?.Trim().ToUpperInvariant();
        return v is { Length: >= 3 and <= 32 } && v.All(c => char.IsAsciiLetterUpper(c) || char.IsAsciiDigit(c) || c == '-')
            ? Result.Ok(new Sku(v))
            : Result.Fail<Sku>(new FieldError("sku", "invalid_format", "Use 3–32 capital letters, digits or dashes."));
    }
}

public sealed record FieldError(string Path, string Code, string Message, Dictionary<string, object>? Params = null)
{
    public FieldError At(string prefix) => this with { Path = string.IsNullOrEmpty(Path) ? prefix : $"{prefix}.{Path}" };
}

// ----- Layer 1: boundary DTO (shape only) -----
public sealed record CreateOrderRequest(
    [property: Required, EmailAddress, MaxLength(254)] string CustomerEmail,
    [property: Required, MinLength(1), MaxLength(100)] List<OrderLineRequest> Lines,
    [property: MaxLength(24)] string? CouponCode);

public sealed record OrderLineRequest([property: Required] string Sku, int Quantity);

// ----- Parse DTO into a command made of domain types -----
public sealed record CreateOrderCommand(EmailAddress Customer, IReadOnlyList<(Sku Sku, Quantity Qty)> Lines, string? Coupon);

public static class CreateOrderParser
{
    public static Result<CreateOrderCommand> Parse(CreateOrderRequest r)
    {
        var errors = new List<FieldError>();
        var email = EmailAddress.Create(r.CustomerEmail);
        if (email.IsFailure) errors.AddRange(email.Errors.Select(e => e.At("customerEmail")));

        var lines = new List<(Sku, Quantity)>();
        var seen = new HashSet<string>();
        for (var i = 0; i < r.Lines.Count; i++)
        {
            var sku = Sku.Create(r.Lines[i].Sku);
            var qty = Quantity.Create(r.Lines[i].Quantity);
            if (sku.IsFailure) errors.AddRange(sku.Errors.Select(e => e with { Path = $"lines[{i}].sku" }));
            if (qty.IsFailure) errors.AddRange(qty.Errors.Select(e => e with { Path = $"lines[{i}].quantity" }));
            if (sku.IsSuccess && !seen.Add(sku.Value.Value))
                errors.Add(new FieldError($"lines[{i}].sku", "duplicate", "Duplicate product."));
            if (sku.IsSuccess && qty.IsSuccess) lines.Add((sku.Value, qty.Value));
        }
        return errors.Count == 0
            ? Result.Ok(new CreateOrderCommand(email.Value, lines, r.CouponCode?.Trim().ToUpperInvariant()))
            : Result.Fail<CreateOrderCommand>(errors);
    }
}

// ----- Layer 3: use case with data-dependent rules -----
public sealed class CreateOrder(IProductRepo products, ICouponRepo coupons, IOrderRepo orders, TimeProvider clock)
{
    public async Task<Result<OrderId>> HandleAsync(CreateOrderCommand cmd, CancellationToken ct)
    {
        var errors = new List<FieldError>();
        for (var i = 0; i < cmd.Lines.Count; i++)
        {
            var stock = await products.GetStockAsync(cmd.Lines[i].Sku, ct);
            if (stock is null) errors.Add(new($"lines[{i}].sku", "not_found", "Unknown product."));
            else if (stock < cmd.Lines[i].Qty.Value)
                errors.Add(new($"lines[{i}].quantity", "insufficient_stock", $"Only {stock} left.", new() { ["available"] = stock }));
        }
        if (cmd.Coupon is { } code && await coupons.FindAsync(code, ct) is { } c && c.ExpiresAt < clock.GetUtcNow())
            errors.Add(new("couponCode", "coupon_expired", $"This coupon expired on {c.ExpiresAt:yyyy-MM-dd}."));
        if (errors.Count > 0) return Result.Fail<OrderId>(errors);

        // Layer 5 backs stock with a CHECK (stock >= 0) and a conditional UPDATE; map its failure to insufficient_stock.
        return await orders.CreateAsync(cmd, ct);
    }
}

// ----- Endpoint wiring -----
// builder.Services.AddValidation();   // .NET 10 minimal API validation of DataAnnotations (verify)
// app.MapPost("/orders", async (CreateOrderRequest req, CreateOrder uc, CancellationToken ct) =>
// {
//     var cmd = CreateOrderParser.Parse(req);
//     if (cmd.IsFailure) return Problems.Validation(cmd.Errors);
//     var res = await uc.HandleAsync(cmd.Value, ct);
//     return res.IsSuccess ? TypedResults.Created($"/orders/{res.Value}", res.Value) : Problems.Validation(res.Errors);
// });
```

`Result<T>`, `EmailAddress` and `Problems.Validation` follow [[Error Handling Result Types and Resilience]] and [[Domain Modelling for Apps]]. FluentValidation (12.x, **unverified** current version) is a fine alternative for layer 1 when rules are many; keep it at the boundary, not inside domain types.

### Desktop: validating files the user opens

```csharp
// Not run — check before use. Loading a user-editable JSON profile file defensively.
using System.Text.Json;

public static class ProfileFileLoader
{
    private const long MaxBytes = 2 * 1024 * 1024;
    private static readonly JsonSerializerOptions Options = new()
    {
        UnmappedMemberHandling = System.Text.Json.Serialization.JsonUnmappedMemberHandling.Skip, // tolerant reader for files
        AllowTrailingCommas = true,
        ReadCommentHandling = JsonCommentHandling.Skip,
        MaxDepth = 32,
    };

    public static Result<Profile> Load(string path)
    {
        var info = new FileInfo(path);
        if (!info.Exists) return Result.Fail<Profile>(new FieldError("", "not_found", "File not found."));
        if (info.Length > MaxBytes) return Result.Fail<Profile>(new FieldError("", "too_large", "File is larger than 2 MB."));

        ProfileFileDto? dto;
        try { dto = JsonSerializer.Deserialize<ProfileFileDto>(File.ReadAllBytes(path), Options); }
        catch (JsonException ex) { return Result.Fail<Profile>(new FieldError(ex.Path ?? "", "malformed_json", $"Line {ex.LineNumber + 1}: {ex.Message}")); }

        return dto is null
            ? Result.Fail<Profile>(new FieldError("", "empty", "File is empty."))
            : Profile.FromDto(dto); // parse into domain types; migrate old versions first (see Local Data Migration note)
    }
}
```

Commands from the network reject unknown fields (strict); files on disk use a tolerant reader (skip unknown, migrate versions) because newer app versions may have written them. See [[Local Data Migration and Versioned Formats]].

## Code: Python with Pydantic 2 (Discord bot and FastAPI)

Not run — check before use.

```python
# Not run — check before use. Python 3.14, pydantic 2.x, discord.py 2.x.
from __future__ import annotations
from datetime import datetime, timedelta, timezone
from typing import Annotated
from pydantic import BaseModel, ConfigDict, Field, ValidationError, field_validator, model_validator

Duration = Annotated[int, Field(ge=60, le=60 * 60 * 24 * 28)]  # 1 minute to 28 days, in seconds

class TimeoutCommand(BaseModel):
    """Parsed /timeout options. Construction proves validity."""
    model_config = ConfigDict(frozen=True, extra="forbid", str_strip_whitespace=True)

    target_id: Annotated[int, Field(gt=0)]
    duration_s: Duration
    reason: Annotated[str, Field(min_length=3, max_length=512)]

    @field_validator("reason")
    @classmethod
    def no_mass_mentions(cls, v: str) -> str:
        if "@everyone" in v or "@here" in v:
            raise ValueError("Reason cannot contain mass mentions.")
        return v

    def until(self, now: datetime | None = None) -> datetime:
        return (now or datetime.now(timezone.utc)) + timedelta(seconds=self.duration_s)

def to_field_errors(e: ValidationError) -> list[dict]:
    out = []
    for err in e.errors():
        path = ""
        for p in err["loc"]:
            path = f"{path}[{p}]" if isinstance(p, int) else (f"{path}.{p}" if path else str(p))
        out.append({"path": path, "code": err["type"], "message": err["msg"]})
    return out

# Button custom_id parsing: custom_ids come back from the client and can be forged.
class ConfirmBanButton(BaseModel):
    model_config = ConfigDict(frozen=True)
    action: str
    target_id: int
    issued_by: int
    nonce: str

    @model_validator(mode="after")
    def check_action(self) -> "ConfirmBanButton":
        if self.action != "ban-confirm":
            raise ValueError("unexpected action")
        return self

    @classmethod
    def parse(cls, custom_id: str) -> "ConfirmBanButton | None":
        parts = custom_id.split(":")
        if len(parts) != 4:
            return None
        try:
            return cls(action=parts[0], target_id=int(parts[1]), issued_by=int(parts[2]), nonce=parts[3])
        except (ValueError, ValidationError):
            return None

# In the button handler: parse, then RE-CHECK that interaction.user.id == btn.issued_by and that the user still
# has ban permission. Validation answers "is this well-formed"; authorization answers "may they".
```

The same models serve FastAPI request bodies (FastAPI returns 422 with Pydantic error lists by default; map them to the app's shape in an exception handler if the client expects it). See [[Discord Bot Security, Permissions and Abuse Prevention]].

## Code: Luau, RemoteEvent argument parsing

Not run — check before use. Every remote argument is untrusted. Parse into a typed table or reject, before any game logic runs.

```lua
--!strict
-- Not run — check before use. ServerScriptService/Net/Parse.lua
local Parse = {}

export type Result<T> = { ok: true, value: T } | { ok: false, err: string }

local function finite(n: number): boolean
	return n == n and n ~= math.huge and n ~= -math.huge -- rejects NaN and infinities
end

function Parse.int(v: unknown, min: number, max: number): Result<number>
	if typeof(v) ~= "number" then return { ok = false, err = "not_number" } end
	local n = v :: number
	if not finite(n) or n % 1 ~= 0 then return { ok = false, err = "not_integer" } end
	if n < min or n > max then return { ok = false, err = "out_of_range" } end
	return { ok = true, value = n }
end

function Parse.str(v: unknown, maxLen: number, pattern: string?): Result<string>
	if typeof(v) ~= "string" then return { ok = false, err = "not_string" } end
	local s = v :: string
	if #s == 0 or #s > maxLen then return { ok = false, err = "bad_length" } end
	if not utf8.len(s) then return { ok = false, err = "bad_utf8" } end
	if pattern and not string.match(s, pattern) then return { ok = false, err = "bad_format" } end
	return { ok = true, value = s }
end

function Parse.enum<T>(v: unknown, allowed: { [string]: T }): Result<T>
	if typeof(v) ~= "string" then return { ok = false, err = "not_string" } end
	local hit = allowed[v :: string]
	if hit == nil then return { ok = false, err = "unknown_value" } end
	return { ok = true, value = hit }
end

function Parse.vector3(v: unknown, maxMagnitude: number): Result<Vector3>
	if typeof(v) ~= "Vector3" then return { ok = false, err = "not_vector3" } end
	local p = v :: Vector3
	if not (finite(p.X) and finite(p.Y) and finite(p.Z)) then return { ok = false, err = "not_finite" } end
	if p.Magnitude > maxMagnitude then return { ok = false, err = "too_far" } end
	return { ok = true, value = p }
end

return Parse
```

```lua
--!strict
-- Not run — check before use. Server handler: parse → authorise → apply.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Parse = require(script.Parent.Net.Parse)
local Shop = require(script.Parent.Services.Shop)

local BuyItem = ReplicatedStorage.Remotes.BuyItem :: RemoteEvent
local CATEGORIES = { pets = "pets", tools = "tools", boosts = "boosts" }

BuyItem.OnServerEvent:Connect(function(player: Player, rawCategory: unknown, rawItemId: unknown, rawQty: unknown)
	local category = Parse.enum(rawCategory, CATEGORIES)
	local itemId = Parse.str(rawItemId, 40, "^[%w_]+$")
	local qty = Parse.int(rawQty, 1, 10)
	if not (category.ok and itemId.ok and qty.ok) then
		return -- drop silently; optionally count for exploit telemetry, never echo details to the client
	end
	-- Layer 3: price, currency and ownership come from SERVER data, never from the client.
	Shop.tryBuy(player, category.value, itemId.value, qty.value)
end)
```

Never accept a price, a damage value, a position the player "reached", or a reward amount from the client. Parse only *intents* (which item, how many) and compute consequences on the server. See [[Client-Server Architecture and Remote Security]] and [[Remotes and Networking Patterns]].

## Shared schemas across languages

| Situation | Single source of truth | Generate |
|---|---|---|
| TS client + TS server | Zod schemas in a shared package | Types (`z.infer`), JSON Schema (`z.toJSONSchema`), OpenAPI via a Zod-OpenAPI library |
| .NET server + TS client | C# DTOs + validation attributes → OpenAPI (.NET 10 built-in OpenAPI) | TS types + Zod (Hey API / Orval / openapi-zod generators) |
| Python server + TS client | Pydantic models → OpenAPI (FastAPI) | TS client and Zod schemas |
| Many languages (bot, game, mobile) | JSON Schema or Protobuf files | Per-language types; add semantic rules by hand |
| Roblox client + server | One Luau module of parsers/types in ReplicatedStorage | Network IDLs (Zap, Blink) generate typed, size-checked remotes |

Details and tool versions in [[Code Generation - Source Generators, Schemas and API Clients]]. Generated schemas cover layer 1 only; domain invariants still live in domain types.

## Decision guide

| If… | Then |
|---|---|
| The rule is about shape (type, length, format) | Boundary schema (layer 1), shared with the UI |
| The rule must be true for every instance, from any source | Domain type constructor/factory (layer 2) |
| The rule needs a DB read, the clock or the current user | Use case (layer 3) + DB constraint where possible |
| The rule is "may this user do this" | Authorization layer, not validation ([[Authorization Architecture - Roles, Permissions and Policies]]) |
| It's a command sent over the network | Strict: reject unknown fields |
| It's a file/config written by older or newer versions | Tolerant: skip unknown, migrate, then parse |
| Input is large (imports) | Stream and validate per row; collect errors with row numbers; per-row policy (skip/abort) ([[CSV Import, Export and Bulk Data Operations]]) |
| Input comes from an LLM | Structured output + the same schema; retry once with the error list; never execute unparsed output |

## What great looks like

- [ ] Every trust boundary in the app is listed (in the README or an ADR) with the parser that guards it.
- [ ] Inside the boundary, functions take parsed/domain types, not raw strings, dictionaries, `JsonElement`, `any` or `unknown`.
- [ ] Domain invariants live in constructors/factories and cannot be bypassed by imports, sync or tests.
- [ ] UI validation reuses the boundary schema; removing it would not let bad data in.
- [ ] Contextual rules have a DB constraint backing them where possible, and constraint violations map to the same error code.
- [ ] One error shape (`path`, `code`, `message`, `params`) across API, UI and CLI; problem+json on HTTP.
- [ ] Limits on size before parse: body size, file size, collection count, string length, nesting depth.
- [ ] Commands are strict about unknown fields; persisted files are tolerant and versioned.
- [ ] Tests: a table of invalid inputs per boundary, plus property-based tests for parsers ([[Property-Based Testing and Fuzzing]]).

## Worked example

### Habit-tracker mobile app with a sync API

**Before.** An Expo app validated habit names (1–60 chars) and reminder times in the form. The API (Node) trusted the payload. A user on an old app version without the length check created a 40 kB habit name, which broke the home-screen widget. Another client sent reminder time `"25:00"` and the scheduler crashed in a loop.

**After.**

1. A `@app/contracts` package holds Zod schemas: `HabitName` (trimmed, 1–60 graphemes, counted with `Intl.Segmenter`, no control characters), `ReminderTime` (`/^([01]\d|2[0-3]):[0-5]\d$/`), `Weekdays` (set of 0–6, 1–7 items).
2. The API parses every sync push with these schemas (strict) and returns problem+json with per-item paths (`changes[3].name`), so the client can mark exactly which local change was rejected.
3. The domain `Habit` type in the sync server enforces "a habit with reminders must have at least one weekday" in its factory, so the merge code in [[Sync and Conflict Resolution as Architecture]] cannot produce an invalid habit either.
4. The scheduler parses stored rows again (tolerant reader) before use and quarantines invalid ones instead of crashing.
5. A Postgres `CHECK (char_length(name) <= 240)` (bytes headroom for 60 graphemes) is the last net.

**Result.** Old clients still get clear errors; no invalid data reaches the widget or scheduler.

### Roblox tycoon: from trusting the client to parsing intents

**Before.** `PlaceDropper:FireServer(position, rotation, cost)` — the server deducted `cost` and placed at `position`. Exploiters sent `cost = -1e9` (gaining cash) and positions inside other players' plots.

**After.**

- The remote became `PlaceDropper:FireServer(slotIndex, rotationQuarterTurns)`. The server parses `slotIndex` as an integer 1–24 and rotation as 0–3, looks up price from a server-side table, checks the slot is in the player's plot and empty (layer 3), then deducts and places.
- A rate limit (5 placements/second per player) sits in the remote middleware ([[Pipelines and Middleware Architecture]]).
- Invalid payloads increment a per-player counter feeding exploit telemetry; no error details go back to the client.

### Also applies to: a desktop app's elevated helper

A tray tool's elevated helper accepts `SetRefreshRate` over a named pipe. It parses `{ displayId: string matching a known device path, hz: int in the set of modes the display reported }` and rejects everything else. An unparsed string here would be a privilege-escalation bug. See [[Multi-Process Desktop Architecture]].

## Telling an AI agent

```markdown
## Validation rules
- Parse at every boundary (HTTP, files, IPC, extension messages, Discord options and custom_ids, RemoteEvents, LLM output) into typed values. Inside, never take raw string/dict/any/unknown.
- Shape rules: shared schema (Zod / Pydantic / DTO + validator). Invariants: domain type constructors. Data-dependent rules: use case + DB constraint.
- UI validation is a copy for UX; the server/receiver must enforce the same rules.
- Errors use { path, code, message, params }; HTTP returns application/problem+json (400 unreadable, 422 invalid).
- Commands reject unknown fields; persisted files are tolerant + versioned.
- Set size limits before parsing (body, file, array length, string length, depth).
- Roblox: never accept prices, rewards, damage or authoritative positions from the client; parse intents only, reject NaN/inf.
```

### Common AI mistakes

| Mistake | Why it hurts | Fix |
|---|---|---|
| Validating only in the form | Any other client, old version or script bypasses it | Enforce at the boundary; UI copies the schema |
| `if (!email.includes("@"))` scattered across files | Inconsistent rules | One `EmailAddress` parser |
| Returning `false` / `null` on invalid input | Callers cannot say *what* is wrong | Structured errors with path + code |
| Using `any`/`dynamic`/`dict` after parsing | Loses the proof; re-checks or no checks | Return the parsed type |
| Huge regex for email validation | ReDoS risk, false rejections | Simple shape check + send a confirmation email ([[Regex and Text Processing Cheat Sheet]]) |
| Catching DB unique-violation as 500 | Users see "server error" for a taken name | Map constraint name → `name_taken` |
| Trusting Discord `custom_id` contents | Forged IDs act on other users | Parse, then re-authorise against `interaction.user` |
| Accepting `cost`/`reward` in a RemoteEvent | Instant exploit | Server-side price tables |
| Strict parsing of local save files | App fails to open after a downgrade/upgrade | Tolerant reader + migration |
| Validating LLM tool-call arguments with `JSON.parse` only | Model invents fields or wrong types | Schema parse; retry with errors |

## FAQ

**Is "parse, don't validate" just value objects?**
Value objects are part of it. The principle is broader: the *output* of checking is a new, more precise type, so the check cannot be forgotten later. It applies to whole commands (`CreateOrderCommand`), not only single fields.

**Should validation throw exceptions or return results?**
At boundaries, return results with all errors collected (users want every field error at once). Inside the domain, constructors may throw for programmer errors when invalid values should be impossible by then. See [[Error Handling Result Types and Resilience]].

**DataAnnotations, FluentValidation or hand-written?**
DataAnnotations for simple DTO shape (and .NET 10 minimal API validation support); FluentValidation when rules are many, conditional or need composition; hand-written parsers for value objects. Do not let FluentValidation become the place for domain invariants.

**How strict should string limits be?**
Count what users see (grapheme clusters) for display limits, bytes for storage limits, and always cap both. Normalise Unicode (NFC) before comparing or storing identifiers. See [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]].

**Where does sanitisation (HTML escaping) fit?**
Not in validation. Store what the user typed (after validation), escape on **output** for the context (HTML, SQL via parameters, shell via argument arrays). See [[Web Security - OWASP Top 10 2025, CSP and Headers]].

**Do I validate API responses from my own server?**
Yes, lightly, in clients that live long (mobile, desktop): a newer or broken server can send shapes an old client does not expect. Parse with a tolerant schema and degrade gracefully.

## Pitfalls

- **Double parsing with different rules** (client trims, server does not). Share the schema, including transforms.
- **Mutable parsed objects.** If a parsed command can be mutated after parsing, the proof is gone. Make them immutable.
- **Coercion surprises.** `z.coerce.number()` turns `""` into `0`; Pydantic's lax mode turns `"1"` into `1`. Use strict modes for commands.
- **Error messages that leak internals** (stack traces, SQL, file paths). Map to codes.
- **No limits before parsing.** A 500 MB JSON body is parsed before the length check runs. Set server body limits and file size checks first.
- **Validation in setters of ORM entities** that ORMs bypass when materialising. Validate in factories and at boundaries; trust loaded data only after migrations.
- **Time-dependent rules in layer 1** ("date must be in the future") make replays and imports fail. Put them in layer 3 with an injected clock.

## Checklist

- [ ] Boundary list with parsers
- [ ] Shared schemas package / module
- [ ] Domain types for key values (IDs, money, quantities, emails, names)
- [ ] Use-case rules + matching DB constraints with mapped codes
- [ ] Error shape + problem+json
- [ ] Size limits before parse
- [ ] Invalid-input test tables per boundary

## Quick reference

| Task | TypeScript (Zod 4) | C# (.NET 10) | Python (Pydantic 2) | Luau |
|---|---|---|---|---|
| Parse or errors | `Schema.safeParse(x)` | `Parse(dto)` → `Result<T>` | `Model.model_validate(x)` / `ValidationError` | `Parse.int(v, min, max)` |
| Reject unknown fields | `.strict()` | `JsonUnmappedMemberHandling.Disallow` | `extra="forbid"` | Check `next(t)` keys against allow-list |
| Brand / new type | `.brand<"Sku">()` | `record struct Sku` with private ctor | `Annotated` + `NewType` / frozen model | Opaque table with constructor |
| Cross-field rule | `.superRefine` | Factory method | `@model_validator(mode="after")` | Function after field parses |
| JSON Schema out | `z.toJSONSchema(Schema)` | OpenAPI document generation | `Model.model_json_schema()` | n/a |
| Number edge cases | `z.int()`, `z.number().finite()` (check) | `int` / `decimal` types | `int`, `confloat(allow_inf_nan=False)` | `n == n`, not ±inf |

## Unverified / changes fast

- Zod 4 API names (`z.email()`, `z.iso.date()`, `z.int()`, `error:` option, `z.toJSONSchema`) from the v4 docs as remembered; latest seen 4.4.x (April 2026, secondary source).
- `@hookform/resolvers` Zod 4 support version.
- .NET 10 minimal API `AddValidation()` behaviour and attribute support from memory.
- FluentValidation 12 and Pydantic 2.x current versions not confirmed on 2026-12-01.
- `errors` member in problem+json is a convention, not part of RFC 9457.

## Real-world references

- Alexis King, "Parse, don't validate" (2019): https://lexi-lambda.github.io/blog/2019/11/05/parse-don-t-validate/
- RFC 9457 Problem Details for HTTP APIs: https://www.rfc-editor.org/rfc/rfc9457
- Zod documentation: https://zod.dev
- Pydantic documentation: https://docs.pydantic.dev
- [[Standards, RFCs and Specs Every App Developer Meets]]: RFC 9457 and JSON Schema.
- [[Secure Coding Quick Checks by Stack]]: input-handling checks per stack.
- [[Reference Repos - Backends and APIs]]: examples of boundary parsing in real APIs.

## Sources

- https://zod.dev/v4: Zod 4 stable, API surface, checked via search 2026-12-01.
- https://sourceforge.net/projects/zod.mirror/files/v4.4.0/: Zod 4.4.x release dated 2026-04-29 (mirror, secondary), checked 2026-12-01.
- https://www.rfc-editor.org/rfc/rfc9457: problem details format, from memory.
- https://learn.microsoft.com/en-us/aspnet/core/fundamentals/minimal-apis: .NET 10 validation support, from memory (**unverified** details).

## Related

- [[Domain Modelling for Apps]] · [[Error Handling Result Types and Resilience]] · [[Authorization Architecture - Roles, Permissions and Policies]]
- [[Pipelines and Middleware Architecture]]: where the validation step sits in a request chain
- [[Local Data Migration and Versioned Formats]]: tolerant readers for files
- [[Forms and Validation UX]] · [[Forms and Validation with React Hook Form and Zod]]
- [[Client-Server Architecture and Remote Security]] · [[Discord Bot Security, Permissions and Abuse Prevention]]
- [[Code Generation - Source Generators, Schemas and API Clients]] · [[Property-Based Testing and Fuzzing]]
- [[Software Architecture MOC]]
