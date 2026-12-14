import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { EmptyState, ErrorBanner, Field, Loading, StatusPill } from "../../shared/components";

import { leaveRepository } from "./api";

export function LeavePage() {
  const queryClient = useQueryClient();
  const [leaveTypeId, setLeaveTypeId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const balances = useQuery({ queryKey: ["leave-balances"], queryFn: leaveRepository.balances });
  const history = useQuery({ queryKey: ["leave-history"], queryFn: leaveRepository.history });

  const submit = useMutation({
    mutationFn: () => leaveRepository.submit(leaveTypeId, startDate, endDate),
    onSuccess: async () => {
      setError(null);
      setMessage("Leave request submitted for approval.");
      setStartDate("");
      setEndDate("");
      await queryClient.invalidateQueries({ queryKey: ["leave-history"] });
      await queryClient.invalidateQueries({ queryKey: ["leave-balances"] });
    },
    onError: (cause) => {
      setMessage(null);
      setError(cause instanceof Error ? cause.message : "Could not submit the leave request");
    },
  });

  const cancel = useMutation({
    mutationFn: leaveRepository.cancel,
    onSuccess: async () => {
      setError(null);
      setMessage("Request cancelled.");
      await queryClient.invalidateQueries({ queryKey: ["leave-history"] });
      await queryClient.invalidateQueries({ queryKey: ["leave-balances"] });
    },
    onError: (cause) => setError(cause instanceof Error ? cause.message : "Could not cancel the request"),
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit.mutate();
  }

  const options = balances.data?.data ?? [];
  const rows = history.data?.data ?? [];

  return (
    <section>
      <header className="page-header">
        <div>
          <h1>Leave</h1>
          <p className="muted">Balances are derived from the append-only ledger; weekends do not count.</p>
        </div>
      </header>

      {error ? <ErrorBanner message={error} /> : null}
      {message ? <p className="conflict-banner" role="status">{message}</p> : null}

      <section className="panel">
        <h2>Balances</h2>
        {balances.isLoading ? <Loading label="Loading balances" /> : null}
        {balances.isError ? <ErrorBanner message="Could not load balances" onRetry={() => void balances.refetch()} /> : null}
        <div className="card-grid">
          {options.map((balance) => (
            <article key={balance.leave_type_id} className="card panel">
              <h3>{balance.name}</h3>
              <p className="metric">{balance.remaining}</p>
              <p className="muted">days remaining</p>
            </article>
          ))}
        </div>
      </section>

      <div className="detail-grid">
        <section className="panel" aria-labelledby="history-title">
          <h2 id="history-title">My leave requests</h2>
          {history.isLoading ? <Loading label="Loading leave history" /> : null}
          {history.data && rows.length === 0 ? (
            <EmptyState title="No leave requests" detail="Requests you submit appear here with their final status." />
          ) : null}
          {rows.length > 0 ? (
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Dates</th>
                  <th scope="col">Days</th>
                  <th scope="col">Status</th>
                  <th scope="col">
                    <span className="visually-hidden">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((item) => (
                  <tr key={item.id}>
                    <td>
                      {item.start_date} → {item.end_date}
                    </td>
                    <td>{item.days}</td>
                    <td>
                      <StatusPill status={item.status} />
                    </td>
                    <td>
                      {["submitted", "in_review", "approved"].includes(item.status) ? (
                        <button
                          className="button button-quiet"
                          type="button"
                          onClick={() => cancel.mutate(item.id)}
                          disabled={cancel.isPending}
                        >
                          Cancel
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
        </section>

        <aside className="decision-sidebar">
          <h2>Request leave</h2>
          <form onSubmit={onSubmit}>
            <Field label="Leave type" htmlFor="leave-type">
              <select id="leave-type" required value={leaveTypeId} onChange={(event) => setLeaveTypeId(event.target.value)}>
                <option value="">Choose a type</option>
                {options.map((balance) => (
                  <option key={balance.leave_type_id} value={balance.leave_type_id}>
                    {balance.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Start date" htmlFor="leave-start">
              <input id="leave-start" type="date" required value={startDate} onChange={(event) => setStartDate(event.target.value)} />
            </Field>
            <Field label="End date" htmlFor="leave-end">
              <input id="leave-end" type="date" required value={endDate} onChange={(event) => setEndDate(event.target.value)} />
            </Field>
            <button className="button" type="submit" disabled={submit.isPending || leaveTypeId === ""}>
              {submit.isPending ? "Submitting…" : "Submit request"}
            </button>
          </form>
        </aside>
      </div>
    </section>
  );
}
