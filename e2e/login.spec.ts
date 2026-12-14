import { expect, test } from "@playwright/test";

// Runs against the dev server. The full journey test additionally needs the
// seeded backend on :8080; see the README.
test("shows the login screen when there is no session", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "PeopleOS" })).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel(/Password/)).toBeVisible();
});

test("rejects an empty submission without leaving the page", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/login/);
});
