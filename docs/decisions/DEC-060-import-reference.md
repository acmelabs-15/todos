---
id: DEC-060
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-001#06
evidence: [RES-011]
decided: 2026-12-19 by Claude, because Peter left it to it
---
# DEC-060: Lists from other trackers have a reference of their own and no script

`references/other-trackers.md` says what becomes of each fact of a Jira issue, a GitHub issue, a brain spec and a brain idea, and what to look for in any other source. `SKILL.md` sends an agent there when the to-dos already exist somewhere else. Peter asked whether importing needs references or scripts of its own.

A reference, because only some lists start that way, and the table is too long for a file that every run reads. No script, because each source comes in another form, through a connector, `gh` or a file, and the hard part is a judgment: what is one outcome, what is only a step, and what nobody needs. The result goes through `check` like every new list.

## Considered options

- A script for Jira's CSV file: it would save typing for one of the sources, and could not decide what belongs in the list.
- All of it in `SKILL.md`: most runs never need it.
- A file for each source: they share nearly everything, so the same rules would stand there four times.

## Consequences

- A list from a tracker is a copy from one moment. A sync stays an idea of its own (IDEA-003).
