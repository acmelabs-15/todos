# Todos

A to-do list that a person and Claude share. Both change the same to-dos, the person on a page and Claude with a tool. Where something holds for any agent, it says agent.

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

**Collection**:
One named part of the database: `meta` for the list itself, `todos` for its to-dos, and `backups`.
_Avoid_: Table, folder

**Write**:
What one action puts into one document: the new values and the entry, in one piece. Either all of it is saved or nothing.
_Avoid_: Save, request

**Damaged**:
Said of a to-do or a list that the page can't read in full, because a value, a time or an ID has a form that can't be. Only a repair may break the rules for it.
_Avoid_: Broken, corrupt, invalid

**Backup**:
The last versions of a to-do, or of the list itself, in the same database. Each is as it was right after a change. Whoever makes the change makes the backup.
_Avoid_: Copy, snapshot

**Version**:
How a to-do, or the list itself, was right after one action. A backup holds the last three.
_Avoid_: Revision, state

**Release**:
One published version of the skill, such as 0.4.0. A list keeps the page of the release that last built it until it is upgraded.
_Avoid_: Build

**Format**:
The shape of the documents of a list, as a whole number. Many releases share one format; a new one comes only when the documents change.
_Avoid_: Schema, version

**Stamp**:
What a list says about how up to date it is: its format, and which page it has.
_Avoid_: Marker, label

**Upgrade**:
To bring a list that an older release made up to date before anything else changes it: a new page, and its documents in the new format when that changed. It is not an action, so it has no entry.
_Avoid_: Migrate, convert

**Restore**:
To put a damaged or missing to-do, or the document `meta/list`, back as its backup has it, in the same page. It is not an action, so it has no entry.
_Avoid_: Recover, roll back

**Repair**:
To put right by hand, with the person, what no backup can restore.
_Avoid_: Fix, clean up

**View**:
One way the page shows the same to-dos: List, Status or Deps.
_Avoid_: Tab, mode, board

**Card**:
The short form of a to-do on the page: what matters at a glance, and its active step.
_Avoid_: Row, tile

**Lane**:
One row of the Status view, which holds one group.
_Avoid_: Swimlane, row

**Column**:
One status in the Status view. Collapsed, it is a strip with its name and its count, and still takes a card.
_Avoid_: Stage, list

**Group**:
The to-dos that stand together because they share something, such as a priority: under one label in List, in one lane in Status.
_Avoid_: Section, bucket

**Group's column**:
The to-dos of one group in one column of the Status view: where a lane crosses a column, such as Garden in Blocked.
_Avoid_: Cell, column group

**Filter**:
A choice that narrows what a view shows: a category, statuses, priorities or tags.
_Avoid_: Facet, query

**Detail view**:
The full form of a to-do on the page, with its steps, its details, its history, what blocks it and what it blocks.
_Avoid_: Modal, to-do page

**To-do**:
One thing to get done, with an ID such as T-001.
_Avoid_: Task, item, ticket

**ID**:
What a to-do or a step is called in the database: T-001, and T-001.2 for a step of it. It never changes and is never used again.
_Avoid_: Number, key

**Fact**:
Something that is written about a to-do, such as its due date. What follows from the facts, such as its status, is not a fact.
_Avoid_: Field, property, column

**Category**:
The one area of life or work that a to-do belongs to.
_Avoid_: Project, folder

**Tag**:
A word that cuts across the categories, such as `#quick`. A to-do can have several.
_Avoid_: Label

**Priority**:
When to do a to-do: P0 to P3, which the page calls Today, Now, Soon and Someday.
_Avoid_: Importance, urgency

**Due date**:
The day by which a to-do has to be done, or on which something from outside the list is expected.
_Avoid_: Deadline, date

**Link**:
A web page that belongs to a to-do, with the words to click, such as the page of an order.
_Avoid_: URL, attachment

**Details**:
The fact for everything else worth knowing about a to-do, in as many words as it needs. They are markdown.
_Avoid_: Notes, description

**Status**:
Where a to-do stands: To do, In progress, Blocked or Done. It follows from the facts, so nobody writes it. One open blocker is enough for Blocked, whether it blocks the whole to-do or a single step.
_Avoid_: State, stage

**Order**:
In which to do the to-dos: by priority, then by due date, and whatever blocks a to-do before it. It follows from the facts, so nobody writes it.
_Avoid_: Rank, sequence

**Next step**:
The first open step that nothing blocks, or the first open one when all are blocked.
_Avoid_: Next action, current step

**Active step**:
The step that a person is on, which a card or a detail view names. It is the next step, or the last one when all are done.
_Avoid_: Current step, shown step, selected step

**Step**:
One concrete action of a to-do, with an ID such as T-001.2. A to-do has none when it is one action, and otherwise at least two.
_Avoid_: Subtask, checklist item

**Action**:
What a person or an agent did in one go, to one or more to-dos or to the list. Each to-do that it changes gets one write with one History entry, however many facts change.
_Avoid_: Event, transaction, update

**Change**:
One fact that got another value. An action has one or more.
_Avoid_: Tick, edit

**Drop**:
To complete a to-do that nobody will do any more, with the reason at the start of its details. It stays in the list.
_Avoid_: Delete, cancel

**Start over**:
To open every step of a to-do again, because something that it waited for was opened again.
_Avoid_: Reset, redo

**Revert**:
An action that gives facts back the values they had before an earlier action. Nothing is taken out of the History.
_Avoid_: Rollback, undo

**Export**:
A file with to-dos from a list, which a person saves from the page or Claude makes: CSV with the columns of Jira, or JSON with everything. A JSON file with every to-do can become the same list again.
_Avoid_: Backup, copy, download

**Tracker**:
A tool outside the list where tasks stand already, such as Jira or GitHub issues. A list can start from one, and does not follow it afterwards.
_Avoid_: Backlog, board

**Source**:
What a list was made from: a tracker, an export of one, a spec, an idea or somebody's notes.
_Avoid_: Original, input

**Suggestion**:
What an agent thinks a person should do about a to-do, left there when nobody was there to answer. Only the person acts on it.
_Avoid_: Recommendation, warning, comment

**Blocker**:
A to-do or a step that has to be done before another one can be done. Something outside the list, such as an order, gets a to-do of its own.
_Avoid_: Prerequisite, waiting on, external blocker

**History**:
Every action on a to-do or on the list, newest first. An entry is never edited or deleted, but for one that the page can't read, with the person's yes.
_Avoid_: Log, changelog, activity

**Entry**:
One action in the History of one to-do or of the list: its time, who did it, and each changed fact with its old and its new value.
_Avoid_: Row, record

**Note**:
What an open page tells the chat beside it: which to-do the person looks at, and what people did. It is data and not a request.
_Avoid_: Message, update

**Notice**:
What a list tells an agent that has not loaded the skill.
_Avoid_: Banner, warning
