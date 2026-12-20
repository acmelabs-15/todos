/**
 * A list that a newer release of the skill made (DEC-066). The page still shows it,
 * but it writes nothing to it, because it can't know what a newer format means.
 * Until the page has read the format, it writes nothing either.
 */
import { FORMAT } from "../../scripts/format";
import type { Database } from "./claude";

/** `format` is undefined until the page has read the stamp. */
export const isNewer = (format?: number) => format !== undefined && format > FORMAT;

export const canWrite = (format?: number) => format !== undefined && !isNewer(format);

const refuseWrite = () =>
  Promise.reject(new Error("a newer release of the skill made this list, or its format is unread"));

/** The database, with every write refused while `isWritable` says no. Each writer of the page gets this one. */
export function guarded(db: Database, isWritable: () => boolean): Database {
  return {
    doc(path) {
      const doc = db.doc(path);
      return {
        update: (data) => (isWritable() ? doc.update(data) : refuseWrite()),
        set: (data) => (isWritable() ? doc.set(data) : refuseWrite()),
        onSnapshot: (next, failed) => doc.onSnapshot(next, failed),
      };
    },
    collection: (path) => db.collection(path),
  };
}
