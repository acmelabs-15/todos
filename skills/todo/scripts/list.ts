/**
 * One list, as the scripts and the page hold it. It holds facts only: what
 * follows from them, such as a to-do's status, comes from todo-rules.ts.
 */

export const PRIORITIES = ["P0", "P1", "P2", "P3"] as const;
export type Priority = (typeof PRIORITIES)[number];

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
  /** At least one. */
  steps: Step[];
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

/** A person's change to a step on the page that is not in the doc yet. */
export interface Tick {
  id: string;
  done: boolean;
}

/** The page's `meta/list` document: what it shows about the list itself. */
export interface ListDocument extends Pick<List, "title" | "timeZone" | "docUrl" | "syncTaskId" | "categories" | "tags"> {
  /** Tells an agent to load the skill before it changes the data. */
  notice: string;
  /** When the page last matched the doc, in UTC. */
  syncedAt: string;
}

/** The page's `meta/history` document: the newest rows when the page was built. Later ones are in `history/<time>`. */
export interface HistoryDocument {
  rows: HistoryRow[];
  /** The doc holds more rows than these. */
  hasOlder: boolean;
}

/** How many rows of History the page holds. */
export const HISTORY_ROWS = 500;
