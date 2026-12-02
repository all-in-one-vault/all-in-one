---
created: 2026-12-01
updated: 2026-12-01
tags: [testing, security, dast, zap, nuclei, sast, dependency-scanning, web, api, ci]
source: claude-chat
cssclasses: [sec-testing]
type: guide
summary: "How a small team security-tests its own web app or API: where DAST fits next to SAST, dependency and secret scanning; ZAP 2.17 baseline, full and API scans in Docker and GitHub Actions with rules files, authentication and triage; nuclei templates, TLS and header checks; and the hand-written authorization (IDOR) tests no scanner can do, with a Next.js SaaS pipeline and a FastAPI API example."
use-when: ["adding automated security scanning of a staging web app or API to CI", "running OWASP ZAP for the first time and triaging its alerts", "scanning an authenticated area or an OpenAPI/GraphQL API", "writing authorization tests for multi-tenant SaaS endpoints", "deciding which security tools a solo developer or small team actually needs"]
stack: [zap, docker, github-actions, nuclei, semgrep, osv-scanner, testssl, playwright, pytest, fastapi, nextjs, typescript, python]
level: intermediate
verified: 2026-12-01
---

# DAST and Security Scanning of Your Own Web App

Dynamic application security testing (DAST) attacks a running copy of your app from the outside, the way a scanner on the internet would: it crawls pages, reads headers and cookies, and sends malicious inputs to see what comes back. It finds a different class of problem from code review: missing security headers, cookies without `Secure`/`HttpOnly`, reflected XSS, SQL errors leaking, open redirects, exposed debug endpoints, outdated JavaScript libraries. It cannot understand your business rules, so it will never tell you that user A can read user B's invoices. That needs hand-written authorization tests, and they are the most valuable security tests most SaaS products can add.

> [!summary] TL;DR
> - **Layers, cheapest first:** dependency scanning (osv-scanner 2.7.1 / `npm audit` / `dotnet list package --vulnerable` / pip-audit) + secret scanning → SAST (Semgrep 1.187.0, CodeQL, analyzers) → **DAST (ZAP 2.17.1, released 2026-11-29)** on staging → **authorization tests you write** → occasional manual pentest.
> - **ZAP in CI:** run the **baseline scan** (spider + passive rules, ~1–5 min, safe) on every deploy to staging; run the **full scan** (active attacks) nightly against an isolated staging copy with throwaway data; run the **API scan** against your OpenAPI or GraphQL schema. Docker images `ghcr.io/zaproxy/zaproxy:stable` or `zaproxy/zap-stable`; GitHub Actions `zaproxy/action-baseline@v0.15.0`, `action-full-scan@v0.13.0`, `action-api-scan@v0.10.0` (latest tags, checked 2026-12-01).
> - Control noise with a **rules file** (`IGNORE`/`WARN`/`FAIL` per rule id) committed to the repo, with a reason for every `IGNORE`. Fail the build on new `FAIL` rules only.
> - **Authenticated scanning:** easiest is a long-lived **test-user token** sent as a header via `ZAP_AUTH_HEADER` / `ZAP_AUTH_HEADER_VALUE`; for cookie logins use the Automation Framework's authentication or a pre-recorded session.
> - **Only scan what you own and are allowed to test.** Never scan production with active rules, other people's sites, or third-party APIs (payments, Discord, Roblox, email providers). Read your host's acceptable-use policy.

## Use this note when

- You run a website, SaaS, API, bot dashboard or game backend and want automated security checks.
- You need to set up ZAP (or interpret its report) for the first time.
- You are building a multi-tenant app and want proof that tenants cannot see each other's data.
- **Read instead:** the fixes themselves (CSP, headers, CSRF, CORS) → [[Web Security - OWASP Top 10 2025, CSP and Headers]]; API hardening checklist → [[API Security Hardening Checklist]]; per-stack secure-coding grep → [[Secure Coding Quick Checks by Stack]]; reviewing apps that hold secrets → [[Security Code Review Checklist - Apps That Hold Secrets]]; fuzzing parsers → [[Property-Based Testing and Fuzzing]].

## 1. Where DAST fits

| Layer | Finds | Tools (checked 2026-12-01 where versioned) | When |
|---|---|---|---|
| Dependency (SCA) | Known CVEs in packages | osv-scanner v2.7.1, `npm audit`, `pnpm audit`, `dotnet list package --vulnerable --include-transitive`, pip-audit, `cargo audit`, Dependabot/Renovate | Every PR + daily |
| Secret scanning | Keys and tokens in git | gitleaks, GitHub push protection | Pre-commit + CI |
| SAST | Injection patterns, unsafe APIs, taint flows in your code | Semgrep v1.187.0, CodeQL, .NET analyzers, ESLint security plugins, Bandit/ruff `S` rules | Every PR |
| **DAST** | Runtime misconfigurations, headers, cookies, reflected/stored XSS, SQLi symptoms, info leaks, outdated client libs | **ZAP 2.17.1**, nuclei v3.11.1, testssl.sh 3.2.5 | Staging deploys + nightly |
| **Authorization tests** | IDOR / BOLA, privilege escalation, tenant isolation, missing auth on new routes | Your test framework (pytest, Vitest + supertest, xUnit + `WebApplicationFactory`, Playwright API) | Every PR |
| Manual review / pentest | Logic flaws, chained bugs | Humans | Before big launches, enterprise deals, handling payments or sensitive data at scale |

OWASP Top 10:2025 still lists **Broken Access Control** first. DAST tools find few of those. That is why section 6 exists.

## 2. ZAP essentials

### Scan types

| Scan | What it does | Risk | Time | Use |
|---|---|---|---|---|
| **Baseline** (`zap-baseline.py`) | Traditional spider for ~1 min (configurable), passive rules only | Safe: no attack payloads | 1–5 min | Every staging deploy; OK for production if your host allows crawling |
| **Full** (`zap-full-scan.py`) | Spider (+ optional Ajax spider) then **active scan** | Sends attack payloads, creates junk data, can trigger emails | 10 min – hours | Nightly on isolated staging |
| **API** (`zap-api-scan.py`) | Imports OpenAPI / SOAP / GraphQL definition, then active scan | Same as full | 5–60 min | APIs and SPAs' backends |
| **Automation Framework** (`zap.sh -cmd -autorun plan.yaml`) | Any combination of jobs in a YAML plan | Depends on jobs | Varies | When you outgrow the packaged scripts (auth, multiple contexts, custom reports) |

### Docker images (from the ZAP Docker docs, checked 2026-12-01)

| Image | Updated | Use |
|---|---|---|
| `zaproxy/zap-stable` / `ghcr.io/zaproxy/zaproxy:stable` | Full releases, rebuilt monthly | CI default |
| `zaproxy/zap-weekly` / `:weekly` | Weekly | Newest rules; Automation Framework exit codes need weekly per the docs |
| `zaproxy/zap-nightly` / `:nightly` | Daily | Testing fixes |
| `zaproxy/zap-bare` / `:bare` | Minimal | Custom setups; no packaged scan scripts |

### Common packaged-scan flags (from ZAP docs; check `--help` for your image)

| Flag | Meaning |
|---|---|
| `-t URL` | Target |
| `-r report.html`, `-J report.json`, `-w report.md`, `-x report.xml` | Reports (written to `/zap/wrk`) |
| `-c rules.tsv` | Rules config file (IGNORE/WARN/FAIL per rule) |
| `-g gen.tsv` | Generate a default rules file to start from |
| `-I` | Do not fail on warnings |
| `-a` | Include alpha passive rules |
| `-j` | Also use the Ajax spider (for JavaScript-heavy SPAs) |
| `-m N` | Spider minutes |
| `-z "options"` | Extra ZAP command-line options (e.g. `-config` overrides) |
| `-f openapi\|graphql\|soap` | API scan: definition format |

Exit codes for the packaged scans: **0** no failures or warnings, **1** at least one FAIL, **2** at least one WARN and no FAIL, **3** another error (**unverified** against 2.17; check the docs page for your version).

### Rules file

Generate once with `-g`, commit it, then edit. Format: rule id, tab, action, tab, (name).

```tsv
10010	FAIL	(Cookie No HttpOnly Flag)
10011	FAIL	(Cookie Without Secure Flag)
10020	FAIL	(Missing Anti-clickjacking Header)
10021	FAIL	(X-Content-Type-Options Header Missing)
10038	FAIL	(Content Security Policy (CSP) Header Not Set)
10035	WARN	(Strict-Transport-Security Header Not Set)
10096	IGNORE	(Timestamp Disclosure - Unix) # build ids look like timestamps; reviewed 2026-12-01
10027	WARN	(Information Disclosure - Suspicious Comments)
40012	FAIL	(Cross Site Scripting (Reflected))
40018	FAIL	(SQL Injection)
```

(Rule ids above are the long-standing ZAP ids as remembered; regenerate the file with `-g` to get the exact list for 2.17.1.) Keep `IGNORE` rare and always with a dated comment. Store the file next to the workflow so reviewers see changes.

## 3. Authenticated scanning

Most bugs live behind login. Options, simplest first:

1. **Header token**: create a dedicated test user in staging, mint a long-lived API token or session cookie for it, and pass it as a secret. The packaged scans read these environment variables:
   - `ZAP_AUTH_HEADER` (default `Authorization`)
   - `ZAP_AUTH_HEADER_VALUE` (for example `Bearer <token>`)
   - `ZAP_AUTH_HEADER_SITE` (only send to this host)
2. **Cookie session**: set `ZAP_AUTH_HEADER=Cookie` and `ZAP_AUTH_HEADER_VALUE=session=...` for a staging session that does not expire during the scan.
3. **Automation Framework authentication**: form-based, JSON-based or browser-based login with verification strings and a logged-out indicator, defined per context in the plan. Use when sessions are short or need CSRF tokens.

Rules:

- Use a **test tenant** with fake data. Active scans will submit forms, create records and may trigger emails or webhooks: point email and payment providers at sandboxes in staging.
- Exclude logout, delete-account and "send invite" URLs from the spider and active scan, or the scan will log itself out or spam.
- Scan as **two roles** (normal user, admin) in separate runs.

## 4. Other DAST-style checks worth automating

| Check | Tool / method | Notes |
|---|---|---|
| TLS configuration | testssl.sh 3.2.5 (`testssl.sh --jsonfile out.json https://staging.example.com`) | Protocols, ciphers, certificate chain, HSTS |
| Security headers | A Playwright or curl test that asserts headers on key routes | Faster and more precise than waiting for ZAP |
| Known-exposure templates | nuclei v3.11.1 with community templates (`-tags exposure,misconfig`) | Exposed `.git`, `.env`, debug consoles, default credentials; review templates before running, some are intrusive |
| Rate limiting | k6 or a pytest loop against login/OTP endpoints in staging | Expect 429 after the documented limit ([[Load and Soak Testing for Backends]]) |
| CORS | Test with `Origin: https://evil.example` | Must not reflect arbitrary origins with credentials |
| Open redirects | Unit tests for your redirect validator | `?next=//evil.example` must be refused |
| File upload | Upload polyglots, oversized files, SVG with script | Combine with [[Metadata Stripping and Privacy Scrubber Build Guide]] for image pipelines |

## 5. Triage: turning a ZAP report into fixes

| Alert | Usually means | Typical fix | Often a false positive when |
|---|---|---|---|
| CSP header not set | No `Content-Security-Policy` | Add CSP (nonce-based for Next.js) | Never ignore on HTML pages; fine on JSON-only APIs |
| Missing anti-clickjacking | No `frame-ancestors` / `X-Frame-Options` | `frame-ancestors 'none'` in CSP | Pages meant to be embedded (then allow-list) |
| Cookie without Secure / HttpOnly / SameSite | Session cookie flags | Set all three on auth cookies | Non-sensitive preference cookies read by JS |
| Strict-Transport-Security not set | No HSTS | `max-age=31536000; includeSubDomains` | Staging on plain HTTP (fix staging to use HTTPS) |
| X-Content-Type-Options missing | No `nosniff` | Add header globally | Rarely |
| Vulnerable JS library | Old jQuery/Bootstrap/etc. detected in served files | Upgrade; remove unused | Library patched but version string unchanged (rare) |
| Application error disclosure | Stack traces in responses | Production error handler; no debug in staging either | Custom pages containing the word "error" |
| Reflected XSS | Input echoed without encoding | Output encoding, framework escaping, CSP | Scanner saw its payload in a JSON response with `application/json` and `nosniff` |
| SQL injection | DB error or timing difference | Parameterised queries | Timing noise on slow staging (re-run, check logs) |
| Timestamp / hash disclosure | Numbers that look like timestamps | Usually ignore with reason | Build ids, cache busters |
| Information disclosure - suspicious comments | Words like "TODO", "admin" in JS | Strip comments in builds | Minified vendor bundles |

Process: one issue per real finding with the ZAP rule id; fix; add a regression test (header test, encoding test or auth test); keep the rules file honest. Log scan results over time; a new FAIL after a dependency bump is a signal.

## 6. Authorization tests: the part scanners cannot do

For every route that takes an id or acts on a resource, write tests for:

| Case | Expected |
|---|---|
| Anonymous request | 401 |
| Authenticated user, own resource | 200 |
| Authenticated user, **another user's** resource in the same tenant (if not shared) | 403 or 404 |
| Authenticated user, resource in **another tenant** | 404 (do not confirm existence) |
| Lower role calling an admin action | 403 |
| Changing ownership fields in the body (`ownerId`, `tenantId`, `role`) | Ignored or 400 (mass assignment) |
| New route added without a test | CI fails (route inventory test) |

The **route inventory test** lists every registered route from the framework (FastAPI `app.routes`, ASP.NET Core `EndpointDataSource`, Express/Hono router tables) and fails if a route is not in either a "public" allowlist or the authz test matrix. This is the single most effective guard against "forgot the auth check on the new endpoint".

## Decision guide

| Project | Minimum security testing | Add when it grows |
|---|---|---|
| Static marketing site / docs | Header test, TLS check, ZAP baseline monthly | CSP report-only monitoring |
| Web/SaaS with accounts | SCA + secrets + SAST on PRs; authz matrix + route inventory; ZAP baseline on staging deploys | Nightly authenticated full scan; annual pentest; bug bounty |
| Public API (mobile app backend, game backend) | Authz matrix; ZAP API scan against OpenAPI; rate-limit tests on auth endpoints | Contract tests ([[Contract Testing Between App and Your Own API]]); fuzzing of parsers |
| Discord bot with a web dashboard | Dashboard authz tests (guild = tenant); OAuth state/redirect tests; ZAP baseline on the dashboard | Full scan of dashboard API on staging |
| Roblox game with an HTTP backend | Request signing/secret check tests; authz per player id; ZAP API scan on staging | Replay-protection tests; load tests on the endpoints the game calls |
| Desktop app with a licence/update server | Server authz + rate limits; TLS check; ZAP API scan | Signed-manifest tests ([[Secure Auto-Update and Supply-Chain Safety]]) |
| Browser extension with a backend | Backend as above; message-origin tests in the extension ([[Browser Extension End-to-End Testing]]) | CSP and remote-code checks before each store submission |

## Quick reference

| Task | Command (Not run — check before use) |
|---|---|
| Baseline scan, HTML + JSON reports | `docker run --rm -v "$PWD:/zap/wrk:rw" ghcr.io/zaproxy/zaproxy:stable zap-baseline.py -t https://staging.example.com -r base.html -J base.json` |
| Generate a starter rules file | `... zap-baseline.py -t https://staging.example.com -g rules.tsv` |
| Baseline using the rules file, warnings allowed | `... zap-baseline.py -t https://staging.example.com -c rules.tsv -I` |
| Full scan with Ajax spider | `... zap-full-scan.py -t https://staging-scan.example.com -j -c rules.tsv -r full.html` |
| API scan from OpenAPI | `... zap-api-scan.py -t https://api-staging.example.com/openapi.json -f openapi -c rules.tsv -r api.html` |
| Automation Framework plan | `docker run -v "$PWD:/zap/wrk/:rw" -t zaproxy/zap-stable zap.sh -cmd -autorun /zap/wrk/zap.yaml` (command from the ZAP Docker docs) |
| Dependency scan (any repo) | `osv-scanner scan source -r .` (**unverified** v2 sub-command syntax; `osv-scanner -r .` in v1) |
| .NET vulnerable packages | `dotnet list package --vulnerable --include-transitive` |
| npm | `npm audit --omit=dev` |
| Python | `pip-audit` |
| SAST | `semgrep scan --config auto` (rules download from the Semgrep registry; check its terms for commercial use) |
| TLS | `testssl.sh --quiet --jsonfile tls.json https://staging.example.com` |
| Exposure templates | `nuclei -u https://staging.example.com -tags exposure,misconfig -severity medium,high,critical` |

## What great looks like

- [ ] Dependency, secret and SAST scanning on every PR; DAST on staging deploys and nightly.
- [ ] ZAP rules file committed, every `IGNORE` has a dated reason.
- [ ] Baseline scan gates staging → production promotion on new FAILs.
- [ ] Full/API scans run authenticated as at least two roles against isolated staging with sandboxed email/payments.
- [ ] Logout and destructive URLs excluded from crawling.
- [ ] Authorization matrix tests for every id-taking route; route inventory test fails on untested routes.
- [ ] Security headers asserted by fast tests, not only by the scanner.
- [ ] Findings tracked as issues with regression tests.
- [ ] Scans never run against production with active rules, or against third parties.
- [ ] Reports stored as CI artefacts (they can contain URLs with ids: keep them private).

## Worked example 1: Next.js SaaS on staging (GitHub Actions)

A Next.js 16 SaaS ([[Template - Next.js SaaS App]]) deploys previews and a `staging` environment. Plan:

- On every push to `main`: deploy to staging → **ZAP baseline** with auth header → fail on new FAIL rules.
- Nightly: **full scan** with the Ajax spider against a separate `staging-scan` deployment whose database is reset before each run.
- Every PR: Playwright header test + authz tests (fast).

Not run — check before use. Action versions are the latest release tags on GitHub on 2026-12-01; pin to a commit SHA in real projects ([[Secure Auto-Update and Supply-Chain Safety]]).

```yaml
# .github/workflows/dast.yml
name: dast
on:
  workflow_run:
    workflows: ["deploy-staging"]
    types: [completed]
  schedule:
    - cron: "17 2 * * *"        # nightly full scan
  workflow_dispatch:

permissions:
  contents: read
  issues: write                  # the ZAP actions can open/update an issue with results

jobs:
  baseline:
    if: github.event_name != 'schedule' && (github.event.workflow_run.conclusion == 'success' || github.event_name == 'workflow_dispatch')
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - name: ZAP baseline (passive)
        uses: zaproxy/action-baseline@v0.15.0
        env:
          ZAP_AUTH_HEADER: Authorization
          ZAP_AUTH_HEADER_VALUE: ${{ secrets.STAGING_SCAN_TOKEN }}   # test user in a test tenant
          ZAP_AUTH_HEADER_SITE: staging.example.com
        with:
          target: https://staging.example.com
          rules_file_name: .zap/rules.tsv
          cmd_options: "-a -m 3"
          allow_issue_writing: false
          fail_action: true

  full:
    if: github.event_name == 'schedule'
    runs-on: ubuntu-latest
    timeout-minutes: 120
    steps:
      - uses: actions/checkout@v5
      - name: Reset scan database
        run: curl -fsS -X POST -H "Authorization: Bearer ${{ secrets.SCAN_RESET_TOKEN }}" https://staging-scan.example.com/api/test/reset
      - name: ZAP full scan (active)
        uses: zaproxy/action-full-scan@v0.13.0
        env:
          ZAP_AUTH_HEADER_VALUE: ${{ secrets.STAGING_SCAN_TOKEN }}
          ZAP_AUTH_HEADER_SITE: staging-scan.example.com
        with:
          target: https://staging-scan.example.com
          rules_file_name: .zap/rules.tsv
          cmd_options: "-j -z \"-config spider.excludedParam=logout\""
          allow_issue_writing: false
```

The `/api/test/reset` endpoint exists only in the scan environment (guarded by a build flag and its own secret), reseeding a known tenant ([[Test Data - Builders, Factories, Fixtures and Seeding]]).

Fast header test that runs on every PR (Playwright 1.65, [[End-to-End Web Testing with Playwright]]):

Not run — check before use.

```ts
// tests/security-headers.spec.ts
import { test, expect } from "@playwright/test";

const routes = ["/", "/login", "/app", "/pricing"];

for (const path of routes) {
  test(`security headers on ${path}`, async ({ request }) => {
    const res = await request.get(path, { maxRedirects: 0 });
    const h = res.headers();
    expect(h["content-security-policy"], "CSP").toBeTruthy();
    expect(h["content-security-policy"]).toContain("frame-ancestors");
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["referrer-policy"]).toBeTruthy();
    if (process.env.BASE_URL?.startsWith("https://")) {
      expect(h["strict-transport-security"]).toMatch(/max-age=\d{7,}/);
    }
  });
}

test("session cookie flags", async ({ page, context }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(process.env.TEST_USER_EMAIL!);
  await page.getByLabel("Password").fill(process.env.TEST_USER_PASSWORD!);   // seeded test account, CI secret
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/app");
  const session = (await context.cookies()).find((c) => c.name.includes("session"));
  expect(session?.httpOnly).toBe(true);
  expect(session?.sameSite).not.toBe("None");
  if (process.env.BASE_URL?.startsWith("https://")) expect(session?.secure).toBe(true);
});
```

## Worked example 2: FastAPI backend for a mobile app or game (API scan + authz tests)

A FastAPI service backs a mobile companion app and a game's web shop. It publishes an OpenAPI document at `/openapi.json`.

### API scan (local Docker, staging target)

Not run — check before use.

```bash
docker run --rm -v "$PWD:/zap/wrk:rw" \
  -e ZAP_AUTH_HEADER=Authorization \
  -e ZAP_AUTH_HEADER_VALUE="Bearer $STAGING_SCAN_TOKEN" \
  -e ZAP_AUTH_HEADER_SITE=api-staging.example.com \
  ghcr.io/zaproxy/zaproxy:stable \
  zap-api-scan.py -t https://api-staging.example.com/openapi.json -f openapi \
    -c rules.tsv -r api-report.html -J api-report.json
```

ZAP fills parameters with generated values; give it realistic ids by seeding the scan tenant with known objects and documenting `example` values in the OpenAPI schema.

### Authorization matrix + route inventory (pytest)

Ran on 2026-12-01 in a fresh venv on Python 3.15.0 with FastAPI 0.165.0, Starlette 1.10.0, httpx 0.29.0 and pytest 9.2.0: 9 tests passed; after temporarily adding an untested `GET /new-route`, the route inventory test failed with `routes without authz tests: [('GET', '/new-route')]` as intended.

```python
# app.py — a tiny multi-tenant API with one deliberate rule: invoices are visible to their tenant only.
from fastapi import Depends, FastAPI, Header, HTTPException

app = FastAPI()

USERS = {  # token -> (user_id, tenant_id, role)  (test fixture data, not real tokens)
    "t-alice": ("alice", "tenant-a", "member"),
    "t-adam": ("adam", "tenant-a", "admin"),
    "t-bob": ("bob", "tenant-b", "member"),
}
INVOICES = {"inv-1": {"id": "inv-1", "tenant": "tenant-a", "amount": 120},
            "inv-2": {"id": "inv-2", "tenant": "tenant-b", "amount": 75}}

def current_user(authorization: str | None = Header(default=None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(401)
    user = USERS.get(authorization.removeprefix("Bearer "))
    if not user:
        raise HTTPException(401)
    return {"id": user[0], "tenant": user[1], "role": user[2]}

@app.get("/health")
def health():
    return {"ok": True}

@app.get("/invoices/{invoice_id}")
def get_invoice(invoice_id: str, user=Depends(current_user)):
    inv = INVOICES.get(invoice_id)
    if not inv or inv["tenant"] != user["tenant"]:
        raise HTTPException(404)          # do not reveal other tenants' ids
    return inv

@app.delete("/invoices/{invoice_id}")
def delete_invoice(invoice_id: str, user=Depends(current_user)):
    inv = INVOICES.get(invoice_id)
    if not inv or inv["tenant"] != user["tenant"]:
        raise HTTPException(404)
    if user["role"] != "admin":
        raise HTTPException(403)
    return {"deleted": invoice_id}
```

```python
# test_authz.py
import pytest
from fastapi.routing import APIRoute
from fastapi.testclient import TestClient

from app import app

client = TestClient(app)
H = lambda token: {"Authorization": f"Bearer {token}"}

PUBLIC = {("GET", "/health")}
MATRIX = {   # (method, path template) -> list of (token or None, concrete path, expected status)
    ("GET", "/invoices/{invoice_id}"): [
        (None, "/invoices/inv-1", 401),
        ("t-alice", "/invoices/inv-1", 200),
        ("t-bob", "/invoices/inv-1", 404),       # other tenant
        ("t-alice", "/invoices/missing", 404),
    ],
    ("DELETE", "/invoices/{invoice_id}"): [
        (None, "/invoices/inv-1", 401),
        ("t-alice", "/invoices/inv-1", 403),     # member cannot delete
        ("t-adam", "/invoices/inv-1", 200),
        ("t-bob", "/invoices/inv-1", 404),
    ],
}

def all_routes():
    for r in app.routes:
        if isinstance(r, APIRoute):
            for m in r.methods:
                yield (m, r.path)

def test_every_route_is_public_or_in_matrix():
    missing = [r for r in all_routes() if r not in PUBLIC and r not in MATRIX]
    assert missing == [], f"routes without authz tests: {missing}"

@pytest.mark.parametrize("route,token,path,expected",
    [(route, t, p, e) for route, cases in MATRIX.items() for (t, p, e) in cases])
def test_authz_matrix(route, token, path, expected):
    method = route[0]
    resp = client.request(method, path, headers=H(token) if token else {})
    assert resp.status_code == expected, f"{method} {path} as {token}: {resp.status_code}"
```

The same matrix idea works in TypeScript (Vitest + supertest against Hono/Express) and C# (xUnit `[Theory]` + `WebApplicationFactory`, see [[Integration Tests with SQLite and Testcontainers]]). For a Discord bot's web dashboard, the "tenant" is the guild: test that a user who manages guild A cannot change guild B's settings by editing the guild id in the request.

## Common AI mistakes

| AI-generated mistake | Why it is wrong | Fix |
|---|---|---|
| Runs the ZAP full scan against production | Attack payloads, junk data, emails to real users, possible ToS breach | Isolated staging only; baseline at most for production |
| Ignores every alert to make CI green | Hides real issues | Rules file with reasons; fix FAILs |
| Scans unauthenticated only | Misses most of the app | Auth header / AF authentication, two roles |
| Treats a clean ZAP report as "secure" | DAST misses access control and logic flaws | Authz matrix + route inventory |
| Puts the scan user's token in the workflow file | Secret leak | GitHub secret, test tenant, rotate |
| Uses `@main` or floating tags for actions | Supply-chain risk | Pin versions or SHAs |
| Scans third-party APIs the app calls | Not yours to test; may break terms | Exclude external hosts |
| Writes authz tests only for "happy" users | IDOR stays untested | Cross-tenant and lower-role cases for every route |
| Returns 403 for other tenants' resources | Confirms the id exists | 404 for cross-tenant access |

## FAQ

**Is ZAP enough for a small SaaS?** With dependency scanning, SAST and authz tests, yes for most early products. Add a manual pentest before handling payments directly, health data or enterprise customers who ask for it.

**Baseline or full in CI?** Baseline on every staging deploy (fast, safe). Full scan nightly or weekly on an isolated copy.

**Can I scan a single-page app?** Use the Ajax spider (`-j`) or, better, scan the API directly with the API scan, since that is where the security decisions are.

**How do I stop the scan from logging out?** Exclude logout URLs from the spider and active scan, and use a header token instead of a cookie that a logout would clear.

**Do I need Burp Suite?** For manual testing it is excellent (Community edition is free, Professional is paid). For CI, ZAP is the common free choice.

**What about my Roblox game or Discord bot?** Their HTTP backends and dashboards are web apps: scan those. Never scan Roblox or Discord themselves.

## Pitfalls

| Pitfall | Fix |
|---|---|
| Staging on HTTP so HSTS and Secure-cookie checks are useless | HTTPS on staging, same headers as production |
| Scan takes hours and times out | Limit spider minutes, scope contexts, scan API definitions instead of crawling |
| Active scan fills the DB with junk | Separate scan environment reset before each run |
| Rate limiter blocks the scanner | Allowlist the CI runner's IP in staging only, or lower scan threads |
| WAF/CDN in front of staging hides real responses | Scan the origin (private network) or disable WAF for the scan host |
| Report artefacts public | Private artefacts; reports contain URLs and ids |
| Findings re-appear after "fix" | Add a regression test with the rule's condition |

## Unverified / changes fast

- Versions read from GitHub releases on 2026-12-01: ZAP v2.17.1 (2026-11-29), action-baseline v0.15.0, action-full-scan v0.13.0, action-api-scan v0.10.0 (all 2025-10-24), nuclei v3.11.1, osv-scanner v2.7.1, Semgrep v1.187.0, testssl.sh v3.2.5.
- Packaged-scan flag list, exit codes and ZAP rule ids are from ZAP documentation as remembered; the Docker docs page re-checked on 2026-12-01 confirmed only image names, `-t` and the Automation Framework command.
- GitHub Action input names (`rules_file_name`, `cmd_options`, `allow_issue_writing`, `fail_action`) and `actions/checkout@v5` — check each action's README.
- The pytest example ran (FastAPI 0.165.0, httpx 0.29.0, 2026-12-01); the YAML, Docker and Playwright examples were not run.

## Real-world references

- Fixes for what scanners find: [[Web Security - OWASP Top 10 2025, CSP and Headers]], [[API Security Hardening Checklist]].
- Breach stories and their root causes: [[Postmortems - Security Breaches in Password Managers and Auth]], [[Postmortems - Supply Chain and Update Failures]].
- Standards (OWASP ASVS, Top 10): [[Standards, RFCs and Specs Every App Developer Meets]].
- Templates with CI to extend: [[Template - Next.js SaaS App]], [[Template - Python FastAPI Service]], [[Template - ASP.NET Core API]].

## Sources

- ZAP Docker documentation (images, packaged scans, Automation Framework command): https://www.zaproxy.org/docs/docker/about/ — checked 2026-12-01.
- ZAP releases: https://github.com/zaproxy/zaproxy/releases — v2.17.1 checked 2026-12-01.
- ZAP GitHub Actions: https://github.com/zaproxy/action-baseline , https://github.com/zaproxy/action-full-scan , https://github.com/zaproxy/action-api-scan — release tags checked 2026-12-01.
- ZAP baseline scan options: https://www.zaproxy.org/docs/docker/baseline-scan/ — not re-fetched.
- nuclei, osv-scanner, Semgrep, testssl.sh releases on GitHub — checked 2026-12-01.
- OWASP Top 10:2025 and ASVS: https://owasp.org — not re-fetched.

## Related

- [[Web Security - OWASP Top 10 2025, CSP and Headers]] · [[API Security Hardening Checklist]] · [[Secure Coding Quick Checks by Stack]]
- [[End-to-End Web Testing with Playwright]] · [[Integration Tests with SQLite and Testcontainers]]
- [[Load and Soak Testing for Backends]] · [[Fault Injection and Resilience Testing]]
- [[Test Data - Builders, Factories, Fixtures and Seeding]] · [[Testing Discord Bots]]
- [[Security Code Review Checklist - Apps That Hold Secrets]] · [[Testing & Quality MOC]]
