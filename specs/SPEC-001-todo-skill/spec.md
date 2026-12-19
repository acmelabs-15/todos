---
spec: SPEC-001
sources: [DEC-001, DEC-002, DEC-003, DEC-004, DEC-005, DEC-006, DEC-007, DEC-008, DEC-009, DEC-010, DEC-011, DEC-012, DEC-013, DEC-014, DEC-015, DEC-016, DEC-017, DEC-018, DEC-019, DEC-020, DEC-023, DEC-024, DEC-025, DEC-026, DEC-027, DEC-028, RES-001, RES-002, RES-003, RES-004, RES-005, RES-006, DEC-029, DEC-030, RES-007, DEC-031]
---
# SPEC-001: The todo skill

## Objective

Build one agent skill, `todo`, that creates and maintains a list as two claude.ai artifacts:

- **The doc**: a Claude Doc written for agents. It is the source of truth.
- **The page**: an interactive artifact built with ACMElabs design system web components. A person reads it, ticks steps off, and changes a to-do's status, priority and blockers.

Each one links to the other. Each one tells an agent to stop until the `todo` skill is loaded, and where to install it from (DEC-002).

The user is Peter, with Claude in claude.ai and in Claude Code. It succeeds when he asks once for a list and gets both artifacts, ticks a step on the page, and finds it ticked in the doc, with a History row, without asking Claude.

### How a change reaches the doc

A page cannot edit a doc that exists, so it starts a Claude session that can (DEC-001):

1. Peter ticks a step, or changes a status, a priority or a blocker. The page saves the change in its own database, shows it at once, and says "Syncing".
2. After 20 seconds with no more changes, the page runs the list's sync task. It starts earlier when Peter presses Sync now or leaves the page. Another open page waits 90 seconds, so that one change starts one run.
3. The sync run makes the change in the doc and adds a History row. Everything that can be changed on the page has one, and a test checks that for each new kind of change.
4. When Peter opened a done to-do again, the run looks at the to-dos that wait for it and at their History, and writes what he should check as a suggestion (DEC-025). It changes nothing else.
5. It then updates the page's copy, adds its History rows as one small document, and deletes the changes it brought in. The open page shows "Synced" by itself.

A sync run writes the page's database, so the page reads it with care: a damaged to-do is drawn with what is left of it, and a message names it.

When the sync task is missing, refused or fails, the changes stay saved. The header then says "Sync failed", and its panel and a message in the corner have a Resync button. The message stays until the person closes it. A run that can't do its work says so in the page's database, so the page knows at once. The next sync run, or the next session that opens the list, brings them in first.

### The doc template

It is made for agents (DEC-005):

- At the top: the notice for agents, the page's link, the sync task's ID, the time zone, and this list's categories and tags.
- To-dos: one section for each, with its facts, its details as a quote in markdown, and its steps, or one checkbox when it has none (DEC-024). A fact with no value has no line. Status, next step and "blocked" are not written, because they follow from the facts.
- History: one row for each change, newest first, never edited.

How a to-do is written, and what an agent does when it changes the list, stands in the skill and not in the doc (DEC-029).

The scripts read the doc strictly. A line that is not a fact, a detail, a checkbox or a History row is an error that names the line, because skipping it would lose what it says. Nothing is built from a list before every part of it is checked.

### The page template

- A sticky app header: a white checklist icon on a small tile in the blue of the solid buttons, the list's name, the sync state as a button that opens a panel (DEC-019), an icon button that opens the recent History in a drawer, one that opens the doc, each with a tooltip, as every icon button on the page has, and a theme switcher (DEC-018). All of them, and the parts of the toolbar, are as tall as a small button, 32 px. On a phone the switcher is an icon button that opens a menu with the same three choices.
- Categories with open counts in a sidebar, as a table of contents, which is a drawer on a phone (DEC-027). The drawer has the header of the page at the same place, with the same button, which closes it. A button in the header with a side panel icon opens it.
- Three views of the same to-dos (DEC-020):
  - **List**: cards, sorted from a menu. By priority, whatever blocks a to-do stands before it and is as urgent as what it holds up. By due date, the ones without a date come last. By title, they stand from A to Z. Only the cards near the screen are in the page, so that a list of hundreds stays fast (DEC-026).
  - **Status**: a board with a column for each status and a lane for each category, which can be closed. A card opens its detail view. It cannot be dragged, because the status follows from the steps.
  - **Deps**: which to-do blocks which, as a map.
- All views have the same width. Below 768 px the switch between them is a menu behind an icon, so that the search and every button stand in one row.
- A card shows what matters at a glance: its title, status and priority, then its due date, category and tags, then one step. What blocks it shows as the Blocked badge. Its title opens the detail view.
- The status and the priority on a card and in the detail view are badges that open a menu, where a person changes them (DEC-023).
- Steps work the same on a card and in the detail view: a heading with the active step ("Step 3 of 4" and its words), and two arrows that complete it or go back one. On a phone these are buttons with words, after the steps when they are open. The heading opens a stepper with all of them. A to-do can have no steps.
- Opening a done to-do again asks which step to go back to, and which of the to-dos that wait for it start over (DEC-025).
- What Claude suggests stands over the list and in the to-do's detail view, until the person dismisses it.
- Blocked by and Blocks are sections that open to a table of to-dos, where a person changes their priority and status or takes one out (DEC-028). Links is a section that opens to a list. Each has its name in bold and a count. They stand only in the detail view. History has the same heading. All four start closed, and the steps start open. An external blocker stands in Blocked by with a badge, and opens its link in a new window (DEC-017).
- A detail view for each to-do, with an address of its own. It shows every fact in the same order as a card, with the ID last, its details as formatted text that opens when it is long, its steps, what blocks it, what it blocks, its links, and its history as a timeline. Its header stays in view, with the title, the status, the priority and an icon to close it.
- A toolbar with the search at its start, and the views at its end beside two icon buttons. Sort is there in List, and Filters in List and Status. The Filters button shows how many filters are on and its menu has a section for status, priority and tags, with every choice in sight. Done starts off. The toolbar stays in view under the header while the list scrolls.
- A context menu on a to-do: open it, mark it as done or open it again, copy its ID and title. A short message confirms the last two, with an Undo for the status.
- Light or dark, as the person chooses or the system says. The whole page stands in the design system's theme scope, so that every component knows which (RES-004).
- Headings, text, tags, stacks and rows are the design system's components, with its type styles.
- A footer with the way to change the list and the notice for agents, in one paragraph. It stands at the bottom of the window also under a short list.
- An export of the page holds every to-do, also the ones that a filter hides.
- A step that another to-do blocks cannot be completed, and names that to-do in the detail view.
- A view with nothing to show says why and what to do next, in the design system's Empty State: no to-dos yet, nothing that fits the search or the filters, all done, or nothing that depends on anything else. Its button clears what hides the to-dos.
- Skeletons in the shape of the list while it loads. A spinner on the step's button while its change is saved, and in the header while a sync run works. Nothing jumps when the content arrives.

## Tech Stack

- Claude Docs, claude.ai artifacts (page database and connector access), Claude scheduled tasks.
- `@acmelabs/design-system-browser` 0.3.3, loaded from jsDelivr.
- `@tanstack/virtual-core` 3.22.2, as a file in the skill.
- Bun 1.4 for everything: TypeScript, Bun's own APIs and `bun:test` (DEC-004). The skill's scripts use no packages.

## Commands

```
bun install
bun test                # the scripts and the page's rules
bun run preview         # the page with sample to-dos and a stand-in for Claude
bun run vendor          # puts a new version of TanStack Virtual into the skill
bun run check:records   # finds records that have fallen behind the code
bun run check:skill     # the agent-skills structure and trigger checks
bun run typecheck       # TypeScript
bun run validate        # Claude Code's own check of the plugin
bun run changeset       # notes a change for the next release
bun run lint            # Oxlint, with the rules of the ACMElabs repositories (DEC-031)
bun run format          # Oxfmt, the same way
bun run check           # the types, lint, format, the tests, both checks and the versions
```

## Project Structure

```
plugin/skills/todo/SKILL.md                  the workflow, under 500 lines
plugin/skills/todo/references/               the exact format of a list, opened when a step needs it
plugin/skills/todo/assets/doc-template.md    the doc template
plugin/skills/todo/assets/sync-prompt.md     what a sync run is told
plugin/skills/todo/assets/page/              the page template: HTML, styles and its TypeScript
plugin/skills/todo/scripts/                  checks a list, works out its state, builds and reads the doc, builds the page
**/__tests__/                         the tests of the files beside them
evals/cases/todo.json                 trigger and behavior evals
evals/fixtures/todo/                  inputs for the behavior evals
scripts/preview/                      serves the page with sample to-dos
scripts/check-records.ts              finds records that have fallen behind the code (DEC-010)
scripts/check-skill.ts                runs the agent-skills checks
plugin/.claude-plugin/plugin.json      the plugin's manifest; people install the folder plugin/ and nothing else (DEC-030)
.claude-plugin/marketplace.json       so that the repository installs directly
.changeset/, .github/workflows/       versions, checks and releases, as in brain
scripts/version/, scripts/release/    copies the version into the manifests, and writes a release's notes
README.md, AGENTS.md, GLOSSARY.md     for people, for agents, and the words both use
specs/, docs/                         brain's records
```

## Code Style

Plain functions over a list, named in the glossary's words. No classes and no packages in the skill.

```ts
/** The status a to-do's facts give it. */
function statusOf(todo: Todo, openBlockers: string[]): Status {
  if (isDone(todo)) return "Done";
  if (todo.externalBlockers.length || openBlockers.length) return "Blocked";
  return todo.started || todo.steps.some((step) => step.done) ? "In progress" : "To do";
}
```

## Testing Strategy

Three seams, highest first, approved by Peter with this spec on 2026-12-18. Each test file stands in a `__tests__` folder beside the code it tests, under the same name (DEC-009).

1. **The pair**: a real doc and page. Tick in a browser, then read the doc back.
2. **The skill**: behavior evals, with the skill and without it.
3. **The scripts and the page's rules**: their output for right and broken lists, with `bun:test`. What needs a browser is checked by looking at it, with `bun run preview`.

## Boundaries

- Always: change the doc before the page; add a History row for every change; read the doc again before editing it.
- Ask first: a change to a list the person already has; a new category or tag; splitting a to-do into steps.
- Never: put real to-dos in this public repository; treat the page as the source of truth; delete a to-do or a History row; make an artifact public.

## User Stories

1. As Peter, I want to ask for a list and get both artifacts, so that I never set one up by hand.
2. As Peter, I want to tick a step on the page, so that I don't have to ask Claude.
3. As Peter, I want my ticks in the doc, so that every Claude sees the same state.
4. As Peter, I want to see whether the page is synced, so that I can trust it.
5. As Peter, I want to undo a wrong tick, so that a slip costs nothing.
6. As Peter, I want to see what is due and what is blocked, so that I know what to do next.
7. As Peter, I want to open a to-do and follow its blockers from one to the next, so that I find what really holds it up.
8. As Peter, I want to see my to-dos as a sorted list, by status and by what depends on what, so that I can look at them the way the question needs.
9. As Peter, I want to filter by category, status, priority and tag, so that I see only what matters now.
10. As Peter, I want to search my to-dos, so that I find one without scrolling.
11. As Peter, I want the header to stay in view, so that the sync state is always visible.
12. As Peter, I want to see that something is loading, saving or syncing, so that I never wonder whether it worked.
13. As Peter, I want the page to work on my phone, so that I can tick things off anywhere.
14. As Peter, I want to open the doc from the page and the page from the doc, so that I never hunt for a link.
15. As Peter, I want several lists, so that a project can have its own.
16. As Peter, I want a lost page built again from its doc, so that losing the page costs nothing.
17. As an agent, I want a notice in both artifacts, so that I load the skill before I edit.
18. As an agent, I want the format and the rules in the skill, so that every list follows the newest ones.
19. As an agent, I want one template for each artifact, so that every list comes out the same.
20. As an agent, I want a checker, so that I catch a bad ID, value or blocker cycle before I save.
21. As a sync run, I want the waiting ticks in one place, so that I apply each one exactly once.
22. As a new user, I want to point my agent at the repository, so that it installs the skill for me.
23. As Peter, I want the same buttons for the steps wherever I see them, so that I never have to work out how they work.
24. As Peter, I want to look at a step without changing it, so that looking around costs nothing.
25. As Peter, I want details that hold more than one line, so that sizes, materials and links stand with the to-do.
26. As Peter, I want to see every filter and what is on in one look, so that I know why a to-do is missing.
27. As Peter, I want something outside my list to count as a blocker, with a link to it, so that everything in the way stands in one place.
28. As Peter, I want to change a to-do's status and priority where I see them, so that I don't have to ask Claude.
29. As Peter, I want to open a to-do again and say what else has to start over, so that work that no longer fits is not lost sight of.
30. As Peter, I want Claude to tell me what to check after that, so that I don't have to work it out alone.

## Out of scope

- Adding to-dos on the page, or changing anything else than steps, status, priority and blockers. Ask Claude for those.
- Sharing a list with other people.
- Reminders and notifications.
- Peter's current To-dos doc. He decides later how to move it over.

## Prior-art tests

None in this repository. The evals follow `evals/cases/` in addyosmani/agent-skills. The tests follow `scripts/**/__tests__/` in acmelabs-15/brain.

## Success Criteria

- One request creates a doc and a page that link to each other and both carry the notice.
- A change on the page appears in the doc with its History row, with no request to Claude.
- After that sync, the open page shows the new state without a reload.
- With the sync task missing, changes are kept, and the next session brings them in.
- From any to-do's detail view, a person reaches what blocks it, and comes back, with the keyboard alone.
- List and Status show the same to-dos under the same filters, and Deps shows everything that is still in the way.
- The steps of a to-do have the same buttons on a closed card, an open one and in the detail view, and they act on the same step.
- Details with paragraphs, lists and links come back from the doc as they went in.
- The header stays visible while scrolling, at 360 px and at 1440 px.
- `bun run check` passes, which includes the agent-skills structure and trigger checks.
- Test runs with the skill meet more of their expectations than runs without it.
- An agent given only the repository's link installs the skill.
- `todo@acmelabs` installs from the ACMElabs marketplace and `todo@todo` from this repository, and a release reaches both.

## Open Questions

None. RES-001 confirmed that the page can start the sync task, RES-002 that the map draws in a published page, and RES-003 that a doc keeps details as a quote.
