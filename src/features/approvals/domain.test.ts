import { describe, expect, it } from "vitest";

import { requestTypeLabel, workingDaysBetween } from "./domain";

describe("workingDaysBetween", () => {
  it("counts Monday to Friday and stops before the end date", () => {
    expect(workingDaysBetween(new Date(2026, 0, 5), new Date(2026, 0, 9))).toBe(4);
  });

  it("skips weekends", () => {
    expect(workingDaysBetween(new Date(2026, 0, 9), new Date(2026, 0, 12))).toBe(1);
  });

  it("returns zero for an inverted or same-day range", () => {
    expect(workingDaysBetween(new Date(2026, 0, 12), new Date(2026, 0, 9))).toBe(0);
    expect(workingDaysBetween(new Date(2026, 0, 9), new Date(2026, 0, 9))).toBe(0);
  });
});

describe("requestTypeLabel", () => {
  it("maps known request types and falls back to the raw value", () => {
    expect(requestTypeLabel("employee_change")).toBe("Employee change");
    expect(requestTypeLabel("leave")).toBe("Leave");
    expect(requestTypeLabel("custom")).toBe("custom");
  });
});
