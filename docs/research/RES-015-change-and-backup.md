---
id: RES-015
status: in-progress
kind: research
from: SPEC-001#50
date: 2026-12-19
---
# RES-015: What one change with its backup takes

## Question

Can the page and Claude each save a change together with its backup, and how much longer does a change of Claude take with the script than with a write by hand?

## Answer

Claude can, in one call. The page can't, so its backup follows the change. The times are still open.

## Findings

- The database gives a page no way to write two documents together: its types have `set`, `update`, `delete` and `acquire` for one document, and "there are no transactions". Source: the type definitions of the `db` capability, runtime contract 0.2.111, checked 2026-12-19.
- `db_write_files` takes up to 50 files in one call, and commits all of them or none. A document that exists needs its version. Source: the tool's description, checked 2026-12-19.
- `db_list` with `as_file` saves one document in each line, with its `id`, `data` and `version`. A collection with nothing in it gives no file. Source: a test page, checked 2026-12-19.
- A test page with 9 to-dos has 8 KB in its database, which holds 100 MB and 25,000 documents. Source: `db_usage`, checked 2026-12-19.

## Follow-ups

None.

## Next action

Change a to-do on a real page, by the page and by the script, and write down the times.
