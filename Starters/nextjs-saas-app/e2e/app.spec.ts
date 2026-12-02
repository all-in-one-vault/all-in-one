import { expect, test } from "@playwright/test";

test("home page shows the call to action", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: "Get started" })).toBeVisible();
});

test("dashboard redirects to sign-in when logged out", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/sign-in/);
});

test("sign up, create a project, delete it", async ({ page }) => {
  const email = `e2e-${Date.now()}@example.test`;
  await page.goto("/sign-up");
  await page.getByPlaceholder("Name").fill("E2E User");
  await page.getByPlaceholder("you@example.com").fill(email);
  await page.getByPlaceholder(/Password/).fill("correct-horse-battery");
  await page.getByRole("button", { name: "Sign up" }).click();

  await expect(page).toHaveURL(/\/dashboard/);
  await page.getByLabel("Project name").fill("First project");
  await page.getByRole("button", { name: "Add project" }).click();

  const list = page.getByRole("list", { name: "Projects" });
  await expect(list.getByText("First project")).toBeVisible();
  await list.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("No projects yet")).toBeVisible();
});
