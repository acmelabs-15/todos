/** Which to-dos the page shows, and which filters each view has. */
import type { Priority } from "../../scripts/list";
import { same, STATUSES } from "../../scripts/todo-rules";
import type { Status, WorkedTodo } from "../../scripts/todo-rules";
import type { Place } from "./sorts";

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

/** The filters that a view doesn't have, and what counts there instead. The Status view has a column for each status, and Deps has no menu. */
const FIXED: Record<View, Partial<Pick<Filter, "statuses" | "priorities" | "tags">>> = {
  list: {},
  status: { statuses: [] },
  deps: { statuses: NOT_DONE, priorities: [], tags: [] },
};
export const hasStatusFilter = (view: View) => !("statuses" in FIXED[view]);

/** The filter as it counts in a view. */
export const shownIn = (view: View, filter: Filter): Filter => ({ ...filter, ...FIXED[view] });

/** Nothing that narrows a view any more. What the view doesn't have stays as the person left it. */
export const cleared = (filter: Filter, view: View): Filter => ({
  ...everything,
  ...Object.fromEntries(
    Object.keys(FIXED[view]).map((name) => [name, filter[name as keyof Filter]]),
  ),
});

/** The menu's filters that are on in a view. The category and the search show by themselves that they are. */
export function activeFilters(filter: Filter, view: View): ActiveFilter[] {
  const { priorities, tags } = shownIn(view, filter);
  const statuses = STATUSES.filter((status) => filter.statuses.includes(status));
  const startsSo = !hasStatusFilter(view) || same(statuses, NOT_DONE);
  const isAny = statuses.length === STATUSES.length;
  return [
    ...(startsSo ? [] : [{ name: "Status" as const, chosen: isAny ? [] : statuses }]),
    ...(priorities.length ? [{ name: "Priority" as const, chosen: priorities.toSorted() }] : []),
    ...(tags.length ? [{ name: "Tags" as const, chosen: tags }] : []),
  ];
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

/** The to-dos that a view shows. One that was just done still counts as open, so that it stays in place. */
export type Shown = { open: WorkedTodo[]; done: WorkedTodo[] };

/** Picks the to-dos to show, in their places, which can be from before the last changes. */
export function arrange(todos: WorkedTodo[], places: Place[], filter: Filter): Shown {
  const place = new Map(places.map(({ id }, index) => [id, index]));
  const shown = todos
    .filter((todo) => matches(todo, filter))
    .toSorted((a, b) => (place.get(a.id) ?? Infinity) - (place.get(b.id) ?? Infinity));
  const isOpen = (todo: WorkedTodo) => todo.status !== "Done" || filter.keep.has(todo.id);
  return { open: shown.filter(isOpen), done: shown.filter((todo) => !isOpen(todo)) };
}
