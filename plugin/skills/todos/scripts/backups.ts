/**
 * The last versions of each to-do, and of the list itself. Whoever changes one saves
 * it here again, as it is after the change (DEC-057). The page carries this file too.
 */
import { isParts } from "./documents";
import type { Parts, Stored } from "./documents";

/** How many versions a backup keeps. */
export const KEPT = 3;

/** What a backup's document holds: each version in a list of one, so that a write replaces it as a whole. */
export type Backup = { versions: Record<string, [Parts]> };

/** A backup has the ID of its to-do, so only what stands in it tells the two apart. */
export const isBackup = ({ data }: Stored) => isParts(data.versions);

const timesOf = ({ history }: Parts) => (isParts(history) ? Object.keys(history) : []);
const newestOf = (document: Parts) =>
  Math.max(0, ...timesOf(document).map((at) => Date.parse(at) || 0));

/** Where a version stands. The History grows by one entry with each action, so a new one takes the place of the oldest. */
const placeOf = (document: Parts) => String(timesOf(document).length % KEPT);

/** What to merge into a backup, so that it has this version. */
export const versionOf = (document: Parts): Backup => ({
  versions: { [placeOf(document)]: [document] },
});

/** A backup with one more version. */
export const withVersion = (backup: Parts | undefined, document: Parts): Backup => ({
  versions: { ...(backup as Backup | undefined)?.versions, ...versionOf(document).versions },
});

/** The versions of a backup, the newest first. One that an agent wrote wrongly is left out. */
export const versionsIn = (data: Parts | undefined): Parts[] =>
  (isParts(data?.versions) ? Object.values(data.versions) : [])
    .flatMap((version) => (Array.isArray(version) ? (version as unknown[]).slice(0, 1) : []))
    .filter(isParts)
    .toSorted((a, b) => newestOf(b) - newestOf(a) || timesOf(b).length - timesOf(a).length);

/** Whether a backup has a document as it is now, by the actions in its History. */
export const hasVersion = (data: Parts | undefined, document: Parts) =>
  versionsIn(data).some(
    (version) => timesOf(version).toSorted().join(" ") === timesOf(document).toSorted().join(" "),
  );
