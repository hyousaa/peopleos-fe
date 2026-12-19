import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { EmptyState, ErrorBanner, Loading, StatusPill } from "../../shared/components";

import { roleRepository } from "./api";

export function RolesPage() {
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newScope, setNewScope] = useState("tenant");
  const [renaming, setRenaming] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const roles = useQuery({ queryKey: ["roles"], queryFn: roleRepository.list });
  const catalogue = useQuery({ queryKey: ["permission-catalogue"], queryFn: roleRepository.catalogue });

  const selected = roles.data?.data.find((role) => role.id === selectedId) ?? roles.data?.data[0];
  const editable = selected !== undefined && !selected.is_system;

  useEffect(() => {
    setDraft(selected ? [...selected.permissions] : []);
  }, [selected?.id, selected?.permissions]);

  useEffect(() => {
    setRenaming(null);
    setConfirmingDelete(false);
  }, [selected?.id]);

  function report(cause: unknown, fallback: string) {
    setMessage(cause instanceof Error ? cause.message : fallback);
  }

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: ["roles"] });
  }

  const save = useMutation({
    mutationFn: () => roleRepository.updatePermissions(selected!.id, draft),
    onSuccess: async () => {
      setMessage("Permissions saved.");
      await refresh();
    },
    onError: (cause) => report(cause, "Could not save permissions"),
  });

  const create = useMutation({
    mutationFn: () => roleRepository.create(newName.trim(), newScope),
    onSuccess: async () => {
      setCreating(false);
      setNewName("");
      setNewScope("tenant");
      setMessage("Role created.");
      await refresh();
    },
    onError: (cause) => report(cause, "Could not create the role"),
  });

  const update = useMutation({
    mutationFn: (patch: { name?: string; is_active?: boolean }) => roleRepository.update(selected!.id, patch),
    onSuccess: async (_data, patch) => {
      setRenaming(null);
      setMessage(patch.name ? "Role renamed." : "Role status changed.");
      await refresh();
    },
    onError: (cause) => report(cause, "Could not update the role"),
  });

  const remove = useMutation({
    mutationFn: () => roleRepository.remove(selected!.id),
    onSuccess: async () => {
      setConfirmingDelete(false);
      setSelectedId(null);
      setMessage("Role deleted.");
      await refresh();
    },
    onError: (cause) => report(cause, "Could not delete the role"),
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
            Create and manage roles, then edit a non-system role’s permissions. System roles are managed by the seed.
            Deleting a role assigned to users is refused; the demo restores its baseline by reseeding.
          </p>
        </div>
        <button className="button" type="button" onClick={() => setCreating((value) => !value)}>
          {creating ? "Cancel" : "New role"}
        </button>
      </header>

      {message ? <p className="conflict-banner" role="status">{message}</p> : null}

      {creating ? (
        <form
          className="panel"
          onSubmit={(event) => {
            event.preventDefault();
            create.mutate();
          }}
        >
          <h2>New role</h2>
          <label className="inline-field">
            Name
            <input value={newName} onChange={(event) => setNewName(event.target.value)} required />
          </label>
          <label className="inline-field">
            Scope
            <select value={newScope} onChange={(event) => setNewScope(event.target.value)}>
              <option value="tenant">tenant</option>
              <option value="department">department</option>
              <option value="own">own</option>
            </select>
          </label>
          <button className="button" type="submit" disabled={create.isPending || newName.trim() === ""}>
            {create.isPending ? "Creating…" : "Create role"}
          </button>
        </form>
      ) : null}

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
                  <div className="role-actions">
                    <button className="button" type="button" onClick={() => save.mutate()} disabled={save.isPending}>
                      {save.isPending ? "Saving…" : "Save permissions"}
                    </button>
                    <button className="button button-quiet" type="button" onClick={() => setRenaming(selected.name)}>
                      Rename
                    </button>
                    <button
                      className="button button-quiet"
                      type="button"
                      onClick={() => update.mutate({ is_active: !selected.is_active })}
                      disabled={update.isPending}
                    >
                      {selected.is_active ? "Deactivate" : "Activate"}
                    </button>
                    <button className="button button-danger" type="button" onClick={() => setConfirmingDelete(true)}>
                      Delete
                    </button>
                  </div>
                )}

                {renaming !== null ? (
                  <form
                    className="role-inline-form"
                    onSubmit={(event) => {
                      event.preventDefault();
                      if (renaming.trim() !== "") update.mutate({ name: renaming.trim() });
                    }}
                  >
                    <label className="inline-field">
                      New name
                      <input value={renaming} onChange={(event) => setRenaming(event.target.value)} />
                    </label>
                    <button className="button" type="submit" disabled={update.isPending}>
                      Save name
                    </button>
                    <button className="button button-quiet" type="button" onClick={() => setRenaming(null)}>
                      Cancel
                    </button>
                  </form>
                ) : null}

                {confirmingDelete ? (
                  <div className="conflict-banner" role="alert">
                    <p>Delete “{selected.name}”? This cannot be undone; assigned roles are refused by the API.</p>
                    <button className="button button-danger" type="button" onClick={() => remove.mutate()} disabled={remove.isPending}>
                      {remove.isPending ? "Deleting…" : "Confirm delete"}
                    </button>
                    <button className="button button-quiet" type="button" onClick={() => setConfirmingDelete(false)}>
                      Cancel
                    </button>
                  </div>
                ) : null}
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
