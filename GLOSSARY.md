# Todo

A to-do list that an agent and a person share. The agent works in a doc, the person works on a page, and the two stay the same.

## Language

**List**:
One set of to-dos, held as one doc and one page that link to each other.
_Avoid_: Board, project

**Doc**:
The Claude Doc that holds a list for agents. It is the source of truth.
_Avoid_: Sheet, database, AI artifact

**Page**:
The interactive artifact where a person reads and ticks a list. It shows a copy of the doc.
_Avoid_: App, dashboard, human artifact

**To-do**:
One thing to get done, with an ID such as T-001.
_Avoid_: Task, item, ticket

**Fact**:
Something the doc says about a to-do, such as its due date. What follows from the facts, such as its status, is not a fact.
_Avoid_: Field, property, column

**Step**:
One concrete action of a to-do, with an ID such as T-001.2. Every to-do has at least one.
_Avoid_: Subtask, checklist item

**Tick**:
A person's change to one step on the page, done or not done, that is not in the doc yet.
_Avoid_: Check, update, event

**Blocker**:
A to-do or step that has to be done before another one can start. What a to-do waits for outside the list is not a blocker; the doc says that under Waiting on.
_Avoid_: Dependency, prerequisite

**Sync task**:
The scheduled task that belongs to one list. It has no schedule, and runs only when the page starts it.
_Avoid_: Trigger, routine, cron job

**Sync run**:
One background Claude session, started by the sync task, that moves ticks into the doc and refreshes the page.
_Avoid_: Job, worker
