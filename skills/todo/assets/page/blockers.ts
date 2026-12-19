/** What a person can do with the blockers of a to-do, as the changes it takes. */
import type { Change } from "../../scripts/list";
import { todoOf, type WorkedTodo } from "../../scripts/todo-rules";

/** The other to-dos that a to-do or one of its steps waits for, also the ones that are done. */
const waitsFor = (todo: WorkedTodo) => [todo, ...todo.steps].flatMap(({ blockedBy }) => blockedBy).map(todoOf).filter((id) => id !== todo.id);

/** Whether a to-do waits for another one, also by way of others. */
function leadsTo(todos: WorkedTodo[], from: string, to: string, seen = new Set<string>()): boolean {
  if (from === to) return true;
  if (seen.has(from)) return false;
  seen.add(from);
  const todo = todos.find(({ id }) => id === from);
  return Boolean(todo) && waitsFor(todo!).some((id) => leadsTo(todos, id, to, seen));
}

/** The to-dos that can block this one: they are open, not picked yet, and don't wait for it themselves. */
export const canBlock = (todos: WorkedTodo[], { id }: WorkedTodo, picked: string[]) =>
  todos.filter((other) => other.status !== "Done" && !picked.some((blocker) => todoOf(blocker) === other.id) && !leadsTo(todos, other.id, id));

const setBlockers = (id: string, blockers: string[]): Change => ({ id, fact: "blockedBy", value: blockers.join(", ") });

/** Makes these the blockers of the to-do itself. Its steps keep theirs. */
export const block = ({ id, blockedBy }: WorkedTodo, blockers: string[]): Change[] =>
  blockers.join() === blockedBy.join() ? [] : [setBlockers(id, blockers)];

/** Takes a blocker away, and each of its steps, from a to-do and from its steps. */
export const unblock = (todo: WorkedTodo, blocker: string): Change[] =>
  [todo, ...todo.steps].flatMap(({ id, blockedBy }) => {
    const left = blockedBy.filter((each) => todoOf(each) !== blocker);
    return left.length === blockedBy.length ? [] : [setBlockers(id, left)];
  });
