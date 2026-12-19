/** What every part of the page is given: what it needs to draw a to-do, and what a person can do with one. */
import type { Change, Priority } from "../../scripts/list";
import type { Status } from "../../scripts/todo-rules";
import type { Effect } from "./effects";

export type DrawContext = {
  /** The title of each to-do and the text of each step. */
  names: Map<string, string>;
  today: string;
  /** The list's time zone, or blank for the viewer's own. */
  timeZone: string;
  /** What the actions did to other to-dos, newest first. */
  effects: Effect[];
  /** The to-do that was just refused a status, and which one, until the person closes the message about it. */
  refused: { id: string; status: Status } | undefined;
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
  /** Asks whether a to-do should no longer block another one. */
  unblock: (id: string, blocker: string) => void;
  /** Asks before it reverts the action that has an entry in this to-do at this time. */
  revert: (id: string, at: string) => void;
} & TodoActions;
