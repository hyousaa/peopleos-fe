import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { EmptyState, ErrorBanner, Loading } from "../../shared/components";

import { auditRepository, type AuditEvent } from "./api";

export function AuditPage() {
  const [action, setAction] = useState("");
  const [entityType, setEntityType] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<AuditEvent | null>(null);
  const [chain, setChain] = useState<string | null>(null);
  const [checksum, setChecksum] = useState<string | null>(null);

  const events = useQuery({
    queryKey: ["audit", action, entityType, page],
    queryFn: () =>
      auditRepository.list({ action: action || undefined, entityType: entityType || undefined, page }),
  });

  const rows = events.data?.data ?? [];
  const meta = events.data?.meta;

  return (
    <section>
      <header className="page-header">
        <div>
          <h1>Audit log</h1>
          <p className="muted">Append-only. There is no edit or delete action in this interface.</p>
        </div>
        <div className="filters">
          <button
            className="button button-quiet"
            type="button"
            onClick={async () => {
              try {
                const result = await auditRepository.verify();
                setChain(result.ok ? `Chain OK (${result.checked} entries${result.unchained > 0 ? `, ${result.unchained} predate the chain` : ""})` : `Chain broken at ${result.broken_at}`);
              } catch {
                setChain("Could not verify the chain");
              }
            }}
          >
            Verify chain
          </button>
          <button
            className="button button-quiet"
            type="button"
            onClick={async () => {
              try {
                const { blob, checksum } = await auditRepository.exportCsv();
                const url = URL.createObjectURL(blob);
                const link = document.createElement("a");
                link.href = url;
                link.download = "audit-log.csv";
                link.click();
                URL.revokeObjectURL(url);
                setChecksum(checksum);
              } catch {
                setChain("Could not export the audit log");
              }
            }}
          >
            Export CSV
          </button>
          <label className="inline-field">
            Action
            <input
              value={action}
              onChange={(event) => {
                setPage(1);
                setAction(event.target.value);
              }}
              placeholder="employee.updated"
            />
          </label>
          <label className="inline-field">
            Entity
            <input
              value={entityType}
              onChange={(event) => {
                setPage(1);
                setEntityType(event.target.value);
              }}
              placeholder="employee"
            />
          </label>
        </div>
      </header>

      {chain ? <p className="muted" role="status">{chain}</p> : null}
      {checksum ? <p className="muted mono">Exported checksum: {checksum}</p> : null}
      {events.isLoading ? <Loading label="Loading audit events" /> : null}
      {events.isError ? (
        <ErrorBanner
          message={events.error instanceof Error ? events.error.message : "Could not load audit events"}
          onRetry={() => void events.refetch()}
        />
      ) : null}
      {!events.isLoading && !events.isError && rows.length === 0 ? (
        <EmptyState title="No audit events" detail="No event matches the current filters." />
      ) : null}

      {rows.length > 0 ? (
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">Time</th>
              <th scope="col">Action</th>
              <th scope="col">Entity</th>
              <th scope="col">Actor</th>
              <th scope="col">
                <span className="visually-hidden">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((event) => (
              <tr key={event.id}>
                <td>{new Date(event.occurred_at).toLocaleString()}</td>
                <td className="mono">{event.action}</td>
                <td className="mono">
                  {event.entity_type}
                  {event.entity_id ? ` · ${event.entity_id}` : ""}
                </td>
                <td className="mono">{event.actor_user_id ?? "system"}</td>
                <td>
                  <button className="button button-quiet" type="button" onClick={() => setSelected(event)}>
                    Inspect
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}

      {meta ? (
        <footer className="pagination">
          <span className="muted">
            {meta.total} event(s) · page {meta.page}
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

      {selected ? (
        <div className="drawer-backdrop" role="presentation" onClick={() => setSelected(null)}>
          <aside
            className="drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="event-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="drawer-head">
              <h2 id="event-title">{selected.action}</h2>
              <button className="button button-quiet" type="button" onClick={() => setSelected(null)}>
                Close
              </button>
            </header>
            <p className="muted">{new Date(selected.occurred_at).toLocaleString()}</p>
            <p className="mono">
              {selected.entity_type} · {selected.entity_id ?? "—"}
            </p>
            <p className="mono">request {selected.request_id ?? "—"}</p>
            <h3>Before</h3>
            <pre className="timeline-detail">{JSON.stringify(selected.before ?? null, null, 2)}</pre>
            <h3>After</h3>
            <pre className="timeline-detail">{JSON.stringify(selected.after ?? null, null, 2)}</pre>
          </aside>
        </div>
      ) : null}
    </section>
  );
}
