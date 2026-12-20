import { afterEach, describe, expect, it, vi } from "vitest";

import { roleRepository } from "./api";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("roleRepository.list", () => {
  it("normalises a null permission list so the matrix can render", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            data: [
              {
                id: "role-1",
                name: "New role",
                scope: "tenant",
                is_active: true,
                is_system: false,
                permissions: null,
                user_count: 0,
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );

    const result = await roleRepository.list();

    expect(result.data[0]?.permissions).toEqual([]);
  });
});
