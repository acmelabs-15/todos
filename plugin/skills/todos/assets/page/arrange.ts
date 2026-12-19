/** Which to-dos the page shows, and how a view groups them. */

import type { Priority } from "../../scripts/list";
import { blockersOf, same, STATUSES } from "../../scripts/todo-rules";
import type { Status, WorkedTodo } from "../../scripts/todo-rules";

/** A list of values fits a to-do with any of them. An empty list fits every to-do. */
export type Filter = {
  /** Blank shows every category. */
  category: string;
  /** The ones that the List view shows. */
  statuses: Status[];
  /** The ones that have a column in the Status view. */
  columns: Status[];
  priorities: Priority[];
  tags: string[];
  query: string;
  /** To-dos that the person changed on this visit. They stay in place, so that nothing jumps. */
  keep: Set<string>;
};

const NOT_DONE = STATUSES.filter((status) => status !== "Done");

/** How the page starts: everything that is not done, and in the Status view a column for each status. */
export const everything: Filter = {
  category: "",
  statuses: NOT_DONE,
  columns: [...STATUSES],
  priorities: [],
  tags: [],
  query: "",
  keep: new Set(),
};

/** What the page shows the to-dos as. */
export type View = "list" | "status" | "deps";

/** Each view with a menu has a choice of statuses of its own. */
export const STATUS_FILTER = { list: "statuses", status: "columns" } as const;

export type ActiveFilter = {
  name: "Status" | "Priority" | "Tags";
  /** Nothing means that any value fits. */
  chosen: string[];
};

/** The menu's filters that are on in a view. The category and the search show by themselves that they are. */
export function activeFilters(filter: Filter, view: View): ActiveFilter[] {
  if (view === "deps") {
    return [];
  }
  const { priorities, tags } = filter;
  const key = STATUS_FILTER[view];
  const statuses = STATUSES.filter((status) => filter[key].includes(status));
  const startsSo = same(statuses, everything[key]);
  const isAny = statuses.length === STATUSES.length;
  return [
    ...(startsSo ? [] : [{ name: "Status" as const, chosen: isAny ? [] : statuses }]),
    ...(priorities.length ? [{ name: "Priority" as const, chosen: priorities.toSorted() }] : []),
    ...(tags.length ? [{ name: "Tags" as const, chosen: tags }] : []),
  ];
}

/**
 * The to-dos that a to-do's detail links to, done or not: the ones that block it
 * or one of its steps, and the ones that it blocks.
 */
export function related(todos: WorkedTodo[], id: string) {
  const own = todos.find((todo) => todo.id === id);
  const blockedBy = own ? blockersOf(own) : new Set();
  return {
    blockedBy: todos.filter((todo) => blockedBy.has(todo.id)),
    blocks: todos.filter((todo) => blockersOf(todo).has(id)),
  };
}

/** Markdown without the marks that only keep a character as it is. */
const words = (markdown: string) => markdown.replaceAll(/\\(?<mark>[!-/:-@[-`{-~])/gu, "$<mark>");

const fits = <T>(chosen: T[], values: T[]) =>
  !chosen.length || values.some((value) => chosen.includes(value));

function matches(todo: WorkedTodo, filter: Filter) {
  const text = [
    todo.id,
    todo.title,
    ...todo.links.map((link) => link.text),
    words(todo.details),
    ...todo.tags,
    ...todo.steps.map((step) => step.text),
  ];
  return (
    (!filter.category || todo.category === filter.category) &&
    (filter.keep.has(todo.id) ||
      (fits(filter.statuses, [todo.status]) && fits(filter.priorities, [todo.priority]))) &&
    fits(filter.tags, todo.tags) &&
    text.join("\n").toLowerCase().includes(filter.query.trim().toLowerCase())
  );
}

/** Picks the to-dos to show. `order` is the result of `orderOf`, perhaps from before the last changes. */
export function arrange(todos: WorkedTodo[], order: string[], filter: Filter) {
  const place = new Map(order.map((id, index) => [id, index]));
  const shown = todos
    .filter((todo) => matches(todo, filter))
    .toSorted((a, b) => (place.get(a.id) ?? Infinity) - (place.get(b.id) ?? Infinity));
  const isOpen = (todo: WorkedTodo) => todo.status !== "Done" || filter.keep.has(todo.id);
  return { open: shown.filter(isOpen), done: shown.filter((todo) => !isOpen(todo)) };
}

/** Making a date format takes long, and every card has a date and every entry a time. */
const formats = new Map<string, Intl.DateTimeFormat>();
export function formatOf(locale: string, options: Intl.DateTimeFormatOptions) {
  const key = `${locale} ${JSON.stringify(options)}`;
  const format = formats.get(key) ?? new Intl.DateTimeFormat(locale, options);
  formats.set(key, format);
  return format;
}

/** A date as the day and the date, such as "Mon, Dec 21". The year stands there only when it is another one. */
export function dateText(date: string, today: string) {
  const year = date.slice(0, 4) === today.slice(0, 4) ? {} : { year: "numeric" as const };
  return formatOf("en-US", {
    timeZone: "UTC",
    weekday: "short",
    month: "short",
    day: "numeric",
    ...year,
  }).format(new Date(`${date}T00:00:00Z`));
}

/** A date counts as close from this many days before it. */
export const CLOSE_DAYS = 3;

export type Due = {
  /** Such as "Mon, Dec 21", after a nearer word for a day that is close or late: "Today (Fri, Dec 18)". */
  text: string;
  /** The same in a few words, for a small card: "Due today". */
  short: string;
  /** Urgent is today or late. Close is up to `CLOSE_DAYS` before it. */
  level: "urgent" | "close" | "later";
};

/** When a to-do is due, seen from today. Both are YYYY-MM-DD in the list's time zone. Nothing without a date. */
export function dueOf(
  { due, status }: Pick<WorkedTodo, "due" | "status">,
  today: string,
): Due | undefined {
  if (!due) {
    return undefined;
  }
  const date = dateText(due, today);
  const days = (Date.parse(due) - Date.parse(today)) / 86_400_000;
  // A done to-do is no longer late.
  if (status === "Done" || days > CLOSE_DAYS) {
    return { text: date, short: `Due ${date}`, level: "later" };
  }
  if (days > 1) {
    return { text: `In ${days} days (${date})`, short: `Due in ${days} days`, level: "close" };
  }
  if (days === 1) {
    return { text: `Tomorrow (${date})`, short: "Due tomorrow", level: "close" };
  }
  if (days === 0) {
    return { text: `Today (${date})`, short: "Due today", level: "urgent" };
  }
  const late = days === -1 ? "1 day late" : `${-days} days late`;
  return { text: `${late} (${date})`, short: late, level: "urgent" };
}

export type Lane = {
  name: string;
  /** One for each column, the same ones in every lane. */
  cells: { status: Status; todos: WorkedTodo[] }[];
};

/** The columns of the Status view, all of them when none is chosen. */
export const columnsOf = ({ columns }: Filter): Status[] =>
  STATUSES.filter((status) => fits(columns, [status]));

/** Puts to-dos on a board: a lane for each category that has any in these columns. A column is where a card can go, so it is there also when it is empty. */
export const byLane = (todos: WorkedTodo[], categories: string[], columns: Status[]): Lane[] =>
  categories
    .map((name) => ({
      name,
      cells: columns.map((status) => ({
        status,
        todos: todos.filter((todo) => todo.category === name && todo.status === status),
      })),
    }))
    .filter(({ cells }) => cells.some((cell) => cell.todos.length));

const changedAt = ({ history: [newest] }: WorkedTodo) => Date.parse(newest?.at ?? "") || 0;

/** The ones that changed last, the newest first. */
export const latest = (todos: WorkedTodo[], count: number) =>
  todos.toSorted((a, b) => changedAt(b) - changedAt(a)).slice(0, count);

/** How the List view sorts its cards. */
export type Sort = "priority" | "due" | "title";

export type CardGroup = {
  /** Stays the same when the name counts something. */
  key: string;
  name: string;
  todos: WorkedTodo[];
};

const SORTS: Record<Sort, { name: string; compare?: (a: WorkedTodo, b: WorkedTodo) => number }> = {
  // What `arrange` gives is sorted by priority.
  priority: { name: "priority" },
  // The ones without a date come last.
  due: { name: "due date", compare: (a, b) => (a.due || "9999").localeCompare(b.due || "9999") },
  title: {
    name: "title",
    compare: (a, b) => a.title.localeCompare(b.title, "en", { numeric: true }),
  },
};
export const sortName = (sort: Sort) => SORTS[sort].name;

/** Sorts what `arrange` found for the List view: first what there is to do, then what is done. */
export function cardGroups(
  { open, done }: ReturnType<typeof arrange>,
  sort: Sort,
  category: string,
): CardGroup[] {
  const { name, compare } = SORTS[sort];
  const sorted = (todos: WorkedTodo[]) => (compare ? todos.toSorted(compare) : todos);
  const left = open.filter((todo) => todo.status !== "Done").length;
  return [
    {
      key: "open",
      name: `${left} to do${category && ` in ${category}`}, by ${name}`,
      todos: sorted(open),
    },
    { key: "done", name: `${done.length} done`, todos: sorted(done) },
  ].filter(({ todos }) => todos.length);
}

/** A filter counts only in a view that has the button to change it. In the Status view it hides a column and no cards. */
export function shownIn(view: View, filter: Filter): Filter {
  const { category, query, keep } = filter;
  if (view === "deps") {
    return { ...everything, category, query, keep };
  }
  return view === "status" ? { ...filter, statuses: [] } : filter;
}

/** Nothing that narrows a view any more. What it doesn't show stays as the person left it in the other one. */
export function cleared(filter: Filter, view: View): Filter {
  if (view === "deps") {
    return { ...filter, category: "", query: "" };
  }
  const other = STATUS_FILTER[view === "list" ? "status" : "list"];
  return { ...everything, [other]: filter[other] };
}
