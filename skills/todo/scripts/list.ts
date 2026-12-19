/**
 * One list, as the scripts and the page hold it. It holds facts only: what
 * follows from them, such as a to-do's status, comes from todo-rules.ts.
 */

export const PRIORITIES = ["P0", "P1", "P2", "P3"] as const;
export type Priority = (typeof PRIORITIES)[number];

/** How an ID looks, as part of a pattern. */
const TODO_ID = String.raw`T-\d{3,}`;
const matcher = (pattern: string) => {
  const whole = new RegExp(`^(?:${pattern})$`);
  return (text: unknown): text is string => typeof text === "string" && whole.test(text);
};
/** Such as T-001. */
export const isTodoId = matcher(TODO_ID);
/** Such as T-001.2. */
export const isStepId = matcher(String.raw`${TODO_ID}\.[1-9]\d*`);
export const isId = (text: unknown): text is string => isTodoId(text) || isStepId(text);
/** The ID of a scheduled task. */
export const isSyncTaskId = matcher(String.raw`trig_\w+`);

export interface Step {
  /** Its to-do's ID and a number, such as T-001.2. */
  id: string;
  text: string;
  done: boolean;
  /** The IDs of to-dos and steps that have to be done first. They stay here once they are done. */
  blockedBy: string[];
}

export interface Link {
  text: string;
  url: string;
}

export interface Todo {
  /** Such as T-001. Never reused. */
  id: string;
  title: string;
  category: string;
  priority: Priority;
  /** YYYY-MM-DD, or blank. */
  due: string;
  tags: string[];
  blockedBy: string[];
  /** What holds it up outside the list, such as an order or a reply. The address is blank when there is no page for it. */
  externalBlockers: Link[];
  links: Link[];
  details: string;
  /** None when the to-do is one action. */
  steps: Step[];
  /** Whether a to-do without steps is done. With steps, they decide it, and this stays false. */
  done: boolean;
  /** Somebody works on it, also while no step is done. It counts only until then. */
  started: boolean;
  /** What Claude suggests to do about it, for a person to decide. Blank most of the time. */
  suggestion: string;
}

export interface HistoryRow {
  /** YYYY-MM-DD, in the list's time zone. */
  date: string;
  /** One ID, or several separated by commas. */
  id: string;
  change: string;
}

export interface List {
  title: string;
  /** An IANA name, such as America/New_York. */
  timeZone: string;
  docUrl: string;
  pageUrl: string;
  syncTaskId: string;
  categories: string[];
  tags: string[];
  todos: Todo[];
  /** Newest first. */
  history: HistoryRow[];
}

/**
 * What a person did on the page that is not in the doc yet. Each changes one fact
 * of a to-do, or whether a step is done.
 */
export type Change =
  | { id: string; fact: "done" | "started"; value: boolean }
  | { id: string; fact: "priority"; value: Priority }
  /** The IDs that a to-do or a step waits for, separated by commas, or blank. */
  | { id: string; fact: "blockedBy"; value: string }
  /** A person can only take a suggestion away. */
  | { id: string; fact: "suggestion"; value: "" }
  /** No fact, but a question for the sync run: do the to-dos with these IDs still fit, now that this one is open again? */
  | { id: string; fact: "review"; value: string };

/** The page's `meta/list` document: what it shows about the list itself. */
export interface ListDocument extends Pick<List, "title" | "timeZone" | "docUrl" | "syncTaskId" | "categories" | "tags"> {
  /** Tells an agent to load the skill before it changes the data. */
  notice: string;
  /** When the page last matched the doc, in UTC. */
  syncedAt: string;
}

/** The page's `meta/history` document. Later rows are in `history/<time>`, until the page takes them in here. */
export interface HistoryDocument {
  rows: HistoryRow[];
  /** The doc holds more rows than these. */
  hasOlder: boolean;
  /** The `history/<time>` documents whose rows are in here, or nothing. The ones that still exist are only waiting to be deleted. */
  taken?: string[];
}

/** How many rows of History the page holds. */
export const HISTORY_ROWS = 500;
