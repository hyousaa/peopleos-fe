# PeopleOS — Frontend

React frontend for the PeopleOS R1 demo, built for **WI-017**: the application
shell and the three approval-critical screens. The backend lives in
[`hyousaa/peopleos-be`](https://github.com/hyousaa/peopleos-be); planning and
delivery documents live in [`peopleos-dpp`](https://github.com/hyousaa/peopleos-dpp)
and [`peopleos-sdf`](https://github.com/hyousaa/peopleos-sdf) and are never
copied here.

## What exists

- Login (email, password, optional tenant slug for ambiguous emails) using the
  backend's HttpOnly session cookie. Nothing is stored in `localStorage`.
- App shell: 240 px rail (icons under 1024 px), header, content column capped at
  1200 px, skip link and visible focus.
- **Pending Approvals** (`/approvals`): queue table with working-day age, type
  filter, empty and error states.
- **Request Detail** (`/requests/:id?task=…`): payload, decision timeline,
  approve/reject sidebar; conflict states for `409` and `403`.
- **Workflow Configuration** (`/workflows`): definition/version list, ordered
  step editor with move up/down, rule kinds `manager`, `role:<name>`,
  `user:<uuid>`, version activation with the "running requests keep their pin"
  confirmation.
- Other rail entries render an explicit "planned in a later work item" page
  instead of invented data.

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

The backend must be running with seeded data (`SEED_PASSWORD` from the backend
`.env`). Demo users are `admin@acme.test`, `manager@acme.test`,
`employee@acme.test`.

```bash
npm run build        # tsc --noEmit && vite build
npm run lint
npm run test         # vitest
npm run e2e          # playwright, needs the dev server (and a seeded backend for journeys)
```

## Auth and CSRF

The session cookie is HttpOnly and `SameSite=Lax`. Development uses the Vite
proxy so the browser stays on one origin; the demo deployment uses the reverse
proxy described in the DPP Environment Strategy. Mutations are JSON-only, and no
CSRF token is used in R1; the residual risk is recorded in DEC-038.

## Limits

- Playwright specs cover the login screen only until the seeded stack is wired
  into a CI job; the three screens have component/unit coverage.
- Browser history is not used for the request list; Pending Approvals is the
  entry point in this work item.
- No dark mode, no animation, no component library — deliberately, per the
  design system's density rules.
