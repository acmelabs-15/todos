/**
 * Reads the page's database. Agents write it too, so any part can be missing or
 * wrong. What comes back can always be drawn.
 */
import { readListDocument, readTodoDocument } from "../../scripts/documents";
import type { Stored } from "../../scripts/documents";
import { fillList } from "../../scripts/fill-list";
import { isDate, isStepId, isTodoId } from "../../scripts/list";
import type { Entry, List, Todo } from "../../scripts/list";
import { blockerProblems, isAhead, isTime, isTimeZone } from "../../scripts/list-problems";
import { todoOf } from "../../scripts/todo-rules";
import type { Database, Snapshot } from "./claude";

/** What the page knows about the list itself. */
export type About = Omit<List, "todos">;

/** An entry far ahead of the clock would stand before everything that really comes after it. */
const withTime = (history: Entry[]) =>
  history.filter(({ at }) => isTime(at) && !isAhead(at, Date.now()));

const isWhole = (todo: Todo) =>
  isTodoId(todo.id) &&
  todo.title &&
  todo.steps.every(({ id }) => isStepId(id)) &&
  (!todo.due || isDate(todo.due)) &&
  withTime(todo.history).length === todo.history.length;

/**
 * `damaged` names the to-dos that lost something on the way, or that are
 * blocked by something that can never be done. They are drawn with what is left. One whose ID is wrong is left out, because everything about a
 * to-do goes by its ID.
 */
export function readTodos(documents: Stored[]): { todos: Todo[]; damaged: string[] } {
  const { list, problems } = fillList({
    todos: documents.map(({ id, data }) => readTodoDocument(id, data)),
  });
  const damaged = new Set([
    ...[...problems, ...blockerProblems(list.todos)].map(({ id }) => todoOf(id)),
    ...list.todos.filter((todo) => !isWhole(todo)).map(({ id }) => id),
  ]);
  const todos = list.todos
    .filter(({ id }) => isTodoId(id))
    .map((todo) => ({
      ...todo,
      due: isDate(todo.due) ? todo.due : "",
      steps: todo.steps.filter(({ id }) => isStepId(id)),
      history: withTime(todo.history),
    }));
  return { todos, damaged: [...damaged] };
}

export function readAbout(data: Stored["data"]): About {
  const { todos: _, ...about } = fillList(readListDocument(data)).list;
  return {
    ...about,
    timeZone: isTimeZone(about.timeZone) ? about.timeZone : "",
    history: withTime(about.history),
  };
}

type Handlers = {
  about: (about: About) => void;
  todos: (read: ReturnType<typeof readTodos>) => void;
  failed: (error: Error) => void;
};

const stored = (snapshot: Snapshot): Stored => ({ id: snapshot.id, data: snapshot.data() });

/** Reads the whole database, and again each time a part of it changes. */
export function follow(db: Database, { about, todos, failed }: Handlers) {
  db.doc("meta/list").onSnapshot(
    (snapshot) => snapshot.exists && about(readAbout(snapshot.data())),
    failed,
  );
  db.collection("todos").onSnapshot(({ docs, metadata }) => {
    // An empty answer from the cache can mean that the real one is still on its way.
    if (docs.length || !metadata?.fromCache) {
      todos(readTodos(docs.map(stored)));
    }
  }, failed);
}
