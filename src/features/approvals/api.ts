import { api } from "../../shared/api";

import type { PendingTask } from "./domain";

export const approvalRepository = {
  pending: () => api<{ data: PendingTask[] }>("/approvals/pending"),
  approve: (taskId: string, comment: string) =>
    api<unknown>(`/approvals/${taskId}/approve`, {
      method: "POST",
      body: JSON.stringify(comment ? { comment } : {}),
    }),
  reject: (taskId: string, reason: string) =>
    api<unknown>(`/approvals/${taskId}/reject`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),
};
