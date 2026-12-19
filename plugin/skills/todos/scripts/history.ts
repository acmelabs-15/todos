/**
 * Plays a to-do's History back from how it is now. One copy serves the checker and
 * the page, so it uses only the language itself.
 */
import type { Entry, Step, Todo } from "./list";
import { inOrder, same } from "./todo-rules";

/** A value that an entry says, and another one that was there when the next thing happened. */
export type Unexplained = { id: string; fact: string; said: unknown; found: unknown };

export type Moment = {
  entry: Entry;
  before: Todo;
  after: Todo;
  /** Somebody changed these later, and no entry says so. Or the old value in the next entry is wrong. */
  unexplained: Unexplained[];
};

type Parts = Record<string, unknown>;

/** Something is new when its title or its text was blank. */
export const isAdded = (facts: Entry["changed"][string] | undefined) =>
  ["title", "text"].some((name) => facts?.[name]?.[0] === "");

/** The to-do before an entry, from how it was after it. */
function undo(after: Todo, { changed }: Entry) {
  const unexplained: Unexplained[] = [];
  let before = after;
  for (const [id, facts] of Object.entries(changed)) {
    const item = (id === after.id ? before : before.steps.find((step) => step.id === id)) as
      | Parts
      | undefined;
    const old = { ...item };
    for (const [fact, [from, to]] of Object.entries(facts)) {
      if (!same(item?.[fact], to)) {
        unexplained.push({ id, fact, said: to, found: item?.[fact] });
      }
      old[fact] = from;
    }
    if (item && id === after.id) {
      before = old as Todo;
    } else if (item) {
      const others = before.steps.filter((step) => step.id !== id);
      before = {
        ...before,
        steps: isAdded(facts) ? others : inOrder([...others, old as Step]),
      };
    }
  }
  return { before, unexplained };
}

/** Each action with the to-do before and after it, the newest first. */
export function playBack(todo: Todo): Moment[] {
  let after = todo;
  return todo.history.map((entry) => {
    const { before, unexplained } = undo(after, entry);
    const moment = { entry, before, after, unexplained };
    after = before;
    return moment;
  });
}
