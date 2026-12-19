/** Which to-dos the page shows, and how a view groups them. */
import type { Priority } from "../../scripts/list";
import { words } from "../../scripts/doc-format";
import { type Status, STATUSES, todoOf, type WorkedTodo } from "../../scripts/todo-rules";

/** A list of values fits a to-do with any of them. An empty list fits every to-do. */
export interface Filter {
  /** Blank shows every category. */
  category: string;
  statuses: Status[];
  priorities: Priority[];
  tags: string[];
  query: string;
  /** To-dos that the person changed on this visit. They stay in place, so that nothing jumps. */
  keep: Set<string>;
}

const NOT_DONE = STATUSES.filter((status) => status !== "Done");

/** How the page starts: everything that is not done. */
export const everything: Filter = { category: "", statuses: NOT_DONE, priorities: [], tags: [], query: "", keep: new Set() };

export interface ActiveFilter {
  name: "Status" | "Priority" | "Tags";
  /** Nothing means that any value fits. */
  chosen: string[];
}

/** The menu's filters that are on. The category and the search show by themselves that they are. */
export function activeFilters({ statuses, priorities, tags }: Filter): ActiveFilter[] {
  const startsSo = statuses.length === NOT_DONE.length && NOT_DONE.every((status) => statuses.includes(status));
  const isAny = statuses.length === STATUSES.length;
  return [
    ...(startsSo ? [] : [{ name: "Status" as const, chosen: isAny ? [] : STATUSES.filter((status) => statuses.includes(status)) }]),
    ...(priorities.length ? [{ name: "Priority" as const, chosen: priorities.toSorted() }] : []),
    ...(tags.length ? [{ name: "Tags" as const, chosen: tags }] : []),
  ];
}

/**
 * The to-dos that a to-do's detail links to, done or not: the ones that block it
 * or one of its steps, and the ones that it blocks.
 */
export function related(todos: WorkedTodo[], id: string) {
  const blockers = (todo: WorkedTodo) => [todo, ...todo.steps].flatMap((item) => item.blockedBy).map(todoOf);
  const own = todos.find((todo) => todo.id === id);
  const blockedBy = own ? blockers(own) : [];
  return {
    blockedBy: todos.filter((todo) => todo.id !== id && blockedBy.includes(todo.id)),
    blocks: todos.filter((todo) => todo.id !== id && blockers(todo).includes(id)),
  };
}

const fits = <T>(chosen: T[], values: T[]) => !chosen.length || values.some((value) => chosen.includes(value));

function matches(todo: WorkedTodo, filter: Filter) {
  const text = [todo.id, todo.title, ...todo.externalBlockers.map(({ text }) => text), words(todo.details), ...todo.tags, ...todo.steps.map((step) => step.text)];
  return (
    (!filter.category || todo.category === filter.category) &&
    (filter.keep.has(todo.id) || (fits(filter.statuses, [todo.status]) && fits(filter.priorities, [todo.priority]))) &&
    fits(filter.tags, todo.tags) &&
    text.join("\n").toLowerCase().includes(filter.query.trim().toLowerCase())
  );
}

/** Picks the to-dos to show. `order` is the result of `orderOf`, perhaps from before the last ticks. */
export function arrange(todos: WorkedTodo[], order: string[], filter: Filter) {
  const place = new Map(order.map((id, index) => [id, index]));
  const shown = todos
    .filter((todo) => matches(todo, filter))
    .toSorted((a, b) => (place.get(a.id) ?? Infinity) - (place.get(b.id) ?? Infinity));
  const isOpen = (todo: WorkedTodo) => todo.status !== "Done" || filter.keep.has(todo.id);
  return { open: shown.filter(isOpen), done: shown.filter((todo) => !isOpen(todo)) };
}

const day = (date: string) => Date.parse(`${date}T00:00:00Z`) / 86_400_000;

const format = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options }).format(new Date(`${date}T00:00:00Z`));

/** Says when a to-do is due, seen from today. Both are YYYY-MM-DD in the list's time zone. */
export function dueText(due: string, today: string): { text: string; urgent: boolean } {
  const days = day(due) - day(today);
  if (days < 0) return { text: days === -1 ? "1 day late" : `${-days} days late`, urgent: true };
  if (days === 0) return { text: "Due today", urgent: true };
  if (days === 1) return { text: "Due tomorrow", urgent: false };
  if (days < 7) return { text: `Due ${format(due, { weekday: "long" })}`, urgent: false };
  const sameYear = due.slice(0, 4) === today.slice(0, 4);
  const options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", ...(sameYear ? {} : { year: "numeric" }) };
  return { text: `Due ${format(due, options)}`, urgent: false };
}

/** The due date as a fact of its own, with no "Due" before it. A late one also shows its date. */
export function dueFact({ due, status }: WorkedTodo, today: string): string {
  if (!due || status === "Done") return due;
  const days = day(due) - day(today);
  const { text } = dueText(due, today);
  if (days < 0) return `${text} (${due})`;
  return text.replace(/^Due (.)/, (_, first: string) => first.toUpperCase());
}

export interface Lane {
  name: string;
  /** One for each column, the same ones in every lane. */
  cells: { status: Status; todos: WorkedTodo[] }[];
}

/** Puts to-dos on a board: a lane for each category that has any, and a column for each chosen status. */
export function byLane(todos: WorkedTodo[], categories: string[], chosen: Status[]): Lane[] {
  const columns = STATUSES.filter((status) => fits(chosen, [status]) || todos.some((todo) => todo.status === status));
  return categories
    .map((name) => ({ name, own: todos.filter((todo) => todo.category === name) }))
    .filter(({ own }) => own.length)
    .map(({ name, own }) => ({ name, cells: columns.map((status) => ({ status, todos: own.filter((todo) => todo.status === status) })) }));
}

/** How the List view sorts its cards. */
export type Sort = "priority" | "due" | "title";

export interface CardGroup {
  /** Stays the same when the name counts something. */
  key: string;
  name: string;
  todos: WorkedTodo[];
}

const SORTS: Record<Sort, { name: string; compare?: (a: WorkedTodo, b: WorkedTodo) => number }> = {
  // What `arrange` gives is sorted by priority.
  priority: { name: "priority" },
  // The ones without a date come last.
  due: { name: "due date", compare: (a, b) => (a.due || "9999").localeCompare(b.due || "9999") },
  title: { name: "title", compare: (a, b) => a.title.localeCompare(b.title, "en", { numeric: true }) },
};
export const sortName = (sort: Sort) => SORTS[sort].name;

/** Sorts what `arrange` found for the List view: first what there is to do, then what is done. */
export function cardGroups({ open, done }: ReturnType<typeof arrange>, sort: Sort, category: string): CardGroup[] {
  const { name, compare } = SORTS[sort];
  const sorted = (todos: WorkedTodo[]) => (compare ? todos.toSorted(compare) : todos);
  const left = open.filter((todo) => todo.status !== "Done").length;
  return [
    { key: "open", name: `${left} to do${category && ` in ${category}`}, by ${name}`, todos: sorted(open) },
    { key: "done", name: `${done.length} done`, todos: sorted(done) },
  ].filter(({ todos }) => todos.length);
}

/** How many cards the List view shows at once. Each is a lot to draw, and a person reads only the first ones anyway. */
export const PAGE_SIZE = 25;

/** One page of the groups, which go on from page to page. A page that is too high gives the last one. */
export function pageOf(groups: CardGroup[], asked: number, size = PAGE_SIZE) {
  const count = groups.reduce((sum, { todos }) => sum + todos.length, 0);
  const page = Math.min(Math.max(1, asked), Math.max(1, Math.ceil(count / size)));
  let left = (page - 1) * size;
  let room = size;
  const shown = groups.map((group) => {
    const todos = group.todos.slice(left, left + room);
    left = Math.max(0, left - group.todos.length);
    room -= todos.length;
    return { ...group, todos };
  });
  return { groups: shown.filter(({ todos }) => todos.length), page, count };
}

/** The page that a to-do stands on. */
export const pageWith = (groups: CardGroup[], id: string, size = PAGE_SIZE) =>
  Math.floor(Math.max(0, groups.flatMap(({ todos }) => todos).findIndex((todo) => todo.id === id)) / size) + 1;

/** The dependencies show what is still in the way, so only the category and the search narrow them. */
export const withoutMenu = ({ category, query, keep }: Filter): Filter => ({ ...everything, category, query, keep });
