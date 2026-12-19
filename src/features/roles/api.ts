import { api } from "../../shared/api";

export interface RoleAccess {
  id: string;
  name: string;
  scope: string;
  is_active: boolean;
  is_system: boolean;
  permissions: string[];
  user_count: number;
}

export interface PermissionCatalogueItem {
  resource: string;
  action: string;
  key: string;
}

export const roleRepository = {
  list: async () => {
    const response = await api<{ data: RoleAccess[] }>("/roles");
    return { data: response.data.map((role) => ({ ...role, permissions: role.permissions ?? [] })) };
  },
  create: (name: string, scope: string) =>
    api<RoleAccess>("/roles", { method: "POST", body: JSON.stringify({ name, scope }) }),
  update: (id: string, patch: { name?: string; is_active?: boolean }) =>
    api<RoleAccess>(`/roles/${id}`, { method: "PATCH", body: JSON.stringify(patch) }),
  remove: (id: string) => api<void>(`/roles/${id}`, { method: "DELETE" }),
  updatePermissions: (id: string, permissions: string[]) =>
    api<{ role: unknown; permissions: string[] }>(`/roles/${id}/permissions`, {
      method: "PUT",
      body: JSON.stringify({ permissions }),
    }),
  catalogue: () => api<{ permissions: PermissionCatalogueItem[] }>("/permissions"),
};
