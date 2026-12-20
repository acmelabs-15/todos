/**
 * What it takes to revert an action, and what of it has to stay (DEC-041). A fact
 * goes back only when nothing touched it since, so a newer change is never lost.
 */
import { isAdded } from "../../scripts/history";
import type { Change, Fact, List, Todo } from "../../scripts/list";
import { allBlockedBy } from "../../scripts/list-problems";
import { factOf, openAmong, same, stepBlockers, todoOf, workOut } from "../../scripts/todo-rules";
import type { WorkedTodo } from "../../scripts/todo-rules";
import { momentsOf } from "./moments";

/** Why a fact keeps the value that it has. */
type Why =
  /** Another action changed it since. */
  | "changed later"
  /** The History doesn't fit together there, so the old value can be wrong. */
  | "unsure"
  /** Something that is open again blocks it. */
  | "blocked"
  /** Two to-dos would block each other. */
  | "circle"
  /** The list no longer has the category or the tag, also not after this revert. */
  | "gone"
  /** The action added it, and nothing is ever deleted. */
  | "added";

export type Stay = { id: string; fact: Fact; why: Why };
type Reversal = { changes: Change[]; stays: Stay[] };

type Parts = { id: string; fact: Fact; from: unknown };

const changedAt = (todo: Todo, at: string) =>
  Object.entries(momentsOf(todo).find(({ entry }) => entry.at === at)?.entry.changed ?? {});

/** The facts of an entry that can go back. What it added stays, because nothing is ever deleted. */
function partsAt(todo: Todo, at: string): Parts[] {
  return changedAt(todo, at).flatMap(([id, facts]) =>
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
  const openOf = openAmong(after);
  return changes.filter(({ id, fact, value }) => {
    const todo = after.find((each) => each.id === todoOf(id));
    const step = todo?.steps.find((each) => each.id === id);
    const blockers = step && todo ? stepBlockers(todo, step) : (todo?.blockedBy ?? []);
    return fact === "done" && value && openOf(blockers).length > 0;
  });
}

/** The changes of blockers after which something would have to be done before itself. */
function circlesIn(todos: WorkedTodo[], changes: Change[]): Change[] {
  const links = changes.filter(({ fact }) => fact === "blockedBy");
  const after = workOut(todos, links);
  return links.filter(({ id, value }) => {
    const steps = after.find((todo) => todo.id === id)?.steps.map((step) => step.id) ?? [];
    const waiting = allBlockedBy(after, [id, ...steps]);
    return (value as string[]).some((blocker) => waiting.has(blocker));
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
  // The list itself comes first when the action was about it, so what it gets back counts here.
  const listHas = (fact: "categories" | "tags", now: string[], name: string) => {
    const back = changes.find((change) => change.id === "list" && change.fact === fact);
    return ((back?.value as string[] | undefined) ?? now).includes(name);
  };
  const stay = ({ id, fact }: Pick<Stay, "id" | "fact">, why: Why) => stays.push({ id, fact, why });
  for (const todo of [...main, ...others]) {
    for (const [id] of changedAt(todo, at).filter(([, facts]) => isAdded(facts))) {
      stay({ id, fact: id === todo.id ? "title" : "text" }, "added");
    }
    for (const part of partsAt(todo, at)) {
      const { id, fact, from } = part;
      const change = { id, fact, value: from } as Change;
      const isGone =
        (fact === "category" && !listHas("categories", categories, String(from))) ||
        (fact === "tags" &&
          id !== "list" &&
          !(from as string[]).every((tag) => listHas("tags", tags, tag)));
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
  without(circlesIn(todos, changes), "circle");
  // One that stays open can keep the next one open.
  for (let taken = blockedIn(todos, changes); taken.length; taken = blockedIn(todos, changes)) {
    without(taken, "blocked");
  }
  return { changes, stays };
}
