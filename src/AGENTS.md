# AGENTS.md — Frontend source

## Directory purpose

`src` contains the application shell, one folder per feature and the shared client utilities. Each feature follows the DPP screen IDs and the API contract; components stay inside their feature unless genuinely reused.

## Responsibilities

- Map DPP screens and flows to routes and features.
- Keep server state in TanStack Query and UI state local to the screen.
- Normalise API responses at the adapter boundary.
- Keep accessibility behaviour and tests with the component that needs it.

## Feature layout

```
src/features/<feature>/
├── domain/    types, labels, pure presentation rules
├── port/      repository interfaces where a boundary is useful
├── adapter/   API calls and response normalisation
├── ui/        screens, tables, forms and dialogs
└── api.ts     feature repository when the feature is small
```

Features in use: `approvals`, `requests`, `workflows`, `dashboard`, `employees`, `leave`, `audit`, `roles`, `notifications`, `login`.

## Rules and constraints

1. A feature imports from `src/shared/` and its own modules; cross-feature imports go through a shared component or an explicit port, not a deep path.
2. API responses are treated as untrusted: arrays default to `[]`, optional fields are checked, and error bodies are surfaced with the server message.
3. Query keys include every filter that changes the result; mutations invalidate the affected keys.
4. Every data screen renders loading, empty, error and permission-denied states. A `403` is a read-only view, not an empty list.
5. Conflict handling follows the API: `409` shows the current state and disables the stale action; it never retries blindly.
6. Forms validate at the field and submit boundaries; rejection reasons are required where the DPP says so.
7. Accessibility is part of the component: labelled inputs, table headers, visible focus, skip link, keyboard-reachable actions, no colour-only status.
8. Do not use `window.alert`, `window.prompt` or `window.confirm`; use the in-page form or dialog patterns.
9. No browser storage for session or personal data.
10. Tests: Vitest for pure logic and component states, Playwright for journeys that cross the API; do not duplicate the same assertion at both levels.
11. Keep prototype fidelity: screen labels, state names and routes follow `ui-design.md` and the shipped UI.

## Verification

- `npx tsc --noEmit`
- `npm run lint`
- `npm run test`
- `npm run build`
- `npx playwright test` against a seeded demo stack for journey changes

Record the relevant result in the SDF build record when it is evidence for a work item.
