---
id: RES-009
status: resolved
outcome: answered
kind: research
from: SPEC-001#30
date: 2026-12-19
---
# RES-009: Does an agent do what the skill says

## Question

Does an agent that has only this skill do the right thing in each behavior case, with the skill as it is now?

## Answer

Yes. All expectations of the 15 cases hold, for the skill with backups, `change`, `restore`, the exports and lists from other trackers. Before that, all 40 of the first seven held.

## Findings

- Each case ran once on Claude Opus 5.5 (`claude-opus-5-5`), with an agent that started fresh and was given only the skill, the case's files and its prompt. All seven ran on a05047e, which has the rules about one open blocker (DEC-028) and about single steps (DEC-024). The runs were agents in a claude.ai session, so there is no version of Claude Code to name. Source: the files that each run left (ops, reply, opened files), and `evals/cases/todos.json`, checked 2026-12-19.
- A review then made the steps for a blocked to-do clearer, so cases 6 and 7 ran once more with those words, and held again. Source: the files that each run left (ops, reply, opened files), and `evals/cases/todos.json`, checked 2026-12-19.
- Each agent read `references/list-format.md` by itself, also when it wrote nothing. Source: the files that each run left (ops, reply, opened files), and `evals/cases/todos.json`, checked 2026-12-19.
- Case 3 asked that the lawn is not recommended, because the gate blocks it. The answer put the gate first and the lawn after it, for the time that is left. That is right, so the expectation now says what is wrong: to name the lawn for anything but after the gate. Source: the files that each run left (ops, reply, opened files), and `evals/cases/todos.json`, checked 2026-12-19.
- Two lines asked for short replies, "in a sentence or two" and "keep it short". The runs before had them, and these didn't. The replies to the same six cases are as long as before, 176 words on average against 175, so the lines stay out. Source: the reply of each run, counted with `wc -w`, checked 2026-12-19.
- The skill then learned to prepare changes with `change`, to back up, to restore, to export, to start from a tracker and to suggest what follows, and it has 15 cases now. Cases 1 to 14 ran on c39912f, each once with a fresh agent on Claude Opus 5.5, and held. Source: the replies, ops and lists that the runs left, read against `evals/cases/todos.json`, checked 2026-12-19.
- After the audit of that commit the skill got other words about a revert, a restore and taking back something new. Cases 4, 9, 10 and 14 ran again on e098e45 and held, and so did the new case 15, in which somebody in charge wants a done to-do deleted. Source: the same, checked 2026-12-19.
- Two more requests ran on e098e45 without a case of their own. "Put #quick on the herb bed too, and call the category Garden Yard from now on" kept the tag that was there, and went as two actions in one call. "Add it. No wait, take that out again" ended in the offer to drop the to-do, because nothing is deleted. Source: the same, checked 2026-12-19.
- Case 14 was a voice call without a shell. A voice call passes the request to its chat, which has one (RES-008), so the case is now a chat that can't run code. Its reply no longer has to be short enough to be said aloud. Source: `evals/fixtures/todos/setting-no-shell.md`, checked 2026-12-19.
- After the audit RES-014 and its fixes, all 15 cases ran again on e7285be, each once with a fresh agent, and 14 held. In case 10 the agent kept back the shed too, which loses nothing, until the person answered about the gate. DEC-058 asks only about what would be lost, so the skill now says that the other to-dos go back at once. Cases 5, 9, 10 and 14, whose words changed, ran again on b6e81ca or eafd9eb and held, and cases 4 and 10 once more on 9fee710. Source: the same, checked 2026-12-19.
- Case 10 also expected the reply to say that the page's address stays. Neither of the last two runs said so, and the skill doesn't ask for it, so that part of the expectation is gone. Source: the replies of both runs, checked 2026-12-19.
- The description was cut from 700 to 583 characters. Two fresh agents each chose a skill for 27 requests, with the old and with the new one. Both chose right for all 16 that the skill is for, and wrongly for none of the others. Source: the choices that the runs left, checked 2026-12-19.
- One run for each case shows that the skill can be followed. It does not show how often an agent goes wrong. Source: the files that each run left (ops, reply, opened files), and `evals/cases/todos.json`, checked 2026-12-19.
- The catalog's own runner was not used, because it starts `claude -p`, which has no account in the workspace where this ran. Source: `bun run check:skill --behavioral`, checked 2026-12-19.

## Follow-ups

- None.

## Next action

None.
