/** The moments of a to-do, worked out once for each History that the page read. */
import { playBack } from "../../scripts/history";
import type { Moment } from "../../scripts/history";
import type { Entry, Todo } from "../../scripts/list";

const known = new WeakMap<Entry[], Moment[]>();

export function momentsOf(todo: Todo): Moment[] {
  const moments = known.get(todo.history) ?? playBack(todo);
  known.set(todo.history, moments);
  return moments;
}
