# Working on todos

This repository holds one agent skill, `todos`. It keeps a to-do list as one interactive claude.ai page. The to-dos stand in the page's own database, where the person and any agent change them.

This is a [brain](https://github.com/acmelabs-15/brain) project. `.claude/settings.json` turns the plugin and its statusline on (DEC-063), and the `marketplace@acmelabs` plugin, whose `publishing-plugins` skill holds the rules for a plugin repository of the ACMElabs marketplace (DEC-069). Install it once with `claude plugin install marketplace@acmelabs --scope project`. Start with `brain:using-brain`, then read `docs/agents/workspace.md` and `docs/agents/capabilities.md`.

## Where things live

| What | Where |
|---|---|
| The skill that people install | `plugin/skills/todos/` |
| The tests of a file | `__tests__/` beside it, under the same name with `.test.ts` |
| The page with sample to-dos | `scripts/preview/` |
| Sample lists and the evals | `evals/` |
| The plugin, which is all that people install, with its manifest | `plugin/` |
| How a version goes out | `.changeset/README.md`, `.github/workflows/` |
| The checks, and what makes a version and its notes | `scripts/` |
| The spec, plan and tasks | `specs/SPEC-001-todos-skill/` |
| Decisions and research | `docs/decisions/`, `docs/research/` |
| The words this project uses | `GLOSSARY.md` |

## Commands

```
bun install
bun test             # the scripts and the page's rules
bun run test         # bun test, and the checks of the records, the skill and the versions
bun run preview      # the page with sample to-dos, at http://localhost:4173
bun run vendor       # puts the packages that the page uses into the skill
bun run check:records  # finds records that have fallen behind the code
bun run check:skill  # the structure and trigger checks of addyosmani/agent-skills
bun lint             # the rules of the ACMElabs repositories (DEC-031)
bun fmt              # writes the format; bun fmt --check only looks
bun run check        # the types, lint, format, the tests, the records, the skill and the versions
bun run validate     # Claude Code's own check of the plugin, which needs `claude`
bun run changeset    # notes a change for the next release
```

## Rules

- When the work changes direction, change the spec first, then the code. Everything that describes a change goes in the same commit: the spec, the plan and its tasks, research, decisions, `GLOSSARY.md`, `README.md` and this file (DEC-010). Run `bun run check` before each commit; it names a record that was left behind, but not one whose words are out of date, so read those too.
- What you found out by trying it, such as how a page's database or the design system behaves, goes into a research record (`brain new-doc RES <slug>`), and the decision that rests on it names it under `evidence`.
- A test stands in `__tests__/` beside the file it tests, under the same name: `fill-list.ts` has `__tests__/fill-list.test.ts` (DEC-009).
- Record each decision when it is made, with `brain new-doc DEC <slug>`. A task is resolved only after its review (`brain:code-review-and-quality`).
- The skill follows the [skill anatomy](https://github.com/addyosmani/agent-skills/blob/main/docs/skill-anatomy.md) and [eval format](https://github.com/addyosmani/agent-skills/blob/main/evals/README.md) of addyosmani/agent-skills. It is also written like the 26 skills there: `skill-style.test.ts` holds what they have in common and their checks don't look at.
- Everything is written for Bun: TypeScript, Bun's own APIs, `bun:test`, and its own type check, linter and formatter. No Node scripts and no shell scripts (DEC-004).
- `main` only takes pull requests, each merged as one commit once the organization's shared checks pass (DEC-061). They run the `test` script of `package.json`, so a check that only this repository needs goes in there.
- A change that people notice gets a changeset in the same pull request (DEC-030). Never write a version by hand: `package.json` holds it, and `version:sync` copies it into the plugin's manifest.
- People install `plugin/` from the ACMElabs marketplace, and nothing else: this repository has no marketplace of its own (DEC-068). To try a branch before a release, run `claude --plugin-dir plugin/`. Keep `package.json`, the lockfile and everything else for contributors out of it: Claude Code installs the packages of a plugin that has both, also the ones for development (DEC-030).
- This repository is public. Samples, fixtures and tests use invented to-dos only.
- What an agent reads stands in `SKILL.md`, or in `plugin/skills/todos/references/` when only some runs need it. `plugin/skills/todos/assets/` holds the page (DEC-029).
- `plugin/skills/todos/` runs without this repository's tools: its scripts need Bun and nothing else.
- The page uses `@acmelabs/design-system-browser` at one exact version. Load its skills (`docs/agents/capabilities.md` names them), and read a component's contract and a matching recipe through its MCP before using it. A new component also goes into the list in `plugin/skills/todos/scripts/build-page.ts`, or the page never loads it.
- Headings are `acme-heading` and paragraphs `acme-text`. Their size comes from a type style class such as `text-heading-16`, because the `size` attribute leaves the line height as it was. Space between the parts of a stack is its `gap`, not a margin.
- To match a component's color, use the token that the component uses, such as `--accent` for the solid button, and not the palette's blue: the palette looks different on a screen with more colors (RES-004). A test browser doesn't show that.
- Parts with even spacing stand in `acme-v-stack` or `acme-h-stack`. Keep plain CSS where a list needs `ol` or `ul`, and in the header and the toolbar, which have to hold their place before the components load.
- How a list stands in the database is in `plugin/skills/todos/scripts/documents.ts`, for the scripts and the page alike, and in words in `plugin/skills/todos/references/list-format.md`. Change both. Tests read the examples in those words.
- Every action is one write for each to-do that it changes, with its History entry in it (DEC-033). A test checks the entry of each kind of change, so add one for a new kind.
- Whoever makes a change also backs it up, the page its own and the script Claude's (DEC-057). Nobody puts a History entry or a backup together by hand while there is a script for it (DEC-059).
