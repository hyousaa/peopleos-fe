import { expect, test } from "@playwright/test";

import { login } from "./fixtures";

test("J6 admin creates, edits and deletes a role", async ({ page }) => {
  await login(page, "admin@acme.test");
  await page.goto("/roles");

  const name = `Auditor ${Date.now()}`;
  await page.getByRole("button", { name: "New role" }).click();
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Scope").selectOption("department");
  await page.getByRole("button", { name: "Create role" }).click();
  await expect(page.getByRole("status")).toContainText("Role created");

  await page.getByRole("button", { name: new RegExp(name) }).click();
  const roleRead = page.getByLabel("role read");
  await roleRead.check();
  await page.getByRole("button", { name: "Save permissions" }).click();
  await expect(page.getByRole("status")).toContainText("Permissions saved");

  await page.reload();
  await page.getByRole("button", { name: new RegExp(name) }).click();
  await expect(page.getByLabel("role read")).toBeChecked();

  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Confirm delete" }).click();
  await expect(page.getByRole("status")).toContainText("Role deleted");
  await expect(page.getByRole("button", { name: new RegExp(name) })).toHaveCount(0);
});

test("J7 system roles stay read-only", async ({ page }) => {
  await login(page, "admin@acme.test");
  await page.goto("/roles");
  await page.getByRole("button", { name: /System Administrator/ }).click();
  await expect(page.getByText("System role — managed by the seed; read-only here.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Save permissions" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Delete" })).toHaveCount(0);
});
