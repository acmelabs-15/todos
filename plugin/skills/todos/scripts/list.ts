/**
 * One list, as the scripts and the page hold it. It holds facts only: what
 * follows from them, such as a to-do's status, comes from todo-rules.ts.
 */

export const PRIORITIES = ["P0", "P1", "P2", "P3"] as const;
export type Priority = (typeof PRIORITIES)[number];

/** How an ID looks, as part of a pattern. */
const TODO_ID = String.raw`T-\d{3,}`;
const matcher = (pattern: string) => {
  const whole = new RegExp(`^(?:${pattern})$`, "u");
  return (text: unknown): text is string => typeof text === "string" && whole.test(text);
};
/** Such as T-001. */
export const isTodoId = matcher(TODO_ID);
/** Such as T-001.2. */
export const isStepId = matcher(String.raw`${TODO_ID}\.[1-9]\d*`);
export const isId = (text: unknown): text is string => isTodoId(text) || isStepId(text);

export type Step = {
  /** Its to-do's ID and a number, such as T-001.2. */
  id: string;
  text: string;
  done: boolean;
  /** The IDs of to-dos and steps that have to be done first. They stay here once they are done. */
  blockedBy: string[];
};

/** One change that was made. */
export type HistoryRow = {
  /** When, in UTC, such as 2030-03-29T10:30:00Z. */
  at: string;
  /** The to-do or the step that changed, or blank for the list itself. */
  id: string;
  change: string;
};

export type Link = {
  text: string;
  url: string;
};

export type Todo = {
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
  /** The to-dos that waited for this one when it was opened again. Claude still has to say what to check on them. */
  review: string[];
  /** Newest first. */
  history: HistoryRow[];
};

export type List = {
  title: string;
  /** An IANA name, such as America/New_York. */
  timeZone: string;
  categories: string[];
  tags: string[];
  todos: Todo[];
  /** What changed about the list itself, such as a new tag. Newest first. */
  history: HistoryRow[];
};

/** What a person can do on the page. Each changes one fact of a to-do, or whether a step is done. */
export type Change =
  | { id: string; fact: "done" | "started"; value: boolean }
  | { id: string; fact: "priority"; value: Priority }
  /** The IDs that a to-do or a step waits for, separated by commas, or blank. */
  | { id: string; fact: "blockedBy"; value: string }
  /** What is left of what holds it up outside the list, as JSON. A person can only take one away. */
  | { id: string; fact: "externalBlockers"; value: string }
  /** A person can only take a suggestion away. */
  | { id: string; fact: "suggestion"; value: "" }
  /** The IDs of the to-dos that Claude should look at, now that this one is open again, or blank. */
  | { id: string; fact: "review"; value: string };
