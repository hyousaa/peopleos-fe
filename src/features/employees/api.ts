import { api, jsonBody } from "../../shared/api";

export interface Employee {
  id: string;
  employee_number: string;
  work_email: string;
  full_name: string;
  department_id: string;
  position_id: string;
  manager_id: string | null;
  user_id: string | null;
  status: string;
  hired_on: string;
}

export interface EmployeeHistoryEntry {
  action: string;
  actor_user_id: string | null;
  occurred_at: string;
  before: unknown;
  after: unknown;
}

export const employeeRepository = {
  list: (params: { q?: string; page?: number; perPage?: number }) => {
    const search = new URLSearchParams();
    if (params.q) search.set("q", params.q);
    search.set("page", String(params.page ?? 1));
    search.set("per_page", String(params.perPage ?? 20));
    return api<{ data: Employee[]; meta: { page: number; per_page: number; total: number } }>(
      `/employees?${search.toString()}`,
    );
  },
  detail: (id: string) => api<Employee>(`/employees/${id}`),
  history: (id: string) => api<{ data: EmployeeHistoryEntry[] }>(`/employees/${id}/history`),
  requestChange: (id: string, field: string, value: unknown) =>
    api<{ id: string; status: string }>(`/employees/${id}/change-requests`, {
      method: "POST",
      body: jsonBody({ field, new_value: value }),
    }),
};
