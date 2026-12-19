// A stand-in for Claude's artifact runtime. The address sets what goes wrong:
// ?load=3000 (ms until the data arrives), save=, run= (ms), fail=save|run, without=db|mcp
import type { Connectors, Database } from "../../skills/todo/assets/page/claude";
import type { HistoryDocument, ListDocument, Tick, Todo } from "../../skills/todo/scripts/list";

declare const previewDocuments: Record<string, object>;

const wish = new URLSearchParams(location.search);
const wait = (name: string, usual: number) => new Promise<void>((done) => setTimeout(done, Number(wish.get(name) ?? usual)));

const documents = new Map(Object.entries(previewDocuments));
const read = <T>(path: string) => documents.get(path) as T;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((listener) => listener());

const snapshot = (path: string) => ({
  id: path.split("/").at(-1)!,
  exists: documents.has(path),
  data: () => structuredClone(read<Record<string, unknown>>(path)),
});
function listen(listener: () => void) {
  void wait("load", 0).then(() => {
    listeners.add(listener);
    listener();
  });
  return () => void listeners.delete(listener);
}
async function write(change: () => void) {
  await wait("save", 50);
  if (wish.get("fail") === "save") throw new Error("refused");
  change();
  tell();
}

const db: Database = {
  doc: (path) => ({
    set: (data) => write(() => documents.set(path, structuredClone(data))),
    delete: () => write(() => documents.delete(path)),
    onSnapshot: (next) => listen(() => next(snapshot(path))),
  }),
  collection: (path) => ({
    onSnapshot: (next) =>
      listen(() => next({ docs: [...documents.keys()].filter((key) => key.startsWith(`${path}/`)).map(snapshot), metadata: { fromCache: false } })),
  }),
};

/** Does what a sync run does, without a doc: the page's copy, then the ticks. */
function applyTicks(paths: string[]) {
  const rows: HistoryDocument["rows"] = [];
  for (const path of paths) {
    const { id, done } = read<Tick>(path);
    read<Todo>(`todos/${id.split(".")[0]}`).steps.find((step) => step.id === id)!.done = done;
    const date = new Intl.DateTimeFormat("en-CA").format(new Date());
    rows.unshift({ date, id, change: done ? "Checked" : "Unchecked" });
    documents.delete(path);
  }
  documents.set(`history/${new Date().toISOString().replace(/\D/g, "").slice(0, 14)}`, { rows });
  read<ListDocument>("meta/list").syncedAt = new Date().toISOString();
  tell();
}

const mcp: Connectors = {
  async callTool() {
    await wait("start", 50);
    if (wish.get("fail") === "run") throw new Error("not allowed");
    const ticks = [...documents.keys()].filter((path) => path.startsWith("ticks/"));
    void wait("run", 1000).then(() => applyTicks(ticks));
  },
};

const capabilities = { db, mcp };
window.claude = {
  use: async (name: keyof typeof capabilities) => (wish.get("without") === name ? null : capabilities[name]),
} as Window["claude"];
