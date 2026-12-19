/**
 * How a list stands in the page's database. `references/list-format.md` says the
 * same in words. Steps stand under their IDs and History under its time, because a
 * write merges what has a name and replaces a list as a whole (DEC-033).
 */
import { LIST_NOTICE } from "./agent-notice";
import type { Change, Entry, List, Todo } from "./list";
import { factOf, same, todoOf } from "./todo-rules";

export type Parts = Record<string, unknown>;

export const isParts = (value: unknown): value is Parts =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** What an `update` does in a page's database: it merges by name at every depth and replaces a list as a whole (RES-008). */
export const merge = (old: Parts, data: Parts): Parts => ({
  ...old,
  ...Object.fromEntries(
    Object.entries(data).map(([name, value]) => {
      const { [name]: before } = old;
      return [name, isParts(before) && isParts(value) ? merge(before, value) : value];
    }),
  ),
});

/** A fact with no value is left out, so that a to-do is short to read. */
export const withoutBlanks = (parts: Parts): Parts =>
  Object.fromEntries(
    Object.entries(parts).filter(
      ([, value]) =>
        value !== "" &&
        value !== false &&
        !(Array.isArray(value) && !value.length) &&
        !(isParts(value) && !Object.keys(value).length),
    ),
  );

/** Entries under their time. */
const storedEntries = (entries: Entry[]) =>
  Object.fromEntries(entries.map(({ at, ...entry }) => [at, withoutBlanks(entry)]));

/** The newest first. Two times are compared as times, because only some have milliseconds. */
export const byTime = <T extends Pick<Entry, "at">>(entries: T[]) =>
  entries
    .map((entry) => ({ entry, time: Date.parse(entry.at) || 0 }))
    .toSorted((a, b) => b.time - a.time)
    .map(({ entry }) => entry);

export function todoDocument(todo: Todo) {
  const { id: _, steps, history, ...facts } = todo;
  return withoutBlanks({
    ...facts,
    steps: Object.fromEntries(
      steps.map(({ id, text, done, order, blockedBy }) => [
        id,
        { text, done, order, ...withoutBlanks({ blockedBy }) },
      ]),
    ),
    history: storedEntries(history),
  });
}

/** What the History of a to-do without any says: it is new. Only an agent makes a list. */
export const added = (
  { id, title }: Pick<Todo, "id" | "title">,
  at: string,
  by: string,
): Entry[] => [{ at, by, changed: { [id]: { title: ["", title] } }, because: "", reverts: "" }];

/** The documents of a list, by path. A to-do with no History gets its first entry, by whoever made the list. */
export function listDocuments(
  list: List,
  { by = "Claude", at = new Date().toISOString() } = {},
): Record<string, Parts> {
  const { title, timeZone, categories, tags, todos, history } = list;
  return {
    "meta/list": {
      notice: LIST_NOTICE,
      title,
      timeZone,
      categories,
      tags,
      ...withoutBlanks({ history: storedEntries(history) }),
    },
    ...Object.fromEntries(
      todos.map((todo) => [
        `todos/${todo.id}`,
        todoDocument({
          ...todo,
          history: todo.history.length ? todo.history : added(todo, at, by),
        }),
      ]),
    ),
  };
}

/** What stands under names becomes a list again. Anything of another kind stays as it is, so that the checker can name it. */
const named = <T>(value: unknown, read: (entries: [string, unknown][]) => T) =>
  isParts(value) ? read(Object.entries(value)) : value;

const entriesIn = (value: unknown) =>
  named(value, (entries) =>
    byTime(entries.map(([at, entry]) => (isParts(entry) ? { ...entry, at } : (entry as Entry)))),
  );

const numberOf = (id: string) => Number(id.split(".")[1]) || 0;

/** A step that somebody added without its place comes last. */
const readSteps = (value: unknown) =>
  named(value, (entries) => {
    const steps = entries
      .map(([id, step]) => (isParts(step) ? { ...step, id } : step))
      .toSorted((a, b) => {
        const [first, second] = [a, b] as { id: string; order?: number }[];
        return (
          (first?.order ?? Infinity) - (second?.order ?? Infinity) ||
          numberOf(first?.id ?? "") - numberOf(second?.id ?? "")
        );
      });
    let last = 0;
    return steps.map((step) => {
      if (!isParts(step)) {
        return step;
      }
      const { order = last + 1 } = step;
      last = typeof order === "number" ? order : last;
      return { ...step, order };
    });
  });

export const readTodoDocument = (id: string, { steps, history, ...facts }: Parts): Parts => ({
  ...facts,
  id,
  steps: readSteps(steps),
  history: entriesIn(history),
});

export function readListDocument(document: Parts): Parts {
  const { notice: _, history, ...facts } = document;
  return { ...facts, history: entriesIn(history) };
}

export type Stored = { id: string; data: Parts };

/** Puts the documents of a page's database together as one list. */
export function readDocuments(documents: Stored[]): Parts {
  const about = documents.find(({ id }) => id === "list");
  return {
    ...(about && readListDocument(about.data)),
    todos: documents
      // One with a wrong ID comes along, so that the checks can name it.
      .filter(({ id }) => id !== "list")
      .toSorted((a, b) => a.id.localeCompare(b.id, "en", { numeric: true }))
      .map(({ id, data }) => readTodoDocument(id, data)),
  };
}

// Changes

/** Who acts, and which entry it takes back, when it does. `cause` is the to-do where it starts, when the first change is not about that one. */
type Act = { at: string; by: string; reverts?: string; cause?: string };

/**
 * What to write for an action: for each to-do one merge, with the new values and
 * the History entry in it. A change that changes nothing is left out. The action
 * starts at the to-do of the first change, and the entries of the others name it.
 */
export function writesFor(
  todos: Todo[],
  changes: Change[],
  { at, by, reverts = "", cause = todoOf(changes[0]?.id ?? "") }: Act,
) {
  const writes = new Map<string, Parts>();
  for (const change of changes) {
    const { id: about, fact, value } = change;
    const before = factOf(todos, change);
    if (before === undefined || same(before, value)) {
      continue;
    }
    const id = todoOf(about);
    const write = writes.get(id) ?? {};
    if (about === id) {
      write[fact] = value;
    } else {
      const steps = (write.steps ??= {}) as Record<string, Parts>;
      steps[about] = { ...steps[about], [fact]: value };
    }
    const because = id === cause ? "" : cause;
    // A to-do that starts over with a revert has nothing that it takes back.
    const hasOld = todos.some(
      (todo) =>
        todo.id === id &&
        todo.history.some(
          (each) => each.at === reverts && (id === cause || each.because === cause),
        ),
    );
    const history = (write.history ??= {
      [at]: { ...withoutBlanks({ by, because, reverts: hasOld ? reverts : "" }), changed: {} },
    }) as Record<string, Pick<Entry, "changed">>;
    const changed = history[at]?.changed ?? {};
    changed[about] = { ...changed[about], [fact]: [before, value] };
    writes.set(id, write);
  }
  return writes;
}
