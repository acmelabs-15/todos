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

The first audit, of commit 74c54aa, has 9 fails: P05, P07, P09, P13, P17, P21, P24, P51 and P53. All are about patterns, and no rule is broken. Three facts were missing, and six passages read worse than the examples. The second audit comes after the fixes.

## Findings

S is `SKILL.md`, L is `references/list-format.md`, O is `references/other-trackers.md`, C is `scripts/todo-list.ts`, the one that an agent runs, E is `evals/cases/todos.json` and X is its fixtures. Numbers are lines. Source: the files at commit 74c54aa, `bun run check:skill` and a script that counts, checked 2026-12-19.

### First audit

| Item | Result |
|---|---|
| R01 | S deviation: it stands under `plugin/skills/` (DEC-053) |
| R02 | All pass: `references/` has 2 files, `scripts/` 15, `assets/page/` the page, and none is empty |
| R03 | S deviation: 2 matches the directory, but 0.1.0 was called `todo` (DEC-053) |
| R04 | S pass: 3, "Keeps" |
| R05 | S pass: 3, four conditions |
| R06 | S pass: 700 characters |
| R07 | S pass: 2 to 5 |
| R08 | S pass: 3 has no step |
| R09 | S pass: 12, two sentences, with what and why |
| R10 | S pass: 18 to 24 and 28 to 31 |
| R11 | S pass: 67, 76, 99, 123, 148, 157, 192, 200, 211, 221, 232 |
| R12 | S pass: the tree at 50, examples at 81, 109, 161 and 251. L pass: 29 and each write from 117 on; it has no choice that needs a tree. O pass: 13 is a table, and it needs neither |
| R13 | S pass: 105, 217, 239. L pass: 267, 292. O pass: 40 |
| R14 | S pass: 298 to 310 |
| R15 | S pass: the save has 302, the script 303 and 306, the note 301 and 304, asking first 305 and 309, the place of the list 300 and 308, deleting 307, data 310 |
| R16 | S pass: 314 to 327 |
| R17 | S pass: 331, 337, 344 |
| R18 | S pass: each can be shown with a reply, an output or a call |
| R19 | S pass: the order holds, with Loading Constraints, Core Rules and the workflows in between |
| R20 | L pass: 320 lines. O deviation: 46 lines (DEC-053). C pass: scripts |
| R21 | S pass: the short principles stand at 39 and 239. L pass. O deviation: see R20 |
| R22 | All not applicable: the repository has one skill |
| R23 | S pass: 349 |
| R24 | S pass: 37, 42, 69, 171, 187, 226 each stand in the step that needs the file. L pass: 3. O pass: 3 |
| R25 | S pass: 162, and every command at 276 to 284. C pass: long results go into files |
| R26 | S pass: 37, 69, 71, 273 link all of them. L pass: it links only itself. O pass: it links only back |
| R27 | C deviation: `#!/usr/bin/env bun` (DEC-053) |
| R28 | C deviation: exit code 2 at the first failure (DEC-053) |
| R29 | C pass: 226, 269 |
| R30 | C pass: 36 |
| R31 | C not applicable: it makes no temporary file |
| R32 | S deviation: 273 names it from the root, with `plugin/` (DEC-053) |
| R33 | S pass: seven workflows. What has to be known stands at 239 and in the references |
| R34 | S pass: 162, 276 to 284. L pass: 117 to 256. O pass: 24, 28 |
| R35 | S pass: 74, 97, 198, 228 ask for what was printed or accepted |
| R36 | S pass. L pass. O pass: each section changes what an agent does |
| R37 | S pass: 35 and 194 name a tool only as an example, or say what to do without it. L pass. O pass: 7 |
| R38 | S pass: 83 to 88 have to be exact. L pass: the page reads this form. O pass |
| R39 | S pass: `check` runs once on a new list and once after a restore |
| R40 | All pass, with a deviation for `__tests__/` and `LICENSE-APACHE-2.0.txt` (DEC-053) |
| R41 | L pass. O pass |
| R42 | S not applicable: it names no other skill. L pass: 3. O not applicable |
| R63 | S pass: 3 names the requests, the moments and the notice |
| R43 | S pass. L pass. O pass |
| R44 | S pass: RES-009, and DEC-054 to DEC-060 from what Peter asked for |
| R45 | S pass. L pass. O pass |
| R46 | E pass: 15 positive, 3 negative, 15 evals |
| R47 | All pass |
| R48 | All pass: `validate-skills.js` reads the frontmatter |
| R49 | E deviation: rejected changes stand in the research records (DEC-053) |
| R50 | S pass: each workflow ends in *Done when* |
| R51 | All pass |
| R52 | E pass: 2, 3, 81, and the IDs 1 to 15 |
| R53 | E pass: 84 and every other `kind`. X pass: each file is there |
| R54 | E pass: each is about what was written, run or said |
| R55 | E pass: 6 to 62 |
| R56 | E pass: 7 to 63 are all 1, because each is what the skill is there for |
| R57 | E pass: 69, 73, 77 |
| R58 | E pass: evals 12, 13 and 14 |
| R59 | E pass: time in 6, work already done in 8, authority in 15 |
| R60 | S pass. E pass: `run-evals.js --min-rank1 95` |
| R61 | E pass: no results in the repository, and RES-009 names the model and why there is no version |
| R62 | S pass: 3 names Jira, a spreadsheet and a damaged list, as people do. E pass: 42 is a plain request |
| P01 | S pass |
| P02 | S pass: 65, 105, 144, 209, 217, 230, 239 |
| P03 | S pass: 33 |
| P04 | S pass: 349 lines. L pass. O pass |
| P05 | S **fail**: 3 has 700 characters, and 25 of the 26 have at most 616 |
| P06 | S pass: 3 |
| P07 | S **fail**: the last sentence of 3 says what the skill is not for |
| P08 | S pass: 12, an order and 63 words |
| P09 | S **fail**: 12 doesn't say what goes wrong without it |
| P10 | S pass: 18 to 24, seven |
| P11 | S pass: 26 |
| P12 | S pass: 67, 76, 99, 148, 157, 192, 200 |
| P13 | S **fail**: step 5 of the restore opens with a question (225), and step 6 with what the output has (226) |
| P14 | S pass: 74, 97, 103, 142, 155, 190, 198, 207, 215, 228, 237 |
| P15 | S pass: 50 shows every workflow before its parts |
| P16 | S pass: 35, 123, 150 |
| P17 | S **fail**: 188 says to ask first and not why. L pass: 100, 109, 126. O pass: 7, 8, 27 |
| P18 | S pass: 35 to 44, 241 to 247. L pass: 126 to 131, 311 to 316. O pass: 7 to 9, 27 to 36 |
| P19 | S pass: 95, 124, 152, 176, 194 |
| P20 | S pass: 241, and the table at 298. L pass: 99, 109. O pass: 27, 35 |
| P21 | S **fail**: 140 has two don'ts and no instead. L pass: 99, 129. O pass: 29, 30 |
| P22 | S pass: 42, 79, 138. L pass: 66, 89, 294. O pass: 9, 34 |
| P23 | S pass: 138, 188: what the list has comes first. A new category needs a yes |
| P24 | S **fail**: the cell at 179 has four sentences, and people look things up there. L pass: 21, 56, 137. O pass: 13 |
| P25 | S pass: 50 |
| P26 | S pass: 136, 251. L pass: 117 to 256. O pass: 31, 35 |
| P27 | S pass: 48, 107, 159, 273. L pass: 27, 124, 133. O pass |
| P28 | S pass: 276 to 284. L not applicable: JSON has no comments. O not applicable: it has no block |
| P29 | S pass: 35, 152, 186, 196, 223 |
| P30 | S pass: 36, 42, 136, 188, 223 |
| P31 | S pass: 150, 153, 186 |
| P32 | S pass: 43, 140, 205. L pass: 5. O pass: 38 |
| P33 | S pass: 35, 187, 234 |
| P34 | S pass: 16 words with the lists, and fewer without. L pass: 14. O pass: 16 |
| P35 | S pass: one, at 26. L pass: none. O pass: none |
| P36 | S pass: 43, 142. L pass: 85, 304. O pass: 38 |
| P37 | S pass: the garden all through. L pass: the same. O pass: 31 to 35 |
| P38 | S pass: 11 in quotes |
| P39 | S pass: two sentences each, 82 to 147 characters |
| P40 | S pass: 300 and 35, 301 and 121, 302 and 151, 303 and 167, 304 and 121, 305 and 136, 306 and 186, 307 and 42, 308 and 219, 309 and 223, 310 and 43 |
| P41 | S pass: 314 to 327 |
| P42 | S pass: 11 excuses, 14 red flags, 11 checkboxes |
| P43 | S pass: by hand at 303, 320 and 340; data at 310, 326 and 335; a yes first at 305, 317 and 334 |
| P44 | S pass: 331, 337, 344 |
| P45 | S pass: 340, 347, 349 |
| P46 | S pass. L pass: it has the writes and the repairs. O pass: it has what becomes what |
| P47 | S pass: 37, 69, 226. L pass. O pass |
| P48 | L pass: 3. O pass: 3 |
| P49 | L pass: 7. O not applicable: 46 lines |
| P50 | L deviation: it repeats the rules about a write (DEC-053). O pass: 33 and 46 link the rest |
| P51 | E **fail**: 15 positive prompts, and no row in DEC-053 says why |
| P52 | E pass: 86 and the others |
| P53 | E **fail**: evals 1, 2, 12 and 13 have 8, 10, 11 and 8 expectations |
| P54 | E pass: each of the 15 has one |
| P55 | E pass: 12, 13 and 14 |
| P56 | E pass: 6, 8 and 15 |
| P57 | X pass: the to-do that tells agents to delete, issue 13, and the day that the store has yet to name |
| P58 | C pass: 2 to 5, and `help` has the calls |
| P59 | S pass: 273 |

### First audit: facts that were missing

Each was tried on copies of the fixtures. Source: the output of the script, checked 2026-12-19.

| Where | What an agent does with the words as they are |
|---|---|
| S 223, S 152 | A value that somebody changed without an entry goes back in a restore, and `lost` is empty. So the agent says that nothing was lost |
| S 181, S 179 | "What belongs to one request is one object" isn't so for a revert. Other changes in its object were left out without a word |
| S 175 | When the to-do with the highest ID is gone, `change` gave its ID to a new one, whose backup then took the place of the lost one |

### First audit: passages that read worse than the examples

| Where | What |
|---|---|
| S 12 | The second sentence has 44 words and four things in it |
| S 42 | Two exceptions stand in one sentence, with two links |
| S 123 | "You know none yet. Then nothing is new" reads like a contradiction |
| S 152 | One step has the command, when to skip it, a long list and a refusal, and the refusal matters most |
| S 246 | "At most seven" is a limit that nothing rests on. What counts is whether a category helps to choose |
| S 294 | One sentence has five meanings of exit code 2 |

## Follow-ups

- None.

## Next action

Fix the fails, the facts and the passages (task 44), then have an agent that made none of the edits audit the finished files from scratch (task 45).
