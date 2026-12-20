/**
 * Dragging a card to another column, and to another lane that can take it (DEC-042, DEC-045). It uses Pragmatic drag
 * and drop, and so the browser's own dragging. Who can't drag has the to-do's menu.
 * Source: https://atlassian.design/components/pragmatic-drag-and-drop/core-package/adapters/element
 */
import {
  draggable,
  dropTargetForElements,
} from "@atlaskit/pragmatic-drag-and-drop/element/adapter";

import type { Status } from "../../scripts/todo-rules";
import { around, markOf } from "./dom";
import type { LaneFact } from "./lanes";

export type Dropping = {
  /** Whether a to-do can have this status now. */
  can: (id: string, status: Status) => boolean;
  /** Gives a to-do what it gets where it was dropped, also when it can't have that status: then the page says why. `gives` is there when it comes from another lane. */
  drop: (id: string, status: Status, gives?: LaneFact) => void;
};

const laneOf = (element: Element) => around(element, "tbody");
/** Where a card can go: in its lane, or in all of them when a lane can give it something. */
const rangeOf = (card: Element) => {
  const lane = laneOf(card);
  return "gives" in lane.dataset ? around(lane, "table") : lane;
};

/**
 * A finger that holds a card opens its menu, which has the statuses too. The same
 * hold can't also start a drag. A laptop can have both a mouse and a screen to touch.
 */
const hasMouse = matchMedia("(any-pointer: fine)").matches;
let pointer = "";
document.addEventListener(
  "pointerdown",
  ({ pointerType }) => {
    pointer = pointerType;
  },
  { capture: true },
);

/** Makes a card something that can be dragged. It is asked what it shows each time, because cards are used again. */
export function letDrag(card: HTMLElement) {
  if (!hasMouse) {
    return;
  }
  draggable({
    element: card,
    canDrag: () => pointer !== "touch",
    getInitialData: () => ({
      todo: markOf(card, "todo"),
      status: markOf(around(card, "td"), "status"),
      lane: laneOf(card),
      range: rangeOf(card),
    }),
    onDragStart: () => {
      card.dataset.dragged = "";
      rangeOf(card).dataset.dragging = "";
    },
    onDrop({ source }) {
      delete card.dataset.dragged;
      delete (source.data.range as HTMLElement).dataset.dragging;
    },
  });
}

/** Makes a group's column a place to drop a card, also one of another lane when this one gives something. While a card is over it, the column says whether it can stay there. */
export function letDrop(groupsColumn: HTMLElement, { can, drop }: Dropping, gives?: LaneFact) {
  const status = () => markOf(groupsColumn, "status") as Status;
  const leave = () => {
    delete groupsColumn.dataset.over;
  };
  dropTargetForElements({
    element: groupsColumn,
    canDrop: ({ source: { data } }) =>
      data.lane === laneOf(groupsColumn) ? data.status !== status() : gives !== undefined,
    onDragEnter({ source: { data } }) {
      groupsColumn.dataset.over = can(data.todo as string, status()) ? "yes" : "no";
    },
    onDragLeave: leave,
    onDrop({ source: { data } }) {
      leave();
      drop(data.todo as string, status(), data.lane === laneOf(groupsColumn) ? undefined : gives);
    },
  });
}
