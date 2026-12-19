/** Which to-dos the page shows, and how a view groups them. */
import { type Status, todoOf, type WorkedTodo } from "../../scripts/todo-rules";

export interface Filter {
  /** Blank shows every category. */
  category: string;
  tags: string[];
  query: string;
  showDone: boolean;
  /** To-dos that were finished on this visit. They stay in place, so that nothing jumps. */
  keep: Set<string>;
}

export const everything: Filter = { category: "", tags: [], query: "", showDone: false, keep: new Set() };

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

function matches(todo: WorkedTodo, { category, tags, query }: Filter) {
  const text = [todo.id, todo.title, todo.waitingOn, todo.notes, ...todo.tags, ...todo.steps.map((step) => step.text)];
  return (
    (!category || todo.category === category) &&
    tags.every((tag) => todo.tags.includes(tag)) &&
    text.join("\n").toLowerCase().includes(query.trim().toLowerCase())
  );
}

/** Picks the to-dos to show. `order` is the result of `orderOf`, perhaps from before the last ticks. */
export function arrange(todos: WorkedTodo[], order: string[], filter: Filter) {
  const place = new Map(order.map((id, index) => [id, index]));
  const shown = todos
    .filter((todo) => matches(todo, filter))
    .toSorted((a, b) => (place.get(a.id) ?? Infinity) - (place.get(b.id) ?? Infinity));
  const isOpen = (todo: WorkedTodo) => todo.status !== "Done" || filter.keep.has(todo.id);
  return { open: shown.filter(isOpen), done: filter.showDone ? shown.filter((todo) => !isOpen(todo)) : [] };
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

/** Puts to-dos on a board: a lane for each category that has any, and a column for each status. */
export function byLane(todos: WorkedTodo[], categories: string[], showDone: boolean): Lane[] {
  const hasDone = showDone || todos.some((todo) => todo.status === "Done");
  const columns: Status[] = ["To do", "In progress", "Waiting", "Blocked", ...(hasDone ? (["Done"] as const) : [])];
  return categories
    .map((name) => ({ name, own: todos.filter((todo) => todo.category === name) }))
    .filter(({ own }) => own.length)
    .map(({ name, own }) => ({ name, cells: columns.map((status) => ({ status, todos: own.filter((todo) => todo.status === status) })) }));
}
