# ADR 004: Ticket workflow – closing, automatic in_progress, unassigning and where the rules live

- **Status:** Accepted
- **Date:** 2026-12-22
- **Story / area:** US-05, US-07, US-08, US-09

## Context
Status rules appear in several stories: update (US-05), assign (US-07), status changes (US-08) and close (US-09). US-07 asks for the automatic move to `in_progress` to be recorded. Closing needs a resolution, which a plain status change doesn't carry.

## Decision
- **One module** owns the transition table (`open → in_progress`, `in_progress → open | resolved`, `resolved → closed`) and every state guard: assignee needed for `in_progress`, closed tickets can't be updated or assigned, `closed` only through `/close`. Endpoints call it and never compare statuses themselves.
- **Closing** happens only through `POST /tickets/{id}/close` with a resolution, from `resolved`. `PUT /status` never accepts `closed`: from `resolved` it returns `409 USE_CLOSE_ENDPOINT`, naming `closed` as the allowed next status and pointing to `/close`. Any rejected `PUT /status` on a `resolved` ticket points to `/close`. Setting the current status again returns `409`.
- **Automatic `in_progress`:** assigning an agent to an `open` ticket moves it to `in_progress` in the same transaction, using the same module.
- **No-op assignment:** reassigning the current agent returns `200` and leaves `updatedAt` alone, unless the ticket is `open`, in which case it moves to `in_progress` and `updatedAt` changes. Unassigning an unassigned ticket is also a no-op.
- **Unassigning** leaves the status unchanged, even `in_progress`. "Needs an assignee" is checked only when entering `in_progress`; it is not a rule that always holds. `in_progress → open` keeps the assignee.

## Alternatives considered
- **`PUT /status` with `closed` plus a resolution:** two ways to close, and a status body with a field that only applies to one value.
- **Unassigning moves `in_progress` back to `open`:** keeps the invariant, but contradicts US-07's "leaves its status unchanged".
- **Rules in each handler:** quick to start, but US-05, 07, 08, 09 and later 12 and 13 would each repeat the checks and drift.
- **Same status returns `200`:** idempotent, but US-08 says any other transition is `409`.

## Consequences
- One place to read and test every transition: each allowed one and at least three disallowed ones (US-08).
- A `resolved` ticket can only be closed. If the fix fails, it must be closed and reopened (US-13).
- Unowned `in_progress` tickets can exist. `GET /tickets?status=in_progress&assigneeId=none` finds them.
- Repeating the same `PUT /status` gives `409` the second time, so clients shouldn't blindly retry it.

## AI involvement
Claude pointed out that `/close`-only leaves `resolved` with no allowed `PUT /status` target, and that unassigning breaks the assignee rule. A second Claude review suggested the USE_CLOSE_ENDPOINT name and the no-op rules, and I approved them.
