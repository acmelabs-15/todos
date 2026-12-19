---
id: DEC-052
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: IDEA-001
evidence: [RES-011]
decided: 2026-12-19 by Peter
---
# DEC-052: A sync button opens the export, and both files give each to-do a number and a key

A button with a sync icon in the header opens a dialog:

- **Method:** a select. Only the export of a file works now. A sync with a Jira board and one with GitHub issues stand there too and can't be chosen yet (IDEA-003).
- **Format:** CSV for Jira and spreadsheets, or JSON for other tools and to bring the list back (DEC-056).
- **To-dos:** a list of checkboxes under their categories. All are on at first. A to-do whose blocker is not selected says that the file leaves the blocker out.
- **Export** closes the dialog, and the button in the header shows a spinner. Then a message says that it worked or failed, and stays until the person closes it. After a failure it has a button to try again. When the person tells claude.ai not to save the file, there is no message, because they know.

What the files hold:

- **The list is an epic** with the name of the list. A to-do is a task, and a step a sub-task.
- **Each has two IDs, as in Jira:** a plain number, which connects the rows, and a key to read. The number comes from our ID: T-004 is 4000, and its step T-004.2 is 4002. The epic is 1, and its key is the ID of the artifact. So the numbers are the same in every export, and nothing in a list changes.
- **The CSV file** has the column names of Jira's own export. Blockers stand on both sides, by their numbers. Details are in Jira's markup, with the links under them. A to-do that is Blocked has the status it would have without its blockers, because Jira says the rest with its links. It has no History, like every file that Jira exports.
- **The JSON file** holds the tasks in the epic and the sub-tasks in the tasks, with all that the list has, also the History. With every to-do in it, the same list can be made from it again (DEC-056).

Peter decided the dialog, the epic, the two formats and the pair of number and key.

## Considered options

- Plain numbers as our own IDs, or a number in the database beside them: each list would have to change, and the number follows from the ID anyway.
- The artifact's ID as the number of the epic: it has letters.
- Jira's own form for the JSON file: Jira is reported to leave out the History and to lose the epic, and the CSV file is there for Jira.
- Our own reader for markdown: `@tanstack/markdown` is what the design system reads details with, so a file says the same as the page. The skill holds its parser as a built file.
- A package that writes Jira's markup: the ones that exist are little used or make mistakes in nested lists.

## Consequences

- The page declares `downloads`. claude.ai can ask the person before it saves a file. That is not a permission that stays.
- Somebody who has only the public link can't save a file, so the page has no button for them.
