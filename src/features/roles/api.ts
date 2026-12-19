import { api } from "../../shared/api";

export interface RoleAccess {
  id: string;
  name: string;
  scope: string;
  is_active: boolean;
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
  catalogue: () => api<{ permissions: PermissionCatalogueItem[] }>("/permissions"),
};
