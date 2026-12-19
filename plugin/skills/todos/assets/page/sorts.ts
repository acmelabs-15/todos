/** The order of the List view, and the labels that its cards stand under. */
import { countedAs, orderOf, STATUSES } from "../../scripts/todo-rules";
import type { WorkedTodo } from "../../scripts/todo-rules";
import type { Shown } from "./arrange";
import { dueLabel } from "./dates";
import { PRIORITY_MARKS } from "./marks";

/** How the List view sorts its cards. */
export type Sort = {
  by: "priority" | "status" | "due" | "title";
  order: "ascending" | "descending";
};

/** Where a to-do stands in a view, and the label that it stands under in the List view. */
export type Place = { id: string; label: string };

/** The first letter without its accent, so that it fits the order. Whatever starts without a letter comes before all of them. */
const letterOf = ({ title }: WorkedTodo) =>
  title
    .trim()
    .normalize("NFD")
    .match(/^\p{Letter}/u)?.[0]
    .toUpperCase() ?? "#";

type Sorting = {
  label: (todo: WorkedTodo) => string;
  compare: (a: WorkedTodo, b: WorkedTodo) => number;
};

const SORTS: Record<
  Sort["by"],
  { name: string; with: (todos: WorkedTodo[], today: string) => Sorting }
> = {
  priority: {
    name: "priority",
    with(todos) {
      const counted = countedAs(todos);
      const priorityOf = ({ id, priority }: WorkedTodo) => counted.get(id) ?? priority;
      return {
        label: (todo) => PRIORITY_MARKS[priorityOf(todo)].label,
        compare: (a, b) => priorityOf(a).localeCompare(priorityOf(b)),
      };
    },
  },
  status: {
    name: "status",
    with: () => ({
      label: ({ status }) => status,
      compare: (a, b) => STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status),
    }),
  },
  due: {
    name: "due date",
    with: (_, today) => ({
      label: (todo) => dueLabel(todo, today),
      compare: (a, b) => a.due.localeCompare(b.due),
    }),
  },
  title: {
    name: "title",
    with: () => ({
      label: letterOf,
      compare: (a, b) => a.title.trim().localeCompare(b.title.trim(), "en", { numeric: true }),
    }),
  },
};
export const sortSays = ({ by, order }: Sort) =>
  `Sorted by ${SORTS[by].name}${order === "descending" ? ", descending" : ""}`;

/**
 * Gives every to-do its place. The page keeps the places while a person works, so
 * that no card moves under the pointer. What is the same in a sort stays in the
 * order to do things in, whichever way the sort goes.
 */
export function placesOf(todos: WorkedTodo[], { by, order }: Sort, today: string): Place[] {
  const { label, compare } = SORTS[by].with(todos, today);
  const byId = new Map(todos.map((todo) => [todo.id, todo]));
  const way = order === "descending" ? -1 : 1;
  /** What is done or has no date comes last in both orders, because nobody looks for it first. */
  const endRank = ({ status, due }: WorkedTodo) =>
    Number(status === "Done") * 2 + Number(by === "due" && !due);
  return orderOf(todos)
    .flatMap((id) => byId.get(id) ?? [])
    .toSorted((a, b) => endRank(a) - endRank(b) || way * compare(a, b))
    .map((todo) => ({ id: todo.id, label: label(todo) }));
}

/**
 * Gives the to-dos that are new a place, each after the one that it would follow,
 * and leaves all others where they are.
 */
export function withNew(places: Place[], todos: WorkedTodo[], sort: Sort, today: string): Place[] {
  const labels = new Map(places.map(({ id, label }) => [id, label]));
  if (todos.every(({ id }) => labels.has(id))) {
    return places;
  }
  const all = [...places];
  const order = all.map(({ id }) => id);
  let before = "";
  for (const place of placesOf(todos, sort, today)) {
    const isNew = !labels.has(place.id);
    if (isNew) {
      const index = order.indexOf(before) + 1;
      all.splice(index, 0, place);
      order.splice(index, 0, place.id);
    }
    // One that the person changed stands where it was, and says nothing about where a new one goes.
    if (isNew || labels.get(place.id) === place.label) {
      before = place.id;
    }
  }
  return all;
}

/** The cards of the List view under their labels. What is done comes last, however the rest is sorted. */
export type CardGroup = { label: string; todos: WorkedTodo[] };

export function cardGroups({ open, done }: Shown, places: Place[]): CardGroup[] {
  const labels = new Map(places.map(({ id, label }) => [id, label]));
  const isDone = new Set(done);
  const groups = Map.groupBy(
    [...open, ...done],
    (todo) => (isDone.has(todo) ? "Done" : labels.get(todo.id)) ?? "",
  );
  return [...groups].map(([label, todos]) => ({ label, todos }));
}
