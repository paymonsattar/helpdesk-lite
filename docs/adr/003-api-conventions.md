# ADR 003: API conventions – IDs, errors, order of checks and strict input

- **Status:** Accepted
- **Date:** 2026-12-22
- **Story / area:** US-02, US-04, US-07, US-11, all endpoints

## Context
US-02 asks for a recorded choice on badly formed IDs. US-11 asks for one error shape everywhere. Several stories can fail in more than one way at once, and silently ignored input hides client bugs.

## Decision
- **IDs** are positive integers: plain digits, no leading zeros, at most 9007199254740991. In the **path**, a badly formed ID returns `400`, an unknown one `404`. In a **body** (`agentId`), the wrong type returns `400`, an unknown agent `422`. In the **`assigneeId` filter**, `none` or a valid ID is accepted, anything else is `400`, and an unknown agent returns an empty list.
- **Error shape:** `{ "error": { "code", "message", "details": [{ "field", "reason", "allowed"? }] } }` for every 4xx and 5xx, including `503` from `/health`, unknown routes and unsupported methods (`404`, no `405`). The exception is `OPTIONS`, which keeps Express's default response (`200` with an `Allow` header) so browsers can make cross-origin preflight requests if a frontend is added. `allowed` lists enum values or allowed next statuses. `500` messages are generic; details are logged only.
- **Codes** (fixed for this version; new codes may be added later, so clients treat unknown codes as generic): `VALIDATION_FAILED`, `INVALID_JSON` (400) · `NOT_FOUND` (404) · `INVALID_STATUS_TRANSITION`, `USE_CLOSE_ENDPOINT`, `ASSIGNEE_REQUIRED`, `TICKET_CLOSED`, `DUPLICATE_EMAIL` (409) · `PAYLOAD_TOO_LARGE` (413) · `AGENT_NOT_FOUND` (422) · `INTERNAL_ERROR` (500) · `SERVICE_UNAVAILABLE` (503).
- **Order of checks:** `400` (path, query, body) → `404` (ticket) → `422` (agent) → `409` (state). The first failing stage wins; within `400`, every failing field is reported.
- **Strict input:** bodies must be a JSON object sent as `application/json` (otherwise `400 VALIDATION_FAILED`). Unknown and read-only fields, unknown query parameters and repeated query parameters return `400`. `null` is rejected except for `agentId`. Strings are trimmed; emails are lowercased. Bodies over 100 KB return `413`.

## Alternatives considered
- **`404` for badly formed IDs:** allowed by US-02, but hides client bugs behind "not found".
- **UUIDs:** not guessable, but nothing in the MVP needs that, and integers are easier to read and test. US-17 must not rely on IDs being hard to guess.
- **Ignoring unknown fields:** a `PATCH` with `status` would return `200` and change nothing.
- **`405` for unsupported methods:** more precise, but adds a code and an `Allow` header for little benefit.

## Consequences
- Every endpoint shares one validator and one error handler, and tests can assert exact codes.
- Clients adding a field the server doesn't know yet get `400`, so new optional fields need a coordinated release.
- Express's built-in body-parser errors must be overridden to keep the error shape. Its automatic `OPTIONS` handling is left alone; a test should pin it so the `404` handler doesn't swallow it. Express's default doesn't send CORS headers, so a cross-origin frontend will still need CORS configured.

## AI involvement
Claude flagged that "unknown returns 404" clashed with US-07's `422`, that `/health`'s `503` must use the error shape, and that US-04 needs the `allowed` list.
