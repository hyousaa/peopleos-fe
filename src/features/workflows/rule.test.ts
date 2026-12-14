import { describe, expect, it } from "vitest";

import { describeRule, toRule } from "./rule";

describe("toRule", () => {
  it("maps the manager rule", () => {
    expect(toRule({ kind: "manager", value: "" })).toBe("manager");
  });

  it("prefixes role and user values", () => {
    expect(toRule({ kind: "role", value: " HR Administrator " })).toBe("role:HR Administrator");
    expect(toRule({ kind: "user", value: "abc" })).toBe("user:abc");
  });

  it("returns null when a value is missing", () => {
    expect(toRule({ kind: "role", value: "  " })).toBeNull();
  });
});

describe("describeRule", () => {
  it("describes each rule kind", () => {
    expect(describeRule("manager")).toBe("Department manager");
    expect(describeRule("role:HR Administrator")).toBe("Role: HR Administrator");
    expect(describeRule("user:abc")).toBe("Named user: abc");
  });
});
