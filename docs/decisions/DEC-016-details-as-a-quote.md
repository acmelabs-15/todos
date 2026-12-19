---
id: DEC-016
status: accepted
kind: decision
adr-test:
  hard-to-reverse: true
  surprising: false
  real-trade-off: true
from: SPEC-001
evidence: [RES-003]
decided: 2026-12-18 by Peter
---
# DEC-016: Details are markdown, and stand in the doc as a quote

Details, called notes before, hold whatever else is worth knowing about a to-do, as paragraphs, lists, bold words and links. In the doc they stand under the facts as a quote. In the detail view they have a section of their own, which shows its start and opens to the rest when it is long. Cards don't show them.

Peter asked for a section that can hold more than one line of plain text. The doc reader is strict (DEC-005), so it has to tell details from steps, facts and headings, and a quote does that: each of its lines starts with `>`. Claude Docs gives such a quote back with its paragraphs, lists and links (RES-003).

## Considered options

- Keep one line of plain text: the simplest, but a list of materials or two paragraphs don't fit.
- A heading for the details of each to-do: a heading or a checkbox inside the details would look like the doc's own.
