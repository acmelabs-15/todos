---
id: DEC-002
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: false
from: user
evidence: [RES-008]
decided: 2026-12-18 by Peter
---
# DEC-002: The list tells an agent to load the skill first

An agent can open the page without knowing that the skill exists. A notice tells it: load the `todos` skill before you change this list, and when you don't have it, ask the person whether you may install it from its repository.

The notice stands at the top of the page's code, in its footer, and first in the database, in `meta/list`. There it says more, because that is where a chat without the skill makes its change, such as a voice call: how to write one change and its History entry together, with two examples, and to change nothing else. A test reads those examples as the page does.

It used to tell an agent without the skill to change nothing at all. In a test, a new chat with only the link read that, changed the to-do anyway because the person had asked, and left no History entry (RES-008). A notice that says how to do it right gets a right change.
