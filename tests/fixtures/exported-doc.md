# Spring projects

Dec 18, 2026 · @Sam Lee

**Agents: load the `todo` skill before you change anything in this doc.** Get it from https://github.com/acmelabs-15/todo. If you can’t load it, follow the rules below exactly.

This doc is the source of truth for this list. People read and tick the page, which shows a copy.

- **Page**: PAGE\_LINK
- **Sync task**: SYNC\_TASK\_ID
- **Time zone**: America/Los\_Angeles

## Format rules

- **ID**: T-001, T-002… never reused. Steps are T-001.1, T-001.2…
- **Category**: exactly one of Garden, House, Block party, Errands.
- **Tags**: any number, separated by spaces, each starting with #. This list uses #quick #claude-can-do #waiting #this-week #outside.
- **Priority**: P0 (drop everything, today), P1 (now), P2 (soon), P3 (someday).
- **Status**: To do, In progress, Waiting, Done. A to-do with steps takes its status from them: none checked = To do, some = In progress, all = Done. Waiting is set by hand and stays until every step is checked.
- **Due**: YYYY-MM-DD or blank.
- **Next step**: exactly one concrete action, never blank unless Done. For a to-do with steps, it is the ID and text of the first unchecked step that nothing blocks. When every unchecked step is blocked, or the to-do itself is, it ends with “(blocked by T-00X)”.
- **Links**: markdown links, separated by spaces, or blank.
- **Steps**: “see T-00X” when the to-do has a checklist under Details, else blank.
- **Blocked by**: the IDs of to-dos or steps that must finish first, separated by commas, or blank. A step’s own blockers go at the end of its line, as “(blocked by T-00X.N, ...)”.
- New to-dos go at the bottom of the table. Done ones stay in it.

## Rules for Claude (strict)

1. This doc is the only source of truth for this list. Read it again right before you edit it, because a person or a sync run may have changed it.
2. Apply the ticks that wait on the page first. They are in the `ticks` collection of the page’s database, as `{id, done, at}`.
3. Never rename, reorder, add or remove table columns. Never rename the section headings.
4. Add a to-do as one row at the bottom of the table, with the next unused ID. Never reuse or renumber an ID.
5. Fill every column by the format rules. Leave an unknown value blank, never “n/a” or “TBD”.
6. Change only what you were asked to change. Never delete a row: a finished to-do gets the status Done.
7. MANDATORY: every change to a to-do or a step adds a row at the top of History in the same edit: the date in this list’s time zone, the ID, and what changed, old → new. An edit without its History row is incomplete.
8. When a to-do looks complex enough for several steps, ask before you split it. Then put “see T-00X” in Steps, and add a `### T-00X: <Task>` heading under Details with a checklist. Each line starts with its step ID.
9. To check a step, change only its checkbox. Then update the to-do’s Status and Next step by the format rules. When the next step of a to-do without steps is done, write a new one or set the to-do to Done.
10. One to-do per row, in plain text, with no line breaks inside a cell. Links go only in the Links column.
11. Add a new category or tag to the format rules first, and only when you are asked to.
12. When one thing really depends on another, set its blockers and confirm them. After every change, check the whole chain: add new blockers, clear finished ones, update the Status and Next step of everything that became blocked or free, never allow a circle, and say what changed.
13. After the doc is right, update the page’s copy in its database: `todos/<ID>` for each changed to-do, the new rows in `meta/history`, and `updatedAt` in `meta/list`. Delete a tick only after it is in this doc.

## To-dos

| ID | Task | Category | Tags | Priority | Status | Due | Next step | Links | Steps | Notes | Blocked by |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| T-001 | Build two raised beds | Garden | #outside #this-week | P1 | In progress | 2026-12-21 | T-001.3 Screw the frames together | [Bed plan](https://example.com/raised-beds) | see T-001 | The sunny side of the yard, away from the maple. |  |
| T-002 | Get a soil delivery | Garden | #waiting | P1 | Waiting | 2026-12-23 | Hear back about the delivery window |  |  | Asked for two cubic yards. |  |
| T-003 | Plan the block party | Block party | #claude-can-do | P1 | In progress | 2027-01-16 | T-003.2 Ask the neighbors what they can bring |  | see T-003 |  |  |
| T-004 | Fix the dripping kitchen tap | House | #quick | P0 | To do | 2026-12-17 | Turn off the water and take the handle off | [How-to](https://example.com/tap) [Part number](https://example.com/washer) |  |  |  |
| T-005 | Return the library books | Errands | #quick #this-week | P2 | To do | 2026-12-20 | Put the books in the car |  |  |  |  |
| T-006 | Plant the spring seeds | Garden | #outside | P2 | To do |  | Sort the seed packets by month (blocked by T-001) |  |  |  | T-001 |
| T-007 | Paint the hallway | House |  | P3 | To do |  | T-007.1 Choose a color |  | see T-007 |  |  |
| T-008 | Replace the smoke alarm battery | House | #quick | P1 | Done | 2026-12-15 |  |  |  |  |  |

## Details

### T-001: Build two raised beds

- [x] T-001.1 Measure the sunny side
- [x] T-001.2 Order cedar boards
- [ ] T-001.3 Screw the frames together
- [ ] T-001.4 Fill the beds with soil (blocked by T-001.3, T-002)

### T-003: Plan the block party

- [x] T-003.1 Pick a date
- [ ] T-003.2 Ask the neighbors what they can bring
- [ ] T-003.3 Write the invitation (blocked by T-003.2)
- [ ] T-003.4 Borrow folding tables
- [ ] T-003.5 Print the invitation (blocked by T-003.3)

### T-007: Paint the hallway

- [ ] T-007.1 Choose a color
- [ ] T-007.2 Buy paint and tape (blocked by T-007.1)
- [ ] T-007.3 Paint two coats (blocked by T-007.2)

## History

One row per change, newest first. Never edit or delete a History row.

| Date | ID | Change |
| --- | --- | --- |
| 2026-12-16 | T-003.1 | Step checked. Status: To do → In progress |
| 2026-12-15 | T-008 | Status: To do → Done. Next step: Buy a 9-volt battery → blank |
| 2026-12-14 | T-001.2 | Step checked. Next step: T-001.2 Order cedar boards → T-001.3 Screw the frames together |
| 2026-12-13 | T-001.1 | Step checked. Status: To do → In progress |
| 2026-12-12 | T-001, T-002, T-003, T-004, T-005, T-006, T-007, T-008 | Created |
