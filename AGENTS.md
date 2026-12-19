# AGENTS.md — PeopleOS Frontend

## Repository purpose

This repository is the React client for PeopleOS R1. It owns screens, client state, accessibility behaviour and browser-level journeys. It consumes the backend API in `peopleos-be` and implements the UI decisions recorded in the DPP.

It does not own API behaviour, permissions, business rules or product scope. Those belong to the backend and the DPP. Delivery evidence belongs to the SDF; this repository contains the implementation and its tests.

## Architectural responsibilities

| This repository owns | This repository does not own |
|---|---|
| Screens, navigation and client-side state | API contract or server-side authorisation |
| Component structure and design-token usage | Design decisions (DPP `S-`/`UF-`) |
| Loading, empty, error and conflict states in the UI | Business rules and acceptance criteria |
| Accessibility checks within the frontend | Accessibility conformance certification |
| Playwright journeys against the demo stack | Build evidence (SDF build record) |

When the UI and the DPP disagree, the DPP wins. An unclear screen behaviour becomes an `EQ-` in the SDF query log.

## Directory structure

```
src/
├── app/         router, shell, global styles, providers
├── features/    one folder per feature; each owns domain, port, adapter, ui
├── shared/      API client, shared components, formatting helpers
└── test/        Vitest setup and fixtures
e2e/             Playwright journeys, accessibility sweep, fixtures
perf/            browser-side performance notes, if any
```

Feature layering rules are in [`src/AGENTS.md`](src/AGENTS.md).

## Important references

| Need | Read |
|---|---|
| API contract and error codes | DPP `05-architecture/api-specification.md` |
| Screen inventory and states | DPP `04-ux-ui/ui-design.md`, `wireframe-spec.md` |
| Clickable reference | DPP `04-ux-ui/ui-prototype.html` |
| Design tokens | DPP `04-ux-ui/design-system.md`, `src/app/styles.css` |
| Accessibility target | DPP `04-ux-ui/accessibility-and-responsive.md` |
| Work item under implementation | SDF `03-implementation-plan.md` (`WI-`) |
| Evidence and limits | SDF `06-build-record.md`, `07-qe-handoff-package.md` |

## Workflow navigation

1. Read the SDF work item and the DPP screen/API identifiers it cites.
2. Read the feature folder and the shared components it uses before editing.
3. Implement the screen state, including empty, loading, error, conflict and permission-denied paths.
4. Add or update Vitest coverage for client logic and a Playwright journey only when the behaviour is end-to-end.
5. Run `npm run build`, `npm run lint`, `npm run test`; run `npx playwright test` against a seeded demo stack.
6. Record the result in the SDF build record when it is evidence for a work item.

## Engineering constraints

- The session is the backend's HttpOnly cookie. Do not store tokens, session data or personal data in `localStorage`, `sessionStorage`, cookies or IndexedDB.
- Server state lives in TanStack Query. Do not add a global store for server data.
- No component library and no animation-heavy patterns; the design system favours density and clarity.
- Every screen must handle empty, loading, error and permission-denied states honestly. Never show fabricated data or zero-fill omitted sections.
- Non-system roles are editable; system roles are read-only. Do not present system roles as editable.
- Use the semantic CSS tokens in `src/app/styles.css`; do not hard-code colours or spacing values.
- Interactive controls need accessible names. Tables need header cells. Dialogs and drawers need focus handling; check keyboard order.
- API list payloads are normalised at the repository boundary (`?? []`) so a `null` response cannot crash a screen.
- Do not claim WCAG conformance. axe checks plus a manual keyboard pass are recorded, no more.
- Changes must stay within the cited work item; do not redesign screens that the work item did not touch.

## Skills to use

Skills live in `~/.agents/skills/<name>/SKILL.md`. Load only the skill that matches the situation; these rows are required when the situation applies.

| Situation | Skill |
|---|---|
| Building or changing any screen or component | `frontend-ui-engineering` |
| Reviewing UI or checking accessibility | `web-design-guidelines` |
| React state, data fetching, rendering or bundle performance | `vercel-react-best-practices` |
| Writing or fixing Playwright journeys | `playwright-best-practices` |
| Driving a real browser to debug the running app | `webapp-testing` |
| Any client logic or state change that needs a test first | `test-driven-development` |
| A bug, flaky test or unexpected UI behaviour | `systematic-debugging` |
| Before claiming work complete or merging | `verification-before-completion`, `code-review-and-quality` |
| Session handling, input rendering or dependency risk | `security-and-hardening` |
| A new visual direction rather than an existing screen | `frontend-design` |

Do not load every skill for one change. When none fits, follow the DPP screen contract and the SDF work item; do not invent product behaviour.

## Context loading strategy

1. Read this file.
2. For feature work, read [`src/AGENTS.md`](src/AGENTS.md) and then only the affected feature.
3. Read the DPP screen section and the API endpoints involved.
4. Reuse the existing shared components and adapters before adding new ones.
5. Run the narrowest test first, then the full build and journey suite.

Do not read every feature or the whole stylesheet for a single screen change.
