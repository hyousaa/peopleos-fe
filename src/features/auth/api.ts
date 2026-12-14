import { api, jsonBody } from "../../shared/api";

export interface RoleSummary {
  id: string;
  name: string;
  scope: string;
}

export interface Me {
  id: string;
  email: string;
  tenant_id: string;
  state: string;
  roles: RoleSummary[];
  permissions: string[];
}

export interface LoginInput {
  email: string;
  password: string;
  tenant?: string;
}

export const authRepository = {
  me: () => api<Me>("/me"),
  login: (input: LoginInput) =>
    api<{ user: Me }>("/auth/login", { method: "POST", body: jsonBody(input) }),
  logout: () => api<void>("/auth/logout", { method: "POST" }),
};
