import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import { EmptyState, ErrorBanner, Loading } from "../../shared/components";

import { dashboardRepository } from "./api";

export function DashboardPage() {
  const [departmentId, setDepartmentId] = useState("");
  const summary = useQuery({
    queryKey: ["dashboard", departmentId],
    queryFn: () => dashboardRepository.summary(departmentId || undefined),
  });

  const data = summary.data;

  return (
    <section>
      <header className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">Sections the API returns; nothing is zero-filled.</p>
        </div>
        <label className="inline-field">
          Department filter
          <input
            value={departmentId}
            onChange={(event) => setDepartmentId(event.target.value)}
            placeholder="department uuid"
          />
        </label>
      </header>

      {summary.isLoading ? <Loading label="Loading dashboard" /> : null}
      {summary.isError ? (
        <ErrorBanner
          message={summary.error instanceof Error ? summary.error.message : "Could not load the dashboard"}
          onRetry={() => void summary.refetch()}
        />
      ) : null}

      {data ? (
        <div className="card-grid">
          {data.headcount !== undefined ? (
            <article className="panel card">
              <h2>Active headcount</h2>
              <p className="metric">{data.headcount}</p>
              <p className="muted">{data.department_id ? "Filtered by department" : "Whole tenant"}</p>
            </article>
          ) : null}
          {data.my_pending_approvals !== undefined ? (
            <article className="panel card">
              <h2>My pending approvals</h2>
              <p className="metric">{data.my_pending_approvals}</p>
              <Link className="button button-quiet" to="/approvals">
                Open queue
              </Link>
            </article>
          ) : null}
          {data.requests_by_status !== undefined ? (
            <article className="panel card">
              <h2>Requests by status</h2>
              {Object.keys(data.requests_by_status).length === 0 ? (
                <p className="muted">No requests yet.</p>
              ) : (
                <ul className="status-counts">
                  {Object.entries(data.requests_by_status).map(([status, count]) => (
                    <li key={status}>
                      <span>{status.replace(/_/g, " ")}</span>
                      <strong>{count}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          ) : null}
        </div>
      ) : null}

      {data && data.headcount === undefined && data.my_pending_approvals === undefined && data.requests_by_status === undefined ? (
        <EmptyState title="No dashboard sections" detail="Your roles do not grant a dashboard section." />
      ) : null}
    </section>
  );
}
