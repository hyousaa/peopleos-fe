import { expect, type Page } from "@playwright/test";

export const password = process.env.E2E_PASSWORD ?? "demo-pass-123";

export async function login(page: Page, email: string) {
  await page.request.post("/api/v1/auth/logout").catch(() => undefined);
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel(/Password/).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Pending approvals" })).toBeVisible();
}

export async function approve(page: Page, taskId: string) {
  const [response] = await Promise.all([
    page.waitForResponse((res) => res.url().includes(`/approvals/${taskId}/approve`)),
    page.getByRole("button", { name: "Approve request" }).click(),
  ]);
  expect(response.ok(), "approval response").toBeTruthy();
}

export async function pendingFor(page: Page, instanceId: string) {
  const response = await page.request.get("/api/v1/approvals/pending");
  expect(response.ok()).toBeTruthy();
  const body = (await response.json()) as { data: Array<{ id: string; instance_id: string }> };
  const task = body.data.find((item) => item.instance_id === instanceId);
  expect(task, "a pending task for the instance").toBeTruthy();
  return task!;
}

export async function workflowByName(page: Page, name: string) {
  const response = await page.request.get("/api/v1/workflow-definitions");
  expect(response.ok()).toBeTruthy();
  const body = (await response.json()) as {
    data: Array<{ id: string; name: string; versions: Array<{ is_active: boolean; version: number }> }>;
  };
  const definition = body.data.find((item) => item.name === name);
  expect(definition, `workflow ${name}`).toBeTruthy();
  return definition!;
}

export async function myEmployee(page: Page) {
  const response = await page.request.get("/api/v1/employees?q=");
  expect(response.ok()).toBeTruthy();
  const body = (await response.json()) as { data: Array<{ id: string; full_name: string }> };
  expect(body.data.length).toBeGreaterThan(0);
  return body.data[0]!;
}
