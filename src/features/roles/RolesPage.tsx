import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { EmptyState, ErrorBanner, Loading, StatusPill } from "../../shared/components";

import { roleRepository } from "./api";

export function RolesPage() {
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  const roles = useQuery({ queryKey: ["roles"], queryFn: roleRepository.list });
  const catalogue = useQuery({ queryKey: ["permission-catalogue"], queryFn: roleRepository.catalogue });

  const selected = roles.data?.data.find((role) => role.id === selectedId) ?? roles.data?.data[0];
  const editable = selected !== undefined && !selected.is_system;

  useEffect(() => {
    setDraft(selected ? [...selected.permissions] : []);
  }, [selected?.id, selected?.permissions]);

  const save = useMutation({
    mutationFn: () => roleRepository.updatePermissions(selected!.id, draft),
    onSuccess: async () => {
      setMessage("Permissions saved.");
      await queryClient.invalidateQueries({ queryKey: ["roles"] });
    },
    onError: (cause) => setMessage(cause instanceof Error ? cause.message : "Could not save permissions"),
  });

  const grouped = useMemo(() => {
    const groups = new Map<string, Array<{ key: string; action: string }>>();
    for (const item of catalogue.data?.permissions ?? []) {
      const list = groups.get(item.resource) ?? [];
      list.push({ key: item.key, action: item.action });
      groups.set(item.resource, list);
    }
    return Array.from(groups.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [catalogue.data]);

  function toggle(key: string) {
    setMessage(null);
    setDraft((current) => (current.includes(key) ? current.filter((item) => item !== key) : [...current, key]));
  }

  return (
    <section>
      <header className="page-header">
        <div>
          <h1>Roles &amp; permissions</h1>
          <p className="muted">
            Edit a non-system role’s permissions; system roles are managed by the seed. Removing a permission can lock a
            user out — the demo restores it by reseeding.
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
            {message ? <p className="conflict-banner" role="status">{message}</p> : null}
            {catalogue.isLoading ? <Loading label="Loading permissions" /> : null}
            {catalogue.isError ? <ErrorBanner message="Could not load the permission catalogue" /> : null}
            {selected ? (
              <>
                <table className="data-table matrix">
                  <thead>
                    <tr>
                      <th scope="col">Resource</th>
                      <th scope="col">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {grouped.map(([resource, actions]) => (
                      <tr key={resource}>
                        <th scope="row">{resource}</th>
                        <td>
                          {actions.map((action) => (
                            <label key={action.key} className="perm">
                              <input
                                type="checkbox"
                                aria-label={`${resource} ${action.action}`}
                                checked={draft.includes(action.key)}
                                disabled={!editable}
                                onChange={() => toggle(action.key)}
                              />{" "}
                              {action.action}
                            </label>
                          ))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {selected.is_system ? (
                  <p className="muted">System role — managed by the seed; read-only here.</p>
                ) : (
                  <button className="button" type="button" onClick={() => save.mutate()} disabled={save.isPending}>
                    {save.isPending ? "Saving…" : "Save permissions"}
                  </button>
                )}
              </>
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
