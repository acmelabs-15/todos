// A stand-in for Claude's artifact runtime. The query string sets what goes wrong:
// ?load=3000 (ms until the data arrives), save=, run= (ms), fail=save|run, without=db|mcp
{
  const wish = new URLSearchParams(location.search);
  const wait = (name, usual) => new Promise((done) => setTimeout(done, Number(wish.get(name) ?? usual)));
  const documents = new Map(Object.entries(window.__documents));
  const listeners = new Set();
  const tell = () => listeners.forEach((listener) => listener());
  const snapshot = (path) => ({ id: path.split("/").at(-1), exists: documents.has(path), data: () => structuredClone(documents.get(path)) });
  const listen = (listener) => (wait("load", 0).then(() => (listeners.add(listener), listener())), () => listeners.delete(listener));
  const write = async (change) => {
    await wait("save", 50);
    if (wish.get("fail") === "save") throw new Error("refused");
    change();
    tell();
  };
  const db = {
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
  window.__runs = [];
  const mcp = {
    async callTool(server, tool, input) {
      await wait("start", 50);
      if (wish.get("fail") === "run") throw new Error("not allowed");
      window.__runs.push({ server, tool, input });
      // What a sync run does: the doc, then the page's copy, then the ticks.
      const ticks = [...documents].filter(([path]) => path.startsWith("ticks/"));
      wait("run", 1000).then(() => {
        for (const [path, { id, done }] of ticks) {
          const todo = documents.get(`todos/${id.split(".")[0]}`);
          todo.steps.find((step) => step.id === id).done = done;
          documents.get("meta/history").rows.unshift({ date: "2026-12-18", id, change: done ? "Checked" : "Unchecked" });
          if (documents.get(path)?.done === done) documents.delete(path);
        }
        documents.get("meta/list").syncedAt = new Date().toISOString();
        tell();
      });
    },
  };
  window.claude = { use: async (name) => (wish.get("without") === name ? null : { db, mcp }[name] ?? null) };
}
