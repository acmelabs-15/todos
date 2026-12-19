/** The page: it reads its copy of the list, shows it, and saves ticks for a sync run to pick up. */
import { ids } from "../../scripts/doc-format";
import type { HistoryRow, ListDocument, Tick, Todo } from "../../scripts/list";
import { orderOf, todoOf, type WorkedTodo, workOut } from "../../scripts/todo-rules";
import { followAppearance } from "./appearance";
import { activeFilters, arrange, byLane, cardGroups, everything, type Filter, related, type Sort, withoutMenu } from "./arrange";
import { drawBoard } from "./board";
import { drawCards, type DrawContext } from "./card";
import { type Connectors, type Database, findConnectors, findDatabase } from "./claude";
import { setText } from "./dom";
import { followContextMenu } from "./context-menu";
import { drawDetail } from "./detail-view";
import { joinHistory, readList, readTicks, readTodos } from "./documents";
import { drawCategories, drawFilterMenu, followFilterMenu } from "./filters";
import { createHistory, nameIds, updateHistory } from "./history";
import { arrows, drawMap } from "./map";
import { drawEmpty, drawNotice, drawSync, type SyncLook } from "./messages";
import { drawSortMenu, followSortMenu } from "./sort";
import { isSeen, nextTick, type SavedTick, type SyncState, syncState } from "./sync";
import { followToasts } from "./toast";

const LOAD_LIMIT_MS = 10_000;
/** How long the placeholders wait for the design system. After that the list shows as plain text, which can be read. */
const COMPONENTS_LIMIT_MS = 4_000;

const $ = (id: string) => document.getElementById(id)!;

const store = {
  list: undefined as ListDocument | undefined,
  todos: undefined as Todo[] | undefined,
  /** The to-dos whose copy on the page lost something. */
  damaged: [] as string[],
  history: [] as HistoryRow[],
  hasOlder: false,
  /** Ticks in the database, by step. */
  ticks: new Map<string, SavedTick>(),
  /** Ticks on their way to the database. `undefined` takes a tick away. */
  unsaved: new Map<string, SavedTick | undefined>(),
  startedAt: "",
};
type View = "list" | "status" | "deps";

const look = {
  /** The components are here, or the page has waited long enough for them. */
  ready: false,
  view: "list" as View,
  sort: "priority" as Sort,
  /** The to-do whose detail is open, or blank. */
  detail: "",
  filter: { ...everything, keep: new Set() } as Filter,
  /** Set once and kept while the person ticks, so that no card moves under the pointer. */
  order: [] as string[],
  /** The step that the person moved to, by to-do. */
  shown: new Map<string, string>(),
  /** When the last tick was made on this page. */
  madeAt: "",
  saving: new Set<string>(),
  failed: false,
  starting: false,
  saveFailed: false,
  slow: false,
  noDatabase: false,
};

let db: Database | null = null;
/** Undefined until the viewer answers. */
let connectors: Connectors | null | undefined;

const currentTicks = (): SavedTick[] =>
  [...new Map<string, SavedTick | undefined>([...store.ticks, ...store.unsaved]).values()].filter((tick) => tick !== undefined);

function sync(): SyncState {
  const ticks = currentTicks();
  return syncState(
    {
      ticks,
      madeHere: ticks.every((tick) => tick.at <= look.madeAt),
      startedAt: store.startedAt,
      syncedAt: store.list?.syncedAt ?? "",
      failed: look.failed,
      canStart: connectors !== null && Boolean(store.list?.syncTaskId),
    },
    Date.now(),
  );
}

const worked = (ticks: Tick[] = currentTicks()) => workOut(store.todos ?? [], ticks);

// Drawing

const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: store.list?.timeZone || undefined }).format(new Date());

const moment = (iso: string) => {
  const date = new Date(iso);
  const day = date.toDateString() === new Date().toDateString() ? "Today" : new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(date);
  return `${day} at ${new Intl.DateTimeFormat("en-US", { timeStyle: "short" }).format(date)}`;
};

const tryAgain = () => (store.list?.syncTaskId ? "Try again" : undefined);

function syncLook(state: SyncState): SyncLook {
  const ticks = currentTicks().length;
  const syncedAt = store.list?.syncedAt;
  const facts: SyncLook["facts"] = [
    ["Last synced", syncedAt ? moment(syncedAt) : "Not yet"],
    ["To sync", ticks ? (ticks === 1 ? "1 step" : `${ticks} steps`) : ""],
  ];
  if (look.saveFailed) return { kind: "error", text: "Not saved", facts, note: "Your last change was not saved. Check your connection, then try it again." };
  if (look.saving.size) return { kind: "busy", text: "Saving", facts, note: "" };
  if (look.starting || state.name === "syncing") return { kind: "busy", text: "Syncing", facts, note: "Claude is bringing your changes into the doc. This takes about a minute." };
  if (state.name === "waiting") return { kind: "info", text: `${ticks} to sync`, facts, note: "This goes into the doc by itself in a moment.", action: "Sync now" };
  if (state.name === "stuck") return { kind: "warning", text: `${ticks} not synced`, facts, note: "Your changes are saved here, but they are not in the doc yet.", action: tryAgain() };
  return { kind: "success", text: "Synced", facts, note: "" };
}

function drawMessages(state: SyncState) {
  const notice = $("notice");
  if (look.noDatabase) {
    return drawNotice(notice, { variant: "error", heading: "This page can't reach its list", text: "Open it in Claude while you are signed in." });
  }
  if (look.saveFailed) {
    return drawNotice(notice, { variant: "error", heading: "Your last tick was not saved", text: "Check your connection, then tick it again." });
  }
  if (state.name === "stuck" && !look.starting) {
    return drawNotice(notice, { variant: "warning", heading: "Your ticks are safe, but not in the doc yet", text: "Try again, or ask Claude to sync this list. If Claude asks to give this page access, choose Allow.", action: tryAgain() && { label: "Try again", run: startRun } });
  }
  if (store.damaged.length) {
    return drawNotice(notice, { variant: "warning", heading: "Part of this page is damaged", text: `The doc is fine. Ask Claude to repair the page's copy of ${store.damaged.join(", ")}.` });
  }
  if (look.slow) {
    return drawNotice(notice, { variant: "warning", heading: "This is taking longer than usual", text: "The list shows as soon as it arrives." });
  }
  drawNotice(notice);
}

function drawView(shown: ReturnType<typeof arrange>, context: DrawContext) {
  const root = $("list");
  const all = [...shown.open, ...shown.done];
  if (look.view === "status") return drawBoard(root, byLane(all, store.list!.categories, look.filter.statuses), context);
  if (look.view === "deps") {
    if (arrows(all).edges.length) return drawMap(root, all, (id) => (location.hash = id));
    return drawEmpty(root, "Nothing depends on anything else", "An arrow shows here when one to-do blocks another.");
  }
  drawCards(root, cardGroups(shown, look.sort, look.filter.category, context.today), context, { tick, show, draw });
}

type Drawer = HTMLElement & { open: boolean };

function drawOpenDetail(todos: WorkedTodo[], context: DrawContext) {
  const drawer = $("detail") as Drawer;
  const todo = todos.find((each) => each.id === look.detail);
  if (todo) {
    const { blockedBy, blocks } = related(todos, todo.id);
    const cameFrom = context.names.get(history.state?.from) ?? "";
    const rows = store.history.filter((row) => ids(row.id).some((id) => todoOf(id) === todo.id));
    drawDetail(drawer, { ...context, todo, blockedBy, blocks, history: rows, hasOlder: store.hasOlder, cameFrom }, { tick, show, draw, back: () => history.back() });
  }
  if (drawer.open !== Boolean(todo)) drawer.open = Boolean(todo);
}

/** Takes the placeholders away when there is nothing to wait for. */
function stopLoading() {
  $("main").removeAttribute("aria-busy");
  setText($("loading"), "");
  for (const id of ["list", "categories"]) $(id).replaceChildren();
  $("sync").hidden = true;
}

let timer: ReturnType<typeof setTimeout> | undefined;

function draw() {
  if (!look.ready) return;
  const state = sync();
  drawMessages(state);
  if (look.noDatabase) return stopLoading();
  if (!store.list || !store.todos) return;
  $("main").removeAttribute("aria-busy");
  setText($("loading"), "");

  const todos = worked();
  if (todos.some((todo) => !look.order.includes(todo.id))) look.order = orderOf(todos);
  const groups = arrange(todos, look.order, shownFilter());
  const names = new Map(todos.flatMap((todo) => [[todo.id, todo.title] as const, ...todo.steps.map((step) => [step.id, step.text] as const)]));
  const count = groups.open.length + groups.done.length;
  const context: DrawContext = { names, today: today(), shown: look.shown, saving: look.saving };
  if (!todos.length) drawEmpty($("list"), "No to-dos yet", "Ask Claude to add the first one.");
  else if (!count && isFiltered()) drawEmpty($("list"), "Nothing matches", "No to-do fits this search and these filters.", { label: "Clear filters", run: clearFilters });
  else if (!count) drawEmpty($("list"), "All done", "Every to-do is finished.", { label: "Show done", run: () => change({ statuses: [] }) });
  else drawView(groups, context);
  drawOpenDetail(todos, context);

  $("sort").toggleAttribute("data-off", look.view !== "list");
  $("filters").toggleAttribute("data-off", look.view === "deps");
  drawSortMenu($("sort"), look.sort);
  const open = (name: string) => todos.filter((todo) => todo.category === name && todo.status !== "Done").length;
  drawCategories($("categories"), store.list.categories.map((name) => ({ name, open: open(name) })), look.filter.category, change);
  drawFilterMenu($("filters"), look.filter, store.list.tags.filter((tag) => todos.some((todo) => todo.tags.includes(tag))), change);
  if (($("recent") as Drawer).open) updateHistory($("recent"), store.history.slice(0, 50), (row) => nameIds(row.id, names), store.history.length > 50 || store.hasOlder);
  drawSync($("sync"), $("sync-said"), syncLook(state));

  clearTimeout(timer);
  if ("wakeAt" in state) timer = setTimeout(state.name === "waiting" ? startRun : draw, Math.max(0, state.wakeAt - Date.now()));
}

// What the person does

/** A filter counts only in a view that has the button to change it. */
const shownFilter = () => (look.view === "deps" ? withoutMenu(look.filter) : look.filter);

const isFiltered = () => Boolean(look.filter.category || activeFilters(shownFilter()).length || look.filter.query.trim());

function change(filter: Partial<Filter>) {
  // Finished to-dos stay in place only while the person looks at the same list.
  look.filter = { ...look.filter, ...filter, keep: new Set() };
  look.order = [];
  ($("sidebar") as HTMLElement & { mobileOpen: boolean }).mobileOpen = false;
  draw();
}

function clearFilters() {
  ($("search") as HTMLElement & { value: string }).value = "";
  change(look.view === "deps" ? { category: "", query: "" } : everything);
}

/**
 * The address names the open detail, so that links, Back and bookmarks work. The
 * browser's own history keeps which to-do a link was followed from.
 */
function followAddress() {
  const id = location.hash.slice(1);
  const known = /^T-\d+$/.test(id);
  if (known && history.state === null) history.replaceState({ from: look.detail }, "");
  look.detail = known ? id : "";
  draw();
}
addEventListener("hashchange", followAddress);
$("detail").addEventListener("acme-open-change", (event) => {
  if (event.target === $("detail") && !(event as CustomEvent<{ open: boolean }>).detail.open) location.hash = "all";
});

/** Writes for one step go one after another, so that the last click wins. */
const writing = new Map<string, Promise<void>>();

function show(stepId: string) {
  look.shown.set(todoOf(stepId), stepId);
  draw();
}

function tick(stepId: string, done: boolean) {
  const todo = store.todos?.find((each) => each.steps.some((step) => step.id === stepId));
  const step = todo?.steps.find((each) => each.id === stepId);
  if (!db || !todo || !step) return draw();

  if (arrange(worked(), look.order, shownFilter()).open.some((each) => each.id === todo.id)) look.filter.keep.add(todo.id);
  const seen = sync().name === "syncing" || isSeen(currentTicks().find((tick) => tick.id === stepId), store.startedAt);
  const saved = nextTick({ id: stepId, done, inDoc: step.done, seen, now: Date.now() });
  if (saved) look.madeAt = saved.at;
  store.unsaved.set(stepId, saved);
  // A finished step makes room for the next one, and a reopened one is what comes next.
  if (done) look.shown.delete(todo.id);
  else look.shown.set(todo.id, stepId);
  look.saving.add(stepId);
  look.failed = false;
  look.saveFailed = false;
  draw();

  const path = `ticks/${stepId}`;
  const write = (writing.get(stepId) ?? Promise.resolve()).then(() => (saved ? db!.doc(path).set(saved) : db!.doc(path).delete()));
  const settled = write
    .then(() => {
      if (saved) store.ticks.set(stepId, saved);
      else store.ticks.delete(stepId);
    })
    .catch(() => {
      look.saveFailed = true;
    })
    .then(() => {
      if (writing.get(stepId) !== settled) return;
      writing.delete(stepId);
      store.unsaved.delete(stepId);
      look.saving.delete(stepId);
      draw();
    });
  writing.set(stepId, settled);
}

/** Starts the list's sync task, which brings the ticks into the doc. */
async function startRun() {
  if (look.starting || look.saving.size || !db || !store.list?.syncTaskId || !currentTicks().length) return;
  look.starting = true;
  look.failed = false;
  draw();
  const before = store.startedAt;
  const startedAt = new Date().toISOString();
  try {
    connectors ??= await findConnectors();
    if (!connectors) throw new Error("this viewer can't start a sync run");
    await connectors.callTool("Claude Code Remote", "fire_trigger", { trigger_id: store.list.syncTaskId });
    store.startedAt = startedAt;
    await db.doc("meta/sync").set({ startedAt });
  } catch (error) {
    console.warn("The sync run did not start:", error);
    store.startedAt = before;
    look.failed = true;
  }
  look.starting = false;
  draw();
}

$("sync-now").addEventListener("click", startRun);
$("search").addEventListener("acme-input", (event) => change({ query: (event as CustomEvent<{ value: string }>).detail.value }));
$("filters").addEventListener("acme-request", (event) => {
  const { action, value } = (event as CustomEvent<{ action: string; value?: string }>).detail;
  if (action === "select" && value === "clear") change({ ...everything, category: look.filter.category, query: look.filter.query });
});
$("view").addEventListener("acme-change", (event) => {
  look.view = (event as CustomEvent<{ value: View }>).detail.value;
  $("list").replaceChildren();
  document.body.dataset.view = look.view;
  draw();
});
$("recent").querySelector(".past")!.append(...createHistory());
$("show-recent").addEventListener("click", () => {
  ($("recent") as Drawer).open = true;
  draw();
});
$("menu").addEventListener("click", () => (($("sidebar") as HTMLElement & { mobileOpen: boolean }).mobileOpen = true));
// Leaving the page should not leave ticks behind.
document.addEventListener("visibilitychange", () => {
  if (document.hidden && look.madeAt && sync().name === "waiting") void startRun();
});

// The whole list for an export, also the part that filters hide

addEventListener("claude:export", (event) => {
  const rows = worked().map((todo) => ({
    ID: todo.id,
    "To-do": todo.title,
    Status: todo.status,
    Category: todo.category,
    Priority: todo.priority,
    Due: todo.due,
    "Blocked by": [...todo.openBlockers, ...todo.externalBlockers.map(({ text }) => text)].join(", "),
    Steps: todo.steps.map((step) => `[${step.done ? "x" : " "}] ${step.id} ${step.text}`).join("; "),
    Links: todo.links.map((link) => `${link.text}: ${link.url}`).join("; "),
    Details: todo.details,
  }));
  (event as CustomEvent<{ setRows(selector: string, rows: object[]): void }>).detail.setRows("#list", rows);
});

// Reading the list

async function componentsReady() {
  const missing = new Set([...document.querySelectorAll(":not(:defined)")].map((element) => element.localName));
  const defined = Promise.all([...missing, "acme-button", "acme-badge"].map((name) => customElements.whenDefined(name)));
  await Promise.race([defined, new Promise((done) => setTimeout(done, COMPONENTS_LIMIT_MS))]);
  look.ready = true;
  draw();
}

async function start() {
  const slow = setTimeout(() => {
    look.slow = !store.todos;
    draw();
  }, LOAD_LIMIT_MS);
  db = await findDatabase();
  if (!db) {
    clearTimeout(slow);
    look.noDatabase = true;
    return draw();
  }
  const failed = (error: Error) => {
    console.warn("The list could not be read:", error);
    look.noDatabase = !store.todos;
    draw();
  };
  const arrived = () => {
    if (store.list && store.todos) {
      clearTimeout(slow);
      look.slow = false;
      look.noDatabase = false;
    }
    draw();
  };
  db.doc("meta/list").onSnapshot((snapshot) => {
    if (snapshot.exists) store.list = readList(snapshot.data());
    arrived();
  }, failed);
  db.collection("todos").onSnapshot((snapshot) => {
    // An empty answer from the cache can mean that the real one is still on its way.
    if (!snapshot.docs.length && snapshot.metadata?.fromCache) return;
    ({ todos: store.todos, damaged: store.damaged } = readTodos(snapshot.docs.map((doc) => doc.data())));
    arrived();
  }, failed);
  db.collection("ticks").onSnapshot((snapshot) => {
    store.ticks = new Map(readTicks(snapshot.docs.map((doc) => doc.data())).map((tick) => [tick.id, tick]));
    draw();
  }, failed);
  db.doc("meta/sync").onSnapshot((snapshot) => {
    if (snapshot.exists) store.startedAt = String(snapshot.data().startedAt ?? "");
    draw();
  }, failed);
  let built = {};
  let added: Parameters<typeof joinHistory>[1] = [];
  const historyArrived = () => {
    ({ rows: store.history, hasOlder: store.hasOlder } = joinHistory(built, added));
    draw();
  };
  db.doc("meta/history").onSnapshot((snapshot) => {
    if (snapshot.exists) built = snapshot.data();
    historyArrived();
  }, failed);
  db.collection("history").onSnapshot((snapshot) => {
    added = snapshot.docs.map((doc) => ({ id: doc.id, data: doc.data() }));
    historyArrived();
  }, failed);
  connectors = await findConnectors();
  draw();
}

followAppearance();
followToasts();
followFilterMenu($("filters"));
followSortMenu($("sort"), (sort) => {
  look.sort = sort;
  draw();
});
followContextMenu($("context") as HTMLElement & { disabled: boolean }, { todo: (id) => worked().find((todo) => todo.id === id), tick, open: (id) => (location.hash = id) });
followAddress();
void componentsReady();
void start();
