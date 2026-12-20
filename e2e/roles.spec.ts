import { expect, test } from "@playwright/test";

import { login } from "./fixtures";

let created: string | null = null;

test.afterEach(async ({ page }) => {
  if (!created) return;
  const response = await page.request.get("/api/v1/roles");
  expect(response.ok(), "role cleanup list").toBeTruthy();
  const body = (await response.json()) as { data: Array<{ id: string; name: string }> };
  const role = body.data.find((item) => item.name === created);
  if (role) {
    const removed = await page.request.delete(`/api/v1/roles/${role.id}`);
    expect([204, 404].includes(removed.status()), `role cleanup delete: ${removed.status()}`).toBeTruthy();
  }
  created = null;
});

test("J6 admin creates, edits and deletes a role", async ({ page }) => {
  await login(page, "admin@acme.test");
  await page.goto("/roles");

  const name = `Auditor ${Date.now()}`;
  created = name;
  await page.getByRole("button", { name: "New role" }).click();
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Scope").selectOption("department");
  await page.getByRole("button", { name: "Create role" }).click();
  await expect(page.getByRole("status")).toContainText("Role created");

  await page.getByRole("button", { name: new RegExp(name) }).click();
  const roleRead = page.getByLabel("role read");
  await expect(roleRead).not.toBeChecked();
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
  created = null;
});

test("J7 system roles stay read-only", async ({ page }) => {
  await login(page, "admin@acme.test");
  await page.goto("/roles");
  await page.getByRole("button", { name: /System Administrator/ }).click();
  await expect(page.getByText("System role — managed by the seed; read-only here.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Save permissions" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Delete" })).toHaveCount(0);
});
