/**
 * Dragging a card to another column of its lane (DEC-042). It uses Pragmatic drag
 * and drop, and so the browser's own dragging. Who can't drag has the to-do's menu.
 * Source: https://atlassian.design/components/pragmatic-drag-and-drop/core-package/adapters/element
 */
import {
  draggable,
  dropTargetForElements,
} from "@atlaskit/pragmatic-drag-and-drop/element/adapter";

import type { Status } from "../../scripts/todo-rules";
import { around, markOf } from "./dom";

export type Dropping = {
  /** Whether a to-do can have this status now. */
  can: (id: string, status: Status) => boolean;
  /** Gives a to-do the status of the column where it was dropped, also when it can't have it: then the page says why. */
  drop: (id: string, status: Status) => void;
};

const laneOf = (element: Element) => around(element, "tbody");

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
    }),
    onDragStart: () => {
      card.dataset.dragged = "";
      laneOf(card).dataset.dragging = "";
    },
    onDrop({ source }) {
      delete card.dataset.dragged;
      delete (source.data.lane as HTMLElement).dataset.dragging;
    },
  });
}

/** Makes a cell a place to drop a card of its own lane. While one is over it, the cell says whether it can stay there. */
export function letDrop(cell: HTMLElement, { can, drop }: Dropping) {
  const status = () => markOf(cell, "status") as Status;
  const leave = () => {
    delete cell.dataset.over;
  };
  dropTargetForElements({
    element: cell,
    canDrop: ({ source: { data } }) => data.lane === laneOf(cell) && data.status !== status(),
    onDragEnter({ source: { data } }) {
      cell.dataset.over = can(data.todo as string, status()) ? "yes" : "no";
    },
    onDragLeave: leave,
    onDrop({ source: { data } }) {
      leave();
      drop(data.todo as string, status());
    },
  });
}
