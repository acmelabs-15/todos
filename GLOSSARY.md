# Todos

A to-do list that a person and Claude share. Both change the same to-dos, the person on a page and Claude with a tool.

## Language

**List**:
One set of to-dos, held by one page.
_Avoid_: Project

**Page**:
The interactive artifact where a person reads and changes a list.
_Avoid_: App, dashboard, doc

**Database**:
The store that claude.ai keeps with a page. It holds the list, and nothing else does.
_Avoid_: Storage, backend, sheet

**Document**:
One entry of the database: one to-do, or what is true for the whole list.
_Avoid_: Doc, record, file

**View**:
One way the page shows the same to-dos: List, Status or Deps.
_Avoid_: Tab, mode, board

**Card**:
The short form of a to-do on the page: what matters at a glance, and one step.
_Avoid_: Row, tile

**Lane**:
One row of the Status view. It holds the to-dos of one category.
_Avoid_: Swimlane, row

**Filter**:
A choice that narrows what a view shows: a category, statuses, priorities or tags.
_Avoid_: Facet, query

**Detail view**:
The full form of a to-do on the page, with its steps, its details, its history, what blocks it and what it blocks.
_Avoid_: Modal, to-do page

**To-do**:
One thing to get done, with an ID such as T-001.
_Avoid_: Task, item, ticket

**Fact**:
Something that is written about a to-do, such as its due date. What follows from the facts, such as its status, is not a fact.
_Avoid_: Field, property, column

**Details**:
Everything else worth knowing about a to-do, in as many words as it needs. They are markdown, not a fact.
_Avoid_: Notes, description

**Status**:
Where a to-do stands: To do, In progress, Blocked or Done. It follows from the facts, so nobody writes it.
_Avoid_: State, stage

**Next step**:
The first open step that nothing blocks.
_Avoid_: Next action, current step

**Active step**:
The step that a person is on, which a card or a detail view names. It is the next step, or the last one when all are done.
_Avoid_: Current step, shown step, selected step

**Step**:
One concrete action of a to-do, with an ID such as T-001.2. A to-do that is one action has none.
_Avoid_: Subtask, checklist item

**Change**:
What a person or Claude did to a to-do or to the list. It is one write, with its History row in it.
_Avoid_: Tick, update, event

**Suggestion**:
What Claude thinks a person should do about a to-do, left there when nobody was there to answer. Only the person acts on it.
_Avoid_: Recommendation, warning, comment

**Review**:
A note on a to-do that the person opened again, with the to-dos that waited for it. Claude looks at them the next time and takes the note away.
_Avoid_: Check, follow-up

**Blocker**:
Whatever has to be out of the way before a to-do or step can go on: another to-do or step, or an external blocker.
_Avoid_: Dependency, prerequisite

**External blocker**:
A blocker outside the list, such as an order or a reply. It has a name, and a link when there is a page for it.
_Avoid_: Waiting on, outside dependency

**History**:
Every change of a to-do or of the list, newest first. A row is never edited or deleted.
_Avoid_: Log, changelog, activity

**Copy**:
A list in a file, made from its database. A new page can be made from it.
_Avoid_: Backup, export
