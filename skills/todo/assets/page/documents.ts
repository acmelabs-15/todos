/**
 * Reads the page's database. Agents and sync runs write it, so any part can be
 * missing or wrong. What comes back can always be drawn.
 */
import { fillList } from "../../scripts/fill-list";
import { ids } from "../../scripts/doc-format";
import { type Change, type HistoryDocument, type ListDocument, PRIORITIES, type Priority, type Todo } from "../../scripts/list";
import { isDate, isTimeZone } from "../../scripts/list-problems";
import type { SavedChange } from "./sync";

type Parts = Record<string, unknown>;

/** `damaged` names the to-dos that lost something on the way. They are drawn with what is left. */
export function readTodos(documents: unknown[]): { todos: Todo[]; damaged: string[] } {
  const { list, problems } = fillList({ todos: documents });
  // A to-do without steps has an empty list of them. One with no list at all has lost its steps.
  const lostSteps = new Set((documents as (Parts | null)[]).filter((parts) => !parts?.steps).map((parts) => parts?.id));
  const isWhole = (todo: Todo) => todo.title && !lostSteps.has(todo.id) && (!todo.due || isDate(todo.due));
  const damaged = new Set([...problems.map(({ id }) => id), ...list.todos.filter((todo) => !isWhole(todo)).map(({ id }) => id)]);
  return { todos: list.todos.map((todo) => ({ ...todo, due: isDate(todo.due) ? todo.due : "" })), damaged: [...damaged] };
}

export function readList(document: Parts): ListDocument {
  const { list } = fillList({ ...document, todos: [] });
  const { title, docUrl, syncTaskId, categories, tags } = list;
  const timeZone = isTimeZone(list.timeZone) ? list.timeZone : "";
  return { notice: "", title, timeZone, docUrl, syncTaskId, categories, tags, syncedAt: String(document.syncedAt ?? "") };
}

const readRows = (rows: unknown) => fillList({ history: rows }).list.history.filter((row) => isDate(row.date));

/** Puts the rows of later runs, each in a document named after its time, before the ones the page was built with. */
export const joinHistory = (built: Parts, added: { id: string; data: Parts }[]): HistoryDocument => ({
  rows: [...added.toSorted((a, b) => b.id.localeCompare(a.id)).flatMap(({ data }) => readRows(data.rows)), ...readRows(built.rows)],
  hasOlder: built.hasOlder === true,
});

/** What each fact can hold. A change with anything else is left out. */
export const FITS: Record<Change["fact"], (value: unknown) => boolean> = {
  done: (value) => typeof value === "boolean",
  started: (value) => typeof value === "boolean",
  priority: (value) => PRIORITIES.includes(value as Priority),
  suggestion: (value) => value === "",
  blockedBy: (value) => typeof value === "string" && (!value || value.split(", ").every((id) => /^T-\d{3,}(\.\d+)?$/.test(id))),
  review: (value) => typeof value === "string" && ids(value).every((id) => /^T-\d{3,}$/.test(id)),
};

export const readChanges = (documents: Parts[]): SavedChange[] =>
  documents
    .filter(({ id, fact, value }) => (fact === "done" || fact === "blockedBy" ? /^T-\d{3,}(\.\d+)?$/ : /^T-\d{3,}$/).test(String(id)) && Object.hasOwn(FITS, String(fact)) && FITS[fact as Change["fact"]](value))
    .map(({ id, fact, value, at }) => ({ id, fact, value, at: String(at) }) as SavedChange);
