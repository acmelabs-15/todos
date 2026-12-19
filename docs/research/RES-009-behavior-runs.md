---
id: RES-009
status: resolved
outcome: answered
kind: research
from: SPEC-001#30
date: 2026-12-19
---
# RES-009: Does an agent do what the skill says

## Question

Does an agent that has only this skill do the right thing in each behavior case, with the skill as it is now?

## Answer

Yes. All 36 expectations of the six cases hold.

## Findings

- Each case ran once on Claude Opus 5.5 (`claude-opus-5-5`), with an agent that started fresh and was given only the skill, the case's files and its prompt. Source: the files that each run left (ops, reply, opened files), and `evals/cases/todos.json`, checked 2026-12-19.
- Cases 2, 4 and 6, which write a change, ran on ba73774, after the independent audit changed the wording of that step. By its own account each agent read `references/list-format.md` before it wrote. Source: the files that each run left (ops, reply, opened files), and `evals/cases/todos.json`, checked 2026-12-19.
- Cases 1, 3 and 5 ran on 3729b02, before the audit. What it changed and they use is small: the sentence about `by` in a new list, and what each exit code means. Source: the files that each run left (ops, reply, opened files), and `evals/cases/todos.json`, checked 2026-12-19.
- One run for each case shows that the skill can be followed. It does not show how often an agent goes wrong. Source: the files that each run left (ops, reply, opened files), and `evals/cases/todos.json`, checked 2026-12-19.
- The catalog's own runner was not used, because it starts `claude -p`, which has no account in the workspace where this ran. Source: `bun run check:skill --behavioral`, checked 2026-12-19.

## Follow-ups

- None.

## Next action

None.
