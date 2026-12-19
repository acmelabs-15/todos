/** When the page starts a sync run, and what it tells the person meanwhile. */
import type { Tick } from "../../scripts/list";

/** How long the page waits after the last tick, so that several go in one run. */
const QUIET_MS = 20_000;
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
}

export type SyncState =
  | { name: "synced" }
  | { name: "waiting"; startAt: number }
  | { name: "syncing"; checkAgainAt: number }
  /** The ticks are safe, but only a person or the next session can move them on. */
  | { name: "stuck" };

const time = (iso: string) => (iso ? Date.parse(iso) : 0);

export function syncState({ ticks, startedAt, syncedAt, failed, canStart }: SyncFacts, now: number): SyncState {
  const started = time(startedAt);
  const finished = started <= time(syncedAt);
  if (!finished && now < started + RUN_LIMIT_MS) return { name: "syncing", checkAgainAt: started + RUN_LIMIT_MS };
  if (!ticks.length) return { name: "synced" };
  const newest = Math.max(...ticks.map((tick) => time(tick.at)));
  // A run has seen every tick that is older than it. Starting another for the same tick would never end.
  if (failed || !canStart || newest <= started) return { name: "stuck" };
  return { name: "waiting", startAt: newest + QUIET_MS };
}

interface Click {
  id: string;
  done: boolean;
  /** What the page's copy of the doc says about this step. */
  inDoc: boolean;
  running: boolean;
  now: number;
}

/**
 * The tick a click leaves behind, or nothing when it only undoes a tick that no
 * run has seen. During a run the undo has to be a tick too: the run may have
 * checked the step in the doc already.
 */
export function nextTick({ id, done, inDoc, running, now }: Click): SavedTick | undefined {
  if (done === inDoc && !running) return undefined;
  return { id, done, at: new Date(now).toISOString() };
}
