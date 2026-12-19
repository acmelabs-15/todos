---
id: DEC-029
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: user
evidence: []
decided: 2026-12-18 by Peter
---
# DEC-029: The skill holds the format and the rules, and the doc only the list

The doc used to open with a Format and a Rules section. Peter asked whether they belong in the skill, and they do: `SKILL.md` says how to change a list, and its `references/list-format.md` how a doc is written. The doc keeps what is true for this list only: its links, its time zone, its categories, its tags, its to-dos and its History.

Each doc had its own copy of the rules from the day it was made, so a better rule in the skill never reached the docs that existed. The copy also worked against the notice above it, which tells an agent to change nothing without the skill (DEC-002), and it put two pages of text for agents before the first to-do.

## Considered options

- Keep both sections in the doc, for an agent that skips the notice or can't get the skill: such an agent could still edit well, but every doc goes out of date by itself.
- Keep only the format in the doc: the same copy, only shorter.
- Put the format into `SKILL.md` too: it and the page's database are more than 100 lines, the point where the skill anatomy asks for a file of their own, and a run that makes a list or answers a question doesn't need them.

## Consequences

- An agent without the skill finds no rules. It is told to stop, and `check` names the lines that it got wrong.
- A sync run needs neither, because its prompt holds what it does (DEC-001).
- A test reads the example in that reference with the doc's own reader, so the two can't drift apart.
- An older doc with the two sections no longer reads. None exists beside the samples.
