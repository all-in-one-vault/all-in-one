---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [app-building, security, e2ee, sync, backend, authentication]
source: claude-chat
cssclasses: [sec-security]
type: guide
summary: "A complete zero-knowledge sync server design for end-to-end encrypted apps (notes, journals, authenticators, file vaults, password managers), shown on the PMV vault format: key hierarchy for server mode, auth choices (derived auth key vs SRP-6a vs OPAQUE RFC 9807), API endpoints, per-item revisions with optimistic concurrency and three-way merge, change feed, device enrolment with signed device lists, sharing hooks, rate limiting, a hash-chained audit log, and ASP.NET Core + PostgreSQL code."
use-when: ["adding server sync to an offline-first end-to-end encrypted app such as an encrypted notes app, authenticator or password manager", "choosing between OPAQUE, SRP and a derived auth hash for zero-knowledge login", "designing item revisions and conflict handling for encrypted blobs", "enrolling new devices without the server learning keys", "rate limiting login and writing an audit log for a security product"]
stack: [csharp, dotnet, aspnet-core, postgresql, nsec, rust]
level: advanced
---

# Server Sync Design for End-to-End Encrypted Apps

Many security apps start offline: an encrypted journal, a 2FA authenticator, a file vault or a password manager keeps one encrypted file (the PMV v1 vault) and syncs by copying it through the user's cloud folder. A subscription product usually wants its own server: faster sync, sharing, family or team plans, phones. The design below fits any of these apps, because the server only ever sees encrypted items; the examples use "items", which can be notes, authenticator entries, file keys or logins. This note designs that server so it stores only ciphertext and **still can't hurt users if it turns malicious**.

> [!summary] TL;DR
> - Password → Argon2id (+ optional Secret Key) → HKDF splits into an **auth secret** and a **KEK**. KEK wraps a random **account key**; that wraps **vault keys**; those wrap **item keys**. The server never gets anything that derives the KEK.
> - Auth: **OPAQUE (RFC 9807, July 2025)** is the best property set (no salt leak, no password-equivalent on the server, no pre-computation) but .NET has no mainstream library. **SRP-6a** (1Password) is mature. A **derived auth key** (Bitwarden style) is simplest; if you use it, the client must enforce a KDF floor so a hostile server can't request weak parameters.
> - Items are independent encrypted blobs with a server-assigned `rev` and a per-vault `seq`. Writes send `baseRev`; a mismatch returns **409 with the current blob**, and the client runs the same three-way merge as the v1 file sync.
> - Bind `vault_id`, `item_id`, `rev` and `key_id` into every item's AD; track the highest `seq` seen; refuse downgrades. That limits what a malicious server can do to "withhold or delay".
> - New devices get keys only from the password path or from an existing device after a **short authentication string** check; the **device list is signed** by devices, not the server.
> - Rate-limit login per IP and per account, store session tokens hashed, and keep a **hash-chained audit log** that users can see.

## Use this note when

- You are adding your own backend to an end-to-end encrypted app (encrypted notes or journal, authenticator with cloud backup, shared file vault, password manager) that started on the PMV v1 file.
- You need to decide the login protocol, the item API and conflict rules before writing code.

Read instead:
- Key hierarchy theory and malicious-server lessons (written for password managers, true for any E2EE app): [[Password Manager Architecture]].
- File-based sync and the merge algorithm: [[Encrypted Vault Build Walkthrough - Vault v1 Spec]] §8.
- Sharing keys between users: [[Secure Sharing and Emergency Access]].
- Generic backend building: [[ASP.NET Core Minimal API Zero to Deployed]], [[Backend Services and Auth]], [[Offline-first and Sync]].
- API security basics (IDOR, input limits): [[API Security Hardening Checklist]].

## 1. Key hierarchy in server mode

```mermaid
flowchart TD
    PW[Account password] -->|NFC, Argon2id m=64MiB t=3| ROOT[root 32B]
    SK[Secret Key, optional, on devices + Emergency Kit] -.->|HKDF mix| ROOT
    ROOT -->|"HKDF info=pmv2-auth"| AUTH[auth secret -> OPAQUE/SRP/derived hash]
    ROOT -->|"HKDF info=pmv2-kek"| KEK[KEK]
    KEK -->|AEAD wrap| AK[Account key 32B + X25519/Ed25519 key pairs]
    AK -->|AEAD wrap| VK[Vault key per vault]
    VK -->|AEAD wrap| IK[Item key per item]
    IK -->|XChaCha20-Poly1305, AD binds ids+rev| ITEM[Item blob]
    DEV[Device key pair per device] -.->|sealed account key on approval| AK
```

- The **account key** replaces the v1 "vault key" as the thing password slots wrap. A "vault" here is any shareable container: a notebook in a journal app, a group of authenticator entries, a shared folder in a file vault, or a password collection. A user can own several vaults (personal, family, team) each with its own vault key, so a vault can be shared without sharing the account.
- The server stores: OPAQUE/SRP record or auth hash, the wrapped account key, public keys, wrapped vault keys per member, item blobs. All ciphertext or public.
- Keep the local PMV-style cache file for offline unlock: it has its own Argon2id password slot over the account key, so the app works on a plane.

## 2. Login: three ways to prove the password

| Property | Derived auth key (Bitwarden style) | SRP-6a (1Password) | OPAQUE (RFC 9807) |
|---|---|---|---|
| What the server stores | `Hash(auth_key)` with a server salt | SRP verifier `v = g^x` | OPRF key + client envelope + public key |
| Server sees a password-equivalent on login | **Yes** (`auth_key` every login) | No | No |
| Salt / KDF params sent before auth | Yes (pre-login endpoint) — enables per-user pre-computation and user enumeration | Yes (salt sent in step 1) | **No** (OPRF hides it) |
| Stolen DB → offline dictionary attack | Yes, at KDF cost | Yes, at KDF cost | Yes, at KDF cost, but no pre-computation before the breach |
| Mutual authentication / session key | No (TLS only) | Yes | Yes (3DH AKE) |
| Maturity in .NET | Trivial (HKDF + Argon2id) | NuGet SRP libraries exist (e.g. `srp` by yallie; **check** maintenance) | No mainstream .NET library; Rust `opaque-ke`, C `libopaque`, JS `@serenity-kit/opaque` (**unverified** current status) |
| Spec status | n/a | RFC 2945 / RFC 5054 | Informational RFC 9807, CFRG, July 2025 |

### Decision

- **Small team or single developer, first server:** derived auth key **plus** the client rules below. It is what Bitwarden ships and is understandable by auditors.
- **When you can afford it:** OPAQUE through a small Rust library (opaque-ke) called via P/Invoke ([[Native Interop - P-Invoke, C++ and Native AOT]]) or a Rust auth microservice. It removes the "server sees auth_key on every login" risk.
- Avoid inventing a PAKE or mixing SRP variants.

### Derived auth key done carefully

1. `root = Argon2id(NFC(password), salt_account, m, t, p)`; if you use a Secret Key, `root = HKDF(root ‖ secret_key, info = "pmv2-root")`.
2. `auth_key = HKDF(root, info = "pmv2-auth", L = 32)`, `kek = HKDF(root, info = "pmv2-kek", L = 32)`. Different labels, so knowing `auth_key` reveals nothing about `kek` beyond what a password guess gives.
3. Server stores `Argon2id(auth_key, server_salt, m = 19 MiB, t = 2)` or `HMAC-SHA256(pepper, auth_key)` with the pepper in a secrets manager. `auth_key` is already high-entropy *if the password is*, so the second hash mainly stops a DB-only thief from logging in.
4. **Client-side floors.** The pre-login endpoint returns `salt_account, m, t, p`. A malicious server could return `m = 8 MiB, t = 1` so the next `auth_key` it receives is cheap to brute-force. The client must: reject anything below 19 MiB / t = 2; remember the parameters per account locally after first login and warn if they ever drop; never accept a parameter change that wasn't made by one of the user's own devices (signed, section 6).
5. Pre-login for unknown emails returns **deterministic fake parameters** (`salt = HMAC(server_key, email)`) so attackers can't enumerate accounts.

### OPAQUE notes

- OPAQUE gives the client an `export_key` that only the client learns. You *could* wrap the account key with it, but then offline unlock needs the server (the OPRF key lives there). Keep the local Argon2id slot for offline unlock and use OPAQUE purely for login.
- To avoid running two slow KDFs at login, feed `HKDF(root, info = "pmv2-opaque-pw")` to OPAQUE as its password input and pick the RFC's recommended KSF configuration; whether an identity KSF is acceptable when the input is already stretched is **unverified** — follow the RFC text and get it reviewed.

## 3. API shape

All endpoints are JSON over TLS 1.3, versioned under `/v1`. Blobs are Base64url.

| Method + path | Purpose | Auth | Notes |
|---|---|---|---|
| `POST /v1/prelogin` | KDF params for an email | none | Fake params for unknown emails; rate-limited |
| `POST /v1/register` | Create account: auth record, wrapped account key, public keys, first device | none + email proof | Email verification token first |
| `POST /v1/login/start`, `/v1/login/finish` | OPAQUE/SRP two-step (or one `POST /v1/login` for derived key) | none | Per-account + per-IP limits |
| `POST /v1/sessions/refresh` | Rotate refresh token | refresh token | One-time use; reuse = revoke family |
| `GET /v1/account/keys` | Wrapped account key, key pairs, signed device list | session | |
| `GET /v1/vaults` | Vaults the user can access + wrapped vault keys | session | |
| `GET /v1/vaults/{vid}/changes?since={seq}&limit=500` | Change feed | session + membership | Returns items and tombstones with `seq > since` |
| `PUT /v1/vaults/{vid}/items/{iid}` | Create/update one item | session + write role | Body `{ baseRev, keyId, itemKeyWrapped, blob }`; **409** on conflict |
| `DELETE /v1/vaults/{vid}/items/{iid}?baseRev=n` | Tombstone | session + write role | Keeps an empty row with `deleted = true` |
| `POST /v1/devices` / `POST /v1/devices/{id}/approve` | Device enrolment | session | Section 6 |
| `GET /v1/audit?before={id}` | User's own audit events | session | Section 8 |

Rules for every handler:
- Authorise **membership of `vid` on every call** (the classic IDOR bug). Never trust a vault id from the client without a join to `vault_members`.
- Cap body size (items ≤ 1 MiB; attachments go to object storage with their own encrypted chunks).
- Never log request bodies.

## 4. Items, revisions and conflicts

### 4.1 Blob format

Not run — check before use.
```text
item blob = version(1) | key_id(16) | nonce(24) | ciphertext+tag
AD        = "pmv2-item" | vault_id(16) | item_id(16) | rev(u64 LE) | key_id(16) | version(1)
```

- `rev = baseRev + 1`, chosen by the client **before** encrypting and checked by the server. Binding `rev` into the AD means the server can't relabel an old ciphertext as a newer revision.
- `item_id` and `vault_id` in the AD stop the server swapping blobs between items or vaults (an ETH Zurich 2026 attack class).
- `version` in the AD plus a client-side "minimum accepted version per vault" stops downgrade to an older blob format.

### 4.2 Schema (PostgreSQL)

Not run — check before use.
```sql
create table vaults (
  vault_id   uuid primary key,
  seq        bigint not null default 0          -- last change number in this vault
);
create table vault_members (
  vault_id   uuid references vaults, account_id uuid not null,
  role       text not null check (role in ('owner','write','read')),
  wrapped_vault_key bytea not null,             -- sealed to the member's public key
  primary key (vault_id, account_id)
);
create table items (
  vault_id   uuid references vaults, item_id uuid,
  rev        bigint not null, seq bigint not null,
  deleted    boolean not null default false,
  blob       bytea,                              -- null when deleted
  item_key   bytea,                              -- item key wrapped by the vault key
  updated_at timestamptz not null default now(),
  primary key (vault_id, item_id)
);
create index items_changes on items (vault_id, seq);
```

### 4.3 Write handler with optimistic concurrency (ASP.NET Core + Npgsql + Dapper)

Not run — check before use.
```csharp
public sealed record PutItem(long BaseRev, string KeyId, string ItemKey, string Blob);
public sealed record ItemRow(Guid ItemId, long Rev, long Seq, bool Deleted, byte[]? Blob, byte[]? ItemKey);
// At startup: Dapper.DefaultTypeMap.MatchNamesWithUnderscores = true;  (item_id -> ItemId)

app.MapPut("/v1/vaults/{vid:guid}/items/{iid:guid}", async (
    Guid vid, Guid iid, PutItem req, ClaimsPrincipal user, NpgsqlDataSource db) =>
{
    var accountId = user.AccountId();                                   // your helper
    var blob = Base64Url.DecodeFromChars(req.Blob);                     // .NET 9+ System.Buffers.Text.Base64Url
    var itemKey = Base64Url.DecodeFromChars(req.ItemKey);
    if (blob.Length > 1_048_576 || itemKey.Length > 256) return Results.StatusCode(413);

    await using var conn = await db.OpenConnectionAsync();
    await using var tx = await conn.BeginTransactionAsync(IsolationLevel.ReadCommitted);

    var role = await conn.QuerySingleOrDefaultAsync<string>(
        "select role from vault_members where vault_id=@vid and account_id=@accountId", new { vid, accountId }, tx);
    if (role is not ("owner" or "write")) return Results.NotFound();     // don't reveal the vault exists

    // Lock the vault row: serialises writers in this vault and hands out the next seq.
    var seq = await conn.ExecuteScalarAsync<long>(
        "update vaults set seq = seq + 1 where vault_id=@vid returning seq", new { vid }, tx);

    long newRev = req.BaseRev + 1;
    int n = req.BaseRev == 0
        ? await conn.ExecuteAsync("""
            insert into items (vault_id,item_id,rev,seq,blob,item_key) values (@vid,@iid,1,@seq,@blob,@itemKey)
            on conflict do nothing
            """, new { vid, iid, seq, blob, itemKey }, tx)
        : await conn.ExecuteAsync("""
            update items set rev=@newRev, seq=@seq, blob=@blob, item_key=@itemKey, deleted=false, updated_at=now()
            where vault_id=@vid and item_id=@iid and rev=@baseRev
            """, new { vid, iid, newRev, seq, blob, itemKey, baseRev = req.BaseRev }, tx);

    if (n == 0)
    {
        await tx.RollbackAsync();                                        // seq not consumed
        var current = await conn.QuerySingleOrDefaultAsync<ItemRow>(
            "select item_id, rev, seq, deleted, blob, item_key from items where vault_id=@vid and item_id=@iid", new { vid, iid });
        return Results.Conflict(current);                                // client merges and retries
    }
    await Audit.WriteAsync(conn, tx, accountId, "item.write", new { vid, iid, rev = newRev });
    await tx.CommitAsync();
    return Results.Ok(new { rev = newRev, seq });
}).RequireAuthorization();
```

The server never checks that `rev` inside the AD matches — it can't, it can't decrypt. The **client** checks on every download that the AD it reconstructs (`vault_id, item_id, rev` from the row) authenticates the blob. A server that serves a mismatched row produces a decryption failure, which the client reports as "server returned damaged data".

### 4.4 Client sync loop

Not run — check before use.
```csharp
public sealed class SyncEngine(ApiClient api, LocalStore store, ItemCrypto crypto)
{
    public async Task SyncVaultAsync(Guid vaultId, CancellationToken ct)
    {
        // 1. Pull
        long since = store.GetCursor(vaultId);
        while (true)
        {
            var page = await api.GetChangesAsync(vaultId, since, 500, ct);
            if (page.Changes.Count > 0 && page.Changes[0].Seq <= since)
                throw new SyncIntegrityException("Server replayed old changes");
            foreach (var c in page.Changes)
            {
                if (c.Rev < store.GetKnownRev(vaultId, c.ItemId))
                    throw new SyncIntegrityException($"Rollback of item {c.ItemId}");   // never silently accept
                if (c.Deleted) store.ApplyTombstone(vaultId, c.ItemId, c.Rev);
                else store.ApplyRemote(vaultId, c.ItemId, c.Rev, crypto.Decrypt(vaultId, c));  // AD check inside
                since = c.Seq;
            }
            store.SetCursor(vaultId, since);                 // also the "highest seq seen" anti-rollback value
            if (!page.HasMore) break;
        }

        // 2. Push local edits made since the last sync
        foreach (var edit in store.PendingEdits(vaultId))
        {
            var result = await api.PutItemAsync(vaultId, edit.ItemId, edit.BaseRev,
                crypto.Encrypt(vaultId, edit.ItemId, edit.BaseRev + 1, edit.Plaintext), ct);
            if (result.Conflict is { } server)
            {
                var remote = crypto.Decrypt(vaultId, server);
                var merged = ItemMerge.ThreeWay(store.GetBase(vaultId, edit.ItemId), edit.Plaintext, remote); // v1 rules
                store.ReplacePending(edit with { BaseRev = server.Rev, Plaintext = merged });          // retry next loop
            }
            else store.MarkSynced(vaultId, edit.ItemId, result.Rev, edit.Plaintext);                 // becomes new base
        }
    }
}
```

Merge rules are the v1 table: edit beats delete, conflicting edits keep the newer `modifiedAt` and move the loser's password into history, flagged "Merged — review".

### 4.5 What a malicious server can still do

| Attack | Defence in this design | Residual |
|---|---|---|
| Swap blobs between items/vaults | AD binds `vault_id`, `item_id` | none |
| Serve an older revision of an item | AD binds `rev`; client tracks known revs | first-time devices can't tell |
| Drop an item entirely or hide new changes | Cursor monotonicity catches replays, not omissions | Add **signed checkpoints**: each device periodically uploads `HMAC(manifest_key, sorted (item_id, rev, SHA-256(blob)))`; a full resync verifies against the latest checkpoint |
| Give a fake public key for sharing | Fingerprints / signed device and member lists ([[Secure Sharing and Emergency Access]]) | users who never compare fingerprints |
| Lower KDF parameters | Client floors + remembered params | none if implemented |
| Serve a legacy blob version | Minimum version per vault, in AD | none |

## 5. Sessions

- Access token: 15-minute signed JWT or opaque token; refresh token: 32 random bytes, stored **SHA-256-hashed** server-side, bound to `device_id`, rotated on each use. Reuse of an old refresh token revokes the whole token family (it was stolen).
- Sensitive actions (change password, add device, export, delete account) need a **fresh** proof of the password (re-run login) within the last 5 minutes.
- Logging out a device deletes its refresh tokens and marks it revoked in the signed device list.

See [[Auth Protocols OAuth OIDC JWT and Passkeys]] for token formats.

## 6. Device enrolment

Each device creates on first run: an Ed25519 signing key and an X25519 key, private parts protected locally (DPAPI/TPM on Windows, Secure Enclave or Keystore on phones — [[Mobile and macOS Client Hardening]]).

Two ways a new device gets the account key:

1. **Password path:** log in, download the wrapped account key, unwrap with `kek`. With a Secret Key design, the user also types the Secret Key from the Emergency Kit.
2. **Approval path (no password typed on the new device):**

```mermaid
sequenceDiagram
    participant N as New device
    participant S as Server
    participant O as Old device (unlocked)
    N->>S: POST /devices {ed25519_pub, x25519_pub, name}
    S->>O: push "new device wants access"
    O->>O: show SAS = first 6 digits of SHA-256(N.pubkeys || O.pubkeys)
    N->>N: show the same SAS
    Note over N,O: user confirms the codes match
    O->>S: approve: sealed_box(account_key -> N.x25519) + new signed device list
    S->>N: sealed account key + device list
    N->>N: verify list signature chain, open sealed box
```

- The **device list** is an append-only log: each entry `(device_id, pubkeys, added_by, timestamp)` signed by an existing device's Ed25519 key. Clients verify the chain from the first device. The server can't add a device on its own, which blocks "silent escrow" attacks.
- The SAS comparison stops the server substituting its own public key during approval **only if the code cannot be ground**. **Correction 2026-12-01:** a plain "first 6 digits of SHA-256(keys)" is about 20 bits; a malicious server that relays the keys can generate key pairs until its substitute produces the same 6 digits (about a million tries, seconds of work). Fix it one of three ways: (a) **scan a QR code** on the old device that carries the full new-device public key fingerprint (no grinding possible); (b) use a **commit-then-reveal** SAS: the new device first sends `H(pubkeys ‖ nonce_N)`, the old device then sends `nonce_O`, the new device reveals `nonce_N`, and the SAS is derived from both nonces and both keys, so the server must commit before it can see what to match (the approach ZRTP and Bluetooth numeric comparison use); or (c) show about 100 bits (as for safety numbers in [[Secure Sharing and Emergency Access]] §8.3). Option (a) is the simplest for a small team.
- Revoking a device: signed removal entry, then **rotate** the vault keys it could read on the next write (lazy re-keying) — revocation can't un-share data already synced.

## 7. Sharing and recovery hooks

- Vault keys are sealed to each member's X25519 public key (`wrapped_vault_key` in `vault_members`). Member public keys come from their signed device/identity records and are verified by fingerprint. Full design: [[Secure Sharing and Emergency Access]].
- Emergency access and the waiting period are enforced by the server, so they are availability features; the cryptography (key sealed to the contact) decides what the contact can read.
- Plan hybrid post-quantum wrapping for sealed keys as a later key version ([[Post-Quantum Crypto for App Developers]]); `key_id`/`version` fields above make that a migration, not a rewrite.

## 8. Rate limiting and abuse

Not run — check before use.
```csharp
using System.Threading.RateLimiting;

builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    o.AddPolicy("auth-ip", ctx => RateLimitPartition.GetSlidingWindowLimiter(
        ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new SlidingWindowRateLimiterOptions
        { PermitLimit = 20, Window = TimeSpan.FromMinutes(1), SegmentsPerWindow = 6, QueueLimit = 0 }));
    o.AddPolicy("api-user", ctx => RateLimitPartition.GetTokenBucketLimiter(
        ctx.User.FindFirst("sub")?.Value ?? "anon",
        _ => new TokenBucketRateLimiterOptions
        { TokenLimit = 200, TokensPerPeriod = 50, ReplenishmentPeriod = TimeSpan.FromSeconds(10), QueueLimit = 0 }));
});
app.UseRateLimiter();
app.MapPost("/v1/login/start", LoginStart).RequireRateLimiting("auth-ip");
app.MapPost("/v1/prelogin", PreLogin).RequireRateLimiting("auth-ip");
```

Per-account limits need the email from the body, so do them inside the handler: a table `login_failures(account_id, window_start, count)`; after 10 failures in 15 minutes, require a CAPTCHA-free delay (exponential, cap 15 min) and email the user. Behind a reverse proxy, configure `ForwardedHeadersOptions` with known proxies, or every request looks like the proxy's IP.

## 9. Audit log

Not run — check before use.
```sql
create table audit_events (
  id          bigserial primary key,
  account_id  uuid not null,
  at          timestamptz not null default now(),
  event       text not null,                 -- login.ok, login.fail, device.add, item.write, export, password.change
  device_id   uuid,
  ip_prefix   inet,                          -- /24 for IPv4, /48 for IPv6 (data minimisation)
  details     jsonb not null default '{}',   -- ids only, never secrets or titles
  prev_hash   bytea not null,
  hash        bytea not null                 -- SHA-256(prev_hash || id || account_id || at || event || details)
);
```

- Chain per account: each row's `hash` covers the previous one, so silent deletion or edits are detectable by recomputing. Anchor the latest hash daily in a separate store (or publish it) so a DB admin can't rewrite the whole chain.
- Show users their own events ("New device: Pixel 9, Manchester area, 2026-11-28 14:02") with a "this wasn't me" button that revokes sessions.
- Retention: 12 months is a common choice; record it in your privacy policy ([[GDPR and Data Protection for Small Apps]]).

## Checklist

- [ ] `auth_key` and `kek` derived with different HKDF labels; server never receives `root` or `kek`.
- [ ] Client enforces KDF floors and remembers per-account parameters.
- [ ] Pre-login returns fake parameters for unknown emails.
- [ ] Every vault-scoped endpoint checks membership and role.
- [ ] Item AD binds `vault_id`, `item_id`, `rev`, `key_id`, `version`; decryption failure is surfaced, not skipped.
- [ ] PUT uses `baseRev`; 409 returns the current row; client merges with v1 rules.
- [ ] Client rejects `seq` going backwards and item `rev` decreasing.
- [ ] Device list is signed by devices; approvals use a SAS check.
- [ ] Refresh tokens hashed, rotated, reuse detection.
- [ ] Rate limits per IP and per account; forwarded headers configured.
- [ ] Hash-chained audit log, visible to the user, no secrets in it.
- [ ] Threat model updated for "server is malicious" ([[Security Mistakes, Incidents and Threat Model]]).

## Worked example

Goal: move an existing user of an encrypted journal app (one PMV v1 `.pmv` file in OneDrive, items are journal entries) to server sync without ever sending plaintext, using the blob format from section 4.1, and harden the new-device path against the 2026 Dashlane-style brute force on device registration.

**Step 1 - item encryption that matches section 4.1 exactly.**

Not run — check before use.
```csharp
using System.Buffers.Binary;
using System.Security.Cryptography;

public static class ItemCrypto
{
    const byte Version = 1;

    static byte[] Ad(Guid vaultId, Guid itemId, ulong rev, ReadOnlySpan<byte> keyId)
    {
        var ad = new byte[9 + 16 + 16 + 8 + 16 + 1];
        "pmv2-item"u8.CopyTo(ad);
        vaultId.TryWriteBytes(ad.AsSpan(9), bigEndian: true, out _);      // fixed byte order on every platform
        itemId.TryWriteBytes(ad.AsSpan(25), bigEndian: true, out _);
        BinaryPrimitives.WriteUInt64LittleEndian(ad.AsSpan(41), rev);
        keyId.CopyTo(ad.AsSpan(49));
        ad[65] = Version;
        return ad;
    }

    /// blob = version(1) | key_id(16) | nonce(24) | ciphertext+tag
    public static byte[] Encrypt(ReadOnlySpan<byte> itemKey, ReadOnlySpan<byte> keyId, Guid vaultId, Guid itemId,
                                 ulong rev, ReadOnlySpan<byte> itemJson)
    {
        var nonce = RandomNumberGenerator.GetBytes(PmvCrypto.NonceSize);
        var ct = PmvCrypto.Seal(itemKey, nonce, Ad(vaultId, itemId, rev, keyId), itemJson);
        return [Version, .. keyId, .. nonce, .. ct];
    }

    /// rev comes from the SERVER ROW, not from the blob: a relabelled old blob fails the tag check.
    public static byte[]? Decrypt(ReadOnlySpan<byte> itemKey, Guid vaultId, Guid itemId, ulong revFromRow, ReadOnlySpan<byte> blob)
    {
        if (blob.Length < 1 + 16 + 24 + 16 || blob[0] != Version) return null;   // also enforces the minimum version
        var keyId = blob.Slice(1, 16); var nonce = blob.Slice(17, 24); var ct = blob[41..];
        var pt = PmvCrypto.SecretBuffer(ct.Length - 16);
        if (PmvCrypto.Open(itemKey, nonce, Ad(vaultId, itemId, revFromRow, keyId), ct, pt)) return pt;
        PmvCrypto.Wipe(pt); return null;                                          // "server returned damaged data"
    }
}
```

`Guid.TryWriteBytes(..., bigEndian: true, ...)` exists from .NET 8; the default `Guid.ToByteArray()` layout is mixed-endian, which would break interop with a Rust or Swift client.

**Step 2 - migrate the v1 file.** After the user unlocks the v1 vault and creates a server account (section 2):
1. Generate a random 32-byte **account key** and a **vault key** for "Personal"; wrap the vault key with the account key and the account key with `kek`.
2. For each item in the v1 body (`items[]`, keeping v1 `id` as a GUID; generate one if the old id isn't a GUID and keep a mapping), generate an item key, wrap it with the vault key, and `ItemCrypto.Encrypt(itemKey, keyId, vaultId, itemId, rev: 1, itemJson)`.
3. Upload with `PUT /v1/vaults/{vid}/items/{iid}` and `baseRev = 0`. A 409 here means something else already created the item: stop the migration and show an error rather than merging blind.
4. Carry v1 `tombstones[]` over as `DELETE` calls so a deleted item on another not-yet-migrated device doesn't resurrect.
5. Rewrite the local file as the offline cache: same PMV format, but its password slot now wraps the **account key**, and record `server_account_id` in an optional TLV. Keep the original v1 file as `vault.v1-backup.pmv` for 30 days.

**Step 3 - make the change feed check what it receives.** In `SyncEngine.SyncVaultAsync`, `crypto.Decrypt` calls `ItemCrypto.Decrypt` with the row's `rev`; a null result raises `SyncIntegrityException` for that item and the client keeps its local copy (it never deletes or overwrites local data because of a server error).

**Step 4 - harden new-device registration.** Dashlane's 2026 incident (fewer than 20 vaults downloaded after brute force of the device registration flow; see [[Postmortems - Security Breaches in Password Managers and Auth]]) is the reason this step exists. If you offer an email or SMS code as part of adding a device (instead of, or before, the SAS approval in section 6):

Not run — check before use.
```csharp
public sealed class DeviceCodeService(NpgsqlDataSource db)
{
    public const int Digits = 8;                                // 10^8 values, not 10^6
    static readonly TimeSpan Ttl = TimeSpan.FromMinutes(10);
    const int MaxTriesPerCode = 5, MaxCodesPerAccountPerHour = 3;

    public async Task<string?> IssueAsync(Guid accountId)
    {
        await using var c = await db.OpenConnectionAsync();
        int recent = await c.ExecuteScalarAsync<int>(
            "select count(*) from device_codes where account_id=@accountId and created_at > now() - interval '1 hour'", new { accountId });
        if (recent >= MaxCodesPerAccountPerHour) return null;    // also alert the user by email
        string code = RandomNumberGenerator.GetInt32(0, 100_000_000).ToString("D8");
        byte[] hash = SHA256.HashData(System.Text.Encoding.ASCII.GetBytes(code));   // store hashed
        await c.ExecuteAsync("""
            insert into device_codes (account_id, code_hash, created_at, expires_at, tries)
            values (@accountId, @hash, now(), now() + @Ttl, 0)
            """, new { accountId, hash, Ttl });
        return code;                                              // send by email; never log it
    }

    public async Task<bool> VerifyAsync(Guid accountId, string code)
    {
        await using var c = await db.OpenConnectionAsync();
        byte[] hash = SHA256.HashData(System.Text.Encoding.ASCII.GetBytes(code));
        // Atomically count the attempt against the newest live code, whatever the result.
        var row = await c.QuerySingleOrDefaultAsync<(long id, byte[] code_hash, int tries)>("""
            update device_codes set tries = tries + 1
            where id = (select id from device_codes where account_id=@accountId and expires_at > now()
                        order by created_at desc limit 1)
            returning id, code_hash, tries
            """, new { accountId });
        if (row.id == 0 || row.tries > MaxTriesPerCode) return false;
        bool ok = CryptographicOperations.FixedTimeEquals(row.code_hash, hash);
        if (ok) await c.ExecuteAsync("delete from device_codes where id=@id", new { row.id });   // one use
        return ok;
    }
}
```

On top: the global per-IP limiter from section 8, an email "A new device was added to your account" on success, and **no vault download** until the device is fully approved (code **and** password, or SAS approval from an existing device). With 5 tries per code, 3 codes per hour and 8 digits, an attacker's chance per hour is 15 in 100,000,000.

**Step 5 - tests.**
- `Decrypt` with the right key but a different `revFromRow`, `itemId` or `vaultId` returns null.
- Server returns an item with a lower `rev` than the client knows → `SyncIntegrityException`, local data unchanged.
- Device code: the 6th attempt with the right code fails; an expired code fails; a used code fails a second time; parallel verify calls (100 at once) consume tries correctly (the `update ... returning` makes it atomic).

## 10. Worked example 2: the same item API on Node/TypeScript + PostgreSQL with row-level security

A different stack: a TypeScript backend (Fastify, Express, Hono or a Next.js route) for an encrypted notes SaaS. The server logic is identical in spirit: opaque blobs, `baseRev` optimistic concurrency, membership checks. PostgreSQL **row-level security (RLS)** adds a second wall against IDOR bugs: even if a handler forgets the membership join, the database refuses rows from other vaults.

Not run — check before use (PostgreSQL 15+).
```sql
create table vault_members (vault_id uuid, account_id uuid, role text check (role in ('read','write','owner')),
                            primary key (vault_id, account_id));
create table items (
  vault_id uuid not null, item_id uuid not null,
  rev bigint not null, seq bigint not null,
  blob bytea, deleted boolean not null default false,
  primary key (vault_id, item_id)
);
alter table items enable row level security;
alter table items force row level security;            -- applies to the table owner too

-- The app sets the caller per transaction: select set_config('app.account_id', $1, true)
create policy items_member_read on items for select
  using (exists (select 1 from vault_members m
                 where m.vault_id = items.vault_id and m.account_id = current_setting('app.account_id')::uuid));
create policy items_member_write on items for all
  using (exists (select 1 from vault_members m where m.vault_id = items.vault_id
                 and m.account_id = current_setting('app.account_id')::uuid and m.role in ('write','owner')))
  with check (exists (select 1 from vault_members m where m.vault_id = items.vault_id
                 and m.account_id = current_setting('app.account_id')::uuid and m.role in ('write','owner')));

create sequence vault_seq;                             -- or a per-vault counter row for strict per-vault ordering
```

```ts
import { Pool } from "pg";
const pool = new Pool();                               // connect as a role WITHOUT bypassrls

type PutBody = { baseRev: number; blob: string };      // blob = base64url(version | key_id | nonce | ct)

export async function putItem(accountId: string, vaultId: string, itemId: string, body: PutBody) {
  const blob = Buffer.from(body.blob, "base64url");
  if (blob.length < 57 || blob.length > 1024 * 1024 || blob[0] !== 1) return { status: 400 };
  const client = await pool.connect();
  try {
    await client.query("begin");
    await client.query("select set_config('app.account_id', $1, true)", [accountId]);   // RLS identity for this tx
    const r = await client.query(
      `insert into items (vault_id, item_id, rev, seq, blob)
         values ($1, $2, 1, nextval('vault_seq'), $3)
       on conflict (vault_id, item_id) do update
         set rev = items.rev + 1, seq = nextval('vault_seq'), blob = excluded.blob, deleted = false
         where items.rev = $4
       returning rev, seq`,
      [vaultId, itemId, blob, body.baseRev]);
    if (r.rowCount === 0) {                           // rev mismatch (or RLS hid the row): return current state
      const cur = await client.query("select rev, blob from items where vault_id = $1 and item_id = $2", [vaultId, itemId]);
      await client.query("rollback");
      return cur.rowCount ? { status: 409, rev: cur.rows[0].rev, blob: cur.rows[0].blob.toString("base64url") }
                          : { status: 404 };          // not a member: look like "not found"
    }
    await client.query("commit");
    return { status: 200, rev: r.rows[0].rev, seq: r.rows[0].seq };
  } catch (e) {
    await client.query("rollback").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}
```

Notes: a first insert with `baseRev = 0` must not overwrite an existing row (the `where items.rev = $4` clause makes that a 409); a global sequence gives monotonic `seq` values for the change feed; tests should include "account B cannot read or write account A's vault even when the handler skips its own membership check" (call the SQL directly with B's `app.account_id`). If you use Supabase, its RLS with `auth.uid()` follows the same pattern.

## 11. The same ideas outside E2EE apps

| Project | Same problem | Same answer |
|---|---|---|
| **Roblox game saves** | Two servers writing one player's DataStore (concurrent sessions, teleports) | `UpdateAsync` with a transform that checks a session lock / version, never `SetAsync` blind; see [[Common Roblox Exploits and How to Stop Them]] and the DataStore notes in Roblox Development |
| **Discord bot settings dashboard** | Two moderators editing the same config | `version` column + 409 + reload, exactly as `baseRev` |
| **Mobile offline-first apps** | Edits made offline on two devices | Per-record revisions and a client-side merge; tombstones for deletes ([[Offline-first and Sync]]) |
| **Any multi-tenant SaaS** | IDOR across tenants | Membership check in every handler **and** RLS or tenant-scoped queries |

## 12. Metadata the server still learns (and what to do)

E2EE hides contents, not activity. A sync server typically sees: account email, IP addresses, device count, number of items, blob sizes, edit times and sharing graph.

| Leak | Mitigation | Cost |
|---|---|---|
| Item sizes reveal type (a 40-byte item is a password, 40 KB is a note) | Pad blobs to buckets (e.g. 256 B, 1 KiB, 4 KiB…) | Storage |
| Edit timing reveals habits | Batch uploads; nothing practical beyond that for interactive sync | UX |
| Sharing graph | Unavoidable if the server routes shares; minimise retention of membership history | Product |
| IP addresses | Store truncated prefixes in logs; short retention | Some abuse-handling loss |
| Item counts | Usually accept and document | — |

Say plainly in the privacy policy which of these the server sees ([[Selling a Security App]]).

## What great looks like (E2EE sync server)

- [ ] The server stores only ciphertext, wrapped keys and minimal metadata; nothing it holds derives a decryption key.
- [ ] Login does not let a malicious server weaken KDF parameters (client floors) or enumerate accounts (fake pre-login).
- [ ] Every item is AEAD-bound to its vault, item, revision and key id; clients refuse downgrades and backwards `seq`.
- [ ] Writes use optimistic concurrency with 409 + client merge; nothing is merged server-side.
- [ ] Membership is checked in every handler and enforced again by RLS or tenant-scoped queries.
- [ ] New devices get keys only via password (+ Secret Key) or an un-grindable approval (QR or commit-then-reveal SAS).
- [ ] Refresh tokens hashed and rotated; device codes 8 digits, few tries, short expiry; no vault download before approval.
- [ ] Audit log is hash-chained, visible to the user and free of secrets.
- [ ] A "malicious server" review was done against the ETH Zurich attack classes.

## Common AI mistakes in sync designs

| Mistake | Fix |
|---|---|
| "Encrypt on the server with a key in env vars" described as end-to-end encryption | E2EE means only clients hold keys |
| Whole-vault blob with last-write-wins | Per-item revisions |
| Trusting the client-sent `vault_id` without a membership check | Membership join + RLS |
| 6-digit SAS or email codes with no grinding/attempt analysis | QR / commit-then-reveal; 8-digit codes with strict limits |
| Server-side search over encrypted data "with a quick index" | Index on the client; server-side search leaks plaintext |
| Using `Guid.ToByteArray()` or language-default UUID bytes in AD | One documented byte order (big-endian RFC 9562 layout) |
| Hard lockout after N failed logins | Slow down + notify; lockouts become a DoS tool |

## Pitfalls

| Pitfall | Fix |
|---|---|
| Using the same derived bytes for login and encryption | HKDF with distinct labels |
| Letting the server choose KDF parameters freely | Floors + pinning on the client |
| Server-side "merge" of items | Impossible without plaintext — and must stay so; merge on clients |
| Last-write-wins on whole vaults | Per-item revisions; whole-vault blobs lose concurrent edits |
| Trusting server-supplied public keys | Fingerprints, signed lists |
| Returning 403 for vaults the user isn't in | Return 404 so ids can't be probed |
| Logging request bodies "temporarily" | Ciphertext + item ids in logs still map user behaviour; never log bodies |
| Account recovery by email reset | Email reset can't recover keys; it can only wipe and start over, and must say so |
| 6-digit device or email codes with loose limits | 8 digits, 5 tries per code, few codes per hour, short expiry, hashed storage (worked example) |
| Handing out the encrypted vault before a device is fully approved | Download only after password/Secret Key or SAS approval |
| `Guid.ToByteArray()` in AD | Mixed-endian; use `TryWriteBytes(bigEndian: true)` so every client builds the same AD |
| Hard account lockouts after N failures | Attackers can lock everyone out; slow down and notify instead |

## FAQ

**Do I need a server at all?**
No for v1: the cloud-folder file sync in [[Encrypted Vault Build Walkthrough - Vault v1 Spec]] is zero-knowledge and free to run. Build a server when you need fast multi-device sync, sharing or a subscription.

**Which login protocol should a small team start with?**
The derived auth key with client-side KDF floors; it's simple and auditors know it. Move to OPAQUE (RFC 9807) once a maintained library fits your stack.

**Can the server merge conflicting edits?**
No: it only sees ciphertext. It returns 409 with the current row and the client runs the v1 three-way merge.

**What stops a malicious server from serving an old copy of an item?**
`rev` is in the AD and clients remember the highest `rev` and `seq` they've seen. A brand-new device can't detect it, which is why signed checkpoints are listed in 4.5.

**How should a new phone get the keys?**
Either the password (plus Secret Key) path, or approval from an existing device with a SAS comparison. Never let an email code alone release the vault; see the Dashlane lesson in the worked example.

**Where do I store refresh tokens?**
Server side, only their SHA-256 hash, bound to the device and rotated on every use; reuse revokes the token family.

**What must the audit log never contain?**
Secrets, item titles, URLs or request bodies. Ids, event names, device ids and truncated IP prefixes only.

**Does adding a server change my GDPR position?**
Yes: you now process account emails, IPs and device data. Update the privacy policy and retention rules ([[GDPR and Data Protection for Small Apps]], [[Selling a Security App]]).

**Is a 6-digit SAS enough for device approval?**
Not by itself. A server relaying the keys can grind a substitute key to match 20 bits in seconds. Scan a QR code, use commit-then-reveal, or show about 100 bits (correction in section 6, 2026-12-01).

**Does row-level security replace membership checks in code?**
No. Keep both: the handler check gives clear errors, RLS catches the handler you forgot (worked example 2).

**What does the server still learn with E2EE?**
Account email, IPs, item counts, sizes and timing, and the sharing graph. Pad sizes if that matters and document the rest (section 12).

## Unverified / changes fast

- PostgreSQL RLS `force row level security` behaviour with your hosting role; Supabase `auth.uid()` details.

- `Guid.TryWriteBytes(Span<byte>, bool bigEndian, out int)` (.NET 8+) and Dapper tuple mapping in the worked example: check before use.
- Bitwarden's exact server-side re-hash of its master password hash (algorithm and iterations): read the current Bitwarden white paper.
- 1Password's SRP group and parameters (general knowledge).
- Maintenance status of .NET SRP packages and of OPAQUE libraries (`opaque-ke`, `libopaque`, `@serenity-kit/opaque`).
- Whether RFC 9807 allows an identity KSF when the password input is already stretched.
- `System.Buffers.Text.Base64Url` method names (.NET 9) — check.

## Real-world references

- [[Postmortems - Security Breaches in Password Managers and Auth]] - Dashlane 2026-05/06 (device registration brute force, vaults downloaded), Norton 2022 (credential stuffing), LastPass 2022 (backup keys reachable from a home PC), Okta 2023 (HAR files with session tokens in support tickets).
- [[Reference Repos - Security and Password Apps]] - `bitwarden/server` (AGPL, read only), `dani-garcia/vaultwarden` and its `THREAT_MODEL.md`, `ente/ente` server (E2EE sync key hierarchy).
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] - 1Password SRP + 2SKD, Bitwarden zero-knowledge, Linear's local-first sync engine (revision/seq ideas).
- [[Standards, RFCs and Specs Every App Developer Meets]] - RFC 9807 OPAQUE context, RFC 9700 OAuth security BCP, RFC 9846 TLS 1.3.
- RFC 9807 (OPAQUE) - https://www.rfc-editor.org/rfc/rfc9807.html
- Dashlane security advisory (2026) - https://support.dashlane.com/hc/en-us/articles/36038764990866-Security-advisory-Brute-force-attack-on-Dashlane-user-accounts
- Vaultwarden threat model - https://github.com/dani-garcia/vaultwarden/blob/main/THREAT_MODEL.md

## Sources

- https://www.rfc-editor.org/rfc/rfc9807.html — OPAQUE, Informational RFC, CFRG, July 2025 (checked 2026-11-28 via search; datatracker shows publication 2025-07-24)
- https://www.rfc-editor.org/rfc/rfc5054.html — SRP for TLS (SRP-6a groups)
- https://www.rfc-editor.org/rfc/rfc2945.html — SRP authentication
- https://bitwarden.com/help/bitwarden-security-white-paper/ — derived master password hash model
- https://agilebits.github.io/security-design/ — 1Password SRP and 2SKD
- https://eprint.iacr.org/2026/058 — malicious-server attack classes (via [[Password Manager Architecture]])
- https://learn.microsoft.com/en-us/aspnet/core/performance/rate-limit — ASP.NET Core rate limiting middleware

## Related

- Added 2026-12-01: [[Self-Hosted Server Deployment for E2EE Apps]] (shipping this server for self-hosters)
- [[Password Manager Architecture]] — key hierarchy and malicious-server rules (password-manager examples, apply to any E2EE app)
- [[Encrypted Vault Build Walkthrough - Vault v1 Spec]] — v1 merge rules reused here
- [[Secure Sharing and Emergency Access]] — sealed vault keys, fingerprints
- [[Mobile and macOS Client Hardening]] — device keys on phones
- [[Hardware Key Unlock]] — security keys as a second factor for the local slot
- [[Security Audit Worked Example]] — what an auditor will check on this server
- [[ASP.NET Core Minimal API Zero to Deployed]]
- [[Offline-first and Sync]]
- [[API Security Hardening Checklist]]
- [[Auth Protocols OAuth OIDC JWT and Passkeys]]
- [[Template - Next.js SaaS App]] — a TypeScript home for worked example 2
- [[Common Roblox Exploits and How to Stop Them]] — the same concurrency rules for game saves
- [[Security Apps MOC]]
- [[End-to-End Encrypted Messaging Build Guide]] — E2EE between different people (Signal Protocol, MLS), prekey servers and encrypted attachments
