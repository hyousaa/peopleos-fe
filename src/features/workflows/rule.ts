export type RuleKind = "manager" | "role" | "user";

export interface RuleDraft {
  kind: RuleKind;
  value: string;
}

export function toRule(draft: RuleDraft): string | null {
  if (draft.kind === "manager") {
    return "manager";
  }
  const value = draft.value.trim();
  if (!value) {
    return null;
  }
  return `${draft.kind}:${value}`;
}

export function describeRule(rule: string): string {
  if (rule === "manager") {
    return "Department manager";
  }
  if (rule.startsWith("role:")) {
    return `Role: ${rule.slice(5)}`;
  }
  if (rule.startsWith("user:")) {
    return `Named user: ${rule.slice(5)}`;
  }
  return rule;
}
