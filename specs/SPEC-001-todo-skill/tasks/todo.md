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

**Description:** One script reads a list, as JSON or as an exported doc. `check` reports what breaks the format. `status` prints each to-do's status, next step and blockers, in the order to do them.

**Acceptance criteria:**
- [x] Names a reused ID, a value outside the format, an unknown blocker and a blocker cycle
- [x] Gives each to-do its status, next step and open blockers, also one without steps
- [x] Counts an external blocker as a blocker, with or without a link
- [x] A list with missing or wrong parts gets problems, never a crash

**Verification:**
- [x] `bun test` passes, and each test failed first
- [x] The script runs with Bun from a copy outside this repository

**Files likely touched:**
- `plugin/skills/todo/scripts/todo-rules.ts`
- `plugin/skills/todo/scripts/list-problems.ts`
- `plugin/skills/todo/scripts/todo-list.ts`
- `plugin/skills/todo/scripts/fill-list.ts`

**Scope:** M

## Task 03: Create a list's doc

**Description:** The doc template, the script that fills it from a checked list, and the script that reads a list back out of an exported doc.

**Acceptance criteria:**
- [x] Holds facts only, with each to-do in one section
- [x] Holds details of any length as a quote, and reads them back with their paragraphs, lists and links (RES-003)
- [x] Carries the agent notice, the page's link, the sync task's ID, and the list's categories and tags at the top, and no rules (DEC-029)
- [x] Reads a list back out of a doc that Claude Docs exported, and names a line it cannot read

**Verification:**
- [x] `bun test doc` passes
- [x] A real doc made from the template reads back with the same to-dos

**Files likely touched:**
- `plugin/skills/todo/assets/doc-template.md`
- `plugin/skills/todo/scripts/build-doc.ts`
- `plugin/skills/todo/scripts/read-doc.ts`
- `plugin/skills/todo/scripts/doc-format.ts`

**Scope:** M

## Task 04: Show a list on the page

**Description:** The page template: header, categories, filters and the to-dos as cards in the order to do them, drawn from the page's database.

**Acceptance criteria:**
- [x] The header stays in view while scrolling, and so do the search and the views
- [x] Light, dark or system can be chosen in the header, also on a phone
- [x] A blocker stands before what it blocks, and is as urgent as what it holds up
- [x] A card with several steps opens to show them all
- [x] The same arrows complete a step and go back one on a closed card, an open one and in the detail view
- [x] The badges of the status and the priority open menus that change them, and only a valid status can be picked
- [x] A list of 100 to-dos opens without hanging
- [x] A blocked card says so with its badge, and a blocked step names its blocker in the detail view
- [x] An external blocker stands among the others with a badge, and opens its link in a new window
- [x] The recent History opens from the header, also on a phone, and the footer stands at the bottom under a short list
- [x] Skeletons hold the list's shape while it loads; empty and failed states say what is happening

**Verification:**
- [x] `bun test todo-rules arrange steps sections build-page` passes
- [x] Browser check at 360, 768 and 1440 px, light and dark, keyboard only, with a clean console

**Files likely touched:**
- `plugin/skills/todo/assets/page/page.html`
- `plugin/skills/todo/assets/page/page.css`
- `plugin/skills/todo/assets/page/page.ts`
- `plugin/skills/todo/assets/page/documents.ts`
- `plugin/skills/todo/assets/page/card.ts`
- `plugin/skills/todo/assets/page/steps.ts`
- `plugin/skills/todo/assets/page/moves.ts`
- `plugin/skills/todo/assets/page/badge-menus.ts`
- `plugin/skills/todo/assets/page/sections.ts`
- `plugin/skills/todo/assets/page/facts.ts`
- `plugin/skills/todo/assets/page/history.ts`
- `plugin/skills/todo/assets/page/marks.ts`
- `plugin/skills/todo/scripts/build-page.ts`

**Scope:** M

## Task 05: Tick on the page and sync to the doc

**Description:** Ticks, the sync states and the sync task's prompt join the two artifacts.

**Acceptance criteria:**
- [x] A change shows at once with a spinner until it is saved, and starts one sync run after 20 seconds
- [x] Opening a to-do again asks for the step and for what else starts over, and leaves a review for the run
- [x] The run suggests what to check, and the page shows it until it is dismissed
- [x] A change made during a run is kept and synced by the next run
- [x] A failed or missing sync task leaves the changes saved and says so
- [x] The header's button opens a panel with the status, the last sync and what is left to sync, and offers a sync only when there is something to do
- [x] Two open pages start one run for one change, and an undo after a failed run still reaches the doc

**Verification:**
- [x] `bun test sync` passes
- [x] A tick in a real browser appears in the real doc with its History row

**Files likely touched:**
- `plugin/skills/todo/assets/page/sync.ts`
- `plugin/skills/todo/assets/page/reopen-dialog.ts`
- `plugin/skills/todo/assets/page/changes.ts`
- `plugin/skills/todo/assets/page/actions.ts`
- `plugin/skills/todo/assets/page/page.ts`
- `plugin/skills/todo/assets/sync-prompt.md`
- `plugin/skills/todo/scripts/build-sync-task.ts`
- `plugin/skills/todo/scripts/todo-list.ts`

**Scope:** M

## Checkpoint 06: The doc and page work as a pair
- [x] `bun test` passes
- [x] A tick goes from the page to the doc and back with no reload
- [x] Peter has used the page and approves its look and behavior

## Task 07: Write the skill

**Description:** `SKILL.md` carries the workflow: create a list, change it, sync it, and build a lost page again.

**Acceptance criteria:**
- [x] Follows every rule of the skill anatomy, read line by line: its sections, under 500 lines, and no file beside `SKILL.md` for less than 100 lines of reference
- [x] Has the shape the other skills of that repository share: the problem first in the Overview, both kinds of "when" as bullets, what it needs before it starts, and steps with their own headings
- [x] Each step ends in a condition that can be checked

**Verification:**
- [x] `bun run check:skill` reports no structure error

**Files likely touched:**
- `plugin/skills/todo/SKILL.md`

**Scope:** S

## Task 08: Evals for triggers and behavior

**Description:** The case file and fixtures in the agent-skills format, and a script that runs its checks on this repository.

**Acceptance criteria:**
- [x] At least 3 positive prompts, 2 negative prompts and 1 execution eval with a fixture
- [x] The skill ranks first for its signature prompts among the agent-skills catalog

**Verification:**
- [x] `bun run check` passes, and runs `bun run check:skill` too

**Files likely touched:**
- `evals/cases/todo.json`
- `evals/fixtures/todo/request.md`
- `evals/fixtures/todo/list.md`
- `scripts/check-skill.ts`

**Scope:** M

## Task 09: Install from the repository's link

**Description:** A manifest, and install steps in the README that an agent can follow in Claude Code and in the Claude app. The README itself exists since Peter asked for it on 2026-12-18.

**Acceptance criteria:**
- [x] An agent given only the link finds the steps for its host
- [x] The skill runs from an installed copy, without this repository's tools

**Verification:**
- [x] Install in Claude Code from a clean copy, then list the skill

**Files likely touched:**
- `plugin/.claude-plugin/plugin.json`
- `.claude-plugin/marketplace.json`
- `README.md`
- `CHANGELOG.md`

**Scope:** M

## Checkpoint 10: The skill installs and triggers
- [x] `bun run check` passes
- [x] A clean install lists the `todo` skill

## Task 11: Compare runs with and without the skill

**Description:** skill-creator's test runs, graded and shown in its viewer for Peter to review.

**Acceptance criteria:**
- [x] Each test prompt runs once with the skill and once without it
- [x] Peter's feedback is applied or answered

**Verification:**
- [x] The benchmark shows the expectations met by each side

**Files likely touched:**
- `plugin/skills/todo/SKILL.md`
- `evals/cases/todo.json`

**Scope:** S

## Task 12: Review and release

**Description:** The five-axis review, the private-data check, the public repository with its releases, and the entry in the ACMElabs marketplace (DEC-030).

**Acceptance criteria:**
- [x] No required or critical finding is open
- [x] No real to-do, account or address is in the history
- [x] The README, AGENTS.md, the spec and the plan say what the code does

**Verification:**
- [x] `bun run check` passes on the pushed commit
- [x] An install from the public link works
- [x] An install from the ACMElabs marketplace works

**Files likely touched:**
- `README.md`
- `CHANGELOG.md`

**Scope:** S

## Task 13: Open a to-do in detail

**Description:** A drawer with everything about one to-do: its facts, its steps as a stepper, its details, its history, what blocks it and what it blocks.

**Acceptance criteria:**
- [x] Each blocker, and each to-do that this one blocks, is a link to its own detail view
- [x] Each detail view has an address, and the browser's Back returns to the one before
- [x] A click on a step in the stepper makes it the active one
- [x] Long details show their start, and open to the rest
- [x] What blocks a to-do, what it blocks and its links stand there as lists
- [x] Its history opens as a timeline, newest first
- [x] Its header, with the status and the priority, stays in view while the detail scrolls

**Verification:**
- [x] `bun test arrange map` passes
- [x] Browser check: follow a chain of three blockers and come back, with the keyboard only

**Files likely touched:**
- `plugin/skills/todo/assets/page/detail-view.ts`
- `plugin/skills/todo/assets/page/details.ts`
- `plugin/skills/todo/assets/page/page.ts`
- `plugin/skills/todo/assets/page/page.css`

**Scope:** M

## Task 14: See the list as a map and sorted

**Description:** The Deps view beside the List view, on a switch above the list, and a menu that sorts the List.

**Acceptance criteria:**
- [x] The map draws an arrow from each blocker to what it blocks, and opens a to-do's detail
- [x] The list sorts by priority, due date or title, and shows every to-do each time
- [x] Sort is only in List, and Filters is not in Deps, where the menu's filters do not count

**Verification:**
- [x] `bun test arrange map` passes
- [x] The map draws in a published page, not only in the preview (RES-002)

**Files likely touched:**
- `plugin/skills/todo/assets/page/map.ts`
- `plugin/skills/todo/assets/page/choice-menu.ts`
- `plugin/skills/todo/assets/page/arrange.ts`
- `plugin/skills/todo/assets/page/page.ts`

**Scope:** M

## Task 15: See the list on a board

**Description:** A fourth view: a column for each status, a lane for each category, and a small card for each to-do.

**Acceptance criteria:**
- [x] Each to-do stands in the cell of its category and status, in the order to do them
- [x] A lane with nothing in it is left out, and the Done column shows only when done to-dos do
- [x] A card opens its detail, and a screen reader hears the column and the lane of each cell
- [x] On a phone the board scrolls sideways by itself, and the page does not

**Verification:**
- [x] `bun test arrange` passes
- [x] Browser check at 360 and 1440 px, light and dark

**Files likely touched:**
- `plugin/skills/todo/assets/page/board.ts`
- `plugin/skills/todo/assets/page/arrange.ts`
- `plugin/skills/todo/assets/page/page.ts`
- `plugin/skills/todo/assets/page/page.css`

**Scope:** M

## Task 16: Filter the list from one menu

**Description:** A Filters button in the toolbar replaces Show done. Its menu has a section each for status, priority and tags.

**Acceptance criteria:**
- [x] Any chosen value of a section fits, every section has to fit, and one with nothing chosen limits nothing
- [x] Done starts off, and the button says how many filters are on
- [x] One menu shows every choice in sections, and a screen reader hears the chosen category in the list's heading
- [x] The menu stays open while a person chooses, and works with the keyboard alone and on a phone
- [x] The filters apply to List and Status

**Verification:**
- [x] `bun test arrange` passes
- [x] Browser check at 360 and 1440 px, keyboard only

**Files likely touched:**
- `plugin/skills/todo/assets/page/filters.ts`
- `plugin/skills/todo/assets/page/arrange.ts`
- `plugin/skills/todo/assets/page/page.ts`
- `plugin/skills/todo/assets/page/page.html`

**Scope:** M

## Task 17: Act on a to-do from its context menu

**Description:** A right click or a long press on a card, or on a to-do of the board, opens a menu with its actions.

**Acceptance criteria:**
- [x] It opens the detail, marks a to-do as done or opens it again, and copies the ID and title
- [x] A to-do that another one blocks cannot be marked as done. One that only something outside the list holds up can (DEC-017)
- [x] A short message confirms a copy and a new status, and the status can be undone there
- [x] The detail view changes the status too and shows the ID, and a link to another site keeps the browser's menu

**Verification:**
- [x] Browser check with the mouse and with Shift+F10
- [x] Copying works in a published page

**Files likely touched:**
- `plugin/skills/todo/assets/page/context-menu.ts`
- `plugin/skills/todo/assets/page/detail-view.ts`
- `plugin/skills/todo/assets/page/page.ts`

**Scope:** S
