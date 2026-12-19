/**
 * What an action did to other to-dos without changing a fact of theirs: it blocked
 * them or unblocked them. Nobody writes that down. It follows from the History of
 * both, so it is right also after somebody changes the blockers (DEC-040).
 */
import type { Moment } from "../../scripts/history";
import type { Todo } from "../../scripts/list";
import { blockersOf, workOut } from "../../scripts/todo-rules";
import { momentsOf } from "./moments";

export type Effect = {
  at: string;
  /** The to-do that is blocked or no longer blocked. */
  todo: string;
  /** The one whose action did it. */
  by: string;
  blocked: boolean;
};

/** Every to-do that ever blocked another one, with the ones that it blocked. */
function everBlocked(todos: Todo[]) {
  const found = new Map<string, Set<string>>();
  for (const todo of todos) {
    for (const state of [todo, ...momentsOf(todo).map(({ before }) => before)]) {
      for (const blocker of blockersOf(state)) {
        found.set(blocker, (found.get(blocker) ?? new Set()).add(todo.id));
      }
    }
  }
  return found;
}

const turnsDone = ({ entry }: Moment) =>
  Object.values(entry.changed).some(({ done }) => done !== undefined);

/** The newest first. */
export function effectsOf(todos: Todo[]): Effect[] {
  const blocked = everBlocked(todos);
  const now = new Map(todos.map((todo) => [todo.id, momentsOf(todo).at(-1)?.before ?? todo]));
  const actions = todos
    .flatMap((todo) => momentsOf(todo).map((moment) => ({ id: todo.id, moment })))
    .toSorted((a, b) => Date.parse(a.moment.entry.at) - Date.parse(b.moment.entry.at));
  const isBlocked = (id: string) => {
    const todo = now.get(id);
    const all = todo
      ? [todo, ...[...blockersOf(todo)].flatMap((blocker) => now.get(blocker) ?? [])]
      : [];
    // Before it was added, it has no title.
    return Boolean(todo?.title) && workOut(all)[0]?.status === "Blocked";
  };
  const effects: Effect[] = [];
  for (const { id, moment } of actions) {
    const others = turnsDone(moment) ? [...(blocked.get(id) ?? [])] : [];
    const before = others.map(isBlocked);
    now.set(id, moment.after);
    for (const [index, other] of others.entries()) {
      const after = isBlocked(other);
      if (after !== before[index]) {
        effects.push({ at: moment.entry.at, todo: other, by: id, blocked: after });
      }
    }
  }
  return effects.toReversed();
}
