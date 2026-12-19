---
id: RES-014
status: in-progress
kind: research
from: SPEC-001#43
date: 2026-12-19
---
# RES-014: How the skill does against the agent-skills checklist

## Question

Which items of RES-013 does each file of the skill pass, and which does it fail? The answer is enough when every item has a result for each file that it is for, and when a second audit by somebody who made none of the edits finds no fail.

## Answer

The first audit, of commit 85d0474, has 17 fails. 13 are in `SKILL.md`, and the others in the list format, the script and the evals. The table after it names 9 passages that keep the rules and still read worse than the examples. The second audit comes after the fixes.

## Findings

Numbers are lines. S, F, C, A, E and X are the files as RES-013 names them. C is `scripts/todo-list.ts`, the one that an agent runs, when no other name stands there. "n/a" has its reason. Source: the files at commit 85d0474, `bun run check:skill` and the counts of RES-013, checked 2026-12-19.

### First audit: the rules

| Item | Result |
|---|---|
| R01 | S pass, with `plugin/` before `skills/` (DEC-053) |
| R02 | All pass: `references/` has one file, `scripts/` twelve, `assets/page/` the page, and none is empty |
| R03 | S pass: 2, and released under this name |
| R04 | S pass: 3 |
| R05 | S **fail**: 3. Three conditions, but none for an export, which the skill handles at 189 |
| R06 | S pass: 591 characters |
| R07 | S pass: 2 to 5 |
| R08 | S pass: 3 has no step |
| R09 | S **fail**: 12 to 14 are five sentences |
| R10 | S **fail**: 20 to 31 have triggers and exclusions, but no trigger for an export |
| R11 | S pass: 60, 69, 90, 114, 127 to 170 |
| R12 | S **fail**: the tree at 48 has no branch for an export. F pass: 26 |
| R13 | S pass: 197. F pass: 261, 280 |
| R14 | S pass: 248 |
| R15 | S **fail**: 152 says not to complete what is blocked. That is worth skipping, and no row answers it |
| R16 | S pass: 265 to 273 |
| R17 | S pass: 277 |
| R18 | S pass: 279 to 285 name a write, an output or the reply |
| R19 | S pass |
| R20 | F pass: 294 lines. C pass: runs by itself |
| R21 | S pass. F pass: what every run needs stands in `SKILL.md` |
| R22 | All n/a: one skill, so nothing is shared |
| R23 | S pass: 285 lines |
| R24 | S pass: 140 names the moment. F pass |
| R25 | S pass: 71. C pass |
| R26 | S pass: 140, 64. F pass: links only itself |
| R27 | C deviation: 1 (DEC-053) |
| R28 | C pass: 167 ends at the first failure, as `set -e` does |
| R29 | C pass: 166 |
| R30 | C pass: 47 |
| R31 | C n/a: it writes no temporary file |
| R32 | S deviation: 231 names it from the root, with `plugin/` (DEC-053) |
| R33 | S pass |
| R34 | S pass: 234. F pass: 137 and after it give each write |
| R35 | S pass: 277 |
| R36 | S **fail**: Bun 1.5 stands three times, at 5, 36 and 231. F pass, with a deviation for the few rules that `SKILL.md` has too (DEC-053) |
| R37 | S pass: 35 has names only as examples. F pass. C **fail**: 19 and 98 name a tool of one agent |
| R38 | S pass. F pass: an exact write is the goal here, because the page reads it |
| R39 | S pass: one `check` |
| R40 | All pass, with a deviation for `__tests__/` (DEC-053) |
| R41 | F pass |
| R42 | S n/a: it needs no other skill. F pass: 3, with the deviation of R36 |
| R43 | S pass. F pass |
| R44 | S pass: RES-009, and Peter's own lists |
| R45 | S pass but for R36. F pass |
| R46 | E pass: 11 positive, 3 negative, 7 evals |
| R47 | All pass |
| R48 | All pass: `validate-skills.js` reads the frontmatter |
| R49 | E deviation: what didn't work stands in RES-009 (DEC-053) |
| R50 | S pass: each way through it ends with a *Done when* |
| R51 | All pass |
| R52 | E pass: 2 |
| R53 | E pass: 38. X pass: each named file is there |
| R54 | E pass |
| R55 | E pass |
| R56 | E pass: `top_k` is 1 for all, which asks for more than the rule does |
| R57 | E pass: 23 |
| R58 | E pass: 60 |
| R59 | E pass: 119 has time, and an order to take the short way |
| R60 | S and E pass: 100 % rank first, and no description is 50 % alike |
| R61 | E pass: RES-009 names the model, and why there is no version |
| R62 | S **fail**: the description has no word for an export. "Export my to-dos to Jira" ranks first only for its "to-dos". E **fail**: no prompt tries it |

### First audit: the patterns

| Item | Result |
|---|---|
| P01 | S pass: 10, 16, 246, 263, 275 |
| P02 | S pass: 33 |
| P03 | S pass. F pass. `skill-style.test.ts` checks both |
| P04 | S **fail**: 12 opens with "This skill keeps" |
| P05 | S **fail**: 28 and 29 don't say what takes over |
| P06 | S pass: the headings of R11. "Use the Note from the Page" and "Answer a Question" have short numbered steps under one heading, as `observability-and-instrumentation` does |
| P07 | S pass: 62, 71, 130 |
| P08 | S pass: 40. F pass: 99 |
| P09 | S pass: 40. F pass: 125 |
| P10 | S **fail**: 179 has "short" and "a long one", while 131 has the number |
| P11 | S pass: 199. F pass: 108 tells what a wrong value does |
| P12 | S pass: 207. F pass: each write |
| P13 | S pass: 48, with the gap of R12 |
| P14 | S pass: each *Done when* |
| P15 | S pass: 155 |
| P16 | S pass: 42. F pass: 5 |
| P17 | S pass, 13 words on average. F pass. Some sentences are in the table below |
| P18 | S and F pass: no word in capitals |
| P19 | S and F pass: the garden in spring |
| P20 | S pass: 49 to 109 characters |
| P21 | S **fail**: 12 excuses. 9 red flags and 7 checkboxes are in the range |
| P22 | S **fail**: the note from the page, reading the to-do first, the `review`, `check` and "nothing is ever deleted" each lack one or two of the three |
| P23 | S pass |
| P24 | S **fail**: 277 has one list for a change and for a whole list |
| P25 | S pass: 154, 193. F pass |
| P26 | F **fail**: 3 says what it is and has a Table of Contents, but not that a reader opens only the section that they need |
| P27 | F pass, with the deviation of R36 |
| P28 | S pass. F pass |
| P29 | C pass: 3 |
| P30 | S pass: 231 |
| P31 | E **fail**: 26 and 30 have nothing in common with a to-do list, so they are no near miss |

### First audit: passages that read worse than the examples

| Where | What |
|---|---|
| S 60, 90, 127 | The headings say "it", and only the section before tells what that is |
| S 125 | A rule for one case stands before the steps that it is about |
| S 187 | The order to save a copy comes first, and the first case under it needs none |
| S 142 | Five bold labels with a colon read like a form, while the next list has rules |
| S 152 | One bullet has six sentences and two questions |
| S 202 | One sentence has three orders |
| S 115 | What is missing and how to read it stand in one line |
| S 234 | The script that the skill runs most has no link |
| F 83 | The heading names three things, and the first sentence says "them" |

## Follow-ups

- None.

## Next action

Fix the fails and the passages (task 44), then have an agent that made none of the edits audit the finished files from scratch (task 45).
