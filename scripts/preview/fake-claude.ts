// A stand-in for Claude's artifact runtime. The address sets what goes wrong:
// ?load=3000 (ms until the data arrives), save= (ms), fail=save, without=db,
// history=500 (how many more changes T-001 has).
// In the console, `claudeChanges("todos/T-001", { priority: "P0" })` does what Claude does in a chat.
import type { Capabilities, Database, Room } from "../../plugin/skills/todos/assets/page/claude";

type Parts = Record<string, unknown>;

declare const previewDocuments: Record<string, Parts>;
declare global {
  var claudeChanges: (path: string, data: Parts) => void;
  /** What the page tells Claude about the person. */
  var claudeHears: Parts;
}

const wish = new URLSearchParams(location.search);
function wait(name: string, usual: number) {
  const { promise, resolve } = Promise.withResolvers();
  setTimeout(resolve, Number(wish.get(name) ?? usual));
  return promise;
}

const documents = new Map(Object.entries(previewDocuments));
for (let change = Number(wish.get("history")); change > 0; change -= 1) {
  const at = new Date(Date.UTC(2026, 11, 1) - change * 3_600_000).toISOString();
  const { "todos/T-001": todo } = previewDocuments;
  Object.assign(todo?.history ?? {}, {
    [at]: [{ id: "T-001.1", change: change % 2 ? "Checked" : "Unchecked" }],
  });
}
const listeners = new Set<() => void>();
function tell() {
  for (const listener of listeners) {
    listener();
  }
}

const isParts = (value: unknown): value is Parts =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** Merges by name at every depth and replaces a list as a whole, as the real one does (RES-008). */
const merge = (old: Parts, data: Parts): Parts => ({
  ...old,
  ...Object.fromEntries(
    Object.entries(data).map(([name, value]) => {
      const { [name]: before } = old;
      return [name, isParts(before) && isParts(value) ? merge(before, value) : value];
    }),
  ),
});

/** Writes of the page that are on their way. The page sees them already. */
const onTheWay = new Set<{ path: string; data: Parts }>();

function seen(path: string) {
  let data = documents.get(path) ?? {};
  for (const write of onTheWay) {
    data = write.path === path ? merge(data, write.data) : data;
  }
  return structuredClone(data);
}

const snapshot = (path: string) => ({
  id: path.slice(path.lastIndexOf("/") + 1),
  exists: documents.has(path),
  data: () => seen(path),
});
function listen(listener: () => void) {
  const start = async () => {
    await wait("load", 0);
    listeners.add(listener);
    listener();
  };
  // Nobody waits for the data. It arrives through the listener.
  start();
  return () => {
    listeners.delete(listener);
  };
}

window.claudeChanges = (path, data) => {
  documents.set(path, merge(documents.get(path) ?? {}, data));
  tell();
};

const db: Database = {
  doc: (path) => ({
    async update(data) {
      const write = { path, data: structuredClone(data) as Parts };
      onTheWay.add(write);
      queueMicrotask(tell);
      await wait("save", 200);
      onTheWay.delete(write);
      if (wish.get("fail") === "save" || !documents.has(path)) {
        tell();
        throw new Error("refused");
      }
      window.claudeChanges(path, write.data);
    },
    onSnapshot: (next) => listen(() => next(snapshot(path))),
  }),
  collection: (path) => ({
    onSnapshot: (next) =>
      listen(() =>
        next({
          docs: [...documents.keys()].filter((key) => key.startsWith(`${path}/`)).map(snapshot),
          metadata: { fromCache: false },
        }),
      ),
  }),
};

const room: Room = {
  presence(patch) {
    window.claudeHears = { ...window.claudeHears, ...structuredClone(patch) };
    return Promise.resolve();
  },
};

const capabilities: Capabilities = { db, room };
window.claude = {
  use: (name) => Promise.resolve(wish.get("without") === name ? null : capabilities[name]),
};
