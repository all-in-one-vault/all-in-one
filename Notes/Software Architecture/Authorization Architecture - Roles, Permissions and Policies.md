---
created: 2026-12-01
updated: 2026-12-01
verified: 2026-12-01
tags: [software, architecture, authorization, rbac, abac, rebac, permissions, security]
source: claude-chat
cssclasses: [sec-architecture]
type: guide
summary: "Where and how an app decides 'may this actor do this to this thing': one policy layer instead of scattered if-checks, RBAC vs ABAC vs ReBAC, resource-based and ownership checks, filtering lists by permission, explainable denials, permission-matrix tests and when to adopt OpenFGA, Cedar or Casbin, with C#, TypeScript, Python and Luau code for SaaS, Discord bots and Roblox admin tools."
use-when: ["adding roles, admins, moderators, sharing or 'only the owner can…' rules to any app, bot or game", "permission checks are copy-pasted across controllers, commands or RemoteEvent handlers", "a user could see or change something that belongs to someone else (IDOR)", "choosing between simple roles, attribute rules and relationship-based sharing", "deciding whether to adopt a policy engine such as OpenFGA, Cedar or Casbin"]
stack: [csharp, aspnetcore, typescript, python, luau, roblox, discord]
level: intermediate
---

# Authorization Architecture - Roles, Permissions and Policies

> [!summary] TL;DR
> - **Authentication says who you are; authorization says what you may do.** Most real breaches in small apps are authorization bugs (missing ownership checks, IDOR), not broken logins.
> - **One policy layer answers `can(actor, action, resource) → Allow | Deny(reason)`.** Use cases, endpoints, bot commands and RemoteEvent handlers call it; nothing else decides. UI only *hides* buttons using the same answers.
> - **Check permissions, not roles.** Code asks `can(user, "project.delete", project)`; a table maps roles to permissions. Adding a role then touches one table, not 40 `if (role == "admin")` lines.
> - **Pick the model by the question you need to answer:** fixed roles (RBAC) for "admins can…"; attributes (ABAC) for "only during business hours / only their own / only below level 10"; relationships (ReBAC) for "anyone the folder is shared with, through any group". Most apps need RBAC + ownership and nothing more.
> - **Deny by default, enforce on the server, filter lists in the query.** A `GET /documents` that loads everything then filters in memory leaks via counts, pagination and timing.
> - **Test with a permission matrix** (roles × actions × ownership) generated as table-driven tests. Log every denial with the reason.

## Use this note when

- A feature says "admin", "moderator", "owner", "shared with", "read-only", "premium-only", "staff", "can't edit after…".
- Code review finds `if (user.IsAdmin)` scattered across handlers, or a handler that loads a resource by ID without checking who owns it.
- A Roblox game has admin commands, private servers or moderator tools; a Discord bot has commands that must respect guild roles and channel permissions.
- **Read instead:** [[Multi-Tenant and Team Accounts]] for org/membership/invitation schemas and tenant isolation walls, [[Auth Protocols OAuth OIDC JWT and Passkeys]] and [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]] for authentication, [[API Security Hardening Checklist]] for the wider API checklist, [[Discord Bot Security, Permissions and Abuse Prevention]] for Discord's own permission system, [[Admin, Moderation and Reporting Tools]] for Roblox admin features, [[Client-Server Architecture and Remote Security]] for Roblox trust boundaries.

## Vocabulary

| Term | Meaning | Example |
|---|---|---|
| **Principal / actor** | Who is acting | User 42, an API key, a bot, a Roblox player, a scheduled job |
| **Action / permission** | What they want to do | `document.edit`, `ban.issue`, `billing.view` |
| **Resource** | What it is done to | Document 9, guild 123's config, player 77's inventory |
| **Role** | A named bundle of permissions | `owner`, `editor`, `moderator` |
| **Policy** | A rule that decides | "editors can edit documents in their workspace unless locked" |
| **PDP** (policy decision point) | The code that evaluates policies | `Authorizer.Can(...)` |
| **PEP** (policy enforcement point) | The place that calls the PDP and stops the action | Endpoint filter, command middleware, RemoteEvent guard |
| **IDOR** | Insecure direct object reference: the app trusts an ID without checking access | `GET /invoices/1002` returns someone else's invoice |

## The three models

| Model | Decides by | Good for | Weak at | Implementation |
|---|---|---|---|---|
| **RBAC** (role-based) | The actor's role(s), possibly per scope (per org, per guild) | Admin/staff/member tiers, moderation teams | "Only your own", sharing individual items | Role → permission table in code |
| **ABAC** (attribute-based) | Attributes of actor, resource, action and context | Ownership, status rules ("cannot edit after publishing"), plan tiers, time windows, levels | Explaining "who can see this?" (reverse queries) | Policy functions or a policy language (Cedar) |
| **ReBAC** (relationship-based) | A graph of relationships (user → member of → group → viewer of → folder → parent of → doc) | Google-Drive-style sharing, nested teams, inherited permissions | Simple apps (overkill), latency if remote | Zanzibar-style service (OpenFGA, SpiceDB) or a hand-written tuple table for small cases |

Real apps combine them: **RBAC for the coarse gate + ABAC rules for ownership and state**, and ReBAC only when users share individual objects with other users and groups.

### How to choose

| You need to answer… | Model |
|---|---|
| "Can admins do X?" | RBAC |
| "Can this user edit **this** post?" (own posts only) | RBAC + ownership attribute (ABAC) |
| "Can a free-plan user export to PDF?" | Entitlement check (ABAC on plan attribute); keep it separate from security permissions ([[Free vs Pro Feature Splits]]) |
| "Can a mod ban someone ranked above them?" | ABAC (compare ranks) |
| "Can Alice see this doc shared with Team B, which she's in via Group C?" | ReBAC |
| "List every doc Alice can see" | ReBAC with a list/reverse query, or a denormalised ACL table |
| "Who can see this doc?" (audit) | ReBAC or an explicit ACL table |

## Architecture: one policy layer

```text
HTTP endpoint ┐
Bot command   ├─▶ PEP: load actor + resource ─▶ PDP: Authorizer.Can(actor, action, resource, context)
RemoteEvent   │                                     │
Job / CLI     ┘                                     ├─ role → permission table
                                                    ├─ resource policies (ownership, state, rank)
                                                    └─ optional external engine (OpenFGA / Cedar)
                    ◀── Allow | Deny(reasonCode) ───┘
                    log denials · audit sensitive allows
```

Rules:
1. **Policies live in one module** per bounded area (`Documents/DocumentPolicies`), all registered with one `Authorizer`. No authorization logic in views, controllers' bodies or repositories.
2. **The PEP loads the resource first, then asks.** Resource-based checks need the actual object (owner, status, workspace).
3. **The answer carries a reason** (`NotOwner`, `MissingPermission:ban.issue`, `RankTooLow`, `ResourceLocked`). Log it; map to a user message; never leak existence (return 404 for "not yours" on private resources).
4. **The UI uses the same PDP** via a capabilities endpoint or by evaluating the same pure policy on the client for display only. Hiding a button is a convenience, not a control.
5. **Background jobs, scripts and admin tools go through it too**, with an explicit system principal and audit logging. "Internal" paths are where IDORs hide.
6. **Authorization data has a version/cache strategy.** Role changes must take effect quickly: short cache (30–60 s) or invalidate on change. Revoke sessions on demotion of high-privilege users.

## Permissions design

- **Name permissions `resource.action`**: `document.read`, `document.edit`, `document.delete`, `member.invite`, `billing.manage`, `ban.issue`, `server.shutdown`.
- **Fixed roles in code**, mapped in one table. Custom roles (customer-defined) only when customers ask and pay for it; then roles become data and the permission list stays in code.
- **Hierarchy is a convenience, not a rule engine.** "Admin includes all editor permissions" is fine as table construction; do not compare role ranks in feature code (except deliberate rank rules such as moderation).
- **Separate security permissions from product entitlements.** `export.pdf` being a Pro feature is billing logic; it can share the PDP interface but has a different source (licence/subscription) and different failure UI ("Upgrade", not "Access denied").
- **Scope roles.** A user is `admin` *in org 7*, `moderator` *in guild 123*. Store `(principal, scope, role)`; never a global `IsAdmin` column except for real platform staff.

```text
            document.read  document.edit  document.delete  member.invite  billing.manage
owner            ✔              ✔               ✔               ✔              ✔
admin            ✔              ✔               ✔               ✔              ✘
editor           ✔              ✔               own only        ✘              ✘
viewer           ✔              ✘               ✘               ✘              ✘
```

## Resource-based checks and IDOR

Every handler that takes an ID from the outside world must answer "does this actor have access to **this** object?".

| Anti-pattern | Fix |
|---|---|
| `GET /api/invoices/{id}` → `db.Invoices.Find(id)` | `db.Invoices.Where(i => i.Id == id && i.OrgId == actor.OrgId)`; 404 if not found |
| `PATCH /api/posts/{id}` checks role only | Load post, check `post.AuthorId == actor.Id || can(actor, "post.edit.any")` |
| Roblox `EquipPet:FireServer(petId)` equips any pet ID | Server checks `profile.Data.Pets[petId] ~= nil` for that player |
| Discord `/warn user:@x` lets a mod warn the server owner | Compare role positions; deny if target ≥ actor |
| Mass assignment: `PATCH /users/me { "role": "admin" }` | Bind to an explicit input DTO without `role` |

**Prefer opaque IDs** (UUIDv7, ULID) over sequential integers for exposed resources. They do not fix IDOR, but they stop enumeration and make bugs harder to exploit.

## Filtering lists

`can()` answers for one object. Lists need **the query to include the rule**:

| Model | How to filter |
|---|---|
| RBAC + tenancy | `WHERE org_id = @org` (plus EF Core query filter / Postgres RLS as a second wall, see [[Multi-Tenant and Team Accounts]]) |
| Ownership | `WHERE owner_id = @user OR @canSeeAll` |
| Explicit ACL table | `JOIN acl ON acl.resource_id = doc.id AND acl.principal_id IN (@user, @userGroups…)` |
| ReBAC service | `ListObjects(user, "viewer", "document")` then `WHERE id IN (...)` for small results, or a synced/denormalised ACL table for large ones |

Never load all rows and filter in memory: counts, pagination and timing leak, and it does not scale. Write the filter as a reusable expression (`DocumentPolicies.VisibleTo(actor)`) next to the single-object policy so they cannot drift, and **test both against the same matrix**.

## Code: C# / ASP.NET Core resource-based authorization

Not run — check before use. .NET 10 minimal APIs.

```csharp
// Authorization/Permissions.cs
namespace MyApp.Authorization;

public static class Perm
{
    public const string DocRead = "document.read";
    public const string DocEdit = "document.edit";
    public const string DocEditAny = "document.edit.any";
    public const string DocDelete = "document.delete";
    public const string MemberInvite = "member.invite";
}

public static class RolePermissions
{
    private static readonly IReadOnlyDictionary<string, HashSet<string>> Map = new Dictionary<string, HashSet<string>>
    {
        ["owner"]  = [Perm.DocRead, Perm.DocEdit, Perm.DocEditAny, Perm.DocDelete, Perm.MemberInvite],
        ["admin"]  = [Perm.DocRead, Perm.DocEdit, Perm.DocEditAny, Perm.DocDelete, Perm.MemberInvite],
        ["editor"] = [Perm.DocRead, Perm.DocEdit],
        ["viewer"] = [Perm.DocRead],
    };

    public static bool Has(string? role, string permission) =>
        role is not null && Map.TryGetValue(role, out var p) && p.Contains(permission);
}
```

```csharp
// Authorization/Decision.cs
namespace MyApp.Authorization;

public readonly record struct Decision(bool Allowed, string? Reason)
{
    public static Decision Allow => new(true, null);
    public static Decision Deny(string reason) => new(false, reason);
}

public sealed record Actor(Guid UserId, Guid OrgId, string? Role, bool IsSystem = false);
```

```csharp
// Documents/DocumentPolicies.cs — pure functions, no IO; trivially table-tested
using System.Linq.Expressions;
using MyApp.Authorization;

namespace MyApp.Documents;

public static class DocumentPolicies
{
    public static Decision CanRead(Actor a, Document d) =>
        d.OrgId != a.OrgId ? Decision.Deny("OtherTenant")
        : RolePermissions.Has(a.Role, Perm.DocRead) ? Decision.Allow
        : Decision.Deny($"Missing:{Perm.DocRead}");

    public static Decision CanEdit(Actor a, Document d)
    {
        if (d.OrgId != a.OrgId) return Decision.Deny("OtherTenant");
        if (d.Status == DocumentStatus.Locked) return Decision.Deny("Locked");
        if (RolePermissions.Has(a.Role, Perm.DocEditAny)) return Decision.Allow;
        if (RolePermissions.Has(a.Role, Perm.DocEdit) && d.AuthorId == a.UserId) return Decision.Allow;
        return Decision.Deny(d.AuthorId == a.UserId ? $"Missing:{Perm.DocEdit}" : "NotOwner");
    }

    // The list filter lives next to CanRead so they cannot drift.
    public static Expression<Func<Document, bool>> VisibleTo(Actor a) =>
        RolePermissions.Has(a.Role, Perm.DocRead)
            ? d => d.OrgId == a.OrgId
            : d => false;
}
```

```csharp
// Documents/DocumentEndpoints.cs
using Microsoft.EntityFrameworkCore;
using MyApp.Authorization;

namespace MyApp.Documents;

public static class DocumentEndpoints
{
    public static void Map(RouteGroupBuilder g)
    {
        g.MapGet("/documents", async (ActorAccessor actors, AppDb db, CancellationToken ct) =>
        {
            var actor = actors.Current;
            var docs = await db.Documents.Where(DocumentPolicies.VisibleTo(actor))
                                         .OrderByDescending(d => d.UpdatedUtc).Take(50)
                                         .Select(d => new { d.Id, d.Title }).ToListAsync(ct);
            return Results.Ok(docs);
        });

        g.MapPatch("/documents/{id:guid}", async (Guid id, EditDocument input, ActorAccessor actors,
            AppDb db, ILogger<DocumentEndpointsLog> log, CancellationToken ct) =>
        {
            var actor = actors.Current;
            var doc = await db.Documents.FirstOrDefaultAsync(d => d.Id == id, ct);
            if (doc is null) return Results.NotFound();

            var read = DocumentPolicies.CanRead(actor, doc);
            if (!read.Allowed) return Results.NotFound();          // do not reveal existence

            var edit = DocumentPolicies.CanEdit(actor, doc);
            if (!edit.Allowed)
            {
                log.LogInformation("authz deny user={User} action=document.edit doc={Doc} reason={Reason}",
                    actor.UserId, doc.Id, edit.Reason);
                return Results.Problem(statusCode: 403, title: "Not allowed", detail: edit.Reason);
            }

            doc.Rename(input.Title);                                   // explicit DTO, no mass assignment
            await db.SaveChangesAsync(ct);
            return Results.NoContent();
        });
    }
}

public sealed record EditDocument(string Title);
public sealed class DocumentEndpointsLog;
```

ASP.NET Core also has `IAuthorizationService.AuthorizeAsync(user, resource, requirement)` with `AuthorizationHandler<TRequirement, TResource>`. It fits when you already use policies in attributes; the plain-function style above is easier to test and to share with non-HTTP callers (bot commands, jobs). Either way, keep the rule in one place.

Permission-matrix test (xUnit v3):

```csharp
// Not run — check before use.
public class DocumentPolicyMatrix
{
    private static readonly Guid Org = Guid.NewGuid(), Other = Guid.NewGuid(), Me = Guid.NewGuid(), You = Guid.NewGuid();

    public static TheoryData<string, bool, bool, DocumentStatus, bool> Cases => new()
    {
        // role,    ownDoc, sameOrg, status,                 canEdit
        { "owner",  false,  true,  DocumentStatus.Draft,  true  },
        { "admin",  false,  true,  DocumentStatus.Draft,  true  },
        { "editor", true,   true,  DocumentStatus.Draft,  true  },
        { "editor", false,  true,  DocumentStatus.Draft,  false },
        { "viewer", true,   true,  DocumentStatus.Draft,  false },
        { "owner",  true,   true,  DocumentStatus.Locked, false },
        { "owner",  true,   false, DocumentStatus.Draft,  false },   // cross-tenant
    };

    [Theory, MemberData(nameof(Cases))]
    public void CanEdit_matches_matrix(string role, bool own, bool sameOrg, DocumentStatus status, bool expected)
    {
        var actor = new Actor(Me, Org, role);
        var doc = Document.Create(sameOrg ? Org : Other, author: own ? Me : You, "t", status);
        Assert.Equal(expected, DocumentPolicies.CanEdit(actor, doc).Allowed);
    }
}
```

## Code: TypeScript policy module (Node API or Next.js server actions)

Not run — check before use. TypeScript 5.9+/7.

```ts
// authz/policy.ts
export type Role = "owner" | "admin" | "editor" | "viewer";
export type Action = "doc.read" | "doc.edit" | "doc.delete" | "member.invite";
export interface Actor { userId: string; orgId: string; role: Role | null; isSystem?: boolean }
export interface Doc { id: string; orgId: string; authorId: string; locked: boolean }
export type Decision = { ok: true } | { ok: false; reason: string };

const rolePerms: Record<Role, ReadonlySet<Action | "doc.edit.any">> = {
  owner:  new Set(["doc.read", "doc.edit", "doc.edit.any", "doc.delete", "member.invite"]),
  admin:  new Set(["doc.read", "doc.edit", "doc.edit.any", "doc.delete", "member.invite"]),
  editor: new Set(["doc.read", "doc.edit"]),
  viewer: new Set(["doc.read"]),
};

const has = (a: Actor, p: Action | "doc.edit.any") => a.role !== null && rolePerms[a.role].has(p);
const allow: Decision = { ok: true };
const deny = (reason: string): Decision => ({ ok: false, reason });

const docPolicies: Record<Action, (a: Actor, d: Doc) => Decision> = {
  "doc.read":   (a, d) => d.orgId !== a.orgId ? deny("OtherTenant") : has(a, "doc.read") ? allow : deny("Missing:doc.read"),
  "doc.edit":   (a, d) => {
    if (d.orgId !== a.orgId) return deny("OtherTenant");
    if (d.locked) return deny("Locked");
    if (has(a, "doc.edit.any")) return allow;
    return has(a, "doc.edit") && d.authorId === a.userId ? allow : deny("NotOwner");
  },
  "doc.delete": (a, d) => d.orgId === a.orgId && has(a, "doc.delete") ? allow : deny("Missing:doc.delete"),
  "member.invite": (a, d) => d.orgId === a.orgId && has(a, "member.invite") ? allow : deny("Missing:member.invite"),
};

export function can(actor: Actor, action: Action, doc: Doc): Decision {
  return docPolicies[action](actor, doc);
}

/** Capabilities for the UI: same rules, display only. */
export function capabilities(actor: Actor, doc: Doc) {
  return Object.fromEntries((Object.keys(docPolicies) as Action[]).map(k => [k, can(actor, k, doc).ok]));
}

export class ForbiddenError extends Error { constructor(public reason: string) { super(reason); } }
export function authorize(actor: Actor, action: Action, doc: Doc): void {
  const d = can(actor, action, doc);
  if (!d.ok) throw new ForbiddenError(d.reason);
}
```

```ts
// Next.js server action using it — Not run — check before use.
"use server";
import { authorize, ForbiddenError } from "@/authz/policy";
import { getActor } from "@/auth/session";
import { db } from "@/db";

export async function renameDoc(id: string, title: string) {
  const actor = await getActor();                                // never from form data
  const doc = await db.doc.findFirst({ where: { id, orgId: actor.orgId } });
  if (!doc) return { error: "not_found" };
  try { authorize(actor, "doc.edit", doc); }
  catch (e) { if (e instanceof ForbiddenError) return { error: "forbidden" }; throw e; }
  await db.doc.update({ where: { id }, data: { title } });
  return { ok: true };
}
```

Libraries in this space: **CASL** (isomorphic ability definitions shared between client and server), **Casbin** (model + policy files, many languages), **Oso** (now a hosted service plus local library, **unverified** current licensing). For most apps the 50-line module above is clearer than any of them.

## Code: Python Discord bot command guard

Not run — check before use. discord.py 2.x.

```python
# bot/authz.py
from __future__ import annotations
from dataclasses import dataclass
import discord

@dataclass(frozen=True)
class Decision:
    ok: bool
    reason: str | None = None

ALLOW = Decision(True)

def can_moderate(actor: discord.Member, target: discord.Member, action: str) -> Decision:
    """Bot-level policy on top of Discord's own permissions."""
    if target.id == actor.guild.owner_id:
        return Decision(False, "TargetIsOwner")
    if target == actor:
        return Decision(False, "SelfTarget")
    if target.top_role >= actor.top_role and actor.id != actor.guild.owner_id:
        return Decision(False, "TargetRankNotLower")
    me = actor.guild.me
    if target.top_role >= me.top_role:
        return Decision(False, "BotRankTooLow")          # the API call would fail anyway; explain early
    perm_needed = {"timeout": "moderate_members", "kick": "kick_members", "ban": "ban_members"}[action]
    if not getattr(actor.guild_permissions, perm_needed):
        return Decision(False, f"Missing:{perm_needed}")
    return ALLOW
```

```python
# bot/cogs/moderation.py — Not run — check before use.
import datetime as dt
import logging
import discord
from discord import app_commands
from discord.ext import commands
from bot.authz import can_moderate

log = logging.getLogger("authz")
REASONS = {
    "TargetIsOwner": "You can't moderate the server owner.",
    "TargetRankNotLower": "Their highest role is equal to or above yours.",
    "BotRankTooLow": "My role must be above theirs. Move my role higher in Server Settings > Roles.",
}

class Moderation(commands.Cog):
    @app_commands.command(name="timeout")
    @app_commands.default_permissions(moderate_members=True)   # hides from most users; NOT a security check
    @app_commands.guild_only()
    async def timeout(self, interaction: discord.Interaction, member: discord.Member, minutes: int) -> None:
        assert isinstance(interaction.user, discord.Member)
        decision = can_moderate(interaction.user, member, "timeout")
        if not decision.ok:
            log.info("deny guild=%s actor=%s target=%s reason=%s",
                     interaction.guild_id, interaction.user.id, member.id, decision.reason)
            await interaction.response.send_message(
                REASONS.get(decision.reason or "", "You don't have permission for that."), ephemeral=True)
            return
        await member.timeout(dt.timedelta(minutes=min(minutes, 40320)), reason=f"by {interaction.user}")
        await interaction.response.send_message(f"{member.mention} timed out for {minutes} min.")
```

Why both layers: `default_permissions` controls who *sees* the command by default, but server admins can override command permissions in Integrations settings, so the bot must still check. See [[Discord Bot Security, Permissions and Abuse Prevention]] and [[Testing Discord Bots]].

## Code: Luau, Roblox admin and ownership guards

Not run — check before use. Server-side only.

```lua
--!strict
-- ServerScriptService/Authz/Authz.luau
local Players = game:GetService("Players")

export type Decision = { ok: boolean, reason: string? }
local ALLOW: Decision = { ok = true }

local GROUP_ID = 0            -- your group ID
local RANK_PERMISSIONS: { [number]: { [string]: boolean } } = {
	[255] = { ["ban.issue"] = true, ["server.shutdown"] = true, ["kick.issue"] = true, ["announce"] = true },
	[200] = { ["ban.issue"] = true, ["kick.issue"] = true, ["announce"] = true },
	[100] = { ["kick.issue"] = true },
}

local rankCache: { [number]: number } = {}

local function rankOf(player: Player): number
	local cached = rankCache[player.UserId]
	if cached then return cached end
	local ok, rank = pcall(player.GetRankInGroup, player, GROUP_ID)
	local value = if ok then rank else 0
	rankCache[player.UserId] = value
	return value
end

Players.PlayerRemoving:Connect(function(p) rankCache[p.UserId] = nil end)

local Authz = {}

function Authz.can(player: Player, permission: string): Decision
	local rank = rankOf(player)
	for minRank, perms in RANK_PERMISSIONS do
		if rank >= minRank and perms[permission] then return ALLOW end
	end
	return { ok = false, reason = `Missing:{permission}` }
end

function Authz.canModerate(actor: Player, target: Player, permission: string): Decision
	local d = Authz.can(actor, permission)
	if not d.ok then return d end
	if rankOf(target) >= rankOf(actor) then return { ok = false, reason = "TargetRankNotLower" } end
	return ALLOW
end

-- Ownership: does this player own the item they are acting on?
function Authz.ownsPet(profileData: any, petId: string): Decision
	if typeof(petId) ~= "string" or profileData.Pets[petId] == nil then
		return { ok = false, reason = "NotOwned" }
	end
	return ALLOW
end

return Authz
```

```lua
--!strict
-- Not run — check before use. A RemoteFunction handler using the guards.
local Authz = require(script.Parent.Authz)
local Audit = require(script.Parent.AuditLog)
local Remotes = game:GetService("ReplicatedStorage"):WaitForChild("Remotes")

Remotes.AdminKick.OnServerInvoke = function(actor: Player, targetUserId: unknown, reason: unknown)
	if typeof(targetUserId) ~= "number" or typeof(reason) ~= "string" or #reason > 200 then
		return false, "BadInput"
	end
	local target = game:GetService("Players"):GetPlayerByUserId(targetUserId)
	if not target then return false, "NotInServer" end
	local d = Authz.canModerate(actor, target, "kick.issue")
	if not d.ok then
		Audit.denied(actor, "kick.issue", targetUserId, d.reason)
		return false, d.reason
	end
	Audit.allowed(actor, "kick.issue", targetUserId, reason)
	target:Kick(`Kicked by a moderator: {reason}`)
	return true, nil
end
```

Roblox rules:
- **Never** let the client decide it is an admin (`if LocalPlayer.Name == "..."` in a LocalScript, or an `isAdmin` argument). The client may hide the admin panel; the server decides every action.
- Group rank lookups can fail or be slow; cache per session and default to **no permission** on error.
- Rank changes in the group do not reach a running server's cache; re-check on sensitive actions or expire the cache after a few minutes.
- Audit log admin actions to a DataStore or an external webhook via `HttpService` ([[Admin, Moderation and Reporting Tools]]).

## When to use a policy engine

| Option | Model | Runs | Good when | Cost |
|---|---|---|---|---|
| Hand-written policies (this note) | RBAC + ABAC | In-process | Under ~50 rules, one codebase | None |
| ASP.NET Core authorization handlers | RBAC + ABAC | In-process | .NET web app, attribute-based endpoint policies | Framework knowledge |
| CASL | ABAC-ish | In-process, JS | Sharing ability rules between React client and Node server | Library |
| Casbin | RBAC/ABAC via model files | In-process, many languages | Policies editable as data by admins | Model syntax learning |
| **Cedar** | ABAC + RBAC (and relationships via entity hierarchy) | In-process (Rust core, bindings) or Amazon Verified Permissions | Policies as reviewable text, formal analysis, multi-language services | New language; CNCF sandbox project since early 2026 (InfoQ, 2026-01) |
| **OpenFGA** / SpiceDB | ReBAC (Zanzibar) | Separate service | Drive-style sharing, nested groups, "list objects I can see" | Extra service to run, data sync, latency |

Signals you have outgrown hand-written policies: sharing of individual objects with users *and* groups, nested folders inheriting permissions, customers asking "who can see this?", or the same rules duplicated across three services in different languages.

## Decision guide

| Situation | Do this |
|---|---|
| Solo app with "admin" and "user" | Role→permission table + ownership checks in a policy module |
| SaaS with orgs | [[Multi-Tenant and Team Accounts]] for the org model; this note's policy layer on top |
| Users share individual items | Explicit ACL table first; ReBAC service when groups/nesting appear |
| Discord bot moderation | Discord permissions for visibility + bot policy for rank and target rules |
| Roblox admin commands | Group rank → permission table on the server; audit log |
| Roblox item actions | Ownership check against server-side profile data on every remote |
| Paid features | Entitlement service separate from security permissions |
| Desktop single-user app | Usually no authorization, but **local admin elevation** paths need checks ([[Multi-Process Desktop Architecture]]) |
| Internal admin tool | Same PDP, system/staff principals, mandatory audit |

## What great looks like

- [ ] Exactly one place decides each permission; handlers call `can()`/`authorize()`.
- [ ] Code checks permissions, not role names, except in the role→permission table.
- [ ] Every handler taking an external ID performs a resource-level check; private resources return 404 when not visible.
- [ ] List endpoints filter in the query with a filter defined next to the single-object policy.
- [ ] Denials return a reason code, are logged, and map to helpful user messages.
- [ ] A permission matrix test covers roles × actions × ownership × state × tenant.
- [ ] Roles are scoped (org, guild, game group); global admin is rare and audited.
- [ ] UI visibility uses the same rules but is never the enforcement.
- [ ] Role changes take effect within a known time (cache TTL or invalidation).

## Worked example

### Team notes SaaS: from scattered checks to a policy layer

**Before.** A Next.js notes app for small teams had grown these checks:
- `if (session.user.role === "admin")` in 23 places, `isOwner` computed three different ways.
- `GET /api/notes/[id]` fetched by ID only. A user in Team A could read Team B's note by guessing a cuid from a shared screenshot URL (IDOR, found by a customer).
- The sidebar listed notes with `notes.filter(n => canView(n))` after loading the whole table.
- "Viewer" users could still edit via the API because only the button was hidden.

**After.**
1. `authz/policy.ts` (as above) with `doc.read`, `doc.edit`, `doc.delete`, `member.invite`, plus `notes.visibleTo(actor)` returning a Prisma `where` object.
2. Every route handler and server action follows *load scoped by org → authorize → act*. A lint rule (custom ESLint rule or a simple CI grep) flags `db.note.findUnique({ where: { id` without `orgId`.
3. Sidebar query uses `where: notes.visibleTo(actor)` with pagination.
4. UI calls `capabilities(actor, note)` returned with the note to show or hide Edit/Delete.
5. A matrix test with 4 roles × own/not own × locked/unlocked × same/other org = 32 cases per action; plus an e2e test that logs in as Team A and requests a Team B note ID, expecting 404 ([[End-to-End Web Testing with Playwright]]).
6. Denials logged as `authz deny user=… action=doc.edit note=… reason=NotOwner`; a weekly look at denial counts found a confusing UI where editors kept trying to edit locked notes, which became a UX fix.

**Sharing added later.** When customers asked to share single notes with people outside their team, the team added a `note_share(note_id, principal_type, principal_id, permission)` table and one rule: `doc.read` is also allowed if a share exists for the user or one of their groups. The list filter became `orgId = X OR id IN (shares for user)`. That was enough; a ReBAC service was not needed until nested folders arrived.

### Roblox roleplay game: admin panel and ownership

**Before.** A roleplay game had a free-model admin script that checked `player.Name` against a list inside a LocalScript, fired `AdminEvent:FireServer("kick", target)`, and the server handler trusted it. Exploiters fired the remote directly and kicked everyone. Separately, `SellItem:FireServer(itemId)` sold any item ID, including ones the player did not own, for currency.

**After.**
- Free-model admin script removed ([[Free Models, Plugins and Backdoors - Staying Safe]]).
- `Authz.luau` (above): group rank → permissions, `canModerate` with rank comparison, cached ranks.
- Every admin RemoteFunction validates types, calls `Authz`, audits allow and deny.
- Item remotes check ownership against the server-side profile (`Authz.ownsPet`/`ownsItem`) and are rate-limited ([[Common Roblox Exploits and How to Stop Them]]).
- The admin GUI is only cloned into `PlayerGui` by the server for players whose rank allows it; even so, every remote still checks.

**Result.** Remote-spam kicks stopped; the item-duplication-by-selling exploit closed; audit logs showed two moderators trying to kick higher-ranked staff, which became a policy discussion rather than a mystery.

### Also applies to: a browser extension with a companion API

An extension that saves highlights to a web account must not let one user's API token read another's highlights. The API uses the same `load scoped by user → authorize` pattern; the extension never sends `userId` in request bodies; the server derives it from the token. Extension-side "permissions" (`chrome.permissions`) are about what the extension can access in the browser, not about your users, and do not replace server checks.

## Telling an AI agent

```markdown
## Authorization rules
- All access decisions go through the policy module (authz/ or */Policies). Do not write role checks in
  handlers, components, commands or RemoteEvent callbacks.
- Check permissions (resource.action), not role names. Role → permission mapping lives in one table.
- Every handler that receives an ID: load it scoped to the actor (tenant/owner), then call can()/authorize().
  Return 404 for resources the actor cannot see.
- List queries use the policy's filter (visibleTo); never load all rows and filter in memory.
- Input DTOs never contain role, ownerId, orgId or price fields set by the client.
- Hiding UI is not enforcement. Roblox: never trust the client about admin status or ownership.
- Add rows to the permission matrix test for every new action or role.
```

### Common AI mistakes

| Mistake | Effect | Fix |
|---|---|---|
| `findUnique({ where: { id } })` then return | IDOR | Scope by owner/tenant, then authorize |
| Checks role on the button only | API still allows the action | Enforce on the server; UI mirrors |
| `if (user.role == "admin" \|\| user.role == "owner")` everywhere | Adding a role means editing dozens of files | Permission strings + one table |
| `[Authorize]` on the controller but no resource check | Any logged-in user edits any resource | Resource-based policy per action |
| Returns 403 for other tenants' private resources | Confirms the resource exists | 404 |
| Filters `allItems.filter(canView)` | Leaks counts, slow | Query filter |
| Trusts `isAdmin` from the Roblox client | Anyone is admin | Server-side rank lookup |
| Uses Discord `default_permissions` as the only check | Server admins can override it | Bot-side policy too |
| Binds the whole entity from JSON | Mass assignment of `role`/`ownerId` | Explicit input DTO |
| Caches roles forever | Demoted staff keep power | TTL or invalidation |

## FAQ

**Should roles go in the JWT?**
Coarse, rarely-changing claims (user ID, tenant ID, maybe platform-staff flag) are fine. Per-resource permissions and roles that change are better looked up server-side with a short cache, otherwise demotions wait for token expiry. See [[Auth Protocols OAuth OIDC JWT and Passkeys]].

**403 or 404?**
404 when the actor should not know the resource exists (other tenant's private data). 403 when they can see it but not perform the action (viewer trying to edit a visible doc).

**How do I let support staff see customer data?**
A separate staff principal with explicit, audited, time-limited access ("impersonation sessions" with reason and expiry), shown to the customer in their audit log if the product promises that. Never a hidden backdoor flag.

**Where do plan limits (free vs pro) go?**
In an entitlements module with its own interface (`entitlements.allows(account, "export.pdf")`). It can be called from the same PEPs, but its denials lead to upgrade prompts, and its data comes from billing ([[Free vs Pro Feature Splits]]).

**Do desktop apps need authorization?**
Single-user apps mostly do not, except where the app has an elevated helper or service: the privileged side must check what the unprivileged side asks for (path traversal, arbitrary command execution via IPC). See [[Multi-Process Desktop Architecture]] and [[Windows Services Build Guide]].

**ABAC rules are getting complicated. Now what?**
Write them as pure functions with a matrix test first. If non-developers need to edit them or several services in different languages need the same rules, consider Cedar.

**How do I test authorization end to end?**
Matrix tests on the pure policies, plus a small number of e2e tests per endpoint group: one allowed, one forbidden, one cross-tenant. [[DAST and Security Scanning of Your Own Web App]] tools can also probe for IDOR with two accounts.

## Pitfalls

- **Scattered checks.** One missed handler is the breach.
- **Role-name checks in features.**
- **Missing resource-level checks (IDOR)**, especially in "internal" endpoints, exports, webhooks and background jobs.
- **Client-side enforcement** (hidden buttons, Roblox LocalScripts, extension UI).
- **In-memory list filtering.**
- **403 that leaks existence.**
- **Long-lived role caches and tokens.**
- **Mixing billing entitlements with security permissions.**
- **No audit of admin actions.**
- **Premature ReBAC service** for an app with three roles.

## Checklist

- [ ] Policy module per area; single `can()` interface.
- [ ] Role → permission table; scoped roles.
- [ ] Resource checks on every ID-taking handler; 404 for invisible resources.
- [ ] Query-level list filters next to policies.
- [ ] Explicit input DTOs; no mass assignment.
- [ ] Denials logged with reason; admin actions audited.
- [ ] Matrix tests + cross-tenant e2e test.
- [ ] Role change propagation time documented.

## Quick reference

| Concept | .NET | TypeScript | Python | Luau |
|---|---|---|---|---|
| Policy function | `static Decision CanEdit(Actor, Doc)` | `can(actor, action, doc)` | `can_moderate(actor, target, action)` | `Authz.can(player, perm)` |
| Framework hook | `IAuthorizationService`, endpoint filters | middleware, server action guard | discord.py checks, FastAPI dependencies | RemoteEvent/RemoteFunction guard |
| List filter | `Expression<Func<T,bool>> VisibleTo(actor)` | Prisma/Drizzle `where` builder | SQLAlchemy `where` clause | n/a (server-owned data) |
| Test | xUnit `[Theory]` matrix | Vitest `test.each` | `pytest.mark.parametrize` | table-driven TestEZ/Jest-Lua |

## Unverified / changes fast

- Cedar joined the CNCF as a sandbox project (InfoQ, January 2026); current Cedar and OpenFGA versions were not checked.
- Oso's current licensing and library status, CASL and Casbin versions: not checked.
- Discord's command permission override behaviour (server admins can change who can use a command regardless of `default_permissions`) is from memory of the Discord developer docs.
- `Player:GetRankInGroup` caching behaviour within a server session is from memory; Roblox has documented that results can be cached (**unverified** current details).
- Maximum Discord timeout of 28 days (40,320 minutes) is from memory.

## Real-world references

- [[Postmortems - Security Breaches in Password Managers and Auth]]: authorization failures in real incidents.
- [[Architecture Case Studies - Web, Backend and SaaS]]: multi-tenant SaaS designs.
- [[Reference Repos - Backends and APIs]]: open-source backends with policy layers to read.
- [[Standards, RFCs and Specs Every App Developer Meets]]: OAuth scopes vs app permissions.
- OWASP Authorization Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html
- OWASP Top 10 A01 Broken Access Control: https://owasp.org/Top10/
- Google Zanzibar paper (2019): https://research.google/pubs/zanzibar-googles-consistent-global-authorization-system/
- Cedar: https://www.cedarpolicy.com/ · OpenFGA: https://openfga.dev/

## Sources

- https://www.infoq.com/news/2026/01/cedar-joins-cncf-sandbox: Cedar in CNCF sandbox, ReBAC support, adopters, checked 2026-12-01 (via search result summary).
- https://auth0.com/blog/rebac-abac-openfga-cedar/: ReBAC (OpenFGA) vs ABAC (Cedar) comparison, seen in search results 2026-12-01, not read in full.
- https://learn.microsoft.com/en-us/aspnet/core/security/authorization/resourcebased: resource-based authorization in ASP.NET Core, from memory.
- https://discordpy.readthedocs.io/en/stable/interactions/api.html: `app_commands.default_permissions`, `guild_only`, from memory.
- https://create.roblox.com/docs/reference/engine/classes/Player#GetRankInGroup: group rank lookup, from memory.

## Related
- [[Validation Architecture - Trust Boundaries and Parse, Don't Validate]]: validation (is it well-formed) vs authorization (may they)
- [[Multi-Tenant and Team Accounts]]: org model, invitations, tenant walls
- [[API Security Hardening Checklist]] · [[Web Security - OWASP Top 10 2025, CSP and Headers]]
- [[Discord Bot Security, Permissions and Abuse Prevention]] · [[Admin, Moderation and Reporting Tools]]
- [[Client-Server Architecture and Remote Security]] · [[Common Roblox Exploits and How to Stop Them]]
- [[Error Handling Result Types and Resilience]]: `Decision` as a result type
- [[Domain Modelling for Apps]]: ownership and invariants in the domain
- [[Pipelines and Middleware Architecture]]: where the enforcement point sits in a request pipeline
- [[Software Architecture MOC]]
