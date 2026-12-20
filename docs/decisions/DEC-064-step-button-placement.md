---
id: DEC-064
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: SPEC-001#53
evidence: [RES-016]
decided: 2026-12-20 by Peter
---
# DEC-064: The steps part places its buttons by a responsive option

A card in the Status view is too narrow for the two arrows beside the heading of its steps: the heading kept "Step 2 of 3" and lost the step's words. Peter decided that the steps part gets an option for where its buttons go, with responsive values in the bands of the design system, as its layout components take them. In the heading they are the two joined arrows, as before (DEC-023). In the content they are two outline buttons, "Prev" and "Next", side by side and not joined. They stand in a stack and not in the design system's group, which measures its buttons after every change below it, also when they aren't attached (RES-016). They are as wide as their words, stand after the steps at the left, and are hidden with the steps while those are closed. The last step's button says "Complete", because it also finishes the to-do.

A card in the Status view always has the buttons in the content, so its heading has the whole width. A list card and the detail view have them in the heading, and on a phone in the content. This replaces the paragraph of DEC-023 that gave a phone two wide buttons under the heading, which took the whole width and stayed in sight while the steps were closed.
