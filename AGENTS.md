# Working on todo

This repository holds one agent skill, `todo`. It keeps a to-do list as two linked claude.ai artifacts: a doc for agents, which is the source of truth, and an interactive page for people.

This is a [brain](https://github.com/acmelabs-15/brain) project. `.claude/settings.json` turns the plugin on. Start with `brain:using-brain`, then read `docs/agents/workspace.md` and `docs/agents/capabilities.md`.

## Where things live

| What | Where |
|---|---|
| The skill that people install | `skills/todo/` |
| The tests of a file | `__tests__/` beside it, under the same name with `.test.ts` |
| The page with sample to-dos | `scripts/preview/` |
| Trigger and behavior evals | `evals/cases/todo.json`, `evals/fixtures/` |
| The spec, plan and tasks | `specs/SPEC-001-todo-skill/` |
| Decisions and research | `docs/decisions/`, `docs/research/` |
| The words this project uses | `GLOSSARY.md` |

## Commands

```
bun install
bun test             # the scripts and the page's rules
bun run preview      # the page with sample to-dos, at http://localhost:4173
bun run check:skill  # the agent-skills structure and trigger checks
bun run typecheck    # TypeScript
bun run check        # the tests, the skill checks and the types
```

## Rules

- When the work changes direction, change the spec first, then the code. Everything that describes a change goes in the same commit: the spec, the plan and its tasks, research, decisions, `GLOSSARY.md`, `README.md` and this file (DEC-010).
- A test stands in `__tests__/` beside the file it tests, under the same name: `read-doc.ts` has `__tests__/read-doc.test.ts` (DEC-009).
- Record each decision when it is made, with `brain new-doc DEC`. A task is resolved only after its review (`brain:code-review-and-quality`).
- The skill follows the [skill anatomy](https://github.com/addyosmani/agent-skills/blob/main/docs/skill-anatomy.md) and [eval format](https://github.com/addyosmani/agent-skills/blob/main/evals/README.md) of addyosmani/agent-skills.
- Everything is written for Bun: TypeScript, Bun's own APIs, `bun:test`. No Node scripts and no shell scripts (DEC-004).
- This repository is public. Samples, fixtures and tests use invented to-dos only.
- `skills/todo/` runs without this repository's tools: its scripts need Bun and nothing else.
- The page uses `@acmelabs/design-system-browser` at one exact version. Load its skills (`docs/agents/capabilities.md` names them), and read a component's contract and a matching recipe through its MCP before using it.
