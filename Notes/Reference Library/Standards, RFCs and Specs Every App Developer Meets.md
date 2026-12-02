---
created: 2026-11-28
updated: 2026-11-30
verified: 2026-11-28
tags: [reference-library, standards, rfc, specs, security, accessibility]
source: claude-chat
cssclasses: [sec-reflib]
type: reference
summary: "The 60-odd RFCs, W3C/WHATWG specs, crypto standards, versioning conventions and laws that apps, websites and games run into, with what each defines, when you need it, its status on 2026-11-28 and a checked link."
use-when: ["an AI is implementing HTTP APIs, auth, crypto, dates or accessibility and needs the authoritative spec", "checking whether OAuth 2.1, cookies 6265bis or WebAuthn Level 3 are final", "choosing Argon2id, AES-GCM or ChaCha20-Poly1305 parameters", "writing a changelog, version number or commit message to a known convention", "linking the actual text of UK GDPR, PECR or the Data (Use and Access) Act"]
stack: [http, oauth, oidc, jwt, webauthn, crypto, tls, json, openapi, wcag, csp, cors, mcp, sbom]
level: intermediate
---

# Standards, RFCs and Specs Every App Developer Meets

> [!summary] TL;DR
> - **Biggest 2026 changes:** TLS 1.3 was republished as **RFC 9846** (July 2026), which obsoletes RFC 8446. **WebAuthn Level 3** is now a W3C Recommendation. **OpenAPI 3.2.1** is the latest OpenAPI. **Unicode 18.0** is current. The latest **MCP spec revision is `2026-07-28`**.
> - **Still not final:** **OAuth 2.1** is an Internet-Draft (`draft-ietf-oauth-v2-1-17`, October 2026, WG milestone December 2026). **Cookies RFC 6265bis** is approved and waiting in the RFC Editor queue (`-22`), so cite RFC 6265 + the draft. **CSP Level 3** and the **Web App Manifest** are still W3C Working Drafts, but browsers ship them.
> - **Defaults to tell an AI:** HTTP semantics = RFC 9110; errors = RFC 9457 Problem Details (`application/problem+json`, replaces RFC 7807); dates on the wire = RFC 3339 in UTC; IDs = UUIDv7 (RFC 9562); passwords = Argon2id (RFC 9106); symmetric encryption = AES-256-GCM or ChaCha20-Poly1305 (RFC 8439) with unique nonces; desktop/CLI login = OAuth with PKCE via the system browser (RFC 7636 + RFC 8252).
> - **Accessibility target = WCAG 2.2 AA.** Use the WAI-ARIA Authoring Practices Guide (APG) for widget keyboard patterns.
> - **Releases:** Semantic Versioning 2.0.0 for version numbers, Conventional Commits 1.0.0 for commit messages, Keep a Changelog 1.1.0 for `CHANGELOG.md`.
> - Every link below returned HTTP 200 on 2026-11-28 (RFC links redirect to the `rfc-editor.org/info/` page), except ISO 8601, which blocks bots and is paywalled.

## Use this note when

- An AI is about to implement something a standard already defines (status codes, caching headers, token formats, OTP codes, date strings, cookie flags) and should follow the spec, not a blog post.
- You need to know whether a spec is **final** (RFC / W3C Recommendation) or **draft**.
- You are picking crypto parameters, an SBOM format or a changelog convention.

Read something else when:
- You need the docs for a framework that implements these: [[Official Documentation Directory]].
- You need store or platform rules (age ratings, loot boxes, permissions): [[Platform Policies and Guidelines Directory]].
- You want how-to code: follow the "Vault deep note" links in each table.

## How an AI should use this note

- **Open it whenever a task touches something on the wire or on disk that a spec defines:** status codes, error bodies, dates, IDs, tokens, OTP codes, cookie flags, crypto parameters, version numbers.
- **Find the row by the "When you need it" column,** then use the spec link, not a blog. For a quick answer the "Defaults to tell an AI" line in the TL;DR covers most API work.
- **Check the status column before you cite.** RFC / W3C Recommendation = final. Internet-Draft = cite as draft (OAuth 2.1, cookies 6265bis). If the spec was obsoleted (RFC 7807 → 9457, RFC 8446 → 9846), cite the new one.
- **Check the date.** Status was read on 2026-11-28. Drafts move every few months; recheck any row marked draft or unverified with one fetch of its link.
- **Use the spec's test vectors** (RFC 4226 appendix, RFC 6238 appendix, RFC 9106 test vectors) as unit tests rather than trusting your own maths.
- **Cite like this:** "RFC 6238 §4 (status checked 2026-11-28, Standards note)". In code, put the RFC number in the comment above the function.
- **Follow the "Vault deep note" link for the code.** This note says what is correct; the deep notes show how.

## How to read status

| Status word | Meaning |
|---|---|
| RFC (Proposed Standard / Internet Standard / BCP) | Final IETF document. Will not change; may be obsoleted by a newer RFC |
| Internet-Draft (I-D) | Work in progress. Expires after 6 months. Fine to implement if the industry already does, but cite as draft |
| RFC Ed Queue | Approved by the IESG, waiting for an RFC number. Text is effectively final |
| W3C Recommendation | Final W3C standard |
| W3C Candidate Recommendation (Draft) / Working Draft | Not final; browsers may already ship it |
| WHATWG Living Standard | Never "final"; the current text **is** the standard (HTML, Fetch, WebSockets) |

## 1. HTTP and API design

| Standard | What it defines | When you need it | Link | Status (2026-11-28) | Vault deep note |
|---|---|---|---|---|---|
| RFC 9110 HTTP Semantics | Methods, status codes, headers, content negotiation, conditional requests (`ETag`, `If-None-Match`), range requests. Version-independent | Any API or web server. Settles "should this be 404 or 410", "is PUT idempotent", "what does 422 mean" | https://www.rfc-editor.org/rfc/rfc9110 | Internet Standard (June 2022); obsoletes RFC 7231 and friends | [[API Styles and Realtime]] |
| RFC 9111 HTTP Caching | `Cache-Control` directives, freshness, validation, shared vs private caches | Setting cache headers for APIs, CDNs, static sites; debugging stale responses | https://www.rfc-editor.org/rfc/rfc9111 | Internet Standard (June 2022) | [[Caching and Scaling Just Enough]], [[File Storage and CDNs]] |
| RFC 9457 Problem Details for HTTP APIs | JSON error body: `type`, `title`, `status`, `detail`, `instance`, plus extensions. Media type `application/problem+json` | Every JSON API error response. ASP.NET Core `Results.Problem()` / `AddProblemDetails()` produce it | https://www.rfc-editor.org/rfc/rfc9457 | Proposed Standard (July 2023); **obsoletes RFC 7807** | [[ASP.NET Core Minimal API Zero to Deployed]], [[API Security Hardening Checklist]] |
| RFC 3986 URI Generic Syntax | Parts of a URI, percent-encoding, relative resolution | Building or parsing URLs, deep links, protocol handlers, OAuth redirect URIs | https://www.rfc-editor.org/rfc/rfc3986 | Internet Standard (2005) | [[Windows Paths Registry and Protocol Handlers Reference]], [[Push Notifications and Deep Links]] |
| RFC 8288 Web Linking | The `Link` header (`rel="next"`) | Paginated APIs (GitHub-style pagination) | https://www.rfc-editor.org/rfc/rfc8288 | Proposed Standard | [[API Styles and Realtime]] |
| RFC 6585 Additional Status Codes | 428, **429 Too Many Requests** (+ `Retry-After`), 431, 511 | Rate limiting | https://www.rfc-editor.org/rfc/rfc6585 | Proposed Standard | [[API Security Hardening Checklist]] |
| RFC 9651 Structured Field Values | Typed syntax for new HTTP headers (lists, dictionaries) | Designing a custom header; parsing `RateLimit`-style headers | https://www.rfc-editor.org/rfc/rfc9651 | Proposed Standard (obsoletes RFC 8941) | – |
| RFC 9113 HTTP/2 · RFC 9114 HTTP/3 | Wire protocols | Server tuning, gRPC (needs HTTP/2), QUIC issues | https://www.rfc-editor.org/rfc/rfc9113 · https://www.rfc-editor.org/rfc/rfc9114 | Proposed Standards (2022) | [[Deploying Backends Docker PaaS and VPS]] |
| RFC 8615 Well-Known URIs | The `/.well-known/` path | OIDC discovery, `security.txt`, app-site association files | https://www.rfc-editor.org/rfc/rfc8615 | Proposed Standard | – |
| RFC 9116 `security.txt` | Contact file at `/.well-known/security.txt` | Any product site, so researchers can report bugs | https://www.rfc-editor.org/rfc/rfc9116 | Informational | [[Selling a Security App]] |
| OpenAPI 3.1 / 3.2 | Machine-readable REST API description. 3.1 aligned schemas with JSON Schema 2020-12; 3.2 added further features | Generating clients/docs, contract tests, ASP.NET Core `Microsoft.AspNetCore.OpenApi` output | 3.1.1: https://spec.openapis.org/oas/v3.1.1.html · 3.2.0: https://spec.openapis.org/oas/v3.2.0.html · latest: https://spec.openapis.org/oas/latest.html | `latest` resolved to **v3.2.1** | [[Contract Testing Between App and Your Own API]] |
| W3C Trace Context | `traceparent` / `tracestate` headers | Distributed tracing across your app, API and workers | https://www.w3.org/TR/trace-context/ | W3C Recommendation | [[Observability Logs Metrics Traces and Uptime]] |
| OpenTelemetry Specification | Traces, metrics, logs APIs and OTLP | Instrumenting .NET/Node services | https://opentelemetry.io/docs/specs/otel/ | Stable for traces/metrics/logs (per spec status tables) | [[Observability Logs Metrics Traces and Uptime]] |

## 2. Data formats and identifiers

| Standard | What it defines | When you need it | Link | Status | Vault deep note |
|---|---|---|---|---|---|
| RFC 8259 JSON | JSON grammar; requires UTF-8 for open interchange; numbers have no defined precision | Any JSON. Remember: big integers (over 2^53) lose precision in JavaScript, so send IDs as strings | https://www.rfc-editor.org/rfc/rfc8259 | Internet Standard (Dec 2017) | [[Data Formats and Serialisation Cheat Sheet]] |
| ECMA-404 JSON | Same grammar, Ecma edition | Cited by some specs instead of RFC 8259 | https://ecma-international.org/publications-and-standards/standards/ecma-404/ | Ecma Standard | – |
| JSON Schema 2020-12 | Validation vocabulary (`type`, `properties`, `$ref`, `$defs`, `unevaluatedProperties`) | Validating config files, LLM structured outputs, OpenAPI 3.1+ schemas | Spec index: https://json-schema.org/specification · 2020-12: https://json-schema.org/draft/2020-12 · Core: https://json-schema.org/draft/2020-12/json-schema-core | 2020-12 is still the current published dialect | [[Structured Outputs and Tool Use]], [[Forms and Validation with React Hook Form and Zod]] |
| RFC 9562 UUIDs | UUID versions 1–8; **UUIDv7** = time-ordered (good for DB primary keys); obsoletes RFC 4122 | Choosing ID types. .NET 9+ has `Guid.CreateVersion7()` | https://www.rfc-editor.org/rfc/rfc9562 | Proposed Standard (May 2024) | [[Schema Design Indexes and Migrations]] |
| CommonMark | Unambiguous Markdown spec | Rendering Markdown in an app (release notes, chat) | https://spec.commonmark.org/ | Versioned spec (no 1.0 yet) | [[Documentation for Solo Products]] |
| GitHub Flavored Markdown | CommonMark + tables, task lists, strikethrough, autolinks | README, GitHub release notes | https://github.github.com/gfm/ | GitHub spec | [[Git Conventions and Templates]] |
| ECMAScript (ECMA-262) | The JavaScript language | Settling "what does JS actually do" questions | https://tc39.es/ecma262/ | Living draft; yearly editions | [[TypeScript Essentials for Apps]] |
| HTML Living Standard | HTML, DOM-adjacent APIs, Server-Sent Events, Web Storage | Web platform behaviour | https://html.spec.whatwg.org/multipage/ | WHATWG Living Standard | [[Modern HTML and CSS Features]] |

## 3. Text, Unicode, dates and time zones

| Standard | What it defines | When you need it | Link | Status | Vault deep note |
|---|---|---|---|---|---|
| The Unicode Standard | Characters, properties, encodings | Any text handling | https://www.unicode.org/versions/latest/ | **Unicode 18.0.0** was "latest" on 2026-11-28 | [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] |
| UAX 15 Normalization | NFC / NFD / NFKC / NFKD | Comparing usernames, file names, search keys. Normalise to NFC before storing or hashing | https://www.unicode.org/reports/tr15/ | Unicode Standard Annex | [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] |
| UAX 29 Text Segmentation | Grapheme clusters, word and sentence breaks | Character counters, truncating text, cursor movement (emoji are several code points). .NET `StringInfo`, JS `Intl.Segmenter` | https://www.unicode.org/reports/tr29/ | Unicode Standard Annex | [[Regex and Text Processing Cheat Sheet]] |
| UTS 39 Security Mechanisms | Confusables, mixed-script detection | Usernames, anti-phishing, Discord/Roblox name filters | https://www.unicode.org/reports/tr39/ | Unicode Technical Standard | [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] |
| UAX 9 Bidirectional Algorithm | Mixing right-to-left and left-to-right text | Localising into Arabic/Hebrew; RTL layout | https://www.unicode.org/reports/tr9/ | Unicode Standard Annex | [[Localisation Layout - RTL and Text Expansion]] |
| ISO 8601 | Date/time formats (broad, many options) | Background only; it is paywalled | https://www.iso.org/iso-8601-date-and-time-format.html (403 to automated fetch on 2026-11-28) | ISO 8601-1:2019 (+ amendments) | [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] |
| RFC 3339 Date and Time on the Internet | A strict ISO 8601 profile: `2026-11-28T14:05:00Z` or with offset | **The** format for APIs, logs, JSON. `DateTimeOffset.ToString("O")` in .NET, `toISOString()` in JS | https://www.rfc-editor.org/rfc/rfc3339 | Proposed Standard (2002) | [[Data Formats and Serialisation Cheat Sheet]] |
| RFC 9557 Date/Time with Additional Info (IXDTF) | Adds a time-zone suffix: `2026-11-28T14:05:00+00:00[Europe/London]` | Storing future local events (meetings, live-ops) where the zone matters. JS Temporal uses this | https://www.rfc-editor.org/rfc/rfc9557 | Proposed Standard (2024) | [[Analytics, Live Ops and Events]] |
| IANA Time Zone Database (tzdb) | Zone IDs (`Europe/London`) and their rule history | Converting times. Never store "GMT+1"; store UTC + zone ID. .NET 6+ on Windows maps IANA IDs via ICU | https://www.iana.org/time-zones · NEWS: https://data.iana.org/time-zones/tzdb/NEWS | Release **2026f** (2026-10-27) was latest on 2026-11-28 | [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]] |

## 4. Authentication and identity

| Standard | What it defines | When you need it | Link | Status | Vault deep note |
|---|---|---|---|---|---|
| RFC 6749 OAuth 2.0 | Authorization framework: roles, grants, tokens, endpoints | Any "Sign in with X" or API delegation | https://www.rfc-editor.org/rfc/rfc6749 | Proposed Standard (2012) | [[Auth Protocols OAuth OIDC JWT and Passkeys]] |
| RFC 7636 PKCE | `code_verifier` / `code_challenge` (`S256`) to protect the authorization code | **Always**, especially desktop, mobile, SPA and CLI apps (public clients) | https://www.rfc-editor.org/rfc/rfc7636 | Proposed Standard | [[Auth Protocols OAuth OIDC JWT and Passkeys]] |
| OAuth 2.1 | Consolidates 2.0 + PKCE + security BCP: PKCE required for all, implicit and password grants removed, exact redirect URI matching | Design to it now; cite it as a draft | https://datatracker.ietf.org/doc/draft-ietf-oauth-v2-1/ | **Internet-Draft** `-17` (Oct 2026), WG Document, milestone "Dec 2026 Submit". Not an RFC yet | [[Auth Protocols OAuth OIDC JWT and Passkeys]] |
| RFC 9700 OAuth 2.0 Security BCP | Current security advice (PKCE, no implicit, refresh-token rotation or sender-constraining) | Reviewing any OAuth implementation | https://www.rfc-editor.org/rfc/rfc9700 | BCP (Jan 2025) | [[API Security Hardening Checklist]] |
| RFC 8252 OAuth for Native Apps | Use the **system browser** (not an embedded WebView); redirect via loopback `http://127.0.0.1:{port}`, private-use URI scheme, or claimed HTTPS link | WPF/WinUI/Electron/Tauri/CLI sign-in | https://www.rfc-editor.org/rfc/rfc8252 | BCP 212 (2017) | [[Tray Utilities and Background Helpers Build Guide]], [[CLI Tools Build Guide]] |
| RFC 8628 Device Authorization Grant | "Go to example.com/device and enter ABCD-EFGH" | CLIs, TV apps, consoles, headless tools | https://www.rfc-editor.org/rfc/rfc8628 | Proposed Standard | [[Wearables and TV Apps]] |
| RFC 9126 PAR · RFC 9449 DPoP | Pushed Authorization Requests; proof-of-possession tokens bound to a key | Higher-security APIs; sender-constrained tokens | https://www.rfc-editor.org/rfc/rfc9126 · https://www.rfc-editor.org/rfc/rfc9449 | Proposed Standards | – |
| RFC 8414 AS Metadata · RFC 9728 Protected Resource Metadata · RFC 7591 Dynamic Client Registration | Discovery documents and runtime client registration | **MCP authorization** builds on these (with OAuth 2.1). Also OIDC-style discovery | https://www.rfc-editor.org/rfc/rfc8414 · https://www.rfc-editor.org/rfc/rfc9728 · https://www.rfc-editor.org/rfc/rfc7591 | Proposed Standards | [[Building an MCP Server for Your App]] |
| RFC 7662 Introspection · RFC 9068 JWT Access Token Profile | Checking opaque tokens; a standard JWT layout for access tokens | Resource servers validating tokens | https://www.rfc-editor.org/rfc/rfc7662 · https://www.rfc-editor.org/rfc/rfc9068 | Proposed Standards | – |
| OpenID Connect Core 1.0 | Identity layer on OAuth: ID token, `nonce`, UserInfo, scopes `openid profile email` | "Sign in with Google/Microsoft/Apple", any login via an IdP | https://openid.net/specs/openid-connect-core-1_0.html · Discovery: https://openid.net/specs/openid-connect-discovery-1_0.html | Final (with errata) | [[Auth Providers Compared - Identity Clerk Auth0 Supabase Better Auth]] |
| RFC 7519 JWT | Claims (`iss`, `sub`, `aud`, `exp`, `nbf`, `iat`, `jti`) in a compact token | Reading/issuing tokens | https://www.rfc-editor.org/rfc/rfc7519 | Proposed Standard | [[Auth Protocols OAuth OIDC JWT and Passkeys]] |
| RFC 7515 JWS · RFC 7517 JWK · RFC 7518 JWA | Signing format; JSON key format and key sets (JWKS); algorithm names (`RS256`, `ES256`, `EdDSA` via later RFC) | Verifying JWT signatures; licence files signed with Ed25519 | https://www.rfc-editor.org/rfc/rfc7515 · https://www.rfc-editor.org/rfc/rfc7517 · https://www.rfc-editor.org/rfc/rfc7518 | Proposed Standards | [[In-App Licensing Engineering]], [[Licence Server and Activation Backend]] |
| RFC 8725 JWT Best Current Practices | Pin algorithms, reject `alg: none`, validate `aud`/`iss`, use explicit typing | Every JWT validator | https://www.rfc-editor.org/rfc/rfc8725 | BCP 225 | [[Secure Coding Quick Checks by Stack]] |
| WebAuthn Level 3 | Browser/platform API for public-key credentials; passkeys are discoverable WebAuthn credentials | Passkey login on web; Windows Hello / security keys | https://www.w3.org/TR/webauthn-3/ · Editor's draft: https://w3c.github.io/webauthn/ · Level 2: https://www.w3.org/TR/webauthn-2/ | Level 3 = **W3C Recommendation** on 2026-11-28 | [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]], [[Hardware Key Unlock]] |
| Passkeys (FIDO Alliance) + passkeys.dev | Industry guidance, UX, provider support | Designing passkey UX and fallback | https://fidoalliance.org/passkeys/ · https://passkeys.dev/ | Guidance, not a spec | [[Auth Protocols OAuth OIDC JWT and Passkeys]], [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]] |
| RFC 6238 TOTP | Time-based OTP: HOTP over `floor(unix_time / 30)`; defaults 30 s step, 6 digits, HMAC-SHA-1 | Authenticator apps; 2FA for your own service | https://www.rfc-editor.org/rfc/rfc6238 | Informational (2011) | [[TOTP Authenticator Build Guide]] |
| RFC 4226 HOTP | Counter-based OTP and the dynamic truncation step | Underpins TOTP; test vectors in the appendix | https://www.rfc-editor.org/rfc/rfc4226 | Informational (2005) | [[TOTP Authenticator Build Guide]] |
| NIST SP 800-63-4 Digital Identity Guidelines | Password rules (length over complexity, no forced rotation, check against breached lists), MFA, assurance levels | Setting password policy for a sign-up form | https://pages.nist.gov/800-63-4/ | Final revision 4 (2025) | [[Breach Checking with HIBP k-Anonymity]] |

## 5. Cryptography and transport

| Standard | What it defines | When you need it | Link | Status | Vault deep note |
|---|---|---|---|---|---|
| RFC 9106 Argon2 | Memory-hard password hash; **Argon2id** recommended. Section 4 gives two recommended settings: t=1, p=4, m=2 GiB; or t=3, p=4, m=64 MiB (for memory-constrained), 128-bit salt, 256-bit tag | Hashing user passwords; deriving a vault key from a master password | https://www.rfc-editor.org/rfc/rfc9106 | Informational (Sept 2021) | [[Crypto Libraries - Don't Roll Your Own]], [[Password Manager Architecture]] |
| RFC 8018 PKCS 5 (PBKDF2) | PBKDF2 | Only when Argon2 is not available (FIPS, older platforms). Use a high iteration count | https://www.rfc-editor.org/rfc/rfc8018 | Informational | [[Vault Formats and Import-Export]] |
| RFC 5869 HKDF | Extract-then-expand key derivation from a strong secret (not passwords) | Deriving separate encryption and MAC keys from one master key; per-item keys | https://www.rfc-editor.org/rfc/rfc5869 | Informational (2010) | [[Crypto Libraries - Don't Roll Your Own]] |
| NIST SP 800-38D GCM | AES-GCM authenticated encryption: 96-bit IV recommended, **never reuse an IV with the same key**, limit on invocations with random IVs | AES-GCM in .NET (`AesGcm`) or WebCrypto | https://csrc.nist.gov/pubs/sp/800/38/d/final | NIST Special Publication (final; a revision has been in progress) | [[Local Data Storage and Encryption]] |
| RFC 5116 AEAD Interface | The generic "encrypt with associated data" interface and algorithm IDs | Understanding AEAD APIs and associated data | https://www.rfc-editor.org/rfc/rfc5116 | Proposed Standard | [[Crypto Libraries - Don't Roll Your Own]] |
| RFC 8439 ChaCha20 and Poly1305 | ChaCha20-Poly1305 AEAD, 256-bit key, 96-bit nonce; obsoletes RFC 7539 | Fast encryption without AES hardware; libsodium; .NET `ChaCha20Poly1305` | https://www.rfc-editor.org/rfc/rfc8439 | Informational (2018) | [[Crypto Libraries - Don't Roll Your Own]] |
| **RFC 9846 TLS 1.3** | TLS 1.3 protocol, revised | Server/client TLS settings; anything citing "RFC 8446" | https://www.rfc-editor.org/rfc/rfc9846 | Published **July 2026**; **obsoletes RFC 8446** (and 5077, 5246, 6961, 7627, 8422) | [[Deploying Backends Docker PaaS and VPS]] |
| RFC 8446 TLS 1.3 (original) | The 2018 TLS 1.3 text | Older references and libraries | https://www.rfc-editor.org/rfc/rfc8446 | Obsoleted by RFC 9846 | – |
| Post-quantum (FIPS 203/204/205) | ML-KEM, ML-DSA, SLH-DSA | Long-lived secrets; hybrid TLS key exchange already in browsers | See [[Post-Quantum Crypto for App Developers]] | Final NIST FIPS (2024) | [[Post-Quantum Crypto for App Developers]] |

## 6. Versioning, commits and changelogs

| Standard | What it defines | When you need it | Link | Status | Vault deep note |
|---|---|---|---|---|---|
| Semantic Versioning 2.0.0 | `MAJOR.MINOR.PATCH`, pre-release `-beta.1`, build metadata `+sha`; precedence rules | Every release, NuGet/npm packages, auto-update comparisons | https://semver.org/spec/v2.0.0.html | Stable since 2013 | [[Versioning, Changelogs and Release Notes]] |
| Conventional Commits 1.0.0 | `feat:`, `fix:`, `feat!:` / `BREAKING CHANGE:` footer, optional scope | Commit messages that tools can turn into changelogs and version bumps | https://www.conventionalcommits.org/en/v1.0.0/ | 1.0.0 | [[Git Conventions and Templates]] |
| Keep a Changelog 1.1.0 | `CHANGELOG.md` layout: `Unreleased`, then versions, with Added / Changed / Deprecated / Removed / Fixed / Security | Human-readable changelog | https://keepachangelog.com/en/1.1.0/ | 1.1.0 | [[Versioning, Changelogs and Release Notes]] |

## 7. Accessibility

| Standard | What it defines | When you need it | Link | Status | Vault deep note |
|---|---|---|---|---|---|
| WCAG 2.2 | Success criteria at A / AA / AAA. New in 2.2 at A/AA: 2.4.11 Focus Not Obscured (Minimum), 2.5.7 Dragging Movements, 2.5.8 Target Size (Minimum, 24 by 24 CSS px), 3.2.6 Consistent Help, 3.3.7 Redundant Entry, 3.3.8 Accessible Authentication (Minimum). 4.1.1 Parsing removed | Target **AA** for web and use it as the yardstick for desktop | https://www.w3.org/TR/WCAG22/ · Quick reference: https://www.w3.org/WAI/WCAG22/quickref/ | W3C Recommendation (edition dated 12 December 2024) | [[Web Accessibility WCAG 2.2 AA]], [[Accessibility Checklist]] |
| WCAG 3 | Next-generation guidelines (new scoring model) | Watch only | https://www.w3.org/TR/wcag3/ | Working Draft | [[Accessibility as a Product Requirement]] |
| WAI-ARIA 1.2 | Roles, states, properties | Custom widgets on the web | https://www.w3.org/TR/wai-aria-1.2/ | W3C Recommendation | [[Web Accessibility WCAG 2.2 AA]] |
| WAI-ARIA Authoring Practices Guide (APG) | Keyboard and ARIA patterns for combobox, dialog, tabs, menu, tree, grid | Any custom dropdown, modal or tab list. Copy the pattern, don't invent one | https://www.w3.org/WAI/ARIA/apg/ | W3C WAI guidance | [[Component State Matrix]] |

## 8. Browser security and the web platform

| Standard | What it defines | When you need it | Link | Status | Vault deep note |
|---|---|---|---|---|---|
| CSP Level 3 | `Content-Security-Policy`: `script-src` with nonces/hashes, `'strict-dynamic'`, `frame-ancestors`, reporting | Every site and Electron/Tauri app; Chrome extensions have their own CSP rules | https://www.w3.org/TR/CSP3/ · MDN guide: https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP | W3C **Working Draft** (browsers ship it) | [[Web Security - OWASP Top 10 2025, CSP and Headers]] |
| Fetch Standard (CORS lives here) | `fetch()`, request modes, CORS preflight, `Access-Control-*` headers, credentials mode | Any browser call to another origin. CORS is in Fetch, not in a separate W3C spec any more | https://fetch.spec.whatwg.org/ · MDN guide: https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS | WHATWG Living Standard | [[Web Security - OWASP Top 10 2025, CSP and Headers]] |
| Cookies RFC 6265 + 6265bis | `Set-Cookie` attributes. 6265bis adds `SameSite` (`Lax` default in browsers), `__Host-` / `__Secure-` prefixes, stricter parsing | Session cookies: use `__Host-` prefix + `Secure; HttpOnly; SameSite=Lax` (or `Strict`) | RFC 6265: https://www.rfc-editor.org/rfc/rfc6265 · 6265bis: https://datatracker.ietf.org/doc/draft-ietf-httpbis-rfc6265bis/ | 6265bis `-22` approved, in **RFC Editor queue** (not yet numbered) | [[Web Auth - Sessions, Better Auth, Clerk and Passkeys]] |
| Web Application Manifest | `manifest.json`: name, icons, `display`, `start_url`, `scope`, shortcuts | Installable PWAs; Microsoft Store PWA listing | https://www.w3.org/TR/appmanifest/ | W3C Working Draft (18 November 2026) | [[PWAs and Installable Web Apps]] |
| Service Workers | Offline caching, push, background sync | PWAs, offline-first web apps | https://www.w3.org/TR/service-workers/ | W3C Candidate Recommendation Draft ("Nightly") | [[PWAs and Installable Web Apps]], [[Offline-first and Sync]] |
| RFC 6455 WebSocket Protocol | Handshake, framing, close codes | Realtime servers, game lobbies, live dashboards | https://www.rfc-editor.org/rfc/rfc6455 · Browser API: https://websockets.spec.whatwg.org/ | Proposed Standard (2011) | [[API Styles and Realtime]], [[Multiplayer Netcode]] |
| Server-Sent Events | `text/event-stream`, `EventSource`, `Last-Event-ID` reconnection | One-way streaming (LLM token streams, progress, notifications) | https://html.spec.whatwg.org/multipage/server-sent-events.html | Part of HTML Living Standard | [[API Styles and Realtime]] |
| OWASP ASVS · OWASP Top 10 | Verification checklist; top web risks | Security review before shipping | https://asvs.owasp.org/ · https://top10.owasp.org/ | Community standards (Top 10 2025 edition is the current one per the vault note) | [[Web Security - OWASP Top 10 2025, CSP and Headers]], [[API Security Hardening Checklist]] |

## 9. AI agents

| Standard | What it defines | When you need it | Link | Status | Vault deep note |
|---|---|---|---|---|---|
| Model Context Protocol (MCP) | JSON-RPC protocol between AI hosts and servers: tools, resources, prompts, sampling, elicitation; transports (stdio, Streamable HTTP); authorization based on OAuth 2.1 + RFC 9728 / 8414 / 7591 | Building an MCP server for an app, or a client | Latest: https://modelcontextprotocol.io/specification/latest (resolved to **2026-07-28**) · Previous: https://modelcontextprotocol.io/specification/2025-11-25 | Dated revisions; `2026-07-28` is current | [[MCP for App Developers]], [[Building an MCP Server for Your App]], [[AI Agents and MCP Servers as an App Type Build Guide]] |
| llms.txt proposal | A Markdown index for AI at `/llms.txt` | Publishing docs for your own product so agents can read them | https://llmstxt.org/ (**unverified**, not fetched; **confirmed 2026-11-28:** page live, proposal by Jeremy Howard published 2024-09-03, updated 2026-08-10; file at `/llms.txt` at the root or any subpath such as `/docs/llms.txt`; Markdown with a required H1, a blockquote summary and H2 link lists, plus an "Optional" section agents may skip) | Community proposal, not a standard | [[Official Documentation Directory]] |

## 10. Supply chain and licences

| Standard | What it defines | When you need it | Link | Status | Vault deep note |
|---|---|---|---|---|---|
| CycloneDX | SBOM format (also VEX, services, ML-BOM); standardised as **ECMA-424** | Shipping an SBOM with releases; enterprise buyers asking "what's inside" | https://cyclonedx.org/specification/overview/ · ECMA-424: https://ecma-international.org/publications-and-standards/standards/ecma-424/ | Ecma standard; current spec version **unverified** (**confirmed 2026-11-28:** cyclonedx.org lists current version **1.7**, published 2025-12-10; which ECMA-424 edition matches 1.7 is not stated on that page) | [[Dependency and Supply-Chain Hygiene]] |
| SPDX | SBOM and licence expression format; SPDX 2.3 is ISO/IEC 5962:2021; SPDX 3.0.x is the new model | SBOMs; licence identifiers like `MIT`, `Apache-2.0` in package metadata | https://spdx.dev/use/specifications/ · 3.0.1: https://spdx.github.io/spdx-spec/v3.0.1/ · Licence list: https://spdx.org/licenses/ | 3.0.1 published | [[Open Source, Closed Source and Licences]] |
| REUSE | Per-file licence headers with SPDX IDs | Open-sourcing a repo cleanly | https://reuse.software/spec/ | Versioned spec | [[Open Source, Closed Source and Licences]] |
| SLSA | Supply-chain levels: **Build track** (provenance, hardened builds) and, in v1.2, a **Source track** | Signing releases with provenance (GitHub Actions artifact attestations map to SLSA Build L2/L3) | v1.0: https://slsa.dev/spec/v1.0/ · v1.1: https://slsa.dev/spec/v1.1/ · v1.2: https://slsa.dev/spec/v1.2/ | v1.2 shows "Status: Approved" | [[Secure Auto-Update and Supply-Chain Safety]] |

## 11. Privacy and data-protection law (primary texts)

| Text | What it is | When you need it | Link | Vault deep note |
|---|---|---|---|---|
| EU GDPR (Regulation (EU) 2016/679) | The EU original | Selling to EU users | https://eur-lex.europa.eu/eli/reg/2016/679/oj | [[GDPR and Data Protection for Small Apps]] |
| UK GDPR | The retained, amended UK version of the GDPR | Any UK business, or anyone processing UK users' personal data | https://www.legislation.gov.uk/eur/2016/679/contents | [[GDPR and Data Protection for Small Apps]] |
| Data Protection Act 2018 | UK Act that sits beside UK GDPR (exemptions, ICO powers) | Legal basis details, children's age of consent (13 in the UK) | https://www.legislation.gov.uk/ukpga/2018/12/contents | [[GDPR and Data Protection for Small Apps]] |
| Data (Use and Access) Act 2025 | 2025 UK reform: amends UK GDPR, PECR (including some cookie consent exemptions) | Checking what changed in UK data law from 2025 | https://www.legislation.gov.uk/ukpga/2025/18/contents | [[Web Analytics, Privacy and Cookie Consent]] |
| PECR 2003 (SI 2003/2426) | UK cookies and electronic marketing rules | Cookie banners, marketing emails | https://www.legislation.gov.uk/uksi/2003/2426/contents | [[Web Analytics, Privacy and Cookie Consent]], [[Transactional Email for Apps]] |
| ICO UK GDPR guidance hub | Regulator guidance in plain English | Practical "what do I need to do" | https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/ | [[Platform Policies and Guidelines Directory]] |
| EU ePrivacy Directive 2002/58/EC | EU cookie and electronic-marketing rules (the EU counterpart of PECR), implemented per member state | Cookie banners and marketing emails for EU users | https://eur-lex.europa.eu/eli/dir/2002/58/oj (from knowledge, not re-checked) | [[Web Analytics, Privacy and Cookie Consent]] |
| CCPA / CPRA (California) | US state privacy law: access, deletion and opt-out of sale/sharing, above size or revenue thresholds; other US states have similar laws | Selling to US users at scale | https://cppa.ca.gov/ (from knowledge, not re-checked) | [[GDPR and Data Protection for Small Apps]] |
| COPPA (16 CFR Part 312) | US rule for collecting data from children under 13: verifiable parental consent | Kids' apps and games, Roblox companions, anything under-13s may use | https://www.ftc.gov/business-guidance/privacy-security/childrens-privacy (from knowledge, not re-checked) | [[Monetisation Policy, Safety and Age Rules]] |

Consumer-law texts are in [[Platform Policies and Guidelines Directory]]: UK (Consumer Rights Act 2015, DMCC Act 2024, Online Safety Act 2023), EU (Consumer Rights Directive, Unfair Commercial Practices Directive, Digital Services Act) and US (FTC rules, state laws).

## Decision guide

| If you are… | Use |
|---|---|
| Returning an API error | RFC 9457 Problem Details with the RFC 9110 status code |
| Sending a timestamp | RFC 3339 UTC (`Z`). Add RFC 9557 zone suffix only for future local-time events |
| Generating database IDs | UUIDv7 (RFC 9562), or a bigint if you never expose it |
| Logging a user into a desktop app or CLI | OAuth 2.0 auth code + PKCE in the system browser with a loopback redirect (RFC 8252); device grant (RFC 8628) for headless |
| Storing passwords on a server | Argon2id (RFC 9106) via a library; NIST SP 800-63-4 for password policy |
| Encrypting local data | AES-256-GCM (SP 800-38D) or ChaCha20-Poly1305 (RFC 8439), key from Argon2id/HKDF, random 96-bit nonce per message, never reuse |
| Adding 2FA | TOTP (RFC 6238) as a fallback, passkeys (WebAuthn L3) as the main option |
| Setting cookies | `__Host-` prefix, `Secure`, `HttpOnly`, `SameSite=Lax` (6265bis) |
| Protecting a site from XSS | CSP Level 3 with nonces + `'strict-dynamic'` |
| Calling an API from another origin | Configure CORS on the server per the Fetch standard; never `*` with credentials |
| Streaming LLM output to a browser | SSE; WebSocket only if you need two-way |
| Building an MCP server | MCP spec `2026-07-28`; OAuth 2.1-based auth for remote servers |
| Shipping a release | SemVer + Conventional Commits + Keep a Changelog; SBOM (CycloneDX) and SLSA provenance if selling to businesses |

## Worked example

**Task:** decide which specs a 2FA authenticator app's encrypted cloud backup, sign-in and code generation must follow, and hand that list to Claude as acceptance criteria.

1. **Backup API (section 1 and 2):** HTTP semantics per RFC 9110. Use `ETag` / `If-Match` for optimistic concurrency, so two devices cannot overwrite each other's backup blob silently; a mismatch returns 412. Errors are RFC 9457 Problem Details (`application/problem+json`; ASP.NET Core `AddProblemDetails()`). Timestamps are RFC 3339 in UTC. Account IDs are UUIDv7 (RFC 9562), so they sort by creation time.
2. **Desktop sign-in (section 4):** OAuth auth code + PKCE (RFC 7636) in the system browser with a loopback redirect (RFC 8252), never an embedded WebView. Cite OAuth 2.1 only as a draft.
3. **Backup passphrase (section 5):** Argon2id per RFC 9106. Pick the 64 MiB, t=3, p=4 setting as the floor for desktop and store the parameters next to the salt so they can be raised later. Backup encryption is AES-256-GCM or ChaCha20-Poly1305 (RFC 8439) with a unique nonce per encryption.
4. **TOTP and HOTP (section 4):** RFC 6238 with the RFC 4226 truncation. Defaults are 30 s, 6 digits, SHA-1 unless the `otpauth://` URI says otherwise. Allow ±1 step for clock skew (the Pitfalls row).
5. **Turn it into tests.** Put the RFC 6238 appendix vectors and the RFC 9106 test vectors in the unit-test project. Add a test that a stale `If-Match` returns 412 with a Problem Details body.
6. **Release (section 6):** SemVer 2.0.0 for the app and Keep a Changelog 1.1.0 for `CHANGELOG.md`.

Deep notes for the code: [[TOTP Authenticator Build Guide]], [[Crypto Libraries - Don't Roll Your Own]], [[Auth Protocols OAuth OIDC JWT and Passkeys]].

## Pitfalls

| Mistake | Fix |
|---|---|
| Citing RFC 7807 for problem details | Use RFC 9457 (7807 is obsolete) |
| Citing RFC 8446 as "the" TLS 1.3 spec in new docs | Cite RFC 9846 (July 2026) |
| Calling OAuth 2.1 a finished standard | It is a draft (`-17`). Say "OAuth 2.0 + RFC 9700 BCP, aligned with the OAuth 2.1 draft" |
| Using an embedded WebView for OAuth in a desktop app | RFC 8252: use the system browser. Google and others block embedded WebViews |
| Implicit grant in an SPA | Removed in OAuth 2.1 and discouraged by RFC 9700. Use auth code + PKCE or a backend-for-frontend |
| Accepting `alg: none` or not checking `aud` in JWTs | RFC 8725: pin algorithms, check `iss`, `aud`, `exp` |
| Reusing an AES-GCM nonce | Catastrophic: leaks the authentication key. Random 96-bit nonce per encryption with a fresh key per file/vault, or a counter |
| Using HKDF or SHA-256 on passwords | HKDF is for strong secrets. Passwords need Argon2id (or PBKDF2 when forced) |
| Storing local times without the zone | Store UTC + IANA zone ID. Update tzdata (it changes several times a year; 2026f on 2026-10-27) |
| Counting `string.Length` as "characters" | Count grapheme clusters (UAX 29) |
| Assuming a W3C Working Draft is not usable | CSP3, Web App Manifest and Service Workers are drafts but shipped in all major browsers. Check MDN compatibility tables |
| `Access-Control-Allow-Origin: *` with cookies | Not allowed by Fetch; echo a specific allow-listed origin and set `Vary: Origin` |
| TOTP codes failing | Check clock skew (allow ±1 step), Base32 secret decoding, and that the algorithm is SHA-1 unless the `otpauth://` URI says otherwise |

## Checklist

- [ ] API errors use `application/problem+json` (RFC 9457)
- [ ] All timestamps on the wire are RFC 3339 UTC
- [ ] OAuth flows use PKCE `S256`; native apps use the system browser
- [ ] JWT validation pins algorithm and checks `iss`, `aud`, `exp`
- [ ] Passwords use Argon2id; local encryption uses AEAD with unique nonces
- [ ] Session cookies: `__Host-`, `Secure`, `HttpOnly`, `SameSite`
- [ ] CSP header set; CORS allow-list explicit
- [ ] UI checked against WCAG 2.2 AA; custom widgets follow APG
- [ ] Release uses SemVer, Conventional Commits and a Keep a Changelog `CHANGELOG.md`
- [ ] `/.well-known/security.txt` on the product site

## FAQ

**OAuth 2.1 is still a draft. Can I build on it?**
Yes. In practice it bundles current best practice (PKCE everywhere, no implicit grant), and the industry already follows it. Cite it as `draft-ietf-oauth-v2-1` and point to RFC 6749 + RFC 7636 + RFC 8252 as the final texts.

**Which RFC do I cite for TLS 1.3 now?**
RFC 9846 (July 2026), which obsoletes RFC 8446. Older docs that cite 8446 are not wrong about the protocol, just out of date.

**Problem Details: RFC 7807 or 9457?**
RFC 9457. It obsoletes 7807 and keeps the same `application/problem+json` shape.

**UUIDv4 or UUIDv7 for database IDs?**
UUIDv7 (RFC 9562) when you want IDs that sort by time and index well. Keep v4 for tokens where nothing should be guessable from the ID.

**What Argon2id settings should a desktop app use to derive a key from a password?**
RFC 9106 gives two recommended options: t=1, p=4, m=2 GiB, or t=3, p=4, m=64 MiB for memory-constrained devices. Store the parameters with the encrypted data so you can raise them later.

**Which accessibility standard do I target?**
WCAG 2.2 AA, with the WAI-ARIA Authoring Practices Guide for keyboard patterns. The component spec notes in this folder apply both.

**Is `llms.txt` a standard?**
No. It is a community proposal (llmstxt.org, Jeremy Howard, 2024-09-03; page live on 2026-11-28). Use it for your own docs if you like, but don't call it a standard.

**Which SBOM format should I ship?**
CycloneDX (current version 1.7 per cyclonedx.org on 2026-11-28, standardised as ECMA-424) or SPDX. Pick the one your build tool emits natively.

## Unverified / changes fast

- **OAuth 2.1** may become an RFC soon after the December 2026 milestone. Recheck the datatracker page.
- **RFC 6265bis** will get an RFC number; update links when it does.
- **WebAuthn Level 3** Recommendation date not captured; the page said "W3C Recommendation" on 2026-11-28.
- **OpenAPI** `latest` = 3.2.1 on 2026-11-28; check for 3.2.x patches.
- **CycloneDX** current version (1.6 or 1.7) **unverified**. (Update 2026-11-28: cyclonedx.org shows 1.7, published 2025-12-10; the matching ECMA-424 edition is still unconfirmed.)
- **MCP** revisions arrive roughly twice a year; `2026-07-28` was current on 2026-11-28. The exact auth RFC set per revision should be checked in the spec's Authorization page.
- **NIST SP 800-38D** revision status, **NIST SP 800-63-4** password details, and the **OWASP** password-hashing parameters were summarised from memory, not re-read on 2026-11-28. Check before quoting numbers.
- **llmstxt.org** link not fetched (**unverified**). (Update 2026-11-28: fetched and live; still a community proposal, not a standard.)
- **ISO 8601** page returned 403 to automated fetch.
- **Unicode** releases yearly (18.0 current); **tzdb** releases several times a year.

## Sources

| Source | What it confirmed | Checked |
|---|---|---|
| HTTP status check of every link in this note | Live (200) and redirect targets | 2026-11-28 |
| https://datatracker.ietf.org/doc/rfc9846/ | RFC 9846 = TLS 1.3, July 2026, obsoletes 5077, 5246, 6961, 7627, 8422, 8446 | 2026-11-28 |
| https://datatracker.ietf.org/doc/draft-ietf-oauth-v2-1/ | Draft `-17`, October 2026, WG Document, milestone Dec 2026, expires 4 May 2027 | 2026-11-28 |
| https://datatracker.ietf.org/doc/draft-ietf-httpbis-rfc6265bis/ | Draft `-22`, "Submitted to IESG", IESG state "RFC Ed Queue" | 2026-11-28 |
| https://www.w3.org/TR/webauthn-3/ | Status "W3C Recommendation" | 2026-11-28 |
| https://www.w3.org/TR/CSP3/, /TR/appmanifest/, /TR/service-workers/ | Working Draft, Working Draft (18 Nov 2026), Candidate Recommendation Draft | 2026-11-28 |
| https://spec.openapis.org/oas/latest.html | Title "OpenAPI Specification v3.2.1" | 2026-11-28 |
| https://www.unicode.org/versions/latest/ | Redirects to Unicode 18.0.0 | 2026-11-28 |
| https://data.iana.org/time-zones/tzdb/NEWS | Release 2026f, 2026-10-27 | 2026-11-28 |
| https://slsa.dev/spec/v1.2/ | "Status: Approved", Build Track and Source Track | 2026-11-28 |
| https://modelcontextprotocol.io/specification/latest | Resolves to `2026-07-28` | 2026-11-28 |
| https://www.w3.org/TR/WCAG22/ | W3C Recommendation, edition 12 December 2024 | 2026-11-28 |

## Related

- [[Official Documentation Directory]] — docs for the frameworks that implement these
- [[Platform Policies and Guidelines Directory]] — store, platform and UK regulator rules
- [[Auth Protocols OAuth OIDC JWT and Passkeys]] — how-to for the auth rows
- [[Crypto Libraries - Don't Roll Your Own]] — which library implements each crypto row
- [[Web Security - OWASP Top 10 2025, CSP and Headers]]
- [[Data Formats and Serialisation Cheat Sheet]]
- [[Falsehoods and Pitfalls - Time, Text, Numbers and Files]]
- [[Versioning, Changelogs and Release Notes]]
- [[Web Accessibility WCAG 2.2 AA]]
- [[GDPR and Data Protection for Small Apps]]
