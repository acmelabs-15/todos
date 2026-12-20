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

/**
 * A step from one format to the next. It reads the list as it is stored, and gives
 * its writes with their backups, and no History entry. Each is safe to run twice.
 */
type Step = (database: Database) => Write[];
/** The step from each format to the one after it. This release has none. */
const STEPS: Record<number, Step> = {};

/**
 * What a list needs: `none` when it is up to date; `page` when its page is to be
 * published again; `documents` when its documents change first, and then its page;
 * `skill` when the list is newer than this skill, which then changes nothing.
 */
export type Upgrade =
  | { upgrade: "none" }
  | { upgrade: "page" | "documents"; stamp: Stamp; writes: Write[] }
  | { upgrade: "skill"; format: number; known: number };

/** What the page is built from: its own files, and the scripts that it uses. Their tests are not part of it. */
const SOURCES = [`${import.meta.dir}/../assets`, import.meta.dir];

/**
 * A fingerprint of the page that this release builds. It comes from the page's
 * sources and not from the built page, so that neither the list's title nor the
 * version of Bun changes it.
 */
export async function pageFingerprint(roots = SOURCES) {
  const hasher = new Bun.CryptoHasher("sha256");
  for (const root of roots) {
    const paths = [...new Bun.Glob("**/*").scanSync({ cwd: root, onlyFiles: true })]
      .filter((path) => !path.split("/").includes("__tests__"))
      .toSorted();
    for (const path of paths) {
      hasher
        .update(`${path}\0`)
        .update(await Bun.file(`${root}/${path}`).bytes())
        .update("\0");
    }
  }
  return hasher.digest("hex").slice(0, 16);
}

/** The stamp as stored. One with a format that can't be counts as none, so that `upgrade` writes a right one. */
function stampOf({ stamp }: Database): Stamp {
  const { format, page } = stamp?.data ?? {};
  const isRight = Number.isSafeInteger(format) && (format as number) >= 1;
  return isRight
    ? { format: format as number, page: typeof page === "string" ? page : "" }
    : { format: 1, page: "" };
}

/** The write of a new stamp, over the one that is there. */
export const stampWrite = (stamp: Stamp, stored?: SavedDocument): Write =>
  stored
    ? { op: "update", path: "meta/stamp", ifVersion: stored.version, data: stamp }
    : { op: "set", path: "meta/stamp", data: stamp };

/** What a list needs to be up to date, with the fingerprint of the page that this release builds. */
export function upgradeOf(
  database: Database,
  fingerprint: string,
  { format = FORMAT, steps = STEPS }: { format?: number; steps?: Record<number, Step> } = {},
): Upgrade {
  const stored = stampOf(database);
  if (stored.format > format) {
    return { upgrade: "skill", format: stored.format, known: format };
  }
  if (stored.format === format && stored.page === fingerprint) {
    return { upgrade: "none" };
  }
  const writes: Write[] = [];
  for (let from = stored.format; from < format; from += 1) {
    const step = steps[from];
    if (!step) {
      throw new Error(`the skill has no step from format ${from}`);
    }
    writes.push(...step(database));
  }
  const stamp = { format, page: fingerprint };
  return {
    upgrade: stored.format < format ? "documents" : "page",
    stamp,
    writes: [...writes, stampWrite(stamp, database.stamp)],
  };
}

export const isUpToDate = (database: Database, fingerprint: string) =>
  upgradeOf(database, fingerprint).upgrade === "none";
