import { api } from "../../shared/api";

export interface DashboardSummary {
  headcount?: number;
  department_id?: string;
  my_pending_approvals?: number;
  requests_by_status?: Record<string, number>;
}

export const dashboardRepository = {
  summary: (departmentId?: string) =>
    api<DashboardSummary>(`/dashboard/summary${departmentId ? `?department_id=${departmentId}` : ""}`),
};
