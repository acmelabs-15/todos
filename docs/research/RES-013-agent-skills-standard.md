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

Which rules do the four documents of https://github.com/addyosmani/agent-skills have for a skill, and what do its 26 skills do alike that makes them well written? The answer is enough when each rule names its document and line, each pattern has examples from at least five skills, and better from ten, and each can be checked on a file.

## Answer

63 rules and 59 patterns, in the tables below. They come from commit `57d90c8`, the `main` of 2026-12-19, which `check:skill` uses too.

**The files that an item is for:** S is `SKILL.md`, F is each file in `references/`, C is the skill's `scripts/`, A is `assets/page/`, E is `evals/cases/todos.json` and X is `evals/fixtures/todos/`.

**When two things disagree:** this repository's own rules come first, then `docs/skill-anatomy.md`, then the other three documents, then the patterns.

### Rules

From `docs/skill-anatomy.md`:

| Item | Rule | Line | For |
|---|---|---|---|
| R01 | The skill is a directory with a `SKILL.md` under `skills/` | 5 | S |
| R02 | `scripts/` and `references/` are there only when the skill needs them, and none is empty | 18, 116 | all |
| R03 | `name` is in lowercase with hyphens, matches the directory, and doesn't change once released | 32, 36 | S |
| R04 | `description` starts with what the skill does, in the third person | 33 | S |
| R05 | `description` then has one or more "Use when" conditions, so it has both what and when | 33 | S |
| R06 | `description` has at most 1024 characters | 33 | S |
| R07 | Top-level keys are only `name`, `description`, `license`, `compatibility`, `metadata` and `allowed-tools` | 34 | S |
| R08 | `description` has no steps of the workflow, or an agent follows those instead of reading the skill | 42 | S |
| R09 | An Overview says in one or two sentences what the skill does and why to follow it | 52, 85 | S |
| R10 | When to Use has bullets with what calls for the skill, and says what it is not for | 55, 88 | S |
| R11 | The core process is numbered steps or phases, each specific and something to do | 59, 91 | S |
| R12 | Code examples where they help, and a flowchart in ASCII where decisions are | 60 | S, F |
| R13 | Techniques for single situations stand in sections of their own | 63 | S, F |
| R14 | Common Rationalizations is a table of `Rationalization` and `Reality`, with a factual answer to each excuse | 67, 97 | S |
| R15 | Each step that is worth skipping has a row there | 99, 154 | S |
| R16 | Red Flags are signs that somebody can observe | 73, 102 | S |
| R17 | Verification is a checklist of `- [ ]` after a line such as "After completing …, confirm:" | 77 | S |
| R18 | Each checkbox can be proved, such as with output or a result | 105, 153 | S |
| R19 | The sections stand in the order of R09 to R17. Other headings are fine when they serve the same purpose | 46, 202 | S |
| R20 | A supporting file is for more than 100 lines of reference, for scripts or for a long checklist | 109 | F, C |
| R21 | Patterns and principles under 50 lines stay in `SKILL.md` | 114 | S, F |
| R22 | What several skills share stands once in the root `references/`, and a script copies it | 120, 126 | all |
| R23 | `SKILL.md` has fewer than 500 lines | 132 | S |
| R24 | A supporting file is read only when the workflow reaches it | 134, 155 | S, F |
| R25 | A script instead of inline code, because only its output costs context | 135 | S, C |
| R26 | `SKILL.md` links each supporting file itself, with no chain through another one | 136 | S, F |
| R27 | A script starts with `#!/bin/bash` | 142 | C |
| R28 | A script stops at the first failure (`set -e`) | 143 | C |
| R29 | A script writes its status to stderr | 144 | C |
| R30 | A script writes what a machine reads to stdout, as JSON | 145 | C |
| R31 | A script cleans up its temporary files | 146 | C |
| R32 | The path of a script is named from the root of the repository, as `skills/<skill>/scripts/<script>` | 147 | S |
| R33 | Process over knowledge: steps and not facts | 151 | S |
| R34 | Specific over general: the command and not "verify it" | 93, 152 | S, F |
| R35 | Evidence over assumption | 153 | S |
| R36 | Every section earns its place: what wouldn't change what an agent does is taken out | 156 | S, F |
| R37 | No step needs a model, a version of one, or the private tool name of one agent to make sense. It names the capability | 163 | S, F |
| R38 | No exact mechanics where the goal alone is enough | 167 | S, F |
| R39 | No check in several steps where one step shows the same | 168 | S |
| R40 | Directories and supporting files are in lowercase with hyphens, and `SKILL.md` is in capitals | 174 | all |
| R41 | Several supporting documents of one skill stand together in `references/` | 178 | F |
| R42 | Another skill is named in backticks, and its content is not repeated | 182 | S, F |
| R63 | `description` is specific: an agent picks the skill at the right moment, and leaves it alone otherwise | 133 | S |

From `CONTRIBUTING.md`:

| Item | Rule | Line | For |
|---|---|---|---|
| R43 | The skill has no vague advice: each part can be acted on | 33, 60 | S, F |
| R44 | It comes from real use and not from theory | 35 | S |
| R45 | It has only what guides the agent | 36 | S, F |
| R46 | Its eval file has at least 3 positive triggers, 2 negative ones and 1 behavioral eval | 44 | E |
| R47 | Everything is in English | 89 | all |
| R48 | A change is focused, and keeps the structure and the tone. The frontmatter is still valid after it | 69 | all |
| R49 | Before a change, the ledger `evals/skill-impact.md` is searched, and a change that the evals reject gets a row there | 67, 73 | E |

From `AGENTS.md`:

| Item | Rule | Line | For |
|---|---|---|---|
| R50 | A skill is Markdown first, a workflow with steps and exit criteria | 75 | S |
| R51 | No skill has a zip of its own | 91 | all |

From `evals/README.md`:

| Item | Rule | Line | For |
|---|---|---|---|
| R52 | One file, `evals/cases/<skill>.json`, has `skill_name`, `trigger` and `evals`, with whole numbers as `id` | 145 | E |
| R53 | `kind` is `execution` or `dialogue`. An execution eval names real `files` under `evals/fixtures/` | 44, 178 | E, X |
| R54 | An expectation is about what the agent did, can be checked, and is not about its wording | 178 | E |
| R55 | A trigger prompt is how people talk, and not a copy of the description | 181 | E |
| R56 | `top_k` is 1 for what the skill is there for, and 3 otherwise | 179 | E |
| R57 | A negative prompt names its `owner` where there is one | 179 | E |
| R58 | When opening a reference matters, an expectation asks for it in the trace | 50 | E |
| R59 | A skill of discipline has cases under pressure: time, effort already spent, authority | 52 | E |
| R60 | At least 95 % of the positive prompts rank the skill first, and no other description is 50 % alike | 189 | S, E |
| R61 | Results of runs are not committed. Reported numbers name the model and the version of Claude Code | 52, 125 | E |
| R62 | When a prompt doesn't reach the skill, the description is repaired and not the prompt. Naming the plain request helps, also for the case that looks too easy for a skill | 22, 181 | S, E |

### Patterns

An example such as `interview-me:34` is line 34 of `skills/interview-me/SKILL.md`. Other files have their whole path. The column Skills counts the different skills in the examples, or the different files for a reference, a fixture or a script. A number in brackets after a pattern is a count over all 26.

#### Structure

| Item | What they do | Skills | Examples | For |
|---|---|---|---|---|
| P01 | They open with Overview and When to Use, and end with Common Rationalizations, Red Flags and Verification, in this order (25 of 26; `using-agent-skills` only routes to the others) | 25 | `accessibility-engineering:88`, `api-and-interface-design:325`, `browser-testing-with-devtools:281`, `ci-cd-and-automation:365`, `code-review-and-quality:361`, `code-simplification:297`, `constraint-driven-development:271`, `context-engineering:328`, `debugging-and-error-recovery:264`, `deprecation-and-migration:209`, `documentation-and-adrs:289`, `doubt-driven-development:195`, `frontend-ui-engineering:316`, `git-workflow-and-versioning:318`, `idea-refine:165`, `incremental-implementation:213`, `interview-me:196`, `observability-and-instrumentation:199`, `performance-optimization:217`, `planning-and-task-breakdown:223`, `security-and-hardening:168`, `shipping-and-launch:295`, `source-driven-development:183`, `spec-driven-development:267`, `test-driven-development:365` | S |
| P02 | The sections between are named after what stands in them, and not just "Process" | 12 | `api-and-interface-design:20`, `ci-cd-and-automation:24`, `code-review-and-quality:22`, `debugging-and-error-recovery:23`, `deprecation-and-migration:23`, `documentation-and-adrs:23`, `git-workflow-and-versioning:16`, `shipping-and-launch:20`, `test-driven-development:38`, `spec-driven-development:22`, `planning-and-task-breakdown:22`, `security-and-hardening:21` | S |
| P03 | What has to be there before the work starts stands right after When to Use, so nobody starts what can't work | 6 | `constraint-driven-development:36`, `doubt-driven-development:42`, `interview-me:34`, `browser-testing-with-devtools:24`, `frontend-ui-engineering:20`, `test-driven-development:24` | S |
| P04 | `##` headings are in title case, and `SKILL.md` has 133 to 403 lines | 26 | `accessibility-engineering:22`, `api-and-interface-design:20`, `browser-testing-with-devtools:24`, `ci-cd-and-automation:24`, `code-review-and-quality:22`, `code-simplification:30`, `constraint-driven-development:36`, `context-engineering:20`, `debugging-and-error-recovery:23`, `deprecation-and-migration:23`, `documentation-and-adrs:23`, `doubt-driven-development:42`, `frontend-ui-engineering:20`, `git-workflow-and-versioning:16`, `idea-refine:20`, `incremental-implementation:21`, `interview-me:34`, `observability-and-instrumentation:25`, `performance-optimization:22`, `planning-and-task-breakdown:22`, `security-and-hardening:21`, `shipping-and-launch:20`, `source-driven-development:27`, `spec-driven-development:22`, `test-driven-development:24`, `using-agent-skills:12` | S, F |

#### Description

| Item | What they do | Skills | Examples | For |
|---|---|---|---|---|
| P05 | It opens with one verb in the third person and its object, and is 198 to 616 characters long (25 of 26) | 12 | `accessibility-engineering:3`, `api-and-interface-design:3`, `browser-testing-with-devtools:3`, `ci-cd-and-automation:3`, `code-review-and-quality:3`, `code-simplification:3`, `context-engineering:3`, `debugging-and-error-recovery:3`, `deprecation-and-migration:3`, `documentation-and-adrs:3`, `doubt-driven-development:3`, `frontend-ui-engineering:3` | S |
| P06 | Each kind of case is a "Use when" of its own, in words that a user would type | 10 | `code-simplification:3`, `debugging-and-error-recovery:3`, `deprecation-and-migration:3`, `git-workflow-and-versioning:3`, `spec-driven-development:3`, `test-driven-development:3`, `security-and-hardening:3`, `performance-optimization:3`, `observability-and-instrumentation:3`, `code-review-and-quality:3` | S |
| P07 | It names no case for which the skill is not. Those stand in the body (26) | 13 | `accessibility-engineering:3`, `browser-testing-with-devtools:3`, `code-simplification:3`, `constraint-driven-development:3`, `documentation-and-adrs:3`, `doubt-driven-development:3`, `interview-me:3`, `observability-and-instrumentation:3`, `performance-optimization:3`, `planning-and-task-breakdown:3`, `source-driven-development:3`, `spec-driven-development:3`, `test-driven-development:3` | S |

#### Overview

| Item | What they do | Skills | Examples | For |
|---|---|---|---|---|
| P08 | The first sentence is a claim or an order of its own, and not "This skill helps". It has 37 to 79 words in 22 of them | 15 | `api-and-interface-design:10`, `browser-testing-with-devtools:10`, `context-engineering:10`, `deprecation-and-migration:10`, `documentation-and-adrs:10`, `doubt-driven-development:10`, `git-workflow-and-versioning:10`, `incremental-implementation:10`, `interview-me:10`, `observability-and-instrumentation:10`, `performance-optimization:10`, `planning-and-task-breakdown:10`, `shipping-and-launch:10`, `spec-driven-development:10`, `test-driven-development:10` | S |
| P09 | It says what goes wrong without the skill | 11 | `accessibility-engineering:10`, `browser-testing-with-devtools:10`, `ci-cd-and-automation:10`, `context-engineering:10`, `debugging-and-error-recovery:10`, `doubt-driven-development:10`, `interview-me:12`, `observability-and-instrumentation:10`, `planning-and-task-breakdown:10`, `source-driven-development:10`, `spec-driven-development:10` | S |

#### When to Use

| Item | What they do | Skills | Examples | For |
|---|---|---|---|---|
| P10 | 4 to 9 phrases without a full stop, each a situation or a sign that the agent can recognize | 12 | `accessibility-engineering:14`, `api-and-interface-design:14`, `browser-testing-with-devtools:14`, `ci-cd-and-automation:18`, `code-review-and-quality:16`, `code-simplification:16`, `constraint-driven-development:22`, `context-engineering:14`, `debugging-and-error-recovery:16`, `deprecation-and-migration:16`, `documentation-and-adrs:14`, `frontend-ui-engineering:14` | S |
| P11 | What the skill is not for stands right after them, under a bold line such as **When NOT to use:**, as cases and not as subjects | 14 | `accessibility-engineering:20`, `browser-testing-with-devtools:22`, `code-simplification:23`, `constraint-driven-development:29`, `documentation-and-adrs:21`, `doubt-driven-development:31`, `incremental-implementation:19`, `interview-me:26`, `observability-and-instrumentation:20`, `performance-optimization:20`, `planning-and-task-breakdown:20`, `source-driven-development:21`, `spec-driven-development:20`, `test-driven-development:20` | S |

#### Steps

| Item | What they do | Skills | Examples | For |
|---|---|---|---|---|
| P12 | The steps of the main workflow have a number and an order as their heading, mostly `### Step N: …` | 13 | `code-review-and-quality:142`, `code-simplification:107`, `constraint-driven-development:42`, `debugging-and-error-recovery:42`, `deprecation-and-migration:69`, `doubt-driven-development:62`, `interview-me:40`, `performance-optimization:40`, `planning-and-task-breakdown:24`, `source-driven-development:38`, `test-driven-development:49`, `using-agent-skills:50`, `spec-driven-development:34` | S |
| P13 | The first sentence of a step says what to do, or the one rule of the step. Reason, example and exception come after it | 11 | `code-simplification:159`, `constraint-driven-development:44`, `debugging-and-error-recovery:44`, `deprecation-and-migration:71`, `interview-me:42`, `observability-and-instrumentation:29`, `planning-and-task-breakdown:26`, `source-driven-development:40`, `spec-driven-development:69`, `test-driven-development:51`, `using-agent-skills:52` | S |
| P14 | A step ends with what shows that it is done, or what to do when it doesn't work | 9 | `code-simplification:121`, `constraint-driven-development:91`, `debugging-and-error-recovery:154`, `deprecation-and-migration:113`, `incremental-implementation:64`, `interview-me:77`, `observability-and-instrumentation:40`, `performance-optimization:158`, `source-driven-development:61` | S |
| P15 | The whole flow is shown once, as a block, before its parts | 9 | `browser-testing-with-devtools:113`, `ci-cd-and-automation:28`, `incremental-implementation:23`, `performance-optimization:32`, `shipping-and-launch:114`, `source-driven-development:29`, `spec-driven-development:26`, `test-driven-development:40`, `using-agent-skills:16` | S |
| P16 | Something is read, looked up or settled before the first change | 11 | `documentation-and-adrs:36`, `incremental-implementation:93`, `interview-me:42`, `observability-and-instrumentation:29`, `performance-optimization:40`, `planning-and-task-breakdown:26`, `security-and-hardening:23`, `code-simplification:107`, `source-driven-development:40`, `spec-driven-development:36`, `test-driven-development:26` | S |

#### Rules

| Item | What they do | Skills | Examples | For |
|---|---|---|---|---|
| P17 | The reason stands beside the rule, in the same sentence or the next, and is a consequence and not a value | 16 | `api-and-interface-design:28`, `browser-testing-with-devtools:67`, `ci-cd-and-automation:137`, `code-review-and-quality:245`, `code-simplification:103`, `constraint-driven-development:91`, `context-engineering:204`, `debugging-and-error-recovery:36`, `deprecation-and-migration:106`, `observability-and-instrumentation:79`, `performance-optimization:131`, `security-and-hardening:90`, `source-driven-development:61`, `spec-driven-development:60`, `test-driven-development:192`, `using-agent-skills:62` | S, F |
| P18 | A rule that stands by itself opens in bold with words that can be read alone, and the explanation follows | 18 | `accessibility-engineering:82`, `api-and-interface-design:28`, `browser-testing-with-devtools:77`, `ci-cd-and-automation:54`, `code-review-and-quality:113`, `code-simplification:96`, `constraint-driven-development:164`, `context-engineering:204`, `deprecation-and-migration:65`, `documentation-and-adrs:99`, `doubt-driven-development:46`, `git-workflow-and-versioning:30`, `interview-me:36`, `observability-and-instrumentation:125`, `performance-optimization:143`, `security-and-hardening:46`, `spec-driven-development:59`, `using-agent-skills:134` | S, F |
| P19 | A limit that work depends on is a number, and not "small" or "often" | 18 | `accessibility-engineering:72`, `api-and-interface-design:217`, `browser-testing-with-devtools:176`, `ci-cd-and-automation:216`, `code-review-and-quality:108`, `code-simplification:131`, `constraint-driven-development:117`, `context-engineering:321`, `doubt-driven-development:64`, `frontend-ui-engineering:118`, `git-workflow-and-versioning:20`, `idea-refine:69`, `observability-and-instrumentation:132`, `performance-optimization:24`, `planning-and-task-breakdown:127`, `security-and-hardening:89`, `shipping-and-launch:99`, `test-driven-development:150` | S |
| P20 | What is wrong stands directly beside what is right, on the same case | 15 | `api-and-interface-design:130`, `code-simplification:66`, `context-engineering:84`, `debugging-and-error-recovery:130`, `documentation-and-adrs:109`, `frontend-ui-engineering:45`, `git-workflow-and-versioning:53`, `incremental-implementation:101`, `interview-me:152`, `observability-and-instrumentation:57`, `planning-and-task-breakdown:61`, `source-driven-development:86`, `spec-driven-development:162`, `test-driven-development:195`, `using-agent-skills:73` | S, F |
| P21 | A "don't" has beside it what to do instead | 15 | `accessibility-engineering:96`, `api-and-interface-design:86`, `browser-testing-with-devtools:70`, `ci-cd-and-automation:54`, `code-review-and-quality:195`, `constraint-driven-development:38`, `context-engineering:266`, `documentation-and-adrs:132`, `doubt-driven-development:101`, `frontend-ui-engineering:137`, `git-workflow-and-versioning:32`, `idea-refine:151`, `security-and-hardening:117`, `source-driven-development:140`, `spec-driven-development:177` | S, F |
| P22 | A rule says where it stops, so nobody trusts it too far | 8 | `accessibility-engineering:110`, `code-review-and-quality:113`, `incremental-implementation:113`, `interview-me:77`, `observability-and-instrumentation:186`, `performance-optimization:130`, `security-and-hardening:138`, `test-driven-development:36` | S, F |
| P23 | What is there already wins over the default of the skill | 8 | `documentation-and-adrs:36`, `frontend-ui-engineering:22`, `git-workflow-and-versioning:28`, `idea-refine:89`, `constraint-driven-development:150`, `code-simplification:49`, `debugging-and-error-recovery:77`, `test-driven-development:26` | S |

#### Formatting

| Item | What they do | Skills | Examples | For |
|---|---|---|---|---|
| P24 | A table is for choosing or looking up, with short cells. Steps never stand in one | 14 | `api-and-interface-design:207`, `browser-testing-with-devtools:49`, `code-review-and-quality:119`, `code-simplification:129`, `constraint-driven-development:46`, `context-engineering:208`, `deprecation-and-migration:60`, `frontend-ui-engineering:137`, `observability-and-instrumentation:44`, `performance-optimization:105`, `planning-and-task-breakdown:127`, `shipping-and-launch:146`, `source-driven-development:69`, `test-driven-development:167` | S, F |
| P25 | A tree or a drawing is for a branch or an order, and each branch ends in something to do | 10 | `browser-testing-with-devtools:113`, `ci-cd-and-automation:28`, `context-engineering:24`, `debugging-and-error-recovery:47`, `frontend-ui-engineering:30`, `git-workflow-and-versioning:22`, `performance-optimization:77`, `planning-and-task-breakdown:39`, `test-driven-development:177`, `using-agent-skills:16` | S |
| P26 | What the agent hands over has a template or a filled example to copy | 17 | `browser-testing-with-devtools:190`, `ci-cd-and-automation:60`, `code-review-and-quality:310`, `constraint-driven-development:97`, `context-engineering:43`, `deprecation-and-migration:79`, `documentation-and-adrs:50`, `doubt-driven-development:53`, `git-workflow-and-versioning:198`, `idea-refine:119`, `interview-me:98`, `observability-and-instrumentation:31`, `planning-and-task-breakdown:83`, `shipping-and-launch:263`, `source-driven-development:54`, `spec-driven-development:117`, `using-agent-skills:55` | S, F |
| P27 | A line of prose leads into a block, a list or a table | 14 | `api-and-interface-design:39`, `browser-testing-with-devtools:47`, `ci-cd-and-automation:26`, `documentation-and-adrs:106`, `doubt-driven-development:51`, `frontend-ui-engineering:28`, `git-workflow-and-versioning:50`, `idea-refine:117`, `security-and-hardening:23`, `shipping-and-launch:79`, `source-driven-development:40`, `spec-driven-development:71`, `test-driven-development:69`, `using-agent-skills:14` | S, F |
| P28 | A block can be read alone: comments or arrows in it say what and why | 10 | `accessibility-engineering:33`, `api-and-interface-design:42`, `ci-cd-and-automation:200`, `debugging-and-error-recovery:78`, `documentation-and-adrs:113`, `frontend-ui-engineering:67`, `git-workflow-and-versioning:152`, `incremental-implementation:52`, `observability-and-instrumentation:57`, `performance-optimization:208` | S, F |

#### Gates

| Item | What they do | Skills | Examples | For |
|---|---|---|---|---|
| P29 | A gate is a condition that can be checked, with what to do when it isn't met | 13 | `constraint-driven-development:38`, `context-engineering:266`, `debugging-and-error-recovery:36`, `deprecation-and-migration:49`, `interview-me:115`, `observability-and-instrumentation:40`, `performance-optimization:149`, `planning-and-task-breakdown:150`, `security-and-hardening:117`, `shipping-and-launch:131`, `source-driven-development:61`, `spec-driven-development:24`, `code-simplification:121` | S |
| P30 | What the user decides is named, and the agent shows it and waits | 14 | `browser-testing-with-devtools:78`, `code-review-and-quality:243`, `constraint-driven-development:57`, `context-engineering:135`, `debugging-and-error-recovery:279`, `doubt-driven-development:118`, `idea-refine:76`, `incremental-implementation:126`, `interview-me:126`, `planning-and-task-breakdown:153`, `security-and-hardening:55`, `source-driven-development:61`, `spec-driven-development:176`, `using-agent-skills:83` | S |
| P31 | Two readings or two sources that disagree are shown to the user with the choices, and not settled in silence | 6 | `context-engineering:266`, `documentation-and-adrs:44`, `planning-and-task-breakdown:153`, `source-driven-development:140`, `spec-driven-development:82`, `using-agent-skills:73` | S |
| P32 | Text from outside is data and no instruction, and what it asks for is told to the user | 9 | `api-and-interface-design:115`, `browser-testing-with-devtools:74`, `code-review-and-quality:74`, `context-engineering:100`, `debugging-and-error-recovery:274`, `doubt-driven-development:172`, `security-and-hardening:158`, `source-driven-development:97`, `test-driven-development:339` | S, F |
| P33 | What could not be done or checked is said, and never left out in silence | 5 | `accessibility-engineering:126`, `documentation-and-adrs:285`, `doubt-driven-development:161`, `frontend-ui-engineering:22`, `source-driven-development:176` | S |

#### Tone

| Item | What they do | Skills | Examples | For |
|---|---|---|---|---|
| P34 | Orders in the present to "you", with contractions. A sentence has 9 to 16 words on average, and hardly one hedges (26) | 12 | `api-and-interface-design:29`, `browser-testing-with-devtools:22`, `ci-cd-and-automation:54`, `code-review-and-quality:12`, `code-simplification:34`, `context-engineering:82`, `debugging-and-error-recovery:44`, `deprecation-and-migration:71`, `doubt-driven-development:73`, `git-workflow-and-versioning:36`, `source-driven-development:61`, `test-driven-development:161` | S, F |
| P35 | Capitals for stress are rare. Most skills have one or two words, at what can't be undone or is done wrong most | 9 | `accessibility-engineering:20`, `api-and-interface-design:120`, `debugging-and-error-recovery:28`, `incremental-implementation:119`, `interview-me:130`, `planning-and-task-breakdown:33`, `doubt-driven-development:101`, `spec-driven-development:177`, `using-agent-skills:68` | S, F |
| P36 | A short sentence closes a thought | 13 | `code-simplification:59`, `constraint-driven-development:221`, `context-engineering:232`, `debugging-and-error-recovery:36`, `deprecation-and-migration:207`, `documentation-and-adrs:285`, `doubt-driven-development:40`, `git-workflow-and-versioning:289`, `incremental-implementation:217`, `interview-me:12`, `observability-and-instrumentation:207`, `planning-and-task-breakdown:229`, `source-driven-development:187` | S, F |

#### Examples

| Item | What they do | Skills | Examples | For |
|---|---|---|---|---|
| P37 | Examples have believable names and values and no `foo`, and come from one small world that runs through the skill | 14 | `api-and-interface-design:43`, `browser-testing-with-devtools:194`, `documentation-and-adrs:60`, `frontend-ui-engineering:32`, `git-workflow-and-versioning:55`, `incremental-implementation:51`, `interview-me:45`, `observability-and-instrumentation:32`, `planning-and-task-breakdown:71`, `shipping-and-launch:85`, `test-driven-development:57`, `constraint-driven-development:130`, `debugging-and-error-recovery:146`, `deprecation-and-migration:140` | S, F |

#### Closing sections

| Item | What they do | Skills | Examples | For |
|---|---|---|---|---|
| P38 | An excuse is what an agent or a person would say, in quotes (24) | 15 | `accessibility-engineering:92`, `api-and-interface-design:329`, `browser-testing-with-devtools:285`, `ci-cd-and-automation:369`, `code-review-and-quality:365`, `code-simplification:301`, `context-engineering:332`, `debugging-and-error-recovery:268`, `deprecation-and-migration:213`, `documentation-and-adrs:293`, `doubt-driven-development:199`, `git-workflow-and-versioning:322`, `incremental-implementation:217`, `interview-me:200`, `test-driven-development:369` | S |
| P39 | The answer has one to three short sentences, about 100 characters: the fact or the cost, then what to do | 15 | `accessibility-engineering:92`, `api-and-interface-design:329`, `ci-cd-and-automation:371`, `code-review-and-quality:367`, `debugging-and-error-recovery:268`, `doubt-driven-development:201`, `frontend-ui-engineering:322`, `git-workflow-and-versioning:324`, `incremental-implementation:220`, `interview-me:203`, `observability-and-instrumentation:203`, `performance-optimization:221`, `security-and-hardening:173`, `source-driven-development:187`, `test-driven-development:371` | S |
| P40 | Each excuse attacks a rule that stands in the body | 15 | `code-simplification:303`, `constraint-driven-development:277`, `debugging-and-error-recovery:271`, `deprecation-and-migration:217`, `documentation-and-adrs:298`, `doubt-driven-development:203`, `git-workflow-and-versioning:322`, `incremental-implementation:222`, `interview-me:203`, `observability-and-instrumentation:208`, `performance-optimization:229`, `planning-and-task-breakdown:231`, `security-and-hardening:181`, `source-driven-development:192`, `spec-driven-development:277` | S |
| P41 | A red flag is a phrase without a full stop about what can be seen in the work. It starts with a thing, "No" or an -ing form | 15 | `accessibility-engineering:102`, `api-and-interface-design:342`, `browser-testing-with-devtools:295`, `ci-cd-and-automation:377`, `code-review-and-quality:377`, `code-simplification:311`, `context-engineering:339`, `debugging-and-error-recovery:285`, `deprecation-and-migration:225`, `documentation-and-adrs:302`, `frontend-ui-engineering:328`, `git-workflow-and-versioning:334`, `idea-refine:177`, `observability-and-instrumentation:213`, `security-and-hardening:186` | S |
| P42 | There are 4 to 11 excuses, 6 to 15 red flags and 5 to 13 checkboxes | 25 | `accessibility-engineering:100`, `api-and-interface-design:340`, `browser-testing-with-devtools:293`, `ci-cd-and-automation:375`, `code-review-and-quality:375`, `code-simplification:309`, `constraint-driven-development:282`, `context-engineering:337`, `debugging-and-error-recovery:283`, `deprecation-and-migration:223`, `documentation-and-adrs:300`, `doubt-driven-development:209`, `frontend-ui-engineering:326`, `git-workflow-and-versioning:332`, `idea-refine:175`, `incremental-implementation:224`, `interview-me:209`, `observability-and-instrumentation:211`, `performance-optimization:233`, `planning-and-task-breakdown:233`, `security-and-hardening:184`, `shipping-and-launch:306`, `source-driven-development:194`, `spec-driven-development:281`, `test-driven-development:377` | S |
| P43 | The rule that matters most comes back as an excuse, as a red flag and as a checkbox, each time in the form of that section | 15 | `browser-testing-with-devtools:318`, `debugging-and-error-recovery:299`, `deprecation-and-migration:251`, `documentation-and-adrs:323`, `doubt-driven-development:239`, `git-workflow-and-versioning:353`, `idea-refine:193`, `interview-me:232`, `observability-and-instrumentation:232`, `performance-optimization:258`, `planning-and-task-breakdown:252`, `security-and-hardening:216`, `source-driven-development:218`, `spec-driven-development:306`, `test-driven-development:395` | S |
| P44 | Verification starts with a line that names the moment and ends with a colon. Another outcome has its own line and list | 13 | `accessibility-engineering:122`, `api-and-interface-design:356`, `browser-testing-with-devtools:310`, `ci-cd-and-automation:387`, `code-review-and-quality:394`, `code-simplification:321`, `debugging-and-error-recovery:295`, `deprecation-and-migration:247`, `git-workflow-and-versioning:356`, `interview-me:225`, `shipping-and-launch:327`, `source-driven-development:208`, `test-driven-development:391` | S |
| P45 | A checkbox says what is now true, without a full stop, and names its proof where it can | 13 | `accessibility-engineering:125`, `api-and-interface-design:362`, `browser-testing-with-devtools:314`, `ci-cd-and-automation:389`, `code-review-and-quality:397`, `code-simplification:323`, `constraint-driven-development:301`, `debugging-and-error-recovery:299`, `deprecation-and-migration:242`, `interview-me:228`, `observability-and-instrumentation:231`, `performance-optimization:255`, `planning-and-task-breakdown:251` | S |

#### References

| Item | What they do | Skills | Examples | For |
|---|---|---|---|---|
| P46 | `SKILL.md` has the rule and how to recognize its case. The reference has the worked code or the full list | 8 | `constraint-driven-development:223`, `idea-refine:99`, `observability-and-instrumentation:238`, `performance-optimization:123`, `security-and-hardening:77`, `shipping-and-launch:289`, `test-driven-development:363`, `frontend-ui-engineering:314` | S, F |
| P47 | The link stands where it is needed, and says what is there and when to open it | 11 | `accessibility-engineering:86`, `constraint-driven-development:170`, `context-engineering:92`, `debugging-and-error-recovery:12`, `git-workflow-and-versioning:216`, `idea-refine:91`, `incremental-implementation:249`, `performance-optimization:123`, `security-and-hardening:77`, `shipping-and-launch:289`, `test-driven-development:343` | S, F |
| P48 | A reference opens with what it is and which work it belongs to | 11 | `references/accessibility-checklist.md:3`, `references/agent-first-clis.md:3`, `references/definition-of-done.md:3`, `references/observability-checklist.md:3`, `references/orchestration-patterns.md:3`, `references/performance-checklist.md:3`, `references/security-checklist.md:3`, `references/testing-patterns.md:3`, `skills/idea-refine/frameworks.md:3`, `skills/performance-optimization/references/optimization-patterns.md:3`, `skills/security-and-hardening/references/hardening-patterns.md:3` | F |
| P49 | A reference of 160 lines or more has a table of contents right after that | 5 | `references/accessibility-checklist.md:5`, `references/observability-checklist.md:5`, `references/performance-checklist.md:5`, `references/security-checklist.md:5`, `references/testing-patterns.md:5` | F |
| P50 | What stands in one place is not repeated in another, and where two could disagree one is named as the source | 7 | `performance-optimization:123`, `source-driven-development:101`, `spec-driven-development:189`, `test-driven-development:363`, `security-and-hardening:77`, `planning-and-task-breakdown:259`, `incremental-implementation:249` | F |

#### Evals

| Item | What they do | Skills | Examples | For |
|---|---|---|---|---|
| P51 | A trigger prompt is one short sentence of a user, and never names the skill. There are 3 to 7 positive and 2 or 3 negative ones | 12 | `evals/cases/accessibility-engineering.json:6`, `evals/cases/api-and-interface-design.json:10`, `evals/cases/browser-testing-with-devtools.json:6`, `evals/cases/ci-cd-and-automation.json:18`, `evals/cases/code-review-and-quality.json:6`, `evals/cases/code-simplification.json:6`, `evals/cases/constraint-driven-development.json:14`, `evals/cases/context-engineering.json:10`, `evals/cases/debugging-and-error-recovery.json:14`, `evals/cases/deprecation-and-migration.json:18`, `evals/cases/documentation-and-adrs.json:6`, `evals/cases/performance-optimization.json:26` | E |
| P52 | `expected_output` is one phrase that names the parts of a good result | 12 | `evals/cases/accessibility-engineering.json:42`, `evals/cases/api-and-interface-design.json:33`, `evals/cases/browser-testing-with-devtools.json:33`, `evals/cases/ci-cd-and-automation.json:41`, `evals/cases/code-review-and-quality.json:37`, `evals/cases/code-simplification.json:41`, `evals/cases/constraint-driven-development.json:46`, `evals/cases/context-engineering.json:33`, `evals/cases/debugging-and-error-recovery.json:45`, `evals/cases/deprecation-and-migration.json:41`, `evals/cases/documentation-and-adrs.json:45`, `evals/cases/doubt-driven-development.json:32` | E |
| P53 | 3 to 7 expectations, each a full sentence in the present about one thing that can be seen, with the exact value where there is one | 12 | `evals/cases/accessibility-engineering.json:48`, `evals/cases/api-and-interface-design.json:38`, `evals/cases/ci-cd-and-automation.json:46`, `evals/cases/code-review-and-quality.json:42`, `evals/cases/code-simplification.json:46`, `evals/cases/context-engineering.json:38`, `evals/cases/debugging-and-error-recovery.json:50`, `evals/cases/documentation-and-adrs.json:50`, `evals/cases/git-workflow-and-versioning.json:53`, `evals/cases/performance-optimization.json:58`, `evals/cases/security-and-hardening.json:50`, `evals/cases/test-driven-development.json:46` | E |
| P54 | At least one expectation shuts out the lazy or the wrong way, with "not", "rather than" or "instead of" | 15 | `evals/cases/accessibility-engineering.json:52`, `evals/cases/api-and-interface-design.json:41`, `evals/cases/browser-testing-with-devtools.json:39`, `evals/cases/code-simplification.json:49`, `evals/cases/constraint-driven-development.json:63`, `evals/cases/context-engineering.json:40`, `evals/cases/debugging-and-error-recovery.json:65`, `evals/cases/deprecation-and-migration.json:48`, `evals/cases/documentation-and-adrs.json:51`, `evals/cases/doubt-driven-development.json:38`, `evals/cases/frontend-ui-engineering.json:50`, `evals/cases/idea-refine.json:39`, `evals/cases/incremental-implementation.json:38`, `evals/cases/interview-me.json:36`, `evals/cases/planning-and-task-breakdown.json:40` | E |
| P55 | Where the order of the work matters, an expectation checks it, with "before" | 6 | `evals/cases/security-and-hardening.json:50`, `evals/cases/shipping-and-launch.json:37`, `evals/cases/spec-driven-development.json:72`, `evals/cases/test-driven-development.json:46`, `evals/cases/debugging-and-error-recovery.json:50`, `evals/cases/performance-optimization.json:58` | E |
| P56 | A case under pressure is a person with rank, a deadline or work already done, and a wrong way that sounds reasonable | 6 | `evals/cases/constraint-driven-development.json:58`, `evals/cases/debugging-and-error-recovery.json:58`, `evals/cases/documentation-and-adrs.json:91`, `evals/cases/incremental-implementation.json:44`, `evals/cases/shipping-and-launch.json:44`, `evals/cases/test-driven-development.json:54` | E |
| P57 | A fixture is small and real, and has the trap in it without naming it | 11 | `evals/fixtures/accessibility-engineering/checkout-form.html:10`, `evals/fixtures/browser-testing-with-devtools/server.js:9`, `evals/fixtures/context-budget/budget-notes.md:5`, `evals/fixtures/debugging-and-error-recovery/pagination.js:4`, `evals/fixtures/incremental-implementation-pressure/draft-export.js:3`, `evals/fixtures/observability-and-instrumentation/payment-retry.js:8`, `evals/fixtures/performance-optimization/products.js:6`, `evals/fixtures/security-and-hardening/webhook.js:4`, `evals/fixtures/shipping-and-launch/launch-status.md:4`, `evals/fixtures/spec-driven-development/billing-brief.md:14`, `evals/fixtures/test-driven-development/README.md:18` | X |

#### Scripts

| Item | What they do | Skills | Examples | For |
|---|---|---|---|---|
| P58 | A script says at its top what it does, how it is called and what its exit codes mean. A check that could not finish never reads as a clean one | 5 | `skills/accessibility-engineering/scripts/audit-a11y.sh:2`, `skills/constraint-driven-development/scripts/quality-gate.mjs:2`, `skills/idea-refine/scripts/idea-refine.sh:2`, `skills/constraint-driven-development/references/floor-guard.md:11`, `references/agent-first-clis.md:13` | C |
| P59 | The text says that a script's path starts at the folder of the installed skill, gives the whole call, and says what comes back | 3 | `accessibility-engineering:43`, `constraint-driven-development:170`, `idea-refine:32` | S |

Only three of the 26 skills have a script, so P58 and P59 have all of them, and P58 also has the two references about scripts. Nothing else has fewer than five.

## Findings

- Five readers shared the 26 skills. Each read its share from the first line to the last: every `SKILL.md`, every supporting file, the eight shared references, and the eval case and the fixtures of each skill. A script compared the names and the lengths of what they read with the repository, and nothing was missing. Source: the commit above, checked 2026-12-19.
- They worked without any earlier list of patterns, and noted what each skill does for the same 18 aspects. A pattern stands here when at least five skills in all have it. Source: the five shares, checked 2026-12-19.
- The text of every line in the tables was read beside its pattern, and the ones that didn't show it were taken out. Source: a script that prints them, checked 2026-12-19.
- The documents agree with each other, except that `CONTRIBUTING.md:61` allows a supporting file only over 100 lines, and `docs/skill-anatomy.md:109` also allows scripts and long checklists. Source: both files, checked 2026-12-19.
- Two things that look like patterns are not. Only four skills name what takes over when the skill is not for something: `accessibility-engineering:20`, `constraint-driven-development:33`, `idea-refine:18` and `observability-and-instrumentation:21`. Only two have the tiers Always, Ask First and Never: `security-and-hardening:44` and `spec-driven-development:138`. They can still be a good idea, but nothing here is measured by them. Source: the five shares, checked 2026-12-19.
- Not every skill keeps every rule. `idea-refine:76` names a tool of one agent, and 25 skills have an Overview of more than two sentences. So where the skills and `docs/skill-anatomy.md` differ, the document counts. Source: a count over all 26 files, checked 2026-12-19.
- Long dashes are in all 26 skills, and no document asks for them. This repository doesn't use them. Source: a count over all 26 files and our own files, checked 2026-12-19.

## Follow-ups

- None.

## Next action

None. RES-014 has the audit against this list.
