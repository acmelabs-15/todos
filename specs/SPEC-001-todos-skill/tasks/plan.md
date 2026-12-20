---
spec: SPEC-001
---
# SPEC-001 plan: The todos skill

## Overview

Tasks 01 to 17 built and released v0.1.0, with a doc and a page that a sync run kept the same. Tasks 18 to 39 replaced that with one live list in v0.2.0 (DEC-032): first the proof that the page can save a change and its History entry in one write, then the rename, the list's new shape, the page, and the skill around it. Nothing supports the old form, so each task takes out what it replaces.

What the first plan did: Prove the risky part first: a tick that reaches the doc through a background run. Then build the list checker, the doc and the page, and join them with the sync. Once the pair works, write the skill around it, add evals and install files, compare runs with and without the skill, and release.

## Decisions

- DEC-001: The doc is the source of truth, and a tick reaches it through a background run
- DEC-002: The list tells an agent to load the skill first
- DEC-003: The skill has its own public repository, installable from its link
- DEC-004: Everything is written for Bun
- DEC-005: A to-do holds facts only
- DEC-006: The page shows when it loads and saves
- DEC-007: To-dos are cards, ordered by priority and what blocks them
- DEC-008: Each to-do has a detail view, and the list has three views
- DEC-009: Tests stand beside the code they test
- DEC-010: Records change together with the code
- DEC-011: A card opens to all its steps, and a detail to its history
- DEC-012: A board shows status in columns and categories in lanes
- DEC-013: A menu of filters replaces Show done
- DEC-014: A right click on a to-do offers its actions
- DEC-015: One set of buttons moves through a to-do's steps
- DEC-016: Details are markdown
- DEC-017: What holds a to-do up from outside is a blocker too
- DEC-018: History opens from the header
- DEC-019: The sync state is a button that opens a panel
- DEC-020: Three views, and a menu that sorts the list
- DEC-023: Badges change the status and the priority, and two arrows move through the steps
- DEC-024: A to-do has no steps or at least two
- DEC-025: Opening a to-do again asks about what it blocks, and Claude suggests
- DEC-026: A long list is drawn with TanStack Virtual
- DEC-027: The categories are a table of contents
- DEC-028: A person can change blockers on the page
- DEC-029: The skill holds the format and the rules, and the list only its to-dos
- DEC-030: It installs and releases the way brain does
- DEC-031: The code follows the lint and format rules of the ACMElabs repositories
- DEC-032: The page's database holds the list
- DEC-033: A change and its History entry are one write
- DEC-034: The skill is called todos
- DEC-035: The page shows what its database says, and nothing else
- DEC-036: The page tells Claude what the person did
- DEC-037: A due date that is close has the warning color
- DEC-038: Deps shows all that is still in the way, and the rest in a table
- DEC-039: Every blocker is a to-do
- DEC-040: History has one entry for each action, with the old and the new values
- DEC-041: An action can be reverted from its History entry
- DEC-042: A to-do can be dragged to another status
- DEC-043: A column of the Status view collapses, and no filter hides it
- DEC-044: A click anywhere on a to-do opens it
- DEC-045: The lanes of the Status view group by what a person chooses
- DEC-051: The skill imports from other trackers, and the page exports a CSV or a JSON file
- DEC-052: A sync button opens the export, and both files give each to-do a number and a key
- DEC-053: Where the skill differs from agent-skills, and why
- DEC-054: Claude can make the same export as the page
- DEC-055: Claude works out what to check from the History
- DEC-056: The JSON export of every to-do can become the same list again
- DEC-057: Whoever changes a to-do also backs it up in the same database
- DEC-058: A damaged list is restored in its own page
- DEC-059: The script prepares a change of Claude with its entry and its backup
- DEC-060: Lists from other trackers have a reference of their own and no script
- DEC-061: The organization's rules protect main
- DEC-062: A card in the Status view has the facts and the steps of a list card
- DEC-064: The steps part places its buttons by a responsive option
- DEC-065: The Status view draws only the cards near the screen
- DEC-066: The skill upgrades an older list before anything else
- DEC-067: Restore brings back a lost meta/list before the upgrade
- DEC-068: todos installs from the ACMElabs marketplace only

Peter approved this plan's task sizes, order and split on 2026-12-18. He then asked for tasks 13 and 14 the same day (DEC-008), for task 15 (DEC-012), and for tasks 16 and 17 (DEC-013, DEC-014). He reworked the steps, the details, the blockers, the links and the filter menu while looking at the page (DEC-015, DEC-016), and made what he waits for a kind of blocker (DEC-017). The recent History moved to a drawer, and the sync state to a panel (DEC-018, DEC-019). He renamed the views, and replaced Dates with a way to sort (DEC-020). The status and the priority became menus, a to-do can do without steps, and opening one again asks about the rest (DEC-023, DEC-024, DEC-025). Those changes are in the blocks of tasks 02, 03, 04, 13, 14 and 16.

On 2026-12-18 Peter wanted changes to count at once, with no permission, and from a voice call. Two tests by voice showed that the page's database can do that (RES-008). He chose to drop the doc, asked for the History to stay, and wanted no support for the old form (DEC-032). He also renamed the skill (DEC-034). He approved tasks 18 to 25 the same day. While they were built he asked for the whole History in place of the recent one, drawn as the List view is (DEC-018).

On 2026-12-19 he tried the page and asked for tasks 26 to 30: outside blockers become to-dos (DEC-039), and the History gets old and new values, the cascade of an action and a way to revert it (DEC-040, DEC-041). He approved how they work before they were built. They change how a list is stored, so they come before the release. The same day he asked that the note from the page has everything between two messages, and that the skill says how to use it (task 31), for a help dialog with the keys (task 32), and for dragging in the Status view (task 33). After he had used that, he asked for the steps and the menus in the other two views (task 34), for columns that collapse and cards that open with a click anywhere (task 35), for a label over each group in the List view (task 36), for other lanes in the Status view (task 37), and for a way to say what a to-do blocks from that to-do (task 38). During the review he found that a to-do with a blocked step could be started, and said that a to-do never has a single step (task 39).

After v0.2.0 he asked for an export, and for lists that start from another tracker (DEC-051). He decided the dialog and the files on 2026-12-19 (DEC-052), and wanted to try the export on a copy of the sample first (tasks 40 and 41).

On 2026-12-19 he looked at the export and was happy with it. He then asked that the skill follows the standards of agent-skills in full, with what it does unchanged, and that the rest of the repository follows the skill (tasks 42 to 46). He also asked whether the guidance for other trackers needs references or scripts of its own: a reference, and no script (DEC-060, task 41). Then he asked that Claude can make the same export as the page (DEC-054, task 47).

The audit found that a person had to look at what Claude should have looked at, and that nothing but a file could bring a list back. Peter decided that Claude works from the History (DEC-055), that the JSON export is whole (DEC-056), that every change is backed up by whoever makes it (DEC-057), and that a damaged list comes back in its own page (DEC-058). Those are tasks 48 to 52, and all of it comes before the last audit (task 45), so that one audit sees the finished skill.

On 2026-12-19 he found that a card in the Status view put the priority beside the due date when the to-do had no steps. He asked that the card is built like a list card, with the same steps (DEC-062, task 53). He approved it as one task, blocked by 24 and 37. While he tried it, the arrows beside the heading left no room for the step's words on that card. He decided that the steps part places its buttons by a responsive option (DEC-064), and that this belongs to task 53. The new card made the Status view with 300 to-dos open in about 450 ms instead of 330 (RES-016). Peter decided that the Status view draws only the cards near the screen, as the List view does, that Done has no button for more, and that the heading of the lane in sight stays under the names of the columns (DEC-065). That is task 54, after task 53, and it takes over the speed of task 53.

Before the release, Peter asked that a list made by an older release is brought up to date by a script before the new skill changes it. RES-017 looked at how others version stored data and generated files. He decided that the page is built again only when it changed, that documents change only with their format, and that nothing else happens before that (DEC-066). Those are tasks 56 and 57, which he approved as two tasks in this order.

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
| 18 | Prove one write from the page | task | resolved | — | a1a13ca94facc3f4d4a0b79f94fdd5778248f9b3; tried in a published page, RES-008 has the findings |
| 19 | Rename the skill to todos | task | resolved | — | bcad4a5aa87571e19cef68916082a26b7014c928; `bun run check` and `bun run validate` pass |
| 20 | Hold a list in the page's database | task | resolved | 18, 19 | ba737748457d25d9b26df6dcc2edfa41b0a7288f; `bun run check`: 384 pass; a saved page database reads back |
| 21 | Save what a person changes | task | resolved | 20 | ba737748457d25d9b26df6dcc2edfa41b0a7288f; `bun run check`: 384 pass; each kind of change made on the sample page and read back from its database |
| 22 | Show the whole History and no sync | task | resolved | 20, 21 | ba737748457d25d9b26df6dcc2edfa41b0a7288f; `bun run check`: 384 pass; seen in Chrome at 360 and 1440 px, with a change from Claude on an open detail view |
| 23 | Rewrite the skill for one live list | task | resolved | 20 | ba737748457d25d9b26df6dcc2edfa41b0a7288f; `bun run check`: 384 pass; `todos` ranks first for its prompts, an independent audit against agent-skills has no open finding |
| 24 | Checkpoint: the page and Claude change the same list | checkpoint | resolved | 21, 22, 23, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39 | f837b26cb0291acfe588e9eaaaba65f354cc520c; `bun run check`: 408 pass; Peter used the sample page and said yes to the review and the release on 2026-12-19 |
| 25 | Review, release and clean up | task | resolved | 21, 22, 23, 24 | 3a55d3aea00101f6c51a9f665df7d80a8a60832d; v0.2.0 released, CI green, `todos@acmelabs` and `todos@todos` installed from the public repositories; the old test items deleted |
| 26 | Turn outside blockers into to-dos | task | resolved | 20, 21 | ba737748457d25d9b26df6dcc2edfa41b0a7288f; `bun run check`: 384 pass; seen in Chrome |
| 27 | Keep the old and the new values of each action | task | resolved | 20, 21, 26 | ba737748457d25d9b26df6dcc2edfa41b0a7288f; `bun run check`: 384 pass; 3,000 entries measured in Chrome |
| 28 | Show what an action blocked and unblocked | task | resolved | 27 | ba737748457d25d9b26df6dcc2edfa41b0a7288f; `bun run check`: 384 pass; seen in Chrome on both sides |
| 29 | Revert an action from its History entry | task | resolved | 27, 28 | ba737748457d25d9b26df6dcc2edfa41b0a7288f; `bun run check`: 384 pass; seen in Chrome, also with the keyboard |
| 30 | Teach the skill the new History | task | resolved | 23, 27, 29 | ba737748457d25d9b26df6dcc2edfa41b0a7288f; `bun run check`: 384 pass; RES-009 has the test runs, and a change and its revert were written to a real page |
| 31 | Tell Claude everything that happened between two messages | task | resolved | 27, 30 | ba737748457d25d9b26df6dcc2edfa41b0a7288f; `bun run check`: 384 pass; 20 actions arrived with one message of Peter |
| 32 | Explain the page in a help dialog | task | resolved | 20 | ba737748457d25d9b26df6dcc2edfa41b0a7288f; `bun run check`: 384 pass; each key tried in Chrome |
| 33 | Change the status by dragging | task | resolved | 21 | ba737748457d25d9b26df6dcc2edfa41b0a7288f; `bun run check`: 384 pass; each move tried in Chrome, two on the sample page |
| 34 | Work on a to-do in the Status and the Deps view | task | resolved | 21, 33 | 079358b8b528560216a54d62d1350423ebb6c39d; `bun run check`: 388 pass; each menu, step and column tried in Chrome |
| 35 | Collapse a column, and open a to-do with a click anywhere | task | resolved | 34 | f9b623d4d82268460e468258a1d1982831c34d68; `bun run check`: 388 pass; each column, drag, control and tooltip tried in Chrome, and 37 entries of the sample page scrolled to the end |
| 36 | Sort by status, and label each group | task | resolved | 34 | f9b623d4d82268460e468258a1d1982831c34d68; `bun run check`: 388 pass; each sort seen in Chrome at 390 and 1440 px, 300 to-dos open as fast as before |
| 37 | Group the Status view | task | resolved | 35 | 9c98d4268237081ed9ee9aa81b59534813c8734b; `bun run check`: 396 pass; each grouping and each kind of drag tried in Chrome |
| 38 | Add what a to-do blocks from its detail view | task | resolved | 21 | 9c98d4268237081ed9ee9aa81b59534813c8734b; `bun run check`: 396 pass; adding, removing, cancel and undo tried in Chrome from both sections |
| 39 | Make one open blocker enough, and no step stand alone | task | resolved | 38 | f837b26cb0291acfe588e9eaaaba65f354cc520c; `bun run check`: 408 pass; the drag that Peter reported is refused in Chrome |
| 40 | Export the to-dos from the page | task | in-progress | 24, 39 | — |
| 41 | Say in the skill how to make a list from another tracker | task | resolved | 24, 39 | c39912f4b3e79cfae40ae84194523acf27964a2e; DEC-060, and evals 12 and 13 |
| 42 | Write down what agent-skills asks of a skill | task | resolved | 24, 39 | 74c54aa537258477336a10b923aaf75b843892aa; RES-013: 63 rules and 59 patterns, each with its source, found by a script |
| 43 | Audit the skill against that list | task | resolved | 24, 42 | 2afcef8216c337639bb973df01150c312c9438f5; RES-014: 9 fails, all about patterns |
| 44 | Fix what the audit found | task | resolved | 24, 43 | 25e678a884a15b9d2b85feeca08dd8e538f425b2; `bun run check`: 559 pass; every fail, fact and passage of RES-014 fixed |
| 45 | Audit the finished skill again, and run all evals | task | resolved | 24, 41, 44, 47, 48, 49, 50, 51, 52 | 25e678a884a15b9d2b85feeca08dd8e538f425b2; RES-014: no item fails; RES-009: all 15 cases held; `check:skill` passes |
| 46 | Bring the rest of the repository in line with the skill | task | resolved | 24, 45 | 25e678a884a15b9d2b85feeca08dd8e538f425b2; every tracked file compared, `bun run check` and `brain check` without a finding |
| 47 | Let Claude make the same export as the page | task | resolved | 24, 52 | 150bf6b092b2d03b92ea8b24698adf569f540afd; DEC-054, one test compares both files, and eval 11 |
| 48 | Let Claude work out what follows from the History | task | resolved | 24, 39 | 150bf6b092b2d03b92ea8b24698adf569f540afd; DEC-055, and evals 5 and 9 |
| 49 | Let the script prepare a change | task | resolved | 24, 48 | 150bf6b092b2d03b92ea8b24698adf569f540afd; DEC-059, and a change written to a real page |
| 50 | Back up every change | task | resolved | 24, 49 | 150bf6b092b2d03b92ea8b24698adf569f540afd; DEC-057, with backups by the page and by Claude on a real page |
| 51 | Restore a damaged list in its own page | task | resolved | 24, 50 | 150bf6b092b2d03b92ea8b24698adf569f540afd; DEC-058, with a ruined and a deleted to-do brought back on a real page |
| 52 | Make the JSON export whole, and read it back | task | resolved | 24, 48 | 150bf6b092b2d03b92ea8b24698adf569f540afd; DEC-056, with the round trip of a list that has every fact |
| 53 | Give a card in the Status view the facts and the steps of a list card | task | resolved | 24, 37 | bf473d4 after 566a492, 7130067, a0dff4a, 5c7d0ca, d606c29, d4c0cc0, 3a8d40b, 90cf23b; `bun run check`: 565 pass, and the 4 failures that main has too; seen in Chrome at desktop and 375 px; five-axis review, its findings fixed |
| 54 | Draw only the cards of the Status view near the screen | task | resolved | 53 | aa1ca29 after 12ca548, 5941e9f, 0ea3224, c821aed, 216ee70, c4b3335, 00760a2; `bun run check`: 574 pass, and the 4 failures that main has too; 300 to-dos open in 245 ms and every search ends within 158 ms (RES-016); seen in headless Chrome at 1280 and 390 px; five-axis review, its findings fixed |
| 55 | Turn the arrow of a closed lane | task | resolved | 54 | ae04f1f after fcbeba3; `bun run check`: 576 pass, and the 4 failures that main has too; the design system's button moves `aria-expanded` off its element (RES-018); seen in headless Chrome in the heading and the lane bar, also with reduced motion; five-axis review, its findings fixed |
| 56 | Stamp a list, and upgrade it before any change | task | resolved | — | 13121a7 after a2d071c; `bun run check`: 596 pass, and the 4 failures that main has too; `upgrade` tried on saved lists with no stamp, the current one, a newer format and a damaged one; five-axis review, its findings fixed |
| 57 | Tell the agent to upgrade first, and guard a newer format in the page | task | resolved | 56 | b51f7a3 after 513a689, 5d37d2f; `bun run check`: 606 pass, and the 4 failures that main has too; behavioral eval 16 passed 6 of 6; a newer stamp refused a change in the preview; RES-019 has the republish trial; five-axis review, its findings fixed |
| 58 | Let restore bring back a lost meta/list before the upgrade | task | resolved | 57 | 00d5058 after 4b90b0e; `bun run check`: 608 pass, and the 4 failures that main has too; `restore` tried on an older list and on a stamped list with an older page, both without `meta/list`; five-axis review, its findings fixed |
| 59 | Install from the ACMElabs marketplace only | task | resolved | — | b854052 after 4e162da; `bun run check`: 607 pass, and the 4 failures that main has too; `bun run validate` passed on `plugin/` alone; five-axis review, its findings fixed |
| 60 | Tell people on todos@todos to move, one release before task 59 | task | resolved | — | 0bb4a64 on `todos-at-todos-moves`, cut from main; `bun run validate` passed on the marketplace and the plugin; five-axis review, its findings fixed |

## Parallel waves
| Wave | Rows |
|---|---|
| 1 | 40 |

Critical path, 1 row: 40.

Files that more than one task in a wave touches: none.

Phases that share a wave: none.

## Risks
| Risk | Impact | Mitigation |
|---|---|---|
| The page's write merges in another way than Claude's | high | Task 18 tries it in a published page before anything is built on it |
| A chat without the skill changes a to-do and leaves no History entry | medium | The notice in the list says how both go into one write; the skill is turned on in Peter's account |
| A chat writes a to-do that breaks the format | medium | `change` refuses it before it is written (DEC-059); the page draws what is left and names it; `restore` brings back the version before (DEC-058) |
| The page is deleted, and the list with it | high | A JSON export of every to-do brings it back (DEC-056), and Claude makes one when asked |
| A backup is wrong or missing when it is needed | high | Nobody puts one together by hand, a damaged to-do is never backed up, and the page makes what is missing when it opens (DEC-057) |
| An agent follows instructions hidden in a to-do | high | The skill treats the words of a list as data |
| A public repository holds real to-dos | high | Invented samples only, checked before each push |
| An agent writes a wrong old value, and a revert brings it back | medium | The page compares each entry with the one before it, and offers no revert where they disagree (DEC-040) |
| A revert changes several to-dos and the connection goes in between | low | The to-do itself is saved first, and the message names what was not saved |
| The design system loads slowly or not at all | medium | The placeholders stay for at most 4 seconds, and then the list shows as plain text |

## Open questions
None.
