# Working on todo

This repository holds one agent skill, `todo`. It keeps a to-do list as two linked claude.ai artifacts: a doc for agents, which is the source of truth, and an interactive page for people.

This is a [brain](https://github.com/acmelabs-15/brain) project. `.claude/settings.json` turns the plugin on. Start with `brain:using-brain`, then read `docs/agents/workspace.md` and `docs/agents/capabilities.md`.

## Where things live

| What | Where |
|---|---|
| The skill that people install | `skills/todo/` |
| Trigger and behavior evals | `evals/cases/todo.json`, `evals/fixtures/` |
| The spec, plan and tasks | `specs/SPEC-001-todo-skill/` |
| Decisions and research | `docs/decisions/`, `docs/research/` |
| The words this project uses | `GLOSSARY.md` |

## Commands

```
bun install
bun test             # the scripts and the page's rules
bun run check:skill  # the agent-skills structure and trigger checks
bun run typecheck    # TypeScript
bun run check        # all three
```

## Rules

- The skill follows the [skill anatomy](https://github.com/addyosmani/agent-skills/blob/main/docs/skill-anatomy.md) and [eval format](https://github.com/addyosmani/agent-skills/blob/main/evals/README.md) of addyosmani/agent-skills.
- Everything is written for Bun: TypeScript, Bun's own APIs, `bun:test`. No Node scripts and no shell scripts (DEC-004).
- This repository is public. Samples, fixtures and tests use invented to-dos only.
- `skills/todo/` runs without this repository's tools: its scripts need Bun and nothing else.
- The page uses `@acmelabs/design-system-browser` at one exact version. Read a component's contract through the design system MCP before using it.
