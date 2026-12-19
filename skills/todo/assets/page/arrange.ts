/** Which to-dos the page shows, and in what order. */
import type { WorkedTodo } from "../../scripts/todo-rules";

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

/** The other to-dos that hold up a to-do or one of its steps. */
const blockersOf = (todo: WorkedTodo) =>
  new Set(todo.steps.flatMap((step) => step.openBlockers).map((id) => id.split(".")[0]!).filter((id) => id !== todo.id));

/** The to-dos that wait for each to-do, by ID. */
export function neededFor(todos: WorkedTodo[]): Map<string, string[]> {
  const waiting = new Map<string, string[]>();
  for (const todo of todos) {
    for (const blocker of blockersOf(todo)) waiting.set(blocker, [...(waiting.get(blocker) ?? []), todo.id]);
  }
  return waiting;
}

/**
 * The order to do things in: the most urgent first, and whatever blocks a to-do
 * before it. A blocker is as urgent as the most urgent to-do that waits for it.
 */
export function orderOf(todos: WorkedTodo[]): string[] {
  const byId = new Map(todos.map((todo) => [todo.id, todo]));
  const waiting = neededFor(todos);

  const urgency = (id: string, seen = new Set<string>()): string => {
    if (seen.has(id)) return "~";
    seen.add(id);
    const todo = byId.get(id);
    const own = todo ? `${todo.priority} ${todo.due || "9999"}` : "~";
    return [own, ...(waiting.get(id) ?? []).map((other) => urgency(other, seen))].toSorted()[0]!;
  };
  const left = todos
    .map((todo) => ({ todo, urgency: urgency(todo.id) }))
    .toSorted((a, b) => a.urgency.localeCompare(b.urgency) || a.todo.id.localeCompare(b.todo.id))
    .map(({ todo }) => todo);

  const order: string[] = [];
  while (left.length) {
    const isFree = (todo: WorkedTodo) => [...blockersOf(todo)].every((id) => order.includes(id) || !byId.has(id));
    // Two to-dos can each need one step of the other. Then the more urgent one goes first.
    const next = left.findIndex(isFree);
    order.push(left.splice(Math.max(next, 0), 1)[0]!.id);
  }
  return order;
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
