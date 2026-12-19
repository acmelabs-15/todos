---
spec: SPEC-001
---
# SPEC-001 todo: The todo skill

One block per row of `plan.md`, under the row's number. The row in `plan.md` holds the status and the rows that block it.

## Task 01: Prove the sync with a throwaway pair

**Description:** A throwaway doc, page and sync task in Peter's account show whether a tick can reach the doc with nobody there.

**Acceptance criteria:**
- [x] A run with no person present applies a tick to the doc, adds a History row and deletes the tick
- [x] The page starts that run after the viewer allows it

**Verification:**
- [x] Read the doc and the page's database after the run; both show the change
- [x] RES-001 is resolved

**Files likely touched:**
- `docs/research/RES-001-background-sync-run.md`

**Scope:** S

## Task 02: Check a list and work out its state

**Description:** One script reads a list as JSON. It reports what breaks the format, and works out each to-do's status, next step and blockers.

**Acceptance criteria:**
- [x] Names a reused ID, a value outside the format, an unknown blocker and a blocker cycle
- [x] Gives each to-do its status, next step and open blockers

**Verification:**
- [x] `bun test` passes, and each test failed first
- [x] The script runs with Bun from a copy outside this repository

**Files likely touched:**
- `skills/todo/scripts/todo-rules.ts`
- `skills/todo/scripts/list-problems.ts`
- `skills/todo/scripts/todo-list.ts`
- `skills/todo/scripts/list.ts`
- `tests/rules.test.ts`

**Scope:** M

## Task 03: Create a list's doc

**Description:** The doc template, the script that fills it from a checked list, and the script that reads a list back out of an exported doc.

**Acceptance criteria:**
- [x] Keeps the sections, the 12 columns and the rules the spec names
- [x] Carries the agent notice, the page's link and the sync task's ID at the top
- [x] Reads a list back out of a doc that Claude Docs exported, including a doc made before this skill

**Verification:**
- [x] `bun test tests/doc.test.ts tests/read-doc.test.ts` passes
- [x] A real doc made from the template reads back with the same to-dos

**Files likely touched:**
- `skills/todo/assets/doc-template.md`
- `skills/todo/scripts/build-doc.ts`
- `skills/todo/scripts/read-doc.ts`
- `skills/todo/scripts/doc-tables.ts`
- `tests/doc.test.ts`

**Scope:** M

## Task 04: Show a list on the page

**Description:** The page template: header, categories, filters, to-dos with steps and blockers, and History, drawn from the page's database.

**Acceptance criteria:**
- [ ] The header stays in view while scrolling
- [ ] Loading, empty and failed states each say what is happening
- [ ] Carries the agent notice and the doc's link in its HTML

**Verification:**
- [ ] Browser check at 360, 768 and 1440 px, light and dark, keyboard only, with a clean console

**Files likely touched:**
- `skills/todo/assets/page-template.html`
- `skills/todo/references/page-data.md`
- `skills/todo/scripts/build-page.ts`
- `tests/page.test.ts`

**Scope:** M

## Task 05: Tick on the page and sync to the doc

**Description:** Ticks, the sync states and the sync task's prompt join the two artifacts.

**Acceptance criteria:**
- [ ] A tick shows at once, is saved, and starts one sync run after 20 seconds
- [ ] A tick made during a run is kept and synced by the next run
- [ ] A failed or missing sync task leaves the ticks saved and says so

**Verification:**
- [ ] `bun test tests/sync.test.ts` passes
- [ ] A tick in a real browser appears in the real doc with its History row

**Files likely touched:**
- `skills/todo/assets/page-template.html`
- `skills/todo/references/sync.md`
- `skills/todo/scripts/build-sync-task.ts`
- `tests/sync.test.ts`

**Scope:** M

## Checkpoint 06: The doc and page work as a pair
- [ ] `bun test` passes
- [ ] A tick goes from the page to the doc and back with no reload
- [ ] Peter has used the page and approves its look and behavior

## Task 07: Write the skill

**Description:** `SKILL.md` carries the workflow: create a list, change it, sync it, and give an existing doc a page.

**Acceptance criteria:**
- [ ] Has the agent-skills sections, under 500 lines, with references one level deep
- [ ] Each step ends in a condition that can be checked

**Verification:**
- [ ] `bun run check:skill` reports no structure error

**Files likely touched:**
- `skills/todo/SKILL.md`

**Scope:** S

## Task 08: Evals for triggers and behavior

**Description:** The case file and fixtures in the agent-skills format, and a script that runs its checks on this repository.

**Acceptance criteria:**
- [ ] At least 3 positive prompts, 2 negative prompts and 1 execution eval with a fixture
- [ ] The skill ranks first for its signature prompts among the agent-skills catalog

**Verification:**
- [ ] `bun run check` passes

**Files likely touched:**
- `evals/cases/todo.json`
- `evals/fixtures/todo/request.md`
- `scripts/check-skill.ts`

**Scope:** M

## Task 09: Install from the repository's link

**Description:** Manifests and a README that an agent can follow to install the skill in Claude Code and in the Claude app.

**Acceptance criteria:**
- [ ] An agent given only the link finds the steps for its host
- [ ] The skill runs from an installed copy, without this repository's tools

**Verification:**
- [ ] Install in Claude Code from a clean copy, then list the skill

**Files likely touched:**
- `.claude-plugin/plugin.json`
- `.claude-plugin/marketplace.json`
- `README.md`
- `CHANGELOG.md`

**Scope:** M

## Checkpoint 10: The skill installs and triggers
- [ ] `bun run check` passes
- [ ] A clean install lists the `todo` skill

## Task 11: Compare runs with and without the skill

**Description:** skill-creator's test runs, graded and shown in its viewer for Peter to review.

**Acceptance criteria:**
- [ ] Each test prompt runs once with the skill and once without it
- [ ] Peter's feedback is applied or answered

**Verification:**
- [ ] The benchmark shows the expectations met by each side

**Files likely touched:**
- `skills/todo/SKILL.md`
- `evals/README.md`

**Scope:** S

## Task 12: Review and release

**Description:** The five-axis review, the private-data check, the public repository and the packaged skill.

**Acceptance criteria:**
- [ ] No required or critical finding is open
- [ ] No real to-do, account or address is in the history

**Verification:**
- [ ] `bun run check` passes on the pushed commit
- [ ] An install from the public link works

**Files likely touched:**
- `README.md`
- `CHANGELOG.md`

**Scope:** S
