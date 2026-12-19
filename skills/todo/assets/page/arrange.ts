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
  /** To-dos that were finished on this visit. They stay in place, so that nothing jumps. */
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
    (fits(filter.statuses, [todo.status]) || filter.keep.has(todo.id)) &&
    fits(filter.priorities, [todo.priority]) &&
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

/** Groups to-dos by when they are due, the earliest first. Groups with nothing in them are left out. */
export function byDate(todos: WorkedTodo[], today: string): { name: string; todos: WorkedTodo[] }[] {
  const groups: [name: string, belongs: (days: number) => boolean][] = [
    ["Late", (days) => days < 0],
    ["Today", (days) => days === 0],
    ["Next 7 days", (days) => days > 0 && days <= 7],
    ["Later", (days) => days > 7],
  ];
  const dated = todos.filter((todo) => todo.due).toSorted((a, b) => a.due.localeCompare(b.due));
  return [
    ...groups.map(([name, belongs]) => ({ name, todos: dated.filter((todo) => belongs(day(todo.due) - day(today))) })),
    { name: "No date", todos: todos.filter((todo) => !todo.due) },
  ].filter((group) => group.todos.length);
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

/** Groups what `arrange` found for the List view. It comes sorted by priority, and only due dates need a heading each. */
export function cardGroups({ open, done }: ReturnType<typeof arrange>, sort: Sort, category: string, today: string): CardGroup[] {
  const sorted = (todos: WorkedTodo[]) =>
    sort === "title" ? todos.toSorted((a, b) => a.title.localeCompare(b.title, "en", { numeric: true })) : todos;
  const left = open.filter((todo) => todo.status !== "Done").length;
  const groups =
    sort === "due"
      ? byDate(open, today).map((group) => ({ key: group.name, ...group }))
      : [{ key: "open", name: `${left} to do${category && ` in ${category}`}, by ${sort}`, todos: sorted(open) }];
  return [...groups, { key: "done", name: `${done.length} done`, todos: sorted(done) }].filter(({ todos }) => todos.length);
}

/** The dependencies show what is still in the way, so only the category and the search narrow them. */
export const withoutMenu = ({ category, query, keep }: Filter): Filter => ({ ...everything, category, query, keep });
