import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { EmptyState, ErrorBanner, Loading, StatusPill } from "../../shared/components";

import { roleRepository } from "./api";

export function RolesPage() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const roles = useQuery({ queryKey: ["roles"], queryFn: roleRepository.list });
  const catalogue = useQuery({ queryKey: ["permission-catalogue"], queryFn: roleRepository.catalogue });

  const selected = roles.data?.data.find((role) => role.id === selectedId) ?? roles.data?.data[0];

  const grouped = useMemo(() => {
    const groups = new Map<string, Array<{ key: string; action: string }>>();
    for (const item of catalogue.data?.permissions ?? []) {
      const list = groups.get(item.resource) ?? [];
      list.push({ key: item.key, action: item.action });
      groups.set(item.resource, list);
    }
    return Array.from(groups.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [catalogue.data]);

  return (
    <section>
      <header className="page-header">
        <div>
          <h1>Roles &amp; permissions</h1>
          <p className="muted">
            Read-only in R1. Role changes are available through the API; the matrix editor is a later work item.
          </p>
        </div>
      </header>

      {roles.isLoading ? <Loading label="Loading roles" /> : null}
      {roles.isError ? (
        <ErrorBanner
          message={roles.error instanceof Error ? roles.error.message : "Could not load roles"}
          onRetry={() => void roles.refetch()}
        />
      ) : null}
      {roles.data && roles.data.data.length === 0 ? (
        <EmptyState title="No roles" detail="This tenant has no roles defined." />
      ) : null}

      {roles.data && roles.data.data.length > 0 ? (
        <div className="detail-grid">
          <section className="panel" aria-labelledby="role-matrix-title">
            <h2 id="role-matrix-title">Permission matrix — {selected?.name}</h2>
            {catalogue.isLoading ? <Loading label="Loading permissions" /> : null}
            {catalogue.isError ? <ErrorBanner message="Could not load the permission catalogue" /> : null}
            {selected ? (
              <table className="data-table matrix">
                <thead>
                  <tr>
                    <th scope="col">Resource</th>
                    <th scope="col">Granted actions</th>
                  </tr>
                </thead>
                <tbody>
                  {grouped.map(([resource, actions]) => (
                    <tr key={resource}>
                      <th scope="row">{resource}</th>
                      <td>
                        {actions.map((action) => {
                          const granted = selected.permissions.includes(action.key);
                          return (
                            <span key={action.key} className={granted ? "perm perm-on" : "perm"}>
                              <span aria-hidden="true">{granted ? "✓" : "—"}</span> {action.action}
                            </span>
                          );
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : null}
          </section>

          <aside className="decision-sidebar">
            <h2>Roles</h2>
            <ul className="role-list">
              {roles.data.data.map((role) => (
                <li key={role.id}>
                  <button
                    type="button"
                    className={role.id === selected?.id ? "role-entry role-entry-active" : "role-entry"}
                    onClick={() => setSelectedId(role.id)}
                  >
                    <span>{role.name}</span>
                    <span className="muted">
                      {role.scope} · {role.permissions.length} permissions · {role.user_count} user(s)
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {selected ? (
              <p className="muted">
                Effective access: <StatusPill status={selected.is_active ? "active" : "inactive"} /> {selected.scope} scope
              </p>
            ) : null}
          </aside>
        </div>
      ) : null}
    </section>
  );
}
