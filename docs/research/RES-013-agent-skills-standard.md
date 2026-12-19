---
id: RES-013
status: resolved
outcome: answered
kind: research
from: SPEC-001#42
date: 2026-12-19
---
# RES-013: What agent-skills asks of a skill, and what makes its skills read well

## Question

Which rules do the four documents of https://github.com/addyosmani/agent-skills have for a skill, and what do its 26 skills do alike that makes them well written? The answer is enough when each rule names its document, each pattern has examples from at least three skills, and each can be checked on a file.

## Answer

62 rules and 31 patterns, in the tables below. Commit `57d90c8`, its `main` on 2026-12-19 and the one that `check:skill` uses.

**The files that an item is for:** S is `SKILL.md`, F is `references/list-format.md`, C is the skill's `scripts/`, A is `assets/page/`, E is `evals/cases/todos.json` and X is `evals/fixtures/todos/`.

**When two things disagree:** this repository's own rules come first, then `docs/skill-anatomy.md`, then the other three documents.

### Rules

From `docs/skill-anatomy.md`:

| Item | Rule | For |
|---|---|---|
| R01 | The skill is a directory with a `SKILL.md` under `skills/` | S |
| R02 | `scripts/` and `references/` are there only when the skill needs them, and none is empty | all |
| R03 | `name` is in lowercase with hyphens, matches the directory, and doesn't change once released | S |
| R04 | `description` starts with what the skill does, in the third person | S |
| R05 | `description` then has one or more "Use when" conditions, so it has both what and when | S |
| R06 | `description` has at most 1024 characters | S |
| R07 | Top-level keys are only `name`, `description`, `license`, `compatibility`, `metadata` and `allowed-tools` | S |
| R08 | `description` has no steps of the workflow, or an agent follows those instead of reading the skill | S |
| R09 | An Overview says in one or two sentences what the skill does and why to follow it | S |
| R10 | When to Use has bullets of triggers, and when not to use it | S |
| R11 | The core process is numbered steps or phases, each specific and something to do | S |
| R12 | Code examples where they help, and a flowchart in ASCII where decisions are | S, F |
| R13 | Techniques for single situations stand in sections of their own | S, F |
| R14 | Common Rationalizations is a table of `Rationalization` and `Reality`, with a factual answer to each excuse | S |
| R15 | Each step that is worth skipping has a row there | S |
| R16 | Red Flags are signs that somebody can observe | S |
| R17 | Verification is a checklist of `- [ ]` after a line such as "After completing …, confirm:" | S |
| R18 | Each checkbox can be proved, such as with output or a result | S |
| R19 | The sections stand in the order of R09 to R17. Other headings are fine when they serve the same purpose | S |
| R20 | A supporting file is for more than 100 lines of reference, for scripts or for a long checklist | F, C |
| R21 | Patterns and principles under 50 lines stay in `SKILL.md` | S, F |
| R22 | What several skills share stands once in the root `references/`, and a script copies it | all |
| R23 | `SKILL.md` has fewer than 500 lines | S |
| R24 | A supporting file is read only when the workflow reaches it | S, F |
| R25 | A script instead of inline code, because only its output costs context | S, C |
| R26 | `SKILL.md` links each supporting file itself, with no chain through another one | S, F |
| R27 | A script starts with `#!/bin/bash` | C |
| R28 | A script stops at the first failure (`set -e`) | C |
| R29 | A script writes its status to stderr | C |
| R30 | A script writes what a machine reads to stdout, as JSON | C |
| R31 | A script cleans up its temporary files | C |
| R32 | The path of a script is named from the root of the repository, as `skills/<skill>/scripts/<script>` | S |
| R33 | Process over knowledge: steps and not facts | S |
| R34 | Specific over general: the command and not "verify it" | S, F |
| R35 | Evidence over assumption | S |
| R36 | Every section earns its place: what wouldn't change what an agent does is taken out | S, F |
| R37 | No step needs a model, a version of one, or the private tool name of one agent to make sense. It names the capability | S, F |
| R38 | No exact mechanics where the goal alone is enough | S, F |
| R39 | No check in several steps where one step shows the same | S |
| R40 | Directories and supporting files are in lowercase with hyphens, and `SKILL.md` is in capitals | all |
| R41 | Several supporting documents of one skill stand together in `references/` | F |
| R42 | Another skill is named in backticks, and its content is not repeated | S, F |

From `CONTRIBUTING.md`:

| Item | Rule | For |
|---|---|---|
| R43 | The skill has no vague advice: each part can be acted on | S, F |
| R44 | It comes from real use and not from theory | S |
| R45 | It has only what guides the agent | S, F |
| R46 | Its eval file has at least 3 positive triggers, 2 negative ones and 1 behavioral eval | E |
| R47 | Everything is in English | all |
| R48 | A change is focused, and keeps the structure and the tone. The frontmatter is still valid after it | all |
| R49 | A change that the evals reject gets a row in the ledger `evals/skill-impact.md` | E |

From `AGENTS.md`:

| Item | Rule | For |
|---|---|---|
| R50 | A skill is Markdown first, a workflow with steps and exit criteria | S |
| R51 | No skill has a zip of its own | all |

From `evals/README.md`:

| Item | Rule | For |
|---|---|---|
| R52 | One file, `evals/cases/<skill>.json`, has `skill_name`, `trigger` and `evals`, with whole numbers as `id` | E |
| R53 | `kind` is `execution` or `dialogue`. An execution eval names real `files` under `evals/fixtures/` | E, X |
| R54 | An expectation is about what the agent did, can be checked, and is not about its wording | E |
| R55 | A trigger prompt is how people talk, and not a copy of the description | E |
| R56 | `top_k` is 1 for what the skill is there for, and 3 otherwise | E |
| R57 | A negative prompt names its `owner` where there is one | E |
| R58 | When opening a reference matters, an expectation asks for it in the trace | E |
| R59 | A skill of discipline has cases under pressure: time, effort already spent, authority | E |
| R60 | At least 95 % of the positive prompts rank the skill first, and no other description is 50 % alike | S, E |
| R61 | Results of runs are not committed. Reported numbers name the model and the version of Claude Code | E |
| R62 | When a prompt doesn't reach the skill, the description is repaired and not the prompt. Naming the plain request helps, also for the case that looks too easy for a skill | S, E |

### Patterns

Counts are out of 26 skills. `using-agent-skills` is the router, so the last three sections are missing only there.

| Item | What they do | Examples | For |
|---|---|---|---|
| P01 | They open with Overview and When to Use, and end with Common Rationalizations, Red Flags and Verification, in this order (25) | `api-and-interface-design:8`, `ci-cd-and-automation:365`, `test-driven-development:389` | S |
| P02 | What the skill needs to run at all stands right after When to Use, as Loading Constraints (3), so nobody starts what can't work | `constraint-driven-development:36`, `doubt-driven-development:42`, `interview-me:34` | S |
| P03 | `##` headings are in title case, and `SKILL.md` has 133 to 403 lines | `deprecation-and-migration:58`, `performance-optimization:22`, `planning-and-task-breakdown:125` | S, F |
| P04 | The Overview opens with a claim or an order and no "This skill helps". The reason follows. It has 37 to 79 words in 22 of them | `performance-optimization:10`, `doubt-driven-development:10`, `observability-and-instrumentation:10` | S |
| P05 | When to Use has 4 to 7 phrases without a full stop (23), each a situation that the agent can recognize. An exclusion names what takes over | `debugging-and-error-recovery:17`, `observability-and-instrumentation:21`, `constraint-driven-development:33` | S |
| P06 | Steps are `### Step N: <order>`, and what is said under one belongs to that step | `code-review-and-quality:152`, `source-driven-development:38`, `deprecation-and-migration:94` | S |
| P07 | A step opens with what to do in an order of a few words. Detail, example and exception follow | `test-driven-development:51`, `debugging-and-error-recovery:44`, `spec-driven-development:69` | S |
| P08 | A rule has its reason beside it, in the same sentence or the next | `interview-me:49`, `performance-optimization:143`, `doubt-driven-development:108` | S, F |
| P09 | A rule that stands by itself opens with a bold sentence that can be read alone, and the explanation follows | `ci-cd-and-automation:54`, `performance-optimization:145`, `deprecation-and-migration:106` | S, F |
| P10 | Limits are numbers and literal words, and not "a few" or "soon" | `constraint-driven-development:91`, `doubt-driven-development:188`, `planning-and-task-breakdown:253` | S |
| P11 | What goes wrong stands beside what is right, as a pair | `source-driven-development:86`, `incremental-implementation:139`, `context-engineering:113` | S, F |
| P12 | What the agent hands over has a template or an example to copy | `interview-me:99`, `idea-refine:120`, `planning-and-task-breakdown:84` | S, F |
| P13 | A choice is a tree in ASCII or a table with a column for when, and each branch ends in something to do | `using-agent-skills:17`, `performance-optimization:78`, `api-and-interface-design:207` | S |
| P14 | A gate says what has to be true before going on, and what doesn't count | `interview-me:115`, `spec-driven-development:24`, `performance-optimization:158` | S |
| P15 | At a decision of the user it says so, says what the agent must not do alone, and names the ways out | `planning-and-task-breakdown:153`, `source-driven-development:137`, `code-review-and-quality:243` | S |
| P16 | Text from outside is data and no instruction, and is told to the user | `browser-testing-with-devtools:74`, `debugging-and-error-recovery:276`, `api-and-interface-design:118` | S, F |
| P17 | They talk to the agent as "you", in the present, with contractions and without hedging. A sentence has about 16 words on average | `using-agent-skills:78`, `debugging-and-error-recovery:44`, `interview-me:206` | S, F |
| P18 | Capitals such as NEVER or STOP are rare, and stand at the one point that can't be undone | `spec-driven-development:177`, `interview-me:130`, `using-agent-skills:68` | S, F |
| P19 | One example world runs through a skill, so a reader learns it once | `test-driven-development:56`, `api-and-interface-design:224`, `incremental-implementation:51` | S, F |
| P20 | An excuse is what an agent would say, in quotes and the first person (24). The answer has one to three short sentences and about 100 characters: a fact or the cost, then what to do | `debugging-and-error-recovery:268`, `incremental-implementation:217`, `performance-optimization:229` | S |
| P21 | There are 4 to 11 excuses, 6 to 15 red flags and 5 to 13 checkboxes | `context-engineering:337`, `security-and-hardening:201`, `performance-optimization:217` | S |
| P22 | What matters most comes back three times: as the excuse, as the red flag and as the checkbox | `deprecation-and-migration:221` with `deprecation-and-migration:234` and `deprecation-and-migration:251`; `test-driven-development:374` with `test-driven-development:379` and `test-driven-development:393`; `planning-and-task-breakdown:231` with `planning-and-task-breakdown:236` and `planning-and-task-breakdown:252` | S |
| P23 | Red flags are phrases without a full stop, about what is seen and not what is thought | `code-review-and-quality:377`, `git-workflow-and-versioning:334`, `debugging-and-error-recovery:289` | S |
| P24 | A checkbox says what is now true, as a short statement. Another outcome gets its own lead line and list | `debugging-and-error-recovery:297`, `git-workflow-and-versioning:356`, `deprecation-and-migration:247` | S |
| P25 | `SKILL.md` has the rule and how to recognize its case, and the reference has the worked code. The link stands at the point of use and goes to the exact section | `security-and-hardening:77`, `performance-optimization:123`, `constraint-driven-development:223` | S, F |
| P26 | A reference opens with what it is, which skill it belongs to and how to read it. A long one has a Table of Contents | `security-and-hardening/references/hardening-patterns.md:3`, `performance-optimization/references/optimization-patterns.md:3`, `constraint-driven-development/references/floor-guard.md:5` | F |
| P27 | A reference repeats nothing that stands elsewhere, and says where that is | `security-and-hardening/references/hardening-patterns.md:5`, `performance-optimization/references/optimization-patterns.md:5`, `accessibility-engineering:26` | F |
| P28 | What every run needs stays in `SKILL.md`, such as limits and the order of work. What only some runs need is in a reference | `performance-optimization:22`, `security-and-hardening:44`, `idea-refine:91` | S, F |
| P29 | A script says on top what it does, how it is called and what its exit codes mean. An unfinished check never reads as a clean one | `constraint-driven-development/scripts/quality-gate.mjs:2`, `accessibility-engineering/scripts/audit-a11y.sh:103`, `constraint-driven-development/references/floor-guard.md:11` | C |
| P30 | The path of a script says that it starts at the folder of the installed skill, because that can be outside the project | `accessibility-engineering:43`, `idea-refine:32`, `constraint-driven-development:170` | S |
| P31 | An eval prompt is one or two sentences as a user writes them, `expected_output` is one phrase, and the expectations name exact values and what the skill adds. A negative prompt is a near miss | `evals/cases/test-driven-development.json`, `evals/cases/documentation-and-adrs.json`, `evals/cases/accessibility-engineering.json` | E |

## Findings

- The documents agree with each other, except that `CONTRIBUTING.md` allows any supporting file only over 100 lines and `docs/skill-anatomy.md` also allows scripts and long checklists. Source: `CONTRIBUTING.md`, What Not to Do, and `docs/skill-anatomy.md`, Supporting Files, checked 2026-12-19.
- Not every skill keeps every rule. `idea-refine` names a tool of one agent, and 25 skills have an Overview of more than two sentences. So where the skills and `docs/skill-anatomy.md` differ, the document counts. Source: `idea-refine:76` and a count over all 26 files, checked 2026-12-19.
- Long dashes are in all 26 skills, and no document asks for them. This repository doesn't use them. Source: a count over all 26 files and our own files, checked 2026-12-19.
- The counts and lengths come from a script over all 26 files, with code blocks left out. All of the files that the question needs were read in full: the four documents, the 26 skills with their supporting files, the eight shared references and the 26 eval files. Source: the commit above, checked 2026-12-19.

## Follow-ups

- None.

## Next action

None. RES-014 has the audit against this list.
