---
id: DEC-013
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: SPEC-001
evidence: []
decided: 2026-12-18 by Peter
---
# DEC-013: A menu of filters replaces Show done

The toolbar holds the search on one side, and on the other the views and the icon buttons, with the one for the filters last (DEC-020, DEC-045). That button opens one menu with a section each for Status, Priority and Tags, and every choice in sight. The menu stays open while a person chooses, and Clear filters stays at its end while it scrolls. Peter asked for filters instead of the Show done switch. Done is one of the statuses, and starts off.

When filters are on, the button has a count on its corner and a firmer outline, and its tooltip names what was chosen. Blue is not the sign for that, because on this page blue means a to-do in progress or the next thing to press.

One rule holds in every section: any of the chosen values fits, and a section with nothing chosen limits nothing. Categories stay in the sidebar, where their counts are and where the chosen one is marked. Tags stand in the menu, so that no filter stands in two places. The Status view has a column for each status, so its menu has only Priority and Tags (DEC-043). The Deps view has no Filters button, and the menu's choices do not count there (DEC-020).

## Considered options

- A combobox for each filter: it pays off when a list is long enough to type in. Status and Priority have four values each. Tags can move to one when lists get dozens of them.
- A panel with every choice in sight: the design system has no popover, and three lists side by side take too much room on a phone.
- A submenu for each filter: this is what Peter saw first. Nobody could see what was on without opening each one.
- A row under the toolbar that names what is on: it was needed only because the submenus hid it.
