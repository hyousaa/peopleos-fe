import { api } from "../../shared/api";

export interface NotificationItem {
  id: string;
  kind: string;
  payload: Record<string, unknown>;
  read_at: string | null;
  created_at: string;
}

export const notificationRepository = {
  list: (page = 1, perPage = 20) =>
    api<{ data: NotificationItem[]; meta: { page: number; per_page: number; total: number } }>(
      `/notifications?page=${page}&per_page=${perPage}`,
    ),
  markRead: (id: string) => api<void>(`/notifications/${id}`, { method: "PATCH" }),
};
