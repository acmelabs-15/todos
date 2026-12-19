---
id: DEC-002
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: false
from: user
evidence: []
decided: 2026-12-18 by Peter
---
# DEC-002: Both artifacts tell an agent to load the skill first

An agent can open the doc or the page without knowing the skill exists. Both carry the same notice, where it is read first: stop until the `todos` skill is loaded, ask the person whether to install it from its repository when it is missing, and change nothing without it. An agent that can't get the skill tells the person so.

The notice stands as the first words of the doc, at the top of the page's code, in its footer, and in its database. It is no guarantee, because an agent may skip words in a page. So the skill's reader names every line of the doc that breaks the format. The format itself stands in the skill and not in the doc (DEC-029). Only the sync run goes on without the skill, because its prompt holds all it needs.
