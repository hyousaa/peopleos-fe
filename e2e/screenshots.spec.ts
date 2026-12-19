import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

import { expect, test } from "@playwright/test";

import { login, pendingFor, workflowByName } from "./fixtures";

const outDir = resolve(process.cwd(), "../peopleos-sdf/assets/screens");
const enabled = process.env.CAPTURE_SCREENS === "1";

test.skip(!enabled, "set CAPTURE_SCREENS=1 against the running demo");
test.describe.configure({ mode: "serial" });

async function shot(page: import("@playwright/test").Page, name: string) {
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: resolve(outDir, `${name}.png`), fullPage: true });
}

test("capture screens @screens", async ({ page }) => {
  mkdirSync(outDir, { recursive: true });

  await page.goto("/login");
  await shot(page, "login");

  await login(page, "admin@acme.test");
  await page.goto("/dashboard");
  await shot(page, "dashboard-admin");
  await page.goto("/employees");
  await shot(page, "employees-admin");
  await page.goto("/roles");
  await shot(page, "roles-admin");
  await page.goto("/workflows");
  await shot(page, "workflows-admin");
  await page.goto("/audit");
  await shot(page, "audit-admin");
  await page.goto("/notifications");
  await shot(page, "notifications-admin");

  await login(page, "employee@acme.test");
  await page.goto("/leave");
  await shot(page, "leave-employee");

  const definition = await workflowByName(page, "Onboarding");
  const created = await page.request.post("/api/v1/workflows/requests", {
    data: { definition_id: definition.id, request_type: "onboarding", payload: { full_name: "Screenshot Demo" } },
  });
  expect(created.status()).toBe(201);
  const instance = (await created.json()) as { id: string };

  await login(page, "manager@acme.test");
  await page.goto("/approvals");
  await shot(page, "approvals-manager");
  const task = await pendingFor(page, instance.id);
  await page.goto(`/requests/${instance.id}?task=${task.id}`);
  await shot(page, "request-detail-manager");
});
