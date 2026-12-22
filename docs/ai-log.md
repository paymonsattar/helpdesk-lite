# AI log

Record how you used your AI tool throughout the course. This log feeds your final presentation and is how the panel sees **judgement, not blind acceptance**.

Log the moments that matter, not every prompt: plans you changed, output you rejected, mistakes you caught, prompts or context changes that worked well. A few entries a day is plenty.

**Never paste client code, data or credentials here.**

---

## Template

```markdown
## YYYY-MM-DD · <story or topic, e.g. US-08 status workflow>
**Asked:**    <what you asked the agent to do, in a sentence>
**Got:**      <what it produced or proposed>
**Decision:** kept / changed / rejected, and why
**Lesson:**   <what you'd do differently, or what you added to your context file>
```

## Example

## 2027-01-12 · US-08 status workflow
**Asked:**    a plan for status transitions, based on the story's acceptance criteria
**Got:**      a plan that allowed `open → closed` directly
**Decision:** rejected. I wrote a failing test for that transition first, then asked again with the workflow diagram from `docs/data-model.md`
**Lesson:**   point the agent at the diagram, not just the story. Added to `CLAUDE.md`.

---

## Entries

<!-- Add your entries below, newest at the bottom. -->

## 2026-12-22 · US-00 project setup
**Asked:**    for a plan to set up Node, TypeScript, Express and Jest
**Got:**      a plan that used the branch name `chore/project-setup`, and pointed out that the docs disagreed on branch naming
**Decision:** changed. I kept `feature/US-00-project-setup` so every branch follows one format
**Lesson:**   conflicting docs make the agent guess, so I had it correct the branch naming line in `docs/user-stories.md` and clarify `CLAUDE.md`