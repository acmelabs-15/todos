---
id: DEC-015
status: superseded by DEC-023
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: SPEC-001
evidence: []
decided: 2026-12-18 by Peter
---
# DEC-015: One set of buttons moves through a to-do's steps

A to-do shows one of its steps at a time, as "**Step 3 of 4** Screw the frames together". The same three buttons stand under it on a card and in the detail view, and they act on that step: Complete step, Previous and Next. On a done step, Complete step turns into Reopen step. Completing a step moves on to the next one. Previous and Next only look, and change nothing.

The line opens the stepper, which shows all steps and marks the shown one. A click there moves to a step, too. The buttons stay in place above it. Complete step is solid blue, because it is what a person came to do, and the other two are outlined icons with tooltips.

Peter found the earlier card confusing: closed, it had a checkbox for the next step under "2 of 4 steps done", and open, it had other buttons. This replaces that part of DEC-011.

## Considered options

- Previous also reopens the step before: one click on the way to look at something would change the doc.
- A checkbox for each step: it needs no Previous and Next, but a closed card and an open one would again work in two ways.
