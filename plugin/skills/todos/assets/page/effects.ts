/**
 * What an action did to other to-dos without changing a fact of theirs: it blocked
 * them or unblocked them. Nobody writes that down. It follows from the History of
 * all of them, so it is right also after somebody changes the blockers (DEC-040).
 */
import { isAdded } from "../../scripts/history";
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
    const others = momentsOf(todo).filter(({ entry }) =>
      Object.values(entry.changed).some(({ blockedBy }) => blockedBy),
    );
    for (const state of [todo, ...others.map(({ before }) => before)]) {
      for (const blocker of blockersOf(state)) {
        found.set(blocker, (found.get(blocker) ?? new Set()).add(todo.id));
      }
    }
  }
  return found;
}

/** Whether something that others wait for can be done or open again after it. */
const turns = ({ entry }: Moment) =>
  Object.values(entry.changed).some((facts) => facts.done || isAdded(facts));

type Part = { id: string; moment: Moment };

/** The parts of each action together, the oldest action first. One action can change several to-dos. */
function actionsOf(todos: Todo[]): Part[][] {
  const actions = new Map<string, Part[]>();
  for (const { id, moment } of todos.flatMap((todo) =>
    momentsOf(todo).map((each) => ({ id: todo.id, moment: each })),
  )) {
    const { at, because } = moment.entry;
    const key = `${Date.parse(at)} ${because || id}`;
    actions.set(key, [...(actions.get(key) ?? []), { id, moment }]);
  }
  return [...actions.values()].toSorted(
    ([a], [b]) => Date.parse(a?.moment.entry.at ?? "") - Date.parse(b?.moment.entry.at ?? ""),
  );
}

/** The newest first. */
export function effectsOf(todos: Todo[]): Effect[] {
  const blocked = everBlocked(todos);
  const now = new Map(todos.map((todo) => [todo.id, momentsOf(todo).at(-1)?.before ?? todo]));
  const statusOf = (id: string) => {
    const todo = now.get(id);
    const all = todo
      ? [todo, ...[...blockersOf(todo)].flatMap((blocker) => now.get(blocker) ?? [])]
      : [];
    // Before it was added, it has no title.
    return todo?.title ? workOut(all)[0]?.status : undefined;
  };
  const effects: Effect[] = [];
  for (const parts of actionsOf(todos)) {
    /** Each to-do that can be blocked by this, with the first one that blocks it. */
    const others = new Map<string, string>();
    for (const { id } of parts.filter(({ moment }) => turns(moment))) {
      for (const other of blocked.get(id) ?? []) {
        others.set(other, others.get(other) ?? id);
      }
    }
    const before = new Map([...others.keys()].map((id) => [id, statusOf(id)]));
    for (const { id, moment } of parts) {
      now.set(id, moment.after);
    }
    for (const [todo, by] of others) {
      const [was, is] = [before.get(todo), statusOf(todo)];
      if (was && is && was !== is && (is === "Blocked" || (was === "Blocked" && is !== "Done"))) {
        const { at = "" } = parts[0]?.moment.entry ?? {};
        effects.push({ at, todo, by, blocked: is === "Blocked" });
      }
    }
  }
  return effects.toReversed();
}
