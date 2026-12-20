# @acmelabs/todos

## 0.3.0

### Minor Changes

- [#13](https://github.com/acmelabs-15/todos/pull/13) [`50bce88`](https://github.com/acmelabs-15/todos/commit/50bce88e7259229256064b1471c9678ad9a71a88) - - **Export your to-dos.** Select the ones you want on the page, and save them as a CSV file with the columns of Jira, or as a JSON file with everything in it. Claude can make the same file when you ask.
  - **Every change is backed up.** The last three versions of each to-do stand in the page's own database. When something goes wrong, Claude restores the list on the same page, with the same link.
  - **A JSON export brings a list back,** also after its page was deleted.
  - **A list can start from Jira or GitHub issues.** Claude knows what becomes of each part, and links every to-do back to its issue.
  - **Claude looks at what follows from your changes.** When you open a to-do again or move a date, Claude checks what depends on it and suggests what to do. It changes nothing until you say yes.
  
  For a list that you already have, ask Claude to update its page.

## 0.2.1

### Patch Changes

- [#6](https://github.com/acmelabs-15/todos/pull/6) [`bac4a2d`](https://github.com/acmelabs-15/todos/commit/bac4a2dbf516cb14d30828a3c09b1266a0eed5ab) - The scripts of the skill need Bun 1.5. Where it is missing, Claude installs it in its own workspace, and asks first on your computer.

## 0.2.0

### Minor Changes

- [#2](https://github.com/acmelabs-15/todos/pull/2) [`a1a13ca`](https://github.com/acmelabs-15/todos/commit/a1a13ca94facc3f4d4a0b79f94fdd5778248f9b3) - A list is now one page, and the skill is called `todos`. What you change on the page counts at once, and so does what Claude changes, in any chat or in a voice call. There is no doc, no sync and no permission any more. History is kept in full and shown in full. Lists made with 0.1.0 don't carry over. The plugin has a new name too, so install todos, and remove todo.
  
  The skill has the exact write for every kind of change. The page tells the chat beside it what you did last, and the skill says what to make of it. A due date that is close has the warning color. Something outside the list, such as an order, is a to-do of its own now. Deps shows which step is blocked, and a table of what depends on nothing. A long history has a search.
  
  The history has one entry for each action, with who did it and the old and the new values, and it shows what else an action did: the steps it completed and the to-dos it blocked or unblocked, with links. An action can be reverted, on the page or by asking Claude. What it added stays, because nothing is ever deleted.
  
  A to-do is Blocked as long as something open blocks it or a single step of it. It has no steps or at least two, because one step alone is the to-do itself. In the Status view a to-do can be dragged to another status. One that it can't have is refused, with the reason, and the card and the column are marked in red until the message is closed. The steps open on the card, the priority changes there, and a column collapses to a strip that still takes a card. In Deps the status and the priority change on each to-do. A click anywhere on a to-do opens it. The list also sorts by status, in ascending or descending order, and each group has a label. The Status view groups by category, priority or due date, and a card dragged to another group gets its category or its priority. The detail view can add what a to-do blocks, as well as what blocks it.

## 0.1.0

### Minor Changes

- First release. The `todo` skill keeps a to-do list as two linked claude.ai artifacts: a Claude Doc that agents edit, which is the source of truth, and an interactive page for the person. A sync task brings changes from the page into the doc, with a History row for each. Scripts check a list, work out what to do next, and build the doc, the page and the sync task.
