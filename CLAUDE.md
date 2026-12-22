# Claude Training Instructions

You are working inside a SEng AI training devcontainer.

## Purpose

HelpDesk Lite is a small support-ticket service. The product will be developed iteratively through well-defined user stories in docs/user-stories.md and the objective is to achieve a minimal viable product with acceptable, comprehensive testing implemented.

## Boundaries

- Work only inside this repository.
- Do not ask for or use production secrets.
- Do not process PII or sensitive client data.
- Do not attempt to access files outside the workspace.
- Do not mount or request access to host folders such as home directories, SSH keys, cloud credentials, or personal files.

## Rules

1. **Plan before coding.** Explain the intended change and wait for approval before editing.
2. **Tests before code.** Write a failing test first, run it and see it fail for the right reason, then write the code that makes it pass.
3. **No new dependencies without asking.** This includes dev dependencies and GitHub Actions.
4. **Never weaken a test or check.** Do not delete, skip, loosen or disable tests, assertions, lint rules, type checks, Prettier rules or CI steps to make something pass. Fix the code, or stop and ask.

## Expected workflow

1. Inspect the repository structure.
2. Explain the intended change before editing.
3. Make the smallest useful change.
4. Run the relevant build or test command.
5. Summarise what changed and what was tested.

### Branch strategy

1. Feature branches always base off `main`.
2. Feature branches are named `feature/US-XX-short-name`, where XX is the story number (e.g. `feature/US-01-raise-ticket`). Use `US-00` for project setup work.
3. Bugs found in production code must be fixed in a branch prefixed with `hotfix/`.

## Stack

Node 22, TypeScript (strict, CommonJS output via `module: nodenext`), Express 5, Jest + ts-jest + Supertest, ESLint (typescript-eslint `recommendedTypeChecked`) and Prettier.

- `src/app.ts` creates and exports the Express app (no `listen`), so tests can use it directly.
- `src/server.ts` starts the app on `PORT` (default 3000).
- Tests live in `tests/` and are type-checked but not included in the build.

## Commands

```bash
npm ci               # install exact versions from package-lock.json
npm run dev          # run src/server.ts with tsx in watch mode
npm test             # run Jest
npm run lint         # ESLint (type-aware)
npm run format       # Prettier, write changes
npm run format:check # Prettier, check only (CI)
npm run build        # compile src/ to dist/ with tsc
npm start            # run the compiled server from dist/
```

CI (`.github/workflows/ci.yml`) runs `npm ci`, `format:check`, `lint`, `test` and `build` on every pull request and on pushes to `main`. All must pass before merging.
