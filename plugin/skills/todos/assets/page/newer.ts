/**
 * A list that a newer release of the skill made (DEC-066). The page still shows it,
 * but it writes nothing to it, because it can't know what a newer format means.
 */
import { FORMAT } from "../../scripts/format";
import type { Database } from "./claude";

export const isNewer = (format: number) => format > FORMAT;

const refused = () =>
  Promise.reject(
    Object.assign(new Error("a newer release of the skill made this list"), {
      code: "newer_format",
    }),
  );

/** The database, with every write refused while `isLocked` says so. Each writer of the page gets this one. */
export function guarded(db: Database, isLocked: () => boolean): Database {
  return {
    doc(path) {
      const doc = db.doc(path);
      return {
        update: (data) => (isLocked() ? refused() : doc.update(data)),
        set: (data) => (isLocked() ? refused() : doc.set(data)),
        onSnapshot: (next, failed) => doc.onSnapshot(next, failed),
      };
    },
    collection: (path) => db.collection(path),
  };
}
