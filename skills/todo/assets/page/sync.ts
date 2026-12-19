/** When the page starts a sync run, and what it tells the person meanwhile. */
import type { Tick } from "../../scripts/list";

/** How long the page waits after the last tick, so that several go in one run. */
const QUIET_MS = 20_000;
/** How long it leaves a tick from another open page to that page. */
const OTHER_PAGE_MS = 90_000;
/** How long a run may take before the page stops waiting for it. */
const RUN_LIMIT_MS = 300_000;

/** A tick as the page saves it, with the time it was made. */
export interface SavedTick extends Tick {
  at: string;
}

export interface SyncFacts {
  ticks: SavedTick[];
  /** When the page last started a run, or blank. */
  startedAt: string;
  /** When a run last finished, or blank. */
  syncedAt: string;
  /** The last attempt to start a run failed. */
  failed: boolean;
  /** The viewer lets this page start runs, and the list has a sync task. */
  canStart: boolean;
  /** The newest tick was made on this page, not on another one that is open. */
  madeHere: boolean;
}

/** `wakeAt` is when the page acts again by itself. */
export type SyncState =
  | { name: "synced" }
  | { name: "waiting"; wakeAt: number }
  | { name: "syncing"; wakeAt: number }
  /** The ticks are safe, but only a person or the next session can move them on. */
  | { name: "stuck" };

const time = (iso: string) => (iso ? Date.parse(iso) : 0);

/** A time that is wrong, or that is still to come, counts as long ago. Otherwise its tick would look new to every run. */
const madeAt = ({ at }: SavedTick, now: number) => (time(at) <= now + 60_000 ? time(at) : 0);

export function syncState({ ticks, startedAt, syncedAt, failed, canStart, madeHere }: SyncFacts, now: number): SyncState {
  const started = time(startedAt);
  const finished = started <= time(syncedAt);
  if (!finished && now < started + RUN_LIMIT_MS) return { name: "syncing", wakeAt: started + RUN_LIMIT_MS };
  if (!ticks.length) return { name: "synced" };
  const newest = Math.max(...ticks.map((tick) => madeAt(tick, now)));
  // A run has seen every tick that is older than it. Starting another for the same tick would never end.
  if (failed || !canStart || newest <= started) return { name: "stuck" };
  return { name: "waiting", wakeAt: newest + (madeHere ? QUIET_MS : OTHER_PAGE_MS) };
}

interface Click {
  id: string;
  done: boolean;
  /** What the page's copy of the doc says about this step. */
  inDoc: boolean;
  /** A run was started after the tick that is there now, or is under way. */
  seen: boolean;
  now: number;
}

/** Whether a run may have used a tick: every run sees the ticks that are older than it. */
export const isSeen = (tick: SavedTick | undefined, startedAt: string) => Boolean(tick) && time(tick!.at) <= time(startedAt);

/**
 * The tick a click leaves behind, or nothing when it only undoes a tick that no
 * run has seen. Otherwise the undo has to be a tick too: a run may have checked
 * the step in the doc, also one that never finished.
 */
export function nextTick({ id, done, inDoc, seen, now }: Click): SavedTick | undefined {
  if (done === inDoc && !seen) return undefined;
  return { id, done, at: new Date(now).toISOString() };
}
