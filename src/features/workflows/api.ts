import { api } from "../../shared/api";

export interface WorkflowStep {
  step_order: number;
  approver_rule: string;
}

export interface WorkflowVersion {
  id: string;
  version: number;
  is_active: boolean;
  steps: WorkflowStep[];
}

export interface WorkflowDefinition {
  id: string;
  name: string;
  versions: WorkflowVersion[];
}

export const workflowRepository = {
  list: () => api<{ data: WorkflowDefinition[] }>("/workflow-definitions"),
  create: (name: string, rules: string[]) =>
    api<WorkflowVersion>("/workflow-definitions", {
      method: "POST",
      body: JSON.stringify({ name, steps: rules.map((approver_rule) => ({ approver_rule })) }),
    }),
  activate: (definitionId: string, version: number) =>
    api<WorkflowVersion>(`/workflow-definitions/${definitionId}/versions/${version}/activate`, {
      method: "POST",
    }),
};
