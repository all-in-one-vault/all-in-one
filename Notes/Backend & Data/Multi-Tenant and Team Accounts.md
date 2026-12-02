---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [software, backend, multi-tenant, teams, authorization, billing, postgres]
source: claude-chat
cssclasses: [sec-backend]
type: guide
summary: "How to add organisations and team accounts to an app backend: tenancy models, the orgs/memberships/invitations schema, fixed roles mapped to permissions, org-scoped ASP.NET Core 10 authorization, secure invite tokens, per-seat billing with Stripe/Paddle/Polar quantities, EF Core 10 named tenant query filters and Postgres row-level security as a second wall."
use-when: ["adding teams, workspaces or organisations to a SaaS, desktop app or gaming tool", "designing roles and permissions (owner, admin, member, billing, viewer)", "building email invites and accept flows", "charging per seat", "making sure one tenant can never see another tenant's rows", "choosing shared tables vs schema-per-tenant vs database-per-tenant"]
stack: [csharp, dotnet, aspnet-core, efcore, postgres, typescript, stripe]
level: advanced
---

# Multi-Tenant and Team Accounts

> [!summary] TL;DR
> - **Make every account an organisation from day one**, even solo users ("personal workspace" = org of one). Data belongs to `org_id`, people belong to orgs through `memberships`. Adding teams later is then a UI change, not a migration.
> - **Shared tables with an `org_id` column** is right for almost every indie SaaS. Schema- or database-per-tenant only for big customers who demand isolation or data residency.
> - **Three walls against cross-tenant leaks:** (1) the route names the org and an endpoint filter checks membership + permission, (2) an **EF Core 10 named query filter** `"Tenant"` on every tenant-owned entity, (3) **Postgres row-level security** with `current_setting('app.org_id')` for the paths EF doesn't cover.
> - **Fixed roles in code** (`owner`, `admin`, `member`, `billing`, `viewer`) mapped to permission strings. Custom roles only when customers pay for it.
> - **Invites:** random 32-byte token, store only its SHA-256, bound to an email, expires in 7 days, single use, seat-checked at accept. **Seats** = one subscription quantity, synced when memberships change.

## Use this note when
- You are turning a single-user app into one that teams can buy.
- You need "invite a teammate", roles, and "who can delete this".
- You are charging per seat or per workspace.
- Wrong note? Sign-in providers and their org features (Clerk Organizations, Auth0 Organizations, Better Auth organization plugin): [[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]]. Token formats: [[Auth Protocols OAuth OIDC JWT and Passkeys]]. Subscription mechanics and proration: [[Payments Backend Deep Dive - Stripe Paddle and Polar]]. Object-level access testing (BOLA): [[API Security Hardening Checklist]]. Support staff acting inside a tenant: [[Admin Back-Office]].

## Tenancy models

| Model | Isolation | Cost / ops | Migrations | Use when |
|---|---|---|---|---|
| **Shared tables + `org_id`** | Logical (filters + RLS) | Lowest; one DB | One run | Default for indie SaaS, desktop sync, gaming tools |
| **Schema per tenant** | Stronger; per-schema grants | Medium; thousands of schemas get slow to migrate | N runs | A few dozen B2B tenants with compliance asks |
| **Database per tenant** | Strongest; separate backups, regions | High; connection pools per DB | N runs + orchestration | Enterprise contracts, data residency (EU-only DB) |
| **Hybrid** | Shared for small, dedicated for big | Medium | Two paths | When one big customer appears; keep code tenant-aware so a tenant can move |

Rule: write code as if tenants can move (always resolve "which DB/schema for this org" through one `ITenantContext`), but start shared.

## Data model

| Table | Key columns | Notes |
|---|---|---|
| `users` | `id`, `email` (citext, unique), `email_verified_at` | A person; may belong to many orgs |
| `organizations` | `id`, `name`, `slug` (unique), `personal` (bool), `created_by`, `deleted_at` | Billing account lives here |
| `memberships` | `(org_id, user_id)` PK, `role`, `created_at`, `invited_by` | One row per person per org |
| `invitations` | `id`, `org_id`, `email`, `role`, `token_hash` (unique), `expires_at`, `accepted_at`, `revoked_at`, `invited_by` | Pending invites |
| Tenant-owned tables | `org_id` NOT NULL + index leading with `org_id` | Every business row |
| `audit_log` | `org_id`, `actor_user_id`, `action`, `target`, `at`, `data` | Role changes, invites, removals, billing changes |

Index rule: every query on tenant data filters by `org_id`, so composite indexes start with it (`(org_id, created_at)`, `(org_id, id)`), and unique constraints are per tenant (`unique (org_id, slug)`). See [[Schema Design Indexes and Migrations]].

## Roles → permissions

Not run — check before use.
```csharp
// Tenancy/Permissions.cs — fixed roles, permission strings checked by endpoints
public static class Perm
{
    public const string ProjectsRead = "projects:read", ProjectsWrite = "projects:write", ProjectsDelete = "projects:delete";
    public const string MembersRead = "members:read", MembersInvite = "members:invite", MembersManage = "members:manage";
    public const string BillingManage = "billing:manage", OrgDelete = "org:delete", OrgSettings = "org:settings";
}

public static class Roles
{
    public const string Owner = "owner", Admin = "admin", Member = "member", Billing = "billing", Viewer = "viewer";

    static readonly Dictionary<string, HashSet<string>> Map = new()
    {
        [Viewer]  = [Perm.ProjectsRead, Perm.MembersRead],
        [Member]  = [Perm.ProjectsRead, Perm.ProjectsWrite, Perm.MembersRead],
        [Billing] = [Perm.MembersRead, Perm.BillingManage],
        [Admin]   = [Perm.ProjectsRead, Perm.ProjectsWrite, Perm.ProjectsDelete, Perm.MembersRead, Perm.MembersInvite,
                     Perm.MembersManage, Perm.OrgSettings],
        [Owner]   = [Perm.ProjectsRead, Perm.ProjectsWrite, Perm.ProjectsDelete, Perm.MembersRead, Perm.MembersInvite,
                     Perm.MembersManage, Perm.OrgSettings, Perm.BillingManage, Perm.OrgDelete],
    };

    public static bool Has(string role, string permission) => Map.TryGetValue(role, out var p) && p.Contains(permission);
    public static bool IsValid(string role) => Map.ContainsKey(role);
    // Admins can't grant roles above their own
    public static int Rank(string role) => role switch { Owner => 4, Admin => 3, Billing => 2, Member => 2, Viewer => 1, _ => 0 };
}
```

Rules worth writing down: an org always has **at least one owner** (block the last owner leaving or being demoted); only owners transfer ownership; admins can't promote anyone to owner or remove owners; removing a member revokes their sessions and device tokens for that org.

## Resolving the tenant per request

Put the org in the **route** (`/v1/orgs/{orgId}/projects`), not only in a token claim. A user can belong to many orgs, and the route makes every request explicit and testable. Check membership on every request (cached for ~60 s per user+org; invalidate on role change).

Not run — check before use.
```csharp
// Tenancy/TenantContext.cs
public interface ITenantContext { Guid? OrgId { get; } Guid? UserId { get; } string? Role { get; } bool Bypass { get; } }
public sealed class TenantContext : ITenantContext
{
    public Guid? OrgId { get; set; } public Guid? UserId { get; set; } public string? Role { get; set; } public bool Bypass { get; set; }
}

// Tenancy/OrgEndpointFilter.cs — membership + permission check for every route under /v1/orgs/{orgId}
public sealed class RequirePermission(string permission) : IEndpointFilter
{
    public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext ctx, EndpointFilterDelegate next)
    {
        var http = ctx.HttpContext;
        if (!Guid.TryParse(http.Request.RouteValues["orgId"]?.ToString(), out var orgId)) return Results.NotFound();
        var userId = http.User.GetUserId();
        var memberships = http.RequestServices.GetRequiredService<MembershipCache>();
        var role = await memberships.GetRoleAsync(orgId, userId, http.RequestAborted);
        if (role is null) return Results.NotFound();                 // not a member: 404, don't reveal the org exists
        if (!Roles.Has(role, permission)) return Results.Forbid();   // member without the right: 403

        var tenant = (TenantContext)http.RequestServices.GetRequiredService<ITenantContext>();
        tenant.OrgId = orgId; tenant.UserId = userId; tenant.Role = role;
        return await next(ctx);
    }
}

public sealed class MembershipCache(IDbContextFactory<AppDb> dbf, HybridCache cache)
{
    public async Task<string?> GetRoleAsync(Guid orgId, Guid userId, CancellationToken ct) =>
        await cache.GetOrCreateAsync($"role:{orgId}:{userId}", async token =>
        {
            await using var db = await dbf.CreateDbContextAsync(token);
            return await db.Memberships.IgnoreQueryFilters(["Tenant"])
                .Where(m => m.OrgId == orgId && m.UserId == userId).Select(m => m.Role).SingleOrDefaultAsync(token);
        }, new HybridCacheEntryOptions { Expiration = TimeSpan.FromSeconds(60) }, tags: [$"org:{orgId}"], cancellationToken: ct);

    public ValueTask InvalidateAsync(Guid orgId, CancellationToken ct) => cache.RemoveByTagAsync($"org:{orgId}", ct);
}

// Program.cs
builder.Services.AddScoped<TenantContext>();
builder.Services.AddScoped<ITenantContext>(sp => sp.GetRequiredService<TenantContext>());
builder.Services.AddHybridCache();
builder.Services.AddSingleton<MembershipCache>();

var org = app.MapGroup("/v1/orgs/{orgId:guid}").RequireAuthorization();
org.MapGet("/projects", (AppDb db, CancellationToken ct) => db.Projects.OrderBy(p => p.Name).ToListAsync(ct))
   .AddEndpointFilter(new RequirePermission(Perm.ProjectsRead));
org.MapDelete("/projects/{id:guid}", async (Guid id, AppDb db, CancellationToken ct) =>
{
    var n = await db.Projects.Where(p => p.Id == id).ExecuteDeleteAsync(ct);   // tenant filter applies: other orgs' ids → 0 rows
    return n == 1 ? Results.NoContent() : Results.NotFound();
}).AddEndpointFilter(new RequirePermission(Perm.ProjectsDelete));
```

## Wall 2: EF Core 10 named tenant filter

EF Core 10 lets an entity have **several named filters** and switch off one by name. Reference a **property on the DbContext** (not a captured local), so the value is read per context instance and the compiled model stays shared.

Not run — check before use.
```csharp
// Data/AppDb.cs
public interface ITenantOwned { Guid OrgId { get; set; } }
public interface ISoftDeletable { DateTimeOffset? DeletedAt { get; set; } }

public sealed class AppDb(DbContextOptions<AppDb> options, ITenantContext tenant) : DbContext(options)
{
    // Read by the filter expression on every query; null org + no bypass → matches nothing
    public Guid? CurrentOrgId => tenant.OrgId;
    public bool TenantBypass => tenant.Bypass;

    public DbSet<Project> Projects => Set<Project>();
    public DbSet<Membership> Memberships => Set<Membership>();
    public DbSet<Invitation> Invitations => Set<Invitation>();
    public DbSet<Organization> Organizations => Set<Organization>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        foreach (var et in b.Model.GetEntityTypes().Where(t => typeof(ITenantOwned).IsAssignableFrom(t.ClrType)).ToList())
        {
            // e => this.TenantBypass || e.OrgId == this.CurrentOrgId
            var e = Expression.Parameter(et.ClrType, "e");
            var ctx = Expression.Constant(this);
            var body = Expression.OrElse(
                Expression.Property(ctx, nameof(TenantBypass)),
                Expression.Equal(Expression.Convert(Expression.Property(e, nameof(ITenantOwned.OrgId)), typeof(Guid?)),
                                 Expression.Property(ctx, nameof(CurrentOrgId))));
            b.Entity(et.ClrType).HasQueryFilter("Tenant", Expression.Lambda(body, e));
        }
        foreach (var et in b.Model.GetEntityTypes().Where(t => typeof(ISoftDeletable).IsAssignableFrom(t.ClrType)).ToList())
        {
            var e = Expression.Parameter(et.ClrType, "e");
            var body = Expression.Equal(Expression.Property(e, nameof(ISoftDeletable.DeletedAt)),
                                        Expression.Constant(null, typeof(DateTimeOffset?)));
            b.Entity(et.ClrType).HasQueryFilter("SoftDelete", Expression.Lambda(body, e));
        }
        b.Entity<Membership>().HasKey(m => new { m.OrgId, m.UserId });
        b.Entity<Invitation>().HasIndex(i => i.TokenHash).IsUnique();
        b.Entity<Project>().HasIndex(p => new { p.OrgId, p.Name }).IsUnique();
    }

    // Stamp org_id on insert and refuse cross-tenant writes
    public override Task<int> SaveChangesAsync(bool acceptAll, CancellationToken ct = default)
    {
        foreach (var entry in ChangeTracker.Entries<ITenantOwned>())
        {
            if (entry.State == EntityState.Added && entry.Entity.OrgId == Guid.Empty && CurrentOrgId is { } org)
                entry.Entity.OrgId = org;
            if (!TenantBypass && entry.State is EntityState.Added or EntityState.Modified or EntityState.Deleted
                && entry.Entity.OrgId != CurrentOrgId)
                throw new InvalidOperationException($"Cross-tenant write blocked on {entry.Metadata.ClrType.Name}");
        }
        return base.SaveChangesAsync(acceptAll, ct);
    }
}
// Admin/back-office code that must see all tenants: set tenant.Bypass = true explicitly, audited (see Admin Back-Office),
// or db.Projects.IgnoreQueryFilters(["Tenant"]) for a single query. Soft delete stays on unless also named.
```

Filters do **not** apply to raw SQL (`FromSql`, `ExecuteSql`) unless you compose on `FromSql` with LINQ, nor to other services touching the DB. That's why wall 3 exists. Check the exact `HasQueryFilter(string, LambdaExpression)` overload in the EF Core 10 docs; the vault's [[ASP.NET Core Minimal API Zero to Deployed]] uses the generic form.

## Wall 3: Postgres row-level security

Not run — check before use.
```sql
-- Run as the schema owner (migrations role). The app connects as app_user, which must NOT own the tables
-- and must NOT have BYPASSRLS.
alter table projects enable row level security;
alter table projects force row level security;      -- applies even to the owner, belt and braces

create policy tenant_isolation on projects
  using (org_id = nullif(current_setting('app.org_id', true), '')::uuid)
  with check (org_id = nullif(current_setting('app.org_id', true), '')::uuid);

-- A role for back-office jobs that legitimately cross tenants
create role app_admin_jobs bypassrls login password 'SET_FROM_SECRET_STORE';
```

Setting `app.org_id` per transaction from EF Core with an interceptor (transaction-local, so it is safe with pooling and PgBouncer transaction mode):

Not run — check before use.
```csharp
// Data/TenantRlsInterceptor.cs
public sealed class TenantRlsInterceptor(ITenantContext tenant) : DbTransactionInterceptor
{
    public override async ValueTask<DbTransaction> TransactionStartedAsync(DbConnection conn, TransactionEndEventData data,
                                                                           DbTransaction tx, CancellationToken ct = default)
    {
        await using var cmd = conn.CreateCommand();
        cmd.Transaction = tx;
        cmd.CommandText = "select set_config('app.org_id', @org, true)";   // true = local to this transaction
        var p = cmd.CreateParameter(); p.ParameterName = "org"; p.Value = tenant.OrgId?.ToString() ?? ""; cmd.Parameters.Add(p);
        await cmd.ExecuteNonQueryAsync(ct);
        return tx;
    }
}
// Registration: options.UseNpgsql(cs).AddInterceptors(sp.GetRequiredService<TenantRlsInterceptor>())
// Because the setting is transaction-local, run tenant reads inside a transaction too (or use a connection interceptor
// that sets it with is_local=false on ConnectionOpened and resets on ConnectionClosing — only without PgBouncer).
```

RLS costs little when `org_id` is indexed. Test it: connect as `app_user` with no `app.org_id` set and assert every tenant table returns 0 rows.

## Invitations

Flow: admin invites `sam@example.com` as `member` → row in `invitations` with hashed token → email with `https://app.example.com/invite/<token>` → Sam signs in or signs up → `POST /v1/invitations/accept { token }` → checks → membership created → seat sync job.

Not run — check before use.
```csharp
// Tenancy/Invitations.cs
org.MapPost("/invitations", async (Guid orgId, InviteRequest req, ITenantContext t, AppDb db, SeatService seats,
                                   TimeProvider clock, CancellationToken ct) =>
{
    if (!Roles.IsValid(req.Role) || req.Role == Roles.Owner || Roles.Rank(req.Role) > Roles.Rank(t.Role!))
        return Results.Problem("Role not allowed", statusCode: 422);
    var email = req.Email.Trim().ToLowerInvariant();
    if (await db.Memberships.AnyAsync(m => m.User.Email == email, ct)) return Results.Conflict();
    if (!await seats.HasFreeSeatAsync(orgId, countPending: true, ct)) return Results.Problem("No free seats", statusCode: 402);

    var token = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32)).TrimEnd('=').Replace('+', '-').Replace('/', '_');
    db.Invitations.Add(new Invitation
    {
        OrgId = orgId, Email = email, Role = req.Role, InvitedBy = t.UserId!.Value,
        TokenHash = SHA256.HashData(Encoding.UTF8.GetBytes(token)), ExpiresAt = clock.GetUtcNow().AddDays(7)
    });
    db.Jobs.Add(new Job { Kind = "send_invite_email", DedupeKey = $"invite:{orgId}:{email}:{clock.GetUtcNow():yyyyMMddHH}",
                          Payload = JsonSerializer.SerializeToDocument(new { orgId, email, token }) });  // null payload after send
    await db.SaveChangesAsync(ct);
    return Results.Accepted();
}).AddEndpointFilter(new RequirePermission(Perm.MembersInvite)).RequireRateLimiting("invites");

app.MapPost("/v1/invitations/accept", async (AcceptInvite req, ClaimsPrincipal user, AppDb db, TenantContext t,
                                              SeatService seats, MembershipCache cache, TimeProvider clock, CancellationToken ct) =>
{
    var hash = SHA256.HashData(Encoding.UTF8.GetBytes(req.Token));
    t.Bypass = true;                                     // invitation lookup is cross-tenant by nature; scoped to this request
    var inv = await db.Invitations.SingleOrDefaultAsync(i => i.TokenHash == hash, ct);
    var now = clock.GetUtcNow();
    if (inv is null || inv.AcceptedAt is not null || inv.RevokedAt is not null || inv.ExpiresAt < now)
        return Results.Problem("Invite is invalid or expired", statusCode: 410);
    if (!user.HasVerifiedEmail(inv.Email))               // bind to the invited address; prevents forwarded-link takeover
        return Results.Problem("Sign in with the invited email address", statusCode: 403);
    if (!await seats.HasFreeSeatAsync(inv.OrgId, countPending: false, ct))
        return Results.Problem("The team has no free seats", statusCode: 402);

    inv.AcceptedAt = now;
    db.Memberships.Add(new Membership { OrgId = inv.OrgId, UserId = user.GetUserId(), Role = inv.Role, InvitedBy = inv.InvitedBy, CreatedAt = now });
    db.AuditLog.Add(AuditEntry.For(inv.OrgId, user.GetUserId(), "member.joined", $"user:{user.GetUserId()}"));
    db.Jobs.Add(new Job { Kind = "sync_seats", DedupeKey = $"seats:{inv.OrgId}:{now.ToUnixTimeSeconds()}",
                          Payload = JsonSerializer.SerializeToDocument(new { orgId = inv.OrgId }) });
    await db.SaveChangesAsync(ct);                       // PK (org_id, user_id) stops double-accept races
    await cache.InvalidateAsync(inv.OrgId, ct);
    return Results.Ok(new { orgId = inv.OrgId });
}).RequireAuthorization();

public sealed record InviteRequest(string Email, string Role);
public sealed record AcceptInvite(string Token);
```

Invite rules: re-inviting the same email revokes the old token; show pending invites with "resend" and "revoke"; rate-limit invites per org (spam vector); never reveal whether an email already has an account in the response.

## Per-seat billing

| Policy | Options | Recommendation |
|---|---|---|
| What counts as a seat | Members only / members + pending invites | Members; but block inviting beyond the limit counting pending |
| When seats are added | Auto on accept (charge prorated) / admin buys seats first | Auto-add up to a cap the owner sets; else "buy more seats" button |
| When seats are removed | Credit now / at renewal / no credit | Reduce quantity at renewal (no mid-term refund) |
| Minimum | 1 / 3 / 5 | Match pricing page |
| Viewers | Free / paid | Free viewers sell teams; make it a plan feature |

Not run — check before use.
```csharp
// Billing/SeatService.cs — keeps the provider quantity equal to active paid members
public sealed class SeatService(AppDb db, IStripeClient stripe, TenantContext t)
{
    public async Task<bool> HasFreeSeatAsync(Guid orgId, bool countPending, CancellationToken ct)
    {
        t.Bypass = true;
        var ent = await db.Entitlements.Where(e => e.AccountId == orgId && e.Feature == "seats").SumAsync(e => (int?)e.Value, ct) ?? 1;
        var used = await db.Memberships.CountAsync(m => m.OrgId == orgId && m.Role != Roles.Viewer, ct);
        if (countPending) used += await db.Invitations.CountAsync(i => i.OrgId == orgId && i.AcceptedAt == null
                                                                       && i.RevokedAt == null && i.ExpiresAt > DateTimeOffset.UtcNow, ct);
        var autoAddCap = await db.Organizations.Where(o => o.Id == orgId).Select(o => o.SeatAutoAddCap).SingleAsync(ct);
        return used < Math.Max(ent, autoAddCap);
    }

    // Job "sync_seats": raise quantity immediately (prorated charge); lowering waits for renewal via a schedule
    public async Task SyncAsync(Guid orgId, CancellationToken ct)
    {
        t.Bypass = true;
        var sub = await db.Subscriptions.SingleOrDefaultAsync(s => s.AccountId == orgId && s.Provider == "stripe"
                                                                   && s.PlanKey == "team" && s.Status == "active", ct);
        if (sub is null) return;
        var paid = await db.Memberships.CountAsync(m => m.OrgId == orgId && m.Role != Roles.Viewer, ct);
        if (paid <= sub.Quantity) return;                                  // decreases handled at renewal
        var svc = new SubscriptionService(stripe);
        var s = await svc.GetAsync(sub.ProviderSubscriptionId, cancellationToken: ct);
        await svc.UpdateAsync(s.Id, new SubscriptionUpdateOptions
        {
            Items = [new() { Id = s.Items.Data[0].Id, Quantity = paid }],
            ProrationBehavior = "always_invoice"
        }, new RequestOptions { IdempotencyKey = $"seats:{s.Id}:{paid}" }, ct);
        // The customer.subscription.updated webhook re-syncs the mirror and the "seats" entitlement.
    }
}
```

Paddle: same idea with `PATCH /subscriptions/{id}` items quantity and `proration_billing_mode: "prorated_immediately"`. Polar: seat-based pricing exists for some product types (**unverified**: check current Polar docs for seat quantity updates).

## TypeScript shortcuts

| Stack | Org support | Note |
|---|---|---|
| Better Auth | `organization` plugin: orgs, members, invitations, roles, access control | Self-hosted, your DB; check plugin API per version |
| Clerk | Organizations, roles, invitations, custom permissions | Org claims in the session token; MAU/MRO pricing (**re-check**) |
| Auth0 | Organizations (B2B), invitations, per-org connections (SSO) | Paid-tier features vary |
| Supabase | No built-in orgs; build tables + RLS with `auth.uid()` | RLS is first-class here |

Whichever you use, **your API still checks membership against its own data** for writes; tokens can be stale by minutes.

## Enterprise extras (later, only when asked)
- **SSO (SAML/OIDC per org)** and **SCIM provisioning**: buy it (WorkOS, Auth0, Clerk, Keycloak) instead of building; pricing per connection (**unverified**).
- **Domain capture:** users with `@acme.com` join Acme's org automatically after domain verification (DNS TXT).
- **Audit log export** and **data residency** (DB-per-tenant in an EU region).

## Decision guide

| If… | Then |
|---|---|
| New app, might sell to teams | Org-of-one per user now; shared tables + `org_id` |
| Desktop app with cloud sync | Sync partition key = `org_id` ([[Sync Engines for Local-First Apps - Server Side]]); personal data = personal org |
| End-to-end encrypted app with sharing (shared vaults, shared private notes) | Org = sharing boundary; per-member wrapped keys ([[Secure Sharing and Emergency Access]]) |
| Need per-tenant backups/residency | DB-per-tenant for those tenants only |
| Raw SQL or Dapper in places | RLS is mandatory, not optional |
| Role requests pile up ("can members export?") | Add permissions to fixed roles first; custom roles only on a paid tier |
| Seat billing | One quantity on one subscription item; increases immediate, decreases at renewal |

## Worked example

**Situation (example):** a recipe app launched with per-user recipe sync (`recipes.user_id`). Customers now want a **Family plan** (up to 6 people, shared cookbooks). Goal: move to org-of-one without downtime, then add shared orgs, using expand → backfill → contract migrations.

**Step 1 — expand (release N).** Add the tables and a *nullable* `org_id`. Old code keeps working.

Not run — check before use.
```sql
-- Migration 0042_orgs_expand
create table organizations (
  id uuid primary key default uuidv7(),
  name text not null,
  personal boolean not null default false,
  created_by uuid not null references users(id),
  seat_auto_add_cap int not null default 0,
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);
create table memberships (
  org_id uuid not null references organizations(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  role text not null check (role in ('owner','admin','member','billing','viewer')),
  invited_by uuid,
  created_at timestamptz not null default now(),
  primary key (org_id, user_id)
);
alter table recipes add column org_id uuid references organizations(id);
```

**Step 2 — backfill in batches (a job, not the migration).** One personal org per user, then stamp `org_id`. Batches of 1,000 keep locks short.

Not run — check before use.
```sql
-- personal orgs (idempotent: only users without one)
insert into organizations (id, name, personal, created_by)
select uuidv7(), 'Personal', true, u.id from users u
where not exists (select 1 from memberships m join organizations o on o.id = m.org_id where m.user_id = u.id and o.personal);

insert into memberships (org_id, user_id, role)
select o.id, o.created_by, 'owner' from organizations o
where o.personal and not exists (select 1 from memberships m where m.org_id = o.id);

-- repeat until 0 rows updated
with batch as (
  select v.ctid, o.id as org_id
  from recipes v join organizations o on o.created_by = v.user_id and o.personal
  where v.org_id is null
  limit 1000
)
update recipes v set org_id = batch.org_id from batch where v.ctid = batch.ctid;
```

Release N's code **writes** `org_id` on new rows (from the user's personal org) so the backfill converges.

**Step 3 — contract (release N+1, after the backfill reports zero nulls).**

Not run — check before use.
```sql
-- Migration 0043_orgs_contract
alter table recipes alter column org_id set not null;
create index concurrently recipes_org_seq on recipes (org_id, server_seq);   -- run outside a transaction
alter table recipes enable row level security;
alter table recipes force row level security;
create policy tenant_isolation on recipes
  using (org_id = nullif(current_setting('app.org_id', true), '')::uuid)
  with check (org_id = nullif(current_setting('app.org_id', true), '')::uuid);
```

EF Core note: generate these with `dotnet ef migrations add OrgsExpand` / `OrgsContract`, then hand-edit for `concurrently` (EF Core wraps migrations in transactions; use `migrationBuilder.Sql(..., suppressTransaction: true)` for the index). See [[Schema Design Indexes and Migrations]].

**Step 4 — sync is now org-scoped.** The client pulls `/v1/orgs/{orgId}/sync/pull?since=…` for each org it belongs to; the personal org behaves exactly like the old per-user sync. Shared cookbooks live in the Family org, and every member sees them through their membership. (If the app is end-to-end encrypted, the org's key is wrapped once per member with each member's public key and the server stores only wrapped keys; see [[Secure Sharing and Emergency Access]].)

**Step 5 — Family plan seats.** Polar or Paddle subscription with quantity 1 (Family = flat price, `seats` entitlement = 6). `HasFreeSeatAsync` blocks the 7th invite; no proration needed for a flat plan.

**Step 6 — the leak test that must stay green.**

Not run — check before use.
```csharp
[Fact]
public async Task Member_of_family_A_cannot_read_family_B_recipes()
{
    var (alice, famA) = await fx.CreateUserWithOrgAsync("alice@example.com", "Family A");
    var (bob, famB) = await fx.CreateUserWithOrgAsync("bob@example.com", "Family B");
    await fx.PushItemAsync(bob, famB, title: "Bob's lasagne");

    var asAlice = fx.ClientFor(alice);
    Assert.Equal(HttpStatusCode.NotFound, (await asAlice.GetAsync($"/v1/orgs/{famB}/sync/pull?since=0")).StatusCode);

    // Wall 3: raw SQL as app_user with Alice's org set returns nothing from B
    var rows = await fx.RawCountAsAppUserAsync("select count(*) from recipes", orgId: famA);
    Assert.Equal(0, rows - await fx.CountItemsAsync(famA));
}
```

## Pitfalls

| Mistake | Fix |
|---|---|
| Org ID taken from the request body or a header the client sets | Route value + membership check every request |
| Filter captures a local variable (`var org = …; HasQueryFilter(e => e.OrgId == org)`) | Reference a DbContext property so it is evaluated per instance |
| Background jobs run with no tenant → filter matches nothing → "data vanished" | Jobs set `TenantContext` from their payload, or bypass explicitly with audit |
| App DB user owns the tables → RLS silently skipped | Separate owner role for migrations; `force row level security` |
| `set_config` session-level with PgBouncer transaction pooling | Use `is_local = true` inside a transaction |
| 403 for non-members | 404 so org IDs can't be probed |
| Invite link works for anyone who holds it | Bind to verified email; single use; 7-day expiry |
| Last owner can leave | Block; require ownership transfer first |
| Removed member keeps access via cached tokens or synced devices | Invalidate membership cache; revoke org-scoped refresh tokens; next sync returns 404 for that org |
| Unique constraints global (`unique(name)`) | Per tenant: `unique(org_id, name)` |
| Seats charged for pending invites, then never accepted | Count pending only for the limit, bill on accept |
| Deleting an org hard-deletes now | Soft delete + 30-day grace + export, then purge job ([[GDPR and Data Protection for Small Apps]]) |

## Checklist
- [ ] Every tenant-owned table has `org_id NOT NULL`, indexed first in composites.
- [ ] Named `"Tenant"` filter on all `ITenantOwned` entities; `SaveChanges` blocks cross-tenant writes.
- [ ] RLS enabled + forced on tenant tables; app role isn't owner and has no `BYPASSRLS`.
- [ ] Integration test: user A in org 1 calls every org-2 route → 404 ([[Integration Tests with SQLite and Testcontainers]]; RLS needs real Postgres via Testcontainers).
- [ ] Role changes, invites, removals, ownership transfer in `audit_log`.
- [ ] Invite tokens hashed, email-bound, expiring, rate-limited.
- [ ] Seat sync job + webhook updates `seats` entitlement.
- [ ] Org switcher in the app; current org persisted per device.
- [ ] Org deletion and member removal flows tested end to end.

## FAQ

**Do I need orgs for a single-user utility like a desktop tray tool?** No accounts at all may be fine (licence keys only). But if you add accounts, make each one a personal org from day one; it costs one table and saves a painful migration later.

**Does RLS slow Postgres down?** Barely, when `org_id` is the leading column of the indexes the policy uses. Measure with `explain (analyze, buffers)` as `app_user` with `app.org_id` set.

**How do I handle GDPR when one member leaves a team?** The org (controller's customer) owns the shared data; the leaving member's personal data (profile, personal org) is theirs. On account deletion remove memberships, reassign or block if they're the last owner, and purge their personal org. See [[GDPR and Data Protection for Small Apps]].

**Can support staff see a tenant's data?** Only through an audited "impersonate/assist" path that sets `Bypass` or a specific org with a reason and an expiry. For an end-to-end-encrypted product they only ever see ciphertext. See [[Admin Back-Office]].

**What do enterprise customers ask for first?** SSO (SAML/OIDC), SCIM provisioning, audit log export and a DPA. Buy SSO/SCIM from a provider rather than building it (**unverified** per-connection prices).

**Is schema-per-tenant worth it for backups?** Rarely. Per-tenant restore is possible from a shared database by restoring to a scratch DB and copying one org's rows back. Keep that script in the runbook. See [[Backups and Disaster Recovery]].

**How do I price teams?** Per seat (Stripe/Paddle quantity) for business tools; flat bundles (Family up to 6) for consumer apps. Polar's seat support is **unverified**; check before choosing it for per-seat billing. See [[Payments Backend Deep Dive - Stripe Paddle and Polar]].

**Does a Roblox game need tenancy?** No. Roblox groups and private servers are Roblox concepts; if your website shows clan leaderboards, a simple `clan_id` column with no auth-sensitive data is enough.

## What great looks like

| Area | Acceptance check |
|---|---|
| Isolation tests | Generated test: for every route with `{orgId}`, a member of org A calling with org B's ID gets 404; runs in CI against real Postgres |
| RLS proof | Connected as the app role with no tenant set, every tenant table returns 0 rows; with tenant A set, inserting a row for tenant B fails |
| Schema | Every tenant table: `org_id not null`, FK to `orgs`, leading column of composite indexes and unique constraints |
| Background work | Every job payload carries `org_id`; jobs that cross tenants run under a separate, audited role |
| Roles | A permission matrix (role × action) exists in code and docs; one test per cell that matters (e.g. member can't change billing) |
| Lifecycle | Invite, accept, role change, remove, transfer ownership, delete org — each has an audit log row and a test |
| Billing | Seat count in the payment provider equals active memberships after every change (reconciled daily) |
| Noisy neighbours | Rate limits and quotas are per org as well as per user; one tenant's export job can't starve others |
| Data rights | Per-org export and deletion work end to end (rows + files + search index + caches) |

## The same walls in Node and Python

Not run — check before use.
```ts
// Node + Drizzle + Postgres RLS: run every tenant request inside a transaction that sets app.org_id locally
import { sql } from "drizzle-orm";
import { db } from "../db/client";

export async function withTenant<T>(orgId: string, fn: (tx: typeof db) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('app.org_id', ${orgId}, true)`);   // transaction-local: safe with poolers
    return fn(tx as unknown as typeof db);
  });
}

// Route (Hono): membership check first (wall 1), then RLS-scoped queries (wall 3)
app.get("/v1/orgs/:orgId/projects", async (c) => {
  const { orgId } = c.req.param();
  const user = c.get("user");
  const member = await requireMembership(user.id, orgId, "projects:read");   // 404 if not a member
  return c.json(await withTenant(orgId, (tx) => tx.select().from(projects).where(eq(projects.orgId, orgId))));
});
```

Not run — check before use.
```python
# FastAPI: org context as a dependency; asyncpg transaction with set_config
from fastapi import Depends, HTTPException, Path

async def org_context(org_id: str = Path(...), user=Depends(current_user), pool=Depends(get_pool)):
    role = await pool.fetchval("select role from memberships where org_id=$1 and user_id=$2", org_id, user.id)
    if role is None:
        raise HTTPException(404)
    async with pool.acquire() as conn:
        async with conn.transaction():
            await conn.execute("select set_config('app.org_id', $1, true)", org_id)
            yield {"org_id": org_id, "role": role, "conn": conn}

@app.get("/v1/orgs/{org_id}/projects")
async def list_projects(ctx=Depends(org_context)):
    if not can(ctx["role"], "projects:read"):
        raise HTTPException(404)
    return [dict(r) for r in await ctx["conn"].fetch("select id, name from projects order by created_at desc limit 100")]
```

Keep the explicit `where org_id = ...` in queries even with RLS on: it helps the planner and keeps the code correct if RLS is ever disabled during maintenance.

## Second worked example — a Discord bot is already multi-tenant

Every Discord bot is a multi-tenant system: **the guild is the tenant**, and Discord supplies the membership and roles. The same walls apply. Background: [[Discord Bot Architecture and Scaling]] and [[Discord Bot Security, Permissions and Abuse Prevention]].

| Multi-tenant concept | Discord bot equivalent |
|---|---|
| `org_id` | `guild_id` (bigint snowflake) on every guild-owned table: settings, warnings, economy, tags, tickets |
| Membership + role | Discord member + permissions in that guild (Manage Server, Administrator, custom mod roles stored in your settings) |
| Wall 1 (route check) | Command handler: interaction's `guild_id` + member permissions (from the interaction payload); dashboard: `assertCanManage(user, guild)` |
| Wall 2/3 (query scoping) | Every query `where guild_id = $1`; optionally RLS keyed on `app.guild_id` |
| Personal workspace | DM context (`guild_id` null) — decide which commands work there |
| Seats/plan | Premium per guild (entitlement table) — see [[Webhooks Receiving and Sending Reliably]] |
| Tenant deletion | `GUILD_DELETE` (bot removed): schedule data deletion after a grace period, as promised in the privacy policy |
| Noisy neighbour | Per-guild rate limits and caps (custom commands, tags, scheduled messages), so one huge server can't exhaust shared resources |

Pitfalls specific to bots: a user who is admin in guild A using a dashboard URL for guild B; a slash command whose autocomplete leaks other guilds' tag names because the query forgot `guild_id`; global (not per-guild) unique constraints on tag names.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| `tenantId` read from a JWT claim set at sign-in, never re-checked | Membership looked up (and cached briefly) per request |
| RLS policies written but the app connects as the table owner | Separate migration owner; app role without ownership/BYPASSRLS; `force row level security` |
| Session-level `set_config` with a transaction-mode pooler (leaks tenant across requests) | `is_local = true` inside a transaction |
| Global caches keyed without the tenant | Key prefix `org:{id}:` on every cached item |
| Search index / analytics / object storage not tenant-scoped | Tenant ID in every index document and object key; filter on it |
| Custom roles built before anyone asked | Fixed roles mapped to permissions |
| Invites that grant the role in the invite URL | Role stored server-side with the hashed token |

## More FAQ

**Where do tenant data residency rules differ (UK / EU / US)?** None of UK GDPR, EU GDPR or US state laws require data to stay in-country by default; they regulate transfers (UK IDTA/Addendum, EU SCCs or the EU–US Data Privacy Framework). Enterprise customers and public-sector buyers often *contractually* require a region. Database-per-region (EU, US) with a routing table is the usual answer when that happens.

**How do I give one tenant a bigger plan's limits?** Store limits on the org (`plan`, plus nullable overrides like `max_seats_override`); the entitlement service reads overrides first.

**One user in many orgs — which org is "current"?** The URL says which org (`/orgs/{id}/...`); the client remembers the last used org per device. Never rely on a server-side "current org" session value for authorisation.

## Unverified / changes fast
- Drizzle transaction typing for the `withTenant` helper in the current version.
- EF Core 10 named filter overloads for non-generic `HasQueryFilter(string, LambdaExpression)`: check the What's New page and API docs.
- Polar seat-based billing details; Paddle quantity limits.
- Clerk/Auth0/WorkOS org and SSO pricing.
- Better Auth organization plugin API names.
- `migrationBuilder.Sql(sql, suppressTransaction: true)` behaviour for `create index concurrently` in EF Core 10 with Npgsql.

## Real-world references
- [[Architecture Case Studies - Web, Backend and SaaS]] — Notion sharding Postgres by workspace (the tenant key as the shard key) and Shopify's pod model.
- [[Reference Repos - Security and Password Apps]] — Bitwarden server's organizations, collections and per-member key wrapping.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — Atlassian 2022: a script deleted whole customer sites; why org deletion needs soft delete, grace periods and per-tenant restore.
- [[Reference Repos - Backends and APIs]] — Supabase RLS patterns.
- PostgreSQL row security policies — https://www.postgresql.org/docs/current/ddl-rowsecurity.html
- EF Core global query filters — https://learn.microsoft.com/en-us/ef/core/querying/filters
- Stripe per-seat pricing — https://docs.stripe.com/billing/subscriptions/per-seat

## Sources
- https://learn.microsoft.com/en-us/ef/core/what-is-new/ef-core-10.0/whatsnew — named query filters (checked 2026-11 in an earlier pass, see [[ASP.NET Core Minimal API Zero to Deployed]]).
- https://learn.microsoft.com/en-us/ef/core/querying/filters — global query filter rules, DbContext-property parameterisation (knowledge, **not re-checked** 2026-11).
- https://www.postgresql.org/docs/current/ddl-rowsecurity.html — RLS, `FORCE ROW LEVEL SECURITY`, `BYPASSRLS` (knowledge, **not re-checked**).
- https://www.postgresql.org/docs/current/functions-admin.html — `set_config(name, value, is_local)` (knowledge).
- https://docs.stripe.com/billing/subscriptions/per-seat — per-seat quantity pricing (knowledge, **not re-checked**).
- https://developer.paddle.com/concepts/subscriptions/proration — proration modes for quantity changes (2026-11).

## Related
- [[Audit Logs and Activity Feeds for B2B Apps]] · [[API Keys, Personal Access Tokens and Usage Quotas]] (added 2026-12-01)
- [[Discord Bot Architecture and Scaling]] · [[Discord Bot Security, Permissions and Abuse Prevention]] · [[Node and TypeScript APIs with Hono and Fastify]]
- [[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]] · [[Auth Protocols OAuth OIDC JWT and Passkeys]]
- [[Payments Backend Deep Dive - Stripe Paddle and Polar]] — subscriptions, proration, entitlements.
- [[API Security Hardening Checklist]] — BOLA tests.
- [[Admin Back-Office]] — cross-tenant support access with audit.
- [[Schema Design Indexes and Migrations]] · [[Databases SQL Engines and NoSQL]]
- [[Secure Sharing and Emergency Access]] · [[Backend & Data MOC]]
