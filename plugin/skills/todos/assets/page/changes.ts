/**
 * Writes what a person changes into the database, and nowhere else. The page shows
 * what the database says, so a change shows because it is there (DEC-035). The
 * database answers at once with the new value, and takes it back when it is refused.
 */
import { rowsOf, writesFor } from "../../scripts/documents";
import type { Change, HistoryRow, Todo } from "../../scripts/list";
import { keyOf, todoOf } from "../../scripts/todo-rules";
import type { Database } from "./claude";

/** How long a write may take before the page says that it is not saved yet. A lost connection can keep it waiting for minutes. */
export const SLOW_MS = 10_000;

type Events = {
  /** Something about the saving is new. */
  changed: () => void;
  /** The database has these changes now. */
  saved: (rows: HistoryRow[]) => void;
};

export function createChanges({ changed, saved }: Events) {
  let database: Database | undefined;
  /** How many writes are on their way for each fact, by `keyOf`. */
  const onTheWay = new Map<string, number>();
  let hasFailed = false;
  let slow = 0;

  const count = (changes: Change[], by: 1 | -1) => {
    for (const key of changes.map(keyOf)) {
      const left = (onTheWay.get(key) ?? 0) + by;
      if (left) {
        onTheWay.set(key, left);
      } else {
        onTheWay.delete(key);
      }
    }
  };

  async function send(db: Database, id: string, data: Record<string, unknown>, changes: Change[]) {
    let isSlow = false;
    const timer = setTimeout(() => {
      isSlow = true;
      slow += 1;
      changed();
    }, SLOW_MS);
    count(changes, 1);
    try {
      await db.doc(`todos/${id}`).update(data);
      saved(rowsOf(data));
    } catch (error) {
      console.warn(`A change to ${id} was not saved:`, error);
      hasFailed = true;
    }
    clearTimeout(timer);
    slow -= isSlow ? 1 : 0;
    count(changes, -1);
    changed();
  }

  return {
    /** What is being saved now, as names from `keyOf`. */
    get saving(): ReadonlySet<string> {
      return new Set(onTheWay.keys());
    },
    get hasFailed() {
      return hasFailed;
    },
    get isSlow() {
      return slow > 0;
    },
    connect(found: Database) {
      database = found;
    },
    /** One write for each to-do. `todos` are the to-dos as they are now, so that History has the right old value. */
    save(changes: Change[], todos: Todo[]) {
      const writes = writesFor(todos, changes, new Date().toISOString());
      if (!database || !writes.size) {
        return changed();
      }
      hasFailed = false;
      for (const [id, data] of writes) {
        void send(
          database,
          id,
          data,
          changes.filter((change) => todoOf(change.id) === id),
        );
      }
    },
  };
}
