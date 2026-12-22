# ADR 002: SQLite with better-sqlite3, migrations, app-set timestamps and no deletes

- **Status:** Accepted
- **Date:** 2026-12-22
- **Story / area:** US-10, data model

## Context
US-10 needs data to survive a restart, schema changes applied by a repeatable process, and a health check that returns `503` when the data store is unreachable. The MVP must run from a clean clone with no extra services.

## Decision
- **Store:** SQLite, in a single `.db` file (already ignored by git) whose path comes from configuration. Tests use a fresh temporary file per test file, never `:memory:`, so the restart test is real.
- **Driver:** `better-sqlite3` and `@types/better-sqlite3`, approved but installed only when US-10 starts. It is synchronous, so a request's read-check-write can't interleave with another request's. Multi-step changes, such as assigning and moving to `in_progress`, still run in one transaction.
- **Migrations:** numbered SQL files applied in order at startup and recorded in a `schema_migrations` table. Foreign keys are switched on for every connection.
- **Timestamps:** set by the app from an injectable clock as UTC ISO 8601 with milliseconds, and stored as text. The database never sets them.
- **Health:** "reachable" means `SELECT 1` succeeds on the live connection. The app receives its database handle, so a test can pass a closed one and expect `503`.
- **No deletes:** no delete endpoints for tickets or agents. Foreign keys use `ON DELETE RESTRICT`.

## Alternatives considered
- **PostgreSQL:** needs a separate server for development and CI, which is more than the MVP needs.
- **`node:sqlite` (built in):** no new dependency, but it is still experimental in Node 22 and prints a warning.
- **In-memory store:** fails US-10.
- **Database-set timestamps:** `CURRENT_TIMESTAMP` has no milliseconds or `Z`, and can't be controlled in tests.

## Consequences
- No database server to run; CI needs nothing extra. `better-sqlite3` is a native module, so installs need a matching prebuilt binary or a build toolchain.
- One writer at a time. Fine for a small team; revisit with ten times the users.
- Agents who leave stay assignable, and a mistyped agent email can't be fixed. An `active` flag or agent editing is future backlog work.
- Tests can't clean up through the API, so each test file builds its own database.

## AI involvement
Claude suggested the injectable database handle for the `503` test, the injectable clock and `ON DELETE RESTRICT`.
