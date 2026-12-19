/** What a person can do with the blockers of a to-do, as the changes it takes. */
import type { Change } from "../../scripts/list";
import { allBlockedBy, allBlockersOf } from "../../scripts/list-problems";
import { blockersOf, same, todoOf } from "../../scripts/todo-rules";
import type { WorkedTodo } from "../../scripts/todo-rules";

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

/** The to-dos that can block this one: they are open, not picked yet, and it doesn't block them itself. */
export function canBlock(todos: WorkedTodo[], { id, steps }: WorkedTodo, picked: string[]) {
  const waiting = allBlockedBy(todos, [id, ...steps.map((step) => step.id)]);
  return todos.filter(
    (other) => other.status !== "Done" && !picked.includes(other.id) && !waiting.has(other.id),
  );
}

const setBlockers = (id: string, blockers: string[]): Change => ({
  id,
  fact: "blockedBy",
  value: blockers,
});

/** Makes these the to-dos that block this one. One that is left out no longer blocks it, and none of its steps. */
export function block(todo: WorkedTodo, picked: string[]): Change[] {
  const added = picked.filter((id) => !blockersOf(todo).has(id));
  return [todo, ...todo.steps].flatMap((item) => {
    const kept = item.blockedBy.filter((id) => [todo.id, ...picked].includes(todoOf(id)));
    const blockers = item === todo ? [...kept, ...added] : kept;
    return same(blockers, item.blockedBy) ? [] : [setBlockers(item.id, blockers)];
  });
}

/** Takes a blocker away, and each of its steps, from a to-do and from its steps. */
export const unblock = (todo: WorkedTodo, blocker: string): Change[] =>
  block(
    todo,
    [...blockersOf(todo)].filter((id) => id !== blocker),
  );

/** The to-dos that this one can block: they are open, not picked yet, and they don't block it themselves. */
export function canBeBlocked(todos: WorkedTodo[], { id, status }: WorkedTodo, picked: string[]) {
  const needed = allBlockersOf(todos, id);
  return todos.filter(
    (other) =>
      ![status, other.status].includes("Done") &&
      !picked.includes(other.id) &&
      ![other, ...other.steps].some((each) => needed.has(each.id)),
  );
}

/** Makes these the to-dos that this one blocks. It no longer blocks one that is left out, and none of its steps. */
export const blockOthers = (todos: WorkedTodo[], id: string, picked: string[]): Change[] =>
  todos.flatMap((other) => {
    const isBlocked = blockersOf(other).has(id);
    if (isBlocked === picked.includes(other.id)) {
      return [];
    }
    return isBlocked ? unblock(other, id) : [setBlockers(other.id, [...other.blockedBy, id])];
  });
