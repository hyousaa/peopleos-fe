import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams, useSearchParams } from "react-router-dom";

import { ApiError } from "../../shared/api";
import { EmptyState, ErrorBanner, Loading, StatusPill } from "../../shared/components";
import { approvalRepository } from "../approvals/api";
import { requestTypeLabel } from "../approvals/domain";

import { requestRepository, type RequestTransition } from "./api";

export function RequestDetailPage() {
  const { id = "" } = useParams();
  const [searchParams] = useSearchParams();
  const taskId = searchParams.get("task");
  const queryClient = useQueryClient();
  const [reason, setReason] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [conflict, setConflict] = useState<string | null>(null);
  const [decided, setDecided] = useState(false);

  const detail = useQuery({
    queryKey: ["request", id],
    queryFn: () => requestRepository.detail(id),
    enabled: id !== "",
  });

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["request", id] });
    await queryClient.invalidateQueries({ queryKey: ["pending-approvals"] });
  };

  const decide = useMutation({
    mutationFn: async (approve: boolean) => {
      if (!taskId) {
        throw new Error("No approval task is associated with this view");
      }
      return approve ? approvalRepository.approve(taskId, reason) : approvalRepository.reject(taskId, reason);
    },
    onSuccess: async () => {
      setActionError(null);
      setConflict(null);
      setReason("");
      setDecided(true);
      await refresh();
    },
    onError: async (cause) => {
      if (cause instanceof ApiError && (cause.code === "APPROVAL_ALREADY_DECIDED" || cause.code === "REQUEST_TERMINAL")) {
        setConflict(cause.code === "APPROVAL_ALREADY_DECIDED" ? "Already decided by another approver." : "This request is already in a terminal state.");
        await refresh();
        return;
      }
      if (cause instanceof ApiError && cause.code === "NOT_ACTIVE_APPROVER") {
        setActionError("You are not the active approver for this request.");
        return;
      }
      setActionError(cause instanceof Error ? cause.message : "The decision was not recorded");
    },
  });

  if (detail.isLoading) {
    return <Loading label="Loading request" />;
  }
  if (detail.isError || !detail.data) {
    return (
      <ErrorBanner
        message={detail.error instanceof Error ? detail.error.message : "Could not load this request"}
        onRetry={() => void detail.refetch()}
      />
    );
  }

  const { request, history } = detail.data;
  const terminal = ["approved", "rejected", "cancelled"].includes(request.status);
  const canDecide = !terminal && taskId !== null && !decided;

  return (
    <section>
      <header className="page-header">
        <div>
          <p className="breadcrumb">
            <Link to="/approvals">Approvals</Link> / Request
          </p>
          <h1>{requestTypeLabel(request.request_type)}</h1>
        </div>
        <StatusPill status={request.status} />
      </header>

      {conflict ? (
        <div className="conflict-banner" role="alert">
          {conflict}
        </div>
      ) : null}
      {actionError ? <ErrorBanner message={actionError} /> : null}

      <div className="detail-grid">
        <div>
          <section className="panel">
            <h2>Request fields</h2>
            <dl className="key-values">
              <dt>Request</dt>
              <dd className="mono">{request.id}</dd>
              <dt>Requester</dt>
              <dd className="mono">{request.requester_employee_id}</dd>
              <dt>Subject</dt>
              <dd className="mono">{request.subject_employee_id ?? "—"}</dd>
              <dt>Submitted</dt>
              <dd>{new Date(request.created_at).toLocaleString()}</dd>
              {Object.entries(request.payload ?? {}).map(([key, value]) => (
                <div key={key} className="key-value-pair">
                  <dt>{key.replace(/_/g, " ")}</dt>
                  <dd>{typeof value === "string" ? value : JSON.stringify(value)}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="panel" aria-live="polite">
            <h2>Decision timeline</h2>
            {history.length === 0 ? (
              <EmptyState title="No transitions yet" detail="The request has no recorded history." />
            ) : (
              <ol className="timeline">
                {history.map((entry) => (
                  <TimelineEntry key={`${entry.occurred_at}-${entry.action}`} entry={entry} />
                ))}
              </ol>
            )}
          </section>
        </div>

        <aside className="decision-sidebar" aria-labelledby="decision-title">
          <h2 id="decision-title">Decision</h2>
          {!canDecide ? (
            <p className="muted">
              {terminal
                ? `This request is ${request.status}. Corrections require a new request.`
                : decided
                  ? "Decision recorded for this step."
                  : "Open this request from your pending approvals to decide."}
            </p>
          ) : (
            <>
              <p className="muted">Approving records your decision against the active step.</p>
              <div className="field">
                <label htmlFor="reason">Reason (required to reject)</label>
                <textarea id="reason" rows={3} value={reason} onChange={(event) => setReason(event.target.value)} />
              </div>
              <div className="decision-actions">
                <button className="button" type="button" disabled={decide.isPending} onClick={() => decide.mutate(true)}>
                  {decide.isPending ? "Saving…" : "Approve request"}
                </button>
                <button
                  className="button button-danger"
                  type="button"
                  disabled={decide.isPending || reason.trim() === ""}
                  onClick={() => decide.mutate(false)}
                >
                  Reject
                </button>
              </div>
            </>
          )}
        </aside>
      </div>
    </section>
  );
}

function TimelineEntry({ entry }: { entry: RequestTransition }) {
  return (
    <li>
      <div className="timeline-head">
        <span className="timeline-action">{entry.action}</span>
        <time dateTime={entry.occurred_at}>{new Date(entry.occurred_at).toLocaleString()}</time>
      </div>
      {entry.actor_user_id ? <p className="muted mono">Actor {entry.actor_user_id}</p> : null}
      {entry.after && Object.keys(entry.after).length > 0 ? (
        <pre className="timeline-detail">{JSON.stringify(entry.after, null, 2)}</pre>
      ) : null}
    </li>
  );
}
