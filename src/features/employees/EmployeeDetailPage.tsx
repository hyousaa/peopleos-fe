import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";

import { EmptyState, ErrorBanner, Field, Loading, StatusPill } from "../../shared/components";

import { employeeRepository } from "./api";

const changeableFields = [
  { value: "full_name", label: "Full name", kind: "text" },
  { value: "work_email", label: "Work email", kind: "text" },
  { value: "department_id", label: "Department id", kind: "text" },
  { value: "position_id", label: "Position id", kind: "text" },
  { value: "manager_id", label: "Manager employee id", kind: "text" },
] as const;

export function EmployeeDetailPage() {
  const { id = "" } = useParams();
  const queryClient = useQueryClient();
  const [field, setField] = useState<string>("full_name");
  const [value, setValue] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const employee = useQuery({ queryKey: ["employee", id], queryFn: () => employeeRepository.detail(id), enabled: id !== "" });
  const history = useQuery({ queryKey: ["employee-history", id], queryFn: () => employeeRepository.history(id), enabled: id !== "" });

  const requestChange = useMutation({
    mutationFn: () => employeeRepository.requestChange(id, field, value),
    onSuccess: async () => {
      setError(null);
      setMessage("Change request submitted. The value applies only after approval.");
      setValue("");
      await queryClient.invalidateQueries({ queryKey: ["employee-history", id] });
    },
    onError: (cause) => {
      setMessage(null);
      setError(cause instanceof Error ? cause.message : "Could not submit the change request");
    },
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    requestChange.mutate();
  }

  if (employee.isLoading) return <Loading label="Loading employee" />;
  if (employee.isError || !employee.data) {
    return (
      <ErrorBanner
        message={employee.error instanceof Error ? employee.error.message : "Could not load this employee"}
        onRetry={() => void employee.refetch()}
      />
    );
  }

  const record = employee.data;
  return (
    <section>
      <header className="page-header">
        <div>
          <p className="breadcrumb">
            <Link to="/employees">Employees</Link> / {record.employee_number}
          </p>
          <h1>{record.full_name}</h1>
          <p className="muted">{record.work_email}</p>
        </div>
        <StatusPill status={record.status} />
      </header>

      <div className="detail-grid">
        <div>
          <section className="panel">
            <h2>Record</h2>
            <dl className="key-values">
              <dt>Number</dt>
              <dd className="mono">{record.employee_number}</dd>
              <dt>Department</dt>
              <dd className="mono">{record.department_id}</dd>
              <dt>Position</dt>
              <dd className="mono">{record.position_id}</dd>
              <dt>Manager</dt>
              <dd className="mono">{record.manager_id ?? "—"}</dd>
              <dt>Hired on</dt>
              <dd>{record.hired_on}</dd>
            </dl>
          </section>

          <section className="panel">
            <h2>History</h2>
            {history.isLoading ? <Loading label="Loading history" /> : null}
            {history.isError ? <ErrorBanner message="Could not load history" onRetry={() => void history.refetch()} /> : null}
            {history.data?.data.length === 0 ? (
              <EmptyState title="No history" detail="No change has been recorded for this record." />
            ) : null}
            <ol className="timeline">
              {history.data?.data.map((entry) => (
                <li key={`${entry.occurred_at}-${entry.action}`}>
                  <div className="timeline-head">
                    <span className="timeline-action">{entry.action}</span>
                    <time dateTime={entry.occurred_at}>{new Date(entry.occurred_at).toLocaleString()}</time>
                  </div>
                  {entry.after ? <pre className="timeline-detail">{JSON.stringify(entry.after, null, 2)}</pre> : null}
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="decision-sidebar">
          <h2>Request a change</h2>
          <p className="muted">Only allow-listed fields. The value is not written until final approval.</p>
          {message ? <p className="conflict-banner" role="status">{message}</p> : null}
          {error ? <ErrorBanner message={error} /> : null}
          <form onSubmit={onSubmit}>
            <Field label="Field" htmlFor="change-field">
              <select id="change-field" value={field} onChange={(event) => setField(event.target.value)}>
                {changeableFields.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="New value" htmlFor="change-value">
              <input id="change-value" value={value} onChange={(event) => setValue(event.target.value)} required />
            </Field>
            <button className="button" type="submit" disabled={requestChange.isPending || value.trim() === ""}>
              {requestChange.isPending ? "Submitting…" : "Submit change request"}
            </button>
          </form>
        </aside>
      </div>
    </section>
  );
}
