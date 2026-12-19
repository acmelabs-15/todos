// A stand-in for Claude's artifact runtime. The address sets what goes wrong:
// ?load=3000 (ms until the data arrives), save=, run= (ms), fail=save|run, without=db|mcp,
// runs=25 (how many sync runs were there before)
import type { Connectors, Database } from "../../plugin/skills/todo/assets/page/claude";
import type { Change, HistoryDocument, ListDocument, Todo } from "../../plugin/skills/todo/scripts/list";

declare const previewDocuments: Record<string, object>;

const wish = new URLSearchParams(location.search);
const wait = (name: string, usual: number) => new Promise<void>((done) => setTimeout(done, Number(wish.get(name) ?? usual)));

const documents = new Map(Object.entries(previewDocuments));
for (let run = 0; run < Number(wish.get("runs")); run++) documents.set(`history/${20300601090000 + run}`, { rows: [{ date: "2030-06-01", id: "T-001", change: `Change ${run + 1}` }] });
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
    get: async () => snapshot(path),
    set: (data) => write(() => documents.set(path, structuredClone(data))),
    delete: () => write(() => documents.delete(path)),
    onSnapshot: (next) => listen(() => next(snapshot(path))),
  }),
  collection: (path) => ({
    onSnapshot: (next) =>
      listen(() => next({ docs: [...documents.keys()].filter((key) => key.startsWith(`${path}/`)).map(snapshot), metadata: { fromCache: false } })),
  }),
};

const SAYS = { done: ["Checked", "Unchecked"], started: ["Started", "Not started"] };

/** Does what a sync run does, without a doc: the page's copy, then the changes. */
function applyChanges(paths: string[]) {
  const rows: HistoryDocument["rows"] = [];
  const date = new Intl.DateTimeFormat("en-CA").format(new Date());
  const todoOf = (id: string) => read<Todo>(`todos/${id.split(".")[0]}`);
  for (const path of paths) {
    const { id, fact, value } = read<Change>(path);
    const todo = todoOf(id);
    let says = "";
    if (fact === "done") (todo.steps.find((step) => step.id === id) ?? todo).done = value;
    if (fact === "started") todo.started = value;
    if (fact === "done" || fact === "started") says = SAYS[fact][value ? 0 : 1]!;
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
    if (fact === "review" && value) {
      const [first] = value.split(", ");
      todoOf(first!).suggestion = `${todo.title} is open again. Check whether what you did here still fits.`;
      rows.unshift({ date, id: first!, change: "Suggestion added" });
    }
    if (says) rows.unshift({ date, id, change: says });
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
    const changes = [...documents.keys()].filter((path) => path.startsWith("changes/"));
    void wait("run", 1000).then(() => applyChanges(changes));
  },
};

const capabilities = { db, mcp };
window.claude = {
  use: async (name: keyof typeof capabilities) => (wish.get("without") === name ? null : capabilities[name]),
} as Window["claude"];
