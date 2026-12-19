# List Format

How the `todos` skill writes a list in its page's database. The skill has the steps; this file has the exact form of what they write. Open the section you need when you reach that step. It is not meant to be read top to bottom.

## Table of Contents

- [The database](#the-database)
- [Facts](#facts)
- [Steps](#steps)
- [IDs](#ids)
- [Status and next step](#status-and-next-step)
- [History](#history)
- [Writes](#writes)

## The database

| Document | Holds |
| --- | --- |
| `meta/list` | The list itself: `title`, `timeZone`, `categories`, `tags`, the `notice` for agents, and `history` for what changed about any of them |
| `todos/<ID>` | One to-do. Its ID is the document's name and stands nowhere inside |

This to-do, `todos/T-004`, has everything that one can have:

```json
{
  "title": "Plant the beds",
  "category": "Garden",
  "priority": "P2",
  "due": "2030-05-12",
  "tags": ["#outside"],
  "blockedBy": ["T-001", "T-003.2"],
  "externalBlockers": [
    { "text": "Soil order", "url": "https://example.com/orders/7" },
    { "text": "The last frost", "url": "" }
  ],
  "links": [{ "text": "Bed plan", "url": "https://example.com/plan" }],
  "details": "Sun from 10 to 4. **Tomatoes** go at the back.",
  "started": true,
  "suggestion": "The beds got longer, so check whether you have enough seeds.",
  "review": ["T-005"],
  "steps": {
    "T-004.1": { "text": "Buy the seedlings", "done": true, "order": 1 },
    "T-004.2": { "text": "Plant the tomatoes", "done": false, "order": 2, "blockedBy": ["T-002"] }
  },
  "history": {
    "2030-04-02T16:05:00Z": [{ "id": "T-004.1", "change": "Checked" }],
    "2030-03-28T09:00:00Z": [{ "id": "T-004", "change": "Added" }]
  }
}
```

## Facts

A fact with no value can be left out. To take a value away, write it blank: `""`, `[]` or `false`.

| Fact | Value |
| --- | --- |
| `title` | A few words, in one line |
| `category` | One of the list's categories |
| `priority` | `P0`, `P1`, `P2` or `P3` |
| `due` | A date, `YYYY-MM-DD` |
| `tags` | Any of the list's tags |
| `blockedBy` | The IDs of the to-dos or steps that have to be done first |
| `externalBlockers` | What holds it up outside the list, as `{text, url}`. The `url` is blank when there is no page for it. Take one out when it is settled, because nothing else tells that it no longer holds the to-do up |
| `links` | Pages that belong to it, as `{text, url}` |
| `details` | Markdown: paragraphs, lists, bold words and links |
| `started` | `true`, once somebody works on it. It matters only while no step is done |
| `done` | `true`, only for a to-do without steps. With steps, they decide it |
| `suggestion` | What Claude suggests, in one or two sentences, when the person is not there to answer |
| `review` | The IDs of the to-dos that waited for this one when the person opened it again on the page |

## Steps

Steps stand under their IDs. Each has its `text`, whether it is `done`, its place as `order`, and `blockedBy` when it has blockers of its own. A to-do that is one action has none.

## IDs

A to-do's ID is `T-` and three digits or more, and a step's is the same with its number: `T-004.2`. An ID never changes and is never used again. A new to-do gets the next unused number. A new step gets the next unused number of its to-do, and any `order`, such as 1.5 to stand between two others.

## Status and next step

Neither is ever written, because they follow from the facts. A to-do is the first of these that fits:

- **Done**: every step is done, or `done` is true when it has none.
- **Blocked**: it has an external blocker, or an open blocker holds up the to-do or every open step.
- **In progress**: a step is done, or it is started.
- **To do**: none of these.

The next step is the first open step that nothing blocks, or the first open one when all are blocked.

## History

`history` has the time of a change in UTC, such as `2030-04-02T16:05:00Z`, and under it one row for each thing that changed then. A row has the ID of the to-do or the step, and what changed. In `meta/list` the ID is blank. Rows are never edited or deleted.

| Change | What the row says |
| --- | --- |
| A new to-do or step | `Added` |
| A step, or a to-do without steps, that is done or not | `Checked` or `Unchecked` |
| Started | `Started` or `Not started` |
| A suggestion | `Suggestion added`, then `Suggestion followed` or `Suggestion dismissed` |
| A title, the details, or the words of a step | `Title changed`, `Details changed` or `Step changed` |
| Any other fact | Its name with the old and the new value, and `blank` for none: `Priority: P2 → P0`, `Blocked by: blank → T-003` |
| A new category or tag in the list | `Category added: Garden` or `Tag added: #quick` |

A `review` has no row: it is a note for you, not a change.

## Writes

An `update` merges what has a name, at every depth, and replaces a list in brackets as a whole. So name only what changes, but send all of `tags`, `blockedBy`, `externalBlockers` or `links` when one of them does. Each `update` needs the version that you read.

**A new priority**, `todos/T-004`:

```json
{ "priority": "P0", "history": { "2030-04-03T08:10:00Z": [{ "id": "T-004", "change": "Priority: P2 → P0" }] } }
```

**A to-do that is done**, with every step that was still open:

```json
{
  "steps": { "T-004.2": { "done": true }, "T-004.3": { "done": true } },
  "history": {
    "2030-04-03T08:10:00Z": [{ "id": "T-004.2", "change": "Checked" }, { "id": "T-004.3", "change": "Checked" }]
  }
}
```

**A new step**:

```json
{
  "steps": { "T-004.4": { "text": "Water them", "done": false, "order": 4 } },
  "history": { "2030-04-03T08:10:00Z": [{ "id": "T-004.4", "change": "Added" }] }
}
```

**A new to-do** is a `set` of a document that isn't there yet, so it has no version. When it is refused, somebody took that number, so use the next one:

```json
{
  "title": "Return the library books", "category": "Errands", "priority": "P2", "due": "2030-04-05",
  "history": { "2030-04-03T08:10:00Z": [{ "id": "T-009", "change": "Added" }] }
}
```

**A new tag**, `meta/list`:

```json
{ "tags": ["#outside", "#quick"], "history": { "2030-04-03T08:10:00Z": [{ "id": "", "change": "Tag added: #quick" }] } }
```
