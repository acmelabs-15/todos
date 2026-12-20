/**
 * Writes what a person changes into the database, and nowhere else. The page shows
 * what the database says, so a change shows because it is there (DEC-035). The
 * database answers at once with the new value, and takes it back when it is refused.
 */
import { writesFor } from "../../scripts/documents";
import { PERSON } from "../../scripts/list";
import type { Change, Todo } from "../../scripts/list";
import { keyOf, todoOf } from "../../scripts/todo-rules";
import type { Database } from "./claude";

/** How long a write may take before the page says that it is not saved yet. A lost connection can keep it waiting for minutes. */
export const SLOW_MS = 10_000;

/**
 * The time for an action: now, or just after the newest entry of the to-dos that it
 * changes. Claude can write a time that is ahead of this clock, and an action has to
 * stand after the one that it follows.
 */
function timeFor(changes: Change[], todos: Todo[]) {
  const ids = new Set(changes.map(({ id }) => todoOf(id)));
  const newest = todos
    .filter(({ id }) => ids.has(id))
    .map(({ history: [entry] }) => Date.parse(entry?.at ?? "") + 1 || 0);
  return new Date(Math.max(Date.now(), ...newest)).toISOString();
}

/** `changed` is called when something about the saving is new, and `wasSaved` with each to-do whose change the database took. */
export function createChanges(changed: () => void, wasSaved: (id: string) => void) {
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

  /** Answers whether the database took it. */
  async function send(db: Database, id: string, data: Record<string, unknown>, changes: Change[]) {
    let isSaved = true;
    let isSlow = false;
    const timer = setTimeout(() => {
      isSlow = true;
      slow += 1;
      changed();
    }, SLOW_MS);
    count(changes, 1);
    try {
      await db.doc(`todos/${id}`).update(data);
      wasSaved(id);
    } catch (error) {
      console.warn(`A change to ${id} was not saved:`, error);
      hasFailed = true;
      isSaved = false;
    }
    clearTimeout(timer);
    slow -= isSlow ? 1 : 0;
    count(changes, -1);
    changed();
    return isSaved;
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
    /**
     * One write for each to-do. `todos` are the to-dos as they are now, so that History
     * has the right old value. It says at which time the action stands there, and later
     * whether the database took all of it.
     */
    save(changes: Change[], todos: Todo[], reverts?: string) {
      const at = timeFor(changes, todos);
      const writes = writesFor(todos, changes, { at, by: PERSON, reverts });
      const db = database;
      if (!db || !writes.size) {
        changed();
        return { at, saved: Promise.resolve(false) };
      }
      hasFailed = false;
      const answers = [...writes].map(([id, data]) =>
        send(
          db,
          id,
          data,
          changes.filter((change) => todoOf(change.id) === id),
        ),
      );
      const saved = async () => {
        const taken = await Promise.all(answers);
        return taken.every(Boolean);
      };
      return { at, saved: saved() };
    },
  };
}
