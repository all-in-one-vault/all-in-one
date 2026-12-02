// Builds nothing: run `pnpm build` first. Serves dist/ with vite preview, plays the demo autopilot,
// and saves screenshots to ./screenshots. Also fails if the page logs any console error.
import { spawn } from "node:child_process";
import { chromium } from "playwright";

const BASE = "http://127.0.0.1:4173/";
// Run Vite through node directly (no shell) so killing the child really stops the server.
const server = spawn(process.execPath, ["node_modules/vite/bin/vite.js", "preview", "--host", "127.0.0.1", "--port", "4173", "--strictPort"], {
  stdio: "ignore",
});
const errors = [];

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(BASE)).ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("preview server did not start");
}

async function open(browser, url, viewport, scale = 1) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: scale });
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(url);
  await page.waitForFunction(() => window.__game?.isBooted);
  return page;
}

try {
  await waitForServer();
  const browser = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
  const desktop = { width: 1280, height: 720 };

  // 1. Menu
  let page = await open(browser, BASE, desktop);
  await page.waitForTimeout(800);
  await page.screenshot({ path: "screenshots/example-game-menu.png" });
  await page.close();

  // 2. Gameplay: autopilot catches stars; grab a frame right after a catch burst.
  page = await open(browser, `${BASE}?demo&autostart`, desktop);
  await page.waitForFunction(() => (window.__combo ?? 0) >= 7, null, { timeout: 60000 });
  await page.waitForTimeout(60);
  await page.screenshot({ path: "screenshots/example-game-play.png" });
  await page.close();

  // 3. The moment of a meteor hit (hit-stop + shake + debris + flash)
  page = await open(browser, `${BASE}?demo&autostart&reckless`, desktop);
  await page.waitForFunction(() => window.__lastHit !== undefined, null, { timeout: 30000 });
  await page.waitForTimeout(40);
  await page.screenshot({ path: "screenshots/example-game-hit.png" });

  // 4. Game over screen (same run; reckless autopilot loses its 3 lives)
  await page.waitForFunction(() => window.__lastScore !== undefined, null, { timeout: 60000 });
  await page.waitForTimeout(2000);
  await page.screenshot({ path: "screenshots/example-game-over.png" });
  await page.close();

  // 5. Phone portrait: Scale.FIT letterboxes the 16:9 game
  page = await open(browser, `${BASE}?demo&autostart`, { width: 390, height: 844 }, 2);
  await page.waitForTimeout(5000);
  await page.screenshot({ path: "screenshots/example-game-phone.png" });
  await page.close();

  await browser.close();
} finally {
  server.kill();
}

console.log(errors.length ? `Console errors:\n${errors.join("\n")}` : "No console errors.");
process.exit(errors.length ? 1 : 0);
