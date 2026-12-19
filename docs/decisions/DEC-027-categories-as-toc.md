---
id: DEC-027
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: false
from: SPEC-001
evidence: []
decided: 2026-12-18 by Peter
---
# DEC-027: The categories are a table of contents

The sidebar shows the categories with the design system's table of contents. Each entry has the number of open to-dos behind its name. Peter asked for this component.

That component follows headings on the page: it links to each one and marks the one in view. So each category has a heading over the list that only a screen reader gets, and only the chosen category's heading is there. The component then marks the right entry by itself.

A category has an address of its own, such as `#category-Garden`, so that Back, a reload and a bookmark work for it too.

## Considered options

- Buttons of our own, as before: they looked like no other part of the design system, and the category was not in the address.
