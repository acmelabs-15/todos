---
id: DEC-037
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: false
from: user
evidence: []
decided: 2026-12-19 by Peter
---
# DEC-037: A due date that is close has the warning color

A due date that is one to three days away is amber, which is the design system's warning color. Today and late stay red, and everything later is gray. The words say it too: "In 2 days (Mon, Dec 21)". A to-do that is done has no color.

Peter asked for the color. Three days is our choice: it is long enough to still do something about it, and short enough that most of a list stays gray. `CLOSE_DAYS` holds the number.
