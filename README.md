# PeopleOS — Frontend

React frontend for the PeopleOS R1 demo. This repository is intentionally near-empty until **WI-017**, the first work item that writes UI code (ADR-0006, SDF Implementation Plan). Until then it holds only this README and `.gitignore`, so that
repository, CI and dependency decisions are not invented ahead of the API they consume.

## Contract

The backend lives in [`hyousaa/peopleos-be`](https://github.com/hyousaa/peopleos-be). The contract between the two repositories is the versioned HTTP API `/api/v1` in the PeopleOS DPP; the API specification stays the source of truth. Planning and delivery documents live in [`peopleos-dpp`](https://github.com/hyousaa/peopleos-dpp) and [`peopleos-sdf`](https://github.com/hyousaa/peopleos-sdf) and are never copied here.

## Planned stack

React 18, TypeScript 5, Vite, TanStack Query, per-feature `domain/usecase/port/adapter` with inward dependencies, enforced in CI once the first code lands.

## Status

No application code, no build, no CI workflow yet. WI-017 is `planned` and starts only after WI-008 and WI-010 are integrated.
