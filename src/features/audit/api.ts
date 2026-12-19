import { api, apiBaseUrl } from "../../shared/api";

export interface AuditEvent {
  id: string;
  actor_user_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  before: unknown;
  after: unknown;
  request_id: string | null;
  ip: string | null;
  occurred_at: string;
}

export const auditRepository = {
  verify: () => api<{ checked: number; unchained: number; ok: boolean; broken_at: string | null }>("/audit-logs/verify"),
  list: (params: { action?: string; entityType?: string; page?: number; perPage?: number }) => {
    const search = new URLSearchParams();
    if (params.action) search.set("action", params.action);
    if (params.entityType) search.set("entity_type", params.entityType);
    search.set("page", String(params.page ?? 1));
    search.set("per_page", String(params.perPage ?? 20));
    return api<{ data: AuditEvent[]; meta: { page: number; per_page: number; total: number } }>(
      `/audit-logs?${search.toString()}`,
    );
  },
  exportCsv: async () => {
    const response = await fetch(`${apiBaseUrl}/audit-logs/export`, { credentials: "include" });
    if (!response.ok) {
      throw new Error("Could not export the audit log");
    }
    return { blob: await response.blob(), checksum: response.headers.get("X-Content-SHA256") ?? "" };
  },
};
