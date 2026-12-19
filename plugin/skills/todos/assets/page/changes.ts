import { writesFor } from "../../scripts/documents";
/** Saves what a person changes. Each change goes into its to-do in one write, with its History row (DEC-033). */
import type { Change, Todo } from "../../scripts/list";
import { keyOf, todoOf } from "../../scripts/todo-rules";
import type { Database } from "./claude";

/** How long a write may take before the page says that it is not saved yet. A lost connection can keep it waiting for minutes. */
export const SLOW_MS = 10_000;

/** `changed` runs after everything that changes what this says. */
export function createChanges(changed: () => void) {
  let database: Database | undefined;
  /** The ones on their way to the database, by `keyOf`. The page shows them as made. */
  const unsaved = new Map<string, Change>();
  /** The last write of each to-do. They go one after another, so that the last click wins. */
  const writing = new Map<string, Promise<void>>();
  let hasFailed = false;
  let isSlow = false;

  /** It always settles, also when the write fails. */
  async function send(db: Database, id: string, data: object, before: Promise<void> | undefined) {
    await before;
    const slow = setTimeout(() => {
      isSlow = true;
      changed();
    }, SLOW_MS);
    try {
      await db.doc(`todos/${id}`).update(data);
    } catch (error) {
      console.warn(`A change to ${id} was not saved:`, error);
      hasFailed = true;
    }
    clearTimeout(slow);
    isSlow = false;
  }

  /** Once they are saved, the to-do itself says what they say. When they are not, it still says what it did before. */
  async function settle(sent: Promise<void>, changes: Change[]) {
    await sent;
    for (const change of changes) {
      // A newer change of the same fact is still on its way.
      if (unsaved.get(keyOf(change)) === change) {
        unsaved.delete(keyOf(change));
      }
    }
    changed();
  }

  return {
    waiting: () => [...unsaved.values()],
    /** What is being saved now, as names from `keyOf`. */
    get saving(): ReadonlySet<string> {
      return new Set(unsaved.keys());
    },
    get hasFailed() {
      return hasFailed;
    },
    get isSlow() {
      return isSlow;
    },
    connect(found: Database) {
      database = found;
    },
    /** `todos` are the to-dos as the page shows them now, so that History has the right old value. */
    save(changes: Change[], todos: Todo[]) {
      if (!database) {
        return changed();
      }
      hasFailed = false;
      for (const [id, data] of writesFor(todos, changes, new Date().toISOString())) {
        const own = changes.filter((change) => todoOf(change.id) === id);
        for (const change of own) {
          unsaved.set(keyOf(change), change);
        }
        const sent = send(database, id, data, writing.get(id));
        writing.set(id, sent);
        void settle(sent, own);
      }
      changed();
    },
  };
}
