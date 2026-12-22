# ADR 001: Node 22, TypeScript, Express 5 and Jest

- **Status:** Accepted
- **Date:** 2026-12-22
- **Story / area:** US-00, whole project

## Context
HelpDesk Lite can be built in any stack. It is a small, API-first service that has to be tested and running in CI, so the stack needs to support HTTP-level tests and be quick to work in from day one.

## Decision
Use Node 22 and TypeScript (strict, CommonJS output), Express 5 for HTTP, and Jest with ts-jest and Supertest for tests, because I am comfortable with this stack. Node 22 matches the course dev container.

`src/app.ts` builds and exports the app without listening, so Supertest can test it directly; `src/server.ts` starts it.

## Alternatives considered
- **Another language or framework:** not chosen; familiarity with this stack was the deciding factor.
- **Express 4:** Express 5 passes errors from async handlers to the error middleware without wrappers, which keeps the single error handler (ADR 003) simple.

## Consequences
- I can concentrate on design and testing rather than on the tools.
- Express does no request validation of its own, so input checking (ADR 003) must be written and tested by us, or added later as a dependency after asking.
- TypeScript types and the OpenAPI contract can drift apart. Tests against the contract's examples, and reviewing both together, are the guard.

## AI involvement
The choice and the reason are mine. Claude drafted the ADR text.
