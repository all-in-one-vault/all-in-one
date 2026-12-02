// Starts the built server, runs smoke + accessibility checks, and saves screenshots to ./screenshots.
// Usage: pnpm build && pnpm screenshots   (Chromium from `npx playwright install chromium`)
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";

const PORT = 4399;
const BASE = `http://127.0.0.1:${PORT}`;
const OUT = "screenshots";
const dataDir = mkdtempSync(join(tmpdir(), "waitlist-"));

const server = spawn(process.execPath, ["dist/server/entry.mjs"], {
  env: { ...process.env, PORT: String(PORT), HOST: "127.0.0.1", WAITLIST_FILE: join(dataDir, "waitlist.json") },
  stdio: "inherit",
});

async function waitForServer() {
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(BASE)).ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error("server did not start");
}

const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? ` - ${detail}` : ""}`);
};

try {
  await waitForServer();
  const browser = await chromium.launch();

  // Desktop, dark and light
  for (const theme of ["dark", "light"]) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: theme, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.goto(BASE, { waitUntil: "networkidle" });
    await page.screenshot({ path: `${OUT}/example-landing-desktop${theme === "light" ? "-light" : ""}.png` });
    if (theme === "dark") await page.screenshot({ path: `${OUT}/example-landing-desktop-full.png`, fullPage: true });
    const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag22aa"]).analyze();
    check(`axe ${theme}: no WCAG A/AA violations`, axe.violations.length === 0, axe.violations.map((v) => `${v.id} (${v.nodes.length})`).join(", "));
    await ctx.close();
  }

  // Phone width + no horizontal scroll at 320 px
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: "dark", isMobile: true, hasTouch: true });
  const p = await phone.newPage();
  await p.goto(BASE, { waitUntil: "networkidle" });
  await p.screenshot({ path: `${OUT}/example-landing-phone.png` });
  await p.setViewportSize({ width: 320, height: 700 });
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check("no horizontal scroll at 320 px", overflow <= 0, `overflow ${overflow}px`);
  await phone.close();

  // Waitlist flow: empty -> invalid -> success -> duplicate
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: "dark" });
  const page = await ctx.newPage();
  await page.goto(BASE, { waitUntil: "networkidle" });
  const form = page.locator("form#join");
  await form.locator("button[type=submit]").click();
  check("empty submit shows inline error", (await form.locator(".error").textContent()) === "Enter your email to join.");
  await form.locator("input[name=email]").fill("not-an-email");
  await form.locator("button[type=submit]").click();
  check("invalid email error tied to input", (await form.locator("input[name=email]").getAttribute("aria-invalid")) === "true");
  await page.screenshot({ path: `${OUT}/example-landing-error.png`, clip: { x: 0, y: 0, width: 1280, height: 640 } });
  await form.locator("input[name=email]").fill("ada@example.com");
  await form.locator("button[type=submit]").click();
  await form.locator(".success").waitFor({ state: "visible" });
  check("valid email shows success", (await form.locator(".success-title").textContent()) === "You're on the list.");
  await page.screenshot({ path: `${OUT}/example-landing-success.png`, clip: { x: 0, y: 0, width: 1280, height: 640 } });

  const dup = await fetch(`${BASE}/api/waitlist`, {
    method: "POST",
    headers: { accept: "application/json" },
    body: new URLSearchParams({ email: "ADA@example.com" }),
  }).then((r) => r.json());
  check("duplicate email is recognised", dup.already === true && dup.count === 1, JSON.stringify(dup));
  const count = await fetch(`${BASE}/api/waitlist`).then((r) => r.json());
  check("GET /api/waitlist returns count", count.count === 1);
  const nojs = await fetch(`${BASE}/api/waitlist`, { method: "POST", body: new URLSearchParams({ email: "x" }), redirect: "manual" });
  check("no-JS invalid post redirects to /join-error", nojs.status === 303 && nojs.headers.get("location") === "/join-error");
  const notFound = await fetch(`${BASE}/nope`);
  check("unknown page returns 404", notFound.status === 404);
  await ctx.close();

  // Open Graph image (1200x630) for public/
  const og = await browser.newContext({ viewport: { width: 1200, height: 630 }, colorScheme: "dark" });
  const ogPage = await og.newPage();
  await ogPage.goto(BASE, { waitUntil: "networkidle" });
  await ogPage.screenshot({ path: "public/og-default.png" });
  await og.close();

  await browser.close();
} finally {
  server.kill();
  rmSync(dataDir, { recursive: true, force: true });
}

const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
