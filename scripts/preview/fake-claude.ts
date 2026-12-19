// A stand-in for Claude's artifact runtime. The address sets what goes wrong:
// ?load=3000 (ms until the data arrives), save= (ms), fail=save, without=db,
// file= (ms until a file is saved), fail=file, fail=declined (the person says no to it),
// history=500 (how many more changes T-001 has).
// In the console, `claudeChanges("todos/T-001", { priority: "P0" })` does what Claude does in a chat.
import type {
  Capabilities,
  Database,
  Downloads,
  Room,
} from "../../plugin/skills/todos/assets/page/claude";
import { merge } from "../../plugin/skills/todos/scripts/documents";

type Parts = Record<string, unknown>;

declare const previewDocuments: Record<string, Parts>;
declare global {
  var claudeChanges: (path: string, data: Parts) => void;
  /** What a document holds. */
  var claudeReads: (path: string) => Parts | undefined;
  /** What the page tells Claude about the person. */
  var claudeHears: Parts;
  /** The last file that the page saved. */
  var claudeSaved: { filename: string; data: string };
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
    [at]: { by: "person", changed: { "T-001.1": { done: [!(change % 2), Boolean(change % 2)] } } },
  });
}
const listeners = new Set<() => void>();
function tell() {
  for (const listener of listeners) {
    listener();
  }
}

/** Writes of the page that are on their way. The page sees them already. */
const onTheWay = new Set<{ path: string; data: Parts }>();

function seen(path: string) {
  let data = documents.get(path) ?? {};
  for (const write of onTheWay) {
    data = write.path === path ? merge(data, write.data) : data;
  }
  return structuredClone(data);
}

const take = (path: string) => {
  const data = seen(path);
  return {
    id: path.slice(path.lastIndexOf("/") + 1),
    exists: documents.has(path),
    data: () => data,
  };
};

/** As on claude.ai, a document that didn't change comes as the same snapshot again. */
const taken = new Map<string, ReturnType<typeof take>>();

function snapshot(path: string) {
  const found = taken.get(path) ?? take(path);
  taken.set(path, found);
  return found;
}
function listen(listener: () => void) {
  const start = async () => {
    await wait("load", 0);
    listeners.add(listener);
    listener();
  };
  // Nobody waits for the data. It arrives through the listener.
  void start();
  return () => {
    listeners.delete(listener);
  };
}

window.claudeReads = (path) => documents.get(path);
window.claudeChanges = (path, data) => {
  documents.set(path, merge(documents.get(path) ?? {}, data));
  taken.delete(path);
  tell();
};

const inside = (path: string) => ({
  docs: [...documents.keys()].filter((key) => key.startsWith(`${path}/`)).map(snapshot),
  metadata: { fromCache: false },
});

const db: Database = {
  doc: (path) => ({
    async update(data) {
      const write = { path, data: structuredClone(data) as Parts };
      onTheWay.add(write);
      taken.delete(path);
      queueMicrotask(tell);
      await wait("save", 200);
      onTheWay.delete(write);
      taken.delete(path);
      if (wish.get("fail") === "save" || !documents.has(path)) {
        tell();
        throw Object.assign(new Error("refused"), { code: "invalid_argument" });
      }
      window.claudeChanges(path, write.data);
    },
    async set(data) {
      await wait("save", 200);
      documents.set(path, {});
      window.claudeChanges(path, structuredClone(data) as Parts);
    },
    onSnapshot: (next) => listen(() => next(snapshot(path))),
  }),
  collection: (path) => ({
    get: () => Promise.resolve(inside(path)),
    onSnapshot: (next) => listen(() => next(inside(path))),
  }),
};

const room: Room = {
  presence(patch) {
    window.claudeHears = { ...window.claudeHears, ...structuredClone(patch) };
    return Promise.resolve();
  },
};

const downloads: Downloads = {
  async save(file) {
    await wait("file", 600);
    const fail = wish.get("fail");
    if (fail === "file" || fail === "declined") {
      throw Object.assign(new Error("refused"), {
        code: fail === "file" ? "unavailable" : "declined",
      });
    }
    window.claudeSaved = file;
    return { status: "saved" };
  },
};

const capabilities: Capabilities = { db, room, downloads };
window.claude = {
  use: (name) => Promise.resolve(wish.get("without") === name ? null : capabilities[name]),
};
