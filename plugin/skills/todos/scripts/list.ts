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

/** A day, as YYYY-MM-DD, that the calendar has. */
export const isDate = (text: string) => {
  const date = new Date(`${text}T00:00:00Z`);
  return (
    /^\d{4}-\d{2}-\d{2}$/u.test(text) &&
    !Number.isNaN(date.valueOf()) &&
    date.toISOString().startsWith(text)
  );
};

export type Step = {
  /** Its to-do's ID and a number, such as T-001.2. */
  id: string;
  text: string;
  done: boolean;
  /** The IDs of to-dos and steps that have to be done first. They stay here once they are done. */
  blockedBy: string[];
  /** Its place among the steps. It can be a fraction, to stand between two others. */
  order: number;
};

/**
 * What an action changed: under the ID of the to-do, or of a step, each fact with
 * its old and its new value. A title or a text that was blank belongs to something new.
 * The list itself has the ID `list`.
 */
export type Changed = Record<string, Record<string, [from: unknown, to: unknown]>>;

/** One action on a to-do, or on the list itself. */
export type Entry = {
  /** When, in UTC, such as 2030-03-29T10:30:00Z. A to-do has one entry at most for each time. */
  at: string;
  /** `person` for somebody on the page, and otherwise the name of the agent. */
  by: string;
  changed: Changed;
  /** The to-do where the action started, when that is another one. Its entry has the same time. */
  because: string;
  /** The time of the entry that this one takes back. */
  reverts: string;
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
  links: Link[];
  details: string;
  /** None when the to-do is one action, and otherwise at least two (DEC-024). */
  steps: Step[];
  /** Whether a to-do without steps is done. With steps, they decide it, and this stays false. */
  done: boolean;
  /** Somebody works on it, also while no step is done. It counts only until then. */
  started: boolean;
  /** What Claude suggests to do about it, for a person to decide. Blank most of the time. */
  suggestion: string;
  /** The to-dos that this one blocked when it was opened again. Claude still has to say what to check on them. */
  review: string[];
  /** Newest first. */
  history: Entry[];
};

export type List = {
  title: string;
  /** An IANA name, such as America/New_York. */
  timeZone: string;
  categories: string[];
  tags: string[];
  todos: Todo[];
  /** What changed about the list itself, such as a new tag. Newest first. */
  history: Entry[];
};

/** The facts that can change: of a to-do, of a step, or of both. */
type Facts = Omit<Todo, "id" | "steps" | "history"> & Pick<Step, "text" | "order">;
export type Fact = keyof Facts;

/** The facts that an entry can name, by what it is about, with what kind of value each one has. */
const FACTS = {
  todo: {
    title: "text",
    category: "text",
    priority: "priority",
    due: "date",
    tags: "texts",
    blockedBy: "texts",
    links: "links",
    details: "text",
    started: "flag",
    done: "flag",
    suggestion: "text",
  },
  step: { text: "text", done: "flag", blockedBy: "texts", order: "number" },
  list: { title: "text", timeZone: "text", categories: "texts", tags: "texts" },
} as const;

/** The name of any fact that an entry can have. */
export type FactName = keyof typeof FACTS.todo | keyof typeof FACTS.step | keyof typeof FACTS.list;
export type Kind = "text" | "priority" | "date" | "texts" | "links" | "flag" | "number";

/** The facts of a to-do, a step or the list, by its ID. */
export const factsFor = (id: string): Partial<Record<string, Kind>> => {
  if (id === "list") {
    return FACTS.list;
  }
  return isStepId(id) ? FACTS.step : FACTS.todo;
};

/** The list itself as a to-do without steps, because its History is read and told in the same way. */
export const asTodo = (about: Omit<List, "todos">): Todo & Omit<List, "todos"> => ({
  category: "",
  priority: "P2",
  due: "",
  blockedBy: [],
  links: [],
  details: "",
  steps: [],
  done: false,
  started: false,
  suggestion: "",
  review: [],
  ...about,
  id: "list",
});

/** One fact that gets another value. */
export type Change = { [Name in Fact]: { id: string; fact: Name; value: Facts[Name] } }[Fact];
