/** Which to-dos the page shows, and how a view groups them. */

import { PRIORITIES } from "../../scripts/list";
import type { Priority } from "../../scripts/list";
import { blockersOf, countedAs, orderOf, same, STATUSES } from "../../scripts/todo-rules";
import type { Status, WorkedTodo } from "../../scripts/todo-rules";
import { PRIORITY_MARKS } from "./marks";

/** A list of values fits a to-do with any of them. An empty list fits every to-do. */
export type Filter = {
  /** Blank shows every category. */
  category: string;
  statuses: Status[];
  priorities: Priority[];
  tags: string[];
  query: string;
  /** To-dos that the person changed on this visit. They stay in place, so that nothing jumps. */
  keep: Set<string>;
};

const NOT_DONE = STATUSES.filter((status) => status !== "Done");

/** How the page starts: everything that is not done. */
export const everything: Filter = {
  category: "",
  statuses: NOT_DONE,
  priorities: [],
  tags: [],
  query: "",
  keep: new Set(),
};

/** What the page shows the to-dos as. */
export type View = "list" | "status" | "deps";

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
  const statuses = STATUSES.filter((status) => filter.statuses.includes(status));
  const startsSo = view === "status" || same(statuses, NOT_DONE);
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

/** Picks the to-dos to show, in their places, which can be from before the last changes. */
export function arrange(todos: WorkedTodo[], places: Place[], filter: Filter) {
  const place = new Map(places.map(({ id }, index) => [id, index]));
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

const DUE_LABELS = [
  "Late",
  "Today",
  "Tomorrow",
  "In the next 7 days",
  "Later",
  "No due date",
] as const;

/** When a to-do is due, as a label over the ones that are due about then. */
function dueLabel({ due }: WorkedTodo, today: string): (typeof DUE_LABELS)[number] {
  if (!due) {
    return "No due date";
  }
  const days = (Date.parse(due) - Date.parse(today)) / 86_400_000;
  if (days < 0) {
    return "Late";
  }
  if (days > 7) {
    return "Later";
  }
  return (["Today", "Tomorrow"] as const)[days] ?? "In the next 7 days";
}

/** What the lanes of the Status view have in common. */
export type Grouping = "category" | "priority" | "due" | "none";

export type Lane = {
  /** Its name alone can stand for two things: Today is a priority and a due date. */
  key: string;
  /** Blank when nothing is grouped. */
  name: string;
  /** What a to-do gets that is dropped here from another lane. Without it, the lane takes only its own. */
  gives?: LaneFact;
  /** One for each column, the same ones in every lane. */
  cells: { status: Status; todos: WorkedTodo[] }[];
};
export type LaneFact = { fact: "category"; value: string } | { fact: "priority"; value: Priority };

/** How the Status view says what its lanes are. */
export const groupingSays: Record<Grouping, string> = {
  category: "Grouped by category",
  priority: "Grouped by priority",
  due: "Grouped by due date",
  none: "Not grouped",
};

type LaneOf = Omit<Lane, "key" | "cells"> & { has: (todo: WorkedTodo) => boolean };

/** Every lane that a grouping can have, from top to bottom. */
const LANES: Record<Grouping, (categories: string[], today: string) => LaneOf[]> = {
  category: (categories) =>
    categories.map((name) => ({
      name,
      gives: { fact: "category", value: name },
      has: ({ category }) => category === name,
    })),
  // Its own priority, and not the one it counts with, because a person gives it one by dragging it.
  priority: () =>
    PRIORITIES.map((value) => ({
      name: PRIORITY_MARKS[value].label,
      gives: { fact: "priority", value },
      has: ({ priority }) => priority === value,
    })),
  due: (_, today) =>
    DUE_LABELS.map((label) => ({
      // Here it also holds what was done in time.
      name: label === "Late" ? "Before today" : label,
      has: (todo) => dueLabel(todo, today) === label,
    })),
  none: () => [{ name: "", has: () => true }],
};

/** Puts to-dos on a board: a lane for each group that has any, and a column for each status. Where a card can go stands there also when it is empty: each column, and each of the few priorities. */
export const byLane = (
  todos: WorkedTodo[],
  grouping: Grouping,
  { categories, today }: { categories: string[]; today: string },
): Lane[] =>
  LANES[grouping](categories, today)
    .map(({ has, ...lane }) => {
      const own = todos.filter(has);
      return {
        ...lane,
        key: `${grouping} ${lane.name}`,
        cells: STATUSES.map((status) => ({
          status,
          todos: own.filter((todo) => todo.status === status),
        })),
      };
    })
    .filter(({ cells }) => grouping === "priority" || cells.some((cell) => cell.todos.length));

const changedAt = ({ history: [newest] }: WorkedTodo) => Date.parse(newest?.at ?? "") || 0;

/** The ones that changed last, the newest first. */
export const latest = (todos: WorkedTodo[], count: number) =>
  todos.toSorted((a, b) => changedAt(b) - changedAt(a)).slice(0, count);

/** How the List view sorts its cards. */
export type Sort = "priority" | "status" | "due" | "title";

/** Where a to-do stands in a view, and the label that it stands under in the List view. */
export type Place = { id: string; label: string };

/** The first letter without its accent, so that it fits the order. Whatever starts without a letter comes before all of them. */
const letterOf = ({ title }: WorkedTodo) =>
  title
    .trim()
    .normalize("NFD")
    .match(/^\p{Letter}/u)?.[0]
    .toUpperCase() ?? "#";

/** Each name follows "Sorted by". What has the same place in a sort stays in the order to do things in. */
const SORTS: Record<
  Sort,
  {
    name: string;
    labels: (todos: WorkedTodo[], today: string) => (todo: WorkedTodo) => string;
    compare?: (a: WorkedTodo, b: WorkedTodo) => number;
  }
> = {
  priority: {
    name: "priority",
    labels(todos) {
      const counted = countedAs(todos);
      return ({ id, priority }) => PRIORITY_MARKS[counted.get(id) ?? priority].label;
    },
  },
  status: {
    name: "status",
    labels:
      () =>
      ({ status }) =>
        status,
    compare: (a, b) => STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status),
  },
  due: {
    name: "due date",
    labels: (_, today) => (todo) => dueLabel(todo, today),
    // The ones without a date come last.
    compare: (a, b) => (a.due || "9999").localeCompare(b.due || "9999"),
  },
  title: {
    name: "title",
    labels: () => letterOf,
    compare: (a, b) => a.title.localeCompare(b.title, "en", { numeric: true }),
  },
};
export const sortName = (sort: Sort) => SORTS[sort].name;

/** Gives every to-do its place. The page keeps the places while a person works, so that no card moves under the pointer. */
export function placesOf(todos: WorkedTodo[], sort: Sort, today: string): Place[] {
  const { labels, compare } = SORTS[sort];
  const byId = new Map(todos.map((todo) => [todo.id, todo]));
  const inOrder = orderOf(todos).flatMap((id) => byId.get(id) ?? []);
  const labelOf = labels(todos, today);
  return (compare ? inOrder.toSorted(compare) : inOrder).map((todo) => ({
    id: todo.id,
    label: labelOf(todo),
  }));
}

/** The cards of the List view under their labels. What is done comes last, however the rest is sorted. */
export type CardGroup = { label: string; todos: WorkedTodo[] };

export function cardGroups(
  { open, done }: ReturnType<typeof arrange>,
  places: Place[],
): CardGroup[] {
  const labels = new Map(places.map(({ id, label }) => [id, label]));
  const isDone = new Set(done);
  const groups = Map.groupBy(
    [...open, ...done],
    (todo) => (isDone.has(todo) ? "Done" : labels.get(todo.id)) ?? "",
  );
  return [...groups].map(([label, todos]) => ({ label, todos }));
}

/** A filter counts only in a view that can change it. The Status view has a column for each status, so there is none to choose. */
export function shownIn(view: View, filter: Filter): Filter {
  const { category, query, keep } = filter;
  if (view === "deps") {
    return { ...everything, category, query, keep };
  }
  return view === "status" ? { ...filter, statuses: [] } : filter;
}

/** Nothing that narrows a view any more. What the view doesn't have stays as the person left it. */
export function cleared(filter: Filter, view: View): Filter {
  if (view === "deps") {
    return { ...filter, category: "", query: "" };
  }
  return view === "status" ? { ...everything, statuses: filter.statuses } : everything;
}
