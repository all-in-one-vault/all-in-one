---
created: 2026-11-27
updated: 2026-12-01
tags: [app-building, selling, licensing]
source: claude-chat
cssclasses: [sec-selling]
type: guide
summary: "How to gate a Pro tier on a Windows utility without punishing paying users: licensing models, hosted options (Keygen, Polar, Gumroad, Paddle, Lemon Squeezy), and a complete Ed25519-signed offline licence design with C# client, ASP.NET Core activation server, Paddle webhook verification, activation limits, grace periods, Microsoft Store and Steam ownership checks, and why heavy DRM backfires."
use-when: ["adding licence keys to a paid desktop app", "building your own activation server", "choosing between Keygen, Polar keys or self-hosted licences", "setting activation limits and offline grace periods", "revoking licences on refund or chargeback", "migrating licence keys off Lemon Squeezy"]
stack: [csharp, dotnet, aspnet-core, sqlite, bouncycastle, ed25519, keygen, polar, paddle]
level: advanced
verified: 2026-11-28
---

# Licensing and Anti-Piracy

> [!summary] TL;DR
> - **Use Ed25519-signed licence files** bound to a hashed machine ID, verified **offline** on every launch, with a light online activation (**3 devices**, self-service deactivate, admin reset).
> - **Grace:** perpetual licences never need the network; subscriptions get **14 days** offline past expiry; revocation only happens when a refresh succeeds and the server says "revoked".
> - **Keep licensing independent of the payment provider** (self-hosted or Keygen). Polar/Gumroad/Dodo keys are convenient but tie you to them — Lemon Squeezy's shutdown (payments stop **2027-03-31**) is the cautionary tale.
> - **Never lock users out of their own data**, above all in apps that store it (notes, journals, vaults, habit history).
> - .NET apps decompile easily. Aim to **keep honest people honest**; skip obfuscators and packers (antivirus false positives). DRM mostly matters in the launch window, if at all.

## Use this note when

- You're adding Pro unlocking to a desktop app and need a working design and code.
- You're choosing between a hosted licence service and your own server.
- You're writing the refund/chargeback → revoke flow.

Read instead:
- Which features to put in Pro → [[Free vs Pro Feature Splits]].
- Channels and checkout setup → [[Where to Sell Desktop Software]].
- Support flows (lost keys, device resets, key sharing) → [[Customer Support and Refunds Playbook]].
- Which licence fields suit subscriptions vs lifetime → [[Subscriptions vs One-Time vs Lifetime Deals]].
- Crypto library choices → [[Crypto Libraries - Don't Roll Your Own]]; abuse and cost controls for online features → [[Keys, Cost Control and Abuse Prevention for Paid Apps]].

How to gate a Pro tier on a Windows utility without punishing the people who paid.

## Licensing models (Keygen's taxonomy, paraphrased)

| Model | Meaning | Fit for a solo Windows utility |
|---|---|---|
| Perpetual | Never expires | Most common for small apps; simplest for users |
| Timed | Expires at a date | Trials, subscriptions, "1 year of updates" |
| User-locked | Tied to a person/email | Sync apps with accounts (notes, habit trackers) |
| Node-locked | One activated device | Cheap utilities; annoying when users reinstall |
| Floating | N devices at once | "3 PCs per licence" (Rectangle Pro uses 3 devices) |
| Feature | Unlocks specific features | Free/Pro split |
| Metered | N uses of a feature | Rare for utilities |
| Offline | Cryptographically signed, no server call | Gaming PCs that go offline; privacy-sensitive apps |

## Hosted options (verified 27 Nov 2026)

| Service | Key facts | Notes |
|---|---|---|
| **Keygen** | **Dev tier is free** up to **100 ALUs and 10 product releases**, with offline licences included. **Std 1–5 and Ent 1–3 prices load dynamically and I couldn't capture them** (third-party listings say roughly $49–$399/month, but they don't match tiers to prices, so treat that as unverified). Listed add-ons: Whitelabel API $995/yr per domain, Premium Support SLA $995/mo. **Keygen CE** is free to self-host; Keygen EE is a paid self-hosted licence (price not shown) | Doesn't depend on your payment provider, so it survives a processor switch. Signs API responses with **Ed25519 by default** |
| **Polar license keys** | Optional prefix, expiry (one-time purchases only), activation limit, usage limit. Public client endpoints need **no token**. Subscription keys are revoked when the subscription ends | Tied to Polar as MoR |
| **Gumroad license keys** | `POST /v2/licenses/verify` (product_id + license_key). Counts a use on every call unless `increment_uses_count=false` | Tied to Gumroad. Endpoint details come from third-party mirrors of Gumroad's docs |
| **Paddle** | **No native licence keys in Paddle Billing.** You issue keys yourself from the `transaction.completed` webhook, or use a third party (Cryptlex, Keygen) | Use the self-hosted design below |
| **Dodo Payments licence keys** | Listed as "included" on Dodo's pricing page (2026-11) | Tied to Dodo; API details **not researched** |
| **Lemon Squeezy License API** | activate / validate / deactivate | **Closed to new stores since 2026-11-16; payments stop 2027-03-31.** Keys don't migrate automatically to Stripe Managed Payments (which has no licence keys). Don't start new projects on it |
| **Microsoft Store licensing** | `Windows.Services.Store` `StoreContext` reports app/add-on licences for Store-commerce purchases | Only for Store purchases; see the code below |
| **Steam ownership** | Steamworks API (`ISteamApps`) reports app/DLC ownership | Only for Steam purchases; see below |

## The recommended design: Ed25519-signed licence files

### Concepts

| Thing | What it is | Where it lives |
|---|---|---|
| **Licence key** | Random, human-typeable string, e.g. `VIB-7KQ2-M9XD-4TPA-RW3C`. It means nothing by itself | Emailed to the buyer; stored **hashed** (SHA-256) on your server |
| **Licence record** | email, product, tier, max devices, updates-until, status (active / refunded / revoked), order ID from the MoR | Your server DB (SQLite is plenty) |
| **Activation** | (licence, machine hash, machine name, first seen, last seen) | Your server DB |
| **Licence file** | `base64url(payload JSON) + "." + base64url(Ed25519 signature)`, bound to one machine hash | `%LOCALAPPDATA%\<App>\license.lic` |
| **Signing key** | Ed25519 private key (32 bytes) | **Server only**, in an environment variable or secret store. Never in the repo |
| **Public key** | 32 bytes, base64 | A constant compiled into the app |

### Payload (signed)

Not compiled — check before use (example data, not code).

```json
{
  "v": 1,
  "kid": "2026-1",
  "lid": "lic_01JD7…",
  "email": "buyer@example.com",
  "product": "cliphistory",
  "tier": "pro",
  "machine": "b64url(sha256(app-salt + MachineGuid))",
  "issued": "2026-11-27T12:00:00Z",
  "updatesUntil": "2027-11-27T00:00:00Z",
  "expires": null,
  "refreshAfter": "2026-12-04T12:00:00Z"
}
```

- `expires: null` means a perpetual licence. Subscriptions set it to the period end plus a buffer.
- `updatesUntil` lets you sell "1 year of updates". The app compares it with **its own build date**, not today's date, so old versions keep working forever.
- `kid` lets you rotate keys: ship the new public key in an update, and keep accepting the old one for a while.
- `refreshAfter` is soft. After that date the app *tries* to refresh in the background, and nothing happens if it can't.

### Rules (the policy)

1. **Validation is offline.** The app checks the signature, the product, and that the machine hash matches this PC. No network is needed to run Pro.
2. **Activation limit:** 3 devices per personal licence (Rectangle Pro also uses 3). Re-activating the **same** machine never uses up a slot. Users can free a slot themselves (in-app "Deactivate this PC", or a portal/email link), and you can reset all slots from your admin page.
3. **Optional automatic tidy-up:** treat activations not seen for 180 days as free slots. This is a policy choice, not a standard.
4. **Grace periods:**

   | Situation | Behaviour |
   |---|---|
   | Perpetual, offline for any length of time | Pro keeps working. Never nag |
   | Background refresh fails (server down, no internet) | Do nothing. Retry next launch |
   | Subscription past `expires`, offline | Pro keeps working for **14 days**, with a gentle banner from day 7. Then revert to Free |
   | Server says **revoked** (refund/chargeback) | Delete the licence file and revert to Free. Settings and data stay |
   | Machine hash changed (Windows reinstall) | Show "Re-activate". It's one click, and the same key works, because the old slot can be freed |

5. **Never lock users out of their own data.** This matters most for apps that store user content (a notes app, a journal, an encrypted file store): a lapsed or revoked licence turns off Pro features but leaves the data readable and exportable.
6. **Machine hash:** SHA-256 of an app-specific salt plus Windows `MachineGuid`. Never send raw hardware serials. `MachineGuid` changes when Windows is reinstalled, which is fine because re-activation is cheap.
7. **Clock tampering:** only matters for subscriptions. Record the latest timestamp you've seen. If the clock goes backwards by more than a day, use the recorded time.
8. **Be realistic.** .NET assemblies decompile easily, and anyone can patch out `IsPro`. The aim is to keep honest people honest and stop casual key-sharing. Don't add obfuscators or packers: they cause antivirus false positives (see below).

### Flow

1. Buyer pays (Paddle/Polar/Stripe MP).
2. The MoR sends a webhook to your server, which verifies the signature, creates the licence record, and emails the key.
3. User pastes the key into the app. The app calls `POST /v1/activate {key, machine, name}`.
4. The server checks status and slot count, records the activation, and returns a signed licence file.
5. The app saves `license.lic` and verifies it offline on every launch.
6. Once `refreshAfter` passes, the app calls `POST /v1/refresh` with the file. The server returns a fresh file, or `410 Gone` if the licence was revoked.
7. A refund webhook sets status to refunded. The next refresh revokes the licence.

## C# client code (.NET 8 / 9, WPF or WinForms)

NuGet: `BouncyCastle.Cryptography` (managed Ed25519; the .NET 8/9 base library has no Ed25519 type). The target framework is `net8.0-windows` (for the registry).

Not run — check before use.

```csharp
// LicenseClient.cs
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.Win32;
using Org.BouncyCastle.Crypto.Parameters;
using Org.BouncyCastle.Crypto.Signers;

public sealed record LicensePayload(
    int V, string Kid, string Lid, string Email, string Product, string Tier,
    string Machine, DateTimeOffset Issued, DateTimeOffset? UpdatesUntil,
    DateTimeOffset? Expires, DateTimeOffset RefreshAfter);

public enum LicenseState { Free, Pro, ProGrace, NeedsReactivation }

public static class B64Url
{
    public static string Encode(byte[] b) =>
        Convert.ToBase64String(b).TrimEnd('=').Replace('+', '-').Replace('/', '_');

    public static byte[] Decode(string s)
    {
        s = s.Replace('-', '+').Replace('_', '/');
        s += (s.Length % 4) switch { 2 => "==", 3 => "=", _ => "" };
        return Convert.FromBase64String(s);
    }
}

public static class MachineId
{
    // App-specific salt so the hash can't be matched across vendors.
    private const string Salt = "cliphistory-v1";

    public static string Get()
    {
        using var hklm = RegistryKey.OpenBaseKey(RegistryHive.LocalMachine, RegistryView.Registry64);
        using var key = hklm.OpenSubKey(@"SOFTWARE\Microsoft\Cryptography");
        var guid = key?.GetValue("MachineGuid") as string ?? Environment.MachineName;
        var hash = SHA256.HashData(Encoding.UTF8.GetBytes(Salt + guid));
        return B64Url.Encode(hash);
    }
}

public sealed class LicenseClient
{
    // Public keys by key id. Add the new one before rotating on the server.
    private static readonly Dictionary<string, byte[]> PublicKeys = new()
    {
        ["2026-1"] = Convert.FromBase64String("REPLACE_WITH_32_BYTE_PUBLIC_KEY_BASE64="),
    };

    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);
    private static readonly DateTimeOffset BuildDate = new(2026, 11, 27, 0, 0, 0, TimeSpan.Zero);
    private static readonly TimeSpan SubscriptionGrace = TimeSpan.FromDays(14);

    private readonly HttpClient _http = new() { BaseAddress = new Uri("https://licence.example.com/"), Timeout = TimeSpan.FromSeconds(10) };
    private readonly string _path = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "ClipHistory", "license.lic");

    public LicensePayload? Current { get; private set; }

    /// <summary>Offline check. Call at startup; never blocks on network.</summary>
    public LicenseState Evaluate()
    {
        Current = null;
        if (!File.Exists(_path)) return LicenseState.Free;
        var payload = Verify(File.ReadAllText(_path).Trim());
        if (payload is null || payload.Product != "cliphistory") return LicenseState.Free;
        if (payload.Machine != MachineId.Get()) return LicenseState.NeedsReactivation;

        // "1 year of updates": builds released after UpdatesUntil stay Free; older builds stay Pro forever.
        if (payload.UpdatesUntil is { } until && BuildDate > until) return LicenseState.Free;

        Current = payload;
        if (payload.Expires is null) return LicenseState.Pro;                 // perpetual
        var now = DateTimeOffset.UtcNow;
        if (now <= payload.Expires) return LicenseState.Pro;
        if (now <= payload.Expires + SubscriptionGrace) return LicenseState.ProGrace;
        return LicenseState.Free;
    }

    public static LicensePayload? Verify(string licenseFile)
    {
        var parts = licenseFile.Split('.');
        if (parts.Length != 2) return null;
        byte[] body, sig;
        try { body = B64Url.Decode(parts[0]); sig = B64Url.Decode(parts[1]); }
        catch (FormatException) { return null; }

        LicensePayload? p;
        try { p = JsonSerializer.Deserialize<LicensePayload>(body, Json); }
        catch (JsonException) { return null; }
        if (p is null || !PublicKeys.TryGetValue(p.Kid, out var pub)) return null;

        var verifier = new Ed25519Signer();
        verifier.Init(false, new Ed25519PublicKeyParameters(pub, 0));
        verifier.BlockUpdate(body, 0, body.Length);   // verify the exact bytes that were signed
        return verifier.VerifySignature(sig) ? p : null;
    }

    public async Task<(bool ok, string message)> ActivateAsync(string key)
    {
        var res = await _http.PostAsJsonAsync("v1/activate",
            new { key = key.Trim().ToUpperInvariant(), machine = MachineId.Get(), name = Environment.MachineName });
        if (res.StatusCode == System.Net.HttpStatusCode.Conflict)
            return (false, "This key is active on the maximum number of PCs. Deactivate one, or email support for a reset.");
        if (!res.IsSuccessStatusCode) return (false, "That key wasn't recognised. Check for typos, or find it in your receipt email.");
        var file = await res.Content.ReadAsStringAsync();
        if (Verify(file) is null) return (false, "Server returned an invalid licence.");
        Save(file);
        return (true, "Pro unlocked. Thanks for supporting the app!");
    }

    /// <summary>Background refresh. Failures are silent by design.</summary>
    public async Task RefreshIfDueAsync()
    {
        if (Current is null || DateTimeOffset.UtcNow < Current.RefreshAfter) return;
        try
        {
            var res = await _http.PostAsJsonAsync("v1/refresh", new { file = File.ReadAllText(_path) });
            if (res.StatusCode == System.Net.HttpStatusCode.Gone) { File.Delete(_path); Current = null; return; } // refunded/revoked
            if (!res.IsSuccessStatusCode) return;
            var file = await res.Content.ReadAsStringAsync();
            if (Verify(file) is not null) Save(file);
        }
        catch (HttpRequestException) { /* offline: keep working */ }
        catch (TaskCanceledException) { /* timeout: keep working */ }
    }

    public async Task DeactivateThisPcAsync()
    {
        if (!File.Exists(_path)) return;
        try { await _http.PostAsJsonAsync("v1/deactivate", new { file = File.ReadAllText(_path) }); } catch { /* best effort */ }
        File.Delete(_path);
    }

    private void Save(string file)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(_path)!);
        File.WriteAllText(_path, file);
    }
}
```

Usage: call `Evaluate()` synchronously at startup to pick the Free or Pro UI, then `_ = client.RefreshIfDueAsync();` in the background.

## Minimal server (ASP.NET Core minimal API, .NET 8)

NuGet: `BouncyCastle.Cryptography`, `Microsoft.Data.Sqlite`. Host it on a small VPS, Azure App Service, or a container. Put it behind HTTPS. Hosting options are in [[Deploying Backends Docker PaaS and VPS]] and [[ASP.NET Core Minimal API Zero to Deployed]].

Not run — check before use.

```csharp
// Program.cs
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Data.Sqlite;
using Org.BouncyCastle.Crypto.Parameters;
using Org.BouncyCastle.Crypto.Signers;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddRateLimiter(o => o.AddFixedWindowLimiter("lic", opt =>
{
    opt.PermitLimit = 10; opt.Window = TimeSpan.FromMinutes(1); opt.QueueLimit = 0;
}));
var app = builder.Build();
app.UseRateLimiter();

var signingKey = new Ed25519PrivateKeyParameters(Convert.FromBase64String(Environment.GetEnvironmentVariable("LIC_SIGNING_KEY")!), 0);
const string Kid = "2026-1";
var paddleSecret = Environment.GetEnvironmentVariable("PADDLE_WEBHOOK_SECRET")!;
var json = new JsonSerializerOptions(JsonSerializerDefaults.Web);
var cs = "Data Source=licences.db";

using (var db = new SqliteConnection(cs))
{
    db.Open();
    var cmd = db.CreateCommand();
    cmd.CommandText = """
        CREATE TABLE IF NOT EXISTS licences(id TEXT PRIMARY KEY, key_hash TEXT UNIQUE, email TEXT, product TEXT,
          tier TEXT, max_devices INT, updates_until TEXT, expires TEXT, status TEXT, order_id TEXT UNIQUE);
        CREATE TABLE IF NOT EXISTS activations(licence_id TEXT, machine TEXT, name TEXT, first_seen TEXT, last_seen TEXT,
          PRIMARY KEY(licence_id, machine));
        """;
    cmd.ExecuteNonQuery();
}

static string Sha(string s) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(s)));
static string B64U(byte[] b) => Convert.ToBase64String(b).TrimEnd('=').Replace('+', '-').Replace('/', '_');

string Sign(object payload)
{
    var body = JsonSerializer.SerializeToUtf8Bytes(payload, json);
    var s = new Ed25519Signer();
    s.Init(true, signingKey);
    s.BlockUpdate(body, 0, body.Length);
    return B64U(body) + "." + B64U(s.GenerateSignature());
}

// Read one licence row into a record, then close the reader before writing.
static Lic? ReadLic(SqliteCommand q)
{
    using var r = q.ExecuteReader();
    if (!r.Read()) return null;
    return new Lic(r.GetString(0), r.GetString(2), r.GetString(3), r.GetString(4), r.GetInt32(5),
        r.IsDBNull(6) ? null : DateTimeOffset.Parse(r.GetString(6)),
        r.IsDBNull(7) ? null : DateTimeOffset.Parse(r.GetString(7)), r.GetString(8));
}

string IssueFile(Lic l, string machine) => Sign(new
{
    v = 1, kid = Kid, lid = l.Id, email = l.Email, product = l.Product, tier = l.Tier,
    machine,
    issued = DateTimeOffset.UtcNow,
    updatesUntil = l.UpdatesUntil,
    expires = l.Expires,
    refreshAfter = DateTimeOffset.UtcNow.AddDays(7)
});

// POST /v1/activate {key, machine, name}
app.MapPost("/v1/activate", (ActivateReq req) =>
{
    using var db = new SqliteConnection(cs); db.Open();
    var q = db.CreateCommand();
    q.CommandText = "SELECT * FROM licences WHERE key_hash = $k";
    q.Parameters.AddWithValue("$k", Sha(req.Key.Trim().ToUpperInvariant()));
    var lic = ReadLic(q);
    if (lic is null || lic.Status != "active") return Results.NotFound();
    var id = lic.Id; var max = lic.MaxDevices;

    var c = db.CreateCommand();
    c.CommandText = "SELECT COUNT(*) FROM activations WHERE licence_id=$id AND machine<>$m";
    c.Parameters.AddWithValue("$id", id); c.Parameters.AddWithValue("$m", req.Machine);
    if ((long)c.ExecuteScalar()! >= max) return Results.Conflict();      // slot limit reached

    var up = db.CreateCommand();
    up.CommandText = """
        INSERT INTO activations VALUES($id,$m,$n,$t,$t)
        ON CONFLICT(licence_id, machine) DO UPDATE SET last_seen=$t, name=$n
        """;
    up.Parameters.AddWithValue("$id", id); up.Parameters.AddWithValue("$m", req.Machine);
    up.Parameters.AddWithValue("$n", req.Name ?? ""); up.Parameters.AddWithValue("$t", DateTimeOffset.UtcNow.ToString("O"));
    up.ExecuteNonQuery();
    return Results.Text(IssueFile(lic, req.Machine));
}).RequireRateLimiting("lic");

// POST /v1/refresh {file}  -> new file, or 410 if refunded/revoked/deactivated
app.MapPost("/v1/refresh", (FileReq req) =>
{
    var parts = req.File.Split('.');
    if (parts.Length != 2) return Results.BadRequest();
    var body = Convert.FromBase64String(Pad(parts[0]));
    var v = new Ed25519Signer(); v.Init(false, signingKey.GeneratePublicKey());
    v.BlockUpdate(body, 0, body.Length);
    if (!v.VerifySignature(Convert.FromBase64String(Pad(parts[1])))) return Results.BadRequest();
    using var doc = JsonDocument.Parse(body);
    var lid = doc.RootElement.GetProperty("lid").GetString()!;
    var machine = doc.RootElement.GetProperty("machine").GetString()!;

    using var db = new SqliteConnection(cs); db.Open();
    var q = db.CreateCommand();
    q.CommandText = """
        SELECT l.* FROM licences l JOIN activations a ON a.licence_id = l.id
        WHERE l.id=$id AND a.machine=$m AND l.status='active'
        """;
    q.Parameters.AddWithValue("$id", lid); q.Parameters.AddWithValue("$m", machine);
    var lic = ReadLic(q);
    return lic is not null ? Results.Text(IssueFile(lic, machine)) : Results.StatusCode(410);
}).RequireRateLimiting("lic");

// POST /webhooks/paddle  (Paddle Billing)
app.MapPost("/webhooks/paddle", async (HttpRequest http) =>
{
    using var reader = new StreamReader(http.Body);
    var raw = await reader.ReadToEndAsync();
    if (!VerifyPaddle(http.Headers["Paddle-Signature"].ToString(), raw, paddleSecret, TimeSpan.FromSeconds(5)))
        return Results.Unauthorized();

    using var doc = JsonDocument.Parse(raw);
    var type = doc.RootElement.GetProperty("event_type").GetString();
    var data = doc.RootElement.GetProperty("data");
    if (type == "transaction.completed")
    {
        var orderId = data.GetProperty("id").GetString()!;
        // Paddle's transaction carries customer_id; fetch the email via the Customers API (or pass it in custom_data).
        var email = await LookupPaddleCustomerEmail(data.GetProperty("customer_id").GetString()!);
        var key = NewKey();
        using var db = new SqliteConnection(cs); db.Open();
        var ins = db.CreateCommand();
        ins.CommandText = """
            INSERT OR IGNORE INTO licences VALUES($id,$kh,$e,'cliphistory','pro',3,$uu,NULL,'active',$o)
            """;   // OR IGNORE = idempotent on webhook retries
        ins.Parameters.AddWithValue("$id", "lic_" + Guid.NewGuid().ToString("N"));
        ins.Parameters.AddWithValue("$kh", Sha(key)); ins.Parameters.AddWithValue("$e", email);
        ins.Parameters.AddWithValue("$uu", DateTimeOffset.UtcNow.AddYears(1).ToString("O"));
        ins.Parameters.AddWithValue("$o", orderId);
        if (ins.ExecuteNonQuery() == 1) await EmailKey(email, key);
    }
    // Map refunds/chargebacks (adjustment events) to status='refunded' the same way.
    return Results.Ok();
});

app.Run();

static string Pad(string s) { s = s.Replace('-', '+').Replace('_', '/'); return s + (s.Length % 4 == 2 ? "==" : s.Length % 4 == 3 ? "=" : ""); }

static string NewKey()
{
    const string A = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";          // no 0/O/1/I
    var b = RandomNumberGenerator.GetBytes(16);
    var chars = b.Select(x => A[x % A.Length]).ToArray();
    return "VIB-" + string.Join("-", Enumerable.Range(0, 4).Select(i => new string(chars, i * 4, 4)));
}

static bool VerifyPaddle(string header, string rawBody, string secret, TimeSpan tolerance)
{
    string? ts = null; var h1 = new List<string>();
    foreach (var part in header.Split(';'))
    {
        var kv = part.Split('=', 2);
        if (kv.Length != 2) continue;
        if (kv[0] == "ts") ts = kv[1]; else if (kv[0] == "h1") h1.Add(kv[1]);
    }
    if (ts is null || h1.Count == 0 || !long.TryParse(ts, out var unix)) return false;
    if (Math.Abs(DateTimeOffset.UtcNow.ToUnixTimeSeconds() - unix) > tolerance.TotalSeconds) return false;
    var mac = HMACSHA256.HashData(Encoding.UTF8.GetBytes(secret), Encoding.UTF8.GetBytes($"{ts}:{rawBody}"));
    var expected = Encoding.ASCII.GetBytes(Convert.ToHexString(mac).ToLowerInvariant());
    return h1.Any(h => CryptographicOperations.FixedTimeEquals(Encoding.ASCII.GetBytes(h), expected));
}

static Task<string> LookupPaddleCustomerEmail(string customerId) => throw new NotImplementedException("GET /customers/{id} with your Paddle API key");
static Task EmailKey(string email, string key) => throw new NotImplementedException("Send via Postmark/SES/Resend");

record ActivateReq(string Key, string Machine, string? Name);
record FileReq(string File);
record Lic(string Id, string Email, string Product, string Tier, int MaxDevices,
           DateTimeOffset? UpdatesUntil, DateTimeOffset? Expires, string Status);
```

Generating the key pair once (a tiny console app, run on your own machine, and keep the output safe — a password manager or offline backup, never the repo):

Not run — check before use.

```csharp
using Org.BouncyCastle.Crypto.Generators;
using Org.BouncyCastle.Crypto.Parameters;
using Org.BouncyCastle.Security;

var gen = new Ed25519KeyPairGenerator();
gen.Init(new Ed25519KeyGenerationParameters(new SecureRandom()));
var kp = gen.GenerateKeyPair();
Console.WriteLine("PRIVATE (server env LIC_SIGNING_KEY): " + Convert.ToBase64String(((Ed25519PrivateKeyParameters)kp.Private).GetEncoded()));
Console.WriteLine("PUBLIC  (app constant):              " + Convert.ToBase64String(((Ed25519PublicKeyParameters)kp.Public).GetEncoded()));
```

Notes on the server code:
- It's minimal on purpose. Add a deactivate endpoint (delete the activation row after verifying the file), an admin search by email, and backups of `licences.db`.
- Paddle's default 5-second tolerance is strict, so keep the server clock synced (NTP).
- Make webhook handling **idempotent**. MoRs retry deliveries, and `order_id UNIQUE` + `INSERT OR IGNORE` covers it.
- Check the exact payload fields against Paddle's `transaction.completed` reference before you go live.

## Using a provider's licence API instead

### Polar (verified endpoints)

| Operation | From the desktop app (no token) | From your server (token with `license_keys:write`) |
|---|---|---|
| Activate | `POST /v1/customer-portal/license-keys/activate` | `POST /v1/license-keys/activate` |
| Validate | `POST /v1/customer-portal/license-keys/validate` | `POST /v1/license-keys/validate` |
| Deactivate | `POST /v1/customer-portal/license-keys/deactivate` | `POST /v1/license-keys/deactivate` |

- Body fields: `key` and `organization_id` (always). Activate also takes `label`, `conditions` and `meta`. Validate takes `activation_id`, `benefit_id`, `conditions` and `increment_usage`. Deactivate takes `activation_id`.
- A successful validate returns `status: "granted"` plus `expires_at`, `usage` and `activation`. Activate returns an activation object: **store its `id`**. Deactivate returns 204.
- Polar's docs warn never to ship an access token inside a distributed app. Use the customer-portal endpoints from the client.
- Base URL `https://api.polar.sh` (sandbox `https://sandbox-api.polar.sh`; *sandbox host not re-checked*).

Not run — check before use.

```csharp
// Polar from the desktop app (declare `record PolarActivation(string Id);` elsewhere)
var http = new HttpClient { BaseAddress = new Uri("https://api.polar.sh/") };
var act = await http.PostAsJsonAsync("v1/customer-portal/license-keys/activate",
    new { key, organization_id = OrgId, label = Environment.MachineName, meta = new { machine = MachineId.Get() } });
act.EnsureSuccessStatusCode();                       // non-2xx = limit reached or bad key
var activationId = (await act.Content.ReadFromJsonAsync<PolarActivation>())!.Id;
// Later (e.g. weekly, when online):
var val = await http.PostAsJsonAsync("v1/customer-portal/license-keys/validate",
    new { key, organization_id = OrgId, activation_id = activationId });
bool ok = val.IsSuccessStatusCode;                    // then check "status" == "granted"
```

Tip: even with Polar, **cache a result you signed yourself** (or just store the last successful validation date) so the app works offline. Polar's API is not an offline mechanism.

### Keygen (verified endpoints)

- **Validate:** `POST https://api.keygen.sh/v1/accounts/<account>/licenses/actions/validate-key`, **no auth**, with body `{"meta":{"key":"…","scope":{"fingerprint":"<machine hash>"}}}`. The response has `meta.valid` (bool) and `meta.code` (`VALID`, `NO_MACHINE`, `FINGERPRINT_SCOPE_MISMATCH`, `EXPIRED`, `NOT_FOUND`, …). Pass `meta.nonce` to protect against replay.
- **Activate:** `POST /v1/accounts/<account>/machines` with header `Authorization: License <key>` (the policy's auth strategy must be `LICENSE` or `MIXED`). Body: `data.type="machines"`, `attributes.fingerprint/platform/name`, and `relationships.license.data={type:"licenses", id:<licence id from validate>}`. Use JSON:API content types.
- Responses are **signed (Ed25519 by default)**, so you can cache and re-verify them offline. Keygen also offers cryptographic licence/machine files for fully offline use (see its docs).

Typical flow: validate-key with your fingerprint. On `NO_MACHINE` or `FINGERPRINT_SCOPE_MISMATCH`, activate, then validate again.

### Paddle

No licence API. Use the self-hosted server above (webhook → key → activate), or Keygen with a Paddle webhook bridge.

## Why heavy DRM backfires

- **Evidence from games:** an Entertainment Computing study by Volckmann looked at 86 Denuvo-protected Steam games (2014–2022), using reviews and player counts as sales proxies. A crack soon after launch cost about **20% of revenue** on average, with **no measurable loss if protection held 12+ weeks**. The author saw little reason to keep it past about 3 months. Critics point out the proxy data.
- For utilities, that means protection mostly matters at launch, and a $5–30 utility gains little from aggressive DRM.
- What heavy DRM costs you:
  - false positives (reinstalls, new GPU or motherboard, VMs)
  - antivirus flags from obfuscators and packers
  - extra support work and angry Reddit threads
  - on Steam, refunds within 2 hours
- Gaming-utility specific: anything that injects into games or looks like a hook can trip anti-cheat. Avoid kernel drivers, or obfuscation that makes your app look like malware.

## Piracy realism

- In the HN thread "Is anyone making money selling traditional downloadable software?", most developers had made peace with piracy. One called it a cat-and-mouse game with no uncrackable option; another only tries to keep honest users honest.
- Pirates of a $5 tool are rarely lost sales. The real risk is **trojanised cracks** carrying your name. Publish official download hashes and a signed installer.
- The best anti-piracy is a fair price, a free tier that works, fast updates, and the convenience of Steam or the Store.

## Selling the same app through Steam, the Store and your site

One app, three ways to own Pro. Treat each as an **entitlement source** and unlock Pro if any of them says yes.

| Source | How the app checks | Offline behaviour |
|---|---|---|
| Your MoR + licence server | Signed `license.lic` (above) | Fully offline |
| Microsoft Store (Store commerce, durable add-on) | `StoreContext.GetAppLicenseAsync()` → `AddOnLicenses` | Store caches licences (**exact offline window not researched**) |
| Steam (paid app or DLC) | Steamworks: `SteamApps.BIsSubscribedApp` / `BIsDlcInstalled` | Steam offline mode |

Steam rules to respect: Steam buyers must not get a worse deal than key buyers, and Steam keys sold elsewhere follow Valve's key rules ([[Where to Sell Desktop Software]]). If you sell a **Steam build** and a **direct build**, keep them as separate builds with the same feature flags; don't make Steam users type a key.

Microsoft Store add-on check (WPF/WinForms desktop app, packaged with MSIX). Not run — check before use.

```csharp
// StoreEntitlement.cs — needs a Windows 10.0.19041+ TFM, e.g. net8.0-windows10.0.19041.0
using Windows.Services.Store;
using WinRT.Interop;

public static class StoreEntitlement
{
    // Store ID of your durable add-on from Partner Center (placeholder).
    private const string ProAddOnStoreId = "9NXXXXXXXXXX";

    public static async Task<bool> HasProAsync(IntPtr hwnd)
    {
        var ctx = StoreContext.GetDefault();
        InitializeWithWindow.Initialize(ctx, hwnd);           // required in desktop (non-UWP) apps
        StoreAppLicense lic = await ctx.GetAppLicenseAsync();
        foreach (var kv in lic.AddOnLicenses)
        {
            if (kv.Value.SkuStoreId.StartsWith(ProAddOnStoreId) && kv.Value.IsActive) return true;
        }
        return false;
    }
}
```

Steam DLC check with Steamworks.NET. Not run — check before use.

```csharp
// SteamEntitlement.cs — Steamworks.NET; SteamAPI.Init() must have succeeded earlier.
using Steamworks;

public static class SteamEntitlement
{
    private static readonly AppId_t ProDlc = new(1234560); // placeholder DLC AppID

    public static bool HasPro()
    {
        if (!SteamAPI.IsSteamRunning()) return false;      // fall back to other sources
        return SteamApps.BIsDlcInstalled(ProDlc);
    }
}

// App startup: Pro if any entitlement source says yes.
// bool pro = licenseClient.Evaluate() is LicenseState.Pro or LicenseState.ProGrace
//         || SteamEntitlement.HasPro()
//         || await StoreEntitlement.HasProAsync(hwnd);
```

If you sell Pro on Steam as a one-time app purchase (not DLC), use a separate Pro AppID or ship the Steam build with Pro on; check Valve's current guidance on free + paid DLC structures for software (**not researched**).

## Activation limit and key format choices

| Choice | Options | Recommendation |
|---|---|---|
| Key format | Random base32 string; UUID; signed key containing data | Random 20-char base32 with prefix (`VIB-XXXX-XXXX-XXXX-XXXX`); data lives in the signed licence file, not the key |
| Key storage on server | Plain; hashed | **SHA-256 hash** (like a password), so a DB leak doesn't leak keys |
| Device limit | 1 / 3 / 5 / unlimited | **3** for personal; per-seat for business |
| Re-activation same PC | Counts / doesn't | **Doesn't** count |
| Slot recovery | Email support / self-service / auto after N days | Self-service + admin reset + optional 180-day auto free |
| Machine binding | Hardware serials; `MachineGuid` hash | Salted `MachineGuid` hash (privacy, survives hardware swaps) |
| Signature | HMAC (shared secret); RSA; Ed25519 | **Ed25519** (small, fast, public key safe to ship) |
| Online check frequency | Every launch / weekly / never | Weekly soft refresh, failures silent |

## Refunds and chargebacks → revocation

| Provider event | Action on your server |
|---|---|
| Paddle adjustment / refund events | `status = refunded` (or `revoked` for chargebacks) |
| Polar `order.refunded`, `refund.created`, `benefit_grant.revoked` | Same; Polar keys are revoked automatically if `revoke_benefits` was chosen |
| Stripe MP `charge.refunded`, `charge.dispute.created` | Same |
| Dodo / Creem refund and dispute webhooks | Same (**event names not researched**) |

The app finds out on its next successful refresh (`410 Gone`), deletes `license.lic` and drops to Free. Settings and user data stay. See [[Customer Support and Refunds Playbook]] for the human side.

## Decision guide

| Situation | Choose |
|---|---|
| First paid app, want minimum work, happy on one MoR | Polar or Dodo built-in keys, **plus** cache a self-signed proof so the app works offline |
| Selling via Paddle or Stripe MP | Self-hosted signed licences (this note) or Keygen |
| Several products, want dashboards, no server to run | **Keygen** (free Dev tier up to 100 ALUs; paid tiers for more) |
| Want zero vendor lock-in and full control | **Self-hosted** server above (SQLite on a small VPS) |
| Air-gapped or privacy-critical users | Offline licence files only; activation by email/portal if needed |
| Steam-only gaming tool | Steam ownership; no keys at all |
| Moving off Lemon Squeezy | Import existing keys unchanged into Keygen or your server; ship an update that validates against both until 2027-03-31 |

## Worked example

What licensing costs and protects for the example projects. Fees and dates as of 2026-11-28; £1 = $1.27 is an assumption. Not legal or tax advice.

**Clipboard-history tray tool (Pro £5.99 / $6.99 / €6.99 one-time direct, $6.99 on Steam)**

| Item | Number | Notes |
|---|---|---|
| Payout per direct sale (Paddle) | UK ≈ £4.30; US ≈ $6.14 (≈ £4.83); Germany ≈ €5.06 | UK: £5.99 − £1.00 VAT − £0.30 − £0.39. US: no VAT, sales tax added on top by the MoR. Paddle wants bespoke pricing under $10, so confirm the real fee. The rows below use the UK figure as the cautious case |
| Direct sales per month | 60 | Illustration |
| Licence server: small VPS running the ASP.NET Core server + SQLite | about £5 / $6 / €6 a month (**unverified**, depends on host) | Covers every product you sell |
| Licensing cost per sale | £5 ÷ 60 ≈ **£0.08** | ≈ 1.9% of the payout |
| Keygen Dev tier instead | Free up to **100 ALUs** | At 60 new buyers a month you pass 100 active licensed users in under 2 months, then need a paid tier (prices **unverified**) |
| Steam copies | No licence server needed | Steam ownership is the entitlement; $6.99 → $4.89 ≈ £3.85 |

**Why not heavy DRM for this app:** if 30 people a month used a crack (half as many as the 60 who buy), and half of them would otherwise have paid, the loss is 30 × 0.5 = 15 sales × £4.30 ≈ £65 a month. A packer or obfuscator that triggers one antivirus false positive can cost more than that in lost free installs and support time ([[Antivirus False Positives]]). A signed installer and published hashes ([[Code Signing and SmartScreen]]) protect buyers from trojanised cracks, which is the real risk.

**Refunds and chargebacks:**
- Through **Paddle** (MoR), Paddle handles chargebacks; its pricing page shows no separate chargeback fee. Your server still gets the adjustment webhook and sets the licence to `refunded`, so Pro drops off at the next refresh.
- If you ever take card payments **directly with Stripe** (not as MoR), a dispute costs **£20** on a UK account (US accounts: $15; EU accounts: around €20 — check your Stripe pricing page), plus on UK accounts another £20 "countered" fee if you respond (refunded if you win). On a £5.99 sale a lost dispute costs you the £5.99 plus £20, which is why the activation limit and fraud screening matter more at low prices.

**Notes app with cloud sync (Pro £24.99 / $29.99 / €27.99 a year or £59 lifetime; Business £3 per user per month ex VAT)**

| Choice | Setting | Why |
|---|---|---|
| Model | **User-locked** for sync (account login) + signed file for offline Pro features | Sync needs an account anyway; notes must open offline |
| Device limit | Unlimited devices for the same person (Obsidian/Bitwarden-style) | The notes are personal; per-device limits annoy |
| Yearly plan | `expires` = renewal date + 14-day grace | A missed renewal email doesn't break a trip abroad |
| Lifetime | `expires: null`, `tier: "pro"` | £45.83 payout once from a UK buyer (after £9.83 VAT and £3.34 Paddle) |
| Lapsed or refunded | Drop to Free; notes open, export works | Never hold the user's data hostage |
| Business | Per-seat licence with an `org` field and seat count | 10 seats = £360 a year ex VAT; see [[Selling to Businesses]] |

**Lemon Squeezy migration timeline** (only if any product used it): no new sign-ups since 2026-11-16; payments stop 2027-03-31. Export keys now, import them into Keygen or the self-hosted server with the same key strings, and ship an app update that accepts both well before March 2027. Third-party guides say keys and affiliates don't migrate to Stripe Managed Payments automatically.

## Entitlements beyond desktop licences

The signed-licence design above is for apps that must work offline. Other product types check ownership differently; the rule "the server decides, the client displays" holds everywhere.

| Product | Source of truth | Check | Anti-abuse |
|---|---|---|---|
| Desktop app | Signed licence file (Ed25519) + licence server | Offline verify; periodic refresh for subscriptions | Activation limits, revocation on refund |
| Steam build | Steam ownership | Steamworks API (`ISteamApps::BIsSubscribedApp` / DLC checks) | Steam DRM optional |
| Discord bot | Discord entitlements (Premium Apps) and your own table (website purchases) | Interaction `entitlements` + DB lookup on every premium command | Server-side only; nothing in client state ([[Free vs Pro Feature Splits]]) |
| Roblox | Roblox ownership | `UserOwnsGamePassAsync` (cache per session), `ProcessReceipt` for products | Never trust RemoteEvent arguments for ownership ([[Monetisation]]) |
| SaaS / web | Subscription state from MoR webhooks | Session middleware reads entitlement | Rate limits, seat checks ([[Selling to Businesses]]) |
| Mobile | App Store / Play receipts → your server or RevenueCat | Server-verified entitlements | Per-source revocation ([[Mobile Companion App Selling Tied to a Desktop Licence]]) |

## Common AI mistakes

| Mistake an AI makes | Correct approach |
|---|---|
| Shipping the signing private key inside the app | Only the public key ships; the private key stays on the server or offline |
| HMAC "licence keys" verified client-side with a secret in the binary | Asymmetric signatures (Ed25519) so the app can verify but not forge |
| Online check on every launch with no offline grace | Offline-first; grace period for subscriptions |
| Heavy DRM, kernel drivers or obfuscation that trips antivirus | Light licensing; accept some piracy; focus on making buying easy |
| Key stored in plain text in the registry and reused across machines unchecked | Bind activations to a device fingerprint hash with limits and self-service deactivation |
| Relying on a provider's licence API with no export | Own licence DB or a documented export path (Lemon Squeezy keys did not migrate) |
| Trusting client-side `isPro` in bots, Roblox or web apps | Server-side entitlement checks |

## What great looks like

A licensing system is ready when:
- [ ] Purchase → webhook (signature verified, idempotent) → licence/entitlement → activation → offline verify → refund revoke all work end to end.
- [ ] The app works offline for a stated grace period, and lapsed/refunded states fall back to Free without data loss.
- [ ] Private keys are off the client; keys can be rotated.
- [ ] Users can see and free their own activations.
- [ ] The licence store can survive a payment-provider change (own DB, export tested).
- [ ] Platform-specific ownership (Steam, Discord, Roblox, app stores) is checked server-side.

## Pitfalls

| Mistake | Fix |
|---|---|
| Private signing key in the repo or app | Server env var / secret store only; app ships the public key |
| App blocks on network at startup | `Evaluate()` is offline; refresh runs in the background |
| Revoking on a failed refresh | Only revoke on an explicit `410` from a successful call |
| Counting re-activations of the same PC | Upsert on `(licence, machine)` |
| Sending raw hardware serials | Hash `MachineGuid` with an app-specific salt |
| Non-idempotent webhook handler | Unique `order_id` + `INSERT OR IGNORE` |
| Paddle signature check fails randomly | Keep the server clock on NTP (5-second tolerance) |
| Obfuscator/packer to stop cracks | Causes antivirus false positives ([[Antivirus False Positives]]); don't |
| Locking the vault when a licence lapses | Pro features off, data readable and exportable |
| No `kid` in the payload | You can't rotate keys later; include it from v1 |
| Shipping a Polar/Gumroad access token in the app | Use the customer-portal (public) endpoints from the client |

## Checklist

- [ ] Key pair generated offline; private key in secret store; public key compiled in with a `kid`
- [ ] Purchase → webhook (signature verified) → key email works end to end
- [ ] Activation limit enforced; same-PC re-activation free; self-service deactivate works
- [ ] Offline: unplug network, restart, Pro still works
- [ ] Windows reinstall → "Re-activate" → one click works
- [ ] Refund in sandbox → next refresh drops to Free, data intact
- [ ] Subscription past expiry offline → 14-day grace → Free
- [ ] `licences.db` backed up nightly
- [ ] Admin search by email/order ID
- [ ] Rate limiting on `/v1/activate` and `/v1/refresh`

## Key takeaways

- Use Ed25519-signed licence files bound to a hashed machine ID, verified offline, plus light online activation (3 slots, self-service reset).
- Grace: perpetual licences never need the network; subscriptions get 14 days; revocation only happens on a successful refresh.
- Keep licensing independent of the payment processor (self-hosted or Keygen). Polar/Gumroad keys are convenient but tie you to them.
- Never lock users out of their own data.
- DRM pays off only in the launch window, if at all.

## FAQ

**Can someone crack a £5.99 tray tool?**
Yes. .NET assemblies decompile easily and any `IsPro` check can be patched out. The goal is to stop casual key-sharing and keep honest people honest; a fair £5.99 price and a useful free tier do more than DRM.

**What happens if my licence server goes down?**
Nothing visible for perpetual licences: validation is offline and refresh failures are silent. Only new activations fail until it's back, so keep a status message on your support page and back up `licences.db` nightly.

**How many PCs should one licence cover?**
3 for a personal licence, with free re-activation on the same PC and self-service deactivation. Per-seat for business buyers ([[Selling to Businesses]]).

**Should I use Keygen, Polar keys or my own server?**
Polar or Dodo keys if you're happy staying on one MoR; Keygen if you want hosted dashboards that survive a processor switch; your own server for zero lock-in. The Lemon Squeezy shutdown (payments stop 2027-03-31) shows why provider-independent licensing is safer.

**Do I need licence keys on Steam?**
No. Steam ownership (`ISteamApps`) is the entitlement, and Steam's refund rule (14 days, under 2 hours played) covers trials. Don't make Steam buyers type a key.

**Should a licence check in an app that holds sensitive data send anything about that data?**
No. Send only the licence file and the salted machine hash; never note titles, item counts or email addresses beyond what the licence already holds. See [[Postmortems - Security Breaches in Password Managers and Auth]] for what leaked metadata has cost others.

**What should happen on a refund?**
The MoR webhook sets the licence to `refunded`; the app finds out on its next successful refresh (`410 Gone`) and drops to Free with settings and data intact ([[Customer Support and Refunds Playbook]]).

**Is collecting a machine ID personal data?**
Under UK and EU GDPR, probably yes when linked to a buyer's email; under US state privacy laws (e.g. California's CCPA) device identifiers count too once the law applies to you. Hash it with an app-specific salt, say so in your privacy notice, and keep it only as long as the licence exists. UK sellers also usually owe the ICO data protection fee (tier 1 is £52 a year); the US and most EU countries have no equivalent fee. Not legal advice; see [[Legal and Ops for Indie Software]].

## Unverified / changes fast

- Keygen Std 1–5 and Ent 1–3 prices (the pricing slider didn't load on 2026-11-27; third-party listings say roughly $49–$399/month, unmatched to tiers).
- Keygen EE self-hosted price (not shown).
- Gumroad licence API details (from a third-party mirror of its docs).
- Polar sandbox host `https://sandbox-api.polar.sh` (not re-checked).
- Dodo and Creem licence/webhook API details.
- Microsoft Store offline licence caching window; Steam free-app + paid-DLC rules for software.
- Code in this note has not been compiled; check package versions (BouncyCastle.Cryptography, Microsoft.Data.Sqlite, Steamworks.NET, Windows SDK projections) before use.
- VPS cost (about £5 a month) and the piracy-loss illustration in the worked example are estimates, **unverified**.

## Real-world references

- [[Reference Repos - Security and Password Apps]] — open-source vaults and how they gate paid features.
- [[Postmortems - Security Breaches in Password Managers and Auth]] — what goes wrong when a security app's server side leaks.
- [[Postmortems - Supply Chain and Update Failures]] — signed updates and why trojanised builds hurt.
- [[Standards, RFCs and Specs Every App Developer Meets]] — Ed25519 (RFC 8032), JSON and base64url specs used by the licence file.
- [[Architecture Case Studies - Desktop, Editors and Security Apps]] — how desktop apps structure offline entitlement.
- Keygen licensing models: https://keygen.sh/docs/choosing-a-licensing-model/
- Paddle webhook signature verification: https://developer.paddle.com/webhooks/signature-verification
- Lemon Squeezy 2026 update (shutdown dates): https://www.lemonsqueezy.com/blog/2026-update

## Sources

- https://keygen.sh/pricing
- https://keygen.sh/docs/choosing-a-licensing-model/
- https://keygen.sh/docs/api/licenses/
- https://keygen.sh/docs/api/authentication/
- https://keygen.sh/docs/api/signatures/
- https://polar.sh/docs/features/benefits/license-keys
- https://polar.sh/docs/features/benefits/validate-license-keys
- https://polar.sh/docs/features/refunds
- https://developer.paddle.com/webhooks/signature-verification
- https://developer.paddle.com/webhooks/transactions/transaction-completed
- https://mintlify.com/cryptlex/third-party-integrations/integrations/paddle
- https://www.mintlify.com/antiwork/gumroad/api/licenses/verify
- https://gumroad.com/help/article/76-license-keys
- https://docs.lemonsqueezy.com/help/licensing/license-api
- https://mjtsai.com/blog/2026/11/19/lemon-squeezy-shutting-down/
- https://rectangleapp.com/pro
- https://www.tomshardware.com/video-games/publishers-face-20-percent-game-revenue-reduction-if-denuvo-drm-is-cracked-quickly-according-to-new-study
- https://news.ycombinator.com/item?id=42764185
- https://store.steampowered.com/steam_refunds/
- https://keygen.sh/pricing/ — re-checked 2026-11-27: Dev tier free up to 100 ALUs and 10 releases, offline licences on all tiers, CE free to self-host; Std/Ent prices not shown
- https://dodopayments.com/pricing — licence keys included (2026-11)
- https://www.lemonsqueezy.com/blog/2026-update — shutdown 2027-03-31 (2026-11)
- https://learn.microsoft.com/en-us/windows/uwp/monetize/in-app-purchases-and-trials — StoreContext licensing (not re-checked this pass)
- https://partner.steamgames.com/doc/api/ISteamApps — ownership/DLC checks (not re-checked this pass)
- https://stripe.com/gb/pricing — dispute £20 + £20 countered fee (shared fact sheet, 2026-11-28)
- https://www.paddle.com/pricing — 5% + 50¢, chargeback handling included, no separate fee shown (fact sheet, 2026-11-28)
- https://ico.org.uk/for-organisations/data-protection-fee/ — tier 1 £52 (fact sheet, 2026-11-28)

## Related

- [[Selling Apps MOC]]
- [[Free vs Pro Feature Splits]]
- [[Where to Sell Desktop Software]]
- [[Payment Providers Compared - Fees Table]]
- [[Subscriptions vs One-Time vs Lifetime Deals]]
- [[Customer Support and Refunds Playbook]]
- [[Crypto Libraries - Don't Roll Your Own]]
- [[Antivirus False Positives]]
- [[Code Signing and SmartScreen]]
- [[Keys, Cost Control and Abuse Prevention for Paid Apps]]
- [[Mobile Companion App Selling Tied to a Desktop Licence]] — why a licence key can't unlock an iOS app, and the entitlement-sync design
- [[Selling to Businesses]] — organisation and site licence payloads
- [[Discord Bot Monetisation and Growth]]
- [[Monetisation]]
