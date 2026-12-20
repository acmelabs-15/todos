---
spec: SPEC-001
sources: [DEC-001, DEC-002, DEC-003, DEC-004, DEC-005, DEC-006, DEC-007, DEC-008, DEC-009, DEC-010, DEC-011, DEC-012, DEC-013, DEC-014, DEC-015, DEC-016, DEC-017, DEC-018, DEC-019, DEC-020, DEC-023, DEC-024, DEC-025, DEC-026, DEC-027, DEC-028, RES-001, RES-002, RES-003, RES-004, RES-005, RES-006, DEC-029, DEC-030, RES-007, DEC-031, DEC-032, DEC-033, DEC-034, RES-008, RES-009, RES-010, RES-011, RES-012, DEC-035, DEC-036, DEC-037, DEC-038, DEC-039, DEC-040, DEC-041, DEC-042, DEC-043, DEC-044, DEC-045, DEC-051, DEC-052, RES-013, RES-014, DEC-053, DEC-054, DEC-055, DEC-056, DEC-057, DEC-058, DEC-059, DEC-060, RES-015, DEC-061, DEC-062, DEC-064, RES-016, DEC-065, RES-017, DEC-066, RES-019, DEC-067, RES-018]
||||||| base
sources: [DEC-001, DEC-002, DEC-003, DEC-004, DEC-005, DEC-006, DEC-007, DEC-008, DEC-009, DEC-010, DEC-011, DEC-012, DEC-013, DEC-014, DEC-015, DEC-016, DEC-017, DEC-018, DEC-019, DEC-020, DEC-023, DEC-024, DEC-025, DEC-026, DEC-027, DEC-028, RES-001, RES-002, RES-003, RES-004, RES-005, RES-006, DEC-029, DEC-030, RES-007, DEC-031, DEC-032, DEC-033, DEC-034, RES-008, RES-009, RES-010, RES-011, RES-012, DEC-035, DEC-036, DEC-037, DEC-038, DEC-039, DEC-040, DEC-041, DEC-042, DEC-043, DEC-044, DEC-045, DEC-051, DEC-052, RES-013, RES-014, DEC-053, DEC-054, DEC-055, DEC-056, DEC-057, DEC-058, DEC-059, DEC-060, RES-015, DEC-061, DEC-062, DEC-064, RES-016, DEC-065, RES-017, DEC-066]
---
# SPEC-001: The todos skill

## Objective

Build one agent skill, `todos` (DEC-034), that creates and maintains a list as one interactive claude.ai artifact, the **page**. Its to-dos stand in the page's own database (DEC-032). A person reads the page, completes steps, and changes a to-do's status, priority, category and blockers. Claude changes the same to-dos, from any chat and in a voice call.

The page tells an agent to load the `todos` skill before it changes anything, and where to install it from (DEC-002).

The user is Peter, with Claude in claude.ai, in a voice call and in Claude Code. It succeeds when he asks once for a list and gets the page, when what he does there counts at once, and when a to-do that he changes by voice changes on the open page in front of him. Nothing asks him for a permission.

### Where the list lives

The database is the only copy, and the page shows it live:

| Document | Holds |
|---|---|
| `meta/list` | The list's title, time zone, categories and tags, the notice for agents, and the History of the list itself |
| `todos/<ID>` | One to-do: its facts, its details, its steps under their IDs, and its own History |
| `backups/<ID>`, `backups/list` | The last three versions of that to-do or of the list, each as it was after a change (DEC-057) |

An action is one write for each to-do that it changes, with the new values and its History entry in it (DEC-033). The entry says who did it, and each fact that changed with its old and its new value (DEC-040). This holds for a click on the page and for Claude. Status, next step and "blocked" are not written, because they follow from the facts (DEC-005).

- **The page** writes a change to the database and shows what the database says (DEC-035). That takes a few milliseconds. When saving fails, the change goes away again and a message says so.
- **The open chat** can get a note from the page with the person's next message: every action by a person with its old and new values, as many as fit, how many more there are, and which to-do they look at (DEC-036). The skill says how Claude works through it.
- **Claude** saves the database as files and says what should change. The skill's script prepares the writes, each with its History entry and its backup, and refuses a change that would break the list (DEC-059). Without Bun, Claude writes by hand, as the skill's reference says.
- **An agent without the skill** finds the notice in `meta/list`. It asks whether to install the skill. When it can't, and the person still wants the change, the notice says how a change and its History entry go into one write.

An agent can write the database wrongly, so the page reads it with care: a damaged to-do is drawn with what is left of it, and a message names it.

### Lists from other trackers

A list can start from Jira, GitHub issues, a brain spec, a brain idea or something like them (DEC-051). A reference of the skill says what becomes of each fact (DEC-060). The list is a copy from that moment, and each to-do links back to where it came from.

### Backups

Whoever changes a to-do also backs it up: the page for a person, Claude for itself (DEC-057). When the page opens, it makes the backups that are missing. A damaged to-do is never backed up.

When a list is damaged, Claude's script restores what is damaged from its newest right version, in the same page (DEC-058). Claude asks first when a change that the person made would be lost, also one that has no entry.

The database goes when the page is deleted, and the backups with it. A JSON export of every to-do holds the whole list, and the script makes the same list from it again (DEC-056).

### Upgrades

A list remembers in `meta/stamp` the format of its documents and a fingerprint of its page. Before Claude does anything with a list, its script `upgrade` compares that stamp with the skill (DEC-066). A page that is out of date is built again from the list and published over the same artifact, only when it differs. Documents in an older format change first, step by step, with their backups and with no History entry. A list that is newer than the skill is not changed, and Claude asks for the newest release. Until a list is up to date, the script makes no change to it, except to bring back a lost `meta/list` alone, which `upgrade` needs (DEC-067). A page from now on writes nothing before it has read the format, nor to a list whose format is newer than it knows, and then it says so. A page that is open loads the new one by itself, within about a second, and keeps the database (RES-019).

### After a to-do is opened again

When somebody worked on a to-do that it blocks, the page asks at once which of those start over. What to check on them is not for the person to work out. Claude sees in the note and in the History what was opened, looks at what it blocks, and suggests what to check, redo or change. It changes nothing until the person says yes (DEC-055). It writes a Suggestion when the person is not there to decide (DEC-025).

### The page template

- A sticky app header: a white checklist icon on a small tile in the blue of the solid buttons, the list's name, an icon button that opens the export (DEC-052), one that opens the History in a drawer, with a tooltip as every icon button on the page has, and an icon button that opens the help, and a theme switcher (DEC-018). The help is a dialog with what is good to know and what each key does, drawn as key caps. All of them, and the parts of the toolbar, are as tall as a small button, 32 px. On a phone the switcher is an icon button that opens a menu with the same three choices.
- Categories with open counts in a sidebar, as a table of contents, which is a drawer on a phone (DEC-027). The drawer has the header of the page at the same place, with the same button, which closes it. A button in the header with a side panel icon opens it.
- Three views of the same to-dos (DEC-020):
  - **List**: cards, sorted from a menu by priority, status, due date or title. Each group of them has a label over it, such as Now, In progress, Tomorrow or B, and what is done comes last under Done. By priority, whatever blocks a to-do stands before it, under the label of what it holds up. Each sort goes in ascending or descending order. What is done, and without a due date when they are sorted by it, comes last in both (DEC-020). Only the cards near the screen are in the page, so that a list of hundreds stays fast (DEC-026).
  - **Status**: a table with a column for each status and a lane for each category, or for each priority or due date, or with no lanes (DEC-045). A lane can be closed. A card can be dragged to another status, and a column can be collapsed (DEC-043).
  - **Deps**: a map of all that is still in the way. An arrow says which step is blocked when it is not the whole to-do. Each to-do has its status and priority as menus. The to-dos without a dependency stand under it in a table (DEC-038).
- All views have the same width. Below 768 px the switch between them is a menu behind an icon, so that the search and every button stand in one row.
- A card shows what matters at a glance: its title, status and priority, then its due date, category and tags, then one step. A due date is red when it is today or late, and amber in the three days before (DEC-037). What blocks it shows as the Blocked badge. In all three views a click anywhere on a to-do opens its detail view, but for what has a use of its own there, such as a menu or the steps. The pointer is a hand, and the card gets a little darker (DEC-044).
- The status and the priority on a card and in the detail view are badges that open a menu, where a person changes them (DEC-023).
- Steps work the same on a card and in the detail view: a heading with the active step ("Step 3 of 4" and its words), and two buttons that complete it or go back one. The heading opens a stepper with all of them. The buttons stand where an option of the steps says, by the width of the screen (DEC-064): in the heading as two joined arrows, or after the steps as "Prev" and "Next", which are hidden while the steps are closed. A list card and the detail view have the arrows, and on a phone "Prev" and "Next". A to-do has no steps or at least two, because one step alone is the to-do itself (DEC-024).
- Opening a done to-do again asks which step to go back to, when it has steps and goes back to In progress or Blocked. When somebody worked on a to-do that it blocks, the page also asks which of those start over (DEC-025).
- What Claude suggests stands over the list and in the to-do's detail view, until the person dismisses it.
- Blocked by and Blocks are sections that open to a table of to-dos, where a person changes their priority and status or takes one out (DEC-028). Something outside the list, such as an order, is a to-do of its own with a link (DEC-039). Links is a section that opens to a list. Each has its name in bold and a count. They stand only in the detail view. Blocked by and Blocks stand there also without a to-do, with a button in the head that adds some, and an Empty State inside. A done to-do has no such button, and no section that would be empty. History has the same heading. All four start closed, and the steps start open.
- A detail view for each to-do, with an address of its own. It shows every fact in the same order as a card, with the ID last, its details as formatted text that opens when it is long, its steps, what blocks it, what it blocks, its links, and its whole History as a timeline. Its header stays in view, with the title, the status, the priority and an icon to close it.
- A History entry is one action: its day and time, a badge when Claude did it, the to-do, and a list of what it did. Each type of change has its own icon there, and values look as they do on a card, such as a tag or a status. It also shows what the action blocked or unblocked, with a link, and those to-dos show it in their own History. The page works that out and saves none of it (DEC-040).
- An entry that can be reverted has a button for it at the end of its first line. A dialog says what goes back, what stays and why, and which to-dos are blocked again. One of those with progress can start over, with a switch that starts off. The revert is an entry of its own with a link to the one it reverted, and that one shows Reverted (DEC-041).
- The History of the list and of a to-do holds every action, however many. Only the rows near the screen are in the page (DEC-026). A long one has a search, and in the detail view the name of a section stays in sight, so that it can be closed from anywhere (DEC-018).
- A toolbar with the search at its start, and the views at its end beside two icon buttons. Sort is there in List, Group in Status, and Filters in both. The Filters button shows how many filters are on and its menu has a section for status, priority and tags, with every choice in sight. Status is there only in List, where Done starts off. The tooltip of a button that opens something stays away when that closes again. The toolbar stays in view under the header while the list scrolls.
- A context menu on a to-do, in all three views: open it, give it another status, copy its ID and title. A short message confirms the last two, with an Undo for the status.
- In the Status view, a card can be dragged with a mouse or a pen to another column, with the same result and the same dialogs as the status menu (DEC-042). In another lane it also gets the category or the priority of that lane. The names of the columns stay in sight. A button beside each name collapses the column to a strip with its name and its count, which still takes a card and opens again on a click (DEC-043). An open column is never too narrow for the last line of a card, and never wider than a third of the row, from the left. The view scrolls sideways when they need more room, also while a card is dragged to its edge. A card is built like a card in the List view: the title, then the due date and the priority as a data list, then the same steps as a list card (DEC-062). Its heading has the whole width for the active step, and "Prev" and "Next" stand after the steps (DEC-064). The priority is a menu, and the due date leaves out the date in brackets, for which the card has no room. Each group's column draws only its cards near the screen, also in Done, which shows all of them (DEC-065). The heading of the lane in sight stays under the names of the columns until the next one pushes it out, and closing it there keeps the person's place. The arrow on a lane's button points down while the lane is open and right while it is closed (RES-018). Going to another view closes every message. Beside each status and each category stands how many to-dos it has, as a badge. A done to-do looks like the others there, because its column says that it is done.
- A status that a to-do can't have now is refused with the reason. The message stays until the person closes it, and until then the card has a red border and the column that wouldn't take it a dashed red one.
- Light or dark, as the person chooses or the system says. The whole page stands in the design system's theme scope, so that every component knows which (RES-004).
- Headings, text, tags, stacks and rows are the design system's components, with its type styles.
- A footer with the way to change the list and the notice for agents, in one paragraph. It stands at the bottom of the window also under a short list.
- The dialog for the export has a method, a format and the to-dos with checkboxes under their categories. It saves a CSV file that Jira can take, or a JSON file with everything, from which the list can be made again (DEC-052, DEC-056). The export of claude.ai itself holds every to-do, also the ones that a filter hides.
- A message says when a change was not saved, and when the page can't reach its list and may show an older copy.
- A change that Claude makes shows on the open page by itself, and moves nothing that the person is using.
- A step that another to-do blocks cannot be completed. Its to-do has the status Blocked until that other one is done, also while other steps on it can still be completed (DEC-028). The section Blocked by of its detail view names the other one.
- A view with nothing to show says why and what to do next, in the design system's Empty State: no to-dos yet, nothing that fits the search or the filters, all done, or nothing that depends on anything else. Its button clears what hides the to-dos.
- Skeletons in the shape of the list while it loads. A spinner on the step's button while its change is saved. Nothing jumps when the content arrives.

## Tech Stack

- claude.ai artifacts with a database, a room and downloads. No connector, no scheduled task and no Claude Doc.
- `@acmelabs/design-system-browser` 0.3.3, loaded from jsDelivr.
- `@tanstack/virtual-core` 3.22.2, `@tanstack/markdown` 0.0.13 and `@atlaskit/pragmatic-drag-and-drop` 4.0.1, each as a built file in the skill (`bun run vendor`).
- Bun 1.5 for everything: TypeScript, Bun's own APIs, `bun:test`, and its own type check, linter and formatter (DEC-004, DEC-031). The skill's scripts use no packages.

## Commands

```
bun install
bun test                # the scripts and the page's rules
bun run test            # bun test, and the checks of the records, the skill and the versions
bun run preview         # the page with sample to-dos and a stand-in for Claude
bun run vendor          # puts the packages that the page uses into the skill
bun run check:records   # finds records that have fallen behind the code
bun run check:skill     # the agent-skills structure and trigger checks
bun run validate        # Claude Code's own check of the plugin
bun run changeset       # notes a change for the next release
bun lint                # the rules of the ACMElabs repositories (DEC-031)
bun fmt                 # writes the format
bun run check           # the types, lint, format, the tests, both checks and the versions
```

## Project Structure

```
plugin/skills/todos/SKILL.md                  the workflow, under 500 lines
plugin/skills/todos/references/               the exact form of the database, and what becomes of an issue from another tracker, opened when a step needs it
plugin/skills/todos/assets/page/              the page template: HTML, styles and its TypeScript
plugin/skills/todos/assets/page/vendor/       the packages that the page uses, as built files
plugin/skills/todos/scripts/                  checks a list, works out its state, prepares a change, restores, exports, and builds the page
**/__tests__/                         the tests of the files beside them
evals/cases/todos.json                trigger and behavior evals
evals/fixtures/todos/                 inputs for the behavior evals
scripts/preview/                      serves the page with sample to-dos
scripts/check-records.ts              finds records that have fallen behind the code (DEC-010)
scripts/check-skill.ts                runs the agent-skills checks
scripts/validate.ts                   runs Claude Code's own check of the plugin
scripts/vendor.ts                     puts the packages that the page uses into the skill
plugin/.claude-plugin/plugin.json      the plugin's manifest; people install the folder plugin/ and nothing else (DEC-030)
.claude-plugin/marketplace.json       so that the repository installs directly
.changeset/, .github/workflows/       versions, checks and releases, as in brain
scripts/version/, scripts/release/    copies the version into the manifests, and writes a release's notes
README.md                             for people
AGENTS.md, CLAUDE.md                  for agents who work on this repository
GLOSSARY.md                           the words both use
specs/, docs/                         brain's records
```

## Code Style

Plain functions over a list, named in the glossary's words. No classes, and no packages but the files in `vendor/`.

```ts
/** Where a to-do stands by itself. Whether something blocks it is not its own doing. */
export function ownStatus(todo: Todo): Exclude<Status, "Blocked"> {
  if (isDone(todo)) {
    return "Done";
  }
  return todo.started || todo.steps.some((step) => step.done) ? "In progress" : "To do";
}
```

## Testing Strategy

Three seams, highest first, approved by Peter with this spec on 2026-12-18. Each test file stands in a `__tests__` folder beside the code it tests, under the same name (DEC-009).

1. **The page**: a real published page. Change a to-do on it and read the database; change the database and look at the open page.
2. **The skill**: behavior evals, with the skill and without it.
3. **The scripts and the page's rules**: their output for right and broken lists, with `bun:test`. What needs a browser is checked by looking at it, with `bun run preview`.

## Boundaries

- Always: write an action, its History entry and its backup together; read a to-do right before changing it.
- Ask first: what nobody asked for, such as what follows from a change on the page; a new category, tag or blocker; splitting a to-do into steps; a restore that loses a change of the person.
- Never: put real to-dos in this public repository; ask the person for a permission; delete a to-do or a History entry; make an artifact public.

## User Stories

1. As Peter, I want to ask for a list and get its page, so that I never set one up by hand.
2. As Peter, I want to complete a step on the page, so that I don't have to ask Claude.
3. As Peter, I want what I do on the page to count at once, so that every Claude sees the same list.
4. As Peter, I want to change a to-do in a voice call and see it change on the page, so that I can talk through my list while I look at it.
5. As Peter, I want to do all of this without giving a permission, so that nothing stops me.
6. As Peter, I want to hear it when a change was not saved, so that I can trust the rest.
7. As Peter, I want to undo a wrong click, so that a slip costs nothing.
8. As Peter, I want to see what is due and what is blocked, so that I know what to do next.
9. As Peter, I want to open a to-do and follow its blockers from one to the next, so that I find what really holds it up.
10. As Peter, I want to see my to-dos as a sorted list, by status and by what depends on what, so that I can look at them the way the question needs.
11. As Peter, I want to filter by category, status, priority and tag, so that I see only what matters now.
12. As Peter, I want to search my to-dos, so that I find one without scrolling.
13. As Peter, I want to see that something is loading or saving, so that I never wonder whether it worked.
14. As Peter, I want the page to work on my phone, so that I can finish things anywhere.
15. As Peter, I want the whole history of a to-do, also of changes that Claude made, so that I can see how it got where it is.
16. As Peter, I want several lists, so that a project can have its own.
17. As Peter, I want a copy of a list in a file, from the page or from Claude, so that deleting the page doesn't lose it.
18. As an agent, I want a notice in the list, so that I load the skill before I change it.
19. As an agent, I want the format and the rules in the skill, so that every list follows the newest ones.
20. As an agent, I want to change one fact with one small write, so that I can do it in the middle of a conversation.
21. As an agent, I want a checker, so that I catch a bad ID, value or blocker cycle.
22. As a new user, I want to point my agent at the repository, so that it installs the skill for me.
23. As Peter, I want the same buttons for the steps wherever I see them, so that I never have to work out how they work.
24. As Peter, I want to look at a step without changing it, so that looking around costs nothing.
25. As Peter, I want details that hold more than one line, so that sizes, materials and links stand with the to-do.
26. As Peter, I want to see every filter and what is on in one look, so that I know why a to-do is missing.
27. As Peter, I want something outside my list to count as a blocker, with a link to it, so that everything in the way stands in one place.
28. As Peter, I want to change a to-do's status and priority where I see them, so that I don't have to ask Claude.
29. As Peter, I want to open a to-do again and say what else has to start over, so that work that no longer fits is not lost sight of.
30. As Peter, I want Claude to look at what I changed on the page and suggest what follows from it, so that I never have to check my own changes.
31. As Peter, I want Claude to know what I changed on the page without telling it, so that we talk about the same list.
32. As Peter, I want to ask for any kind of change in a voice call and see it on the page, so that I never have to stop and type.
33. As Peter, I want a due date that is close to stand out, so that it doesn't surprise me.
34. As Peter, I want to see the old and the new value of every change, so that I know what it was before.
35. As Peter, I want one action to be one entry with everything that came of it, so that I can follow what happened.
36. As Peter, I want to revert an action from the History, so that I can fix a slip or something that Claude misheard, also days later.
37. As Peter, I want to see what a revert does before it happens, so that it never surprises me.
38. As Peter, I want to see whether Claude or I did something, so that I find its mistakes.
39. As Peter, I want to drag a to-do to another status, so that the Status view is also where I change things.
40. As Peter, I want to read why a to-do can't have a status, so that I know what to do first.
41. As Peter, I want Claude to know everything that I changed on the page since my last message, so that I never have to repeat it.
42. As Peter, I want to group the Status view by category, priority or due date, so that I see my to-dos the way the question needs.
43. As Peter, I want to say from a to-do what it blocks, so that I don't have to open each of the others.
44. As Peter, I want to export the to-dos that I select as a file, so that I can go on with them in Jira or another tool.
45. As Peter, I want Claude to make the same export when I ask for it, so that I can have the file without opening the page.
46. As Peter, I want every change backed up without asking for it, so that a mistake never costs me my list.
47. As Peter, I want Claude to restore a damaged list in the same page, so that its address and everything that links to it still work.
48. As Peter, I want a list made from Jira or GitHub issues, so that I don't have to type what exists already.
49. As Peter, I want a list that an older release of the skill made brought up to date before Claude changes it, so that a new release never breaks a list that I have.

## Out of scope

- Adding to-dos on the page, or changing anything else than steps, status, priority, category and blockers. Ask Claude for those.
- A sync with Jira, GitHub or another tracker (IDEA-003).
- Sharing a list with other people.
- Reminders and notifications.
- Peter's current To-dos doc. He decides later how to move it over.
- Lists that were made with a doc. Nothing reads them or moves them over.
- The list as a document, to read or to comment on.

## Prior-art tests

None in this repository. The evals follow `evals/cases/` in addyosmani/agent-skills. The tests follow `scripts/**/__tests__/` in acmelabs-15/brain.

## Success Criteria

- One request creates a page with its to-dos, and nothing asks for a permission, then or later.
- A change on the page stands in its database within a second, with its History entry in the same document.
- A change that Claude makes shows on the open page without a reload, from this chat, from a new one and in a voice call.
- The skill has a write for every fact of a to-do, a step and the list, and a test that reads each one.
- With the skill loaded, every change by Claude has its History entry, also in a voice call.
- Reverting an action gives every fact its value from before, unless it changed again since, and a second revert brings the action back.
- A value that doesn't fit the entries about it is named by `check` and in the History, and is never reverted by guessing. A fact that no entry names yet can change without being noticed.
- After several changes on the page, the note with the next message has all of them, or says how many are missing, and Claude's answer fits the list after the last one.
- Two changes to different facts of one to-do at the same moment are both kept.
- A list that `read` took from a page, or from a JSON export of every to-do, gives the same database again.
- After any change, by the page or by Claude, the newest version in `backups` is what the database holds.
- A to-do whose document was ruined or deleted comes back with one `restore`, with its last change.
- A list that an older release published gets the new page from one `upgrade`, keeps every document as it was, and no command changes it before that.
- A page that reads a newer format than it knows shows a message that asks for the newest release, and none of its actions writes to the list.
- From any to-do's detail view, a person reaches what blocks it, and comes back, with the keyboard alone.
- With the same search, category, priorities and tags, List as it starts and Status show the same open to-dos. Status also shows the ones that are done, and ignores the statuses chosen in List. Deps shows everything that is still in the way.
- The steps of a to-do have the same buttons on a card of List, closed or open, and in the detail view. A card of Status has them once its steps are open. All of them act on the same step.
- Details with paragraphs, lists and links show as formatted text.
- The header stays visible while scrolling, at 360 px and at 1440 px.
- A list from another tracker has every to-do that was asked for, with its steps, its blockers and a link back, and says what was left out.
- An exported CSV file has a row for each selected to-do and step, with its parent before it, and every blocker that goes along on both sides. The JSON file has every fact and the History. Claude's file is the same as the page's.
- `bun run check` passes, which includes the agent-skills structure and trigger checks.
- Test runs with the skill meet more of their expectations than runs without it.
- An agent given only the repository's link installs the skill.
- `todos@acmelabs` installs from the ACMElabs marketplace and `todos@todos` from this repository, and a release reaches both.

## Open Questions

None.
