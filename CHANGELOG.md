# @acmelabs/todos

## 0.5.1

### Patch Changes

- [#25](https://github.com/acmelabs-15/todos/pull/25) [`8b7a135`](https://github.com/acmelabs-15/todos/commit/8b7a13580d41ee6b83f2c1fc3ed1d275e8ade959) - The page now loads version 0.3.5 of the ACMElabs design system, which was 0.3.3. The page looks and works as before.

## 0.5.0

### Minor Changes

- [#22](https://github.com/acmelabs-15/todos/pull/22) [`e9ee578`](https://github.com/acmelabs-15/todos/commit/e9ee5781aa2c6b4760d77a0a72ba9fc7027d78d7) - todos now installs from the ACMElabs marketplace only, as `todos@acmelabs`. This repository no longer has a marketplace of its own, so `todos@todos` gets no more updates. If you installed `todos@todos`, run `claude plugin uninstall todos@todos` and `claude plugin marketplace remove todos`, then `claude plugin marketplace add https://github.com/acmelabs-15/marketplace.git` and `claude plugin install todos@acmelabs`.

## 0.4.0

### Minor Changes

- [#18](https://github.com/acmelabs-15/todos/pull/18) [`59ab96e`](https://github.com/acmelabs-15/todos/commit/59ab96e49bc9cc9b39cd73832b2e5b1cfe6c0f6b) - After you install a new release, Claude brings a list that an older release made up to date before it does anything else with it. It publishes the new page over the same one, only when the page changed, and a page that is open loads it by itself. A list that a newer release made stays as it is: its page shows a message and changes nothing, and Claude asks you to install the newest release.

### Patch Changes

- [#19](https://github.com/acmelabs-15/todos/pull/19) [`1323af9`](https://github.com/acmelabs-15/todos/commit/1323af97190e8257978cfa1d38e4bdf1571762f1) - In the Status view, the arrow of a closed lane now points right, in the lane's heading and in the bar that keeps it in sight. Before, it pointed down whether the lane was open or closed.

- [#18](https://github.com/acmelabs-15/todos/pull/18) [`59ab96e`](https://github.com/acmelabs-15/todos/commit/59ab96e49bc9cc9b39cd73832b2e5b1cfe6c0f6b) - A card in the Status view now looks like a card in the List view: its due date and priority stand in a list of facts, and under them its active step with the step's words. Its "Prev" and "Next" buttons stand after the steps when you open them. On a phone, list cards and the detail view have the same two buttons after the steps, in place of the wide ones under the heading.

- [#20](https://github.com/acmelabs-15/todos/pull/20) [`da93472`](https://github.com/acmelabs-15/todos/commit/da934725178401c996ef77b7e3cc1d6faf96bafe) - This is the last version of `todos@todos`, the install from this repository's own marketplace. Nothing changes for you if you installed `todos@acmelabs`.
  
  From the next release, todos installs from the ACMElabs marketplace only. To move:
  
  1. `claude plugin uninstall todos@todos`
  2. `claude plugin marketplace remove todos`
  3. `claude plugin marketplace add https://github.com/acmelabs-15/marketplace.git`
  4. `claude plugin install todos@acmelabs`
  
  If you installed it for a project, add `--scope project` to steps 1 and 4.

- [#18](https://github.com/acmelabs-15/todos/pull/18) [`59ab96e`](https://github.com/acmelabs-15/todos/commit/59ab96e49bc9cc9b39cd73832b2e5b1cfe6c0f6b) - The Status view stays fast with a long list: each lane's column draws only the cards near the screen. Done now shows all of its cards, with no button for more. While you scroll, the heading of the lane you are in stays under the names of the columns, and you can close the lane from there.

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
