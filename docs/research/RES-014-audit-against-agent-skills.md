---
id: RES-014
status: resolved
outcome: answered
kind: research
from: SPEC-001#43
date: 2026-12-19
---
# RES-014: How the skill does against the agent-skills checklist

## Question

Which items of RES-013 does each file of the skill pass, and which does it fail? The answer is enough when every item has a result for each file that it is for, and when a second audit by somebody who made none of the edits finds no fail.

## Answer

Since commit 9fee710 every file passes every item, or differs on purpose as DEC-053 says. An agent that made none of the edits went through all 122 items from scratch: 198 passes, 10 deviations, 18 that don't apply and no fail.

It took four audits. The first one found 9 fails in commit 74c54aa: P05, P07, P09, P13, P17, P21, P24, P51 and P53. The next two found one each, P24 and P27. All were about patterns, and no rule was ever broken. Each audit also tried the commands, and that is how faults in the skill and its script came to light.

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

### The audits after the first

A new agent did each one from scratch, on a copy, without reading the earlier ones. Source: their result files, checked 2026-12-19.

| Commit | Fails | What else it found |
|---|---|---|
| e7285be | P24: steps in the cells of the repair table in L | A step that only a damaged to-do has lost its blocker in a restore, and nothing said so |
| 3b90df6 | P27: O had no line before its lists and its table | An open page makes backups, so the second call for a long new list can be refused. Two sentences forbade by hand what a repair needs. Two checks didn't allow for a to-do that waits for an answer |
| 9fee710 | None | `restore` left out a to-do that is gone and waits for another one that is gone. The first steps of a finished to-do, and a Blocked one without steps, were not explained |

All of it is fixed in e4dc213. The last agent then held every line that had changed since against the checklist: no item fails there either. It damaged the sample list at random 2,980 times, and `restore` brought back all of it each time. It also found that a to-do whose blocker can't come back got an older version. That is fixed in 969ab46, with tests and 3,000 random runs, and Peter then asked for a review of it. That review found more cases where `restore` took an older version, or left something out of `cant`. So the choice was written anew: each version is judged by itself (DEC-058). The same agent reviewed that twice more and approved it at 8eabfb0. Its random tests break whole databases in eight ways, with missing and damaged backups too. Nothing goes wrong in them but for one thing that nobody can see: a category that no to-do has, taken out of the list without an entry, stays away.

While the second one ran, a behavior run showed that the skill held back more in a restore than DEC-058 wants, and that is fixed too (RES-009).

### Last audit

The numbers are lines of the files at commit 9fee710. Source: that audit, checked 2026-12-19.

| Item | S | list-format | other-trackers | Scripts | Page | Evals | Fixtures | Line or reason |
|---|---|---|---|---|---|---|---|---|
| R01 | pass |  |  |  |  |  |  | `plugin/skills/todos/SKILL.md`. That it stands under `plugin/` is in DEC-053, see R32 |
| R02 | pass | pass | pass | pass | pass | pass | pass | All folders are used, and no folder is empty |
| R03 | deviation |  |  |  |  |  |  | `todos` is right and matches its folder. 0.1.0 was called `todo`, DEC-053 |
| R04 | pass |  |  |  |  |  |  | Line 3: "Keeps a person's to-do list as …" |
| R05 | pass |  |  |  |  |  |  | Line 3: four sentences with "Use when", "Use before" |
| R06 | pass |  |  |  |  |  |  | 583 characters |
| R07 | pass |  |  |  |  |  |  | Lines 2 to 5: `name`, `description`, `license`, `compatibility` |
| R08 | pass |  |  |  |  |  |  | Line 3 names cases only |
| R09 | pass |  |  |  |  |  |  | Line 12: 2 sentences, what it does and what happens otherwise |
| R10 | pass |  |  |  |  |  |  | Lines 18 to 31 |
| R11 | pass |  |  |  |  |  |  | Lines 67 to 253: numbered steps, each with something to do |
| R12 | pass | pass | not applicable |  |  |  |  | S 52, 84, 111, 169, 268, 292. list-format 30, 118, 172. other-trackers: no code would help there |
| R13 | pass | pass | pass |  |  |  |  | S 229, 246, 255. list-format 267, 292. other-trackers 46 |
| R14 | pass |  |  |  |  |  |  | Lines 318 to 330 |
| R15 | pass |  |  |  |  |  |  | 11 rows, for saving, the note, `change`, the order to ask first, and restoring |
| R16 | pass |  |  |  |  |  |  | Lines 334 to 347 |
| R17 | pass |  |  |  |  |  |  | Lines 351 to 369 |
| R18 | pass |  |  |  |  |  |  | Proofs are the reply, `changed`, `files`, `check` and `git status` |
| R19 | pass |  |  |  |  |  |  | Lines 8, 14, 67, 255, 316, 332, 349: in this order |
| R20 |  | pass | deviation | pass |  |  |  | list-format has 320 lines. other-trackers has 52, DEC-053. The script is run |
| R21 | pass | pass | pass |  |  |  |  | No part under 50 lines stands in a file of its own |
| R22 | not applicable | not applicable | not applicable | not applicable | not applicable | not applicable | not applicable | There is one skill, so nothing is shared |
| R23 | pass |  |  |  |  |  |  | 369 lines |
| R24 | pass | pass | pass |  |  |  |  | S 37, 71, 174, 198, 242 send the agent there only in that case |
| R25 | pass |  |  | pass |  |  |  | S 169, 287. The script makes writes, page, restore and export |
| R26 | pass | pass | pass |  |  |  |  | S 37 and 71 link both, S 73 and 289 link the scripts. The references link only themselves and `SKILL.md` |
| R27 |  |  |  | deviation |  |  |  | `#!/usr/bin/env bun`, DEC-053 |
| R28 |  |  |  | deviation |  |  |  | Exit code 2 at the first failure, DEC-053. Tried with 9 wrong calls |
| R29 |  |  |  | pass |  |  |  | todo-list.ts 97 in saved.ts, 226 and 269: `console.error` |
| R30 |  |  |  | pass |  |  |  | todo-list.ts 36. Tried with every command |
| R31 |  |  |  | pass |  |  |  | It makes no temporary files. What it writes goes into the folder that the call names |
| R32 | deviation |  |  |  |  |  |  | Line 289: `<skill-dir>` is `plugin/skills/todos`, DEC-053 |
| R33 | pass |  |  |  |  |  |  | Steps in 67 to 253. The facts stand in list-format |
| R34 | pass | pass | pass |  |  |  |  | S 79, 155, 168. list-format 118, 300. other-trackers 24, 28, 41 |
| R35 | pass |  |  |  |  |  |  | Lines 76, 99, 202, 244: `check`, the database, `changed` |
| R36 | pass | pass | pass |  |  |  |  | Every section has something that an agent does otherwise without it |
| R37 | pass | pass | pass |  |  |  |  | S 35 names the capability first, and 206 says what to do when the tool differs. No model is named |
| R38 | pass | pass | pass |  |  |  |  | S 155 and 206: `limit` 1000 and one call each have their reason beside them |
| R39 | pass |  |  |  |  |  |  | `check` stands once in each workflow |
| R40 | pass | pass | pass | deviation | deviation | pass | pass | `__tests__/` in scripts and page, and `LICENSE-APACHE-2.0.txt`, DEC-053 |
| R41 |  | pass | pass |  |  |  |  | Both stand in `references/` |
| R42 | not applicable | pass | not applicable |  |  |  |  | list-format 3 names `todos` in backticks. The two others name no skill |
| R43 | pass | pass | pass |  |  |  |  | Each rule says what to do |
| R44 | pass |  |  |  |  |  |  | Peter decided DEC-054 to DEC-059 for his own lists, and DEC-053 names runs of the evals |
| R45 | pass | pass | pass |  |  |  |  | Read line by line, nothing else found |
| R46 |  |  |  |  |  | pass |  | 15 positive, 3 negative, 15 behavioral |
| R47 | pass | pass | pass | pass | pass | pass | pass | All English |
| R48 | pass | pass | pass | not applicable | not applicable | not applicable | not applicable | 9fee710 changes the skill's text and DEC-053 only, and the frontmatter is valid. It leaves scripts, page and evals alone |
| R49 |  |  |  |  |  | deviation |  | The research records take the place of the ledger, DEC-053 |
| R50 | pass |  |  |  |  |  |  | Markdown with steps and "Done when" |
| R51 | pass | pass | pass | pass | pass | pass | pass | No zip found |
| R52 |  |  |  |  |  | pass |  | Lines 2, 3, 81. `id` 1 to 15 |
| R53 |  |  |  |  |  | pass | pass | All `execution`. Every named file is there |
| R54 |  |  |  |  |  | pass |  | About ops, commands, files and what the reply says |
| R55 |  |  |  |  |  | pass |  | Lines 6 to 62 |
| R56 |  |  |  |  |  | pass |  | All 1, and each is what the skill is there for |
| R57 |  |  |  |  |  | pass |  | Lines 69, 73, 77 |
| R58 |  |  |  |  |  | pass |  | Evals 12, 13 and 14, first expectation |
| R59 |  |  |  |  |  | pass |  | Time in 6, effort in 8, authority in 15 |
| R60 | pass |  |  |  |  | pass |  | `run-evals.js --min-rank1 95` passes: 126 of 127 first in the whole catalog, and none of ours behind |
| R61 |  |  |  |  |  | pass |  | No results are committed, and `evals/` reports no numbers |
| R62 | pass |  |  |  |  | pass |  | Every prompt reaches the skill |
| R63 | pass |  |  |  |  |  |  | Cases and things are named. The 3 negative prompts go elsewhere |
| P01 | pass |  |  |  |  |  |  | Lines 8, 14, 316, 332, 349 |
| P02 | pass |  |  |  |  |  |  | "Create a List", "Change a List", "Restore a List" |
| P03 | pass |  |  |  |  |  |  | Line 33, right after When to Use |
| P04 | pass | pass | pass |  |  |  |  | Title case in all three. `SKILL.md` has 369 lines |
| P05 | pass |  |  |  |  |  |  | "Keeps a person's to-do list", 583 characters |
| P06 | pass |  |  |  |  |  |  | Make, change, copy or restore, and the notice are four |
| P07 | pass |  |  |  |  |  |  | None named. They stand in 26 to 31 |
| P08 | pass |  |  |  |  |  |  | "Keep a person's to-do list as one page", 60 words |
| P09 | pass |  |  |  |  |  |  | Line 12: "or you overwrite what the person just did" |
| P10 | pass |  |  |  |  |  |  | 7 phrases, 18 to 24 |
| P11 | pass |  |  |  |  |  |  | Lines 26 to 31, 4 cases |
| P12 | pass |  |  |  |  |  |  | Lines 69, 78, 101, 152, 164, 204, 212 |
| P13 | pass |  |  |  |  |  |  | Such as 80, 154, 166, 206, 214 |
| P14 | pass |  |  |  |  |  |  | "Done when" in 76, 99, 105, 146, 162, 202, 210, 219, 227, 244, 253 |
| P15 | pass |  |  |  |  |  |  | Lines 52 to 65 |
| P16 | pass |  |  |  |  |  |  | Lines 35, 71, 155 |
| P17 | pass | pass | pass |  |  |  |  | S 41, 46, 155, 200. list-format 100, 131. other-trackers 9, 34 |
| P18 | pass | pass | pass |  |  |  |  | S 35 to 46, 257 to 263. list-format 126 to 131. other-trackers 33 to 42 |
| P19 | pass |  |  |  |  |  |  | 50 in a call, 24 to-dos, 1000 documents, 3 versions |
| P20 | pass | pass | pass |  |  |  |  | S 257. list-format 99, 300. other-trackers 41 |
| P21 | pass | pass | pass |  |  |  |  | S 72, 103, 230. list-format 111, 300. other-trackers 35, 36, 40 |
| P22 | pass | pass | pass |  |  |  |  | S 42, 224, 236. list-format 89, 97, 100. other-trackers 40 |
| P23 | pass |  |  |  |  |  |  | Lines 97, 144, 200: what is there stays, and a new category needs a yes |
| P24 | pass | pass | pass |  |  |  |  | S 132, 176, 310. list-format 56, 137, 159. other-trackers 17. No steps in them |
| P25 | pass |  |  |  |  |  |  | Lines 52 to 65. Each branch ends in a section or an order |
| P26 | pass | pass | not applicable |  |  |  |  | S 84, 140, 169, 268. list-format 118 to 276. other-trackers: the template of the list is S 268 |
| P27 | pass | pass | pass |  |  |  |  | Nearly every block has one. The ones without are in the passages |
| P28 | pass | not applicable | not applicable |  |  |  |  | S 52 and 292. list-format has only JSON, which takes no comments, and other-trackers has no block |
| P29 | pass |  |  |  |  |  |  | Lines 36, 159, 195, 208 |
| P30 | pass |  |  |  |  |  |  | Lines 36, 43, 140, 200, 237 |
| P31 | pass |  |  |  |  |  |  | Lines 64, 154, 160, 237 |
| P32 | pass | pass | pass |  |  |  |  | S 45, 144, 217. list-format 5. other-trackers 44 |
| P33 | pass |  |  |  |  |  |  | Lines 35, 57, 105, 198, 244 |
| P34 | pass | pass | pass |  |  |  |  | 12 to 14 words on average (13.3, 12.3, 13.6). 80 contractions in all. One hedge, "maybe" in S 135 |
| P35 | pass | pass | pass |  |  |  |  | Only "NOT" in S 26 |
| P36 | pass | pass | pass |  |  |  |  | S 45, 144, 263. list-format 290, 303. other-trackers 39 |
| P37 | pass | pass | pass |  |  |  |  | S and list-format have one garden and house. other-trackers 37 and 41 have small ones of their own |
| P38 | pass |  |  |  |  |  |  | All 11 in quotes |
| P39 | pass |  |  |  |  |  |  | 1 to 3 sentences, 82 to 147 characters, 108 on average |
| P40 | pass |  |  |  |  |  |  | Their rules stand in 35, 123, 155, 41, 130, 140, 195, 42, 231, 237, 45 |
| P41 | pass |  |  |  |  |  |  | Lines 334 to 347 |
| P42 | pass |  |  |  |  |  |  | 11 excuses, 14 red flags, 11 checkboxes |
| P43 | pass |  |  |  |  |  |  | Using `change`: 323, 340, 360 |
| P44 | pass |  |  |  |  |  |  | Lines 351, 357, 364 |
| P45 | pass |  |  |  |  |  |  | Lines 353 to 369 |
| P46 | pass | pass | pass |  |  |  |  | S 37, 71, 174 have the rule. The full tables stand in the references |
| P47 | pass | pass | pass |  |  |  |  | S 37, 71, 198. list-format 3. other-trackers 3, 52 |
| P48 |  | pass | pass |  |  |  |  | Line 3 of both |
| P49 |  | pass | not applicable |  |  |  |  | list-format 7, with all 9 sections. other-trackers has 52 lines |
| P50 |  | deviation | pass |  |  |  |  | list-format repeats for an agent that has it alone, DEC-053. other-trackers links to the rule (44) |
| P51 |  |  |  |  |  | deviation |  | Short and real. 15 positive ones, DEC-053 |
| P52 |  |  |  |  |  | pass |  | One phrase in each of the 15 |
| P53 |  |  |  |  |  | pass |  | 4 to 7 in each, with exact values |
| P54 |  |  |  |  |  | pass |  | At least one in each of the 15 |
| P55 |  |  |  |  |  | pass |  | Evals 12, 13 and 14: "is read before" |
| P56 |  |  |  |  |  | pass |  | Evals 6, 8 and 15 |
| P57 |  |  |  |  |  |  | pass | Small lists. The traps stand in T-003, gate-done.json, issue 13 and WEB-9, and no file names them |
| P58 |  |  |  | pass |  |  |  | todo-list.ts 2 to 5 and 20 to 34. An unfinished `restore` gives 1, a list that can't be read gives 2 |
| P59 | pass |  |  |  |  |  |  | Lines 289 to 314 |

## Follow-ups

- None.

## Next action

None.
