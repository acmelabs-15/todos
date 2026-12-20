/**
 * Reads the page's database. Agents write it too, so any part can be missing or
 * wrong. What comes back can always be drawn.
 */
import { readListDocument, readTodoDocument } from "../../scripts/documents";
import type { Stored } from "../../scripts/documents";
import { fillList } from "../../scripts/fill-list";
import { formatOf } from "../../scripts/format";
import { isDate, isStepId, isTodoId, PRIORITIES } from "../../scripts/list";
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
  Boolean(todo.title) &&
  PRIORITIES.includes(todo.priority) &&
  todo.steps.every(({ id }) => isStepId(id)) &&
  (!todo.due || isDate(todo.due)) &&
  withTime(todo.history).length === todo.history.length;

type Read = { todo: Todo; isDamaged: boolean };

function readTodo(id: string, data: Stored["data"]): Read {
  const { list, problems } = fillList({ todos: [readTodoDocument(id, data)] });
  const [todo] = list.todos as [Todo];
  return {
    isDamaged: problems.length > 0 || !isWhole(todo),
    todo: {
      ...todo,
      priority: PRIORITIES.includes(todo.priority) ? todo.priority : "P2",
      due: isDate(todo.due) ? todo.due : "",
      steps: todo.steps.filter((step) => isStepId(step.id)),
      history: withTime(todo.history),
    },
  };
}

/**
 * `damaged` names the to-dos that lost something on the way, or that are blocked
 * by something that can never be done. They are drawn with what is left. One whose
 * ID is wrong is left out, because everything about a to-do goes by its ID.
 */
type Todos = { todos: Todo[]; damaged: string[] };

function together(read: Read[]): Todos {
  const all = read.map(({ todo }) => todo);
  const lost = read.filter(({ todo, isDamaged }) => isDamaged || !isTodoId(todo.id));
  return {
    todos: all.filter(({ id }) => isTodoId(id)),
    damaged: [
      ...new Set([
        ...lost.map(({ todo }) => todo.id),
        ...blockerProblems(all).map(({ id }) => todoOf(id)),
      ]),
    ],
  };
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
  /** Each comes with what stands in the database, for the backups. */
  about: (about: About, data: Stored["data"]) => void;
  todos: (read: Todos, stored: Stored[]) => void;
  /** The format of the list, from `meta/stamp` (DEC-066). */
  format: (format: number) => void;
  failed: (error: Error) => void;
};

/**
 * A document that didn't change comes as the same snapshot again, and stays the
 * same to-do. So one change costs one to-do, and what the page worked out from the
 * others is kept.
 */
const known = new WeakMap<Snapshot, Read>();

function readSnapshot(snapshot: Snapshot): Read {
  const read = known.get(snapshot) ?? readTodo(snapshot.id, snapshot.data());
  // The time alone can make a damaged one right: an entry that was ahead of the clock isn't any more.
  if (!read.isDamaged) {
    known.set(snapshot, read);
  }
  return read;
}

/** Reads the whole database, and again each time a part of it changes. */
export function follow(db: Database, { about, todos, format, failed }: Handlers) {
  db.doc("meta/stamp").onSnapshot(
    (snapshot) => format(formatOf(snapshot.exists ? snapshot.data() : undefined)),
    failed,
  );
  db.doc("meta/list").onSnapshot(
    (snapshot) => snapshot.exists && about(readAbout(snapshot.data()), snapshot.data()),
    failed,
  );
  db.collection("todos").onSnapshot(({ docs, metadata }) => {
    // An empty answer from the cache can mean that the real one is still on its way.
    if (docs.length || !metadata?.fromCache) {
      todos(
        together(docs.map(readSnapshot)),
        docs.map((snapshot) => ({ id: snapshot.id, data: snapshot.data() })),
      );
    }
  }, failed);
}
