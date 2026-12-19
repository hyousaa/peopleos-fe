import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { login } from "./fixtures";

const screens: Array<{ path: string; role: "admin" | "manager" | "employee" }> = [
  { path: "/approvals", role: "manager" },
  { path: "/workflows", role: "admin" },
  { path: "/dashboard", role: "admin" },
  { path: "/employees", role: "admin" },
  { path: "/leave", role: "employee" },
  { path: "/audit", role: "admin" },
  { path: "/roles", role: "admin" },
  { path: "/notifications", role: "admin" },
];

test("no serious accessibility violations on the main screens", async ({ page }) => {
  const users = {
    admin: "admin@acme.test",
    manager: "manager@acme.test",
    employee: "employee@acme.test",
  };

  await page.goto("/login");
  const loginAudit = await new AxeBuilder({ page }).analyze();
  expect(loginAudit.violations.filter((v) => ["serious", "critical"].includes(v.impact ?? ""))).toEqual([]);

  for (const screen of screens) {
    await login(page, users[screen.role]);
    await page.goto(screen.path);
    await page.waitForLoadState("networkidle");
    const audit = await new AxeBuilder({ page }).analyze();
    const serious = audit.violations.filter((v) => ["serious", "critical"].includes(v.impact ?? ""));
    expect(serious, `serious violations on ${screen.path}: ${JSON.stringify(serious.map((v) => v.id))}`).toEqual([]);
  }
});
