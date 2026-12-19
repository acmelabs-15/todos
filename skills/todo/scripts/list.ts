/** One list, as the scripts read it. The doc holds the same parts as a table, checklists and History. */

export const PRIORITIES = ["P0", "P1", "P2", "P3"] as const;
export const STATUSES = ["To do", "In progress", "Waiting", "Done"] as const;

export type Priority = (typeof PRIORITIES)[number];
export type Status = (typeof STATUSES)[number];

export interface Step {
  id: string;
  text: string;
  done: boolean;
  blockedBy: string[];
}

export interface Link {
  text: string;
  url: string;
}

export interface Todo {
  id: string;
  task: string;
  category: string;
  tags: string[];
  priority: Priority;
  status: Status;
  /** YYYY-MM-DD, or blank. */
  due: string;
  nextStep: string;
  links: Link[];
  notes: string;
  blockedBy: string[];
  steps: Step[];
}

export interface HistoryRow {
  date: string;
  /** One ID, or several separated by commas. */
  id: string;
  change: string;
}

export interface List {
  title: string;
  /** An IANA name, such as America/New_York. History dates use it. */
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

/** A person's change on the page that is not in the doc yet. */
export interface Tick {
  id: string;
  done: boolean;
}
