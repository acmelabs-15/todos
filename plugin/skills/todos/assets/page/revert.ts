/**
 * What it takes to revert an action, and what of it has to stay (DEC-041). A fact
 * goes back only when nothing touched it since, so a newer change is never lost.
 */
import { isAdded } from "../../scripts/history";
import type { Change, Fact, List, Todo } from "../../scripts/list";
import { blockerProblems } from "../../scripts/list-problems";
import { factOf, same, stepBlockers, todoOf, workOut } from "../../scripts/todo-rules";
import type { WorkedTodo } from "../../scripts/todo-rules";
import { momentsOf } from "./moments";

/** Why a fact keeps the value that it has. */
export type Why =
  /** Another action changed it since. */
  | "changed later"
  /** The History doesn't fit together there, so the old value can be wrong. */
  | "unsure"
  /** Something that is open again blocks it. */
  | "blocked"
  /** Two to-dos would block each other. */
  | "circle"
  /** The list no longer has the category or the tag. */
  | "gone";

export type Stay = { id: string; fact: Fact; why: Why };
export type Reversal = { changes: Change[]; stays: Stay[] };

type Parts = { id: string; fact: Fact; from: unknown };

/** The facts of an entry that can be looked at. What it added stays, because nothing is ever deleted. */
function partsAt(todo: Todo, at: string): Parts[] {
  const moment = momentsOf(todo).find(({ entry }) => entry.at === at);
  return Object.entries(moment?.entry.changed ?? {}).flatMap(([id, facts]) =>
    isAdded(facts)
      ? []
      : Object.entries(facts).map(([fact, [from]]) => ({ id, fact: fact as Fact, from })),
  );
}

/** Whether a fact is still as the entry at a time left it, as far as its own to-do can tell. */
function whyKept(todo: Todo, at: string, { id, fact }: Parts): Why | undefined {
  const moments = momentsOf(todo);
  const index = moments.findIndex(({ entry }) => entry.at === at);
  const isAbout = (other: { id: string; fact: string }) => other.id === id && other.fact === fact;
  if (
    moments.slice(0, index).some(({ entry }) => entry.changed[id]?.[fact]) ||
    moments[index]?.unexplained.some(isAbout)
  ) {
    return "changed later";
  }
  const older = moments.slice(index + 1).find(({ entry }) => entry.changed[id]?.[fact]);
  return older?.unexplained.some(isAbout) ? "unsure" : undefined;
}

/** Whether an entry gets the button. The dialog says the rest, which depends on other to-dos. */
export const mayRevert = (todo: Todo, at: string) =>
  partsAt(todo, at).some((part) => !whyKept(todo, at, part));

/** Each entry that was reverted, with the one that did it. One that was itself reverted no longer counts. */
export function revertedBy({ history }: Todo): Map<string, string> {
  const found = new Map<string, string>();
  for (const { at, reverts } of history) {
    if (reverts && !found.has(at)) {
      found.set(reverts, at);
    }
  }
  return found;
}

/** The steps and to-dos that can't be completed, because something blocks them that stays open. */
function blockedIn(todos: WorkedTodo[], changes: Change[]): Change[] {
  const after = workOut(todos, changes);
  return changes.filter(({ id, fact, value }) => {
    const todo = after.find((each) => each.id === todoOf(id));
    const step = todo?.steps.find((each) => each.id === id);
    const isOpen = (blocker: string) => {
      const other = after.find((each) => each.id === todoOf(blocker));
      return blocker === other?.id
        ? other.status !== "Done"
        : other?.steps.find((each) => each.id === blocker)?.done === false;
    };
    const blockers = step && todo ? stepBlockers(todo, step) : (todo?.blockedBy ?? []);
    return fact === "done" && value === true && blockers.some(isOpen);
  });
}

/** Reverts the action that has an entry in this to-do at this time, with everything that it changed elsewhere. */
export function reversalOf(
  { todos, categories, tags }: Pick<List, "categories" | "tags"> & { todos: WorkedTodo[] },
  about: string,
  at: string,
): Reversal {
  const main = todos.filter(({ id }) => id === about);
  const others = todos.filter(({ history }) =>
    history.some((entry) => entry.at === at && entry.because === about),
  );
  let changes: Change[] = [];
  const stays: Stay[] = [];
  const stay = ({ id, fact }: Pick<Stay, "id" | "fact">, why: Why) => stays.push({ id, fact, why });
  for (const todo of [...main, ...others]) {
    for (const part of partsAt(todo, at)) {
      const { id, fact, from } = part;
      const change = { id, fact, value: from } as Change;
      const isGone =
        (fact === "category" && !categories.includes(String(from))) ||
        (fact === "tags" && !(from as string[]).every((tag) => tags.includes(tag)));
      const why = whyKept(todo, at, part) ?? (isGone ? "gone" : undefined);
      if (why) {
        stay(part, why);
      } else if (factOf(todos, change) !== undefined && !same(factOf(todos, change), from)) {
        changes.push(change);
      }
    }
  }
  const without = (taken: Change[], why: Why) => {
    for (const change of taken) {
      stay(change, why);
    }
    changes = changes.filter((change) => !taken.includes(change));
  };
  const links = changes.filter(({ fact }) => fact === "blockedBy");
  if (
    links.length &&
    blockerProblems(workOut(todos, links)).length > blockerProblems(todos).length
  ) {
    without(links, "circle");
  }
  // One that stays open can keep the next one open.
  for (let taken = blockedIn(todos, changes); taken.length; taken = blockedIn(todos, changes)) {
    without(taken, "blocked");
  }
  return { changes, stays };
}
