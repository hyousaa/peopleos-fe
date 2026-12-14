import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { ApiError } from "../../shared/api";
import { EmptyState, ErrorBanner, Field, Loading, StatusPill } from "../../shared/components";

import { workflowRepository, type WorkflowDefinition } from "./api";
import { describeRule, toRule, type RuleDraft, type RuleKind } from "./rule";

const emptyStep: RuleDraft = { kind: "manager", value: "" };

export function WorkflowConfigPage() {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [steps, setSteps] = useState<RuleDraft[]>([{ ...emptyStep }]);
  const [formError, setFormError] = useState<string | null>(null);

  const definitions = useQuery({ queryKey: ["workflow-definitions"], queryFn: workflowRepository.list });

  const create = useMutation({
    mutationFn: async () => {
      const rules = steps.map(toRule);
      if (!name.trim()) {
        throw new ApiError(422, "INVALID_NAME", "Workflow name is required");
      }
      if (rules.some((rule) => rule === null)) {
        throw new ApiError(422, "WORKFLOW_RULE_INVALID", "Each role or named-user step needs a value");
      }
      return workflowRepository.create(name.trim(), rules as string[]);
    },
    onSuccess: async () => {
      setFormError(null);
      setName("");
      setSteps([{ ...emptyStep }]);
      await queryClient.invalidateQueries({ queryKey: ["workflow-definitions"] });
    },
    onError: (cause) => setFormError(cause instanceof Error ? cause.message : "Could not save the workflow"),
  });

  const activate = useMutation({
    mutationFn: ({ definitionId, version }: { definitionId: string; version: number }) =>
      workflowRepository.activate(definitionId, version),
    onSuccess: async () => {
      setFormError(null);
      await queryClient.invalidateQueries({ queryKey: ["workflow-definitions"] });
    },
    onError: (cause) => setFormError(cause instanceof Error ? cause.message : "Could not activate the version"),
  });

  function updateStep(index: number, patch: Partial<RuleDraft>) {
    setSteps((current) => current.map((step, i) => (i === index ? { ...step, ...patch } : step)));
  }

  function move(index: number, offset: number) {
    setSteps((current) => {
      const target = index + offset;
      if (target < 0 || target >= current.length) {
        return current;
      }
      const next = [...current];
      const [item] = next.splice(index, 1);
      if (item) {
        next.splice(target, 0, item);
      }
      return next;
    });
  }

  function onActivate(definition: WorkflowDefinition, version: number) {
    const confirmed = window.confirm(
      `Activate version ${version} of “${definition.name}”? Running requests keep the version they started with.`,
    );
    if (confirmed) {
      activate.mutate({ definitionId: definition.id, version });
    }
  }

  return (
    <section>
      <header className="page-header">
        <div>
          <h1>Workflow configuration</h1>
          <p className="muted">A change is a new version. Existing versions stay readable and running requests keep their pin.</p>
        </div>
      </header>

      {formError ? <ErrorBanner message={formError} /> : null}

      <section className="panel" aria-labelledby="create-title">
        <h2 id="create-title">Create definition or next version</h2>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            create.mutate();
          }}
        >
          <Field label="Workflow name" htmlFor="workflow-name" hint="Submitting an existing name adds the next version.">
            <input id="workflow-name" value={name} onChange={(event) => setName(event.target.value)} required />
          </Field>

          <fieldset className="step-list">
            <legend>Steps (executed in order)</legend>
            {steps.map((step, index) => (
              <div className="step-row" key={index}>
                <span className="step-order">{index + 1}</span>
                <label className="inline-field">
                  Rule
                  <select
                    value={step.kind}
                    onChange={(event) => updateStep(index, { kind: event.target.value as RuleKind })}
                  >
                    <option value="manager">Department manager</option>
                    <option value="role">Role</option>
                    <option value="user">Named user</option>
                  </select>
                </label>
                {step.kind !== "manager" ? (
                  <label className="inline-field grow">
                    {step.kind === "role" ? "Role name" : "User id"}
                    <input
                      value={step.value}
                      onChange={(event) => updateStep(index, { value: event.target.value })}
                      placeholder={step.kind === "role" ? "HR Administrator" : "00000000-0000-0000-0000-000000000000"}
                    />
                  </label>
                ) : null}
                <div className="step-actions">
                  <button type="button" className="button button-quiet" onClick={() => move(index, -1)} disabled={index === 0} aria-label={`Move step ${index + 1} up`}>
                    ↑
                  </button>
                  <button
                    type="button"
                    className="button button-quiet"
                    onClick={() => move(index, 1)}
                    disabled={index === steps.length - 1}
                    aria-label={`Move step ${index + 1} down`}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="button button-quiet"
                    onClick={() => setSteps((current) => current.filter((_, i) => i !== index))}
                    disabled={steps.length === 1}
                    aria-label={`Remove step ${index + 1}`}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
            <button type="button" className="button button-quiet" onClick={() => setSteps((current) => [...current, { ...emptyStep }])}>
              Add step
            </button>
          </fieldset>

          <button className="button" type="submit" disabled={create.isPending}>
            {create.isPending ? "Saving…" : "Save version"}
          </button>
        </form>
      </section>

      <section className="panel" aria-labelledby="definitions-title">
        <h2 id="definitions-title">Definitions</h2>
        {definitions.isLoading ? <Loading label="Loading definitions" /> : null}
        {definitions.isError ? (
          <ErrorBanner
            message={definitions.error instanceof Error ? definitions.error.message : "Could not load definitions"}
            onRetry={() => void definitions.refetch()}
          />
        ) : null}
        {definitions.data?.data.length === 0 ? (
          <EmptyState title="No workflows configured" detail="Create the first definition above." />
        ) : null}
        <div className="definition-list">
          {definitions.data?.data.map((definition) => (
            <article className="definition" key={definition.id}>
              <header>
                <h3>{definition.name}</h3>
              </header>
              <ol className="version-list">
                {definition.versions.map((version) => (
                  <li key={version.id} className={version.is_active ? "version version-active" : "version"}>
                    <div className="version-head">
                      <span>Version {version.version}</span>
                      <StatusPill status={version.is_active ? "active" : "pending"} />
                      {version.is_active ? null : (
                        <button
                          type="button"
                          className="button button-quiet"
                          onClick={() => onActivate(definition, version.version)}
                          disabled={activate.isPending}
                        >
                          Activate
                        </button>
                      )}
                    </div>
                    <ol className="step-summary">
                      {version.steps.map((step) => (
                        <li key={step.step_order}>
                          {step.step_order}. {describeRule(step.approver_rule)}
                        </li>
                      ))}
                    </ol>
                  </li>
                ))}
              </ol>
            </article>
          ))}
        </div>
      </section>
    </section>
  );
}
