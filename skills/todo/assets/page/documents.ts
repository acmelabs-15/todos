/**
 * Reads the page's database. Agents and sync runs write it, so any part can be
 * missing or wrong. What comes back can always be drawn.
 */
import { fillList } from "../../scripts/fill-list";
import type { HistoryDocument, ListDocument, Todo } from "../../scripts/list";
import { isDate, isTimeZone } from "../../scripts/list-problems";
import type { SavedTick } from "./sync";

type Parts = Record<string, unknown>;

/** `damaged` names the to-dos that lost something on the way. They are drawn with what is left. */
export function readTodos(documents: unknown[]): { todos: Todo[]; damaged: string[] } {
  const { list, problems } = fillList({ todos: documents });
  const isWhole = (todo: Todo) => todo.title && todo.steps.length && (!todo.due || isDate(todo.due));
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

export const readTicks = (documents: Parts[]): SavedTick[] =>
  documents
    .filter(({ id, done }) => /^T-\d{3,}\.\d+$/.test(String(id)) && typeof done === "boolean")
    .map(({ id, done, at }) => ({ id: String(id), done: done === true, at: String(at) }));
