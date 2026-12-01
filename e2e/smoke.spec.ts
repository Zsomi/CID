import { expect, test } from "@playwright/test";

test("a belépő oldal elérhető és CID márkajelzést mutat", async ({ page }) => {
  await page.goto("/login");

  await expect(page).toHaveTitle(/CID/);
  await expect(
    page.getByRole("heading", { name: "A nyomozati osztály közös rendszere" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Discord hitelesítés" }),
  ).toBeVisible();
});

test("bejelentkezés nélkül a védett oldalak a loginra irányítanak", async ({
  page,
}) => {
  await page.goto("/dashboard");

  await expect(page).toHaveURL(/\/login$/);
  await expect(
    page.getByRole("heading", { name: "Discord hitelesítés" }),
  ).toBeVisible();
});
