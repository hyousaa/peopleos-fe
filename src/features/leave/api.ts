import { api, jsonBody } from "../../shared/api";

export interface LeaveBalance {
  leave_type_id: string;
  name: string;
  remaining: number;
}

export interface LeaveHistoryItem {
  id: string;
  leave_type_id: string;
  start_date: string;
  end_date: string;
  days: number;
  status: string;
}

export const leaveRepository = {
  balances: () => api<{ data: LeaveBalance[] }>("/leaves/balances"),
  history: () => api<{ data: LeaveHistoryItem[] }>("/leaves"),
  submit: (leaveTypeId: string, startDate: string, endDate: string) =>
    api<{ id: string; status: string }>("/leaves", {
      method: "POST",
      body: jsonBody({ leave_type_id: leaveTypeId, start_date: startDate, end_date: endDate }),
    }),
  cancel: (id: string) => api<unknown>(`/leaves/${id}/cancel`, { method: "POST" }),
};
