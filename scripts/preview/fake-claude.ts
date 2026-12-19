// A stand-in for Claude's artifact runtime. The address sets what goes wrong:
// ?load=3000 (ms until the data arrives), save=, run= (ms), fail=save|run, without=db|mcp,
// runs=25 (how many sync runs were there before)
import type { Connectors, Database } from "../../plugin/skills/todos/assets/page/claude";
import type {
  Change,
  HistoryDocument,
  ListDocument,
  Todo,
} from "../../plugin/skills/todos/scripts/list";

declare const previewDocuments: Record<string, object>;

const wish = new URLSearchParams(location.search);
function wait(name: string, usual: number) {
  const { promise, resolve } = Promise.withResolvers();
  setTimeout(resolve, Number(wish.get(name) ?? usual));
  return promise;
}

const documents = new Map(Object.entries(previewDocuments));
for (let run = 0; run < Number(wish.get("runs")); run += 1) {
  documents.set(`history/${20_300_601_090_000 + run}`, {
    rows: [{ date: "2030-06-01", id: "T-001", change: `Change ${run + 1}` }],
  });
}
const read = <T>(path: string) => documents.get(path) as T;
const listeners = new Set<() => void>();
function tell() {
  for (const listener of listeners) {
    listener();
  }
}

const snapshot = (path: string) => ({
  id: path.slice(path.lastIndexOf("/") + 1),
  exists: documents.has(path),
  data: () => structuredClone(read<Record<string, unknown>>(path)),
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
async function write(change: () => void) {
  await wait("save", 50);
  if (wish.get("fail") === "save") {
    throw new Error("refused");
  }
  change();
  tell();
}

const db: Database = {
  doc: (path) => ({
    get: () => Promise.resolve(snapshot(path)),
    set: (data) => write(() => documents.set(path, structuredClone(data))),
    delete: () => write(() => documents.delete(path)),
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

const SAYS = { done: ["Checked", "Unchecked"], started: ["Started", "Not started"] } as const;

/** Does what a sync run does, without a doc: the page's copy, then the changes. */
function applyChanges(paths: string[]) {
  const rows: HistoryDocument["rows"] = [];
  const date = new Intl.DateTimeFormat("en-CA").format(new Date());
  const todoOf = (id: string) => read<Todo>(`todos/${id.split(".")[0]}`);
  for (const path of paths) {
    const { id, fact, value } = read<Change>(path);
    const todo = todoOf(id);
    let says = "";
    if (fact === "done") {
      (todo.steps.find((step) => step.id === id) ?? todo).done = value;
    }
    if (fact === "started") {
      todo.started = value;
    }
    if (fact === "done" || fact === "started") {
      says = SAYS[fact][value ? 0 : 1];
    }
    if (fact === "priority") {
      says = `Priority: ${todo.priority} → ${value}`;
      todo.priority = value;
    }
    if (fact === "blockedBy") {
      const item = todo.steps.find((step) => step.id === id) ?? todo;
      says = `Blocked by: ${item.blockedBy.join(", ") || "blank"} → ${value || "blank"}`;
      item.blockedBy = value.split(", ").filter(Boolean);
    }
    if (fact === "suggestion") {
      says = "Suggestion dismissed";
      todo.suggestion = "";
    }
    const [first] = fact === "review" ? value.split(", ") : [];
    if (first) {
      todoOf(first).suggestion =
        `${todo.title} is open again. Check whether what you did here still fits.`;
      rows.unshift({ date, id: first, change: "Suggestion added" });
    }
    if (says) {
      rows.unshift({ date, id, change: says });
    }
    documents.delete(path);
  }
  documents.set(`history/${new Date().toISOString().replaceAll(/\D/gu, "").slice(0, 14)}`, {
    rows,
  });
  read<ListDocument>("meta/list").syncedAt = new Date().toISOString();
  tell();
}

const mcp: Connectors = {
  async callTool() {
    await wait("start", 50);
    if (wish.get("fail") === "run") {
      throw new Error("not allowed");
    }
    const changes = [...documents.keys()].filter((path) => path.startsWith("changes/"));
    const run = async () => {
      await wait("run", 1000);
      applyChanges(changes);
    };
    // The call is over once the run has started, as with Claude.
    run();
  },
};

const capabilities = { db, mcp };
window.claude = {
  use: (name: keyof typeof capabilities) =>
    Promise.resolve(wish.get("without") === name ? null : capabilities[name]),
} as typeof window.claude;
