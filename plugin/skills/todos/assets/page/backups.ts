/**
 * Backs up each to-do that a person changed here, once the database took the change,
 * and the ones whose backup is missing when the page opens (DEC-057). Nobody waits
 * for it. What fails here is tried again when the page opens the next time.
 */
import { hasVersion, versionOf } from "../../scripts/backups";
import type { Parts } from "../../scripts/documents";
import type { Database } from "./claude";

/** How long after the list arrived the page looks for missing backups. The person has the page first. */
export const LATER_MS = 2000;

type Held = {
  /** Everything in the database as it is now, by ID. The list itself is `list`. */
  documents: ReadonlyMap<string, Parts>;
  /** The to-dos that can't be read in full. A damaged one never takes the place of a right one. */
  damaged: string[];
};

/** The database says the same for a write that nobody can do and for one that this person may not do. */
const isWrong = (error: unknown) => (error as { code?: string }).code === "invalid_argument";

export function createBackups(held: () => Held) {
  let database: Database | undefined;
  /** Somebody who can only look at the list can't write a backup either. */
  let isRefused = false;
  /** The last write for each to-do. One follows the other. */
  const last = new Map<string, Promise<void>>();

  async function write(id: string) {
    const { documents, damaged } = held();
    const document = documents.get(id);
    if (!database || !document || isRefused || damaged.includes(id)) {
      return;
    }
    const backup = database.doc(`backups/${id}`);
    const version = versionOf(document);
    try {
      await backup.update(version).catch((error: unknown) => {
        if (!isWrong(error)) {
          throw error;
        }
        // There is none yet, or it got too large with the older versions.
        return backup.set(version);
      });
    } catch (error) {
      console.warn(`${id} was not backed up:`, error);
      // People who may change to-dos may still not write what belongs to the whole list.
      isRefused = isWrong(error) && id !== "list";
    }
  }

  /** Writes a backup of a to-do as it is when its turn comes. */
  async function save(id: string) {
    const before = last.get(id);
    const turn = (async () => {
      await before;
      await write(id);
    })();
    last.set(id, turn);
    await turn;
  }

  /** One after the other, because the database takes only so many writes at a time. */
  async function catchUp(db: Database) {
    let backups: Map<string, Parts>;
    try {
      const { docs } = await db.collection("backups").get();
      backups = new Map(docs.map((snapshot) => [snapshot.id, snapshot.data()]));
    } catch (error) {
      return console.warn("The backups could not be read:", error);
    }
    // The list itself comes last: somebody who changes to-dos may be refused there.
    const ids = [...held().documents.keys()].toSorted(
      (a, b) => Number(a === "list") - Number(b === "list"),
    );
    for (const id of ids) {
      const document = held().documents.get(id);
      if (document && !hasVersion(backups.get(id), document)) {
        // oxlint-disable-next-line no-await-in-loop -- one after the other
        await save(id);
      }
    }
  }

  return {
    save,
    /** Call it when the list has arrived. */
    connect(db: Database) {
      if (!database) {
        database = db;
        setTimeout(() => {
          void catchUp(db);
        }, LATER_MS);
      }
    },
  };
}
