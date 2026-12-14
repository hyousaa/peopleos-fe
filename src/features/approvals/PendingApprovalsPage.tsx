import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import { EmptyState, ErrorBanner, Loading } from "../../shared/components";

import { approvalRepository } from "./api";
import { requestTypeLabel, workingDaysBetween } from "./domain";

export function PendingApprovalsPage() {
  const [typeFilter, setTypeFilter] = useState("all");
  const pending = useQuery({
    queryKey: ["pending-approvals"],
    queryFn: approvalRepository.pending,
    refetchOnWindowFocus: true,
  });

  const tasks = pending.data?.data ?? [];
  const types = useMemo(() => Array.from(new Set(tasks.map((task) => task.request_type))), [tasks]);
  const visible = typeFilter === "all" ? tasks : tasks.filter((task) => task.request_type === typeFilter);

  return (
    <section>
      <header className="page-header">
        <div>
          <h1>Pending approvals</h1>
          <p className="muted">Only tasks whose active step resolves to you appear here.</p>
        </div>
        <label className="inline-field">
          Type
          <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
            <option value="all">All</option>
            {types.map((type) => (
              <option key={type} value={type}>
                {requestTypeLabel(type)}
              </option>
            ))}
          </select>
        </label>
      </header>

      {pending.isLoading ? <Loading label="Loading approvals" /> : null}
      {pending.isError ? (
        <ErrorBanner
          message={pending.error instanceof Error ? pending.error.message : "Could not load approvals"}
          onRetry={() => void pending.refetch()}
        />
      ) : null}

      {!pending.isLoading && !pending.isError && visible.length === 0 ? (
        <EmptyState title="No approvals waiting" detail="Nothing is assigned to you right now. New tasks appear here when a step becomes active." />
      ) : null}

      {visible.length > 0 ? (
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">Type</th>
              <th scope="col">Requester</th>
              <th scope="col">Step</th>
              <th scope="col">Age (working days)</th>
              <th scope="col">
                <span className="visually-hidden">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.map((task) => (
              <tr key={task.id}>
                <td>{requestTypeLabel(task.request_type)}</td>
                <td className="mono">{task.requester_employee_id}</td>
                <td>{task.step_order}</td>
                <td>{workingDaysBetween(new Date(task.created_at), new Date())}</td>
                <td>
                  <Link className="button button-quiet" to={`/requests/${task.instance_id}?task=${task.id}`}>
                    Open
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </section>
  );
}
