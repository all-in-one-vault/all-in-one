import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { _electron as electron, expect, test } from "@playwright/test";

test("adds a note in the real app", async () => {
  // Fresh profile per run, so the test never touches your real %APPDATA% folder
  const userDataDir = await mkdtemp(join(tmpdir(), "e2e-userdata-"));
  const app = await electron.launch({
    args: [".", `--user-data-dir=${userDataDir}`],
    env: { ...process.env, NODE_ENV: "production" },
  });
  const page = await app.firstWindow();

  await page.getByLabel("Note text").fill("from playwright");
  await page.getByRole("button", { name: "Add" }).click();
  await expect(page.getByRole("list", { name: "Notes" }).getByText("from playwright")).toBeVisible();

  // Security smoke checks
  expect(await page.evaluate(() => typeof (globalThis as { require?: unknown }).require)).toBe("undefined");
  expect(await page.evaluate(() => typeof (globalThis as { process?: unknown }).process)).toBe("undefined");

  await app.close();
  await rm(userDataDir, { recursive: true, force: true });
});
