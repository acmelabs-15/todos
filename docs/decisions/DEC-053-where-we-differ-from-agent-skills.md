---
id: DEC-053
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: false
from: user
evidence: [RES-013, RES-014]
decided: 2026-12-19 by Peter
---
# DEC-053: Where the skill differs from agent-skills, and why

The skill follows the rules of addyosmani/agent-skills and reads like its skills. Where a rule of this repository says something else, ours comes first, and the difference stands here. When two of their documents disagree, their `skill-anatomy.md` counts.

| Their rule | What we do | Why |
|---|---|---|
| A script starts with `#!/bin/bash` and `set -e` | `todo-list.ts` starts with `#!/usr/bin/env bun`, and ends with exit code 2 at the first failure | Everything is written for Bun (DEC-004). Status on stderr and JSON on stdout are the same |
| Their checks run on Node | `check:skill` runs them with Bun | The same (DEC-004) |
| A skill stands under `skills/` in the root, and the path of a script starts there | It stands under `plugin/skills/` | People install `plugin/` and nothing else (DEC-030) |
| Files in a skill have names in lowercase with hyphens | Tests stand in `__tests__/` beside the code, and a vendored package keeps its license as `LICENSE-APACHE-2.0.txt` | DEC-009, and `check:skill` leaves the tests out. People look for a license under that name |
| The name of a skill never changes once it is released | 0.1.0 was called `todo` | Peter renamed it after its first release (DEC-034). It stays `todos` from here on |
| What a skill says stands in one place | `list-format.md` repeats what `SKILL.md` says about a write, what is data, and what a to-do is | An agent without the skill reads that file alone, sent by the notice of a list (DEC-002) |
| A supporting file has more than 100 lines | `other-trackers.md` has 52 | Only a list that starts from a tracker needs it (DEC-060), so it stays out of `SKILL.md`, which every run reads |
| A skill has 3 to 7 prompts that have to reach it | `todos.json` has 15 | People ask for a list in many ways, and each branch of the description has one of its own. They run in a second and cost nothing |
| A change that the evals reject gets a row in their ledger `skill-impact.md` | It stands in the research record of the runs, such as RES-009 | That ledger is for a catalog with many authors. Here the research records do the same |

## Considered options

- Bash scripts beside the ones in Bun: two copies of the rules about a list, and one would fall behind.
- A `skills/` folder in the root with a link to it: people would install the tools for contributors too.

## Consequences

- An audit against RES-013 counts these as deviations and not as fails.
- A new difference gets a row here in the same commit.
