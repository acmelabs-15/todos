---
spec: SPEC-001
---
# SPEC-001 todo: The todos skill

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
- [x] Counts what comes from outside the list as a to-do like any other (task 26)
- [x] A list with missing or wrong parts gets problems, never a crash
- [x] Makes a to-do Blocked as long as one blocker of it, or of a single step, is open, and names a to-do with a single step (task 39)

**Verification:**
- [x] `bun test` passes, and each test failed first
- [x] The script runs with Bun from a copy outside this repository

**Files likely touched:**
- `plugin/skills/todos/scripts/todo-rules.ts`
- `plugin/skills/todos/scripts/list-problems.ts`
- `plugin/skills/todos/scripts/todo-list.ts`
- `plugin/skills/todos/scripts/fill-list.ts`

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
- The doc's template, and the scripts that built and read it. Task 20 took them out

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
- [x] A blocked card says so with its badge, and the detail view names what blocks it in the section Blocked by
- [x] What comes from outside the list is a to-do with a link, which opens in a new window (task 26)
- [x] The recent History opens from the header, also on a phone, and the footer stands at the bottom under a short list
- [x] Skeletons hold the list's shape while it loads; empty and failed states say what is happening

**Verification:**
- [x] `bun test todo-rules arrange steps sections build-page` passes
- [x] Browser check at 360, 768 and 1440 px, light and dark, keyboard only, with a clean console

**Files likely touched:**
- `plugin/skills/todos/assets/page/page.html`
- `plugin/skills/todos/assets/page/page.css`
- `plugin/skills/todos/assets/page/page.ts`
- `plugin/skills/todos/assets/page/documents.ts`
- `plugin/skills/todos/assets/page/card.ts`
- `plugin/skills/todos/assets/page/steps.ts`
- `plugin/skills/todos/assets/page/moves.ts`
- `plugin/skills/todos/assets/page/badge-menus.ts`
- `plugin/skills/todos/assets/page/sections.ts`
- `plugin/skills/todos/assets/page/facts.ts`
- `plugin/skills/todos/assets/page/history.ts`
- `plugin/skills/todos/assets/page/marks.ts`
- `plugin/skills/todos/scripts/build-page.ts`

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
- `plugin/skills/todos/assets/page/reopen-dialog.ts`
- `plugin/skills/todos/assets/page/changes.ts`
- `plugin/skills/todos/assets/page/actions.ts`
- `plugin/skills/todos/assets/page/page.ts`
- The sync prompt and its scripts. Task 20 took them out
- `plugin/skills/todos/scripts/todo-list.ts`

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
- `plugin/skills/todos/SKILL.md`

**Scope:** S

## Task 08: Evals for triggers and behavior

**Description:** The case file and fixtures in the agent-skills format, and a script that runs its checks on this repository.

**Acceptance criteria:**
- [x] At least 3 positive prompts, 2 negative prompts and 1 execution eval with a fixture
- [x] The skill ranks first for its signature prompts among the agent-skills catalog

**Verification:**
- [x] `bun run check` passes, and runs `bun run check:skill` too

**Files likely touched:**
- `evals/cases/todos.json`
- `evals/fixtures/todos/request.md`
- `evals/fixtures/todos/backyard-todos.txt`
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
- `marketplace.json` in `.claude-plugin/`, gone since DEC-068
- `README.md`
- `CHANGELOG.md`

**Scope:** M

## Checkpoint 10: The skill installs and triggers
- [x] `bun run check` passes
- [x] A clean install lists the `todos` skill

## Task 11: Compare runs with and without the skill

**Description:** skill-creator's test runs, graded and shown in its viewer for Peter to review.

**Acceptance criteria:**
- [x] Each test prompt runs once with the skill and once without it
- [x] Peter's feedback is applied or answered

**Verification:**
- [x] The benchmark shows the expectations met by each side

**Files likely touched:**
- `plugin/skills/todos/SKILL.md`
- `evals/cases/todos.json`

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
- [x] What blocks a to-do and what it blocks stand there as tables, and its links as a list
- [x] Its history opens as a timeline, newest first
- [x] Its header, with the status and the priority, stays in view while the detail scrolls

**Verification:**
- [x] `bun test arrange arrows` passes
- [x] Browser check: follow a chain of three blockers and come back, with the keyboard only

**Files likely touched:**
- `plugin/skills/todos/assets/page/detail-view.ts`
- `plugin/skills/todos/assets/page/details.ts`
- `plugin/skills/todos/assets/page/page.ts`
- `plugin/skills/todos/assets/page/page.css`

**Scope:** M

## Task 14: See the list as a map and sorted

**Description:** The Deps view beside the List view, on a switch above the list, and a menu that sorts the List.

**Acceptance criteria:**
- [x] The map draws an arrow from each blocker to what it blocks, and opens a to-do's detail
- [x] The list sorts by priority, status, due date or title, and shows every to-do each time
- [x] Sort is only in List, and Filters is not in Deps, where the menu's filters do not count

**Verification:**
- [x] `bun test arrange arrows` passes
- [x] The map draws in a published page, not only in the preview (RES-002)

**Files likely touched:**
- `plugin/skills/todos/assets/page/map.ts`
- `plugin/skills/todos/assets/page/choice-menu.ts`
- `plugin/skills/todos/assets/page/arrange.ts`
- `plugin/skills/todos/assets/page/page.ts`

**Scope:** M

## Task 15: See the list on a board

**Description:** The Status view: a column for each status, a lane for each group, and a small card for each to-do.

**Acceptance criteria:**
- [x] Each to-do stands in the cell of its group and its status, in the order to do them
- [x] A lane with nothing in it is left out, but for the four priorities, and all four columns show
- [x] A card opens its detail, and a screen reader hears the column and the lane of each cell
- [x] On a phone the board scrolls sideways by itself, and the page does not

**Verification:**
- [x] `bun test arrange` passes
- [x] Browser check at 360 and 1440 px, light and dark

**Files likely touched:**
- `plugin/skills/todos/assets/page/board.ts`
- `plugin/skills/todos/assets/page/arrange.ts`
- `plugin/skills/todos/assets/page/page.ts`
- `plugin/skills/todos/assets/page/page.css`

**Scope:** M

## Task 16: Filter the list from one menu

**Description:** A Filters button in the toolbar replaces Show done. Its menu has a section each for status, priority and tags.

**Acceptance criteria:**
- [x] Any chosen value of a section fits, every section has to fit, and one with nothing chosen limits nothing
- [x] Done starts off, and the button says how many filters are on
- [x] One menu shows every choice in sections, and a screen reader hears the chosen category in the list's heading
- [x] The menu stays open while a person chooses, and works with the keyboard alone and on a phone
- [x] Priority and tags apply to List and Status, and the status to List

**Verification:**
- [x] `bun test arrange` passes
- [x] Browser check at 360 and 1440 px, keyboard only

**Files likely touched:**
- `plugin/skills/todos/assets/page/filters.ts`
- `plugin/skills/todos/assets/page/arrange.ts`
- `plugin/skills/todos/assets/page/page.ts`
- `plugin/skills/todos/assets/page/page.html`

**Scope:** M

## Task 17: Act on a to-do from its context menu

**Description:** A right click or a long press on a card, or on a to-do of the board, opens a menu with its actions.

**Acceptance criteria:**
- [x] It opens the detail, gives the to-do another status, and copies the ID and title
- [x] A to-do that another one blocks can't be marked as done
- [x] A short message confirms a copy and a new status, and the status can be undone there
- [x] The detail view changes the status too and shows the ID, and a link to another site keeps the browser's menu

**Verification:**
- [x] Browser check with the mouse and with Shift+F10
- [x] Copying works in a published page

**Files likely touched:**
- `plugin/skills/todos/assets/page/context-menu.ts`
- `plugin/skills/todos/assets/page/detail-view.ts`
- `plugin/skills/todos/assets/page/page.ts`

**Scope:** S

## Task 18: Prove one write from the page

**Description:** A throwaway page shows that its own `update` merges as Claude's does (RES-008), and what it hears when a write fails.

**Acceptance criteria:**
- [x] One `update` from the page changes a priority, completes one step and adds a History row, and leaves the other steps alone
- [x] Two updates to different facts of one to-do, from the page and from Claude, are both kept
- [x] It is known what the page shows and hears when a write is refused and when the connection is gone

**Verification:**
- [x] Read the throwaway page's database after each try
- [x] RES-008 has the findings

**Files likely touched:**
- `docs/research/RES-008-page-database.md`

**Scope:** S

## Task 19: Rename the skill to todos

**Description:** The skill, its folder, its plugin, its evals and everything that names them are called `todos` (DEC-034). Nothing else changes in this task.

**Acceptance criteria:**
- [x] The skill, the plugin and both manifests are called `todos`
- [x] The package is `@acmelabs/todos`, and the folders of the spec and the evals carry the new name
- [x] No file leads to the old name, apart from the records that tell what happened

**Verification:**
- [x] `bun run check` and `bun run validate` pass
- [x] An install into an empty configuration lists `todos`

**Files likely touched:**
- the folders of the skill, the spec and the evals, `package.json`, both manifests, the checks and the guides

**Scope:** M

## Task 20: Hold a list in the page's database

**Description:** The shape of a list's documents (DEC-033), and the scripts that write it and read it back. The doc, the sync task and their scripts go.

**Acceptance criteria:**
- [x] `page` writes `meta/list` and one document for each to-do, with its steps under their IDs and its History in it
- [x] `read` turns saved documents into a list, and `page` makes the same documents from that list
- [x] `check` and `status` take a list file, and `check` names what breaks the format
- [x] The doc template, the sync prompt, their scripts and their tests are gone

**Verification:**
- [x] `bun test` passes, with tests for the documents, for `read` and for `check`
- [x] `read` works on a real page's documents

**Files likely touched:**
- `list.ts`, `build-page.ts`, `todo-list.ts`, `list-problems.ts`, `fill-list.ts`, and a new script for the documents

**Scope:** M

## Task 21: Save what a person changes

**Description:** Each change on the page goes into its to-do in one write with its History row. The waiting changes, the sync runs and the connector go.

**Acceptance criteria:**
- [x] A step, a status, a priority, a blocker and a dismissed suggestion each make one write for each to-do, with the right History row
- [x] Undo is a change of its own, with its own row
- [x] The page shows only what the database says, and the last click wins
- [x] The page keeps a note for Claude with the last changes and the open to-do
- [x] A change that was not saved is taken back, and a message says so
- [x] A to-do that is opened again keeps a `review` with the to-dos that it blocks

**Verification:**
- [x] `bun test` passes, with a test for each kind of change and its row
- [x] In a published page: change each of them and read the database

**Files likely touched:**
- `changes.ts`, `documents.ts`, `claude.ts`, `page.ts`, and the preview's stand-in for Claude

**Scope:** M

## Task 22: Show the whole History and no sync

**Description:** The header loses the sync state and the link to the doc. The History reads from the to-dos, with nothing left out.

**Acceptance criteria:**
- [x] The header has the name, the History and the appearance, and looks right at 360 and 1440 px
- [x] The detail view shows every row of its to-do, and the drawer every row of the whole list, also its own changes
- [x] A History of 500 rows keeps only the ones near the screen in the page, and a new row doesn't move the one that a person reads
- [x] A change that Claude makes shows on the open page, and what the person has open or types stays as it is
- [x] No text on the page names a doc or a sync

**Verification:**
- [x] `bun test` passes
- [x] Browser check at 360 and 1440 px, light and dark, with a change from Claude while a detail view is open
- [x] Memory stays flat with 300 to-dos, as in RES-006

**Files likely touched:**
- `page.html`, `page.css`, `messages.ts`, `history.ts`, `detail-view.ts`

**Scope:** M

## Task 23: Rewrite the skill for one live list

**Description:** `SKILL.md`, its reference, the notice and the evals describe one artifact and one write for each change. A voice call needs few steps.

**Acceptance criteria:**
- [x] Making a list takes three steps: write it, publish the page, hand it over
- [x] Changing a to-do takes a read and one write, with no script, and the reference shows the write for every kind of change
- [x] The notice in the list says how to make one change without the skill
- [x] The skill looks at each `review`, and it can copy a list into a file and make a page from it
- [x] README, AGENTS, GLOSSARY and the decisions that name the doc or the sync say what is true now

**Verification:**
- [x] `bun run check` passes, and `todos` ranks first for its prompts
- [x] Test runs with the skill meet their expectations

**Files likely touched:**
- `SKILL.md`, `list-format.md`, `agent-notice.ts`, the evals, and the guides

**Scope:** M

## Task 26: Turn outside blockers into to-dos

**Description:** `externalBlockers` goes from the format, the checker, the page and the sample. Something outside the list is a to-do with a link.

**Acceptance criteria:**
- [x] No file of the skill knows an external blocker, and the sample has the soil order as a to-do that blocks the delivery
- [x] The page and the skill say "blocked by" and "blocks", and nothing waits
- [x] The map, the tables and the dialogs work with to-dos only

**Verification:**
- [x] `bun test` passes
- [x] Browser check of Deps, Blocked by and the dialogs

**Files likely touched:**
- `list.ts`, `fill-list.ts`, `list-problems.ts`, `arrows.ts`, `map.ts`, `todo-table.ts`, and the sample

**Scope:** M

## Task 27: Keep the old and the new values of each action

**Description:** A History entry has who did it and each changed fact with its old and new value. The page and the checker read an entry by playing the History back from the to-do as it is now, and the page makes the words.

**Acceptance criteria:**
- [x] Each action on the page writes one entry for each to-do that it changes, with old and new values, and `because` in the others
- [x] An action that finishes a to-do or opens it again says so in its first line, with the steps under it
- [x] An entry says when Claude did it
- [x] `check` names a value that no entry explains, and an entry that does not follow from the one before it

**Verification:**
- [x] `bun test` passes, with a test for the words of each kind of change
- [x] 3,000 entries open in the browser as fast as before

**Files likely touched:**
- `list.ts`, `documents.ts`, `fill-list.ts`, `list-problems.ts`, a new `history.ts` for both sides, and the page's `history.ts` and `timeline.ts`

**Scope:** M

## Task 28: Show what an action blocked and unblocked

**Description:** The page works out from the entries of the to-dos which ones an action blocked or unblocked, and shows it on both sides.

**Acceptance criteria:**
- [x] A to-do's History shows when another one blocked or unblocked it, with a link to that one
- [x] The entry that did it names the to-dos under it, with links
- [x] Nothing of it is saved

**Verification:**
- [x] `bun test` passes, also for a to-do with two blockers and one whose blockers changed
- [x] Browser check on both sides

**Files likely touched:**
- a new `effects.ts` on the page, and `history.ts`

**Scope:** S

## Task 29: Revert an action from its History entry

**Description:** The button, the dialog and the entry of a revert, and Undo does the same.

**Acceptance criteria:**
- [x] The button stands only where something can go back
- [x] The dialog names what goes back, what stays and why, and what is blocked again; only to-dos with progress have a switch, and it starts off
- [x] A revert takes every to-do with it that the action changed
- [x] The new entry links to the old one, the old one shows Reverted, and a second revert moves the badge
- [x] Undo writes the same entry without the dialog

**Verification:**
- [x] `bun test` passes, with a test for each reason to stay
- [x] Browser check at 360 and 1440 px, light and dark, and with the keyboard

**Files likely touched:**
- a new `revert.ts` and `revert-dialog.ts` on the page, `actions.ts`, `history.ts`, `page.html`

**Scope:** M

## Task 30: Teach the skill the new History

**Description:** The format, the writes and the workflows describe entries, and how Claude reverts.

**Acceptance criteria:**
- [x] The reference has a write for every kind of change with its entry, and one for a revert
- [x] The notice in the list shows entries
- [x] An eval covers a revert, and one covers something outside the list

**Verification:**
- [x] `bun run check` passes; the tests read every example
- [x] A test run changes and reverts a to-do in a real page's database

**Files likely touched:**
- `SKILL.md`, `list-format.md`, `agent-notice.ts`, the evals, README

**Scope:** S

## Task 31: Tell Claude everything that happened between two messages

**Description:** The page makes its note from the History, with every action by a person that fits, and the skill says how to work through it.

**Acceptance criteria:**
- [x] Several changes between two messages are all in the note, with old and new values, also after the page was loaded again
- [x] The note fits into the room, cuts long texts and counts the actions that don't fit
- [x] The skill says how to find what is new, how to close a gap, how to fold the changes together, and what not to do with a note

**Verification:**
- [x] `bun test` passes, also with more actions than fit
- [x] Several changes on the sample page arrive with one message
- [x] An eval covers a note that does not have all of it

**Files likely touched:**
- the page's `note.ts` and `page.ts`, `SKILL.md`, the evals

**Scope:** S

## Task 32: Explain the page in a help dialog

**Description:** An icon button in the header, between History and the appearance, opens a dialog with the keys and what else is good to know.

**Acceptance criteria:**
- [x] Every key that the page reacts to stands there as a key cap of the design system, and each one does what it says
- [x] The dialog opens and closes with the keyboard, and fits on a phone

**Verification:**
- [x] Each key tried in the browser
- [x] Browser check at 360 and 1440 px, light and dark

**Files likely touched:**
- `page.html`, `page.css`, `page.ts`, `build-page.ts`

**Scope:** S

## Task 33: Change the status by dragging

**Description:** Cards in the Status view can be dragged to another status of their lane, and a status that can't be is refused with the reason (DEC-042).

**Acceptance criteria:**
- [x] A card goes to another column, and the same dialogs come as from the status menu. Task 37 lets it go to another lane too
- [x] All four columns show, and their names stay in sight while the page scrolls, also when the table scrolls sideways
- [x] A refused status gives a message with the reason that stays until it is closed, and until then the card has a red border and the column a dashed red one
- [x] The same can be done without dragging, with the keyboard and on a phone
- [x] The counts beside the statuses and the categories are badges

**Verification:**
- [x] `bun test` passes, with a test for each reason
- [x] Browser check at 390 and 1440 px, light and dark: each kind of move, a refused one, another lane, and Escape

**Files likely touched:**
- `board.ts`, a new `drag.ts`, `moves.ts`, `actions.ts`, `toast.ts`, `arrange.ts`, `vendor.ts`

**Scope:** M

## Task 34: Work on a to-do in the Status and the Deps view

**Description:** What a person can do on a card of the List view, they can also do in the other two (DEC-042).

**Acceptance criteria:**
- [x] "1 of 3 steps" opens the steps on a card, with the buttons to go back and on under them, and nothing of it shows while it is closed
- [x] The priority on a Status card, and the status and the priority in Deps, are menus, and a choice changes that to-do and nothing else
- [x] Going to another view closes the messages and takes the red marks away
- [x] 300 to-dos open in both views as fast as before

**Verification:**
- [x] `bun test` passes, with a test for what each view clears
- [x] Browser check at 390 and 1440 px: each menu, the steps to the end and back, and every drag again

**Files likely touched:**
- `board.ts`, `steps.ts`, `map.ts`, `filters.ts`, `arrange.ts`, a new `near.ts`, `context-menu.ts`

**Scope:** M

## Task 35: Collapse a column, and open a to-do with a click anywhere

**Description:** The Status view gets Jira's narrow columns in place of its Status filter (DEC-043), and a to-do opens in the same way in all views (DEC-044).

**Acceptance criteria:**
- [x] A column collapses to a strip with its name and its counts, takes a card there, and opens again with a click, with the keyboard too
- [x] The Filters menu of the Status view has only priority and tags, and the one of the List view keeps the statuses
- [x] A click anywhere on a card opens its detail view, and the menus, the steps and dragging work as before
- [x] The History draws every entry while it scrolls, and stops at the last one
- [x] A tooltip stays away when the menu, the drawer or the dialog of its button closes

**Verification:**
- [x] `bun test` passes, with a test for a History row that is used again
- [x] Browser check at 390, 900 and 1440 px, light and dark: each combination of columns, every drag, each control on a card, and each way to close a menu

**Files likely touched:**
- `board.ts`, `filters.ts`, `arrange.ts`, `choice-menu.ts`, `lines.ts`, `card.ts`, `page.css`

**Scope:** M

## Task 36: Sort by status, and label each group

**Description:** The List view sorts by status too, and says over each group of cards what they have in common (DEC-020).

**Acceptance criteria:**
- [x] Each of the four sorts has a label over every group, and Done comes last
- [x] Each goes in ascending and descending order, and the button's tooltip says which when it is descending
- [x] A to-do keeps its place and its label while the person works
- [x] On a phone, the button for the views has one icon that looks like a layout, whatever the view

**Verification:**
- [x] `bun test` passes, with a test for the labels of each sort
- [x] Browser check at 390 and 1440 px, with 9 and 300 to-dos

**Files likely touched:**
- `arrange.ts`, `card.ts`, `card-list.ts`, `page.ts`, `todo-rules.ts`

**Scope:** M

## Task 37: Group the Status view

**Description:** A button says what the lanes have in common: the category, the priority, the due date or nothing (DEC-045).

**Acceptance criteria:**
- [x] Each choice gives the right lanes, and the button's tooltip names it
- [x] A card that is dropped in another lane gets its category or its priority, with another status in the same action, and one Undo takes back all of it
- [x] The lanes of the due date take only their own cards

**Verification:**
- [x] `bun test` passes, with a test for the lanes of each choice
- [x] Browser check: each choice, and a drag to another lane with the same status, another one, and one that is refused

**Files likely touched:**
- `arrange.ts`, `board.ts`, `drag.ts`, `actions.ts`, `page.ts`

**Scope:** M

## Task 38: Add what a to-do blocks from its detail view

**Description:** Blocked by and Blocks can be filled from their own heads, also when nothing is in them (DEC-028).

**Acceptance criteria:**
- [x] The button in each head opens the dialog for that side, and it offers only what closes no circle
- [x] An empty section says so and has the same button, and a done to-do has neither
- [x] What is picked under Blocks is one action, and Undo takes back all of it

**Verification:**
- [x] `bun test` passes, with tests for what a to-do can block and for what the dialog changes
- [x] Browser check at 390 and 1440 px: add, remove, cancel and undo from both sections

**Files likely touched:**
- `blockers.ts`, `block-dialog.ts`, `sections.ts`, `detail-view.ts`, `list-problems.ts`

**Scope:** M

## Task 39: Make one open blocker enough, and no step stand alone

**Description:** A to-do is Blocked as long as any to-do that blocks it, or one of its steps, is open (DEC-028). A to-do has no steps or at least two (DEC-024).

**Acceptance criteria:**
- [x] A to-do with one blocked step stands under Blocked, and can't be dragged or set to In progress
- [x] Its steps that nothing blocks can still be completed
- [x] `check` names a to-do with a single step, and the skill says how to add the first steps

**Verification:**
- [x] `bun test` passes, with a test for each rule
- [x] Browser check: the drag is refused with the reason, and a free step completes

**Files likely touched:**
- `todo-rules.ts`, `list-problems.ts`, `moves.ts`, `SKILL.md`, `list-format.md`

**Scope:** S

## Task 40: Export the to-dos from the page

**Description:** A button in the header opens a dialog, which saves the selected to-dos as a CSV or a JSON file (DEC-052).

**Acceptance criteria:**
- [x] The dialog has the method, the format and the to-dos with checkboxes under their categories, all on at first
- [x] The header shows a spinner, and then a message that stays, with a button to try again after a failure
- [x] Both files have the list as an epic with the artifact's ID, its to-dos as tasks and their steps as sub-tasks
- [x] A file that Peter saved from a page of claude.ai opens as it should
- [ ] Jira takes the CSV file, with the parents and the blockers

**Verification:**
- [x] `bun test` passes, with tests for both files, Jira's markup and the words of the dialog
- [x] Browser check: the dialog, a failure and another try, at 390 and 1280 px, light and dark

**Files likely touched:**
- `export-file.ts`, `export-dialog.ts`, `jira-text.ts`, `claude.ts`, `page.html`, `vendor.ts`, `SKILL.md`

**Scope:** M

## Task 41: Say in the skill how to make a list from another tracker

**Description:** The skill says how a list is made from Jira, GitHub issues, a brain spec or a brain idea, and what holds for a source like them (DEC-051).

**Acceptance criteria:**
- [x] The skill names what becomes of each fact, for all four sources
- [x] It goes by the parent of an issue and not by the name of its type

**Verification:**
- [x] Two evals with invented sources, one from Jira and one from GitHub issues

**Files likely touched:**
- `SKILL.md`, `references/other-trackers.md`, `evals/`

**Scope:** M

## Task 42: Write down what agent-skills asks of a skill

**Description:** One checklist has every rule and every pattern of agent-skills, so an audit can go through it.

**Acceptance criteria:**
- [x] The four documents, the 26 skills with their files, the shared references and the eval cases are read in full
- [x] Each rule names its document and its line, and each pattern has examples from at least five skills, or from all that can have it

**Verification:**
- [x] A script finds each example in its file and writes its line

**Files likely touched:**
- `docs/research/RES-013-agent-skills-standard.md`

**Scope:** S

## Task 43: Audit the skill against that list

**Description:** Each file of the skill gets a result for each item that is for it.

**Acceptance criteria:**
- [x] Each item has pass, fail or not applicable for each file, with the line or the reason
- [x] Each deviation and its reason stand in a decision record

**Verification:**
- [x] A script finds no item without a result

**Files likely touched:**
- `docs/research/`, `docs/decisions/`

**Scope:** M

## Task 44: Fix what the audit found

**Description:** Every fail is fixed, and what reads worse than the examples is written anew. What the skill does stays the same.

**Acceptance criteria:**
- [x] No fail is left
- [x] Peter decided each change of behavior before it was made

**Verification:**
- [x] `bun run check` passes

**Files likely touched:**
- `SKILL.md`, `list-format.md`, `plugin/skills/todos/scripts/`, `evals/`

**Scope:** M

## Task 45: Audit the finished skill again, and run all evals

**Description:** An agent that made none of the edits audits the finished files from scratch.

**Acceptance criteria:**
- [x] The second audit has no fail
- [x] The structural, the trigger and the behavioral evals pass

**Verification:**
- [x] `bun run check:skill` passes, and a fresh agent for each behavior case meets every expectation (RES-009)

**Files likely touched:**
- `docs/research/`, `evals/cases/todos.json`

**Scope:** M

## Task 46: Bring the rest of the repository in line with the skill

**Description:** Every other tracked file is compared with the finished skill.

**Acceptance criteria:**
- [x] Every tracked file has been checked, and no stale reference is left
- [x] `GLOSSARY.md` has every term that the skill uses, and the skill uses it in that sense

**Verification:**
- [x] `bun run check` and `brain check` pass

**Files likely touched:**
- `README.md`, `AGENTS.md`, `GLOSSARY.md`, `scripts/`, `specs/`, `docs/`, `plugin/`, `.changeset/`

**Scope:** M

## Task 47: Let Claude make the same export as the page

**Description:** The script makes the CSV and the JSON file from the saved database, with the code that the page uses (DEC-054).

**Acceptance criteria:**
- [x] The file is the same as the one that the page saves for the same list and the same selection
- [x] The skill says when Claude makes it, and when the button is quicker for the person

**Verification:**
- [x] `bun test` passes, with a test that compares both files
- [x] An eval asks for a file for Jira

**Files likely touched:**
- `todo-list.ts`, `export-file.ts`, `SKILL.md`, `evals/`

**Scope:** S

## Task 48: Let Claude work out what follows from the History

**Description:** The `review` is gone from the database, the page and the skill. Claude takes what is new from the note and the History, works out what follows, and suggests it (DEC-055).

**Acceptance criteria:**
- [x] Nothing writes, reads or checks a `review`
- [x] `status` names the to-dos to check after one that they wait for was opened again, worked out from the History
- [x] The skill says how to find what is new, what can follow from each kind of change, and that only the person decides

**Verification:**
- [x] `bun test` passes
- [x] An eval brings a note with several changes, and the answer names what follows without changing anything

**Files likely touched:**
- `moves.ts`, `reopen-dialog.ts`, `revert-dialog.ts`, `todo-rules.ts`, `todo-list.ts`, `SKILL.md`, `evals/`

**Scope:** M

## Task 49: Let the script prepare a change

**Description:** `change` takes what should change and the saved database, and prints the writes with their entries (DEC-059).

**Acceptance criteria:**
- [x] It does every kind of change that `list-format.md` has a write for, and a revert with the rules of the page
- [x] It refuses a change that breaks the list, or that completes something blocked, and says why

**Verification:**
- [x] `bun test` passes, with a test that merges the writes and checks the list
- [x] A change is written to a real page with its output

**Files likely touched:**
- `change-list.ts`, `documents.ts`, `todo-list.ts`, `SKILL.md`, `list-format.md`

**Scope:** M

## Task 50: Back up every change

**Description:** The page backs up what a person changes, and `change` what Claude changes (DEC-057).

**Acceptance criteria:**
- [x] After any change, the newest version in `backups` is what the database holds
- [x] The page makes the missing ones when it opens, and never backs up a damaged to-do
- [x] A backup that fails stops nothing and shows no message

**Verification:**
- [x] `bun test` passes
- [x] On a real page, a change by the page and one by Claude each have their backup

**Files likely touched:**
- `backups.ts`, `assets/page/backups.ts`, `documents.ts`, `page.ts`, `claude.ts`, `fake-claude.ts`

**Scope:** M

## Task 51: Restore a damaged list in its own page

**Description:** `restore` finds what is damaged or gone, and prepares the writes that bring it back (DEC-058).

**Acceptance criteria:**
- [x] A ruined, a deleted and a chosen to-do come back as they were, and the others stay as they are
- [x] It names every action that would be lost, and who did it

**Verification:**
- [x] `bun test` passes
- [x] On a real page, a ruined to-do comes back, and the open page shows it

**Files likely touched:**
- `restore-list.ts`, `todo-list.ts`, `SKILL.md`, `list-format.md`

**Scope:** M

## Task 52: Make the JSON export whole, and read it back

**Description:** The JSON file of every to-do has all that the database has, and `read` makes the same list from it (DEC-056).

**Acceptance criteria:**
- [x] Exported and read back, a list gives the same database
- [x] A file that leaves a to-do out says so, and `read` does too

**Verification:**
- [x] `bun test` passes, with the round trip of a list that has every fact

**Files likely touched:**
- `export-file.ts`, `read-export.ts`, `todo-list.ts`

**Scope:** S

## Checkpoint 24: The page and Claude change the same list

**Acceptance criteria:**
- [x] A change on a published page shows in its database, and a change by Claude, in a chat and in a voice call, shows on the open page
- [x] Peter has used the page and is happy with its look and behavior

**Verification:**
- [x] `bun run check` passes

## Task 53: Give a card in the Status view the facts and the steps of a list card

**Description:** A card in the Status view gets the parts of a card in the List view, in the same order: the title, the due date and the priority as a data list, and the steps (DEC-062). The steps part places its buttons by a responsive option, so that the narrow card has them after its steps (DEC-064). The steps are the part that a list card and the detail view already share, so the Status view's own steps go away. A card far from what is in sight is plain HTML of the same height until it comes near (RES-005, RES-016).

**Acceptance criteria:**
- [x] A card shows Due and Priority as a data list, the due date without the date in brackets, and the priority as a menu. A fact the to-do lacks is left out, and so is the data list when both are.
- [x] Under them stands the same steps part as on a list card, with "Step 2 of 3" and the step's words across the whole width. A to-do without steps shows no steps.
- [x] The steps part takes an option for where its buttons go, with responsive values (DEC-064). In the heading they are the joined arrows; in the content they are "Prev" and "Next" (on the last step "Complete"), outline buttons side by side and not joined, as wide as their words, left after the steps and hidden while the steps are closed. A status card has them in the content; a list card and the detail view in the heading, and in the content on a phone.
- [x] A card far from what is in sight shows the same facts and the same step line as plain text of the same height, and gets the data list, the menu and the steps when it comes near.

**Verification:**
- [x] Tests pass: `bun test plugin/skills/todos/assets/page`
- [x] `bun run check` passes
- [x] Manual check: in the Status view of `bun run preview`, cards with and without steps and due dates, the priority menu, the step buttons and opening the steps, at 1440 and 390 px. How fast 300 to-dos open and search is task 54's.

**Files likely touched:**
- `plugin/skills/todos/assets/page/board.ts`
- `plugin/skills/todos/assets/page/steps.ts`
- `plugin/skills/todos/assets/page/dates.ts`
- `plugin/skills/todos/assets/page/page.css`
- `plugin/skills/todos/assets/page/card.ts`, `detail-view.ts`, `build-page.ts` (the group component)
- `plugin/skills/todos/assets/page/__tests__/board.test.ts`, `__tests__/dates.test.ts`, `__tests__/steps.test.ts`

**Scope:** L

## Task 54: Draw only the cards of the Status view near the screen

**Description:** Each group's column of the Status view draws only its cards near the screen with TanStack Virtual, as the List view does (DEC-026, DEC-065). Every card it draws is the whole card, so the plain form of far cards goes away. Done shows all its cards, with no button for more. The heading of the lane in sight stays under the names of the columns in a bar of its own, until the next lane's heading pushes it out.

**Acceptance criteria:**
- [x] A group's column with many to-dos has only the cards near the screen in the page, each a whole card, and its height is that of all its cards. Dragging a card to another status or lane, the focus on a card, and cards that are used again work as before.
- [x] Done shows all its cards, the last changed first, and has no button for more.
- [x] Under the names of the columns, a bar shows the heading of the lane in sight, with its name, count and button. The next heading pushes it out. Closing a lane there scrolls back to that lane's heading.
- [x] With 300 to-dos the Status view opens and a search ends at least as fast as before task 53: 330 to 340 ms and 70 to 190 ms in RES-016's measurement.

**Verification:**
- [x] Tests pass: `bun test plugin/skills/todos/assets/page`
- [x] `bun run check` passes
- [x] Manual check: in `bun run preview` with 300 to-dos, scroll the Status view through every lane at 1440 and 390 px, drag a card from far down, close a lane from the bar, and measure as RES-016 did

**Files likely touched:**
- `plugin/skills/todos/assets/page/board.ts`
- `plugin/skills/todos/assets/page/page.css`
- `plugin/skills/todos/assets/page/lanes.ts`
- `plugin/skills/todos/assets/page/__tests__/board.test.ts`

**Scope:** L

## Task 55: Turn the arrow of a closed lane

**Description:** A lane's button in the Status view shows an arrow that points down while the lane is open and right while it is closed. The arrow never turned, because the design system's button takes `aria-expanded` off its own element, where the page's styles look for it (RES-018). The button now carries `data-closed`, in the table's heading and in the lane bar.

**Acceptance criteria:**
- [x] The arrow points right while a lane is closed and down while it is open, in the table's heading and in the lane bar.
- [x] With reduced motion, the arrow turns without a transition.

**Verification:**
- [x] Tests pass: `bun test plugin/skills/todos/assets/page`
- [x] `bun run check` passes, apart from the 4 failures that main has too
- [x] Manual check: in `bun run preview`, close and open a lane from its heading and from the lane bar, also with reduced motion

**Files likely touched:**
- `plugin/skills/todos/assets/page/board.ts`
- `plugin/skills/todos/assets/page/page.css`
- `plugin/skills/todos/assets/page/__tests__/board.test.ts`

**Scope:** XS

## Task 56: Stamp a list, and upgrade it before any change

**Description:** The script stamps each list it builds a page for, and brings an older list up to date before anything else (DEC-066). `meta/stamp` holds the format of the documents, a whole number, and a fingerprint of the built page. A new command `upgrade` reads the saved collections and says what to do: `none`, `page` (the page differs: it writes the new page and stamp), `documents` (it runs the format steps from the stored format to the current one, with their backups, and then does `page`), or `skill` (the format is newer than the script knows: it writes nothing and exits with an error). `change` and `restore` refuse a list that isn't up to date, and name `upgrade`. `page` writes a new list's first stamp.

**Acceptance criteria:**
- [x] A list without `meta/stamp` counts as format 1. `upgrade` on it writes the new page and the first stamp, and no other document.
- [x] `upgrade` says `none` for a list whose stamp matches, and `page` only when the built page's fingerprint differs from the stamp's.
- [x] A list with a newer format than the script knows gets `skill`, and no command writes to it. `change` and `restore` refuse a list that isn't up to date and name `upgrade`; `read`, `export` and `history` still work. `page` gives a new list its first stamp.
- [x] Format steps run in order from the stored format, each safe to run twice, with backups and no History entry. The step list is empty in this release, and a test step proves the order.
- [x] `references/list-format.md` describes `meta/stamp`, and its examples pass the tests that read them.

**Verification:**
- [x] Tests pass: `bun test plugin/skills/todos/scripts`
- [x] `bun run check` passes
- [x] Manual check: `upgrade` on the saved collections of the sample list, before and after a stamp

**Files likely touched:**
- `plugin/skills/todos/scripts/upgrade.ts`, `plugin/skills/todos/scripts/__tests__/upgrade.test.ts`
- `plugin/skills/todos/scripts/todo-list.ts`, `plugin/skills/todos/scripts/__tests__/todo-list.test.ts`
- `plugin/skills/todos/scripts/documents.ts`, `plugin/skills/todos/scripts/build-page.ts`
- `plugin/skills/todos/references/list-format.md`

**Scope:** M

## Task 57: Tell the agent to upgrade first, and guard a newer format in the page

**Description:** The skill tells the agent to run `upgrade` after it saves the list and before anything else, and to do what it says: publish the page over the same artifact with the capabilities of a new one, write the stamp, or ask for the newest release (DEC-066). This replaces "They want the newest page". A page built from now on reads `meta/stamp`, and when the format is newer than it knows, it shows a message and writes nothing.

What task 56 left for this one:
- `scripts/upgrade.ts` uses `Bun.Glob` and `Bun.CryptoHasher`, so the page can't import it. Put `FORMAT` in a module without Bun APIs that both import.
- `upgrade` prints `next`: publish `html` over the same artifact, then hand the files to the database, the stamp last. Its results are `none`, `page`, `documents` and `skill` (exit 2). `change` and `restore` refuse a list that isn't up to date.
- The page reads only `meta/list` and `todos` today (`assets/page/documents.ts:100`), so it needs its own subscription to `meta/stamp`.
- Trying a republish over an open page needs a page open on claude.ai, so it may need Peter.

**Acceptance criteria:**
- [x] `SKILL.md` has the upgrade as the first step of every run with a list, with the exact command, and no other place renews a page.
- [x] A page whose list has a newer format shows a message that names the newest release, and its actions write nothing.
- [x] An eval case has an older list and a request for a change, and the agent upgrades first.
- [x] What publishing over the same artifact does to a page that is open is tried on a throwaway page and written down.

**Verification:**
- [x] Tests pass: `bun test plugin/skills/todos`
- [x] `bun run check` passes, also `check:skill`
- [x] Manual check: in `bun run preview`, a list with a newer format shows the message and refuses a change

**Files likely touched:**
- `plugin/skills/todos/SKILL.md`
- `plugin/skills/todos/assets/page/documents.ts`, `plugin/skills/todos/assets/page/messages.ts`, `plugin/skills/todos/assets/page/page.ts`
- `evals/cases/`
- `.changeset/`

**Scope:** M

## Task 58: Let restore bring back a lost meta/list before the upgrade

**Description:** An older list, with no `meta/stamp`, whose `meta/list` is gone, had no way back: `upgrade` needs `meta/list`, and `restore` refused until `upgrade` had run. Peter decided that `restore` brings back `meta/list` alone in that case, and names `upgrade` as next (DEC-067). A list that is up to date keeps the whole restore, and one that is newer than the skill stays refused.

**Acceptance criteria:**
- [x] `restore` on an older list without `meta/list` writes `meta/list` alone, from its backup, and its output names `upgrade` as next.
- [x] A to-do that is damaged in the same list is not restored in that run.
- [x] A list with a newer format is refused, also without `meta/list`.
- [x] IDs are refused on that path, and a `meta/list` with no backup is named as such.
- [x] `SKILL.md` says what to do when `upgrade` finds no `meta/list`.

**Verification:**
- [x] Tests pass: `bun test plugin/skills/todos`
- [x] `bun run check` passes, apart from the 4 failures that main has too

**Files likely touched:**
- `plugin/skills/todos/scripts/todo-list.ts`, `plugin/skills/todos/scripts/__tests__/todo-list.test.ts`
- `plugin/skills/todos/SKILL.md`
## Task 60: Tell people on todos@todos to move, one release before task 59

**Description:** People on `todos@todos` follow the tag `latest` of this repository. Once task 59 removes the marketplace file, their update fails, and they never see a release that tells them to move. So one release goes out first with the file still there: its marketplace entry says that todos has moved to `todos@acmelabs`, and a changeset gives the commands (DEC-068). It stands on its own branch, cut from `main`, so that it can be released before task 59.

**Acceptance criteria:**
- [x] The description of the repository's marketplace and of its one plugin name `todos@acmelabs` and `acmelabs-15/marketplace`.
- [x] A changeset gives the commands to move, one per step.

**Verification:**
- [x] `bun run validate` passes
- [x] `bun run check` passes, apart from the failures that main has too

**Files likely touched:**
- `marketplace.json` in `.claude-plugin/`, `.changeset/`

**Scope:** XS

## Task 59: Install from the ACMElabs marketplace only

**Description:** The repository drops its own marketplace file, `marketplace.json` in `.claude-plugin/`, and the install name `todos@todos` with it (DEC-068). `plugin/` stays the plugin, and the ACMElabs entry keeps fetching it alone. A changeset tells people on `todos@todos` to move to `todos@acmelabs`.

**Acceptance criteria:**
- [x] `marketplace.json` in `.claude-plugin/` is gone, and `version:sync` writes and checks the plugin's manifest alone.
- [x] `bun run validate` checks `plugin/` alone.
- [x] The README, `AGENTS.md`, `.changeset/README.md` and the release workflow name `todos@acmelabs` only, and the README says how to leave `todos@todos` and how to try a branch with `claude --plugin-dir plugin/`.
- [x] A changeset tells people on `todos@todos` how to move.

**Verification:**
- [x] Tests pass: `bun test scripts`
- [x] `bun run check` passes, apart from the 4 failures that main has too
- [x] `bun run validate` passes

**Files likely touched:**
- `marketplace.json` in `.claude-plugin/`, `scripts/version/`, `scripts/validate.ts`
- `README.md`, `AGENTS.md`, `.changeset/`, `.github/workflows/release.yml`

**Scope:** S

Its pull request merges only after the release of task 60, which stands on the branch `todos-at-todos-moves` with its own records. When this branch moves onto `main` then, it keeps what `main` has of DEC-068, DEC-030 and task 60.

## Task 25: Review, release and clean up

**Description:** The review, a release with the new name, and nothing left of the old form.

**Acceptance criteria:**
- [x] The review's findings are fixed
- [x] `todos@acmelabs` and `todos@todos` install from the public repositories, and `todo` is gone from the marketplace
- [x] The sample doc, the two sync tasks and the throwaway pair are deleted, after Peter said yes

**Verification:**
- [x] CI is green, and the release reached both places
- [x] The folder on Peter's Mac is at the released commit

**Files likely touched:**
- `.changeset/`, and the entry in acmelabs-15/marketplace

**Scope:** S
