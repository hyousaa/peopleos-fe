import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import { EmptyState, ErrorBanner, Loading, StatusPill } from "../../shared/components";
import { requestTypeLabel } from "../approvals/domain";

import { requestRepository, type RequestInstance } from "./api";

export function RequestListPage() {
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [page, setPage] = useState(1);
  const requests = useQuery({
    queryKey: ["requests", status, type, page],
    queryFn: () => requestRepository.list({ status: status || undefined, requestType: type || undefined, page }),
  });

  const rows = requests.data?.data ?? [];
  const meta = requests.data?.meta;

  return (
    <section>
      <header className="page-header">
        <div>
          <h1>Requests</h1>
          <p className="muted">Requests you may read, scoped by your role. Open one to see its timeline.</p>
        </div>
        <div className="filters">
          <label className="inline-field">
            Status
            <select
              value={status}
              onChange={(event) => {
                setPage(1);
                setStatus(event.target.value);
              }}
            >
              <option value="">All</option>
              {["submitted", "in_review", "approved", "rejected", "cancelled"].map((value) => (
                <option key={value} value={value}>
                  {value.replace(/_/g, " ")}
                </option>
              ))}
            </select>
          </label>
          <label className="inline-field">
            Type
            <select
              value={type}
              onChange={(event) => {
                setPage(1);
                setType(event.target.value);
              }}
            >
              <option value="">All</option>
              <option value="onboarding">Onboarding</option>
              <option value="employee_change">Employee change</option>
              <option value="leave">Leave</option>
            </select>
          </label>
        </div>
      </header>

      {requests.isLoading ? <Loading label="Loading requests" /> : null}
      {requests.isError ? (
        <ErrorBanner
          message={requests.error instanceof Error ? requests.error.message : "Could not load requests"}
          onRetry={() => void requests.refetch()}
        />
      ) : null}
      {!requests.isLoading && !requests.isError && rows.length === 0 ? (
        <EmptyState title="No requests" detail="Nothing matches the current filters and your scope." />
      ) : null}

      {rows.length > 0 ? (
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">Type</th>
              <th scope="col">Status</th>
              <th scope="col">Submitted</th>
              <th scope="col">
                <span className="visually-hidden">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((request: RequestInstance) => (
              <tr key={request.id}>
                <td>{requestTypeLabel(request.request_type)}</td>
                <td>
                  <StatusPill status={request.status} />
                </td>
                <td>{new Date(request.created_at).toLocaleString()}</td>
                <td>
                  <Link className="button button-quiet" to={`/requests/${request.id}`}>
                    Open
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}

      {meta ? (
        <footer className="pagination">
          <span className="muted">
            {meta.total} request(s) · page {meta.page}
          </span>
          <button className="button button-quiet" type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>
            Previous
          </button>
          <button
            className="button button-quiet"
            type="button"
            disabled={page * meta.per_page >= meta.total}
            onClick={() => setPage((value) => value + 1)}
          >
            Next
          </button>
        </footer>
      ) : null}
    </section>
  );
}
