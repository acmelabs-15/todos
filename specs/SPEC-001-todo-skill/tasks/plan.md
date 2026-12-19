---
spec: SPEC-001
---
# SPEC-001 plan: The todo skill

## Overview

Prove the risky part first: a tick that reaches the doc through a background run. Then build the list checker, the doc and the page, and join them with the sync. Once the pair works, write the skill around it, add evals and install files, compare runs with and without the skill, and release.

## Decisions

- DEC-001: The doc is the source of truth, and a tick reaches it through a background run
- DEC-002: Both artifacts tell an agent to load the skill first
- DEC-003: The skill has its own public repository, installable from its link
- DEC-004: Everything is written for Bun
- DEC-005: The doc holds facts only, one section for each to-do
- DEC-006: The page shows when it loads, saves and syncs
- DEC-007: To-dos are cards, ordered by priority and what blocks them
- DEC-008: Each to-do has a detail view, and the list has three views
- DEC-009: Tests stand beside the code they test
- DEC-010: Records change together with the code
- DEC-011: A card opens to all its steps, and a detail to its history
- DEC-012: A board shows status in columns and categories in lanes
- DEC-013: A menu of filters replaces Show done
- DEC-014: A right click on a to-do offers its actions
- DEC-015: One set of buttons moves through a to-do's steps
- DEC-016: Details are markdown, and stand in the doc as a quote
- DEC-017: What holds a to-do up from outside is a blocker too
- DEC-018: Recent history opens from the header
- DEC-019: The sync state is a button that opens a panel
- DEC-020: Three views, and a menu that sorts the list
- DEC-023: Badges change the status and the priority, and two arrows move through the steps
- DEC-024: A to-do can have no steps
- DEC-025: Opening a to-do again asks about what waits for it, and Claude suggests
- DEC-026: A long list is drawn with TanStack Virtual
- DEC-027: The categories are a table of contents
- DEC-028: A person can change blockers on the page
- DEC-029: The skill holds the format and the rules, and the doc only the list
- DEC-030: It installs and releases the way brain does
- DEC-031: The code follows the lint and format rules of the ACMElabs repositories

Peter approved this plan's task sizes, order and split on 2026-12-18. He then asked for tasks 13 and 14 the same day (DEC-008), for task 15 (DEC-012), and for tasks 16 and 17 (DEC-013, DEC-014). He reworked the steps, the details, the blockers, the links and the filter menu while looking at the page (DEC-015, DEC-016), and made what he waits for a kind of blocker (DEC-017). The recent History moved to a drawer, and the sync state to a panel (DEC-018, DEC-019). He renamed the views, and replaced Dates with a way to sort (DEC-020). The status and the priority became menus, a to-do can do without steps, and opening one again asks about the rest (DEC-023, DEC-024, DEC-025). Those changes are in the blocks of tasks 02, 03, 04, 13, 14 and 16, whose rows stay in progress until their review.

## Tasks
This table holds the only status of each task; its block in `todo.md` holds the detail. A resolved row's result is the commit SHA, then the verification command and its outcome.

| # | Task | Type | Status | Blocked by | Result |
|---|---|---|---|---|---|
| 01 | Prove the sync with a throwaway pair | task | resolved | — | ff46fe24181bfb7b0aec65f51e85f95f1c2d538d; read back the test doc and page database: tick applied and cleared |
| 02 | Check a list and work out its state | task | resolved | 01 | 19ca68a47cdc0c8fc41fdaaa8774460c67b7ea3e; `bun run check`: 309 pass, review findings fixed |
| 03 | Create a list's doc | task | resolved | 02 | 19ca68a47cdc0c8fc41fdaaa8774460c67b7ea3e; `bun run check`: 309 pass; a real export reads back |
| 04 | Show a list on the page | task | resolved | 02 | 19ca68a47cdc0c8fc41fdaaa8774460c67b7ea3e; `bun run check`: 309 pass; seen in Chrome |
| 05 | Tick on the page and sync to the doc | task | resolved | 03, 04 | 19ca68a47cdc0c8fc41fdaaa8774460c67b7ea3e; `bun run check`: 309 pass; a real run brought changes into the doc |
| 06 | Checkpoint: the doc and page work as a pair | checkpoint | resolved | 01, 02, 03, 04, 05, 13, 14, 15, 16, 17 | e8ea4f3b2be626d21b2acf05a98b8051d92953d9; `bun run check`: 310 pass; approved by Peter on 2026-12-18, after the review |
| 07 | Write the skill | task | resolved | 03, 05, 06 | 84dfb5a10ef36a17bb1c99dd3e9345c35c4926b0; `bun run check`: 328 pass; structure check clean |
| 08 | Evals for triggers and behavior | task | resolved | 06, 07 | 84dfb5a10ef36a17bb1c99dd3e9345c35c4926b0; `bun run check:skill`: todo ranks first for all 6 prompts |
| 09 | Install from the repository's link | task | resolved | 06, 07 | 84dfb5a10ef36a17bb1c99dd3e9345c35c4926b0; `claude plugin install` into an empty configuration lists the skill, 660 KB |
| 10 | Checkpoint: the skill installs and triggers | checkpoint | resolved | 07, 08, 09 | 84dfb5a10ef36a17bb1c99dd3e9345c35c4926b0; `bun run check`: 328 pass; a clean install lists the skill |
| 11 | Compare runs with and without the skill | task | resolved | 06, 08, 10 | 84dfb5a10ef36a17bb1c99dd3e9345c35c4926b0; 20 of 20 expectations with the skill, 14 of 20 without it; Peter was done reviewing on 2026-12-18 |
| 12 | Review and release | task | resolved | 06, 09, 10, 11 | ede3fa3012b1330767348271291a35d426196376; v0.1.0 released, CI green, `todo@todo` and `todo@acmelabs` installed from the public repositories |
| 13 | Open a to-do in detail | task | resolved | 04 | 19ca68a47cdc0c8fc41fdaaa8774460c67b7ea3e; `bun run check`: 309 pass; seen in Chrome |
| 14 | See the list as a map and sorted | task | resolved | 04, 13 | 19ca68a47cdc0c8fc41fdaaa8774460c67b7ea3e; `bun run check`: 309 pass; seen in Chrome |
| 15 | See the list on a board | task | resolved | 04, 13 | 19ca68a47cdc0c8fc41fdaaa8774460c67b7ea3e; `bun run check`: 309 pass; seen in Chrome |
| 16 | Filter the list from one menu | task | resolved | 04, 15 | 19ca68a47cdc0c8fc41fdaaa8774460c67b7ea3e; `bun run check`: 309 pass; seen in Chrome |
| 17 | Act on a to-do from its context menu | task | resolved | 13, 15 | e8ea4f3b2be626d21b2acf05a98b8051d92953d9; `bun run check`: 310 pass; Shift+F10 in Chrome, and copying on the sample page by Peter |

## Parallel waves
No open rows: every row is resolved or superseded.

## Risks
| Risk | Impact | Mitigation |
|---|---|---|
| The viewer refuses the connector, or the sync task is gone | medium | Ticks stay saved, the page says so, and the next session applies them |
| A tick made during a sync run is lost | high | The run deletes a tick only at the version it applied |
| A sync run follows instructions hidden in a to-do. It carries every app connected to the account (RES-001) | high | The sync prompt treats list text as data, and names the only two artifacts and the only edits allowed |
| A public repository holds real to-dos | high | Invented samples only, checked before the first push |
| The design system loads slowly or not at all | medium | The placeholders stay for at most 4 seconds, and then the list shows as plain text |

## Open questions
- None.
