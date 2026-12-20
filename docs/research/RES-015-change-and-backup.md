---
id: RES-015
status: resolved
outcome: answered
kind: research
from: SPEC-001#50
date: 2026-12-19
---
# RES-015: What one change with its backup takes

## Question

Can the page and Claude each save a change together with its backup, and how much longer does a change of Claude take with the script than with a write by hand?

## Answer

Claude can, in one call. The page can't, so its backup follows the change a moment later. With the script, a change takes Claude one step more than by hand: save the three collections together, run `change`, write. The script itself takes 25 milliseconds, so what the person notices is that one step.

## Findings

- The database gives a page no way to write two documents together: its types have `set`, `update`, `delete` and `acquire` for one document, and "there are no transactions". Source: the type definitions of the `db` capability, runtime contract 0.2.111, checked 2026-12-19.
- `db_write_files` takes up to 50 files in one call, and commits all of them or none. A document that exists needs its version. Source: the tool's description, checked 2026-12-19.
- `db_list` with `as_file` saves one document in each line, with its `id`, `data` and `version`. A collection with nothing in it gives no file. Source: a test page, checked 2026-12-19.
- A test page with 9 to-dos has 8 KB in its database, which holds 100 MB and 25,000 documents. Source: `db_usage`, checked 2026-12-19.
- A page that opened with a list from before there were backups made all ten of them within 8 seconds, without anybody doing something. Each was the same as its document. Source: a test page in Chrome, checked 2026-12-19.
- A priority that was changed on that page was in the database and in the backup 2 seconds later, as the second version. The page's console had no message. Source: the same page, checked 2026-12-19.
- `change` prepared two actions on two to-dos, and `db_write_files` took the four files in one call. The open page showed both. Source: the same page, checked 2026-12-19.
- One to-do was overwritten and another one deleted on purpose. The page named the first as damaged. `restore` brought both back as they were after the last change, in the same page, and the open page showed them again. Source: the same page, checked 2026-12-19.
- `change` takes 25 milliseconds for a list of 9 to-dos. Source: `time` in the workspace of a claude.ai chat, checked 2026-12-19.
- 9 to-dos with their backups have 18 KB in the database, where they had 8 KB before. Source: `db_usage` and the answer of `db_write_files`, checked 2026-12-19.
- `db_list` gives 100 documents unless `limit` asks for more, up to 1,000, and names the next page in `nextCursor`. With only a part of the to-dos saved, the list looks damaged. Source: the tool's description, and a list of 120 to-dos, checked 2026-12-19.
- The page of 4e651dd replaced the one of that test page, and its database stayed as it was. A step completed there was in the backup too, and Claude's revert of it, prepared by `change`, showed on the open page without a reload. Source: the same page in Chrome, checked 2026-12-19.
- Peter saved that page's list as a JSON file. It has all 9 to-dos, 17 steps and 20 entries, and `check` finds nothing wrong with it. `page` made the same ten documents from it that the database has, and `export` makes the same file but for its time. Source: that file and the same page, checked 2026-12-19.

## Follow-ups

- How long a change takes in a voice call, from the person's words to the open page. Peter can hear that when he tries it.

## Next action

None.
