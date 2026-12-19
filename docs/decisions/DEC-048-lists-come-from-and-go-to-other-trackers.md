---
id: DEC-048
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-001#01
evidence: []
decided: 2026-12-19 by Peter
---
# DEC-048: A list can come from another tracker, and go into one

A to-do is much like a task elsewhere: it has a status, a priority, steps, and what blocks it. So the skill says how to make a list from something that exists already, and how to put a list into it. Both ways cover Jira (a sprint, a board or a backlog), GitHub issues, a brain spec and a brain idea.

Peter decided this when he was asked what an exported list is for. His words: "the export would be used to do the same exact type of thing - an import to other sources".

## Considered options

- A backup on the page: Claude already gives a copy that can bring the list back.
- A document or PDF to read: the page itself can be shared, and claude.ai exports it as Markdown.
- A spreadsheet: nobody needs it now.
