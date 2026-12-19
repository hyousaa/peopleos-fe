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
  list: () => api<{ data: RoleAccess[] }>("/roles"),
  updatePermissions: (id: string, permissions: string[]) =>
    api<{ role: unknown; permissions: string[] }>(`/roles/${id}/permissions`, {
      method: "PUT",
      body: JSON.stringify({ permissions }),
    }),
  catalogue: () => api<{ permissions: PermissionCatalogueItem[] }>("/permissions"),
};
