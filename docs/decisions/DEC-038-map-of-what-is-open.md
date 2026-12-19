---
id: DEC-038
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: user
evidence: [RES-002]
decided: 2026-12-19 by Peter
---
# DEC-038: Deps shows all that is still in the way, and the rest in a table

The Deps view draws an arrow from everything that a to-do still waits for. An arrow goes away when its blocker is done, also when that was only one step. When only some steps wait, the arrow says so: "for step 4". Something outside the list is on the map too, because a to-do would be Blocked there with nothing to show why. One order that holds up two to-dos stands there once.

A category or the search picks the to-dos, and each brings in what it waits for and what waits for it. One from another category says which.

Under the map, No dependencies is a section with a count and the table that the detail view has for blockers. It shows the first ten, and a button shows the rest.

The map is as high as it needs to be. The arrows go to the right, or down where that shows more, such as on a phone. It starts with everything in sight. When that would be too small to read, it starts at 70% with the first to-dos, and Fit shows the rest.

Peter asked for a map that is as clear as possible, and found the sentence under it confusing. It said "4 to-dos are not on the map" and not which ones.

## Considered options

- Put the to-dos without an arrow on the map as well: they take the room that the arrows need, and say nothing there.
- Leave out an arrow that follows from two others: fewer lines, but then the map and the detail view would not say the same.
- A map for each group of linked to-dos: each has its own buttons to zoom, and most groups are two to-dos.
