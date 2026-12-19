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

Yes. All 40 expectations of the seven cases hold, after one of them got better words.

## Findings

- Each case ran once on Claude Opus 5.5 (`claude-opus-5-5`), with an agent that started fresh and was given only the skill, the case's files and its prompt. All seven ran on a05047e, which has the rules about one open blocker (DEC-028) and about single steps (DEC-024). The runs were agents in a claude.ai session, so there is no version of Claude Code to name. Source: the files that each run left (ops, reply, opened files), and `evals/cases/todos.json`, checked 2026-12-19.
- A review then made the steps for a blocked to-do clearer, so cases 6 and 7 ran once more with those words, and held again. Source: the files that each run left (ops, reply, opened files), and `evals/cases/todos.json`, checked 2026-12-19.
- Each agent read `references/list-format.md` by itself, also when it wrote nothing. Source: the files that each run left (ops, reply, opened files), and `evals/cases/todos.json`, checked 2026-12-19.
- Case 3 asked that the lawn is not recommended, because the gate blocks it. The answer put the gate first and the lawn after it, for the time that is left. That is right, so the expectation now says what is wrong: to name the lawn for anything but after the gate. Source: the files that each run left (ops, reply, opened files), and `evals/cases/todos.json`, checked 2026-12-19.
- Two lines asked for short replies, "in a sentence or two" and "keep it short". The runs before had them, and these didn't. The replies to the same six cases are as long as before, 176 words on average against 175, so the lines stay out. Source: the reply of each run, counted with `wc -w`, checked 2026-12-19.
- One run for each case shows that the skill can be followed. It does not show how often an agent goes wrong. Source: the files that each run left (ops, reply, opened files), and `evals/cases/todos.json`, checked 2026-12-19.
- The catalog's own runner was not used, because it starts `claude -p`, which has no account in the workspace where this ran. Source: `bun run check:skill --behavioral`, checked 2026-12-19.

## Follow-ups

- None.

## Next action

None.
