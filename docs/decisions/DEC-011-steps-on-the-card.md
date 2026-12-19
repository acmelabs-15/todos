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

Status is a badge with a dot and its word. Priority is a badge without a dot, on the other side of the title. A due date is a badge too, and red only when it is today or late. Category and tags are the design system's tags. What a to-do waits on and its links stand in a small data list.

What blocks a to-do and what it blocks are sections with a list each, called Blocked by and Blocks, with a count. They start closed on a card and open in the detail view. A blocked step names its blocker also on a closed card, because a button that is off has to say why.

The header of the detail view holds the title, the status and the priority. It stays in view while the detail scrolls, and closes with an icon.

Peter asked for all of this, and left open whether the steps should collapse. This replaces the part of DEC-008 that kept the steps off the card; the rest of DEC-008 stands.

## Considered options

- Every step always in sight: a to-do with five steps pushes the next to-do off the screen.

## Consequences

- The page's copy holds the newest 500 History rows instead of 50, so that a to-do's history goes back far enough. Older rows are in the doc, and the page says so. A sync run adds its rows as a document of its own, because it would have to write all 500 again to change that one.
