/**
 * How a list stands in the page's database. `references/list-format.md` says the
 * same in words. Steps stand under their IDs and History under its time, because a
 * write merges what has a name and replaces a list as a whole (DEC-033).
 */
import { LIST_NOTICE } from "./agent-notice";
import type { Change, HistoryRow, Link, List, Todo } from "./list";
import { factOf, todoOf } from "./todo-rules";

type Parts = Record<string, unknown>;

const isParts = (value: unknown): value is Parts =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** A fact with no value is left out, so that a to-do is short to read. */
const withoutBlanks = (parts: Parts): Parts =>
  Object.fromEntries(
    Object.entries(parts).filter(
      ([, value]) =>
        value !== "" &&
        value !== false &&
        !(Array.isArray(value) && !value.length) &&
        !(isParts(value) && !Object.keys(value).length),
    ),
  );

type StoredRows = Record<string, Pick<HistoryRow, "id" | "change">[]>;

/** Rows under their time. Those of one moment stand together. */
function storedRows(rows: HistoryRow[]) {
  const stored: StoredRows = {};
  for (const { at, id, change } of rows) {
    (stored[at] ??= []).push({ id, change });
  }
  return stored;
}

/** The newest first. Two times are compared as times, because only some have milliseconds. */
export const byTime = (rows: HistoryRow[]) =>
  rows.toSorted((a, b) => (Date.parse(b.at) || 0) - (Date.parse(a.at) || 0));

function todoDocument(todo: Todo) {
  const { id: _, steps, history, ...facts } = todo;
  return withoutBlanks({
    ...facts,
    steps: Object.fromEntries(
      steps.map(({ id, text, done, blockedBy }, index) => [
        id,
        { text, done, order: index + 1, ...withoutBlanks({ blockedBy }) },
      ]),
    ),
    history: storedRows(history),
  });
}

/** What the rows of a to-do without any say: it is new. */
const added = (id: string, at: string): HistoryRow[] => [{ at, id, change: "Added" }];

/** The documents of a list, by path. A to-do with no History gets its first row. */
export function listDocuments(list: List, now = new Date().toISOString()): Record<string, Parts> {
  const { title, timeZone, categories, tags, todos, history } = list;
  return {
    "meta/list": {
      notice: LIST_NOTICE,
      title,
      timeZone,
      categories,
      tags,
      ...withoutBlanks({ history: storedRows(history) }),
    },
    ...Object.fromEntries(
      todos.map((todo) => [
        `todos/${todo.id}`,
        todoDocument({
          ...todo,
          history: todo.history.length ? todo.history : added(todo.id, now),
        }),
      ]),
    ),
  };
}

/** What stands under names becomes a list again. Anything of another kind stays as it is, so that the checker can name it. */
const named = <T>(value: unknown, read: (entries: [string, unknown][]) => T) =>
  isParts(value) ? read(Object.entries(value)) : value;

const rowsIn = (value: unknown) =>
  named(value, (entries) =>
    byTime(
      entries.flatMap(([at, rows]) =>
        (Array.isArray(rows) ? rows : [rows]).map((row) => ({ ...(row as HistoryRow), at })),
      ),
    ),
  );

const numberOf = (id: string) => Number(id.split(".")[1]) || 0;

const readSteps = (value: unknown) =>
  named(value, (entries) =>
    entries
      .map(([id, step]) => (isParts(step) ? { ...step, id } : step))
      .toSorted((a, b) => {
        const [first, second] = [a, b] as { id: string; order?: number }[];
        // A step that somebody added without its place comes last.
        return (
          (first?.order ?? Infinity) - (second?.order ?? Infinity) ||
          numberOf(first?.id ?? "") - numberOf(second?.id ?? "")
        );
      }),
  );

export const readTodoDocument = (id: string, { steps, history, ...facts }: Parts): Parts => ({
  ...facts,
  id,
  steps: readSteps(steps),
  history: rowsIn(history),
});

export function readListDocument(document: Parts): Parts {
  const { notice: _, history, ...facts } = document;
  return { ...facts, history: rowsIn(history) };
}

export type Stored = { id: string; data: Parts };

/** Puts the documents of a page's database together as one list. */
export function readDocuments(documents: Stored[]): Parts {
  const about = documents.find(({ id }) => id === "list");
  return {
    ...(about && readListDocument(about.data)),
    todos: documents
      .filter(({ id }) => id.startsWith("T-"))
      .toSorted((a, b) => a.id.localeCompare(b.id, "en", { numeric: true }))
      .map(({ id, data }) => readTodoDocument(id, data)),
  };
}

// Changes

const SAYS = {
  done: ["Checked", "Unchecked"],
  started: ["Started", "Not started"],
} as const;

/** The History rows in a write, newest first. */
export const rowsOf = (write: Parts) => (rowsIn(write.history) ?? []) as HistoryRow[];

/** The names of external blockers, from the JSON that a change has. */
const textsIn = (value: Change["value"]) =>
  (JSON.parse(String(value)) as Link[]).map(({ text }) => text).join(", ") || "blank";

/** What History says about a change, or nothing when a person would not call it one. */
function saysOf({ fact, value }: Change, before: Change["value"]): string {
  if (fact === "done" || fact === "started") {
    return SAYS[fact][value ? 0 : 1];
  }
  if (fact === "suggestion") {
    return "Suggestion dismissed";
  }
  if (fact === "review") {
    return "";
  }
  if (fact === "externalBlockers") {
    return `External blockers: ${textsIn(before)} → ${textsIn(value)}`;
  }
  const name = fact === "priority" ? "Priority" : "Blocked by";
  return `${name}: ${before || "blank"} → ${value || "blank"}`;
}

/** The fact as the document holds it. */
function storedFact({ fact, value }: Change): Parts {
  if (fact === "externalBlockers") {
    return { [fact]: JSON.parse(value) };
  }
  return {
    [fact]: fact === "blockedBy" || fact === "review" ? value.split(", ").filter(Boolean) : value,
  };
}

/**
 * What to write for changes: for each to-do one merge, with the new values and
 * their History rows in it. A change that changes nothing is left out.
 */
export function writesFor(todos: Todo[], changes: Change[], at: string): Map<string, Parts> {
  const writes = new Map<string, Parts>();
  for (const change of changes) {
    const before = factOf(todos, change);
    if (before === undefined || before === change.value) {
      continue;
    }
    const id = todoOf(change.id);
    const write = writes.get(id) ?? {};
    if (change.id === id) {
      Object.assign(write, storedFact(change));
    } else {
      const steps = (write.steps ??= {}) as Record<string, Parts>;
      steps[change.id] = { ...steps[change.id], ...storedFact(change) };
    }
    const says = saysOf(change, before);
    if (says) {
      const history = (write.history ??= {}) as StoredRows;
      (history[at] ??= []).push({ id: change.id, change: says });
    }
    writes.set(id, write);
  }
  return writes;
}
