/** What every part of the page is given: what it needs to draw a to-do, and what a person can do with one. */
import type { Change, Priority } from "../../scripts/list";
import type { Status } from "../../scripts/todo-rules";

export type DrawContext = {
  /** The title of each to-do and the text of each step. */
  names: Map<string, string>;
  today: string;
  /** The list's time zone, or blank for the viewer's own. */
  timeZone: string;
  /** What is being saved now, as names from `keyOf`. */
  saving: ReadonlySet<string>;
};

export type TodoActions = {
  /** Goes to another step. */
  move: (id: string, changes: Change[]) => void;
  setStatus: (id: string, status: Status) => void;
  setPriority: (id: string, priority: Priority) => void;
  /** Takes a suggestion away. */
  dismiss: (id: string) => void;
  draw: () => void;
};

export type DetailActions = {
  /** Asks whether a to-do should no longer wait for another one, or for something outside the list. */
  unblock: (id: string, blocker: string) => void;
} & TodoActions;
