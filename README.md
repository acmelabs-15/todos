# todo

An agent skill that keeps a to-do list you and Claude share.

You work on a page. Claude works in a doc. The skill makes both, and keeps them the same: tick a step on the page, and it is checked in the doc a moment later, without asking Claude.

> **In progress.** The doc, the page and the sync between them work, with a sample list. The skill's instructions, its evals and the install steps come next. [The plan](specs/SPEC-001-todo-skill/tasks/plan.md) shows where each part stands.

## What you get

**The page** is an interactive claude.ai artifact, built with the ACMElabs design system.

- **Order** shows your to-dos as cards. The most urgent comes first, and whatever blocks a to-do stands before it.
- **Board** shows where everything stands: a column for each status, a lane for each category.
- **Map** draws what blocks what.
- **Dates** groups the cards by when they are due.
- A card shows one step and what is in its way, with buttons to complete it or look at the others, and opens to show them all.
- **Filters** narrows every view by status, priority and tag, from one menu that shows every choice.
- Right-click a to-do, or hold it on a phone, to open it, finish its next step or copy its ID for Claude.
- Open a to-do to see its steps, its details, its history as a timeline, what blocks it and what it blocks. Each of those is a link to the next one.
- The clock in the header opens the recent history of the whole list.
- The header always shows whether the page and the doc are the same. Press it to see when they last synced.

**The doc** is a Claude Doc, and the source of truth. It holds each to-do's facts, its details, its steps, the rules for changing it, and a History of every change. Any agent that opens it can follow it, even without the skill.

Both are private to you until you share them.

## How a tick reaches the doc

1. You tick a step. The page saves it at once.
2. After 20 quiet seconds, the page starts the list's sync task, a Claude session that runs in the background.
3. That session checks the step in the doc, adds a History row, and updates the page.

The first time, claude.ai asks whether the page may start it. If a sync can't run, your ticks stay saved, and the page says so.

## Work on it

You need [Bun](https://bun.sh) 1.4.

```
bun install
bun run preview   # the page with sample to-dos, at http://localhost:4173
bun test
bun run check     # the types, the tests and the records
```

The skill is in [`skills/todo/`](skills/todo/). Its main script also works alone, on a list in JSON or on an exported doc:

```
bun skills/todo/scripts/todo-list.ts check <list>   # what breaks the format
bun skills/todo/scripts/todo-list.ts status <list>   # status, next step and blockers, in order
```

[`AGENTS.md`](AGENTS.md) has the rules for changing this repository, [`GLOSSARY.md`](GLOSSARY.md) the words it uses, and [`docs/decisions/`](docs/decisions/) why it is the way it is.

Every to-do in this repository is invented.

## License

[MIT](LICENSE)
