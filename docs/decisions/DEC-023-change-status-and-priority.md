---
id: DEC-023
status: accepted
kind: decision
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: SPEC-001
evidence: [RES-005]
decided: 2026-12-18 by Peter
---
# DEC-023: Badges change the status and the priority, and two arrows move through the steps

The status and the priority on a card and in the detail view are badges with an arrow at their end. Each opens a menu with its values, and that is how a person changes them. Done finishes every step that is left. To do takes every step back. In progress on a new to-do says that somebody started (DEC-024). Blocked opens a dialog that asks what blocks it (DEC-028). A blocked to-do stays so until its blockers are gone. A status that a to-do can't have now is refused with the reason (DEC-042). The to-dos in Deps and in the tables have both menus too. A card in Status has only the one for the priority, because its column is its status (DEC-042). Everywhere else, such as in a History entry, the same badges are plain, with no arrow and no menu.

A to-do's steps have two joined arrows in their heading. Next completes the step that the heading names and moves on, and on the last step it shows a check and finishes the to-do. Previous goes back a step, which is then no longer done. The name of the step is cut with an ellipsis when it is too long, and the stepper under it has it in full. The arrows stand at the right, before the arrow that opens the section. There they have the same place on every card and stay there when the name of the step changes, so a person can press Next twice without looking for it.

On a phone they are two buttons with words, "Previous step" and "Next step", side by side under the heading, and under the steps when those are open. Fingers need more room than a mouse, and a phone shows no tooltip. The last step's button says "Complete to-do", and the tooltip of its arrow says that it completes the to-do too. DEC-064 replaced these buttons later with "Prev" and "Next" after the steps.

Peter asked for each of these. This replaces DEC-015, whose Previous and Next only looked, and whose Complete step button stood apart from them.

## Considered options

- The arrows right after the name of the step: closer to the words they act on, but they move with the length of every name.
- A Complete button on each card beside the menu: one click less, and one more thing on every card. Peter took it out.
- The badge itself as the thing to click: the design system keeps badges static, so a menu button holds the badge.
- Arrows that only look at a step: they need a third button to do something, and nobody could tell which step was the real one.

## Consequences

- The choices of a menu are made when a person first points at its badge, touches it or reaches it with the Tab key, because a list full of them takes seconds to draw. In Status and in Deps the menus themselves come only when a to-do is near what is in sight, and a card in Status gives them back when it leaves (RES-005).
