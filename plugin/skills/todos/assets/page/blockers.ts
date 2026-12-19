/** What a person can do with the blockers of a to-do, as the changes it takes. */
import type { Change } from "../../scripts/list";
import { neededBy, waitingFor } from "../../scripts/list-problems";
import { blockersOf, todoOf } from "../../scripts/todo-rules";
import type { WorkedTodo } from "../../scripts/todo-rules";

/** The to-dos that can block this one: they are open, not picked yet, and it doesn't block them itself. */
export function canBlock(todos: WorkedTodo[], { id, steps }: WorkedTodo, picked: string[]) {
  const waiting = waitingFor(todos, [id, ...steps.map((step) => step.id)]);
  return todos.filter(
    (other) =>
      other.status !== "Done" &&
      !picked.some((blocker) => todoOf(blocker) === other.id) &&
      !waiting.has(other.id),
  );
}

const setBlockers = (id: string, blockers: string[]): Change => ({
  id,
  fact: "blockedBy",
  value: blockers,
});

/** Makes these the blockers of the to-do itself. Its steps keep theirs. */
export const block = ({ id, blockedBy }: WorkedTodo, blockers: string[]): Change[] =>
  blockers.join(",") === blockedBy.join(",") ? [] : [setBlockers(id, blockers)];

/** Takes a blocker away, and each of its steps, from a to-do and from its steps. */
export const unblock = (todo: WorkedTodo, blocker: string): Change[] =>
  [todo, ...todo.steps].flatMap(({ id, blockedBy }) => {
    const left = blockedBy.filter((each) => todoOf(each) !== blocker);
    return left.length === blockedBy.length ? [] : [setBlockers(id, left)];
  });

/** The to-dos that can wait for this one: they are open, not picked yet, and it doesn't wait for them itself. */
export function canWait(todos: WorkedTodo[], { id, status }: WorkedTodo, picked: string[]) {
  const needed = neededBy(todos, id);
  return todos.filter(
    (other) =>
      ![status, other.status].includes("Done") &&
      !picked.includes(other.id) &&
      ![other, ...other.steps].some((each) => needed.has(each.id)),
  );
}

/** Makes these the to-dos that this one blocks. One that is left out no longer waits for it, and neither do its steps. */
export const blockOthers = (todos: WorkedTodo[], id: string, picked: string[]): Change[] =>
  todos.flatMap((other) => {
    const waits = blockersOf(other).has(id);
    if (waits === picked.includes(other.id)) {
      return [];
    }
    return waits ? unblock(other, id) : [setBlockers(other.id, [...other.blockedBy, id])];
  });

/** The two ends of "blocks": what has to be done before a to-do, and what waits for it. */
export type Side = "blockedBy" | "blocks";
