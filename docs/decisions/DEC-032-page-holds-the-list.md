---
id: DEC-032
status: accepted
kind: architecture
adr-test:
  hard-to-reverse: true
  surprising: true
  real-trade-off: true
from: user
evidence: [RES-001, RES-008]
decided: 2026-12-18 by Peter
---
# DEC-032: The page's database holds the list

A list is one artifact: the page. Its to-dos stand in the page's own database, where the person, Claude in any chat, and Claude in a voice call all change them. There is no doc, no sync and no sync task. This replaces DEC-001 and DEC-019.

Peter wanted three things that the doc could not give: a change on the page has to count at once, nothing may ask for a permission, and what he says in a voice call has to show on the page. He had chosen a doc because he thought that voice could change a doc and not an artifact. A test showed that voice can change the page's database, also from a new chat that had only the link (RES-008).

## Considered options

- **Keep the doc as the source of truth.** A page can't read or edit a doc that exists, so a change on the page waits for a background run and needs a permission, and a change that voice makes in the doc never reaches the page.
- **Keep a doc that shows the page inside it.** It works in Chrome only. Safari, the iPhone and exports show a link, so it adds nothing to the page.
- **Let the page tell the open chat about a change.** It needs an open chat and a click, and a change made with no chat open would be lost. DEC-036 later found a way without a click, which helps Claude and holds nothing.
- **A connector of our own that holds the list.** It would work everywhere, but it is a service to host, and each page asks for permission to use it.

## Consequences

- The list stands in one place, so nothing can drift apart, and nothing has to be synced or allowed.
- Deleting the page deletes the list. The backups in the same database go with it (DEC-057). A JSON export of every to-do can bring the list back (DEC-056).
- Nobody can read the list as a document any more, or comment on it there.
- No Claude session runs after a change on the page. So what used to happen there happens in the next chat that works on the list: Claude looks at what people did on the page, and suggests what follows from it (DEC-055).
- Nothing supports a list that was made with a doc. Only samples exist.
