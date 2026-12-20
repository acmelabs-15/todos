/**
 * Brings a list that an older release of the skill made up to date, before anything
 * else changes it (DEC-066). `meta/stamp` holds the format of its documents and a
 * fingerprint of its page. A list without one has format 1 and an older page.
 */
import type { Write } from "./change-list";
import type { Database, SavedDocument } from "./saved";

/** The format of the documents that this release writes and reads. */
export const FORMAT = 1;

export type Stamp = { format: number; page: string };

/** A step from one format to the next: its writes, with their backups, and no History entry. Each is safe to run twice. */
type Step = (documents: SavedDocument[]) => Write[];
/** The step from each format to the one after it. This release has none. */
const STEPS: Record<number, Step> = {};

export type Upgrade =
  | { upgrade: "none" }
  | { upgrade: "page" | "documents"; stamp: Stamp; writes: Write[] }
  | { upgrade: "skill"; format: number; known: number };

/** A fingerprint of a built page. Two pages with the same one are the same. */
export const fingerprint = (html: string) =>
  new Bun.CryptoHasher("sha256").update(html).digest("hex").slice(0, 16);

function stampOf({ stamp }: Database): Stamp {
  const { format, page } = stamp?.data ?? {};
  return {
    format: typeof format === "number" ? format : 1,
    page: typeof page === "string" ? page : "",
  };
}

const writeStamp = ({ stamp }: Database, data: Stamp): Write =>
  stamp
    ? { op: "update", path: "meta/stamp", ifVersion: stamp.version, data }
    : { op: "set", path: "meta/stamp", data };

/** What a list needs to be up to date, with the page that this release builds for it. */
export function upgradeOf(
  database: Database,
  page: string,
  { format = FORMAT, steps = STEPS }: { format?: number; steps?: Record<number, Step> } = {},
): Upgrade {
  const stored = stampOf(database);
  if (stored.format > format) {
    return { upgrade: "skill", format: stored.format, known: format };
  }
  if (stored.format === format && stored.page === page && database.stamp) {
    return { upgrade: "none" };
  }
  const writes: Write[] = [];
  for (let from = stored.format; from < format; from += 1) {
    const step = steps[from];
    if (!step) {
      throw new Error(`the skill has no step from format ${from}`);
    }
    writes.push(...step(database.documents));
  }
  const stamp = { format, page };
  return {
    upgrade: stored.format < format ? "documents" : "page",
    stamp,
    writes: [...writes, writeStamp(database, stamp)],
  };
}

export const isUpToDate = (database: Database, page: string) =>
  upgradeOf(database, page).upgrade === "none";
