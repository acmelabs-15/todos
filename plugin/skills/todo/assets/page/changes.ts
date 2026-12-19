/**
 * The changes that a person made and that the doc does not have yet. This saves
 * them in the page's database, and starts the sync runs that bring them in.
 */
import type { Change, ListDocument, Todo } from "../../scripts/list";
import { factOf, keyOf } from "../../scripts/todo-rules";
import { type Connectors, type Database, findConnectors } from "./claude";
import { isSeen, nextChange, type SavedChange, type SyncState, syncState } from "./sync";

type List = Pick<ListDocument, "syncTaskId" | "syncedAt">;

/** `changed` runs after everything that changes what this says. */
export function createChanges(changed: () => void, now = () => Date.now()) {
  let database: Database | undefined;
  /** Undefined until the viewer answers, and null when this page may not start a run. */
  let connectors: Connectors | null | undefined;

  /** The ones in the database, by `keyOf`. */
  let kept = new Map<string, SavedChange>();
  /** The ones on their way to the database. `undefined` takes one away. */
  const unsaved = new Map<string, SavedChange | undefined>();
  /** Writes for one fact go one after another, so that the last click wins. */
  const writing = new Map<string, Promise<void>>();
  const saving = new Set<string>();
  let saveFailed = false;

  /** What the database says about the last run. */
  let run = { startedAt: "", failedAt: "" };
  let isStarting = false;
  let startFailed = false;
  /** When the last change was made on this page. */
  let madeAt = "";

  const waiting = (): SavedChange[] =>
    [...new Map<string, SavedChange | undefined>([...kept, ...unsaved]).values()].filter((change) => change !== undefined);

  function state(list: List | undefined): SyncState {
    const changes = waiting();
    return syncState(
      {
        ...run,
        changes,
        madeHere: changes.every((change) => change.at <= madeAt),
        syncedAt: list?.syncedAt ?? "",
        failed: startFailed,
        canStart: connectors !== null && Boolean(list?.syncTaskId),
      },
      now(),
    );
  }

  function write(key: string, change: SavedChange | undefined) {
    unsaved.set(key, change);
    saving.add(key);
    const document = database!.doc(`changes/${key}`);
    const settled = (writing.get(key) ?? Promise.resolve())
      .then(() => (change ? document.set(change) : document.delete()))
      .then(() => {
        if (change) kept.set(key, change);
        else kept.delete(key);
      })
      .catch(() => {
        saveFailed = true;
      })
      .then(() => {
        if (writing.get(key) !== settled) return;
        writing.delete(key);
        unsaved.delete(key);
        saving.delete(key);
        changed();
      });
    writing.set(key, settled);
  }

  return {
    waiting,
    state,
    saving: saving as ReadonlySet<string>,
    get saveFailed() {
      return saveFailed;
    },
    get isStarting() {
      return isStarting;
    },
    /** The person changed something since this page opened. */
    get madeAny() {
      return Boolean(madeAt);
    },
    save(changes: Change[], { todos, list }: { todos: Todo[]; list: List | undefined }) {
      if (!database) return changed();
      const isSyncing = state(list).name === "syncing";
      startFailed = false;
      saveFailed = false;
      for (const change of changes) {
        const inDoc = factOf(todos, change);
        if (inDoc === undefined) continue;
        const key = keyOf(change);
        const last = waiting().find((each) => keyOf(each) === key);
        const next = nextChange({ change, inDoc, seen: isSyncing || isSeen(last, run.startedAt), now: now() });
        if (next) madeAt = next.at;
        write(key, next);
      }
      changed();
    },
    /** Starts the list's sync task, which brings the changes into the doc. */
    async startRun(list: List | undefined) {
      if (isStarting || saving.size || !database || !list?.syncTaskId || !waiting().length) return;
      isStarting = true;
      startFailed = false;
      changed();
      const before = run;
      const startedAt = new Date(now()).toISOString();
      try {
        connectors ??= await findConnectors();
        if (!connectors) throw new Error("this viewer can't start a sync run");
        await connectors.callTool("Claude Code Remote", "fire_trigger", { trigger_id: list.syncTaskId });
        run = { ...run, startedAt };
        await database.doc("meta/sync").set({ startedAt });
      } catch (error) {
        console.warn("The sync run did not start:", error);
        run = before;
        startFailed = true;
      }
      isStarting = false;
      changed();
    },

    async connect(found: Database) {
      database = found;
      connectors = await findConnectors();
      changed();
    },
    // What the database says
    hearChanges(changes: SavedChange[]) {
      kept = new Map(changes.map((change) => [keyOf(change), change]));
      changed();
    },
    hearRun(heard: typeof run) {
      run = heard;
      changed();
    },
  };
}
