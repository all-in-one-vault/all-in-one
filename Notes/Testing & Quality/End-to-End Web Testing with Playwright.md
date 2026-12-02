---
created: 2026-11-28
updated: 2026-12-01
tags: [software, testing, e2e, playwright, web]
source: claude-chat
cssclasses: [sec-testing]
type: walkthrough
summary: "Set up Playwright Test (1.65 as of 2026-11) for a web app or PWA: config with webServer, role-based locators, logged-in state, network mocking, API seeding, visual and accessibility checks, traces, flaky-test controls and a sharded GitHub Actions job, plus Playwright for .NET."
use-when: ["adding end-to-end tests to a web app, SaaS or PWA", "testing sign-up, login, checkout or other critical web flows", "web E2E tests are flaky or slow", "wiring Playwright into GitHub Actions", "testing a Tauri or Vite frontend in a real browser"]
stack: [typescript, playwright, nodejs, github-actions, csharp]
level: intermediate
verified: 2026-11-28
---

# End-to-End Web Testing with Playwright

> [!summary] TL;DR
> - **Playwright Test** is the default web E2E runner. Newest seen: **1.65.0 (5 Nov 2026)**, patch 1.65.1 on npm by 2026-12-01, which third-party summaries say dropped Node.js 20 and added Bun support and failure-only reports. Read its breaking changes before upgrading.
> - Keep **3–8 E2E flows** per web app: sign-up/login, the core job, payment, settings. Everything else goes to Vitest and API/integration tests.
> - Use **role-based locators** (`getByRole`, `getByLabel`) and web-first assertions (`await expect(...).toBeVisible()`); never `waitForTimeout`.
> - Log in **once** in a setup project and reuse `storageState`; seed data through the API, not the UI; mock third parties with `page.route`.
> - CI: `npx playwright install --with-deps`, `retries: 2` on CI only, `trace: "on-first-retry"`, upload the HTML report, shard when the suite passes ~5 minutes. Treat "flaky" results as bugs.

## Use this note when

- You're adding browser tests to a web app, PWA, browser-extension options page or a Tauri/Vite frontend.
- Your web E2E tests are slow or flaky.
- **Read instead:** WebView2 inside a desktop app → [[UI Automation for Desktop and Web]]; unit tests for TypeScript → [[Testing TypeScript, Python and Rust Code]]; what to build for web → [[Web Apps and PWAs Build Guide]]; browser extensions → [[Browser Extensions Build Guide]] and [[Browser Extension End-to-End Testing]]; phone apps → [[Testing Mobile Companion Apps]]; accessibility details → [[Accessibility Testing for Windows Apps]].

## What to cover at E2E level

| Flow | Why it's E2E-worthy |
|---|---|
| Sign up → verify → first use | Many systems (auth, email, DB) meet here |
| Login, logout, password reset | Broken auth = no users |
| The core job (create a project, export a file, etc.) | The reason people pay |
| Checkout / upgrade with test payment | Revenue; webhooks and redirects |
| Settings save and reload | Persistence across the stack |
| One mobile-viewport run of the core job | Layout bugs that only show on phones |

Validation rules, formatting, reducers and API edge cases go **lower**: Vitest for frontend logic, integration tests for the API ([[Integration Tests with SQLite and Testcontainers]]).

## Setup

Not run — check before use.
```powershell
npm init playwright@latest          # creates playwright.config.ts, tests/, example spec
npx playwright install --with-deps  # browsers (and on Linux, system deps)
npx playwright test                 # run
npx playwright test --ui            # UI mode: watch, time-travel debugging
npx playwright codegen http://localhost:5173   # record a starting point, then clean it up
npx playwright show-report
```

`playwright.config.ts`:

Not run — check before use.
```ts
import { defineConfig, devices } from "@playwright/test";

const isCI = !!process.env.CI;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: isCI,                    // a stray test.only fails CI
  retries: isCI ? 2 : 0,
  workers: isCI ? 2 : undefined,
  reporter: isCI ? [["html", { open: "never" }], ["github"]] : "list",
  timeout: 30_000,
  expect: { timeout: 5_000 },
  use: {
    baseURL: process.env.BASE_URL ?? "http://localhost:5173",
    trace: "on-first-retry",           // full trace when a test needed a retry
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    { name: "setup", testMatch: /.*\.setup\.ts/ },
    { name: "chromium", use: { ...devices["Desktop Chrome"], storageState: "e2e/.auth/user.json" }, dependencies: ["setup"] },
    { name: "firefox",  use: { ...devices["Desktop Firefox"], storageState: "e2e/.auth/user.json" }, dependencies: ["setup"] },
    { name: "webkit",   use: { ...devices["Desktop Safari"], storageState: "e2e/.auth/user.json" }, dependencies: ["setup"] },
    { name: "mobile",   use: { ...devices["Pixel 7"], storageState: "e2e/.auth/user.json" }, dependencies: ["setup"] },
  ],
  webServer: {
    command: "npm run dev",            // or "npm run build && npm run preview" for production-like runs
    url: "http://localhost:5173",
    reuseExistingServer: !isCI,
    timeout: 120_000,
  },
});
```

Add `e2e/.auth/` to `.gitignore`: it contains session cookies. Device names (`Pixel 7`) come from Playwright's device list; check `devices` in your version.

## Writing tests that don't flake

Not run — check before use.
```ts
// e2e/projects.spec.ts
import { test, expect } from "@playwright/test";

test("create a project and see it in the list", async ({ page }) => {
  await page.goto("/projects");
  await page.getByRole("button", { name: "New project" }).click();
  await page.getByLabel("Project name").fill("Weeknight recipes");
  await page.getByRole("button", { name: "Create" }).click();

  await expect(page.getByRole("status")).toHaveText("Project created");
  await expect(page.getByRole("link", { name: "Weeknight recipes" })).toBeVisible();
});
```

Rules:
- **Locators by role, label, text the user sees, or `data-testid`** as a last resort. Not CSS classes or XPath.
- **Web-first assertions** (`await expect(locator).toHaveText(...)`) retry until the timeout. `expect(await locator.textContent())` doesn't retry; avoid it.
- **No `page.waitForTimeout`.** Wait for a visible result, a URL (`await expect(page).toHaveURL(/projects/)`) or a response (`page.waitForResponse`).
- **Unique data per test** (`Weeknight recipes ${test.info().testId}`) so parallel tests don't collide.
- **One behaviour per test**; long journeys use `test.step` for readable reports.

### Logging in once

Not run — check before use.
```ts
// e2e/auth.setup.ts
import { test as setup, expect } from "@playwright/test";

setup("authenticate", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(process.env.E2E_USER_EMAIL ?? "e2e-user@example.test");
  await page.getByLabel("Password").fill(process.env.E2E_USER_PASSWORD ?? "YOUR_TEST_PASSWORD");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("button", { name: "Account" })).toBeVisible();
  await page.context().storageState({ path: "e2e/.auth/user.json" });
});
```

The test account exists only in the test/staging environment. Its password comes from a CI secret; the placeholder is never a real password. Tests that need a logged-out state override with `test.use({ storageState: { cookies: [], origins: [] } })`.

### Seed data through the API

Not run — check before use.
```ts
// e2e/fixtures.ts — a custom fixture that creates and cleans up a project via the API
import { test as base, expect } from "@playwright/test";

type Fixtures = { project: { id: string; name: string } };

export const test = base.extend<Fixtures>({
  project: async ({ request }, use, testInfo) => {
    const name = `p-${testInfo.testId}`;
    const res = await request.post("/api/projects", { data: { name } });
    expect(res.ok()).toBeTruthy();
    const project = await res.json();
    await use(project);
    await request.delete(`/api/projects/${project.id}`);
  },
});
export { expect };
```

Not run — check before use.
```ts
// e2e/rename.spec.ts
import { test, expect } from "./fixtures";

test("rename a project", async ({ page, project }) => {
  await page.goto(`/projects/${project.id}`);
  await page.getByRole("button", { name: "Rename" }).click();
  await page.getByLabel("Project name").fill(`${project.name}-renamed`);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`${project.name}-renamed`);
});
```

The `request` fixture shares the browser context's base URL; whether it also shares `storageState` cookies depends on configuration (**unverified**: if API calls return 401, create the request context with the same `storageState`).

### Mock third parties and failure cases

Not run — check before use.
```ts
test("shows a friendly error when the licence API is down", async ({ page }) => {
  await page.route("**/api/licence/validate", (route) =>
    route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "down" }) }),
  );
  await page.goto("/account");
  await expect(page.getByRole("alert")).toContainText("try again");
});

test("blocks analytics in tests", async ({ page }) => {
  await page.route(/analytics|segment|plausible/, (route) => route.abort());
  await page.goto("/");
});
```

Mock **third parties** (analytics, payment UI you can't drive, maps). Don't mock **your own API** in E2E tests: that's what makes them end to end. For payments, use the provider's test mode and test cards; never real card numbers.

### Visual and accessibility checks

Not run — check before use.
```ts
import AxeBuilder from "@axe-core/playwright";

test("pricing page looks right and has no a11y violations", async ({ page }) => {
  await page.goto("/pricing");
  await expect(page).toHaveScreenshot("pricing.png", { fullPage: true, maxDiffPixelRatio: 0.01 });
  const a11y = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(a11y.violations).toEqual([]);
});
```

Screenshot baselines differ by OS and browser. Generate and compare them **in the same environment** (for example only in the Linux CI container), and update with `npx playwright test --update-snapshots` after reviewing the diff. Mask dynamic areas with the `mask` option.

## Traces and debugging

- `trace: "on-first-retry"` records DOM snapshots, network, console and actions for any retried test. Open with `npx playwright show-trace trace.zip` or in the HTML report.
- `npx playwright test --debug` opens the inspector and pauses; `await page.pause()` pauses at a line.
- `--headed` shows the browser; `--project=chromium` runs one project; `-g "rename"` filters by title.

## CI: GitHub Actions

Not run — check before use.
```yaml
# .github/workflows/e2e.yml
name: e2e
on:
  pull_request:
  push:
    branches: [main]

jobs:
  e2e:
    runs-on: ubuntu-latest
    timeout-minutes: 30
    strategy:
      fail-fast: false
      matrix:
        shard: [1/2, 2/2]
    env:
      CI: true
      E2E_USER_EMAIL: ${{ secrets.E2E_USER_EMAIL }}
      E2E_USER_PASSWORD: ${{ secrets.E2E_USER_PASSWORD }}
    steps:
      - uses: actions/checkout@v7            # major versions unverified; pin to SHAs
      - uses: actions/setup-node@v7
        with:
          node-version: 22                   # 1.65 reportedly dropped Node 20
          cache: npm
      - run: npm ci
      - run: npx playwright install --with-deps
      - run: npx playwright test --shard=${{ matrix.shard }}
      - uses: actions/upload-artifact@v4
        if: ${{ !cancelled() }}
        with:
          name: playwright-report-${{ strategy.job-index }}
          path: playwright-report/
          retention-days: 14
```

Sharded runs produce several reports; Playwright can merge blob reports (`reporter: "blob"` in CI, then `npx playwright merge-reports`) if you want one HTML report (**unverified** exact steps for 1.65).

For a deployed staging environment instead of `webServer`, set `BASE_URL` to the staging URL and remove the `webServer` block for that job.

## Flaky tests

1. CI retries (`retries: 2`) hide flakes unless you look. The HTML report marks tests as **flaky** when they passed on retry; review that list weekly.
2. Playwright has an option to fail the run when any test is flaky (`failOnFlakyTests` in config / `--fail-on-flaky-tests`, **unverified** name for 1.65). Turn it on once the suite is stable.
3. Usual causes: assertions without auto-waiting, shared test data, animations (set `reducedMotion: "reduce"` in `use`), time-dependent UI (use `page.clock` to control time, available in recent versions), third-party scripts (block them).
4. Quarantine with `test.fixme()` and an issue link; fix within a week ([[Solo Developer Testing Strategy]]).

Not run — check before use.
```ts
test("trial banner shows days left", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-11-28T10:00:00Z"));   // control Date.now in the page
  await page.goto("/account");
  await expect(page.getByText("13 days left")).toBeVisible();
});
```

## Playwright for .NET

If the backend is ASP.NET Core and you'd rather keep everything in C#, `Microsoft.Playwright` has test-framework packages (`Microsoft.Playwright.MSTest`, `Microsoft.Playwright.NUnit`, and an xUnit package; whether there's an xUnit **v3** package is **unverified**). The locator and assertion API mirrors the TypeScript one:

Not run — check before use.
```csharp
// Microsoft.Playwright + MSTest base class
[TestClass]
public class LoginTests : PageTest
{
    [TestMethod]
    public async Task Wrong_password_shows_error()
    {
        await Page.GotoAsync("http://localhost:5000/login");
        await Page.GetByLabel("Email").FillAsync("e2e-user@example.test");
        await Page.GetByLabel("Password").FillAsync("wrong-password-placeholder");
        await Page.GetByRole(AriaRole.Button, new() { Name = "Sign in" }).ClickAsync();
        await Expect(Page.GetByRole(AriaRole.Alert)).ToContainTextAsync("Incorrect");
    }
}
```

Install browsers with the generated script: `pwsh bin/Debug/net10.0/playwright.ps1 install`.

## AI-assisted test writing

Playwright ships an MCP server and AI "agents" for planning, generating and healing tests in recent versions (**unverified** names and maturity in 1.65). They're useful for a first draft. Review every generated test against the rules above: role locators, no timeouts, unique data, real assertions. See [[MCP for App Developers]] and [[AI Coding Assistant Workflow]].

## Visual regression that doesn't flake

`toHaveScreenshot` is free and good, but only if every run renders the same pixels. Rules that make it reliable:

1. **One rendering environment.** Generate and compare baselines inside the official Playwright Docker image pinned to the same version as `@playwright/test`, locally and in CI.
2. **Freeze what moves.** `page.clock.setFixedTime(...)`, `reducedMotion: "reduce"`, `animations: "disabled"` in the screenshot options, `mask` for avatars, ads and charts fed by live data.
3. **Wait for fonts and images.** `await page.evaluate(() => document.fonts.ready)` before the screenshot; serve fonts locally rather than from a CDN.
4. **Screenshot components, not whole pages,** where possible: `await expect(page.getByTestId("pricing-table")).toHaveScreenshot()`. A full-page diff fails for any change anywhere.
5. **Review diffs like code.** The HTML report shows expected, actual and diff side by side; update baselines only after looking (`--update-snapshots`), and commit them in the same PR as the UI change.

Not run — check before use.
```powershell
# Update baselines in the same Linux image CI uses (PowerShell; Docker Desktop running)
docker run --rm --ipc=host -v "${PWD}:/work" -w /work `
  mcr.microsoft.com/playwright:v1.65.1-noble `
  /bin/bash -c "npm ci && npx playwright test --project=chromium --update-snapshots"
```

Not run — check before use.
```ts
// e2e/visual.spec.ts
import { test, expect } from "@playwright/test";

test.use({ viewport: { width: 1280, height: 800 } });

test("pricing table", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-01T10:00:00Z"));
  await page.goto("/pricing");
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByTestId("pricing-table")).toHaveScreenshot("pricing-table.png", {
    animations: "disabled",
    mask: [page.getByTestId("live-user-count")],
    maxDiffPixelRatio: 0.002,
  });
});
```

The image tag format `vX.Y.Z-noble` matches how Microsoft publishes the image (**unverified** that a `v1.65.1-noble` tag exists; check the tag list on mcr.microsoft.com before pinning). Hosted services (Chromatic, Percy, Argos) add review UIs and cross-browser baselines; they cost money past free tiers (**unverified** current limits).

## Performance checks in E2E

Two cheap checks catch most web performance regressions without a load-testing setup:

- **Lighthouse CI** on 2–3 key pages of a production build, with budgets as assertions.
- **A bundle-size budget** in the build (for example `size-limit` or the bundler's own report) failing the PR when the main chunk grows past a set limit.

Not run — check before use.
```json
// lighthouserc.json — run with: npx @lhci/cli autorun
{
  "ci": {
    "collect": {
      "startServerCommand": "npm run start",
      "url": ["http://localhost:3000/", "http://localhost:3000/pricing"],
      "numberOfRuns": 3
    },
    "assert": {
      "assertions": {
        "categories:performance": ["error", { "minScore": 0.85 }],
        "categories:accessibility": ["error", { "minScore": 0.95 }],
        "largest-contentful-paint": ["error", { "maxNumericValue": 2500 }],
        "cumulative-layout-shift": ["error", { "maxNumericValue": 0.1 }],
        "total-blocking-time": ["warn", { "maxNumericValue": 300 }]
      }
    },
    "upload": { "target": "temporary-public-storage" }
  }
}
```

Lighthouse scores vary run to run on shared CI machines; use 3 runs (the median is asserted) and budgets with some headroom. `temporary-public-storage` uploads the report to a public URL; drop the `upload` block for private projects. Thresholds above follow Google's "good" Core Web Vitals lines (LCP ≤ 2.5 s, CLS ≤ 0.1); INP needs real-user data and isn't measured by a lab run. Load testing of the API belongs in [[Load and Soak Testing for Backends]].

## Testing apps that sign in with a third-party provider

Never automate the real provider's login page (Discord, Google, GitHub) in E2E tests: it's slow, it triggers bot detection and CAPTCHAs, and it puts real credentials in CI. Instead:

1. Add a **test-only sign-in route** that exists only when `NODE_ENV=test` (or a build flag), creates a session for a seeded user, and refuses to start in production.
2. Unit-test the OAuth callback handler separately with recorded token and user payloads.
3. Do one manual OAuth round trip per release on staging.

Not run — check before use.
```ts
// app/api/test-login/route.ts (Next.js) — compiled out of production
export async function POST(req: Request) {
  if (process.env.NODE_ENV !== "test" || process.env.ENABLE_TEST_LOGIN !== "1") {
    return new Response("Not found", { status: 404 });
  }
  const { userId } = await req.json();
  const session = await createSessionForUser(userId);        // same function the OAuth callback uses
  return new Response(null, {
    status: 204,
    headers: { "Set-Cookie": sessionCookie(session) },
  });
}
```

Add a unit test that the route returns 404 when `NODE_ENV` is `production`, so it can never ship enabled.

## Decision guide

| Need | Do |
|---|---|
| Critical user journey | Playwright E2E, Chromium on every PR, all browsers nightly |
| Form validation, formatting | Vitest unit tests |
| API behaviour | API/integration tests (or Playwright `request` for quick checks) |
| Layout regressions | A few `toHaveScreenshot` checks in one environment |
| Accessibility | axe in E2E + manual keyboard pass |
| Third-party failure handling | `page.route` mocks |
| Time-dependent UI | `page.clock` |

## Merging sharded reports into one

With shards, each job writes a **blob** report; a final job merges them into one HTML report.

Not run — check before use.
```ts
// playwright.config.ts (CI part)
reporter: isCI ? [["blob"], ["github"]] : "list",
failOnFlakyTests: isCI,           // testConfig.failOnFlakyTests exists since 1.52 (release notes, checked 2026-11-28)
```

Not run — check before use.
```yaml
# add to e2e.yml: each shard uploads blob-report/, then:
      - uses: actions/upload-artifact@v4
        if: ${{ !cancelled() }}
        with:
          name: blob-report-${{ strategy.job-index }}
          path: blob-report/
          retention-days: 3

  merge-reports:
    if: ${{ !cancelled() }}
    needs: [e2e]
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with: { node-version: 24, cache: npm }
      - run: npm ci
      - uses: actions/download-artifact@v5
        with:
          path: all-blob-reports
          pattern: blob-report-*
          merge-multiple: true
      - run: npx playwright merge-reports --reporter html ./all-blob-reports
      - uses: actions/upload-artifact@v4
        with: { name: playwright-report, path: playwright-report/, retention-days: 14 }
```

- Node: 1.65 release notes say Playwright **no longer tests on Node.js 20** and recommend 22, 24 or 26 (checked 2026-11-28).
- 1.65 also added a `failures` reporter that prints only failing tests, handy as the local reporter on a big suite: `npx playwright test --reporter=failures`.
- Cache browsers between runs only if install time hurts; the browser build is tied to the Playwright version, so key the cache on the `@playwright/test` version from `package-lock.json`.

## Running against a production build

`npm run dev` hides bugs that only appear after bundling (missing env vars, tree-shaken code, wrong base path). Run the PR suite against `npm run build && npm run preview` at least once a day.

Not run — check before use.
```ts
webServer: {
  command: isCI ? "npm run build && npm run preview -- --port 4173" : "npm run dev",
  url: isCI ? "http://localhost:4173" : "http://localhost:5173",
  reuseExistingServer: !isCI,
  timeout: 180_000,
  env: { PUBLIC_API_URL: "http://localhost:8787" },   // point the built app at a test API
},
```

Several servers (frontend + API) are allowed: `webServer` accepts an **array** of server configs, each with its own `command`, `url` and `timeout`.

## Worked example

**Target: the contact / licence-request form on a marketing website** (an Astro site, see [[Template - Astro Marketing Site]]). The form posts to `/api/contact`, which validates, rate-limits and sends an email through a provider. Bugs here are silent and expensive: a broken form looks fine but no messages arrive.

**Step 1 — decide what's E2E and what isn't.** E2E: the happy path submits and shows a thank-you; server-side validation errors show next to the right field; the honeypot blocks bots; a 429 shows a friendly message. *Not* E2E: every email-format edge case (that's a Vitest test on the validator).

**Step 2 — make the form testable.** Labels on every input (`<label for>`), the error text in an element with `role="alert"` or linked by `aria-describedby`, and a success message in `role="status"`. These are accessibility wins too, and they give you role locators.

**Step 3 — stub the email provider, not your API.** The test runs your real `/api/contact` handler; only the outbound email call is replaced. With a server-side handler, `page.route` can't see that call, so the test API gets an env var (`EMAIL_TRANSPORT=memory`) and exposes a test-only endpoint that returns what would have been sent. Only enable that endpoint when `NODE_ENV=test`.

**Step 4 — the spec.**

Not run — check before use.
```ts
// e2e/contact.spec.ts
import { test, expect } from "@playwright/test";

test.use({ storageState: { cookies: [], origins: [] } });   // anonymous visitor

test.describe("contact form", () => {
  test("sends a message and shows thanks", async ({ page, request }, testInfo) => {
    const subject = `Licence question ${testInfo.testId}`;
    await page.goto("/contact");
    await page.getByLabel("Name").fill("Test Visitor");
    await page.getByLabel("Email").fill("visitor@example.test");
    await page.getByLabel("Subject").fill(subject);
    await page.getByLabel("Message").fill("Does the tray app work on Windows 11 Home?");
    await page.getByRole("button", { name: "Send" }).click();

    await expect(page.getByRole("status")).toHaveText(/thanks/i);
    await expect(page.getByRole("button", { name: "Send" })).toBeDisabled();   // no double submit

    const outbox = await (await request.get("/api/test/outbox")).json();
    expect(outbox.some((m: { subject: string }) => m.subject.includes(subject))).toBe(true);
  });

  test("server-side validation errors show by the field", async ({ page }) => {
    await page.goto("/contact");
    await page.getByLabel("Email").fill("not-an-email");
    // bypass client-side validation to prove the server checks too
    await page.locator("form").evaluate((f) => f.setAttribute("novalidate", ""));
    await page.getByRole("button", { name: "Send" }).click();

    const email = page.getByLabel("Email");
    await expect(email).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByRole("alert")).toContainText(/valid email/i);
  });

  test("honeypot field silently drops bots", async ({ page, request }) => {
    await page.goto("/contact");
    await page.getByLabel("Name").fill("Bot");
    await page.getByLabel("Email").fill("bot@example.test");
    await page.getByLabel("Message").fill("spam");
    await page.locator('input[name="website"]').fill("http://spam.example"); // hidden field, no label by design
    await page.getByRole("button", { name: "Send" }).click();

    await expect(page.getByRole("status")).toHaveText(/thanks/i);           // bot sees success
    const outbox = await (await request.get("/api/test/outbox")).json();
    expect(outbox.some((m: { from: string }) => m.from === "bot@example.test")).toBe(false);
  });

  test("rate limit shows a friendly message", async ({ page }) => {
    await page.route("**/api/contact", (route) =>
      route.fulfill({ status: 429, headers: { "Retry-After": "60" }, body: "" }),
    );
    await page.goto("/contact");
    await page.getByLabel("Name").fill("Fast Typer");
    await page.getByLabel("Email").fill("fast@example.test");
    await page.getByLabel("Message").fill("hi");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByRole("alert")).toContainText(/try again in a minute/i);
  });
});
```

Notes on the example:
- The 429 case mocks **your own** endpoint, which breaks the "don't mock your API" rule on purpose: forcing the server to rate-limit in a parallel suite would be flaky. The real limiter gets an integration test instead ([[Integration Tests with SQLite and Testcontainers]]).
- The honeypot locator uses a CSS name selector because the field deliberately has no label. That's the one place a CSS locator is right.
- Add an axe scan of `/contact` with the error state showing; error states are where contrast and labelling bugs live.

**Step 5 — run it on CI on every PR (Chromium only) and nightly on all browsers.** Use `--project=chromium` in the PR job and the full matrix in a `schedule` job.

### Second worked example: a Discord bot's web dashboard

**Target:** a Next.js dashboard where server admins sign in with Discord, pick a guild they manage, and change the bot's settings (welcome channel, auto-mod level). Risks: a user sees or edits a guild they don't manage; settings saved in the UI don't reach the bot; the guild picker breaks for users in 200+ guilds.

**Flows (5 E2E tests):**

| Flow | How |
|---|---|
| Admin changes welcome channel | Test login as seeded admin → pick guild → change select → Save → assert toast, then assert the API (`request.get('/api/guilds/123/settings')`) returns the new channel |
| Non-admin can't open another guild's settings | Test login as seeded member → `page.goto('/guilds/123')` → expect 403 page; also `request.put` to the API returns 403 |
| 250 guilds | Seed a user with 250 guilds → picker search filters to the right one within the default timeout |
| Bot not in guild | Guild without the bot shows an "Invite bot" call to action with the right permission integer in the URL |
| Discord API down | `page.route('**/discord.com/api/**', r => r.fulfill({ status: 503 }))` → friendly error, no blank page |

**Not in E2E:** the permission-bit maths (`MANAGE_GUILD` check) is a unit test with a table of permission integers; the OAuth callback is a unit test with recorded payloads ([[Discord Bot Security, Permissions and Abuse Prevention]]). The visual check is one component screenshot of the settings card, generated in the Docker image.

**Evidence:** Playwright HTML report from CI with zero flaky tests, the Lighthouse CI report for `/` and `/guilds/[id]`, and a QA log line for the manual OAuth round trip on staging. UI direction for this kind of dashboard: [[Discord Bot Dashboard and Website UI References]].

## Pitfalls

- **Too many E2E tests.** Slow, flaky. Fix: 3–8 flows; push down.
- **CSS selectors.** Break on restyles. Fix: roles and labels.
- **Logging in through the UI in every test.** Slow. Fix: setup project + `storageState`.
- **Shared test data.** Parallel collisions. Fix: per-test data via API fixtures.
- **Real secrets in config.** Leaks. Fix: CI secrets, placeholder defaults, `.auth/` ignored.
- **Screenshot baselines from your Windows PC compared on Linux CI.** Always fails. Fix: one environment.
- **Ignoring "flaky" in the report.** Real races hide there. Fix: weekly review, fail on flaky once stable.

- **Automating a real third-party login page.** Bot detection, CAPTCHAs and leaked credentials. Fix: a test-only sign-in route that can't exist in production.
- **Full-page screenshots as the only visual check.** Any change anywhere fails. Fix: component screenshots with masks.
- **Lighthouse budgets set from a single fast run.** Fails at random on CI. Fix: 3 runs, median, headroom.

### Common AI mistakes

| Mistake | Fix |
|---|---|
| CSS or XPath selectors copied from DevTools (`div:nth-child(3) > span`) | `getByRole`, `getByLabel`, `getByTestId` |
| `await page.waitForTimeout(3000)` | Web-first assertions that auto-wait |
| Asserting on `isVisible()` without `expect` (returns immediately) | `await expect(locator).toBeVisible()` |
| Forgetting `await` on an `expect(...)` with a locator | Lint with `@typescript-eslint/no-floating-promises` and Playwright's ESLint plugin |
| Running E2E against `npm run dev` only | Run the production build at least nightly ("Running against a production build" above) |
| Updating screenshot baselines to make CI green without looking | Review the diff in the report; mention the visual change in the PR |
| Reporting "E2E passed" when tests were retried | Report the flaky count from the HTML report too |

## Checklist

- [ ] `playwright.config.ts` with `webServer`, CI retries, trace on first retry
- [ ] Setup project for login; `.auth/` in `.gitignore`
- [ ] API fixtures for test data
- [ ] Third parties blocked or mocked
- [ ] axe scan on key pages
- [ ] CI job uploads the HTML report; shards if over ~5 minutes
- [ ] Flaky list reviewed weekly

- [ ] Screenshot baselines generated in the pinned Playwright Docker image; dynamic areas masked
- [ ] Lighthouse CI (or equivalent) budgets on 2–3 key pages
- [ ] Third-party sign-in replaced by a test-only route that 404s in production (with a test proving it)

### What great looks like

- 3–8 flows, each independent, finishing in under 3 minutes total on one Chromium shard.
- Zero `waitForTimeout`, zero CSS-path selectors, zero `test.only` (enforced by `forbidOnly`).
- Every failure on CI comes with a trace, a screenshot and a video in the uploaded report.
- Visual baselines and Lighthouse budgets reviewed in the PR that changes them.
- The flaky list in the report is empty on main for a week before a release.

## Quick reference

| Command | Purpose |
|---|---|
| `npx playwright test` | Run all |
| `--ui` | UI mode |
| `--debug` | Inspector |
| `--project=chromium` | One browser |
| `-g "text"` | Filter by title |
| `--shard=1/3` | Split across machines |
| `--update-snapshots` | Accept new screenshot baselines |
| `npx playwright codegen URL` | Record |
| `npx playwright show-report` / `show-trace` | Inspect results |
| `--reporter=failures` | Only failures (1.65+) |
| `npx playwright merge-reports --reporter html ./dir` | Merge shard blob reports |

## FAQ

**Which Node version should CI use with Playwright 1.65?** Node 22, 24 or 26; the 1.65 release notes say Node 20 is no longer tested (checked 2026-11-28).

**Should I run Firefox and WebKit on every PR?** No. Chromium on PRs keeps feedback fast; run all browsers plus the mobile project nightly or before a release.

**How do I test a page that needs login without slowing every test?** Log in once in a `setup` project, save `storageState`, and make other projects depend on it. Tests that need an anonymous visitor override `storageState` with empty cookies.

**Can I mock my own API in E2E tests?** Only for states you can't produce reliably (rate limits, outages). Otherwise the point of E2E is the real API; mock third parties with `page.route`.

**Why do screenshot tests pass locally and fail on CI?** Fonts and rendering differ by OS. Generate and compare baselines only in one environment (the Linux CI image), and mask dynamic areas.

**How do I stop a flaky test hiding behind retries?** Set `failOnFlakyTests: true` once the suite is stable (available since 1.52), and review the "flaky" list in the HTML report weekly.

**Can Playwright test a browser extension?** Yes, in bundled Chromium with a persistent context; see [[Browser Extension End-to-End Testing]].

**Should I write the web E2E tests in C# because the backend is .NET?** Only if you want one language. Playwright .NET mirrors the API, but the TypeScript runner has the best tooling (UI mode, sharding, merge-reports).

**Can an AI write these tests?** It can draft them (Playwright also ships MCP tooling), but review each against the rules here; see [[Reviewing AI-Generated Code Checklist]].

**How do I test sign-in with Discord, Google or GitHub?** Don't drive the real provider. Use a test-only route that creates a session for a seeded user (404 in production, with a test proving it), unit-test the OAuth callback with recorded payloads, and do one manual round trip on staging per release.

**Where should screenshot baselines be generated?** In the official Playwright Docker image pinned to the same version as your `@playwright/test`, both locally and in CI.

**Can Playwright measure performance?** It can collect timings, but Lighthouse CI on a production build with asserted budgets is the simpler gate for page performance; API load belongs to k6 or NBomber.

## Unverified / changes fast

- 1.65 details (Node 20 dropped, Bun support, breaking-change count 10 vs 11) come from third-party summaries; check the official release notes.
- `failOnFlakyTests` option name, blob-report merge steps, `request` fixture cookie sharing.
- xUnit v3 package for Playwright .NET; Playwright agents/MCP maturity.
- GitHub Actions major versions.
- Confirmed 2026-11-28 on the official release notes: 1.65 is newest, Node 20 no longer tested, Bun support, `failures` reporter; `failOnFlakyTests` since 1.52.

- `@playwright/test` 1.65.1 was the latest on npm on 2026-12-01 (1.65.0 shipped 2026-11-05). The `mcr.microsoft.com/playwright:v1.65.1-noble` tag was not checked.
- Lighthouse CI config keys and current `@lhci/cli` version; hosted visual-testing service limits.

## Real-world references

- [[Template - Astro Marketing Site]] — the marketing site whose form the worked example tests.
- [[Template - Next.js SaaS App]] and [[Template - Vite React SPA]] — app templates that this Playwright setup slots into.
- [[Errors and Fixes - TypeScript, Node and Web Builds]] — Node/npm build errors you'll meet in the CI job.
- [[Reference Repos - Websites and Web Apps]] — open-source web apps to study for E2E suite layout.
- [[Screen Blueprints - Common App and Web Screens]] — the screens (login, settings, checkout) worth an E2E flow.
- Playwright docs: best practices — https://playwright.dev/docs/best-practices
- Playwright docs: CI and sharding — https://playwright.dev/docs/ci and https://playwright.dev/docs/test-sharding

## Sources

- https://playwright.dev/docs/release-notes — official release notes (newest seen 1.65, checked 2026-11 via search; re-read 2026-11-28: Node 20 dropped, Bun, `failures` reporter, `failOnFlakyTests` in 1.52)
- https://testdino.com/blog/playwright-1-65-release — 1.65 summary: Bun, failure-only reports, breaking changes (third-party)
- https://www.testmuai.com/blog/playwright-1-65-release/ — 1.65, Node 20 dropped (third-party)
- https://playwright.dev/docs/webview2 — WebView2 (for desktop hosts)
- https://dev.to/vitalyskadorva/accessible-web-testing-with-playwright-and-axe-core-2kg1 — axe-core with Playwright
- https://playwright.dev/docs/auth — setup projects and storageState (from memory, not re-fetched 2026-11)
- https://playwright.dev/docs/test-sharding — sharding and merge-reports (from memory, not re-fetched 2026-11)

- https://registry.npmjs.org/@playwright/test — 1.65.1 latest; GitHub release v1.65.1 (checked 2026-12-01)
- https://playwright.dev/docs/test-snapshots — `toHaveScreenshot`, `mask`, `animations`, OS-dependent baselines (from memory, not re-fetched 2026-12-01)
- https://playwright.dev/docs/docker — official Docker image (from memory, not re-fetched 2026-12-01)
- https://github.com/GoogleChrome/lighthouse-ci/blob/main/docs/configuration.md — `collect`/`assert`/`upload` config (from memory, not re-fetched 2026-12-01)
- https://web.dev/articles/vitals — LCP ≤ 2.5 s and CLS ≤ 0.1 "good" thresholds (from memory, not re-fetched 2026-12-01)

## Related

- Added 2026-12-01: [[Visual Regression Testing Across Web, Desktop and Games]] (screenshot tests in depth) · [[Testing Realtime, WebSockets and Multiplayer Code]] (`routeWebSocket`)
- [[Testing & Quality MOC]] · [[UI Automation for Desktop and Web]] · [[Testing TypeScript, Python and Rust Code]]
- [[Web Apps and PWAs Build Guide]] · [[Browser Extensions Build Guide]]
- [[Accessibility Testing for Windows Apps]] · [[Solo Developer Testing Strategy]]
- [[API Security Hardening Checklist]] · [[Auth Protocols OAuth OIDC JWT and Passkeys]]

- [[Discord Bot Dashboard and Website UI References]] · [[Web Apps and PWAs Build Guide]] · [[Performance Budgets and Measurement Recipes]] · [[Template - Next.js SaaS App]]
