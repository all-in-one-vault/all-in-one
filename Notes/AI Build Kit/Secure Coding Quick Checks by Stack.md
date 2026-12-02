---
created: 2026-11-28
updated: 2026-12-01
verified: 2026-11-28
tags: [build-kit, security, secure-coding, checklist]
source: claude-chat
cssclasses: [sec-buildkit]
type: checklist
summary: "Short secure-coding checklists with the correct code pattern for .NET desktop, ASP.NET Core, Node/Next.js, browser extensions and Roblox: input validation, secrets, crypto, auth, injection, path traversal, deserialisation, dependencies and update-channel safety."
use-when: ["about to write or review code that takes outside input", "an AI assistant is generating a feature and needs the safe default pattern", "doing a pre-release security pass on a small app", "deciding where a secret or key should live", "checking a Roblox remote or a browser-extension message handler"]
stack: [csharp, dotnet, wpf, aspnetcore, typescript, nodejs, nextjs, browser-extension, luau, roblox]
level: intermediate
---

# Secure Coding Quick Checks by Stack

The condensed, do-this-not-that version of the vault's security notes. One section per stack. Each has a short checklist and the code pattern to copy. Deep reasons and threat models live in the linked notes.

> [!summary] TL;DR
> - **All input is hostile** until it is parsed into a typed value with limits: length, range, allowed characters, allowed enum values. Validate on the side you trust (server, background worker, Roblox server).
> - **No secrets in the client.** Not in WPF binaries, not in `NEXT_PUBLIC_` vars, not in extension bundles, not in `ReplicatedStorage`. Keys live on a server, in a secret store or in OS-protected storage (DPAPI / Credential Manager).
> - **Use the platform's crypto, never your own.** .NET: `AesGcm`, `Rfc2898DeriveBytes.Pbkdf2` or Argon2id via a vetted library, `RandomNumberGenerator`, `CryptographicOperations.FixedTimeEquals`. Node: `node:crypto` (`scrypt`, `randomBytes`, `timingSafeEqual`).
> - **Injection is solved by parameters, not escaping.** SQL parameters, `ProcessStartInfo.ArgumentList` / `execFile`, `textContent` instead of `innerHTML`.
> - **Paths from users get canonicalised and checked against a base folder.** Deserialisers never pick types from the payload.
> - **The update channel is the biggest attack path you own.** Signed binaries plus a signed manifest checked before install. See [[Secure Auto-Update and Supply-Chain Safety]].

## Use this note when

- You are writing a feature that touches files, network, processes, databases, crypto, auth or user text.
- An AI assistant is about to generate code and you want it to start from the safe pattern.
- You want a 20-minute pass before release.

Read something else when:
- You are building an app that stores secrets (password vault, 2FA authenticator, file encryptor): [[Security Code Review Checklist - Apps That Hold Secrets]] and [[Crypto Libraries - Don't Roll Your Own]].
- You are hardening a public API end to end: [[API Security Hardening Checklist]].
- You need web headers, CSP and the OWASP list: [[Web Security - OWASP Top 10 2025, CSP and Headers]].
- You need the threat model first: [[Security Mistakes, Incidents and Threat Model]].

## The universal ten (every stack)

- [ ] **Validate at the trust boundary.** Parse into a typed object with limits. Reject, don't "clean".
- [ ] **Allow-lists beat block-lists.** Allowed file extensions, allowed hosts, allowed commands.
- [ ] **Secrets never ship in a client artefact.** Anything in a binary, bundle or place file can be read.
- [ ] **Least privilege.** Per-user install, narrow OAuth scopes, narrow extension permissions, `permissions: {}` in CI.
- [ ] **Fail closed.** If a signature, token or licence check throws, the answer is "no".
- [ ] **No secrets or personal data in logs.** Redact tokens, licence keys, emails, file paths with usernames.
- [ ] **Errors to users are generic, errors to logs are detailed.** No stack traces in HTTP responses or toasts.
- [ ] **Time-limited, revocable credentials.** Short-lived tokens, refresh with rotation.
- [ ] **Dependencies are code you run.** Lockfiles, audits, small dependency list. See [[Dependency and Supply-Chain Hygiene]].
- [ ] **Updates are signed and verified before they run.** See [[Secure Auto-Update and Supply-Chain Safety]].

## Decision guide

| You need to... | Do this | Not this |
|---|---|---|
| Store a user secret on Windows | DPAPI (`ProtectedData`, `CurrentUser`) or Windows Credential Manager | Plain JSON, registry, "obfuscated" string |
| Hash a password for login | Argon2id (vetted lib) or PBKDF2-SHA256 with 600k+ iterations | SHA-256 once, MD5, your own loop |
| Encrypt data at rest with a key you have | AES-256-GCM (`AesGcm`) with a random 12-byte nonce per message | AES-CBC without MAC, ECB, reused nonce |
| Compare tokens/MACs | `CryptographicOperations.FixedTimeEquals` / `crypto.timingSafeEqual` | `==` or `SequenceEqual` |
| Random IDs, tokens, salts | `RandomNumberGenerator` / `crypto.randomBytes` / `crypto.randomUUID` | `System.Random`, `Math.random()` |
| Run an external program | `ProcessStartInfo` + `ArgumentList`, `UseShellExecute = false` / `execFile` | String-built command lines, `cmd /c`, `exec` |
| Read a JSON payload | `System.Text.Json` into a concrete record / Zod `parse` | `TypeNameHandling.All`, `BinaryFormatter`, `eval` |
| Open a user-chosen path under your data folder | `Path.GetFullPath` then check it starts with the base + separator | `Path.Combine(base, userInput)` and hope |
| Call your API from a desktop app | Per-user token from your auth server | A shared API key baked into the app |
| Trust a Roblox client value | Never. Recompute on the server | `RemoteEvent` that sets coins |

---

## 1. .NET desktop (WPF, WinUI, console, tray apps)

### Checklist

- [ ] **Input:** file imports, clipboard, command-line args, protocol-handler URLs (`myapp://...`) and IPC messages are all untrusted. Parse with size limits (reject files over N MB before reading them fully).
- [ ] **Secrets:** no API keys in the binary. .NET IL decompiles to near-source with ILSpy. If you need a key, proxy through your own server with a per-user token.
- [ ] **Local secrets:** DPAPI (`ProtectedData.Protect(..., DataProtectionScope.CurrentUser)`) for small blobs; Windows Credential Manager for tokens; for vault-style data, a key derived from the user's password. See [[Local Data Storage and Encryption]].
- [ ] **Crypto:** `AesGcm`, `Rfc2898DeriveBytes.Pbkdf2` (static), `RandomNumberGenerator.GetBytes`, `CryptographicOperations.FixedTimeEquals`, `CryptographicOperations.ZeroMemory` on key buffers.
- [ ] **Processes:** `ArgumentList`, never string concatenation; full path to the executable (avoid PATH hijacking); `UseShellExecute = false` unless opening a URL you built.
- [ ] **Opening URLs:** only `https:` (and your own scheme) after `Uri.TryCreate`. `Process.Start` with `UseShellExecute = true` on a user string can launch any file type.
- [ ] **Paths:** canonicalise and check against a base folder. Watch for zip entries with `..` (zip slip) when extracting by hand.
- [ ] **Deserialisation:** `BinaryFormatter` is gone (throws from .NET 9). Use `System.Text.Json` into concrete types. If you must use Newtonsoft, keep `TypeNameHandling.None`.
- [ ] **XML:** `DtdProcessing = DtdProcessing.Prohibit`, `XmlResolver = null` (XXE).
- [ ] **SQLite:** parameters only (`$name`), never interpolated SQL.
- [ ] **TLS:** never set `ServerCertificateCustomValidationCallback` to return `true` in shipped code. If you pin, pin the public key and have a rollover plan.
- [ ] **DLL loading:** don't load plugins from writable folders next to an admin-installed exe. Per-user install (`%LocalAppData%`) avoids privilege escalation through your updater.
- [ ] **Protocol handlers and single-instance pipes:** validate every message; a named pipe can be opened by any process for that user (set a `PipeSecurity` ACL to current user). See [[IPC and Background Workers]].
- [ ] **Elevation:** never run the whole app as admin. Put the one admin action in a small helper launched with `runas`, with a narrow command set.
- [ ] **Static analysis:** turn on .NET analyzers (`<AnalysisLevel>latest-recommended</AnalysisLevel>`) and nullable. See [[Static Analysis and Nullable Reference Types]].
- [ ] **Updates:** Authenticode + signed manifest. See [[Secure Auto-Update and Supply-Chain Safety]] and [[Code Signing and SmartScreen]].

### Correct patterns

Not run — check before use.
```csharp
using System.Security.Cryptography;
using System.Text;

public static class SecretBox
{
    // AES-256-GCM. Output layout: nonce(12) | tag(16) | ciphertext
    public static byte[] Encrypt(byte[] key, byte[] plaintext, byte[]? associatedData = null)
    {
        if (key.Length != 32) throw new ArgumentException("Key must be 32 bytes.");
        var nonce = RandomNumberGenerator.GetBytes(12);           // new nonce every call
        var tag = new byte[16];
        var cipher = new byte[plaintext.Length];
        using var aes = new AesGcm(key, tagSizeInBytes: 16);
        aes.Encrypt(nonce, plaintext, cipher, tag, associatedData);

        var output = new byte[12 + 16 + cipher.Length];
        nonce.CopyTo(output, 0);
        tag.CopyTo(output, 12);
        cipher.CopyTo(output, 28);
        return output;
    }

    public static byte[] Decrypt(byte[] key, byte[] blob, byte[]? associatedData = null)
    {
        if (blob.Length < 28) throw new CryptographicException("Blob too short.");
        var nonce = blob.AsSpan(0, 12);
        var tag = blob.AsSpan(12, 16);
        var cipher = blob.AsSpan(28);
        var plain = new byte[cipher.Length];
        using var aes = new AesGcm(key, tagSizeInBytes: 16);
        aes.Decrypt(nonce, cipher, tag, plain, associatedData); // throws if tampered
        return plain;
    }

    // Password -> key. Prefer Argon2id from a vetted library for vaults; PBKDF2 is the in-box fallback.
    public static byte[] DeriveKey(string password, byte[] salt, int iterations = 600_000) =>
        Rfc2898DeriveBytes.Pbkdf2(Encoding.UTF8.GetBytes(password), salt, iterations,
                                  HashAlgorithmName.SHA256, outputLength: 32);

    public static bool SafeEquals(ReadOnlySpan<byte> a, ReadOnlySpan<byte> b) =>
        CryptographicOperations.FixedTimeEquals(a, b);
}
```

Not run — check before use.
```csharp
using System.Security.Cryptography;

// Small secret (refresh token, settings secret) bound to the Windows user account.
// Package: System.Security.Cryptography.ProtectedData (Windows only).
public static class UserSecretStore
{
    private static readonly byte[] Entropy = "MyApp.v1.tokens"u8.ToArray(); // not a secret, just a domain separator

    public static void Save(string path, byte[] secret)
    {
        var protectedBytes = ProtectedData.Protect(secret, Entropy, DataProtectionScope.CurrentUser);
        File.WriteAllBytes(path, protectedBytes);
        CryptographicOperations.ZeroMemory(secret);
    }

    public static byte[]? Load(string path)
    {
        if (!File.Exists(path)) return null;
        try { return ProtectedData.Unprotect(File.ReadAllBytes(path), Entropy, DataProtectionScope.CurrentUser); }
        catch (CryptographicException) { return null; } // different user/machine or corrupted: fail closed
    }
}
```

Not run — check before use.
```csharp
// Path traversal guard: user-supplied relative path must stay inside baseDir.
public static string ResolveInside(string baseDir, string userPath)
{
    var baseFull = Path.GetFullPath(baseDir);
    if (!baseFull.EndsWith(Path.DirectorySeparatorChar)) baseFull += Path.DirectorySeparatorChar;

    var candidate = Path.GetFullPath(Path.Combine(baseFull, userPath));
    if (!candidate.StartsWith(baseFull, StringComparison.OrdinalIgnoreCase)) // Windows paths are case-insensitive
        throw new UnauthorizedAccessException("Path escapes the data folder.");
    return candidate;
}

// Running a tool safely: no shell, explicit exe path, arguments as a list.
public static async Task<int> RunToolAsync(string exeFullPath, string inputFile, CancellationToken ct)
{
    var psi = new System.Diagnostics.ProcessStartInfo(exeFullPath)
    {
        UseShellExecute = false,
        RedirectStandardOutput = true,
        RedirectStandardError = true,
        CreateNoWindow = true,
    };
    psi.ArgumentList.Add("--input");
    psi.ArgumentList.Add(inputFile);           // spaces, quotes and & are passed literally
    using var p = System.Diagnostics.Process.Start(psi)!;
    await p.WaitForExitAsync(ct);
    return p.ExitCode;
}

// Opening a link from content: only https, only after parsing.
public static void OpenLink(string text)
{
    if (Uri.TryCreate(text, UriKind.Absolute, out var uri) && uri.Scheme == Uri.UriSchemeHttps)
        System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(uri.AbsoluteUri) { UseShellExecute = true });
}
```

Not run — check before use.
```csharp
// Safe deserialisation of an import file: size cap, concrete type, no polymorphism from payload.
public sealed record ImportFile(int Version, List<ImportItem> Items);
public sealed record ImportItem(string Name, string Url);

public static ImportFile ReadImport(string path)
{
    var info = new FileInfo(path);
    if (info.Length > 20 * 1024 * 1024) throw new InvalidDataException("File too large.");
    using var stream = File.OpenRead(path);
    var options = new System.Text.Json.JsonSerializerOptions { MaxDepth = 32 };
    var data = System.Text.Json.JsonSerializer.Deserialize<ImportFile>(stream, options)
               ?? throw new InvalidDataException("Empty file.");
    if (data.Version is < 1 or > 3) throw new InvalidDataException("Unknown version.");
    if (data.Items.Count > 100_000) throw new InvalidDataException("Too many items.");
    return data;
}

// SQLite (Microsoft.Data.Sqlite): parameters, always.
public static void AddNote(Microsoft.Data.Sqlite.SqliteConnection db, string title)
{
    using var cmd = db.CreateCommand();
    cmd.CommandText = "INSERT INTO notes(title) VALUES ($title)";
    cmd.Parameters.AddWithValue("$title", title);
    cmd.ExecuteNonQuery();
}
```

Not run — check before use.
```csharp
// Single-instance / IPC pipe locked to the current user.
using System.IO.Pipes;
using System.Security.AccessControl;
using System.Security.Principal;

var security = new PipeSecurity();
security.AddAccessRule(new PipeAccessRule(WindowsIdentity.GetCurrent().User!,
    PipeAccessRights.ReadWrite, AccessControlType.Allow));
var server = NamedPipeServerStreamAcl.Create("MyApp-" + Environment.UserName, PipeDirection.InOut, 1,
    PipeTransmissionMode.Byte, PipeOptions.Asynchronous, 0, 0, security);
// Then: read a length-prefixed message, cap it (e.g. 64 KB), parse to an allowed command enum.
```

---

## 2. ASP.NET Core (Minimal APIs, licence servers, sync backends)

### Checklist

- [ ] **Auth on by default:** set a `FallbackPolicy` that requires an authenticated user; mark public endpoints with `AllowAnonymous()` explicitly.
- [ ] **Object-level checks (IDOR):** every query filters by the caller's user/tenant ID. `GET /devices/{id}` must check the device belongs to the caller.
- [ ] **Validation:** bind to records, validate (data annotations, FluentValidation or manual) and return `ValidationProblem`. Cap request body size (`MaxRequestBodySize`) and list lengths.
- [ ] **Injection:** EF Core LINQ, or `FromSql($"...")` (interpolated, parameterised). Never `FromSqlRaw` with concatenation.
- [ ] **Rate limiting:** `AddRateLimiter` on login, licence activation, password reset, anything that sends email.
- [ ] **Secrets:** User Secrets in dev, environment variables / Key Vault / host secret store in prod. Nothing in `appsettings.json` in git.
- [ ] **Passwords:** ASP.NET Core Identity's `PasswordHasher` (PBKDF2) or Argon2id. Never your own.
- [ ] **JWT:** validate issuer, audience, lifetime and signing key; short expiry (5–15 min); refresh tokens rotated and stored hashed.
- [ ] **Cookies:** `HttpOnly`, `Secure`, `SameSite=Lax` or `Strict`; antiforgery for cookie-auth form posts.
- [ ] **CORS:** named policy with exact origins. Never `AllowAnyOrigin()` with credentials.
- [ ] **HTTPS + HSTS** in production; `UseForwardedHeaders` configured correctly behind a proxy (only trust your proxy).
- [ ] **Errors:** `UseExceptionHandler` + `AddProblemDetails`; no developer exception page in prod.
- [ ] **Webhooks (payment providers):** verify the provider's signature header with a constant-time compare, check timestamp tolerance, make the handler idempotent.
- [ ] **SSRF:** if the server fetches user-supplied URLs, allow-list hosts and block private IP ranges.
- [ ] **Logging:** structured logs, redact `Authorization`, licence keys and emails.

Full list: [[API Security Hardening Checklist]]. Build walkthrough: [[ASP.NET Core Minimal API Zero to Deployed]]. Licence-specific: [[Licence Server and Activation Backend]].

### Correct pattern

Not run — check before use.
```csharp
using System.Security.Claims;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.RateLimiting;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddProblemDetails();
builder.Services.AddAuthentication().AddJwtBearer(); // configure Authority/Audience in config
builder.Services.AddAuthorization(o =>
{
    o.FallbackPolicy = new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build(); // deny by default
});
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    o.AddPolicy("activation", ctx => RateLimitPartition.GetFixedWindowLimiter(
        ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(1) }));
});
builder.Services.AddCors(o => o.AddPolicy("site", p =>
    p.WithOrigins("https://www.example.com").AllowAnyHeader().WithMethods("GET", "POST")));
builder.WebHost.ConfigureKestrel(k => k.Limits.MaxRequestBodySize = 1 * 1024 * 1024); // 1 MB

var app = builder.Build();
if (!app.Environment.IsDevelopment()) { app.UseExceptionHandler(); app.UseHsts(); }
app.UseHttpsRedirection();
app.UseCors("site");
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();

app.MapGet("/health", () => Results.Ok()).AllowAnonymous();

// Object-level authorisation: the query itself is scoped to the caller.
app.MapGet("/devices/{id:guid}", async (Guid id, ClaimsPrincipal user, AppDb db) =>
{
    var userId = user.FindFirstValue(ClaimTypes.NameIdentifier);
    var device = await db.Devices.FindOwnedAsync(id, userId);   // WHERE Id = @id AND OwnerId = @userId
    return device is null ? Results.NotFound() : Results.Ok(device.ToDto());
});

app.MapPost("/licence/activate", async (ActivateRequest req, LicenceService svc) =>
{
    var errors = req.Validate();
    if (errors.Count > 0) return Results.ValidationProblem(errors);
    return await svc.ActivateAsync(req) is { } token ? Results.Ok(token) : Results.Problem(statusCode: 403);
}).AllowAnonymous().RequireRateLimiting("activation");

app.Run();

public sealed record ActivateRequest(string LicenceKey, string MachineId)
{
    public Dictionary<string, string[]> Validate()
    {
        var e = new Dictionary<string, string[]>();
        if (string.IsNullOrWhiteSpace(LicenceKey) || LicenceKey.Length > 64) e["licenceKey"] = ["Invalid licence key."];
        if (string.IsNullOrWhiteSpace(MachineId) || MachineId.Length > 128) e["machineId"] = ["Invalid machine id."];
        return e;
    }
}
```

Not run — check before use.
```csharp
// Webhook signature check (generic HMAC-SHA256 pattern; follow your provider's exact header format).
static bool VerifyWebhook(string payload, string signatureHex, string secret, DateTimeOffset sentAt)
{
    if (DateTimeOffset.UtcNow - sentAt > TimeSpan.FromMinutes(5)) return false;           // replay window
    var expected = HMACSHA256.HashData(Encoding.UTF8.GetBytes(secret), Encoding.UTF8.GetBytes(payload));
    byte[] given;
    try { given = Convert.FromHexString(signatureHex); } catch (FormatException) { return false; }
    return CryptographicOperations.FixedTimeEquals(expected, given);
}
```

---

## 3. Node.js and Next.js (App Router, route handlers, server actions)

### Checklist

- [ ] **Validate every server entry point with Zod** (route handlers, server actions, API routes, webhook handlers). TypeScript types are erased at runtime; they validate nothing.
- [ ] **Server actions are public HTTP endpoints.** Check the session and the object's ownership *inside each action*, not only in the page that renders the form.
- [ ] **Don't rely on middleware alone for auth.** Middleware is a convenience redirect; the data access layer must check too. (A 2025 Next.js advisory, CVE-2025-29927, let a crafted header skip middleware entirely on unpatched versions.)
- [ ] **Secrets:** only server code reads `process.env.SECRET`. Anything prefixed `NEXT_PUBLIC_` is shipped to every browser. Import `server-only` at the top of modules that touch secrets so a client import fails the build.
- [ ] **Don't return whole DB rows** to client components; map to DTOs (password hashes and internal flags leak through props).
- [ ] **SQL:** Drizzle/Prisma query builders or tagged templates. Never `$queryRawUnsafe` / string-built SQL.
- [ ] **Processes:** `execFile`/`spawn` with an args array and `shell: false`. Never `exec` with user input.
- [ ] **Paths:** `path.resolve(base, input)` then check `startsWith(base + path.sep)`.
- [ ] **No `eval`, `new Function`, `vm` on user input.** Avoid deep-merge of user JSON into objects (prototype pollution); reject `__proto__`, `constructor`, `prototype` keys or use `Object.create(null)`.
- [ ] **XSS:** React escapes by default. `dangerouslySetInnerHTML` only with DOMPurify output. Validate URLs before putting them in `href` (block `javascript:`).
- [ ] **Headers:** CSP (nonce-based for App Router), `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `frame-ancestors`. See [[Web Security - OWASP Top 10 2025, CSP and Headers]].
- [ ] **Auth:** use a maintained library (Better Auth, Auth.js, Clerk). Sessions in `HttpOnly; Secure; SameSite=Lax` cookies. See [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]].
- [ ] **Rate limit** login, sign-up, password reset, contact forms, AI endpoints (cost abuse).
- [ ] **SSRF:** server-side `fetch` of user URLs needs a host allow-list.
- [ ] **Crypto:** `crypto.randomBytes`, `crypto.randomUUID`, `crypto.scrypt`, `crypto.timingSafeEqual`.
- [ ] **Dependencies:** `npm ci` in CI, `npm audit --omit=dev`, `npm audit signatures`. See [[Dependency and Supply-Chain Hygiene]].

API-only Node backends: [[Node and TypeScript APIs with Hono and Fastify]].

### Correct patterns

Not run — check before use.
```ts
// app/settings/actions.ts
"use server";
import "server-only";
import { z } from "zod";
import { auth } from "@/lib/auth";        // your session helper
import { db } from "@/lib/db";

const UpdateProfile = z.object({
  displayName: z.string().trim().min(1).max(40),
  website: z.string().url().max(200).refine(u => u.startsWith("https://"), "https only").optional(),
});

export async function updateProfile(_prev: unknown, formData: FormData) {
  const session = await auth();                    // check INSIDE the action
  if (!session?.user) return { ok: false, error: "Not signed in" };

  const parsed = UpdateProfile.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: parsed.error.flatten().fieldErrors };

  await db.user.update({
    where: { id: session.user.id },                // ownership: the caller's own row only
    data: parsed.data,
  });
  return { ok: true };
}
```

Not run — check before use.
```ts
// Route handler with validation, size cap and a DTO response.
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const Body = z.object({ licenceKey: z.string().regex(/^[A-Z0-9-]{16,64}$/), machineId: z.string().max(128) });

export async function POST(req: NextRequest) {
  const text = await req.text();
  if (text.length > 10_000) return NextResponse.json({ error: "Too large" }, { status: 413 });
  let json: unknown;
  try { json = JSON.parse(text); } catch { return NextResponse.json({ error: "Bad JSON" }, { status: 400 }); }
  const parsed = Body.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Invalid" }, { status: 400 });
  // ... look up, then return only what the client needs
  return NextResponse.json({ status: "active", expiresAt: "2027-11-28" });
}
```

Not run — check before use.
```ts
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";
import crypto from "node:crypto";

const run = promisify(execFile);

export async function convert(baseDir: string, userFile: string) {
  const base = path.resolve(baseDir) + path.sep;
  const full = path.resolve(base, userFile);
  if (!full.startsWith(base)) throw new Error("Path escapes base directory");
  await run("/usr/bin/ffmpeg", ["-i", full, "-f", "mp3", full + ".mp3"], { shell: false, timeout: 60_000 });
}

export function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a), bb = Buffer.from(b);
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

export function newToken() {
  return crypto.randomBytes(32).toString("base64url");   // 256-bit token
}
```

---

## 4. Browser extensions (Manifest V3, Chrome/Edge/Firefox)

### Checklist

- [ ] **Minimum permissions.** Prefer `activeTab` over broad `host_permissions`. Put rarely used ones in `optional_permissions` / `optional_host_permissions` and request them at the moment of use. Broad host access slows store review and scares users.
- [ ] **No remote code.** MV3 forbids executing code fetched from the network. Remote *config* (JSON) is fine if validated.
- [ ] **The page is hostile.** Content scripts run next to page scripts that can forge DOM events and `postMessage`. Never trust data read from the DOM or `window.postMessage` without checking `event.source === window` and a message shape.
- [ ] **Validate runtime messages.** In `chrome.runtime.onMessage`, check `sender.id === chrome.runtime.id`, check `sender.tab`/`sender.url` where relevant, and validate the payload shape. Don't expose a generic "fetch any URL" or "run any command" message.
- [ ] **`externally_connectable`:** omit it unless needed; if used, list exact origins. Same for `onMessageExternal`.
- [ ] **`web_accessible_resources`:** only what must be reachable, with tight `matches`; consider `use_dynamic_url`. Exposed resources let sites fingerprint your extension.
- [ ] **DOM writes:** `textContent`, `createElement`, never `innerHTML` with page or remote data. Use a Shadow DOM for injected UI so page CSS can't restyle (or overlay) it.
- [ ] **Secrets:** `chrome.storage.local` is not encrypted and other extensions with `debugger` or local malware can read it. Don't store long-lived API keys; use your backend with short tokens.
- [ ] **Extension pages CSP:** keep the default (`script-src 'self'`); don't add `unsafe-eval`.
- [ ] **Autofill-type features:** check the top-level origin and frame origin before filling; beware invisible fields and clickjacking. See [[Browser Extension Autofill and Pitfalls]].
- [ ] **Updates:** store-distributed updates are signed by the store. Protect your store developer account with 2FA/passkeys; a stolen account is the realistic supply-chain attack.
- [ ] **Dependencies:** bundled npm code ships to every user; same hygiene as web.

Build guide: [[Browser Extensions Build Guide]]. E2E tests: [[Browser Extension End-to-End Testing]].

### Correct pattern

Not run — check before use.
```json
{
  "manifest_version": 3,
  "name": "My Helper",
  "version": "1.4.0",
  "permissions": ["storage", "activeTab", "scripting"],
  "optional_host_permissions": ["https://*.example.com/*"],
  "background": { "service_worker": "background.js", "type": "module" },
  "content_security_policy": { "extension_pages": "script-src 'self'; object-src 'self'" },
  "web_accessible_resources": [
    { "resources": ["inject/panel.css"], "matches": ["https://*.example.com/*"], "use_dynamic_url": true }
  ]
}
```

Not run — check before use.
```ts
// background.ts: allow-listed message types, sender checks, shape validation.
type Msg =
  | { type: "getSettings" }
  | { type: "saveNote"; text: string };

function isMsg(m: unknown): m is Msg {
  if (typeof m !== "object" || m === null) return false;
  const t = (m as any).type;
  if (t === "getSettings") return true;
  if (t === "saveNote") return typeof (m as any).text === "string" && (m as any).text.length <= 5000;
  return false;
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id) return;          // only our own scripts
  if (!isMsg(msg)) return;
  switch (msg.type) {
    case "getSettings":
      chrome.storage.sync.get("settings").then(sendResponse);
      return true;                                     // async response
    case "saveNote":
      chrome.storage.local.set({ lastNote: msg.text }).then(() => sendResponse({ ok: true }));
      return true;
  }
});

// content.ts: listening to the page safely
window.addEventListener("message", (event) => {
  if (event.source !== window) return;
  if (event.origin !== location.origin) return;
  const data = event.data;
  if (typeof data !== "object" || data?.kind !== "my-helper:ping") return;
  // never forward arbitrary page data to privileged APIs
});

// Rendering untrusted text in injected UI
function renderLabel(host: HTMLElement, text: string) {
  const root = host.attachShadow({ mode: "closed" });
  const span = document.createElement("span");
  span.textContent = text;                              // not innerHTML
  root.append(span);
}
```

---

## 5. Roblox (Luau, server-authoritative games)

### Checklist

- [ ] **The client is the attacker.** Every `RemoteEvent`/`RemoteFunction` argument can be any type, any value, any rate. Exploiters can fire remotes directly.
- [ ] **Type-check every argument** (`typeof`), reject NaN and infinities for numbers, cap string lengths, check Instances are what and where you expect (`IsA`, `IsDescendantOf`).
- [ ] **Server owns state.** Currency, inventory, damage, cooldowns and rewards are computed on the server. Remotes express *intent* ("I want to buy item X"), never *results* ("give me 500 coins").
- [ ] **Sanity checks:** distance to the target, cooldown since last action, does the player own the item, is the round active.
- [ ] **Rate-limit per player per remote** (token bucket). Kick or ignore abusers; log for review.
- [ ] **`RemoteFunction`: never `InvokeClient`** from the server for anything important (a client can yield forever or error).
- [ ] **Purchases:** `MarketplaceService.ProcessReceipt` must be idempotent (record `PurchaseId`), grant then save, and return `PurchaseGranted` only after the save succeeds. See [[Monetisation Policy, Safety and Age Rules]].
- [ ] **DataStores:** `UpdateAsync` for read-modify-write, session locking (ProfileStore), retries with backoff, `BindToClose`. See [[DataStores, Session Locking and ProfileStore]].
- [ ] **Secrets:** API keys for external services go in the Creator Hub secrets store and are read with `HttpService:GetSecret` on the server. Never in `ReplicatedStorage`, attributes or `StringValue`s (all visible to clients). **unverified:** exact secrets-store setup steps.
- [ ] **User text** shown to other players goes through `TextService:FilterStringAsync` (and the right `GetNonChatStringForBroadcastAsync`/`GetChatForUserAsync` variant).
- [ ] **Free models and plugins:** search for `require(` with numeric IDs, `getfenv`, `loadstring`, obfuscated strings. Keep `ServerScriptService.LoadStringEnabled` off.
- [ ] **Don't trust `Humanoid` state, `WalkSpeed`, or client-replicated physics** of player-owned parts for anything that matters.

Deep notes: [[Client-Server Architecture and Remote Security]], [[Remotes and Networking Patterns]], [[Combat, Hitboxes and Server Authority]].

### Correct pattern

Not run — check before use.
```lua
--!strict
-- ServerScriptService/Remotes/BuyItem.server.luau
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Players = game:GetService("Players")

local BuyItem = ReplicatedStorage.Remotes.BuyItem :: RemoteEvent
local Catalog = require(script.Parent.Parent.Shared.Catalog) -- server-side prices, not client-sent
local Profiles = require(script.Parent.Parent.Data.Profiles)

-- Simple token bucket per player
local buckets: {[Player]: {tokens: number, last: number}} = {}
local RATE, BURST = 2, 5 -- 2 per second, burst 5

local function allow(player: Player): boolean
	local now = os.clock()
	local b = buckets[player]
	if not b then
		b = { tokens = BURST, last = now }
		buckets[player] = b
	end
	b.tokens = math.min(BURST, b.tokens + (now - b.last) * RATE)
	b.last = now
	if b.tokens < 1 then return false end
	b.tokens -= 1
	return true
end

Players.PlayerRemoving:Connect(function(p) buckets[p] = nil end)

BuyItem.OnServerEvent:Connect(function(player: Player, itemId: unknown, quantity: unknown)
	if not allow(player) then return end
	if typeof(itemId) ~= "string" or #itemId > 40 then return end
	if typeof(quantity) ~= "number" or quantity ~= quantity            -- NaN check
		or quantity < 1 or quantity > 99 or quantity % 1 ~= 0 then return end

	local item = Catalog[itemId]
	if not item then return end

	local profile = Profiles.get(player)
	if not profile then return end

	local cost = item.price * quantity          -- price from the server table
	if profile.Data.Coins < cost then return end
	profile.Data.Coins -= cost
	profile.Data.Inventory[itemId] = (profile.Data.Inventory[itemId] or 0) + quantity
end)
```

Not run — check before use.
```lua
--!strict
-- Validating an Instance argument (e.g. "open this chest")
local function isValidChest(player: Player, chest: unknown): boolean
	if typeof(chest) ~= "Instance" then return false end
	local inst = chest :: Instance
	if not inst:IsA("Model") or not inst:IsDescendantOf(workspace.Chests) then return false end
	local char = player.Character
	local root = char and char:FindFirstChild("HumanoidRootPart") :: BasePart?
	local pivot = inst:GetPivot().Position
	return root ~= nil and (root.Position - pivot).Magnitude <= 12 -- must be close
end
```

---

## 6. Mobile apps (Expo / Flutter)

Added 2026-11-28. Short list; detail in [[Mobile Testing in Depth]] and [[Shipping to the App Stores]].

- [ ] **Tokens in secure storage only:** `expo-secure-store` (Keychain/Keystore) or `flutter_secure_storage`; never AsyncStorage/SharedPreferences for refresh tokens.
- [ ] **No secrets in the bundle:** anything in `EXPO_PUBLIC_*`, `--dart-define` or assets can be extracted from the APK/IPA. Call your own backend.
- [ ] **Deep links are untrusted input:** validate every parameter from `myapp://` and universal/app links before navigating or acting; never perform a destructive action straight from a link.
- [ ] **HTTPS only:** keep App Transport Security and Android `cleartextTrafficPermitted=false`; no "allow arbitrary loads".
- [ ] **WebViews:** don't load untrusted URLs with JavaScript bridges enabled; restrict `originWhitelist`.
- [ ] **Purchases verified server-side:** validate receipts/purchase tokens with Apple/Google (or RevenueCat) before granting, the same rule as Roblox `ProcessReceipt`.
- [ ] **Logs:** no tokens or personal data in `console.log`/`print` in release builds (device logs can be read with a cable).
- [ ] **Permissions:** request in context, with honest usage strings; the store's privacy labels must match.

Not run — check before use.
```ts
// Expo: read a deep link safely before navigating
import * as Linking from "expo-linking";
import { z } from "zod";

const InviteParams = z.object({ code: z.string().regex(/^[A-Z0-9]{8}$/) });

export function handleUrl(url: string, navigate: (screen: "Invite", p: { code: string }) => void): void {
  const { path, queryParams } = Linking.parse(url);
  if (path !== "invite") return;                       // only routes you expect
  const parsed = InviteParams.safeParse(queryParams);
  if (!parsed.success) return;                         // ignore malformed links
  navigate("Invite", parsed.data);                     // the Invite screen asks before accepting
}
```

## Update-channel security (all shipped apps)

| Stack | Who signs | What you must add |
|---|---|---|
| .NET desktop (Velopack, MSIX, own updater) | You: Authenticode cert or Azure Artifact Signing | Signed update manifest checked before apply; HTTPS only; version must be greater than installed; per-user install. [[Secure Auto-Update and Supply-Chain Safety]], [[Auto-Update Options]] |
| Microsoft Store / MSIX | Store re-signs | Protect Partner Center account (MFA) |
| Web app | TLS + your host | Lock deploy rights; protect DNS registrar account; SRI for third-party scripts you can't self-host |
| Browser extension | Store signs | Protect developer account; review every dependency bump |
| Roblox | Roblox | Protect group/account with 2FA; limit who can publish; audit plugins |

Checklist:
- [ ] Never download an update over HTTP or follow redirects to unknown hosts.
- [ ] Check signature/hash *before* writing the new exe into place, and fail closed.
- [ ] Downgrade protection: refuse a manifest with a lower version unless it's a signed "rollback" manifest.
- [ ] Release signing keys live outside the build machine where possible (cloud HSM / offline key for manifests).
- [ ] CI: actions pinned by SHA, `permissions: {}` by default, release job gated by a protected environment. See [[Dependency and Supply-Chain Hygiene]].

## Quick reference: dangerous APIs and their safe twins

| Avoid | Use instead | Stack |
|---|---|---|
| `BinaryFormatter`, `NetDataContractSerializer`, `TypeNameHandling.All` | `System.Text.Json` to concrete records | .NET |
| `new Random()` for tokens | `RandomNumberGenerator.GetBytes(32)` | .NET |
| `Aes.Create()` + CBC with no MAC | `AesGcm` | .NET |
| `SHA256(password)` | Argon2id lib, `Rfc2898DeriveBytes.Pbkdf2` (600k) | .NET |
| `"cmd /c " + input` | `ProcessStartInfo.ArgumentList` | .NET |
| `FromSqlRaw($"...{x}")` | `FromSql($"...{x}")` / LINQ | EF Core |
| `exec(cmd)` | `execFile(bin, args)` | Node |
| `$queryRawUnsafe` | `$queryRaw` tagged template / builder | Prisma |
| `dangerouslySetInnerHTML={{__html: x}}` | Render text, or `DOMPurify.sanitize(x)` | React |
| `innerHTML = pageData` | `textContent` | Extension / DOM |
| `loadstring`, `require(assetId)` from free models | ModuleScripts you own | Roblox |
| Client-sent price/amount | Server catalog lookup | Roblox |

## Worked example

**Situation:** an example multi-tenant SaaS (Next.js App Router + Postgres) has a "rename project" server action. A security review finds that any signed-in user can rename any project by changing the ID — an IDOR (insecure direct object reference), OWASP's "broken access control".

1. **The vulnerable code** checks *that* the user is logged in, not *whether they may touch this project*:
   Not run — check before use.
   ```ts
   "use server";
   export async function renameProject(id: string, name: string) {
     const session = await auth();
     if (!session) throw new Error("Unauthorised");
     await db.project.update({ where: { id }, data: { name } });   // any project id works
   }
   ```
2. **The fix:** validate input, then authorise against the resource's owner in the same query, and fail closed:
   ```ts
   "use server";
   import { z } from "zod";

   const Input = z.object({ id: z.uuid(), name: z.string().trim().min(1).max(80) });

   export async function renameProject(raw: unknown) {
     const session = await auth();
     if (!session) return { ok: false as const, error: "unauthorised" };
     const input = Input.safeParse(raw);
     if (!input.success) return { ok: false as const, error: "invalid" };

     // Scope the write by team membership, so a foreign id matches zero rows.
     const result = await db.project.updateMany({
       where: { id: input.data.id, team: { members: { some: { userId: session.user.id, role: { in: ["owner", "admin"] } } } } },
       data: { name: input.data.name },
     });
     if (result.count === 0) return { ok: false as const, error: "not-found" };   // same answer for "not yours" and "doesn't exist"
     return { ok: true as const };
   }
   ```
3. **Test the boundary:** a Vitest/Playwright test signs in as a user of Team A and calls the action with Team B's project ID; it must get `not-found` and the name must be unchanged.
4. **Sweep for the pattern:** search for `where: { id` in every server action and route handler; each needs a tenant/owner condition or an explicit `canAccess(user, resource)` check first.
5. **Defence in depth:** if the database supports it, add row-level security (Postgres RLS) keyed on the team, so a missed check in code still can't leak rows.
6. **Same lesson elsewhere:** a Roblox remote that takes a `targetPlayer` or `plotId` from the client, or a desktop app calling your API with a resource ID, needs the identical server-side ownership check.

## What great looks like
Added 2026-12-01.

- [ ] A written threat model of one paragraph per app: what is valuable, who attacks, through which inputs ([[Security Mistakes, Incidents and Threat Model]]).
- [ ] Every external input (HTTP body, IPC message, file, deep link, RemoteEvent, clipboard) is validated by a schema at the boundary, with size limits.
- [ ] Authorization is checked on the server for every request and every object (owner filter), not only in the UI.
- [ ] No secret in source, client bundles, mobile builds or logs; secret scanning runs in CI.
- [ ] Crypto uses vetted libraries and the stack's recommended primitives (AES-GCM, Argon2id, Ed25519), never home-made.
- [ ] Dependencies are locked, audited in CI and updated on a schedule ([[Dependency and Supply-Chain Hygiene]]).
- [ ] Security headers / CSP set for web; Electron/Tauri/extension lockdown flags on; Roblox server never trusts the client.
- [ ] Each stack's checklist in this note is ticked in the PR description for security-relevant changes.
- [ ] At least one negative test per protection: other-user access returns 404, oversized input returns 413/422, bad signature returns 401.

## Common AI mistakes

| Mistake | Stack | Do instead |
|---|---|---|
| String-built SQL or shell commands | All | Parameters; argument arrays (`ProcessStartInfo.ArgumentList`, `execFile`) |
| `Path.Combine(base, userInput)` without a containment check | .NET, Node | Resolve the full path and check it starts with the base directory |
| `BinaryFormatter`, `TypeNameHandling.All`, `eval`, `pickle.loads` on input | .NET, Node, Python | `System.Text.Json`, plain JSON, typed schemas |
| JWT validation without issuer/audience/lifetime checks | ASP.NET, Node | Library defaults plus explicit `ValidIssuer`, `ValidAudience`, clock skew |
| `dangerouslySetInnerHTML` / `innerHTML` with user text | React, extensions | Text nodes; DOMPurify only when HTML is a feature |
| Trusting `RemoteEvent` arguments (amounts, prices, targets) | Roblox | Server recomputes from its own state; type-check and rate-limit every remote |
| `nodeIntegration: true`, `webSecurity: false` | Electron | Sandbox, context isolation, preload bridge with validated IPC |
| Disabling TLS checks to "fix" a dev error | All | Trust the dev certificate properly; never ship `rejectUnauthorized: false` |
| Logging tokens, passwords or full request bodies | All | Structured logs with redaction |
| Rolling a custom licence or encryption scheme | Desktop | Signed licences with Ed25519 ([[In-App Licensing Engineering]]) and OS key stores |

## Pitfalls

- **"It's a desktop app, nobody will look."** ILSpy reads a .NET exe in seconds. Treat everything inside as public. Fix: server-side proxy for any paid API key.
- **Validating in the UI only.** WPF validation rules, HTML `required` and client Zod are UX, not security. Fix: validate again at the server, worker or Roblox server.
- **Path check without the trailing separator.** `C:\Data\App` passes for `C:\Data\AppEvil\x`. Fix: append the separator before `StartsWith`.
- **Reusing an AES-GCM nonce.** Breaks confidentiality and integrity. Fix: random 12-byte nonce per encryption, or a counter you never reset.
- **Server actions without auth checks.** The page checked the session, the action didn't. Fix: `auth()` at the top of every action.
- **`NEXT_PUBLIC_` on a secret.** It is in the JS bundle. Fix: rotate the key now, move the call server-side.
- **Extension "fetch proxy" message.** A content script asks the background to fetch any URL; any page can now trigger it. Fix: fixed set of endpoints, validated params.
- **Roblox remotes that accept amounts.** "AddCoins(amount)" is a free-money button for exploiters. Fix: remotes carry intent; server computes amounts.
- **Logging whole request bodies.** Licence keys, emails and tokens end up in log files users send you. Fix: structured logging with an allow-list of fields.
- **Disabling TLS validation "just for testing"** and shipping it. Fix: guard with `#if DEBUG` and a test that fails if the callback is set in Release.
- **Authorising by "is logged in" instead of "owns this record".** IDOR. Fix: scope every query by owner/tenant, as in the worked example.
- **Trusting deep-link parameters in mobile apps.** Any app or web page can open your scheme. Fix: validate and confirm before acting.

## FAQ

**Where do I start if I only have an hour?** The universal ten at the top, then the section for your stack. Most real incidents are a missing server-side check, a leaked secret or an unsafe deserialiser.

**Is client-side validation useless?** For security, yes — it's UX. Every check that matters runs again on the server, worker, backend or Roblox server.

**How do I keep an API key out of a desktop or mobile app?** You can't hide it in the binary. Put the key on your server and have the app call your server with a per-user token; rate-limit that endpoint.

**Do I need to encrypt local app data?** Only if it's sensitive (tokens, personal data, vault contents). Use the OS protection (DPAPI, Keychain/Keystore) for small secrets, and AES-GCM with a derived key for larger encrypted files. See [[Local Data Storage and Encryption]].

**What's the most common Roblox security bug?** Remotes that accept amounts or targets from the client ("give me 500 coins", "damage this player"). Remotes should carry intent; the server decides the result.

**How do I check my Next.js app for auth gaps?** List every server action and route handler; each must call `auth()` itself and scope data by user or tenant. Middleware alone isn't enough.

**Should I run a security scanner?** Yes, cheaply: GitHub CodeQL for C#/TS, Dependabot/NuGetAudit for dependencies, secret scanning with push protection. They catch the obvious; review catches the logic bugs.

**When do I need a professional security review?** Before launching anything that stores other people's secrets or money (password managers, payment flows, auth providers). See [[Security Code Review Checklist - Apps That Hold Secrets]] for the depth expected.

## Unverified / changes fast

- PBKDF2 iteration guidance (600,000 for SHA-256) follows OWASP's Password Storage Cheat Sheet as of 2025; re-check yearly. **unverified** for 2026.
- `AesGcm(key, tagSizeInBytes)` constructor is the .NET 8+ form; the older parameterless-tag constructor is obsolete. **unverified** against .NET 10 docs.
- `BinaryFormatter` removal: always throws from .NET 9 (per Microsoft's migration guide as known 2025).
- CVE-2025-29927 (Next.js middleware bypass via `x-middleware-subrequest`) was fixed in 2025 patch releases; the lesson (don't rely on middleware alone) is stable. **unverified** exact fixed versions.
- Roblox `HttpService:GetSecret` and the Creator Hub secrets store: name and setup steps **unverified** as of 2026-11-28.
- Chrome Web Store review rules for broad host permissions change often.
- Web research tools were unavailable while writing this note (session limit), so code patterns are from knowledge, not re-checked against docs on 2026-11-28.

## Real-world references

- [[Postmortems - Security Breaches in Password Managers and Auth]] — real breaches and what check would have stopped each.
- [[Reference Repos - Security and Password Apps]] — audited open-source security code to compare patterns with.
- [[Standards, RFCs and Specs Every App Developer Meets]] — OAuth 2.0, JWT, TLS and WebAuthn specs.
- OWASP ASVS (Application Security Verification Standard) — https://owasp.org/www-project-application-security-verification-standard/
- OWASP Top 10 — https://owasp.org/Top10/
- OWASP Mobile Application Security (MASVS/MASTG) — https://mas.owasp.org/
- Roblox security tactics and cheat mitigation — https://create.roblox.com/docs/scripting/security/security-tactics

## Sources

- OWASP Cheat Sheet Series (Password Storage, Input Validation, Deserialization, Path Traversal): https://cheatsheetseries.owasp.org/ (from knowledge, not re-fetched 2026-11)
- Microsoft: `AesGcm`, `Rfc2898DeriveBytes.Pbkdf2`, `ProtectedData`: https://learn.microsoft.com/dotnet/api/system.security.cryptography (from knowledge)
- Microsoft: BinaryFormatter migration guide: https://learn.microsoft.com/dotnet/standard/serialization/binaryformatter-migration-guide/ (from knowledge)
- Microsoft: ASP.NET Core rate limiting and authorization: https://learn.microsoft.com/aspnet/core/performance/rate-limit and https://learn.microsoft.com/aspnet/core/security/authorization/ (from knowledge)
- Next.js security guidance for server actions and data access: https://nextjs.org/docs/app/building-your-application/authentication (from knowledge)
- Chrome extensions MV3 security: https://developer.chrome.com/docs/extensions/develop/security-privacy/stay-secure (from knowledge)
- Roblox Creator Docs, remote security and text filtering: https://create.roblox.com/docs/scripting/security (from knowledge)

## Related

- [[Dependency and Supply-Chain Hygiene]] · [[Performance Budgets and Measurement Recipes]] · [[Release Readiness Checklist - Any App]] · [[Reusable Feature Blueprints]]
- [[API Security Hardening Checklist]] · [[Web Security - OWASP Top 10 2025, CSP and Headers]] · [[Security Code Review Checklist - Apps That Hold Secrets]]
- [[Crypto Libraries - Don't Roll Your Own]] · [[Local Data Storage and Encryption]] · [[Secure Auto-Update and Supply-Chain Safety]]
- [[Client-Server Architecture and Remote Security]] · [[Browser Extensions Build Guide]] · [[Security Mistakes, Incidents and Threat Model]]
