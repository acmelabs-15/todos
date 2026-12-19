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

The views are List, Status and Deps. They were Order, Board and Map, and Peter asked for names that say what each one shows. Dates is gone: it was the same list, sorted another way. List now has a Sort button beside the Filters button, with Priority, Due date and Title. Priority is the order of DEC-007. Each is one list with no heading over it, because the button says how it is sorted. Headings such as Next 7 days looked like a filter that hid the rest.

A button stands only in a view that uses it. Sort is in List, and Filters in List and Status. Deps shows everything that is still in the way, so only the category and the search narrow it. Status has a column for every status, so its menu has no statuses to choose (DEC-042). A filter that was set stays set, and works again in the other two. A button that a view has no use for leaves no gap: the views and the buttons stay together at the end of the toolbar.

This replaces the names of the views in DEC-008 and DEC-012, and the Dates view of DEC-008.

## Considered options

- Keep the filters on in Deps without their button: to-dos would be missing, and nothing would say why.
- Sort the cells of the Status view too: each holds a few to-dos, and their order by priority is what one looks for there.
