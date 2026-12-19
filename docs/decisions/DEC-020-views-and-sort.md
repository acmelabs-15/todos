---
id: DEC-020
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: SPEC-001
evidence: []
decided: 2026-12-18 by Peter
---
# DEC-020: Three views, and a menu that sorts the list

The views are List, Status and Deps. They were Order, Board and Map, and Peter asked for names that say what each one shows. Dates is gone: it was the same list, sorted another way. List now has a Sort button beside the Filters button, with Priority, Status, Due date and Title. Priority is the order of DEC-007.

Each group of cards has a label over it: the priority, the status, when it is due, or the first letter. Peter asked for that, in the look of the labels in a menu. At first there was none, because the single heading Next 7 days had looked like a filter that hid the rest. With a label over every group, nobody can take one for a filter. A blocker stands under the priority of what it holds up, because it counts as urgent as that (DEC-007). What is done stands last under Done in every sort.

A section Order in the same menu turns a sort around: Ascending, which it starts with, or Descending. What is done, and what has no date in the sort by due date, stays at the end in both, because nobody looks for that first. To-dos with the same value stay in the order of DEC-007 in both, so by priority a blocker still stands before what waits for it in the same group.

A to-do keeps its place and its label while a person works, also when a change would move it.

A button stands only in a view that uses it. Sort is in List, Group in Status (DEC-045), and Filters in both. Deps shows everything that is still in the way, so only the category and the search narrow it. In Status the menu has no statuses, because each has a column that can be collapsed (DEC-043). A filter that was set stays set, and works again in the other two. A button that a view has no use for leaves no gap: the views and the buttons stay together at the end of the toolbar.

This replaces the names of the views in DEC-008 and DEC-012, and the Dates view of DEC-008.

## Considered options

- Keep the filters on in Deps without their button: to-dos would be missing, and nothing would say why.
- Sort the cells of the Status view too: each holds a few to-dos, and their order by priority is what one looks for there.
