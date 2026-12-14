import { afterEach, describe, expect, it, vi } from "vitest";

import { api } from "./api";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("api", () => {
  it("parses the backend error envelope", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(JSON.stringify({ code: "EMPLOYEE_EXISTS", message: "duplicate", request_id: "r-1" }), {
          status: 409,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    await expect(api("/employees")).rejects.toMatchObject({
      status: 409,
      code: "EMPLOYEE_EXISTS",
      message: "duplicate",
      requestId: "r-1",
    });
  });

  it("returns undefined for 204", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 204 })));
    await expect(api("/notifications/1", { method: "PATCH" })).resolves.toBeUndefined();
  });

  it("reports a retry delay on 429", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(JSON.stringify({ code: "RATE_LIMITED", message: "slow down" }), {
          status: 429,
          headers: { "Content-Type": "application/json", "Retry-After": "12" },
        }),
      ),
    );

    await expect(api("/auth/login", { method: "POST" })).rejects.toMatchObject({ status: 429, retryAfter: 12 });
  });

  it("wraps a network failure", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("offline");
      }),
    );

    await expect(api("/me")).rejects.toMatchObject({ code: "NETWORK", status: 0 });
  });
});
