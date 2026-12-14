import { expect, test } from "@playwright/test";
import path from "node:path";

// Signs in as the test user (only works on a server started with E2E_AUTH_BYPASS=1).
test.beforeEach(async ({ context, baseURL }) => {
  await context.addCookies([{ name: "e2e-auth", value: "1", url: baseURL! }]);
});

test("imports a progress file, saves a change, and keeps it after reload", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));

  await page.goto("/");
  await expect(page.getByRole("heading", { name: /חשבון אינפיניטסימלי 2/ })).toBeVisible();

  // Start from a known state.
  const chooser = page.waitForEvent("filechooser");
  await page.locator("footer").getByRole("button", { name: "ייבוא מקובץ" }).click();
  page.once("dialog", (d) => d.accept());
  await (await chooser).setFiles(path.join(__dirname, "fixtures", "progress.json"));
  await expect(page.locator("#sync")).toHaveText(/נשמרה/);

  const state = await page.evaluate(() => fetch("/api/state").then((r) => r.json()));
  expect(state.data.lec).toEqual({ r1a: true, r1b: true });

  // Tick the first task of the selected week and wait for the save.
  const box = page.locator("#wkd input[type=checkbox]").first();
  const before = await box.isChecked();
  await box.setChecked(!before);
  await expect(page.locator("#sync")).toHaveText(/נשמרה/);

  await page.reload();
  await expect(page.locator("#wkd input[type=checkbox]").first()).toBeChecked({ checked: !before });
  expect(errors).toEqual([]);
});

test("has no horizontal overflow", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#hand")).not.toBeEmpty();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
