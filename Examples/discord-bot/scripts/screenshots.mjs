// Screenshots each scene of preview/index.html (run `pnpm preview` first).
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 800, height: 900 }, deviceScaleFactor: 2 });
await page.goto(pathToFileURL(resolve("preview/index.html")).href);
const banner = await page.locator(".banner").boundingBox();
for (const id of ["poll", "poll-closed", "remind", "remind-due", "profile", "error"]) {
  const box = await page.locator(`#${id}`).boundingBox();
  if (!box || !banner) throw new Error(`missing #${id}`);
  // Each image includes the yellow "PREVIEW" label strip so it can't be mistaken for a real screenshot.
  await page.locator(`#${id}`).screenshot({ path: `screenshots/example-discord-${id}.png` });
  console.log(`saved screenshots/example-discord-${id}.png`);
}
await browser.close();
