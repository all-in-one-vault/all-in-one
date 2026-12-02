---
created: 2026-11-27
updated: 2026-12-01
tags: [software, backend, storage]
source: claude-chat
cssclasses: [sec-backend]
type: guide
summary: "Where installers, update feeds, crash dumps, avatars and encrypted attachments live: Cloudflare R2 pricing, bucket layout, presigned uploads/downloads in C# and TS, multipart, CORS, CDN cache headers for update feeds, a release-publishing script, and upload security."
use-when: ["hosting installers and Velopack update feeds", "letting users upload attachments or crash dumps", "generating presigned URLs for R2/S3", "setting cache headers for downloads", "choosing between R2, S3, B2 and Azure Blob"]
stack: [cloudflare-r2, s3, csharp, dotnet, typescript, cdn]
level: intermediate
verified: 2026-11-27
---

# File Storage and CDNs

> [!summary] TL;DR
> - **Bytes in object storage, metadata in Postgres.** Clients move bytes directly with **short-lived presigned URLs**; the API only authorises and records.
> - **Cloudflare R2** (10 GB free, $0.015/GB-month, **free egress**) is the natural home for installers and update feeds. Put a **custom domain** + Cloudflare caching in front; never ship the `r2.dev` URL.
> - **Versioned file names cached forever** (`immutable`); feeds/manifests short-lived. **Upload first, swap the feed second.**
> - Separate buckets and tokens per trust level (public releases, private user data, backups). Lifecycle rules keep storage and GDPR exposure small.
> - Treat uploads as hostile: size limits on both sides, server-generated keys, `Content-Disposition: attachment`, `nosniff`, client-side encryption for private attachments (journals, password managers, medical notes).

## Use this note when
- You're publishing your first installer or update feed.
- You're adding attachments to a notes, journal or recipe app, avatars, or opt-in crash dump uploads.
- You're comparing storage providers by egress cost.
- Wrong note? Update mechanics (Velopack feeds, deltas, signing): [[Auto-Update Options]] and [[Secure Auto-Update and Supply-Chain Safety]]. Backups to object storage: [[Backups and Disaster Recovery]]. Crash dump handling on the client: [[Bug Triage Repro and Crash Dumps]].

## Why object storage, not your server's disk

| Server disk / DB blobs | Object storage (R2, S3, B2…) |
|---|---|
| Lost when the container or VPS is rebuilt (Render's free tier wipes the filesystem on every restart) | Durable, replicated by the provider |
| Ties you to one instance | Any instance or function can read and write |
| Bandwidth goes through your API | Clients download straight from storage or a CDN |
| Backups are your job | Versioning and lifecycle rules built in |
| DB bloats; dumps get slow | DB stays small; only metadata rows |

Keep **metadata in Postgres** (owner, size, content type, hash, object key, status) and **bytes in object storage**.

Not run — check before use.
```sql
create table uploads (
  id uuid primary key default uuidv7(),
  user_id uuid not null references users(id) on delete cascade,
  kind text not null check (kind in ('attachment','crash_dump','avatar')),
  object_key text not null unique,            -- server-generated: users/{userId}/attachments/{id}
  declared_size bigint not null check (declared_size between 1 and 104857600),   -- 100 MB cap
  sha256 text,                                -- hex, client-declared, verified where possible
  content_type text not null,
  status text not null default 'pending' check (status in ('pending','complete','deleted')),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
create index uploads_user_idx on uploads (user_id, created_at desc) where status = 'complete';
create index uploads_pending_idx on uploads (created_at) where status = 'pending';   -- orphan cleanup job
```

## Cloudflare R2 in numbers (checked Nov 2026)

| Item | Free each month | Beyond free |
|---|---|---|
| Standard storage | 10 GB-month | $0.015 / GB-month |
| Class A ops (writes, lists) | 1 M | $4.50 / M |
| Class B ops (reads) | 10 M | $0.36 / M |
| **Egress to the internet** | **Free** | **Free** |
| Infrequent Access storage | Not in the free tier | $0.01 / GB-month, Class A $9.00 / M, plus retrieval fees |

Deletes are free operations. Free usage is applied whatever your total, and a bucket stays accessible above the free tier (you're billed instead). Free egress is the reason R2 suits **installers and update packages**: on clouds that bill egress, a popular release can cost more in bandwidth than everything else.

**Worked cost example.** A 120 MB installer downloaded 20,000 times a month = 2.4 TB egress. On R2: storage of ~20 releases (2.4 GB) is inside the free 10 GB; 20,000 reads are well inside 10 M Class B → **$0**. On a cloud charging ~$0.05–0.09/GB egress, the same month would be roughly $120–215 (*illustrative; check your provider's egress rates*).

### Other S3-compatible stores

| Provider | Model | Watch for |
|---|---|---|
| **Cloudflare R2** | S3 API + Workers binding, free egress | Class A/B op pricing; some S3 features missing (check docs) |
| **Backblaze B2** | S3 API, cheap storage, free egress via partner CDNs (e.g. Cloudflare Bandwidth Alliance) | Egress rules and minimums (*not verified here*) |
| **AWS S3** | The reference implementation | Egress and request costs |
| **Azure Blob Storage** | Own API (SAS tokens), not S3 | Egress; fine if you're all-in on Azure |
| **Wasabi** | Flat storage price | Minimum storage duration and egress fair-use rules (*not verified*) |
| **Hetzner Object Storage** | S3 API in EU regions | Pricing and feature set (*not verified*) |

Compare storage, egress and minimum-retention rules yourself before committing.

## Bucket layout

```
myapp-public/                         (custom domain: dl.example.com, cached by Cloudflare)
  releases/myapp/2.3.1/MyApp-win-Setup.exe
  releases/myapp/2.3.1/MyApp-2.3.1-full.nupkg
  releases/myapp/stable/RELEASES      (update feed: short cache TTL)
  releases/myapp/stable/releases.win.json
myapp-private/                        (no public access: presigned URLs only)
  users/{userId}/attachments/{uuid}   (encrypted blobs, e.g. from an end-to-end encrypted journal)
  users/{userId}/avatar/{uuid}.webp
  crash-dumps/{yyyy}/{mm}/{uuid}.dmp
myapp-backups/                        (separate credentials, versioning/lifecycle on)
  pg/2026-11-27T03-00Z.dump.age
```

- **Separate buckets per trust level.** Public downloads, private user data and backups each get their own API tokens.
- Object keys you generate (UUIDs). Never use user-supplied file names as keys. Keep the original name in Postgres for `Content-Disposition`.
- Prefix by user (`users/{userId}/…`) so erasure is one prefix delete (see [[GDPR and Data Protection for Small Apps]]).

## Presigned URLs: clients upload and download directly

```mermaid
sequenceDiagram
    participant App as Desktop app
    participant API as Your API
    participant R2 as R2 bucket
    App->>API: POST /v1/me/uploads {size, sha256, contentType}
    API->>API: check auth, quota, size limit; create row (pending)
    API-->>App: {uploadUrl (PUT, 10 min), objectKey}
    App->>R2: PUT bytes to uploadUrl
    App->>API: POST /v1/me/uploads/{id}/complete
    API->>R2: HEAD objectKey (size matches?)
    API->>API: mark row complete
```

### C# (AWS SDK for .NET against R2)

Not run — check before use.
```csharp
// dotnet add package AWSSDK.S3
using Amazon.S3;
using Amazon.S3.Model;

var s3 = new AmazonS3Client(
    builder.Configuration["R2:AccessKeyId"],
    builder.Configuration["R2:SecretAccessKey"],
    new AmazonS3Config
    {
        ServiceURL = $"https://{builder.Configuration["R2:AccountId"]}.r2.cloudflarestorage.com",
        ForcePathStyle = true,
        // Newer AWS SDK versions add checksums by default; R2's docs recommend relaxing this.
        // Property names below are from recent SDK versions: verify against Cloudflare's R2 + AWS .NET SDK page.
        RequestChecksumCalculation = RequestChecksumCalculation.WHEN_REQUIRED,
        ResponseChecksumValidation = ResponseChecksumValidation.WHEN_REQUIRED,
    });

string CreateUploadUrl(string key, string contentType) =>
    s3.GetPreSignedURL(new GetPreSignedUrlRequest
    {
        BucketName = "myapp-private",
        Key = key,
        Verb = HttpVerb.PUT,
        ContentType = contentType,                 // the client must send the same Content-Type
        Expires = DateTime.UtcNow.AddMinutes(10),
    });

string CreateDownloadUrl(string key, string fileName) =>
    s3.GetPreSignedURL(new GetPreSignedUrlRequest
    {
        BucketName = "myapp-private",
        Key = key,
        Verb = HttpVerb.GET,
        Expires = DateTime.UtcNow.AddMinutes(5),
        ResponseHeaderOverrides = { ContentDisposition = $"attachment; filename=\"{fileName}\"" },
    });

async Task<bool> UploadLooksRightAsync(string key, long expectedSize)
{
    var meta = await s3.GetObjectMetadataAsync("myapp-private", key);
    return meta.ContentLength == expectedSize;
}
```

Newer AWS SDK versions changed default checksum behaviour, and some S3-compatible stores needed extra settings as a result. If uploads fail with checksum or signature errors, read **Cloudflare's R2 docs page for the AWS .NET SDK** and apply the settings it lists (*not verified in this pass*). For server-side `PutObjectAsync` to R2, `DisablePayloadSigning = true` on the request is also commonly needed (*verify*).

### The endpoints around it

Not run — check before use.
```csharp
public sealed record CreateUploadRequest(
    [property: Required, RegularExpression("^(attachment|crash_dump|avatar)$")] string Kind,
    [property: Range(1, 104_857_600)] long Size,
    [property: Required, RegularExpression("^[a-f0-9]{64}$")] string Sha256,
    [property: Required, RegularExpression("^(application/octet-stream|image/webp|image/png)$")] string ContentType);

me.MapPost("/uploads", async (CreateUploadRequest req, ClaimsPrincipal user, AppDb db, UploadUrls urls, CancellationToken ct) =>
{
    var userId = await db.Users.Where(u => u.OidcSub == user.FindFirstValue("sub")).Select(u => u.Id).SingleAsync(ct);
    var used = await db.Uploads.Where(u => u.UserId == userId && u.Status == "complete").SumAsync(u => u.DeclaredSize, ct);
    if (used + req.Size > 1_073_741_824) return Results.Problem(title: "Storage quota exceeded", statusCode: 409);   // 1 GB per user

    var id = Guid.CreateVersion7();
    var key = $"users/{userId}/{req.Kind}s/{id}";
    db.Uploads.Add(new Upload { Id = id, UserId = userId, Kind = req.Kind, ObjectKey = key, DeclaredSize = req.Size,
                                Sha256 = req.Sha256, ContentType = req.ContentType });
    await db.SaveChangesAsync(ct);
    return Results.Ok(new { id, uploadUrl = urls.CreateUploadUrl(key, req.ContentType), expiresInSeconds = 600 });
});

me.MapPost("/uploads/{id:guid}/complete", async (Guid id, ClaimsPrincipal user, AppDb db, UploadUrls urls, CancellationToken ct) =>
{
    var sub = user.FindFirstValue("sub")!;
    var up = await db.Uploads.SingleOrDefaultAsync(u => u.Id == id && u.Status == "pending" && u.User.OidcSub == sub, ct);
    if (up is null) return Results.NotFound();
    if (!await urls.UploadLooksRightAsync(up.ObjectKey, up.DeclaredSize))
    {
        await urls.DeleteAsync(up.ObjectKey);                       // oversize or truncated: remove it
        return Results.Problem(title: "Upload size mismatch", statusCode: 422);
    }
    up.Status = "complete"; up.CompletedAt = DateTimeOffset.UtcNow;
    await db.SaveChangesAsync(ct);
    return Results.NoContent();
});
```

A daily job deletes `pending` rows older than a day and their objects (see [[Background Jobs and Queues]]).

### TypeScript (AWS SDK v3)

Not run — check before use.
```ts
import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const s3 = new S3Client({
  region: "auto",
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: { accessKeyId: process.env.R2_KEY!, secretAccessKey: process.env.R2_SECRET! },
});

export const uploadUrl = (key: string, contentType: string) =>
  getSignedUrl(s3, new PutObjectCommand({ Bucket: "myapp-private", Key: key, ContentType: contentType }), { expiresIn: 600 });

export const downloadUrl = (key: string, fileName: string) =>
  getSignedUrl(s3, new GetObjectCommand({
    Bucket: "myapp-private", Key: key,
    ResponseContentDisposition: `attachment; filename="${fileName.replace(/"/g, "")}"`,
  }), { expiresIn: 300 });
```

### Cloudflare Workers: R2 binding instead of keys

Not run — check before use.
```ts
// wrangler.toml: [[r2_buckets]] binding = "RELEASES", bucket_name = "myapp-public"
export default {
  async fetch(req: Request, env: { RELEASES: R2Bucket }): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname === "/download/latest") {
      const feed = await env.RELEASES.get("releases/myapp/stable/latest.txt");   // contains "2.3.1"
      const v = (await feed?.text())?.trim();
      if (!v) return new Response("Not found", { status: 404 });
      return Response.redirect(`https://dl.example.com/releases/myapp/${v}/MyApp-win-Setup.exe`, 302);
    }
    return new Response("Not found", { status: 404 });
  },
};
```

On Cloudflare Workers, use an **R2 binding** (`env.BUCKET.put/get`) instead of the S3 API. There are no keys to manage.

### Large files: multipart uploads
Single PUTs are fine to about 100 MB on flaky home connections; beyond that use **multipart**: the API calls `CreateMultipartUpload`, presigns `UploadPart` URLs (5 MB+ parts, except the last), the client uploads parts in parallel and retries failed parts, then the API calls `CompleteMultipartUpload`. The AWS SDK's `TransferUtility` (.NET) or `@aws-sdk/lib-storage` (TS) handle this when the client holds credentials (only for your own CI publishing, never in shipped apps).

### Browser uploads need bucket CORS
Desktop apps don't need CORS. A web dashboard uploading directly to R2 does:

```json
[
  {
    "AllowedOrigins": ["https://app.example.com"],
    "AllowedMethods": ["PUT", "GET"],
    "AllowedHeaders": ["content-type"],
    "MaxAgeSeconds": 3600
  }
]
```

## CDN caching for downloads and updates

| Object | `Cache-Control` | Why |
|---|---|---|
| Versioned installer/package (`MyApp-2.3.1-full.nupkg`) | `public, max-age=31536000, immutable` | The name changes per version, so it can be cached forever |
| Update feed/manifest (`RELEASES`, `releases.win.json`) | `public, max-age=60` (or `no-cache` + ETag) | Must change quickly when you ship or pull a release |
| "Latest" redirect (`/download/latest`) | `no-store` on the redirect | Points to the current versioned file |
| Private presigned objects | Not cacheable at the CDN | Per-user |

- Serve public files through a **custom domain on the bucket** (Cloudflare caches it). Avoid the provider's development URL in production; R2's `r2.dev` URL is meant for testing and is rate limited.
- **Publishing order:** upload the new versioned files first, **then** swap the feed. Pulling a bad release means restoring the previous feed, never deleting files clients may be downloading.
- Publish **SHA-256 hashes** of installers on your download page. They help with antivirus false-positive reports (see [[Code Signing and SmartScreen]] and [[Antivirus False Positives]]).
- Purge the feed URL from the CDN cache after swapping it if you used a long TTL.

### Release publishing script (CI)

Not run — check before use.
```bash
#!/usr/bin/env bash
# publish-release.sh <version>  — run in CI after signing; rclone remote "r2" configured from secrets
set -euo pipefail
V="$1"; SRC="./Releases"; DEST="r2:myapp-public/releases/myapp"

# 1. Versioned, immutable files first
rclone copy "$SRC" "$DEST/$V" --include "*.exe" --include "*.nupkg" --include "*.zip" \
  --header-upload "Cache-Control: public, max-age=31536000, immutable" --checksum

# 2. Hashes for the download page
( cd "$SRC" && sha256sum *.exe > SHA256SUMS.txt )
rclone copyto "$SRC/SHA256SUMS.txt" "$DEST/$V/SHA256SUMS.txt" --header-upload "Cache-Control: public, max-age=31536000, immutable"

# 3. Only then swap the feed (short TTL)
rclone copy "$SRC" "$DEST/stable" --include "RELEASES" --include "releases.*.json" \
  --header-upload "Cache-Control: public, max-age=60"
echo "$V" | rclone rcat "$DEST/stable/latest.txt" --header-upload "Cache-Control: no-cache"

# 4. Optional: purge the feed URLs at Cloudflare (API token with cache purge scope only)
# curl -fsS -X POST "https://api.cloudflare.com/client/v4/zones/$CF_ZONE/purge_cache" \
#   -H "Authorization: Bearer $CF_PURGE_TOKEN" -H "Content-Type: application/json" \
#   --data '{"files":["https://dl.example.com/releases/myapp/stable/RELEASES"]}'
```

Velopack's own CLI can upload to S3-compatible storage too; check `vpk upload` options in its docs ([[Auto-Update Options]]).

## Azure Blob alternative (SAS)

Not run — check before use.
```csharp
// dotnet add package Azure.Storage.Blobs
var container = new BlobContainerClient(connectionString, "private");
var blob = container.GetBlobClient($"users/{userId}/attachments/{id}");
Uri uploadUri = blob.GenerateSasUri(Azure.Storage.Sas.BlobSasPermissions.Create | Azure.Storage.Sas.BlobSasPermissions.Write,
                                    DateTimeOffset.UtcNow.AddMinutes(10));
// Client PUTs with header x-ms-blob-type: BlockBlob
```

Prefer user-delegation SAS (Entra ID) over account-key SAS in production (*Azure guidance*).

## Security checklist for uploads

- [ ] Enforce a **max size**, both in the presign request (your API checks the declared size) and after upload (`HEAD` check). Delete oversize objects.
- [ ] Never trust the client's `Content-Type` for anything you'll render. Serve user files with `Content-Disposition: attachment` and `X-Content-Type-Options: nosniff`.
- [ ] Generate object keys server-side. Authorise every download against the owner row in Postgres. A guessable key plus a public bucket is a breach (OWASP API1, see [[API Security Hardening Checklist]]).
- [ ] Short presign lifetimes (minutes). Presigned URLs are bearer tokens, so don't log them.
- [ ] **Lifecycle rules:** abort incomplete multipart uploads after a day. Expire crash dumps after N days (data minimisation).
- [ ] Least-privilege API tokens: the app's token can't touch the backup bucket, and the backup job's token can write but not delete (or use object lock/versioning; R2 offers bucket lock rules — *check current R2 docs*).
- [ ] Encrypt sensitive user files **client-side** (private journal, password-vault or health attachments). The server stores ciphertext only.
- [ ] Crash dumps can contain memory with secrets. Make uploads opt-in, store them privately and delete them on a schedule.
- [ ] Images you display: re-encode server-side (strip metadata, cap dimensions) or serve via an image service; never serve user SVGs inline.
- [ ] Per-user storage quota and per-user upload rate limit (OWASP API4).
- [ ] If you accept files other users will download (shared profiles), scan or restrict types; executables never.

## Decision guide

| If… | Then… |
|---|---|
| Installers, packages, update feeds | R2 public bucket + custom domain + Cloudflare |
| User-private files | R2 private bucket + presigned URLs + Postgres metadata |
| Private attachments (journal, password vault, health records) | Client-side encryption, then as above |
| Files > 100 MB from users | Multipart presigned uploads |
| Code on Workers | R2 binding |
| All-in on Azure | Blob Storage + SAS |
| Backups | Separate bucket and account/token, write-only, lifecycle |

## Worked example

**Goal:** an example private-journal desktop app (the same pattern fits any app with private attachments) lets a user attach a 4 MB scanned document to a journal entry. The server must never see the plaintext, uploads must be resumable-enough on home Wi-Fi, and account deletion must remove every byte.

**Step 1 — encrypt on the client (WPF, .NET 10).** Use a random per-file key, wrap it with the user's master key, and hash the *ciphertext* (that's what the server can check).

Not run — check before use.
```csharp
using System.Security.Cryptography;

public sealed record EncryptedFile(byte[] Ciphertext, byte[] Nonce, byte[] Tag, byte[] WrappedFileKey, string Sha256Hex);

public static EncryptedFile EncryptAttachment(ReadOnlySpan<byte> plaintext, AesGcm masterKeyWrapper)
{
    var fileKey = RandomNumberGenerator.GetBytes(32);
    var nonce = RandomNumberGenerator.GetBytes(12);
    var tag = new byte[16];
    var cipher = new byte[plaintext.Length];
    using (var aes = new AesGcm(fileKey, tagSizeInBytes: 16))
        aes.Encrypt(nonce, plaintext, cipher, tag);

    // Wrap the file key with the master key (also AES-GCM); store nonce+tag alongside in the journal entry
    var wrapNonce = RandomNumberGenerator.GetBytes(12);
    var wrapped = new byte[32]; var wrapTag = new byte[16];
    masterKeyWrapper.Encrypt(wrapNonce, fileKey, wrapped, wrapTag);
    CryptographicOperations.ZeroMemory(fileKey);

    var hash = Convert.ToHexStringLower(SHA256.HashData(cipher));
    return new EncryptedFile(cipher, nonce, tag, [.. wrapNonce, .. wrapped, .. wrapTag], hash);
}
```

**Step 2 — ask the API for an upload slot.** The request contains size, ciphertext hash and `application/octet-stream`; the API checks quota and returns a 10-minute presigned PUT (endpoint shown earlier).

**Step 3 — PUT the bytes with retries, then complete.**

Not run — check before use.
```csharp
public async Task<Guid> UploadAsync(EncryptedFile f, CancellationToken ct)
{
    var slot = await api.PostAsJsonAsync("/v1/me/uploads",
        new { kind = "attachment", size = f.Ciphertext.LongLength, sha256 = f.Sha256Hex, contentType = "application/octet-stream" }, ct);
    slot.EnsureSuccessStatusCode();
    var s = (await slot.Content.ReadFromJsonAsync<UploadSlot>(ct))!;

    for (var attempt = 1; ; attempt++)
    {
        using var put = new HttpRequestMessage(HttpMethod.Put, s.UploadUrl) { Content = new ByteArrayContent(f.Ciphertext) };
        put.Content.Headers.ContentType = new("application/octet-stream");     // must match what was signed
        using var resp = await rawHttp.SendAsync(put, ct);                        // plain HttpClient: no auth header to R2
        if (resp.IsSuccessStatusCode) break;
        if (attempt == 4 || (int)resp.StatusCode == 403) throw new IOException($"Upload failed: {(int)resp.StatusCode}");  // 403 = URL expired, ask for a new slot
        await Task.Delay(TimeSpan.FromSeconds(Math.Pow(2, attempt)) + TimeSpan.FromMilliseconds(Random.Shared.Next(500)), ct);
    }
    (await api.PostAsync($"/v1/me/uploads/{s.Id}/complete", null, ct)).EnsureSuccessStatusCode();
    return s.Id;
}
public sealed record UploadSlot(Guid Id, string UploadUrl, int ExpiresInSeconds);
```

**Step 4 — download:** the API authorises against the `uploads` row and returns a 5-minute presigned GET; the client downloads, checks the SHA-256 of the ciphertext, then decrypts with the unwrapped file key. A tampered or truncated blob fails the AES-GCM tag check.

**Step 5 — lifecycle rules (R2 dashboard or Wrangler).** Abort incomplete multipart uploads after 1 day; expire `crash-dumps/` after 30 days.

Not run — check before use.
```bash
npx wrangler r2 bucket lifecycle add myapp-private abort-mpu --abort-multipart-days 1
npx wrangler r2 bucket lifecycle add myapp-private dumps-30d --prefix crash-dumps/ --expire-days 30
# check current wrangler flag names: npx wrangler r2 bucket lifecycle add --help
```

**Step 6 — erasure job.** On account deletion, delete the prefix, then the rows.

Not run — check before use.
```csharp
public async Task DeleteUserFilesAsync(Guid userId, CancellationToken ct)
{
    string? token = null;
    do
    {
        var page = await s3.ListObjectsV2Async(new ListObjectsV2Request
            { BucketName = "myapp-private", Prefix = $"users/{userId}/", ContinuationToken = token }, ct);
        if (page.S3Objects is { Count: > 0 })
            await s3.DeleteObjectsAsync(new DeleteObjectsRequest
            {
                BucketName = "myapp-private",
                Objects = page.S3Objects.Select(o => new KeyVersion { Key = o.Key }).ToList()   // up to 1,000 per call
            }, ct);
        token = page.IsTruncated == true ? page.NextContinuationToken : null;
    } while (token is not null);
    await db.Uploads.Where(u => u.UserId == userId).ExecuteDeleteAsync(ct);
}
```

Backups still hold old ciphertext until they age out; say so in the privacy notice ("deleted from backups within 35 days"). See [[GDPR and Data Protection for Small Apps]].

**Cost check:** 2,000 users × 50 MB average = 100 GB → (100 − 10 free) × $0.015 ≈ **$1.35/month** on R2 Standard, plus pennies for operations.

## Pitfalls
- **Proxying downloads through the API.** CPU, bandwidth and timeouts. Fix: presigned URLs or the public custom domain.
- **Using user file names as keys** (path tricks, collisions, PII in URLs). Fix: UUID keys.
- **Swapping the feed before files finish uploading** → clients get 404s mid-update. Fix: upload, verify, then swap.
- **Long TTL on the feed** → nobody sees the new release for hours. Fix: 60 s or `no-cache` + ETag.
- **`r2.dev` in production.** Fix: custom domain.
- **Logging presigned URLs.** Fix: log the object key only.
- **No orphan cleanup** → pending uploads pile up. Fix: daily job.
- **AWS SDK checksum errors against R2** after an SDK upgrade. Fix: the R2 docs' SDK settings.

## Quick reference

| Task | How |
|---|---|
| Presign PUT (.NET) | `s3.GetPreSignedURL(new GetPreSignedUrlRequest { Verb = HttpVerb.PUT, ... })` |
| Presign GET (TS) | `getSignedUrl(s3, new GetObjectCommand(...), { expiresIn })` |
| Check size | `GetObjectMetadataAsync` / `HeadObjectCommand` |
| Upload with headers (CLI) | `rclone copy ... --header-upload "Cache-Control: ..."` |
| Workers access | `env.BUCKET.get(key)` / `put(key, body)` |
| Immutable header | `public, max-age=31536000, immutable` |

## FAQ

**What will hosting installers cost?** On R2, usually nothing: storage of 20 releases fits in the free 10 GB and egress is free. Even 100 GB of releases is about $1.35/month.

**Can I host the Velopack feed on GitHub Releases instead?** Yes, and many open-source apps do. For a paid closed-source product, your own domain on R2 gives you control over URLs, caching and pulling a release. See [[Auto-Update Options]].

**Should crash dumps go to R2 or to an error service?** Small managed exceptions go to Sentry or your telemetry endpoint. Full `.dmp` files are big and may hold secrets in memory, so put them in a private bucket, opt-in only, deleted after 30 days. See [[Observability Logs Metrics Traces and Uptime]].

**Is R2 data in the EU?** R2 has location hints and an EU jurisdiction option for buckets (**unverified** current naming). For UK GDPR, a US provider is fine with the UK's data bridge or standard contract clauses; list Cloudflare as a processor.

**How do I back up the private bucket?** Turn on versioning or bucket lock where available, and copy to a second provider (Backblaze B2 or Hetzner Object Storage) nightly with `rclone sync --backup-dir`. See [[Backups and Disaster Recovery]].

**Can someone hotlink my installer and run up a bill?** Not on R2 (egress is free), but heavy Class B reads do cost $0.36 per million beyond 10 million. Cloudflare's cache in front absorbs most reads.

**Do presigned URLs leak if a user shares them?** Yes, until they expire. Keep lifetimes at 5–10 minutes and never put presigned URLs in logs or emails.

**Is encrypting attachments client-side worth the complexity?** For a private journal, password manager or health app, it isn't optional: a stolen bucket must reveal nothing. For avatars, no.

## What great looks like

| Area | Acceptance check |
|---|---|
| Data split | Every object has a Postgres row (`owner_id`, `key`, `size`, `content_type`, `sha256`, `status`, `created_at`); no "orphan" bytes without a row after 24 h |
| Direct transfer | No upload or download larger than a few KB passes through the API process |
| Authorisation | A test proves user A cannot presign or fetch user B's object by changing an ID |
| Limits | Size limit enforced at presign *and* verified after upload; per-user quota; upload rate limit |
| Safe serving | User content served from a separate domain (e.g. `usercontent.example.net`) with `Content-Disposition: attachment` or a strict content-type allow-list, `nosniff`, and no cookies on that domain |
| Caching | Versioned public files are `immutable`; feeds/manifests short TTL; private files `private, no-store` |
| Lifecycle | Rules abort incomplete multipart uploads, expire temp/crash files, and the GDPR deletion job removes objects as well as rows |
| Least privilege | Separate tokens per bucket and purpose; the app token cannot delete backups |
| Recovery | Versioning or a second-provider copy exists for user data; restore of one object has been tried |
| Cost | Monthly storage, operations and egress estimated at 10× current usage |

## Python (FastAPI) presigned upload

Not run — check before use.
```python
# pip install boto3 ; R2 is S3-compatible — endpoint per account, region "auto"
import os, uuid, boto3
from botocore.config import Config
from fastapi import FastAPI, Depends, HTTPException
from pydantic import BaseModel, Field

s3 = boto3.client(
    "s3",
    endpoint_url=f"https://{os.environ['R2_ACCOUNT_ID']}.r2.cloudflarestorage.com",
    aws_access_key_id=os.environ["R2_ACCESS_KEY_ID"],
    aws_secret_access_key=os.environ["R2_SECRET_ACCESS_KEY"],
    region_name="auto",
    config=Config(signature_version="s3v4"),
)
BUCKET = "user-uploads"
ALLOWED = {"image/png", "image/jpeg", "image/webp"}
MAX_BYTES = 5 * 1024 * 1024

class UploadRequest(BaseModel):
    content_type: str
    size: int = Field(gt=0, le=MAX_BYTES)

app = FastAPI()

@app.post("/v1/uploads")
async def create_upload(req: UploadRequest, user=Depends(current_user), db=Depends(get_db)):
    if req.content_type not in ALLOWED:
        raise HTTPException(415)
    key = f"u/{user.id}/{uuid.uuid4()}"                       # server-generated key; no user file names
    await db.execute("insert into uploads (key, owner_id, size, content_type, status) values ($1,$2,$3,$4,'pending')",
                     key, user.id, req.size, req.content_type)
    url = s3.generate_presigned_url(
        "put_object",
        Params={"Bucket": BUCKET, "Key": key, "ContentType": req.content_type, "ContentLength": req.size},
        ExpiresIn=300,
    )
    return {"key": key, "url": url, "headers": {"Content-Type": req.content_type}}

@app.post("/v1/uploads/{key:path}/complete")
async def complete(key: str, user=Depends(current_user), db=Depends(get_db)):
    row = await db.fetchrow("select size from uploads where key=$1 and owner_id=$2 and status='pending'", key, user.id)
    if not row:
        raise HTTPException(404)
    head = s3.head_object(Bucket=BUCKET, Key=key)            # verify what actually arrived
    if head["ContentLength"] != row["size"]:
        s3.delete_object(Bucket=BUCKET, Key=key)
        raise HTTPException(400, "size mismatch")
    await db.execute("update uploads set status='ready' where key=$1", key)
    return {"ok": True}
```

`boto3` is synchronous; for high upload volume run it in a thread (`await asyncio.to_thread(...)`) or use `aioboto3`. Whether R2 enforces a signed `ContentLength` exactly like S3 is **unverified**; the `HEAD` check after upload is the real guard.

## Images: re-encode, resize, serve

| Option | When | Notes |
|---|---|---|
| Re-encode on upload in a job (Sharp in Node, Pillow/pyvips in Python, ImageSharp/SkiaSharp in .NET) | You control formats and sizes | Strip EXIF (GPS!), cap dimensions (e.g. 2048 px), output WebP/AVIF + JPEG fallback |
| Cloudflare Images / Image Transformations, imgproxy, Thumbor | Many sizes on demand | Signed transformation URLs so others can't burn your quota |
| Serve originals | Never for user uploads | Original files carry metadata and may be decompression bombs |

Decompression bombs: check pixel dimensions *before* decoding fully (`sharp(...).metadata()`, Pillow `Image.MAX_IMAGE_PIXELS`).

## User-generated content: legal duties (UK / EU / US)

If users can upload files other users can see, you run a user-to-user service:

| | UK | EU | US |
|---|---|---|---|
| Framework | Online Safety Act 2023: illegal-content risk assessment and duties in force since 2025; children's access duties if children are likely to use it | Digital Services Act: notice-and-action, statement of reasons, transparency (small/micro enterprises have lighter duties) | Section 230 protects hosting decisions; DMCA §512 notice-and-takedown safe harbour needs a registered designated agent |
| CSAM | Report and remove; Ofcom codes describe hash-matching expectations for some services | Report to authorities per national law | Providers must report apparent CSAM to NCMEC (18 U.S.C. §2258A) |
| Practical minimum | Report button, takedown process, terms of service, records of decisions | Same plus an EU point of contact | DMCA agent registration with the Copyright Office, takedown/counter-notice process |

This is a summary, not legal advice; size thresholds and exact duties are **unverified** for your service. For private, encrypted per-user attachments (no sharing), most of these duties shrink, but not to zero.

## Second worked example — Discord bot that keeps attachments

**Situation (example):** a Discord bot archives images posted in a "#screenshots" channel for a weekly highlights page on its website. Context: [[Discord Bot Architecture and Scaling]].

1. **Don't store Discord CDN URLs.** Discord attachment URLs are signed and expire (query parameters such as `ex`, `is`, `hm`, introduced in 2023–2024). A stored URL breaks within about a day (**unverified** exact lifetime).
2. **Mirror on receipt.** The bot's message handler enqueues `{message_id, attachment_id, url, size, content_type}`; a worker downloads within minutes, checks size (≤ 10 MB) and type, re-encodes to WebP, strips metadata and puts it in R2 at `discord/{guild_id}/{attachment_id}.webp`.
3. **Metadata row** with `guild_id`, `channel_id`, `author_id`, `message_id`, `stored_key`, `created_at`, `deleted_at`.
4. **Respect deletion.** On `MESSAGE_DELETE` / `MESSAGE_DELETE_BULK` events, mark the row deleted and delete the object in a job. When the bot is removed from a guild, schedule deletion of that guild's archive after a stated grace period (e.g. 30 days) and say so in the privacy policy. Discord's Developer Policy also restricts how long and why you keep message content (check its current wording).
5. **Serve** highlights through the custom domain with long cache headers (keys never change), and an authorisation check if the guild's page is private.
6. **Cost:** 1,000 images/day × 300 KB ≈ 9 GB/month of new storage; R2 storage beyond 10 GB free is $0.015/GB-month, so the first year costs a few dollars.

## Common AI mistakes

| Mistake | Fix |
|---|---|
| `multer`/`UploadFile` straight to the API's disk and then to S3 | Presigned direct upload for anything larger than a few KB |
| Public bucket "because the URLs are random" | Private bucket + presigned GET, or a public bucket only for genuinely public files |
| Trusting `file.mimetype` / extension | Sniff magic bytes server-side, allow-list types, re-encode images |
| Long-lived presigned URLs (days) in emails | Minutes; links in emails go to your app, which presigns on click |
| Same domain for app and user content | Separate cookieless domain for user content |
| Forgetting to delete objects when the row or account is deleted | Deletion job removes objects; lifecycle rules as backstop |
| Path built from user input (`../`) | Server-generated UUID keys only |
| Using R2 `r2.dev` dev URL in production | Custom domain with caching and WAF |

## More FAQ

**Where should a mobile app put avatars?** Presigned upload to a private bucket, then an image job writes public resized variants with versioned keys (`avatars/{user}/{version}.webp`). The profile stores the version.

**Do I need virus scanning?** If files are shared between users or downloaded by staff, yes: ClamAV in a job is the free baseline; for executables and archives, block them instead.

**S3 or R2 for a game's user-generated levels?** R2 if players download a lot (free egress); keep level files small and versioned, validate them server-side before publishing.

## Unverified / changes fast
- Discord attachment URL expiry lifetime and parameters; Discord Developer Policy data-retention wording.
- UK Online Safety Act / EU DSA thresholds for small services; DMCA agent registration fee.
- Whether R2 enforces signed `ContentLength` on presigned PUTs.
- AWS SDK for .NET checksum property names and whether `DisablePayloadSigning` is needed for R2 in your SDK version.
- R2 bucket lock / object lock capabilities and how they interact with lifecycle rules.
- B2, Wasabi, Hetzner Object Storage prices and egress rules.
- The egress cost comparison figures (illustrative).
- Wrangler `r2 bucket lifecycle` flag names and R2 EU jurisdiction naming.
- `Convert.ToHexStringLower` needs .NET 9+ (fine on .NET 10).

## Real-world references
- [[Postmortems - Supply Chain and Update Failures]] — ASUS ShadowHammer, 3CX and the Notepad++ updater hijack: why the update feed and its storage credentials need the tightest protection.
- [[Postmortems - Outages, Data Loss and Bad Deploys]] — AWS S3 us-east-1 (2017): what happens when the storage everyone depends on goes down.
- [[Architecture Case Studies - Web, Backend and SaaS]] — Cloudflare Workers isolates and edge caching.
- [[Reference Repos - Backends and APIs]] — Immich's upload and storage pipeline is a good large-file reference.
- Cloudflare R2 pricing — https://developers.cloudflare.com/r2/pricing
- R2 with the AWS SDK for .NET — https://developers.cloudflare.com/r2/examples/aws/aws-sdk-net/
- RFC 9111 HTTP caching — https://www.rfc-editor.org/rfc/rfc9111

## Sources
- https://developers.cloudflare.com/r2/pricing — R2 pricing (checked 2026-11)
- https://www.cloudflare.com/en-gb/developer-platform/products/r2/ — R2 product page (earlier pass)
- https://upstash.com/kb/cloudflare-r2-pricing-in-2026-storage-operations-and-real-monthly-bills — R2 bills in 2026 (earlier pass)
- https://render.com/docs/free — Render free tier filesystem behaviour (checked 2026-11)
- https://developers.cloudflare.com/r2/examples/aws/aws-sdk-net/ — R2 with the AWS .NET SDK (not re-read this pass; verify settings)

## Related
- [[CSV Import, Export and Bulk Data Operations]] (added 2026-12-01)
- [[Discord Bot Architecture and Scaling]] · [[GDPR and Data Protection for Small Apps]] · [[Background Jobs and Queues]]
- [[Backend & Data MOC]] · [[Auto-Update Options]] · [[Secure Auto-Update and Supply-Chain Safety]]
- [[Backups and Disaster Recovery]] · [[API Security Hardening Checklist]] · [[GDPR and Data Protection for Small Apps]]
- [[Code Signing and SmartScreen]] · [[Antivirus False Positives]] · [[Packaging and Installers]]
- [[Background Jobs and Queues]] · [[Bug Triage Repro and Crash Dumps]]
