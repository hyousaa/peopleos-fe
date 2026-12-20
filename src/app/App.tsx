import { useMutation, useQueryClient } from "@tanstack/react-query";
import { NavLink, Navigate, Route, Routes, useLocation } from "react-router-dom";
import type { ReactNode } from "react";

import { authRepository } from "../features/auth/api";
import { LoginPage } from "../features/auth/LoginPage";
import { useSession } from "../features/auth/useSession";
import { PendingApprovalsPage } from "../features/approvals/PendingApprovalsPage";
import { AuditPage } from "../features/audit/AuditPage";
import { DashboardPage } from "../features/dashboard/DashboardPage";
import { EmployeeDetailPage } from "../features/employees/EmployeeDetailPage";
import { EmployeeDirectoryPage } from "../features/employees/EmployeeDirectoryPage";
import { LeavePage } from "../features/leave/LeavePage";
import { NotificationsPage } from "../features/notifications/NotificationsPage";
import { notificationRepository } from "../features/notifications/api";
import { RequestDetailPage } from "../features/requests/RequestDetailPage";
import { RequestListPage } from "../features/requests/RequestListPage";
import { RolesPage } from "../features/roles/RolesPage";
import { WorkflowConfigPage } from "../features/workflows/WorkflowConfigPage";
import { EmptyState, Loading } from "../shared/components";
import { ErrorBoundary } from "../shared/ErrorBoundary";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";


const railItems = [
  { to: "/approvals", label: "Approvals" },
  { to: "/requests", label: "Requests" },
  { to: "/workflows", label: "Workflows" },
  { to: "/dashboard", label: "Dashboard" },
  { to: "/employees", label: "Employees" },
  { to: "/leave", label: "Leave" },
  { to: "/audit", label: "Audit" },
  { to: "/roles", label: "Roles" },
];

export function App() {
  const location = useLocation();
  const session = useSession();

  if (session.isLoading) {
    return (
      <main className="centered">
        <Loading label="Checking session" />
      </main>
    );
  }

  const authed = session.data !== undefined;

  if (!authed && location.pathname !== "/login") {
    return <Navigate to="/login" replace />;
  }
  if (authed && location.pathname === "/login") {
    return <Navigate to="/approvals" replace />;
  }
  if (!authed) {
    return <LoginPage />;
  }

  return (
    <Shell email={session.data!.email} roles={session.data!.roles.map((role) => role.name)}>
      <ErrorBoundary key={location.pathname}>
      <Routes>
        <Route path="/" element={<Navigate to="/approvals" replace />} />
        <Route path="/approvals" element={<PendingApprovalsPage />} />
        <Route path="/requests" element={<RequestListPage />} />
        <Route path="/requests/:id" element={<RequestDetailPage />} />
        <Route path="/workflows" element={<WorkflowConfigPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/employees" element={<EmployeeDirectoryPage />} />
        <Route path="/employees/:id" element={<EmployeeDetailPage />} />
        <Route path="/leave" element={<LeavePage />} />
        <Route path="/audit" element={<AuditPage />} />
        <Route path="/roles" element={<RolesPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route
          path="*"
          element={<EmptyState title="Page not found" detail="The path does not match a screen in this work item." />}
        />
      </Routes>
      </ErrorBoundary>
    </Shell>
  );
}

function NotificationBell() {
  const notifications = useQuery({
    queryKey: ["notifications"],
    queryFn: () => notificationRepository.list(),
    refetchOnWindowFocus: true,
  });
  const unread = (notifications.data?.data ?? []).filter((item) => item.read_at === null).length;
  return (
    <Link className="bell" to="/notifications" aria-label={`Notifications, ${unread} unread`}>
      <span aria-hidden="true">🔔</span>
      <span className="bell-count">{unread}</span>
    </Link>
  );
}

function Shell({ email, roles, children }: { email: string; roles: string[]; children: ReactNode }) {
  const queryClient = useQueryClient();
  const logout = useMutation({
    mutationFn: authRepository.logout,
    onSuccess: async () => {
      queryClient.clear();
    },
  });

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <nav className="rail" aria-label="Main">
        <p className="rail-brand">PeopleOS</p>
        <ul>
          {railItems.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                className={({ isActive }) => (isActive ? "rail-link rail-link-active" : "rail-link")}
              >
                <span className="rail-label">{item.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="workspace">
        <header className="topbar">
          <span className="muted">R1 demo</span>
          <div className="user-menu">
            <NotificationBell />
            <span>
              {email}
              {roles.length > 0 ? <span className="muted"> · {roles.join(", ")}</span> : null}
            </span>
            <button className="button button-quiet" type="button" onClick={() => logout.mutate()} disabled={logout.isPending}>
              Sign out
            </button>
          </div>
        </header>
        <main id="main" className="content">
          {children}
        </main>
      </div>
    </div>
  );
}
