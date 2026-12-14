import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";

const fixture = readFileSync(path.join(__dirname, "fixtures", "progress.json"), "utf8");

// Signs in as the test user (only works on a server started with E2E_AUTH_BYPASS=1)
// and resets the study state to the fixture.
test.beforeEach(async ({ context, baseURL, page }) => {
  await context.addCookies([{ name: "e2e-auth", value: "1", url: baseURL! }]);
  const res = await page.request.post("/api/state/import", { data: fixture, headers: { "Content-Type": "application/json" } });
  expect(res.ok()).toBe(true);
});

test("the dashboard shows the next step and saves a weekly task", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/");
  await expect(page.getByRole("button", { name: "התחלת סשן" })).toBeVisible();
  await expect(page.getByText("ימים לבחינה")).toBeVisible();

  await page.locator("#main-week label").first().click();
  await expect.poll(async () => (await page.request.get("/api/state").then((r) => r.json())).data.w).not.toEqual({});
  await page.reload();
  await expect(page.locator("#main-week input[type=checkbox]").first()).toBeChecked();
  expect(errors).toEqual([]);
});

test("a study session runs, pauses, and logs its time with the next step", async ({ page }) => {
  await page.goto("/session");
  await page.getByRole("radio", { name: "2", exact: true }).click();
  await page.getByRole("radio", { name: "פירוק" }).click();
  await page.getByRole("button", { name: "התחלה" }).click();
  await expect(page.getByRole("button", { name: "השהיה" })).toBeVisible();
  await page.getByRole("button", { name: "השהיה" }).click();
  await page.getByRole("button", { name: "סיום הסשן" }).click();

  const dialog = page.getByRole("dialog", { name: "סיום הסשן" });
  await dialog.getByLabel("דקות", { exact: true }).fill("40");
  await dialog.getByLabel("צעד ראשון קטנטן").fill("לפתוח את כרך א בעמוד 60");
  await dialog.getByRole("button", { name: "שמירה וסיום" }).click();

  await expect
    .poll(async () => {
      const s = (await page.request.get("/api/state").then((r) => r.json())).data;
      return { min: s.sess[0]?.min, m: s.sess[0]?.m, u: s.sess[0]?.u, tm: s.tm, first: s.next?.s };
    })
    .toEqual({ min: 40, m: "פירוק", u: 2, tm: null, first: "לפתוח את כרך א בעמוד 60" });

  await page.goto("/");
  await expect(page.getByText("לפתוח את כרך א בעמוד 60")).toBeVisible();
});

for (const route of ["/", "/session", "/units", "/units/3", "/review", "/exams", "/plan", "/resources"]) {
  test(`${route} renders without errors or horizontal overflow`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(route);
    await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
    await page.waitForLoadState("networkidle");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}
