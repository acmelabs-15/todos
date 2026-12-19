/** When the page starts a sync run, and what it tells the person meanwhile. */
import type { Change } from "../../scripts/list";

/** How long the page waits after the last change, so that several go in one run. */
const QUIET_MS = 20_000;
/** How long it leaves a change from another open page to that page. */
const OTHER_PAGE_MS = 90_000;
/** How long a run may take before the page stops waiting for it. */
const RUN_LIMIT_MS = 300_000;

/** A change as the page saves it, with the time it was made. */
export type SavedChange = Change & { at: string };

export type SyncFacts = {
  changes: SavedChange[];
  /** When the page last started a run, or blank. */
  startedAt: string;
  /** When a run last finished, or blank. */
  syncedAt: string;
  /** When a run last said that it could not do its work, or blank. */
  failedAt: string;
  /** The last attempt to start a run failed. */
  failed: boolean;
  /** The viewer lets this page start runs, and the list has a sync task. */
  canStart: boolean;
  /** The newest change was made on this page, not on another one that is open. */
  madeHere: boolean;
};

/** `wakeAt` is when the page acts again by itself. */
export type SyncState =
  | { name: "synced" }
  | { name: "waiting"; wakeAt: number }
  | { name: "syncing"; wakeAt: number }
  /** The changes are safe, but only a person or the next session can move them on. */
  | { name: "stuck" };

const time = (iso: string) => (iso ? Date.parse(iso) : 0);

/** A time that is wrong, or that is still to come, counts as long ago. Otherwise its change would look new to every run. */
const madeAt = ({ at }: SavedChange, now: number) => (time(at) <= now + 60_000 ? time(at) : 0);

export function syncState(
  { changes, startedAt, syncedAt, failedAt, failed, canStart, madeHere }: SyncFacts,
  now: number,
): SyncState {
  const started = time(startedAt);
  const finished = started <= Math.max(time(syncedAt), time(failedAt));
  if (!finished && now < started + RUN_LIMIT_MS) {
    return { name: "syncing", wakeAt: started + RUN_LIMIT_MS };
  }
  if (!changes.length) {
    return { name: "synced" };
  }
  const newest = Math.max(...changes.map((change) => madeAt(change, now)));
  // A run has seen every change that is older than it. Starting another for the same change would never end.
  if (failed || !canStart || newest <= started) {
    return { name: "stuck" };
  }
  return { name: "waiting", wakeAt: newest + (madeHere ? QUIET_MS : OTHER_PAGE_MS) };
}

type Made = {
  change: Change;
  /** What the page's copy of the doc says about the same fact. */
  inDoc: Change["value"];
  /** A run was started after the change that is there now, or is under way. */
  seen: boolean;
  now: number;
};

/** Whether a run may have used a change: every run sees the ones that are older than it. */
export const isSeen = (change: SavedChange | undefined, startedAt: string) =>
  change !== undefined && time(change.at) <= time(startedAt);

/**
 * What to save for a change, or nothing when it only takes back one that no run
 * has seen. Otherwise the undo has to be a change too: a run may have brought the
 * first one into the doc, also one that never finished.
 */
export function nextChange({ change, inDoc, seen, now }: Made): SavedChange | undefined {
  if (change.value === inDoc && !seen) {
    return undefined;
  }
  return { ...change, at: new Date(now).toISOString() };
}
