import { expect, test } from "@playwright/test";

test("signed-out visitors land on the sign-in page", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/signin$/);
  await expect(page.getByRole("button", { name: "כניסה עם Google" })).toBeVisible();
});

test("the API refuses signed-out requests", async ({ request }) => {
  expect((await request.get("/api/state")).status()).toBe(401);
  expect((await request.get("/api/calendar")).status()).toBe(401);
  expect((await request.get("/api/export")).status()).toBe(401);
});

test("health check reports the database", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(res.ok()).toBe(true);
  expect(await res.json()).toMatchObject({ ok: true, database: "ok" });
});

test("pages send security headers", async ({ request }) => {
  const res = await request.get("/signin");
  const h = res.headers();
  expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(h["x-frame-options"]).toBe("DENY");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["x-robots-tag"]).toContain("noindex");
});

test("the web app manifest is served", async ({ request }) => {
  const res = await request.get("/manifest.webmanifest");
  expect(res.ok()).toBe(true);
  expect((await res.json()).short_name).toBe("אינפי 2");
});
