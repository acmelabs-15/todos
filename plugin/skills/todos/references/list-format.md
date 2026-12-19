# List Format

How the `todos` skill writes a list in its page's database. The skill has the steps; this file has the exact form of what they write. Open the section you need when you reach that step. It is not meant to be read top to bottom.

## Table of Contents

- [The database](#the-database)
- [Facts](#facts)
- [Steps](#steps)
- [IDs](#ids)
- [Status and next step](#status-and-next-step)
- [History](#history)
- [Writes](#writes): [one fact](#one-fact-of-a-to-do), [steps](#its-steps), [a whole to-do](#a-whole-to-do), [the list itself](#the-list-itself)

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
| A title, the details, or the words or the place of a step | `Title changed`, `Details changed`, `Step changed` or `Order changed` |
| Any other fact | Its name with the old and the new value, and `blank` for none: `Priority: P2 → P0`, `Blocked by: blank → T-003` |
| A category or tag in the list | `Category added: Garden`, and the same with `renamed`, `removed` or `Tag` |

A `review` has no row: it is a note for you, not a change.

## Writes

Every change is an `update` of one document, with the version that you read:

```json
{
  "op": "update", "path": "todos/T-004", "ifVersion": 7,
  "data": { "priority": "P0", "history": { "2030-04-03T08:10:00Z": [{ "id": "T-004", "change": "Priority: P2 → P0" }] } }
}
```

The tables below leave `history` out. Add it to each write as above, with the words of the last column. A change of several facts is one write with several rows under one time.

An `update` merges what has a name, at every depth, and replaces a list in brackets as a whole. So name only what changes, but send all of `tags`, `blockedBy`, `externalBlockers` or `links` when one of them does. The examples change the to-do at the top of this file.

A link between two to-dos stands in one place only, as `blockedBy` of the one that waits. What a to-do blocks is never written, because it follows from that. Before you add a blocker, look at two things: its ID is in the list, and it doesn't wait for this to-do itself, also not by way of others. Either would block the to-do for good, and the page then calls it damaged.

### One fact of a to-do

| To | Write | History |
| --- | --- | --- |
| Rename it | `{"title": "Plant both beds"}` | `Title changed` |
| Move it to another category | `{"category": "House"}` | `Category: Garden → House` |
| Change the priority | `{"priority": "P0"}` | `Priority: P2 → P0` |
| Change the due date | `{"due": "2030-05-19"}` | `Due: 2030-05-12 → 2030-05-19` |
| Take the due date away | `{"due": ""}` | `Due: 2030-05-12 → blank` |
| Add a tag | `{"tags": ["#outside", "#quick"]}` | `Tags: #outside → #outside, #quick` |
| Take a tag off | `{"tags": []}` | `Tags: #outside → blank` |
| Add a blocker from this list | `{"blockedBy": ["T-001", "T-003.2", "T-006"]}` | `Blocked by: T-001, T-003.2 → T-001, T-003.2, T-006` |
| Take a blocker away | `{"blockedBy": ["T-001"]}` | `Blocked by: T-001, T-003.2 → T-001` |
| Add a blocker from outside the list | `{"externalBlockers": [{"text": "Soil order", "url": "https://example.com/orders/7"}, {"text": "The last frost", "url": ""}, {"text": "A reply from Sam", "url": ""}]}` | `External blockers: Soil order, The last frost → Soil order, The last frost, A reply from Sam` |
| Settle one from outside | `{"externalBlockers": [{"text": "The last frost", "url": ""}]}` | `External blockers: Soil order, The last frost → The last frost` |
| Add a link | `{"links": [{"text": "Bed plan", "url": "https://example.com/plan"}, {"text": "Seed shop", "url": "https://example.com/seeds"}]}` | `Links: Bed plan → Bed plan, Seed shop` |
| Change the details | `{"details": "Sun from 10 to 4. **Beans** go at the back."}` | `Details changed` |
| Start it | `{"started": true}` | `Started` |
| Say that nobody works on it yet | `{"started": false}` | `Not started` |
| Finish one without steps | `{"done": true}` | `Checked` |
| Open one without steps again | `{"done": false}` | `Unchecked` |
| Leave a suggestion | `{"suggestion": "Check the forecast first."}` | `Suggestion added` |
| Take one away that the person follows | `{"suggestion": ""}` | `Suggestion followed` |
| Take one away that they don't want | `{"suggestion": ""}` | `Suggestion dismissed` |
| Clear a `review` that you told them about | `{"review": []}` | No row |

### Its steps

The row has the step's ID.

| To | Write | History |
| --- | --- | --- |
| Finish a step | `{"steps": {"T-004.2": {"done": true}}}` | `Checked` |
| Open a step again | `{"steps": {"T-004.1": {"done": false}}}` | `Unchecked` |
| Change its words | `{"steps": {"T-004.2": {"text": "Plant the beans"}}}` | `Step changed` |
| Add one at the end | `{"steps": {"T-004.3": {"text": "Water them", "done": false, "order": 3}}}` | `Added` |
| Add one between two others | `{"steps": {"T-004.3": {"text": "Loosen the soil", "done": false, "order": 1.5}}}` | `Added` |
| Move one to the front | `{"steps": {"T-004.2": {"order": 0.5}}}` | `Order changed` |
| Change what blocks one | `{"steps": {"T-004.2": {"blockedBy": ["T-002", "T-003"]}}}` | `Blocked by: T-002 → T-002, T-003` |

### A whole to-do

**One that is done**, when it has steps: complete each one that is still open. Opening it again is the same with `false`, for the steps to do again.

```json
{
  "steps": { "T-004.2": { "done": true }, "T-004.3": { "done": true } },
  "history": {
    "2030-04-03T08:10:00Z": [{ "id": "T-004.2", "change": "Checked" }, { "id": "T-004.3", "change": "Checked" }]
  }
}
```

**One that is dropped** is done too, and its details say why:

```json
{
  "steps": { "T-004.2": { "done": true } },
  "details": "Dropped on 2030-04-03: the garden center plants them for us.",
  "history": {
    "2030-04-03T08:10:00Z": [{ "id": "T-004.2", "change": "Checked" }, { "id": "T-004", "change": "Details changed" }]
  }
}
```

**A new one** is a `set` of a document that isn't there yet, such as `todos/T-009`, so it has no version. When it is refused, somebody took that number, so use the next one:

```json
{
  "title": "Return the library books", "category": "Errands", "priority": "P2", "due": "2030-04-05",
  "history": { "2030-04-03T08:10:00Z": [{ "id": "T-009", "change": "Added" }] }
}
```

### The list itself

These go to `meta/list`, and the ID in their row is blank. The examples start from the title "Spring projects", the categories `Garden` and `House`, and the tag `#outside`.

| To | Write | History |
| --- | --- | --- |
| Rename the list | `{"title": "Summer projects"}` | `Title changed` |
| Change the time zone | `{"timeZone": "Europe/Paris"}` | `Time zone: America/Los_Angeles → Europe/Paris` |
| Add a category | `{"categories": ["Garden", "House", "Errands"]}` | `Category added: Errands` |
| Put the categories in another order | `{"categories": ["House", "Garden"]}` | `Categories: Garden, House → House, Garden` |
| Add a tag | `{"tags": ["#outside", "#quick"]}` | `Tag added: #quick` |

**Another name for a category or a tag** stands in the list and in every to-do that has it. Change `meta/list` and all of those in one call, so that none keeps the old name. The row in `meta/list` is `Category renamed: Garden → Yard` or `Tag renamed: #quick → #short`, and each to-do has its own, `Category: Garden → Yard`. Taking one out of the list works the same: give its to-dos another first. Its row is `Category removed: Garden` or `Tag removed: #quick`.
