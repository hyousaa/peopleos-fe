import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import { EmptyState, ErrorBanner, Loading, StatusPill } from "../../shared/components";

import { employeeRepository } from "./api";

export function EmployeeDirectoryPage() {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const employees = useQuery({
    queryKey: ["employees", query, page],
    queryFn: () => employeeRepository.list({ q: query || undefined, page }),
  });

  const rows = employees.data?.data ?? [];
  const meta = employees.data?.meta;

  return (
    <section>
      <header className="page-header">
        <div>
          <h1>Employees</h1>
          <p className="muted">Only records inside your read scope are returned.</p>
        </div>
        <label className="inline-field">
          Search
          <input
            value={query}
            onChange={(event) => {
              setPage(1);
              setQuery(event.target.value);
            }}
            placeholder="Name or work email"
          />
        </label>
      </header>

      {employees.isLoading ? <Loading label="Loading employees" /> : null}
      {employees.isError ? (
        <ErrorBanner
          message={employees.error instanceof Error ? employees.error.message : "Could not load employees"}
          onRetry={() => void employees.refetch()}
        />
      ) : null}
      {!employees.isLoading && !employees.isError && rows.length === 0 ? (
        <EmptyState title="No employees" detail="No record matches the current search and scope." />
      ) : null}

      {rows.length > 0 ? (
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">Number</th>
              <th scope="col">Name</th>
              <th scope="col">Work email</th>
              <th scope="col">Status</th>
              <th scope="col">
                <span className="visually-hidden">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((employee) => (
              <tr key={employee.id}>
                <td className="mono">{employee.employee_number}</td>
                <td>{employee.full_name}</td>
                <td>{employee.work_email}</td>
                <td>
                  <StatusPill status={employee.status} />
                </td>
                <td>
                  <Link className="button button-quiet" to={`/employees/${employee.id}`}>
                    Open
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}

      {meta ? (
        <footer className="pagination">
          <span className="muted">
            {meta.total} record(s) · page {meta.page}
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
    </section>
  );
}
