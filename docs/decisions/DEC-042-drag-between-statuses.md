---
id: DEC-042
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: user
evidence: []
decided: 2026-12-19 by Peter
---
# DEC-042: A to-do can be dragged to another status

In the Status view a person drags a card to another column of the same lane. That does the same as the status menu (DEC-023), with the same dialogs: a done to-do that goes back to In progress asks for the step, Blocked asks what blocks it, and opening one again asks about the to-dos that it blocks. A category can't be changed this way.

- **All four columns show at first**, also Done. The Status filter of this view is one of its own, and hides a column and not cards. A lane with nothing in the columns that are left goes too. Done shows the ten that changed last in each lane, and a button for the rest.
- **A move that can't be is refused with the reason.** A blocked to-do can't be started or finished. A done one can be blocked again only by what it has: when one of its blockers is open again, it goes to Blocked and nowhere else, because it would land there anyway. The message stays until the person closes it or goes to another view. Until then the card has a red border, and the column that wouldn't take it a dashed red one, like the columns while a card is dragged. While a card is over a column, its outline says already whether it can go there.
- **The status menu says the reason too.** A status that a to-do can't have was gray there and said nothing. Now it can be chosen, and the same message answers.
- **The to-do's menu has the four statuses**, in place of "Mark as done". A right click, Shift+F10 or a long press opens it, so nobody has to drag. [The guidelines of the package](https://atlassian.design/components/pragmatic-drag-and-drop/accessibility-guidelines) ask for such a way.
- **The names of the columns stay in sight** under the toolbar while the page scrolls.

Peter asked for all of this. DEC-012 had turned dragging down, because it would have to complete steps or open them again and nobody could tell which. The menus and dialogs of DEC-023 to DEC-025 have answered that since.

The page uses `@atlaskit/pragmatic-drag-and-drop`, as a file of its own in the skill like TanStack Virtual (DEC-026). It works with the browser's own dragging. Only a mouse or a pen drags: a finger that holds a card opens its menu, and one hold can't do both.

## Considered options

- `@dnd-kit/dom`: it can be used with the keyboard alone, but it is four times as large, mostly for sorting. The order in a cell is by priority, so there is nothing to sort.
- Show only the columns where a card can go: it says what is possible, but not why something isn't.
- Share the Status filter with List, where Done starts off: a card that is dropped on Done would be gone, or the column would be missing from the start.
- No Status filter here, as it was at first: somebody who only looks at what is open has no use for a column full of what is done. Peter asked for it.

- Drag with a finger too: the hold that starts a drag is the one that opens the menu, which has more in it. The page can also be scrolled only where a finger doesn't drag.

## Consequences

- The names of the columns stand twice in the page: in the table for a screen reader, and in a bar over it that can stay in sight while the table scrolls sideways.
