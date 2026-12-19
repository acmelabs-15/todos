---
id: DEC-026
status: proposed
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: SPEC-001
evidence: [RES-005, RES-006]
decided: 2026-12-18 by Peter
---
# DEC-026: How a long list is drawn

Proposed: the List view is one list, however long it is. A to-do far from the screen holds only its title and its words as plain text, and becomes a whole card when it comes near. There are no pages and no library.

Peter asked whether to have pages or TanStack Virtual, and has not chosen yet. Until he does, the page has pages of 25, with the page in the address, such as `#page=2`.

A person scans a to-do list from the top, jumps to something they remember, and checks things off. That asks for one list to scroll, a search that finds everything, and a quick start. RES-006 has the measurements.

## Considered options

- Pages: they cut one list into parts that mean nothing to a person, and the browser's search and a screen reader only know the current part. Drawing 25 whole cards is also the slowest of the three.
- TanStack Virtual: it solves lists that are too long to have in the page at all, with many thousands of rows. Here 1000 to-dos fit as plain text. Without them in the page, the browser's search finds only what is on the screen.
