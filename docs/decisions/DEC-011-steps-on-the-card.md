---
id: DEC-011
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: SPEC-001
evidence: []
decided: 2026-12-18 by Peter
---
# DEC-011: A card opens to all its steps, and a detail to its history

A to-do with more than one step shows all of them on its card, in a collapsible section that starts closed. Wherever the steps show together, they are the same stepper, on the card and in the detail. Closed, the card shows only the next step with a checkbox, so that the list stays quick to scan and a tick stays one click. A detail shows its to-do's history as the design system's timeline, also in a collapsible section.

Status shows as a colored dot with its word, on the card and in the detail. Priority stays a pill, so that the two never look alike. What a to-do waits on, what blocks it and what it is needed for stand in a small data list, so that a card shows all of them. The header of a detail holds the title, the status and the priority. It stays in view while the detail scrolls, and closes with an icon.

Peter asked for all of this, and left open whether the steps should collapse. This replaces the part of DEC-008 that kept the steps off the card; the rest of DEC-008 stands.

## Considered options

- Every step always in sight: a to-do with five steps pushes the next to-do off the screen.

## Consequences

- The page's copy holds the newest 500 History rows instead of 50, so that a to-do's history goes back far enough. Older rows are in the doc, and the page says so. A sync run adds its rows as a document of its own, because it would have to write all 500 again to change that one.
