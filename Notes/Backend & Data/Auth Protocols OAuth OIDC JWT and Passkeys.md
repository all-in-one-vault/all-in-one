---
created: 2026-11-27
updated: 2026-12-01
tags: [software, backend, auth]
source: claude-chat
cssclasses: [sec-backend]
type: guide
summary: "OAuth 2.1/OIDC explained plainly, a complete PKCE + loopback sign-in for WPF/WinUI (RFC 8252), token storage and refresh on Windows, device flow for CLIs, JWT pitfalls, and passkeys with ASP.NET Core Identity in .NET 10."
use-when: ["adding 'sign in to sync' to a desktop app", "validating access tokens in an API", "storing and refreshing tokens on Windows", "adding passkeys to an ASP.NET Core app", "signing in from a CLI tool without a browser callback"]
stack: [csharp, dotnet, aspnet-core, wpf, oauth, oidc, webauthn]
level: intermediate
verified: 2026-11-27
---

# Auth Protocols OAuth OIDC JWT and Passkeys

> [!summary] TL;DR
> - Desktop sign-in = **authorization code + PKCE (S256) + system browser + `http://127.0.0.1:<random port>/callback`** (RFC 8252). No embedded WebViews, no client secrets in the app, no password grant.
> - OAuth 2.1 is still an Internet-Draft, but its rules (PKCE always, no implicit/password grants, exact redirect matching) plus the OAuth Security BCP (**RFC 9700**, Jan 2025) are what to follow today.
> - APIs accept **access tokens** (not id_tokens): validate signature, `iss`, `aud`, `exp`, and **pin algorithms**. Keep access tokens 5–15 min and keep a server-side kill switch.
> - Store refresh tokens with **DPAPI** or Windows Credential Manager, rotate them, and refresh in a `DelegatingHandler`.
> - **.NET 10 Identity has built-in passkeys** (set `ServerDomain`). Use fido2-net-lib if you need PRF (encryption keys derived from a passkey).
> - For end-to-end encrypted apps (private notes, file encryptors, password managers), login proves *who* you are to the sync server; it must **never** be the encryption key.

## Use this note when
- You're adding accounts to a WPF/WinUI/Tauri app and want the standard, safe sign-in flow.
- You're wiring `AddJwtBearer` in an API and want to know what to validate.
- You're deciding whether to run auth yourself (Identity, OpenIddict, Keycloak) or rent it.
- Wrong note? Which hosted provider to pick and what it costs: [[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]]. BaaS auth with row-level security: [[Backend Services and Auth]]. Licence keys without accounts: [[Licensing and Anti-Piracy]] and [[Licence Server and Activation Backend]]. Passkeys inside a password manager product: [[Password Manager Features - Generator, Breach Check, TOTP, Passkeys]].

## The pieces

| Term | Plain meaning |
|---|---|
| **OAuth 2.x** | How an app gets an **access token** to call an API on a user's behalf. It's authorisation, not login |
| **OpenID Connect (OIDC)** | A layer on OAuth that adds **login**: an `id_token` (a JWT about the user), a `userinfo` endpoint, and discovery at `/.well-known/openid-configuration` |
| **Authorization server / IdP** | Issues tokens. Yours (OpenIddict, Keycloak, Zitadel, Authentik) or hosted (Auth0, Entra External ID, Clerk…) |
| **Resource server** | Your API. It validates access tokens |
| **Public client** | An app that **can't keep a secret**: every desktop, mobile and SPA app. Never embed a client secret in your WPF app |
| **Confidential client** | A server that can keep a secret (your web backend, a BFF) |
| **PKCE** | A per-login secret (`code_verifier`) whose hash goes in the first request and whose raw value goes in the token request. Stops a stolen auth code being redeemed |
| **Refresh token** | Long-lived and gets new access tokens. Must be stored securely and ideally **rotated** on every use |
| **Scopes** | What the token may do (`openid profile email offline_access api.sync`). `offline_access` asks for a refresh token |
| **Audience (`aud`)** | Which API the token is for. Your API rejects tokens for other audiences |
| **JWKS** | The IdP's public signing keys at a URL, found via discovery. APIs fetch and cache them |
| **DPoP** (RFC 9449) | Binds tokens to a key the client holds, so a stolen token is useless elsewhere. Optional; growing support |

## The flows you'll actually use

| Flow | Who | Notes |
|---|---|---|
| **Authorization code + PKCE** | Desktop, mobile, SPA, web | The default for users |
| **Refresh token** | Same clients, later | Rotation + reuse detection recommended |
| **Client credentials** | Server-to-server (a job calling your API) | Needs a confidential client |
| **Device authorization grant** (RFC 8628) | CLI tools, TV-like devices, game consoles | User types a code on another device |
| ~~Implicit~~, ~~Password (ROPC)~~ | Nobody | Removed in OAuth 2.1 |

## OAuth 2.1 status (Nov 2026)

OAuth 2.1 is still an IETF **Internet-Draft** (an earlier pass recorded draft-ietf-oauth-v2-1-17, dated 31 Oct 2026, with the charter targeting IESG submission in Dec 2026; *not re-checked this pass*). It would obsolete RFC 6749 and RFC 6750, and mostly codifies existing best practice from the **OAuth 2.0 Security Best Current Practice, RFC 9700** (published January 2025):

| Change vs OAuth 2.0 | What it means for you |
|---|---|
| **PKCE required** for the authorization code flow | Always send `code_challenge` + `code_challenge_method=S256` |
| **Implicit grant removed** | No tokens in URL fragments. Use code + PKCE |
| **Password grant removed** | Don't collect the user's password in your app and post it to the token endpoint |
| **Exact redirect URI matching** (except the loopback port) | Register `http://127.0.0.1/callback`. The port may vary at runtime |
| Limits on refresh tokens for public clients | Expect sender-constraining (DPoP) or rotation |
| Bearer tokens not in query strings | Except where unavoidable (SignalR/WebSockets) and then short-lived |

## Desktop apps: RFC 8252 rules

From RFC 8252 (OAuth for Native Apps):
- **Use the external system browser.** Embedded WebViews MUST NOT be used for authorization requests, because the host app could capture credentials and cookies (§8.12). The user also gets their password manager, passkeys and existing sessions. Google and others actively block sign-in from embedded WebViews.
- **Loopback redirect** (§7.3): `http://127.0.0.1:{port}/{path}`, or `http://[::1]:{port}/…`, on an ephemeral port.
  - `localhost` is **not recommended** (§8.3).
  - Authorization servers **must accept any port** for loopback redirects.
  - Listen only on the loopback interface, and only for the duration of the request.
- **Private-use URI schemes** are the alternative (`com.example.myapp:/oauth2redirect`) (§7.1). They must be based on a reverse domain you control. Other apps can register the same scheme, which is why PKCE is required. On Windows, register the scheme under `HKCU\Software\Classes` and forward the URL to the running instance (see [[Tray Startup Single Instance and Hotkeys]]).
- **PKCE is mandatory** for native public clients (§6, §8.1).

Check that your IdP allows loopback redirects with any port for public clients. Most OIDC servers do, but configuration names differ (*not verified per vendor*).

```mermaid
sequenceDiagram
    participant App as WPF app
    participant B as System browser
    participant IdP as OIDC provider
    participant API as Your API
    App->>App: make verifier, challenge, state; listen on 127.0.0.1:random
    App->>B: open /authorize?code_challenge=...&redirect_uri=http://127.0.0.1:port/callback
    B->>IdP: user signs in (password manager, passkey, MFA)
    IdP->>B: 302 to http://127.0.0.1:port/callback?code=..&state=..
    B->>App: GET /callback (loopback listener)
    App->>IdP: POST /token code + code_verifier
    IdP-->>App: access_token (+ refresh_token, id_token)
    App->>API: Authorization: Bearer access_token
```

### Complete loopback + PKCE sign-in (C#, no extra packages)

Not run — check before use.
```csharp
using System.Diagnostics;
using System.Net;
using System.Net.Http.Json;
using System.Net.Sockets;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json.Serialization;
using System.Web;

public sealed record OidcConfig(string AuthorizeEndpoint, string TokenEndpoint, string ClientId, string Scope);

public sealed record TokenResponse(
    [property: JsonPropertyName("access_token")] string AccessToken,
    [property: JsonPropertyName("refresh_token")] string? RefreshToken,
    [property: JsonPropertyName("id_token")] string? IdToken,
    [property: JsonPropertyName("expires_in")] int ExpiresIn);

public static class DesktopSignIn
{
    public static async Task<TokenResponse> SignInAsync(OidcConfig cfg, HttpClient http, CancellationToken ct)
    {
        // 1. PKCE + state
        string verifier  = B64Url(RandomNumberGenerator.GetBytes(32));
        string challenge = B64Url(SHA256.HashData(Encoding.ASCII.GetBytes(verifier)));
        string state     = B64Url(RandomNumberGenerator.GetBytes(16));

        // 2. Loopback listener on an ephemeral port, 127.0.0.1 only (RFC 8252 §7.3, §8.3)
        var listener = new TcpListener(IPAddress.Loopback, 0);
        listener.Start();
        int port = ((IPEndPoint)listener.LocalEndpoint).Port;
        string redirectUri = $"http://127.0.0.1:{port}/callback";

        try
        {
            // 3. Open the user's default browser (never an embedded WebView)
            string url = cfg.AuthorizeEndpoint +
                "?response_type=code" +
                "&client_id=" + Uri.EscapeDataString(cfg.ClientId) +
                "&redirect_uri=" + Uri.EscapeDataString(redirectUri) +
                "&scope=" + Uri.EscapeDataString(cfg.Scope) +          // "openid profile offline_access api"
                "&code_challenge=" + challenge +
                "&code_challenge_method=S256" +
                "&state=" + state;
            Process.Start(new ProcessStartInfo(url) { UseShellExecute = true });

            // 4. Wait for the browser to hit the redirect (time out after 5 minutes)
            using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
            timeout.CancelAfter(TimeSpan.FromMinutes(5));
            using TcpClient client = await listener.AcceptTcpClientAsync(timeout.Token);
            await using NetworkStream stream = client.GetStream();
            using var reader = new StreamReader(stream, leaveOpen: true);
            string requestLine = await reader.ReadLineAsync(timeout.Token) ?? "";   // GET /callback?code=..&state=.. HTTP/1.1
            string target = requestLine.Split(' ') is [_, var t, ..] ? t : "/";
            var query = HttpUtility.ParseQueryString(new Uri("http://127.0.0.1" + target).Query);

            bool ok = query["state"] == state && query["code"] is not null && query["error"] is null;
            await WriteHtmlAsync(stream, ok ? "Signed in. You can close this tab and return to the app."
                                            : "Sign-in failed. Return to the app and try again.", timeout.Token);
            if (!ok) throw new InvalidOperationException($"Sign-in failed: {query["error"] ?? "state mismatch"}");

            // 5. Exchange the code + verifier for tokens
            using var resp = await http.PostAsync(cfg.TokenEndpoint, new FormUrlEncodedContent(new Dictionary<string, string>
            {
                ["grant_type"]    = "authorization_code",
                ["code"]          = query["code"]!,
                ["redirect_uri"]  = redirectUri,
                ["client_id"]     = cfg.ClientId,
                ["code_verifier"] = verifier,
            }), ct);
            resp.EnsureSuccessStatusCode();
            return (await resp.Content.ReadFromJsonAsync<TokenResponse>(ct))!;
        }
        finally { listener.Stop(); }
    }

    static async Task WriteHtmlAsync(Stream s, string message, CancellationToken ct)
    {
        string html = $"<!doctype html><meta charset=utf-8><title>MyApp</title><p>{WebUtility.HtmlEncode(message)}</p>";
        string head = $"HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {Encoding.UTF8.GetByteCount(html)}\r\nConnection: close\r\n\r\n";
        await s.WriteAsync(Encoding.UTF8.GetBytes(head + html), ct);
    }

    static string B64Url(byte[] b) => Convert.ToBase64String(b).TrimEnd('=').Replace('+', '-').Replace('/', '_');
}
```

Notes on this code:
- Browsers sometimes open a second connection (favicon, pre-connect). The listener accepts one connection; if you see empty request lines, loop `AcceptTcpClientAsync` until a line contains `/callback`.
- Read the endpoints from discovery (`/.well-known/openid-configuration`) at runtime rather than hard-coding them.
- Bring the app window back to the front after sign-in (`Activate()`), since the browser had focus.

### After sign-in
- **Validate the `id_token`** if you use it for identity (signature via JWKS, `iss`, `aud` = your client_id, `exp`, `nonce` if you sent one). A maintained library is safer than hand-rolling this. The *OidcClient* library from the IdentityModel/Duende family is a common choice for .NET desktop apps; check its current package name and licence.
- **Store the refresh token** encrypted with DPAPI (`ProtectedData.Protect(..., DataProtectionScope.CurrentUser)`), or in Windows Credential Manager. Never in plain settings JSON (see [[Local Data Storage and Encryption]]).
- **Refresh** with `grant_type=refresh_token` shortly before expiry. If the server rotates refresh tokens, save the new one atomically. Losing it logs the user out; reusing an old one may revoke the whole family.
- **Sign out:** delete local tokens, call the IdP's revocation endpoint (RFC 7009) if it has one, and optionally open its end-session URL.
- Wire the bearer token into `HttpClient` with a `DelegatingHandler` that refreshes on 401 once, then asks the user to sign in again.

Not run — check before use.
```csharp
// Token storage with DPAPI (Windows only; System.Security.Cryptography.ProtectedData package on .NET 5+)
using System.Security.Cryptography;
using System.Text;

public sealed class TokenStore(string path)   // e.g. %LOCALAPPDATA%\MyApp\tokens.bin
{
    private static readonly byte[] Entropy = "MyApp.tokens.v1"u8.ToArray();   // not a secret; binds blobs to this app

    public void Save(string refreshToken)
    {
        var blob = ProtectedData.Protect(Encoding.UTF8.GetBytes(refreshToken), Entropy, DataProtectionScope.CurrentUser);
        var tmp = path + ".tmp";
        File.WriteAllBytes(tmp, blob);
        File.Move(tmp, path, overwrite: true);                 // atomic replace: never lose a rotated token
    }

    public string? Load()
    {
        if (!File.Exists(path)) return null;
        try { return Encoding.UTF8.GetString(ProtectedData.Unprotect(File.ReadAllBytes(path), Entropy, DataProtectionScope.CurrentUser)); }
        catch (CryptographicException) { return null; }      // different user/machine: sign in again
    }

    public void Clear() { if (File.Exists(path)) File.Delete(path); }
}
```

Not run — check before use.
```csharp
// A DelegatingHandler that attaches the access token, refreshes once on 401, and serialises refreshes
public sealed class AuthHandler(ITokenProvider tokens) : DelegatingHandler
{
    protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage req, CancellationToken ct)
    {
        req.Headers.Authorization = new("Bearer", await tokens.GetAccessTokenAsync(ct));
        var resp = await base.SendAsync(req, ct);
        if (resp.StatusCode != System.Net.HttpStatusCode.Unauthorized) return resp;

        resp.Dispose();
        if (!await tokens.TryRefreshAsync(ct)) { tokens.RaiseSignInRequired(); return new(System.Net.HttpStatusCode.Unauthorized); }
        var retry = await CloneAsync(req);                       // request content can be sent only once
        retry.Headers.Authorization = new("Bearer", await tokens.GetAccessTokenAsync(ct));
        return await base.SendAsync(retry, ct);
    }

    static async Task<HttpRequestMessage> CloneAsync(HttpRequestMessage r)
    {
        var c = new HttpRequestMessage(r.Method, r.RequestUri) { Version = r.Version };
        if (r.Content is not null)
        {
            var bytes = await r.Content.ReadAsByteArrayAsync();
            c.Content = new ByteArrayContent(bytes);
            foreach (var h in r.Content.Headers) c.Content.Headers.TryAddWithoutValidation(h.Key, h.Value);
        }
        foreach (var h in r.Headers) c.Headers.TryAddWithoutValidation(h.Key, h.Value);
        return c;
    }
}

public interface ITokenProvider
{
    Task<string> GetAccessTokenAsync(CancellationToken ct);   // refresh proactively ~60 s before expiry
    Task<bool> TryRefreshAsync(CancellationToken ct);        // guard with a SemaphoreSlim so parallel 401s refresh once
    void RaiseSignInRequired();
}
// Register: services.AddHttpClient("api", c => c.BaseAddress = new("https://api.example.com/")).AddHttpMessageHandler<AuthHandler>();
```

### Device authorization grant (CLI tools)

Not run — check before use.
```csharp
// RFC 8628: show a code, poll the token endpoint until the user approves on another device
var start = await http.PostAsync(cfg.DeviceAuthorizationEndpoint, new FormUrlEncodedContent(new Dictionary<string, string>
{
    ["client_id"] = cfg.ClientId, ["scope"] = "openid offline_access api"
}), ct);
var d = (await start.Content.ReadFromJsonAsync<JsonElement>(ct))!;
Console.WriteLine($"Open {d.GetProperty("verification_uri").GetString()} and enter {d.GetProperty("user_code").GetString()}");

var interval = TimeSpan.FromSeconds(d.TryGetProperty("interval", out var i) ? i.GetInt32() : 5);
while (true)
{
    await Task.Delay(interval, ct);
    var poll = await http.PostAsync(cfg.TokenEndpoint, new FormUrlEncodedContent(new Dictionary<string, string>
    {
        ["grant_type"] = "urn:ietf:params:oauth:grant-type:device_code",
        ["device_code"] = d.GetProperty("device_code").GetString()!,
        ["client_id"] = cfg.ClientId
    }), ct);
    var body = await poll.Content.ReadFromJsonAsync<JsonElement>(ct);
    if (poll.IsSuccessStatusCode) { /* save tokens */ break; }
    var err = body.GetProperty("error").GetString();
    if (err == "slow_down") interval += TimeSpan.FromSeconds(5);
    else if (err != "authorization_pending") throw new InvalidOperationException(err);
}
```

See [[CLI Tools Build Guide]] for where to store the token on disk.

### End-to-end encrypted apps (private notes, file encryptors, password managers)
- The OIDC login proves *who* the user is to the sync server. It must **not** be the key that decrypts the user's data.
- Derive encryption keys locally from a separate secret (a passphrase or a passkey PRF, see below), so the server only ever stores ciphertext ([[Password Manager Architecture]] walks through the full design for the strictest case).
- An attacker who takes over the account (phished OIDC login) should get only ciphertext. Require re-entering the passphrase for exports and for adding a new device.

## Validating tokens in your API

`AddJwtBearer` with `Authority` + `Audience` fetches discovery and JWKS and checks signature, issuer, audience and lifetime. Things to add:

| Setting | Value | Why |
|---|---|---|
| `MapInboundClaims` | `false` | Keep `sub`, `scope`, `role` as issued |
| `TokenValidationParameters.ValidAlgorithms` | `["RS256", "ES256"]` | Block algorithm confusion |
| `TokenValidationParameters.ClockSkew` | 1 min | Default 5 min extends every token |
| `RequireHttpsMetadata` | `true` (default) | Never fetch keys over HTTP |
| Scope policy | `p.RequireAssertion(c => c.User.FindFirst("scope")?.Value.Split(' ').Contains("api.sync") == true)` | Least privilege per endpoint |
| Kill switch | Check `users.disabled_at` / `token_version` on sensitive endpoints | JWTs aren't revocable |

RFC 9068 defines a standard JWT access-token profile (`typ: at+jwt`). Some IdPs issue opaque access tokens instead; then you call the introspection endpoint (RFC 7662) or ask the IdP for JWTs for your API audience.

## JWT pitfalls (and the fix for each)

| Pitfall | Fix |
|---|---|
| Accepting whatever `alg` the token header says (incl. `none`, or HS256 signed with your public key) | Pin `ValidAlgorithms` (`RS256`/`ES256`) |
| Not checking `iss`, `aud`, `exp`, `nbf` | Use the framework's validation. Set `Authority` and `Audience`. Keep clock skew small |
| Putting secrets or PII in the payload | JWTs are **signed, not encrypted**. Anyone can base64-decode them |
| Long-lived access tokens (days) | 5–15 minutes, plus refresh tokens |
| Treating JWTs as revocable | They aren't, until expiry. For "revoke now" (stolen device, refund), keep lifetimes short **and** check a server-side state: user disabled, licence revoked, `token_version` |
| HS256 shared secret across several services | Asymmetric keys: the IdP signs, APIs verify with the public JWKS. Rotate via `kid` |
| Storing tokens in `localStorage` (web) | Use HttpOnly, Secure, SameSite cookies for first-party web, or the BFF pattern |
| Huge tokens with every role and permission | Keep claims small. Look up fine-grained permissions server-side |
| Using `id_token` to call your API | APIs accept **access tokens** with the right `aud` |
| Trusting `email` claims for account linking | Only when `email_verified` is true, and preferably link on `sub` + issuer |

## Web front-ends: cookies, not tokens in JS
For a web dashboard on your own domain, use **cookie auth** (ASP.NET Core cookie + OIDC handler) or a **BFF** (backend-for-frontend) that holds tokens server-side and gives the browser an HttpOnly, Secure, `SameSite=Lax` cookie. Add antiforgery for cookie-authenticated POSTs. Desktop apps use bearer tokens as above. See [[Web Apps and PWAs Build Guide]].

## Rolling your own vs using an IdP

| Option | Effort | Notes |
|---|---|---|
| **ASP.NET Core Identity + `MapIdentityApi`** (.NET 8+) | Low | Email/password, 2FA and passkeys (in .NET 10) inside your API. Its bearer tokens are ASP.NET-specific, not standard OIDC. Fine for one first-party app talking to one API |
| **OpenIddict** (library) on your API | Medium | A real OIDC server in your own ASP.NET app. Standard tokens and PKCE. You own security updates |
| **Self-hosted IdP** (Keycloak, Zitadel, Authentik) | Medium. Another container to run and back up | Full features: social login, MFA, admin UI |
| **Hosted IdP** (Auth0, Clerk, Entra External ID, Supabase Auth…) | Lowest | Free tiers as of 2026-11: Clerk 50,000 monthly retained users per app, Auth0 25,000 MAU. See [[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]] |
| **Better Auth** (TypeScript library, joined Vercel 2026-07-07) | Low–medium, TS only | Auth inside a TS backend; has passkey, 2FA, organisation and OIDC-provider plugins |

For a solo developer: **hosted IdP or Identity + passkeys** to start. Move to OpenIddict or Keycloak only if pricing or control forces it.

Not run — check before use.
```csharp
// Minimal ASP.NET Core Identity API (bearer tokens) — first-party app + one API only
builder.Services.AddDbContext<IdentityDb>(o => o.UseNpgsql(cs));
builder.Services.AddIdentityApiEndpoints<IdentityUser>(o =>
{
    o.SignIn.RequireConfirmedEmail = true;
    o.Password.RequiredLength = 12;
    o.Lockout.MaxFailedAccessAttempts = 5;
}).AddEntityFrameworkStores<IdentityDb>();
builder.Services.AddAuthorization();

var app = builder.Build();
app.MapGroup("/account").MapIdentityApi<IdentityUser>();   // /register, /login, /refresh, /confirmEmail, /manage/2fa ...
// Requires an IEmailSender<IdentityUser> for confirmation and reset emails (see Transactional Email note)
```

## Passkeys (WebAuthn) on the server, .NET 10

ASP.NET Core Identity in **.NET 10** has built-in passkey support. Per Microsoft's docs:
- **Supported:** adding passkeys to password accounts, passwordless account creation, passwordless sign-in.
- **Limitations:**
  - Identity-only APIs.
  - **No attestation validation by default** (you can add a custom callback).
  - Only the Blazor Web App template ships the UI.
  - **Passkeys count as a primary factor, not as 2FA.**
- Data: Identity stores passkeys in a new table (`AspNetUserPasskeys` by default, per a secondary source).

**Flow and API names**

| Step | Server API |
|---|---|
| Registration options | `signInManager.MakePasskeyCreationOptionsAsync(new() { Id, Name, DisplayName })` → JSON for `navigator.credentials.create()` |
| Verify the new credential | `signInManager.PerformPasskeyAttestationAsync(credentialJson)` |
| Store it | `userManager.AddOrUpdatePasskeyAsync(user, result.Passkey)` |
| Sign-in options | `signInManager.MakePasskeyRequestOptionsAsync(...)` |
| Sign in | `signInManager.PasskeySignInAsync(credentialJson)` |

Not run — check before use.
```csharp
builder.Services.Configure<IdentityPasskeyOptions>(o =>
{
    o.ServerDomain = "example.com";                    // Relying Party ID. Set it explicitly
    o.AuthenticatorTimeout = TimeSpan.FromMinutes(3);
    o.UserVerificationRequirement = "required";        // biometric/PIN, not just presence
    o.ResidentKeyRequirement = "preferred";            // discoverable credentials -> username-less sign-in
});
```

**Security notes from the docs**
- If `ServerDomain` isn't set, the RP ID is inferred from the **Host header**. Your hosting must validate host headers, or an attacker can scope credentials to their own domain. Set it explicitly.
- Identity keeps the registration ("attestation") state between the two requests in an auth cookie. If you call the lower-level `IPasskeyHandler<TUser>` yourself, you must protect that state and bind it to the signed-in user. Otherwise someone can register a passkey on an account they don't own.
- Each stored credential keeps its AAGUID (authenticator model ID), so you can revoke credentials from a model later found to be vulnerable.

**When to use `fido2-net-lib` instead:** when you need attestation policies or WebAuthn extensions such as **PRF**, Large Blob or Credential Protection. Its README lists these as reasons. PRF is how a password manager can derive a vault-unlock key from a passkey. Microsoft notes this is a third-party library outside its support.

**Desktop apps and passkeys.** The simplest path:
1. Passkeys live on your **web sign-in page** (yours or the hosted IdP's).
2. The desktop app opens it in the system browser via the loopback flow above.
3. The browser and Windows Hello handle WebAuthn.

Calling Windows' native WebAuthn API (`webauthn.dll`) from a WPF app is possible, but much more work (see [[Native Interop - P-Invoke, C++ and Native AOT]]).

## Decision guide

| If… | Then… |
|---|---|
| Desktop app, users sign in | Code + PKCE + loopback, hosted IdP or OpenIddict |
| One web app + one API, no third parties | ASP.NET Core Identity (cookies for web, `MapIdentityApi` bearer for the app) |
| You need social login + MFA + admin UI, no budget | Keycloak or Zitadel self-hosted, or a hosted free tier |
| TS backend | Better Auth, or a hosted IdP |
| CLI tool | Device grant (RFC 8628) |
| Server job calling your API | Client credentials |
| End-to-end encrypted app (notes, files, passwords) | Any of the above for login + client-side encryption keys; consider passkey PRF via fido2-net-lib |
| You only sell licence keys | No accounts needed: [[Licence Server and Activation Backend]] |

## Worked example

**Goal:** add passkey sign-in to the web account page of an example end-to-end encrypted notes app (used by its desktop app through the system browser), and prove the sync API rejects forged tokens. The same steps fit any SaaS; only step 5 is specific to encrypted apps. ASP.NET Core 10 Identity on the server, a small TypeScript page in the browser.

**Step 1 — options and verification endpoints** (Identity's .NET 10 passkey APIs; check exact signatures against the docs for your SDK).

Not run — check before use.
```csharp
var pk = app.MapGroup("/account/passkeys");

// Registration (user already signed in with password + email confirmed)
pk.MapPost("/creation-options", async (ClaimsPrincipal p, UserManager<IdentityUser> users, SignInManager<IdentityUser> signIn) =>
{
    var user = await users.GetUserAsync(p) ?? throw new InvalidOperationException();
    var json = await signIn.MakePasskeyCreationOptionsAsync(new()
    {
        Id = await users.GetUserIdAsync(user),
        Name = (await users.GetUserNameAsync(user))!,
        DisplayName = (await users.GetEmailAsync(user))!
    });
    return Results.Content(json, "application/json");                  // state kept in Identity's auth cookie
}).RequireAuthorization();

pk.MapPost("/register", async (HttpRequest req, ClaimsPrincipal p, UserManager<IdentityUser> users, SignInManager<IdentityUser> signIn) =>
{
    var credentialJson = await new StreamReader(req.Body).ReadToEndAsync();
    var result = await signIn.PerformPasskeyAttestationAsync(credentialJson);
    if (!result.Succeeded) return Results.BadRequest(new { error = result.Failure?.Message });
    var user = await users.GetUserAsync(p) ?? throw new InvalidOperationException();
    await users.AddOrUpdatePasskeyAsync(user, result.Passkey);
    return Results.NoContent();
}).RequireAuthorization();

// Sign-in (anonymous)
pk.MapPost("/request-options", async (SignInManager<IdentityUser> signIn) =>
    Results.Content(await signIn.MakePasskeyRequestOptionsAsync(user: null), "application/json")).AllowAnonymous();

pk.MapPost("/sign-in", async (HttpRequest req, SignInManager<IdentityUser> signIn) =>
{
    var credentialJson = await new StreamReader(req.Body).ReadToEndAsync();
    var r = await signIn.PasskeySignInAsync(credentialJson);
    return r.Succeeded ? Results.NoContent() : Results.Unauthorized();
}).AllowAnonymous().RequireRateLimiting("auth");
```

**Step 2 — the browser side (TypeScript).** Modern browsers parse the JSON options directly.

Not run — check before use.
```ts
async function registerPasskey(): Promise<void> {
  const options = await (await fetch("/account/passkeys/creation-options", { method: "POST", credentials: "include" })).json();
  const cred = (await navigator.credentials.create({
    publicKey: PublicKeyCredential.parseCreationOptionsFromJSON(options),
  })) as PublicKeyCredential;
  const res = await fetch("/account/passkeys/register", {
    method: "POST", credentials: "include", headers: { "content-type": "application/json" },
    body: JSON.stringify(cred.toJSON()),
  });
  if (!res.ok) throw new Error("Passkey registration failed");
}

async function signInWithPasskey(): Promise<void> {
  const options = await (await fetch("/account/passkeys/request-options", { method: "POST" })).json();
  const cred = (await navigator.credentials.get({
    publicKey: PublicKeyCredential.parseRequestOptionsFromJSON(options),
  })) as PublicKeyCredential;
  const res = await fetch("/account/passkeys/sign-in", {
    method: "POST", credentials: "include", headers: { "content-type": "application/json" },
    body: JSON.stringify(cred.toJSON()),
  });
  if (res.ok) location.assign("/oauth/continue");   // resumes the desktop app's PKCE authorize request
}
```

Older browsers lack `parseCreationOptionsFromJSON`/`toJSON`; fall back to a small base64url helper (**check** support in your target browsers).

**Step 3 — config that matters.** `IdentityPasskeyOptions.ServerDomain = "example.com"` (explicit RP ID), `UserVerificationRequirement = "required"`, and host-header filtering (`AllowedHosts=api.example.com;example.com`) so nobody can scope a passkey to a spoofed host.

**Step 4 — prove token validation is strict.** An integration test signs tokens the API must reject.

Not run — check before use.
```csharp
[Theory]
[InlineData("none")]       // unsigned
[InlineData("HS256")]      // algorithm confusion: HMAC with a guessed key
[InlineData("wrong-aud")]
[InlineData("expired")]
public async Task Sync_api_rejects_bad_tokens(string kind)
{
    var token = kind switch
    {
        "none" => TestTokens.Unsigned(sub: "user-a"),
        "HS256" => TestTokens.Hs256(sub: "user-a", key: "any-guessable-secret-value-32bytes!"),
        "wrong-aud" => TestTokens.Rs256(sub: "user-a", audience: "some-other-api"),
        _ => TestTokens.Rs256(sub: "user-a", expires: DateTime.UtcNow.AddMinutes(-5)),
    };
    var client = factory.CreateClient();
    client.DefaultRequestHeaders.Authorization = new("Bearer", token);
    Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/v1/sync/pull?since=0")).StatusCode);
}
```

`TestTokens` uses a test RSA key that the `WebApplicationFactory` registers as the only signing key, plus `ValidAlgorithms = ["RS256", "ES256"]` and `ClockSkew = 1 min` from the production config. If someone later loosens validation, this test fails.

**Step 5 — keep the encryption key separate.** Passkey sign-in unlocks the *account session* only. Decrypting the notes still needs the user's passphrase, or a passkey **PRF** output via fido2-net-lib if you build that path ([[Password Manager Architecture]] shows the same split for a credential vault).

## Pitfalls
- **Embedded WebView sign-in.** Fix: system browser + loopback.
- **Client secret in the desktop app.** Fix: register the app as a public client; PKCE replaces the secret.
- **`localhost` redirect** resolving to `::1` while you listen on 127.0.0.1. Fix: use the literal `127.0.0.1`.
- **Refresh token race**: two threads refresh at once, the second uses an already-rotated token and the IdP revokes the family. Fix: one `SemaphoreSlim` around refresh.
- **Tokens in logs** (SignalR `access_token` query, debug logging of headers). Fix: scrub.
- **Validating id_tokens in the API.** Fix: access tokens with `aud` = your API.
- **Account takeover via unverified email linking.** Fix: `email_verified`, or link only on `sub`.
- **Passkey RP ID from Host header.** Fix: set `ServerDomain`.

## Checklist
- [ ] Public client registered with loopback redirect (any port) and PKCE required
- [ ] Discovery used for endpoints; JWKS cached by the framework
- [ ] API pins algorithms, checks `aud`, small clock skew
- [ ] Access tokens ≤ 15 min; refresh rotation on; reuse detection on at the IdP
- [ ] Refresh token stored with DPAPI/Credential Manager; atomic replace
- [ ] Sign-out revokes and deletes local tokens
- [ ] Kill switch for disabled users on sensitive endpoints
- [ ] Passkeys: `ServerDomain` set; UV required

## Quick reference

| RFC / spec | Topic |
|---|---|
| RFC 6749 / 6750 | OAuth 2.0 / bearer tokens |
| RFC 7636 | PKCE |
| RFC 7009 / 7662 | Token revocation / introspection |
| RFC 8252 | OAuth for native apps |
| RFC 8628 | Device authorization grant |
| RFC 9068 | JWT access-token profile |
| RFC 9449 | DPoP |
| RFC 9700 | OAuth 2.0 Security BCP (Jan 2025) |
| draft-ietf-oauth-v2-1 | OAuth 2.1 (draft) |
| W3C WebAuthn Level 3 | Passkeys |

## FAQ

**Do I need OAuth at all for a desktop app talking to my own API?** No. ASP.NET Core Identity's `MapIdentityApi` with a first-party login form is fine for one app and one API. Use OIDC + PKCE when you add third-party clients, SSO or a hosted IdP. See [[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]].

**How long should tokens last?** Access tokens 5–15 minutes; refresh tokens rotated on each use with an absolute lifetime of 30–90 days for desktop apps that may be offline for a while; licence tokens are a separate system with their own lifetime.

**Where should a WPF app store tokens?** DPAPI-protected file in `%LOCALAPPDATA%` or Windows Credential Manager, replaced atomically. Never plain JSON, never the registry in clear text.

**Are passkeys enough on their own?** In .NET 10 Identity they count as a primary factor; with user verification required (Windows Hello PIN/biometric) they are phishing-resistant and stronger than password + SMS. Keep a recovery path (recovery codes or email + re-verification).

**How do I revoke a stolen device's access right now?** Delete its refresh token server-side, bump the user's `token_version` (checked on sensitive endpoints) and let the short access token expire within minutes.

**Is a JWT in the URL ever OK?** Only for WebSocket/SignalR connects where headers aren't possible, short-lived, and scrubbed from logs. See [[API Styles and Realtime]].

**What changes with OAuth 2.1 when it's published?** Little for you if you already follow this note: PKCE everywhere, no implicit or password grants, exact redirect matching, sender-constrained or rotated refresh tokens.

**Do auth logs count as personal data?** Yes (user IDs, IPs). Keep auth/security logs 30–90 days and mention them in the privacy notice. See [[GDPR and Data Protection for Small Apps]].

**Which .NET version for passkeys?** .NET 10 (LTS) has them built in; .NET 11 (GA 2026-11-10, STS) keeps them. Stay on 10 for a product you sell unless you need something new.

## What great looks like

| Area | Acceptance check |
|---|---|
| Flow choice | Each client type documented with its flow: web (server session/BFF), SPA (BFF), mobile (code + PKCE via system browser), desktop (loopback PKCE), CLI (device grant), service (client credentials) |
| Token validation | Tests reject: `alg: none`, HS256 signed with the public key, wrong `iss`/`aud`, expired, not-yet-valid, unknown `kid` |
| Sessions | Server-side session store; cookie `HttpOnly; Secure; SameSite=Lax` (or `Strict`), `__Host-` prefix; session ID rotated at sign-in and privilege change; idle (e.g. 30 min–7 days by risk) and absolute timeouts |
| CSRF | Cookie-authenticated state-changing routes protected (SameSite + antiforgery token or Origin check) |
| Refresh tokens | Rotation with reuse detection; revocation on sign-out and password/passkey reset |
| Passkeys | RP ID fixed in config; user verification required; at least two passkeys or a recovery method encouraged; recovery flow rate-limited and audited |
| Brute force | Sign-in, reset, OTP and magic-link endpoints rate-limited per IP and per account; no user enumeration in responses or timing |
| Account linking | Only on verified identifiers; user confirms the link |
| Logging | Auth events (sign-in success/failure, MFA changes, passkey added/removed, session revoked) in a security log; no tokens or secrets logged |

## Web sessions in Node and Python (server-side, no JWT in the browser)

For a first-party web app, a random session ID in an HttpOnly cookie backed by a database row is simpler and more revocable than JWTs.

Not run — check before use.
```ts
// Node (Hono): create and validate a server-side session
import { randomBytes, createHash } from "node:crypto";
import { setCookie, getCookie, deleteCookie } from "hono/cookie";

const hash = (s: string) => createHash("sha256").update(s).digest("hex");

export async function createSession(c: Context, userId: string) {
  const token = randomBytes(32).toString("base64url");              // only the hash is stored
  await sql`insert into sessions (id_hash, user_id, expires_at, last_seen_at, user_agent)
            values (${hash(token)}, ${userId}, now() + interval '30 days', now(), ${c.req.header("user-agent") ?? ""})`;
  setCookie(c, "__Host-sid", token, { httpOnly: true, secure: true, sameSite: "Lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
}

export async function currentUser(c: Context) {
  const token = getCookie(c, "__Host-sid");
  if (!token) return null;
  const [row] = await sql`update sessions set last_seen_at = now()
                          where id_hash = ${hash(token)} and expires_at > now() and revoked_at is null
                            and last_seen_at > now() - interval '14 days'      -- idle timeout
                          returning user_id`;
  return row?.user_id ?? null;
}

export async function signOut(c: Context) {
  const token = getCookie(c, "__Host-sid");
  if (token) await sql`update sessions set revoked_at = now() where id_hash = ${hash(token)}`;
  deleteCookie(c, "__Host-sid", { path: "/", secure: true });
}
```

Python (FastAPI) is the same shape: `secrets.token_urlsafe(32)`, store `hashlib.sha256(token).hexdigest()`, `response.set_cookie("__Host-sid", token, httponly=True, secure=True, samesite="lax", path="/")`, and a dependency that looks it up. Libraries that do this for you: Better Auth / Lucia-style patterns (Node), Django sessions, `fastapi-users`.

## Passkeys outside .NET

| Stack | Library | Notes |
|---|---|---|
| Node | **SimpleWebAuthn** (`@simplewebauthn/server` + `/browser`) | Most used; supports conditional UI (autofill) |
| Node (all-in-one auth) | Better Auth passkey plugin | Uses SimpleWebAuthn underneath (**verify**) |
| Python | **`webauthn`** (py_webauthn by Duo Labs) | Server-side registration/authentication verification |
| Go | `go-webauthn/webauthn` | |
| Mobile | Platform APIs (iOS `ASAuthorizationPlatformPublicKeyCredentialProvider`, Android Credential Manager) against the same server | Associated domains / Digital Asset Links must match the RP ID |

Not run — check before use.
```ts
// Node: SimpleWebAuthn registration verification (option names per its docs; check your major version)
import { generateRegistrationOptions, verifyRegistrationResponse } from "@simplewebauthn/server";

const rpID = "example.com";                         // fixed in config, never from the Host header
const origin = "https://example.com";

export async function startRegistration(user: { id: string; email: string }, existing: { id: string }[]) {
  const options = await generateRegistrationOptions({
    rpName: "Example App", rpID, userName: user.email,
    userID: new TextEncoder().encode(user.id),
    attestationType: "none",
    excludeCredentials: existing.map((c) => ({ id: c.id })),
    authenticatorSelection: { residentKey: "required", userVerification: "required" },
  });
  await saveChallenge(user.id, options.challenge, 5 * 60);   // single use, 5-minute expiry
  return options;
}

export async function finishRegistration(userId: string, response: unknown) {
  const expectedChallenge = await takeChallenge(userId);
  const v = await verifyRegistrationResponse({ response: response as any, expectedChallenge, expectedOrigin: origin,
                                               expectedRPID: rpID, requireUserVerification: true });
  if (!v.verified || !v.registrationInfo) throw new Error("passkey registration failed");
  await storeCredential(userId, v.registrationInfo);          // credential ID, public key, counter, transports
}
```

## Second worked example — mobile app sign-in (Expo / native)

**Situation (example):** a mobile habit tracker with your own API and a hosted OIDC provider.

1. **Flow:** authorization code + PKCE in the **system browser session** (`ASWebAuthenticationSession` on iOS, Custom Tabs on Android; `expo-auth-session` wraps both). Never an embedded WebView.
2. **Redirect:** a claimed HTTPS link (Universal Links / App Links) is preferred over a custom scheme, because custom schemes can be claimed by other apps. Register exact redirect URIs.
3. **Tokens:** access token in memory; refresh token in the Keychain/Keystore (`expo-secure-store`). Rotate refresh tokens; on reuse detection, sign the user out everywhere.
4. **Passkeys:** offer "Sign in with passkey" via the platform credential APIs; the RP ID is your domain with associated-domain files (`apple-app-site-association`, `assetlinks.json`) served from it.
5. **Sign in with Apple:** required on iOS in many cases when other third-party social logins are offered (check current App Review Guideline 4.8).
6. **API calls:** bearer access token; on 401, refresh once (single-flight) and retry; on refresh failure, show sign-in.
7. **Account deletion in-app:** Apple and Google require apps that support account creation to offer account deletion from within the app (check current store policies).

## Common AI mistakes

| Mistake | Fix |
|---|---|
| Implicit flow or tokens in URL fragments for SPAs | Code + PKCE via a BFF; tokens stay server-side |
| JWTs in `localStorage` | HttpOnly cookies / BFF |
| Long-lived (days) access tokens to avoid refresh logic | 5–15 min access tokens + rotation |
| Session cookie without `Secure`/`HttpOnly`, or `SameSite=None` without need | `__Host-` cookie, `HttpOnly`, `Secure`, `Lax` |
| Not rotating the session ID after login (session fixation) | New session on sign-in |
| Passkey challenge reused or never expired | Single-use challenge with short expiry |
| RP ID derived from the request host | Fixed configuration |
| "Remember me" implemented by extending JWT lifetime | Longer server-side session with idle timeout, revocable |
| Discord/Google OAuth `state` parameter omitted | Random `state` bound to the browser session; PKCE too |

## More FAQ

**JWT or server sessions for a web SaaS?** Server sessions for your own web app (instant revocation, smaller cookies). JWT access tokens for APIs consumed by mobile/desktop/third-party clients.

**How should a Discord bot dashboard sign users in?** Discord OAuth2 authorization code flow with `state` (and PKCE if supported for your client type), then your own server session. See [[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]] and [[Discord Bot Architecture and Scaling]].

**Is SMS OTP acceptable as MFA?** Better than nothing for consumers, but phishable and SIM-swappable. Prefer passkeys or TOTP; never SMS for admin accounts.

## Unverified / changes fast
- SimpleWebAuthn option names in its current major; Better Auth passkey plugin internals.
- Store policies on in-app account deletion and Sign in with Apple (re-check before submission).
- The latest OAuth 2.1 draft number and IESG timing (recorded in an earlier pass, not re-checked).
- Per-IdP support for any-port loopback redirects.
- Current package name/licence of the IdentityModel OidcClient library.
- `AspNetUserPasskeys` table name (secondary source).
- Better Auth's licence after joining Vercel (the announcement doesn't state it).
- Exact .NET 10 Identity passkey method signatures and result types used in the worked example (`PerformPasskeyAttestationAsync`, `PasskeySignInAsync`, `MakePasskeyRequestOptionsAsync(user: null)`).
- Browser support for `PublicKeyCredential.parseCreationOptionsFromJSON` / `toJSON` in your target browsers.

## Real-world references
- [[Postmortems - Security Breaches in Password Managers and Auth]] — Storm-0558 forged tokens from a stolen signing key, Okta HAR-file session theft, Uber MFA fatigue, Salesloft Drift OAuth token theft.
- [[Standards, RFCs and Specs Every App Developer Meets]] — section 4 (authentication and identity) lists the RFCs in the quick reference with status.
- [[Reference Repos - Security and Password Apps]] — Bitwarden and KeePassXC: how real password managers separate login from vault keys.
- [[Reference Repos - Backends and APIs]] — ASP.NET Core samples and Supabase `auth` for working OIDC/JWT code.
- RFC 8252 OAuth for native apps — https://datatracker.ietf.org/doc/html/rfc8252
- RFC 9700 OAuth 2.0 Security BCP — https://www.rfc-editor.org/rfc/rfc9700
- ASP.NET Core Identity passkeys — https://learn.microsoft.com/en-us/aspnet/core/security/authentication/passkeys

## Sources
- https://datatracker.ietf.org/doc/html/rfc8252 — native app rules (checked 2026-11)
- https://datatracker.ietf.org/doc/html/draft-ietf-oauth-v2-1 — OAuth 2.1 draft (checked in an earlier pass)
- https://datatracker.ietf.org/doc/draft-ietf-oauth-v2-1/ — draft history (earlier pass)
- https://datatracker.ietf.org/doc/charter-ietf-oauth/writeup/ — working group charter (earlier pass)
- https://www.rfc-editor.org/rfc/rfc9700 — OAuth 2.0 Security BCP (checked 2026-11)
- https://www.rfc-editor.org/rfc/rfc8628 — device grant (checked 2026-11)
- https://learn.microsoft.com/en-us/aspnet/core/security/authentication/passkeys — .NET 10 passkeys (checked 2026-11)
- https://aalmada.github.io/posts/Implementing-Passkeys-with-Dotnet-10 — passkey walkthrough (earlier pass)
- https://github.com/passwordless-lib/fido2-net-lib — PRF and attestation reasons (earlier pass)
- https://duendesoftware.com/blog/20251007-passkeys-in-dotnet-10-blazor-apps-with-aspnet-identity — Identity passkeys in Blazor (earlier pass)
- https://clerk.com/pricing — Clerk free tier 50,000 MRU (checked 2026-11)
- https://auth0.com/pricing — Auth0 free 25,000 MAU (checked 2026-11)
- https://www.better-auth.com/blog/better-auth-joins-vercel — Better Auth joins Vercel, 2026-07-07 (checked 2026-11)

## Related
- [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]] · [[Discord Bot Architecture and Scaling]] · [[Node and TypeScript APIs with Hono and Fastify]]
- [[Backend & Data MOC]] · [[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]] · [[Backend Services and Auth]]
- [[ASP.NET Core Minimal API Zero to Deployed]] · [[API Security Hardening Checklist]] · [[API Styles and Realtime]]
- [[Password Manager Architecture]] · [[Local Data Storage and Encryption]] · [[Crypto Libraries - Don't Roll Your Own]]
- [[CLI Tools Build Guide]] · [[Web Apps and PWAs Build Guide]] · [[Transactional Email for Apps]]
