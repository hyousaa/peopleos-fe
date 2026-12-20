# PeopleOS — Frontend

[![check](https://github.com/hyousaa/peopleos-fe/actions/workflows/check.yml/badge.svg)](https://github.com/hyousaa/peopleos-fe/actions/workflows/check.yml)

React frontend for the PeopleOS R1 demonstration. The backend lives in
[`hyousaa/peopleos-be`](https://github.com/hyousaa/peopleos-be); planning and
delivery documents live in [`peopleos-dpp`](https://github.com/hyousaa/peopleos-dpp)
and [`peopleos-sdf`](https://github.com/hyousaa/peopleos-sdf) and are never
copied here. Screenshots from the running demo are in the
[SDF assets](https://github.com/hyousaa/peopleos-sdf/tree/main/assets/screens).

## Screens

- **Login** — email, password, optional tenant slug for an ambiguous email; the
  session is the backend's HttpOnly cookie and nothing is stored in the browser.
- **Shell** — 240 px rail (icons under 1024 px), header with an unread-notification
  bell, user menu, content column capped at 1200 px, skip link and visible focus.
- **Pending Approvals** (`/approvals`) — queue with working-day age, type filter,
  empty and error states.
- **Request Detail** (`/requests/:id?task=…`) — payload, decision timeline,
  approve/reject sidebar, `409`/`403` conflict states.
- **Workflow Configuration** (`/workflows`) — definitions and versions, ordered
  step editor with move up/down, the three rule kinds, activation confirmation.
- **Dashboard** (`/dashboard`) — permission-driven sections; omitted sections are
  not zero-filled.
- **Employees** (`/employees`, `/employees/:id`) — scoped directory, detail, history
  and the allow-listed change-request form.
- **Leave** (`/leave`) — balances, request form, history and cancellation.
- **Audit** (`/audit`) — filters, event table, before/after drawer; no write action.
- **Roles** (`/roles`) — permission matrix; non-system roles can be created, renamed, deactivated, edited and deleted, while system roles stay read-only.
- **Notifications** (`/notifications`) — own notifications with mark-read.

## Stack and layout

React 18, TypeScript 5, Vite, TanStack Query, React Router. No component
library and no global store; server state lives in Query. Each feature owns
`domain`, `port`, `adapter` and `ui` folders, following ADR-0006's inward rule.
Design tokens are CSS custom properties in `src/app/styles.css`.

## Run

```bash
cp .env.example .env
npm ci
npm run dev          # http://localhost:5173, proxies /api to :8080
```

The backend must be running with seeded data (`SEED_PASSWORD` from the backend).
Demo users are `admin@acme.test`, `manager@acme.test`, `employee@acme.test`.
The complete one-command paths live in the backend README and `DEMO.md`.

```bash
npm run build        # tsc --noEmit && vite build
npm run lint
npm run test         # vitest unit and component tests
npm run e2e          # playwright: login, seven journeys, accessibility sweep; needs the seeded stack
```

The `e2e` CI job starts the backend from the sibling repository with a Postgres
service, runs `vite preview` and executes the journeys against it. The fast
`check` job runs typecheck, lint, unit tests, build and an image build.

## Auth and CSRF

The session cookie is HttpOnly and `SameSite=Lax`. Development uses the Vite
proxy so the browser stays on one origin; the demo deployment uses the reverse
proxy described in the DPP Environment Strategy. Mutations are JSON-only, and no
CSRF token is used in R1; the residual risk is recorded in DEC-038.

## Limits

- No dark mode, no animation, no component library — deliberately, per the design
  system's density rules.
- Role creation and editing cover non-system roles only; system roles are seeded and
  read-only. The role journey removes the role it creates, so the suite can run twice
  against the same database. Notifications are fetched on load and after actions, not
  pushed.
- No accessibility conformance claim; axe runs on login and every main screen, and a
  manual keyboard pass is recorded, but there is no independent audit.
