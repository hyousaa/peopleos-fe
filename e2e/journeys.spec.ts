import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { approve, login, myEmployee, password, pendingFor, workflowByName } from "./fixtures";

let leaveInstance: string | null = null;

test.afterEach(async ({ request }) => {
  if (!leaveInstance) return;
  const signedIn = await request.post("/api/v1/auth/login", {
    data: { email: "employee@acme.test", password },
  });
  expect(signedIn.ok(), "leave cleanup login").toBeTruthy();
  const cancelled = await request.post(`/api/v1/leaves/${leaveInstance}/cancel`);
  expect([200, 404, 409].includes(cancelled.status()), `leave cleanup cancel: ${cancelled.status()}`).toBeTruthy();
  leaveInstance = null;
});

test("J1 three roles sign in; a wrong password stays generic", async ({ page }) => {
  await page.goto("/login");
  const accessibility = await new AxeBuilder({ page }).analyze();
  expect(accessibility.violations.filter((v) => ["serious", "critical"].includes(v.impact ?? ""))).toEqual([]);

  for (const email of ["admin@acme.test", "manager@acme.test", "employee@acme.test"]) {
    await login(page, email);
  }

  await page.goto("/approvals");
  const approvalsAxe = await new AxeBuilder({ page }).analyze();
  expect(approvalsAxe.violations.filter((v) => ["serious", "critical"].includes(v.impact ?? ""))).toEqual([]);

  await page.request.post("/api/v1/auth/logout");
  await page.goto("/login");
  await page.getByLabel("Email").fill("manager@acme.test");
  await page.getByLabel(/Password/).fill("definitely-wrong");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").first()).toContainText(/invalid|too many/i);
});

test("J2 onboarding reaches approved through two levels", async ({ page }) => {
  await login(page, "employee@acme.test");
  const definition = await workflowByName(page, "Onboarding");
  const created = await page.request.post("/api/v1/workflows/requests", {
    data: { definition_id: definition.id, request_type: "onboarding", payload: { full_name: "Demo Onboard" } },
  });
  expect(created.status()).toBe(201);
  const instance = (await created.json()) as { id: string };

  await page.goto("/requests");
  await expect(page.getByRole("cell", { name: "In review" }).first()).toBeVisible();

  await login(page, "manager@acme.test");
  const first = await pendingFor(page, instance.id);
  await page.goto(`/requests/${instance.id}?task=${first.id}`);
  await approve(page, first.id);

  await login(page, "admin@acme.test");
  const second = await pendingFor(page, instance.id);
  await page.goto(`/requests/${instance.id}?task=${second.id}`);
  await approve(page, second.id);

  const detail = await page.request.get(`/api/v1/workflows/requests/${instance.id}`);
  const body = (await detail.json()) as { request: { status: string } };
  expect(body.request.status).toBe("approved");
});

test("J3 employee change applies only after approval", async ({ page }) => {
  await login(page, "employee@acme.test");
  const employee = await myEmployee(page);
  const newName = `Renamed ${Date.now()}`;
  const created = await page.request.post(`/api/v1/employees/${employee.id}/change-requests`, {
    data: { field: "full_name", new_value: newName },
  });
  expect(created.status()).toBe(201);
  const instance = (await created.json()) as { id: string };

  const before = await page.request.get(`/api/v1/employees/${employee.id}`);
  expect(((await before.json()) as { full_name: string }).full_name).toBe(employee.full_name);

  await login(page, "manager@acme.test");
  const task = await pendingFor(page, instance.id);
  await page.goto(`/requests/${instance.id}?task=${task.id}`);
  await approve(page, task.id);

  const after = await page.request.get(`/api/v1/employees/${employee.id}`);
  expect(((await after.json()) as { full_name: string }).full_name).toBe(newName);

  await page.goto(`/employees/${employee.id}`);
  await expect(page.getByRole("heading", { name: newName })).toBeVisible();
});

test("J4 leave approval debits the balance once", async ({ page }) => {
  await login(page, "employee@acme.test");
  const balances = (await (await page.request.get("/api/v1/leaves/balances")).json()) as {
    data: Array<{ leave_type_id: string; name: string; remaining: number }>;
  };
  const annual = balances.data.find((item) => item.name === "Annual")!;

  const submitted = await page.request.post("/api/v1/leaves", {
    data: { leave_type_id: annual.leave_type_id, start_date: "2026-12-21", end_date: "2026-12-25" },
  });
  expect(submitted.status()).toBe(201);
  const instance = (await submitted.json()) as { id: string };
  leaveInstance = instance.id;

  const afterSubmit = (await (await page.request.get("/api/v1/leaves/balances")).json()) as {
    data: Array<{ name: string; remaining: number }>;
  };
  const before = afterSubmit.data.find((item) => item.name === "Annual")!.remaining;

  await login(page, "manager@acme.test");
  const task = await pendingFor(page, instance.id);
  await page.goto(`/requests/${instance.id}?task=${task.id}`);
  await approve(page, task.id);

  await page.goto(`/requests/${instance.id}?task=${task.id}`);
  await expect(page.getByRole("button", { name: "Approve request" })).toHaveCount(0);

  const duplicate = await page.request.post(`/api/v1/approvals/${task.id}/approve`, { data: {} });
  expect(duplicate.status()).toBe(409);

  await login(page, "employee@acme.test");
  const after = (await (await page.request.get("/api/v1/leaves/balances")).json()) as {
    data: Array<{ name: string; remaining: number }>;
  };
  const remaining = after.data.find((item) => item.name === "Annual")!.remaining;
  expect(remaining).toBe(before - 5);

  const notifications = (await (await page.request.get("/api/v1/notifications")).json()) as {
    data: Array<{ id: string; kind: string; read_at: string | null }>;
  };
  const unread = notifications.data.find((item) => item.kind === "request_approved" && item.read_at === null);
  expect(unread, "an unread approval notification").toBeTruthy();
  const marked = await page.request.patch(`/api/v1/notifications/${unread!.id}`, { data: {} });
  expect(marked.status()).toBe(204);
});

test("J5 auditor reconstructs one approval event", async ({ page }) => {
  await login(page, "admin@acme.test");
  await page.goto("/audit");
  await page.getByLabel("Action").fill("request.approved");
  await expect(page.getByRole("cell", { name: "request.approved" }).first()).toBeVisible();
  await page.getByRole("button", { name: "Inspect" }).first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("heading", { name: "After" })).toBeVisible();
});

test("login uses the supplied password fixture", async () => {
  expect(password.length).toBeGreaterThan(0);
});
