# List Format

How the `todos` skill writes a list: in its doc, and in its page's database. The skill has the steps; this file has the exact form of what they write. Open the section you need when you reach that step. It is not meant to be read top to bottom.

## Table of Contents

- [The doc](#the-doc)
- [Facts](#facts)
- [Details and checkboxes](#details-and-checkboxes)
- [IDs](#ids)
- [Status and next step](#status-and-next-step)
- [History](#history)
- [The page's database](#the-pages-database)

## The doc

At the top stand the notice, the links between the three parts, the time zone, and the list's own categories and tags. Then come To-dos and History, and nothing else. The scripts read the doc strictly: a line that fits nothing below is an error that names the line.

A to-do is a heading with its ID and title, then its facts, its details and its checkboxes. This one has everything that a to-do can have:

```markdown
### T-004: Plant the beds

- **Category**: Garden
- **Priority**: P2
- **Due**: 2030-05-12
- **Tags**: #outside
- **Blocked by**: T-001, T-003.2
- **External blocker**: [Soil order](https://example.com/orders/7)
- **External blocker**: The last frost
- **Links**: [Bed plan](https://example.com/plan) [Seeds](https://example.com/seeds)
- **Started**: yes
- **Suggestion**: The beds got longer, so check whether you have enough seeds.

> Sun from 10 to 4. **Tomatoes** go at the back.

- [x] T-004.1 Buy the seedlings
- [ ] T-004.2 Plant the tomatoes (blocked by T-004.1, T-002)
```

## Facts

The facts stand in this order, and one with no value has no line:

| Fact | Value |
| --- | --- |
| **Category** | One of the list's categories |
| **Priority** | `P0`, `P1`, `P2` or `P3` |
| **Due** | A date, `YYYY-MM-DD` |
| **Tags** | Any of the list's tags, separated by spaces |
| **Blocked by** | The IDs of the to-dos or steps that have to be done first, separated by commas |
| **External blocker** | Something outside the list that holds it up: a markdown link, or only its name when there is no page for it. Each has a line of its own. When it is done, take its line away, because nothing else tells that it no longer holds the to-do up |
| **Links** | Markdown links, separated by spaces |
| **Started** | `yes`, once somebody works on it. It matters only while no step is checked |
| **Suggestion** | What Claude suggests, in one or two sentences. A sync run writes it, and a person decides |

## Details and checkboxes

- **Details** stand under the facts as a quote, each line behind a `>`. They may hold paragraphs, lists, bold words and links.
- **A step** is one checkbox line that starts with its ID. Its own blockers stand at the end of the line.
- **A to-do without steps** has one checkbox line of its own instead: `- [ ] T-004 Done`. That line goes when the to-do gets its first step.

## IDs

An ID never changes and is never used again. A new to-do gets the next unused number and stands last. A new step gets the next unused number of its to-do.

## Status and next step

Neither is ever written, because they follow from the facts. `status` works them out. A to-do is the first of these that fits:

- **Done**: every checkbox is checked.
- **Blocked**: it has an external blocker, or an open blocker holds up the to-do or every open step.
- **In progress**: a step is checked, or it is started.
- **To do**: none of these.

The next step is the first open step that nothing blocks, or the first open one when all are blocked.

## History

History is a table with one row for each change, newest first. A row has the date in the list's time zone, the ID, and what changed:

| Change | What the row says |
| --- | --- |
| A new to-do or step | `Added` |
| A checkbox | `Checked` or `Unchecked` |
| Started | `Started` or `Not started` |
| A suggestion | `Suggestion added`, then `Suggestion followed` or `Suggestion dismissed` |
| A title, the details, or the words of a step | `Title changed`, `Details changed` or `Step changed` |
| Any other fact | Its name with the old and the new value, and `blank` for none: `Priority: P2 → P0` |

IDs that change the same way share one row, separated by commas.

## The page's database

| Document | Holds |
| --- | --- |
| `meta/list` | The list's name, categories and tags, the doc's address, the sync task's ID, and `syncedAt`, when the page last matched the doc |
| `todos/<ID>` | One to-do, as `Todo` in `scripts/list.ts` |
| `meta/history` | The newest 500 History rows: the ones from when the page was built, and the later ones that the page took in. `taken` names the `history` documents that those came from |
| `history/<time>` | Rows added since, which the page takes into `meta/history` when there are more than 20 of these, as `{rows: [{date, id, change}]}`. The name is the time in UTC as digits, such as `20300601093000` |
| `changes/<ID>.<fact>` | What the person changed and the doc does not have yet. Only the page adds these |
| `meta/sync` | When a run started or failed |
