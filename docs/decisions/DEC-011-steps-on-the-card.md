---
id: DEC-011
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: SPEC-001
evidence: [RES-004]
decided: 2026-12-18 by Peter
---
# DEC-011: A card opens to all its steps, and a detail to its history

A to-do with more than one step shows all of them on its card, in a collapsible section that starts closed. Wherever the steps show together, they are the same stepper, on the card and in the detail view. DEC-015 says how a person moves through them. The detail view shows its to-do's history as the design system's timeline, also in a collapsible section.

Status is a badge with a dot and its word. Priority is a badge without a dot, on the other side of the title. The due date and the category are badges too, and a due date is red only when it is today or late. Tags stay the design system's tags, so that `#quick` never looks like a category.

Everything that opens looks the same: a bold name, and a count in a badge. Blocked by, Blocks and Links are lists, closed on a card and open in the detail view. A link's row also names the site it leads to. History is a timeline, and starts closed. The steps have "Step 3 of 4" as their bold name, with the step's words after it. A blocked step names its blocker also on a closed card, because a button that is off has to say why.

The header of the detail view holds the title, the status and the priority. It stays in view while the detail scrolls, and closes with an icon.

Peter asked for all of this, and left open whether the steps should collapse. This replaces the part of DEC-008 that kept the steps off the card; the rest of DEC-008 stands.

## Considered options

- Every step always in sight: a to-do with five steps pushes the next to-do off the screen.

## Consequences

- The page's copy holds the newest 500 History rows instead of 50, so that a to-do's history goes back far enough. Older rows are in the doc, and the page says so. A sync run adds its rows as a document of its own, because it would have to write all 500 again to change that one.
