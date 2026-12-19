# Todos

A to-do list that an agent and a person share. The agent works in a doc, the person works on a page, and the two stay the same.

## Language

**List**:
One set of to-dos, held as one doc and one page that link to each other.
_Avoid_: Project

**Doc**:
The Claude Doc that holds a list for agents. It is the source of truth.
_Avoid_: Sheet, database, AI artifact

**Page**:
The interactive artifact where a person reads and changes a list. It shows a copy of the doc.
_Avoid_: App, dashboard, human artifact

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
Something the doc says about a to-do, such as its due date. What follows from the facts, such as its status, is not a fact.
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
What a person did on the page that is not in the doc yet: a step or a to-do that is done or not, a new status or priority, other blockers, or a dismissed suggestion.
_Avoid_: Tick, update, event

**Suggestion**:
What Claude thinks a person should check about a to-do, after another one was opened again. Only the person acts on it.
_Avoid_: Recommendation, warning, comment

**Blocker**:
Whatever has to be out of the way before a to-do or step can go on: another to-do or step, or an external blocker.
_Avoid_: Dependency, prerequisite

**External blocker**:
A blocker outside the list, such as an order or a reply. It has a name, and a link when there is a page for it.
_Avoid_: Waiting on, outside dependency

**History**:
The doc's table of every change, newest first. A row is never edited or deleted.
_Avoid_: Log, changelog, activity

**Sync task**:
The scheduled task that belongs to one list. It has no schedule, and runs only when the page starts it.
_Avoid_: Trigger, routine, cron job

**Sync run**:
One background Claude session, started by the sync task, that brings changes into the doc and refreshes the page.
_Avoid_: Job, worker
