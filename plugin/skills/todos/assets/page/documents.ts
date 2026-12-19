/**
 * Reads the page's database, and keeps its History short. Agents and sync runs write it, so any part can be
 * missing or wrong. What comes back can always be drawn.
 */

import { ids } from "../../scripts/doc-format";
import { fillList } from "../../scripts/fill-list";
import {
  HISTORY_ROWS,
  isId,
  isStepId,
  isSyncTaskId,
  isTodoId,
  PRIORITIES,
} from "../../scripts/list";
import type { Change, HistoryDocument, ListDocument, Priority, Todo } from "../../scripts/list";
import { isDate, isTimeZone } from "../../scripts/list-problems";
import type { Database } from "./claude";
import type { SavedChange } from "./sync";

type Parts = Record<string, unknown>;

/**
 * `damaged` names the to-dos that lost something on the way. They are drawn with
 * what is left. One whose ID is wrong is left out, because everything about a
 * to-do goes by its ID.
 */
export function readTodos(documents: unknown[]): { todos: Todo[]; damaged: string[] } {
  const { list, problems } = fillList({ todos: documents });
  // A to-do without steps has an empty list of them. One with no list at all has lost its steps.
  const lostSteps = new Set(
    (documents as (Parts | null)[]).filter((parts) => !parts?.steps).map((parts) => parts?.id),
  );
  const isWhole = (todo: Todo) =>
    isTodoId(todo.id) &&
    todo.title &&
    todo.steps.every(({ id }) => isStepId(id)) &&
    !lostSteps.has(todo.id) &&
    (!todo.due || isDate(todo.due));
  const damaged = new Set([
    ...problems.map(({ id }) => id),
    ...list.todos.filter((todo) => !isWhole(todo)).map(({ id }) => id),
  ]);
  const todos = list.todos
    .filter(({ id }) => isTodoId(id))
    .map((todo) => ({
      ...todo,
      due: isDate(todo.due) ? todo.due : "",
      steps: todo.steps.filter(({ id }) => isStepId(id)),
    }));
  return { todos, damaged: [...damaged] };
}

export function readList(document: Parts): ListDocument {
  const { list } = fillList({ ...document, todos: [] });
  const { title, docUrl, syncTaskId, categories, tags } = list;
  const timeZone = isTimeZone(list.timeZone) ? list.timeZone : "";
  return {
    notice: "",
    title,
    timeZone,
    docUrl,
    syncTaskId: isSyncTaskId(syncTaskId) ? syncTaskId : "",
    categories,
    tags,
    syncedAt: String(document.syncedAt ?? ""),
  };
}

const readRows = (rows: unknown) =>
  fillList({ history: rows }).list.history.filter((row) => isDate(row.date));

type Added = { id: string; data: Parts };

/**
 * Puts the rows of later runs, each in a document named after its time, before the ones in `meta/history`.
 * `taken` names the documents whose rows are already there. Their order can't tell that, because an agent writes the name and can get the time wrong.
 */
export function joinHistory(built: Parts, added: Added[]): HistoryDocument {
  const taken = new Set(Array.isArray(built.taken) ? built.taken : []);
  const later = added
    .filter(({ id }) => !taken.has(id))
    .toSorted((a, b) => b.id.localeCompare(a.id));
  const rows = [...later.flatMap(({ data }) => readRows(data.rows)), ...readRows(built.rows)];
  return {
    rows: rows.slice(0, HISTORY_ROWS),
    hasOlder: built.hasOlder === true || rows.length > HISTORY_ROWS,
  };
}

/** How many documents of later runs may wait. Each run adds one, and the page reads all of them when it opens. */
const MOST_ADDED = 20;

/** What `meta/history` is with every later row in it. */
const withAdded = (built: Parts, added: Added[]): HistoryDocument => ({
  ...joinHistory(built, added),
  taken: added.map(({ id }) => id),
});

/** The same, or nothing while there are only a few. */
export const foldHistory = (built: Parts, added: Added[]): HistoryDocument | undefined =>
  added.length > MOST_ADDED ? withAdded(built, added) : undefined;

/** Takes the rows of later runs into `meta/history`. The page does this, because a sync run would have to write every row out again. */
export async function tidyHistory(db: Database, added: Added[]) {
  if (added.length <= MOST_ADDED) {
    return;
  }
  // Read after `added`: when another page has deleted some of those already, this holds their rows.
  const snapshot = await db.doc("meta/history").get();
  if (!snapshot.exists || snapshot.metadata?.fromCache) {
    return;
  }
  await db.doc("meta/history").set(withAdded(snapshot.data(), added));
  for (const { id } of added) {
    await db.doc(`history/${id}`).delete();
  }
}

/** A viewer who may not write sees the same History, so nothing has to tell them. */
async function tryToTidy(db: Database, added: Added[]) {
  try {
    await tidyHistory(db, added);
  } catch (error) {
    console.warn("The History could not be tidied:", error);
  }
}

type Fit = {
  /** What can have the fact: only a to-do, or also a step. */
  id: (id: unknown) => boolean;
  value: (value: unknown) => boolean;
};

/** What each fact belongs to and what it can hold. A change with anything else is left out. */
export const FITS: Record<Change["fact"], Fit> = {
  done: { id: isId, value: (value) => typeof value === "boolean" },
  started: { id: isTodoId, value: (value) => typeof value === "boolean" },
  priority: { id: isTodoId, value: (value) => PRIORITIES.includes(value as Priority) },
  suggestion: { id: isTodoId, value: (value) => value === "" },
  blockedBy: {
    id: isId,
    value: (value) => typeof value === "string" && (!value || value.split(", ").every(isId)),
  },
  review: {
    id: isTodoId,
    value: (value) => typeof value === "string" && ids(value).every(isTodoId),
  },
};

function isChange({ id, fact, value }: Parts) {
  if (!Object.hasOwn(FITS, String(fact))) {
    return false;
  }
  const fits = FITS[fact as Change["fact"]];
  return fits.id(id) && fits.value(value);
}

export const readChanges = (documents: Parts[]): SavedChange[] =>
  documents
    .filter(isChange)
    .map(({ id, fact, value, at }) => ({ id, fact, value, at: String(at) }) as SavedChange);

type Handlers = {
  list: (list: ListDocument) => void;
  todos: (read: ReturnType<typeof readTodos>) => void;
  changes: (changes: SavedChange[]) => void;
  run: (run: { startedAt: string; failedAt: string }) => void;
  history: (history: HistoryDocument) => void;
  failed: (error: Error) => void;
};

/** Reads the whole database, and again each time a part of it changes. */
export function follow(db: Database, { list, todos, changes, run, history, failed }: Handlers) {
  db.doc("meta/list").onSnapshot(
    (snapshot) => snapshot.exists && list(readList(snapshot.data())),
    failed,
  );
  db.collection("todos").onSnapshot(({ docs, metadata }) => {
    // An empty answer from the cache can mean that the real one is still on its way.
    if (docs.length || !metadata?.fromCache) {
      todos(readTodos(docs.map((doc) => doc.data())));
    }
  }, failed);
  db.collection("changes").onSnapshot(
    ({ docs }) => changes(readChanges(docs.map((doc) => doc.data()))),
    failed,
  );
  db.doc("meta/sync").onSnapshot((snapshot) => {
    const { startedAt = "", failedAt = "" } = snapshot.exists ? snapshot.data() : {};
    run({ startedAt: String(startedAt), failedAt: String(failedAt) });
  }, failed);
  let built: Parts = {};
  let added: Added[] = [];
  let hasTidied = false;
  db.doc("meta/history").onSnapshot((snapshot) => {
    if (snapshot.exists) {
      built = snapshot.data();
    }
    history(joinHistory(built, added));
  }, failed);
  db.collection("history").onSnapshot(({ docs, metadata }) => {
    added = docs.map((doc) => ({ id: doc.id, data: doc.data() }));
    history(joinHistory(built, added));
    // Once for each visit, and not on a copy from the cache, which can be older than what another page wrote.
    if (hasTidied || metadata?.fromCache) {
      return;
    }
    hasTidied = true;
    void tryToTidy(db, added);
  }, failed);
}
