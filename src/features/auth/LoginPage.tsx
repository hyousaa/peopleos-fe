import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { ApiError } from "../../shared/api";
import { ErrorBanner, Field } from "../../shared/components";
import { authRepository } from "./api";

export function LoginPage() {
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [tenant, setTenant] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [tenantRequired, setTenantRequired] = useState(false);

  const login = useMutation({
    mutationFn: () => authRepository.login({ email, password, tenant: tenant || undefined }),
    onSuccess: async () => {
      setError(null);
      await queryClient.invalidateQueries({ queryKey: ["me"] });
    },
    onError: (cause) => {
      if (cause instanceof ApiError && cause.code === "TENANT_REQUIRED") {
        setTenantRequired(true);
        setError("This email exists in more than one tenant. Enter the tenant slug.");
        return;
      }
      if (cause instanceof ApiError && cause.status === 429) {
        setError(`Too many attempts. Try again in ${cause.retryAfter ?? 60} seconds.`);
        return;
      }
      setError(cause instanceof Error ? cause.message : "Login failed");
    },
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    login.mutate();
  }

  return (
    <main className="login-page">
      <form className="login-card" onSubmit={onSubmit} aria-labelledby="login-title">
        <h1 id="login-title">PeopleOS</h1>
        <p className="muted">Sign in with your work account.</p>
        {error ? <ErrorBanner message={error} /> : null}
        <Field label="Email" htmlFor="email">
          <input
            id="email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </Field>
        <Field label="Password" htmlFor="password">
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </Field>
        <Field
          label={tenantRequired ? "Tenant (required for this email)" : "Tenant (optional)"}
          htmlFor="tenant"
          hint="Only needed when the same email exists in more than one tenant."
        >
          <input
            id="tenant"
            type="text"
            required={tenantRequired}
            autoComplete="off"
            value={tenant}
            onChange={(event) => setTenant(event.target.value)}
          />
        </Field>
        <button className="button" type="submit" disabled={login.isPending}>
          {login.isPending ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}
