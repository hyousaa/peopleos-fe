import { api } from "../../shared/api";

export interface RequestInstance {
  id: string;
  definition_id: string;
  version_id: string;
  request_type: string;
  requester_employee_id: string;
  subject_employee_id: string | null;
  status: string;
  payload: Record<string, unknown>;
  created_at: string;
}

export interface RequestTransition {
  action: string;
  actor_user_id: string | null;
  occurred_at: string;
  after: Record<string, unknown> | null;
}

export interface RequestDetail {
  request: RequestInstance;
  history: RequestTransition[];
}

export const requestRepository = {
  detail: (id: string) => api<RequestDetail>(`/workflows/requests/${id}`),
};
