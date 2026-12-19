---
id: DEC-005
status: accepted
kind: architecture
adr-test:
  hard-to-reverse: true
  surprising: true
  real-trade-off: true
from: user
evidence: []
decided: 2026-12-18 by Peter
---
# DEC-005: The doc holds facts only, one section for each to-do

Peter asked for the best Claude Doc for this job, and dropped support for his current To-dos doc. He decides later how to move it over.

Each to-do is one heading with its facts and its steps under it, or with a checkbox of its own when it has no steps (DEC-024). Status, next step and "blocked" are never written down, because the steps and blockers decide them. A finished blocker stays in place.

His current doc writes those down, in a table of 12 columns and a separate Details section. A check of it found next steps that no longer matched their steps. With facts only, checking a step changes one checkbox and adds one History row, so there is nothing to forget, and an undo needs no repair.

## Considered options

- Keep the current 12-column table: one tick changes up to five cells, and most cells are blank.
- A table of facts, with the steps apart: easy to scan, but each to-do stands in two places.
- History in a tab of its own: the doc stays shorter, but one change then edits two tabs.

## Consequences

- An agent that reads the doc works out the status itself. The doc's Format section says how, and the skill's script does it.
- The page carries the same rules as the script.
