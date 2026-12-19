/** The page: it reads its copy of the list, shows it, and saves changes for a sync run to pick up. */
import { ids } from "../../scripts/doc-format";
import type { Change, HistoryRow, ListDocument, Todo } from "../../scripts/list";
import { factOf, keyOf, orderOf, type Status, todoOf, type WorkedTodo, workOut } from "../../scripts/todo-rules";
import { followAppearance } from "./appearance";
import { activeFilters, arrange, byLane, cardGroups, everything, type Filter, related, type Sort, sortName, withoutMenu } from "./arrange";
import { drawBoard } from "./board";
import type { DrawContext, TodoActions } from "./card";
import { createCardList, loadVirtual } from "./card-list";
import { drawChoiceMenu, followChoiceMenu, hushTooltip } from "./choice-menu";
import { type Connectors, type Database, findConnectors, findDatabase } from "./claude";
import { fill, h, isPhone, PHONE, setText } from "./dom";
import { followContextMenu } from "./context-menu";
import { drawDetail } from "./detail-view";
import { joinHistory, readList, readChanges, readTodos } from "./documents";
import { categoryId, drawCategories, drawFilterMenu, followFilterMenu } from "./filters";
import { createHistory, nameIds, updateHistory } from "./history";
import { arrows, drawMap } from "./map";
import { drawEmpty, drawNotice, drawSync, type SyncLook } from "./messages";
import { affectedBy, everyone, finish, openedBy, start as startAt, startOver } from "./moves";
import { askReopen, review } from "./reopen";
import { askBlock, redrawBlock } from "./block";
import { unblock } from "./blockers";
import { isSeen, nextChange, type SavedChange, type SyncState, syncState } from "./sync";
import { closeToast, followToasts, toast } from "./toast";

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
  /** Changes in the database, by `keyOf`. */
  changes: new Map<string, SavedChange>(),
  /** Changes on their way to the database. `undefined` takes one away. */
  unsaved: new Map<string, SavedChange | undefined>(),
  startedAt: "",
  failedAt: "",
};
type View = "list" | "status" | "deps";
const VIEWS: Record<View, { name: string; icon: string }> = {
  list: { name: "List", icon: "acme-view-list-icon" },
  status: { name: "Status", icon: "acme-view-kanban-icon" },
  deps: { name: "Deps", icon: "acme-account-tree-icon" },
};


const look = {
  /** The components are here, or the page has waited long enough for them. */
  ready: false,
  view: "list" as View,
  sort: "priority" as Sort,
  /** The categories of the Status view that the person closed. */
  closed: new Set<string>(),
  /** The to-do whose detail is open, or blank. */
  detail: "",
  filter: { ...everything, keep: new Set() } as Filter,
  /** Set once and kept while the person works, so that no card moves under the pointer. */
  order: [] as string[],
  /** When the last change was made on this page. */
  madeAt: "",
  saving: new Set<string>(),
  failed: false,
  starting: false,
  saveFailed: false,
  /** The person was told about the failed sync that the page shows now. */
  toldFailure: false,
  slow: false,
  noDatabase: false,
};

let db: Database | null = null;
/** Undefined until the viewer answers. */
let connectors: Connectors | null | undefined;

const currentChanges = (): SavedChange[] =>
  [...new Map<string, SavedChange | undefined>([...store.changes, ...store.unsaved]).values()].filter((change) => change !== undefined);

function sync(): SyncState {
  const changes = currentChanges();
  return syncState(
    {
      changes,
      madeHere: changes.every((change) => change.at <= look.madeAt),
      startedAt: store.startedAt,
      syncedAt: store.list?.syncedAt ?? "",
      failedAt: store.failedAt,
      failed: look.failed,
      canStart: connectors !== null && Boolean(store.list?.syncTaskId),
    },
    Date.now(),
  );
}

const worked = () => workOut(store.todos ?? [], currentChanges());

// Drawing

const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: store.list?.timeZone || undefined }).format(new Date());

const moment = (iso: string) => {
  const date = new Date(iso);
  const day = date.toDateString() === new Date().toDateString() ? "Today" : new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(date);
  return `${day} at ${new Intl.DateTimeFormat("en-US", { timeStyle: "short" }).format(date)}`;
};

const resync = () => (store.list?.syncTaskId ? "Resync" : undefined);
const NOT_IN_DOC = "Your changes are saved here, but they are not in the doc yet.";

function syncLook(state: SyncState): SyncLook {
  const changes = currentChanges().length;
  const syncedAt = store.list?.syncedAt;
  const facts: SyncLook["facts"] = [
    ["Last synced", syncedAt ? moment(syncedAt) : "Not yet"],
    ["To sync", changes ? (changes === 1 ? "1 change" : `${changes} changes`) : ""],
  ];
  if (look.saveFailed) return { kind: "error", text: "Not saved", facts, note: "Your last change was not saved. Check your connection, then try it again." };
  if (look.saving.size) return { kind: "busy", text: "Saving", facts, note: "" };
  if (look.starting || state.name === "syncing") return { kind: "busy", text: "Syncing", facts, note: "Claude is bringing your changes into the doc. This takes about a minute." };
  if (state.name === "waiting") return { kind: "info", text: `${changes} to sync`, facts, note: "This goes into the doc by itself in a moment.", action: "Sync now" };
  if (state.name === "stuck") return { kind: "error", text: "Sync failed", facts, note: NOT_IN_DOC, action: resync() };
  return { kind: "success", text: "Synced", facts, note: "" };
}

const SYNC_FAILED = "sync-failed";

/** Each failed sync gets one message, which stays until the person closes it or the list syncs again. */
function tellFailure(state: SyncState) {
  const failed = state.name === "stuck" && !look.starting;
  if (!failed && look.toldFailure) closeToast(SYNC_FAILED);
  if (!failed || look.toldFailure) return void (look.toldFailure = failed);
  const action = resync();
  look.toldFailure = toast({ id: SYNC_FAILED, heading: "Sync failed", description: `Your changes are safe.${action ? "" : " Ask Claude to sync this list."}`, variant: "error", duration: 0 }, action && { label: action, run: startRun });
}

function drawMessages() {
  const notice = $("notice");
  if (look.noDatabase) {
    return drawNotice(notice, { variant: "error", heading: "This page can't reach its list", text: "Open it in Claude while you are signed in." });
  }
  if (look.saveFailed) {
    return drawNotice(notice, { variant: "error", heading: "Your last change was not saved", text: "Check your connection, then try it again." });
  }
  if (store.damaged.length) {
    return drawNotice(notice, { variant: "warning", heading: "Part of this page is damaged", text: `The doc is fine. Ask Claude to repair the page's copy of ${store.damaged.join(", ")}.` });
  }
  if (look.slow) {
    return drawNotice(notice, { variant: "warning", heading: "This is taking longer than usual", text: "The list shows as soon as it arrives." });
  }
  const suggestions = worked().filter((todo) => todo.suggestion);
  if (suggestions.length) {
    const [first] = suggestions;
    const count = suggestions.length === 1 ? "a suggestion" : `${suggestions.length} suggestions`;
    return drawNotice(notice, { variant: "default", heading: `Claude has ${count}`, text: `For ${suggestions.map(({ title }) => title).join(", ")}.`, action: { label: "Look at it", run: () => (location.hash = first!.id) } });
  }
  drawNotice(notice);
}

function drawView(shown: ReturnType<typeof arrange>, context: DrawContext) {
  if (look.view === "list") return cards.draw(cardGroups(shown, look.sort, look.filter.category), context);
  cards.leave();
  const root = $("list");
  const all = [...shown.open, ...shown.done];
  if (look.view === "status") return drawBoard(root, byLane(all, store.list!.categories, look.filter.statuses), context, { closed: look.closed, draw });
  if (arrows(all).edges.length) return drawMap(root, all, (id) => (location.hash = id));
  drawEmpty(root, "Nothing depends on anything else", "An arrow shows here when one to-do blocks another.");
}

type Drawer = HTMLElement & { open: boolean };

function drawOpenDetail(todos: WorkedTodo[], context: DrawContext) {
  const drawer = $("detail") as Drawer;
  const todo = todos.find((each) => each.id === look.detail);
  if (todo) {
    const { blockedBy, blocks } = related(todos, todo.id);
    const cameFrom = context.names.get(history.state?.from) ?? "";
    const rows = store.history.filter((row) => ids(row.id).some((id) => todoOf(id) === todo.id));
    drawDetail(drawer, { ...context, todo, blockedBy, blocks, history: rows, hasOlder: store.hasOlder, cameFrom }, { ...actions, back: () => history.back(), unblock: askUnblock });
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
  drawMessages();
  if (look.noDatabase) return stopLoading();
  if (!store.list || !store.todos) return;
  $("main").removeAttribute("aria-busy");
  setText($("loading"), "");

  const todos = worked();
  if (todos.some((todo) => !look.order.includes(todo.id))) look.order = orderOf(todos);
  const groups = arrange(todos, look.order, shownFilter());
  const names = new Map(todos.flatMap((todo) => [[todo.id, todo.title] as const, ...todo.steps.map((step) => [step.id, step.text] as const)]));
  const count = groups.open.length + groups.done.length;
  const context: DrawContext = { names, today: today(), saving: look.saving };
  if (!count) cards.leave();
  if (!todos.length) drawEmpty($("list"), "No to-dos yet", "Ask Claude to add the first one.");
  else if (!count && isFiltered()) drawEmpty($("list"), "Nothing matches", "No to-do fits this search and these filters.", { label: "Clear filters", run: clearFilters });
  else if (!count) drawEmpty($("list"), "All done", "Every to-do is finished.", { label: "Show done", run: () => change({ statuses: [] }) });
  else drawView(groups, context);
  drawOpenDetail(todos, context);
  redrawBlock();

  $("sort").hidden = look.view !== "list";
  $("filters").hidden = look.view === "deps";
  drawChoiceMenu($("sort"), look.sort, `Sorted by ${sortName(look.sort)}`);
  const { name, icon } = VIEWS[look.view];
  fill($("view-menu").querySelector(".now")!, icon, h(icon));
  drawChoiceMenu($("view-menu"), look.view, `View: ${name}`);
  const open = (name: string) => todos.filter((todo) => todo.category === name && todo.status !== "Done").length;
  drawCategories($("categories"), $("chosen-category"), store.list.categories.map((name) => ({ name, open: open(name) })), look.filter.category, (id) => {
    closeSidebar();
    location.hash = id;
  });
  drawFilterMenu($("filters"), look.filter, store.list.tags.filter((tag) => todos.some((todo) => todo.tags.includes(tag))), change);
  if (($("recent") as Drawer).open) updateHistory($("recent"), store.history.slice(0, 50), (row) => nameIds(row.id, names), store.history.length > 50 || store.hasOlder);
  drawSync($("sync"), $("sync-said"), syncLook(state));
  tellFailure(state);

  clearTimeout(timer);
  if ("wakeAt" in state) timer = setTimeout(state.name === "waiting" ? startRun : draw, Math.max(0, state.wakeAt - Date.now()));
}

// What the person does

/** A filter counts only in a view that has the button to change it. */
const shownFilter = () => (look.view === "deps" ? withoutMenu(look.filter) : look.filter);

const isFiltered = () => Boolean(look.filter.category || activeFilters(shownFilter()).length || look.filter.query.trim());

function change(filter: Partial<Filter>) {
  // Changed to-dos stay in place only while the person looks at the same list.
  look.filter = { ...look.filter, ...filter, keep: new Set() };
  look.order = [];
  toTop();
  closeSidebar();
  if (!look.detail) history.replaceState(history.state, "", listAddress());
  draw();
}

type Sidebar = HTMLElement & { mobileOpen: boolean };

/** The drawer is closing, and the focus is on its way back to the button that opened it. */
let returning = false;

function closeSidebar() {
  const sidebar = $("sidebar") as Sidebar;
  if (!sidebar.mobileOpen) return;
  returning = true;
  sidebar.mobileOpen = false;
}

function clearFilters() {
  ($("search") as HTMLElement & { value: string }).value = "";
  change(look.view === "deps" ? { category: "", query: "" } : everything);
}

/** Another order or other filters start at the top again. */
const toTop = () => look.view === "list" && scrollTo({ top: 0, behavior: "instant" });

/** The address of the list, with the category that it shows. */
const listAddress = () => `#${encodeURIComponent(categoryId(look.filter.category))}`;

/**
 * The address names the open detail or the category, so that links, Back and bookmarks work. The browser's own history keeps which to-do a link was
 * followed from.
 */
function followAddress() {
  const address = location.hash.slice(1);
  const isTodo = /^T-\d+$/.test(address);
  if (isTodo && history.state === null) history.replaceState({ from: look.detail }, "");
  look.detail = isTodo ? address : "";
  const category = ["", ...(store.list?.categories ?? [])].find((name) => categoryId(name) === decodeURIComponent(address));
  if (category === undefined || category === look.filter.category) return draw();
  change({ category });
}
addEventListener("hashchange", followAddress);
matchMedia(PHONE).addEventListener("change", () => draw());
$("detail").addEventListener("acme-open-change", (event) => {
  if (event.target === $("detail") && !(event as CustomEvent<{ open: boolean }>).detail.open) location.hash = listAddress();
});

/** Writes for one step go one after another, so that the last click wins. */
const writing = new Map<string, Promise<void>>();

/** Saves one change in the page's database, after the ones for the same fact that are on their way. */
function save(key: string, saved: SavedChange | undefined) {
  store.unsaved.set(key, saved);
  look.saving.add(key);
  const path = `changes/${key}`;
  const write = (writing.get(key) ?? Promise.resolve()).then(() => (saved ? db!.doc(path).set(saved) : db!.doc(path).delete()));
  const settled = write
    .then(() => {
      if (saved) store.changes.set(key, saved);
      else store.changes.delete(key);
    })
    .catch(() => {
      look.saveFailed = true;
    })
    .then(() => {
      if (writing.get(key) !== settled) return;
      writing.delete(key);
      store.unsaved.delete(key);
      look.saving.delete(key);
      draw();
    });
  writing.set(key, settled);
}

function saveAll(changes: Change[]) {
  if (!db) return draw();
  const open = new Set(arrange(worked(), look.order, shownFilter()).open.map(({ id }) => id));
  const isSyncing = sync().name === "syncing";
  look.failed = false;
  look.saveFailed = false;
  for (const change of changes) {
    const inDoc = factOf(store.todos ?? [], change);
    if (inDoc === undefined) continue;
    if (open.has(todoOf(change.id))) look.filter.keep.add(todoOf(change.id));
    const key = keyOf(change);
    const last = currentChanges().find((each) => keyOf(each) === key);
    const saved = nextChange({ change, inDoc, seen: isSyncing || isSeen(last, store.startedAt), now: Date.now() });
    if (saved) look.madeAt = saved.at;
    save(key, saved);
  }
  draw();
}

/** Makes changes together. A message offers to take all of them back. */
function make(changes: Change[], message = "") {
  if (!changes.length) return draw();
  const before = worked();
  const back = changes.map((change) => ({ ...change, value: factOf(before, change) }) as Change);
  saveAll(changes);
  if (message) toast({ description: message }, { label: "Undo", run: () => saveAll(back) });
}

const find = (id: string) => worked().find((todo) => todo.id === id);

/** Makes changes to one to-do. When they open it again under others that were worked on, the person says what happens to those. */
function changeTodo(todo: WorkedTodo, changes: Change[], message = "") {
  const waiting = affectedBy(worked(), openedBy(todo, changes), new Set());
  if (waiting.some(({ hasProgress }) => hasProgress)) return ask(todo, false, () => changes);
  const after = workOut(store.todos ?? [], [...currentChanges(), ...changes]);
  const blocked = after.filter(({ id, status }) => status === "Blocked" && waiting.some((each) => each.todo.id === id && each.todo.status !== "Blocked"));
  const titles = blocked.map(({ title }) => title).join(", ");
  make([...changes, ...review(todo.id, everyone(waiting))], titles ? `Blocked again: ${titles}` : message);
}

const ask = (todo: WorkedTodo, asksStep: boolean, changes: (step: number) => Change[]) =>
  askReopen($("reopen") as Drawer, { todo, todos: worked(), asksStep, changes }, (all) => make(all, `Reopened: ${todo.title}`), draw);

const actions: TodoActions = {
  draw,
  move(id, changes) {
    const todo = find(id);
    if (todo) changeTodo(todo, changes);
  },
  setStatus(id, status: Status) {
    const todo = find(id);
    if (todo && status === "Blocked") return askBlock($("block") as Drawer, id, worked, actions, (changes) => make(changes, `Blockers changed: ${todo.title}`));
    if (!todo || status === todo.status) return draw();
    const message = `${status}: ${todo.title}`;
    if (status === "Done") return make(finish(todo) ?? [], message);
    if (status === "To do") return changeTodo(todo, startOver(todo), message);
    // Only the person knows how far back a done to-do goes.
    if (todo.status === "Done" && todo.steps.length > 1) return ask(todo, true, (step) => startAt(todo, step));
    changeTodo(todo, startAt(todo), message);
  },
  setPriority: (id, value) => make([{ id, fact: "priority", value }]),
  dismiss: (id) => make([{ id, fact: "suggestion", value: "" }]),
};

/** The blocker that the open dialog asks about. */
let unblocking: { id: string; blocker: string } | undefined;

function askUnblock(id: string, blocker: string) {
  unblocking = { id, blocker };
  const dialog = $("unblock") as Drawer;
  setText(dialog.querySelector('[slot="description"]')!, `“${find(id)!.title}” will no longer wait for “${find(blocker)!.title}”. Both to-dos stay in the list.`);
  dialog.open = true;
}
$("unblock").querySelector(".go")!.addEventListener("click", () => {
  ($("unblock") as Drawer).open = false;
  const { id, blocker } = unblocking!;
  const todo = find(id);
  if (todo) make(unblock(todo, blocker), `Blocker removed: ${todo.title}`);
});

const cards = createCardList($("list"), actions);

/** Starts the list's sync task, which brings the changes into the doc. */
async function startRun() {
  if (look.starting || look.saving.size || !db || !store.list?.syncTaskId || !currentChanges().length) return;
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
$("sync-close").addEventListener("click", () => (($("sync") as Drawer).open = false));
$("search").addEventListener("acme-input", (event) => change({ query: (event as CustomEvent<{ value: string }>).detail.value }));
$("filters").addEventListener("acme-request", (event) => {
  const { action, value } = (event as CustomEvent<{ action: string; value?: string }>).detail;
  if (action === "select" && value === "clear") change({ ...everything, category: look.filter.category, query: look.filter.query });
});
function chooseView(view: View) {
  look.view = view;
  ($("view") as HTMLElement & { value: string }).value = view;
  $("list").replaceChildren();
  document.body.dataset.view = look.view;
  draw();
}
$("view").addEventListener("acme-change", (event) => chooseView((event as CustomEvent<{ value: View }>).detail.value));
$("recent").querySelector(".past")!.append(...createHistory());
$("show-recent").addEventListener("click", () => {
  ($("recent") as Drawer).open = true;
  draw();
});
$("menu-close").addEventListener("click", closeSidebar);
$("menu").addEventListener("click", () => {
  hushTooltip($("menu-close"));
  ($("sidebar") as Sidebar).mobileOpen = true;
});
$("sidebar").addEventListener("acme-open-change", () => void (returning = !($("sidebar") as Sidebar).mobileOpen));
$("menu").addEventListener("focusin", () => {
  if (returning) hushTooltip($("menu"));
  returning = false;
});
// A drawer that was not opened with the focus on the button gives it to one of its own that nobody sees.
$("sidebar").addEventListener("focusin", () => {
  if (!isPhone() || ($("sidebar") as Sidebar).mobileOpen) return;
  returning = true;
  $("menu").focus();
});
// Leaving the page should not leave changes behind.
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
  const defined = [...missing, "acme-button", "acme-badge"].map((name) => customElements.whenDefined(name));
  const loaded = loadVirtual();
  // When it comes late, the list changes over to it then.
  void loaded.then(draw);
  await Promise.race([Promise.all([...defined, loaded]), new Promise((done) => setTimeout(done, COMPONENTS_LIMIT_MS))]);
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
    const isFirst = !store.list;
    if (snapshot.exists) store.list = readList(snapshot.data());
    // Only now is it known which category the address means.
    if (isFirst) followAddress();
    arrived();
  }, failed);
  db.collection("todos").onSnapshot((snapshot) => {
    // An empty answer from the cache can mean that the real one is still on its way.
    if (!snapshot.docs.length && snapshot.metadata?.fromCache) return;
    ({ todos: store.todos, damaged: store.damaged } = readTodos(snapshot.docs.map((doc) => doc.data())));
    arrived();
  }, failed);
  db.collection("changes").onSnapshot((snapshot) => {
    store.changes = new Map(readChanges(snapshot.docs.map((doc) => doc.data())).map((change) => [keyOf(change), change]));
    draw();
  }, failed);
  db.doc("meta/sync").onSnapshot((snapshot) => {
    const { startedAt = "", failedAt = "" } = snapshot.exists ? snapshot.data() : {};
    Object.assign(store, { startedAt: String(startedAt), failedAt: String(failedAt) });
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
followChoiceMenu($("sort"), (sort) => {
  look.sort = sort as Sort;
  toTop();
  draw();
});
followChoiceMenu($("view-menu"), (view) => chooseView(view as View));
followContextMenu($("context") as HTMLElement & { disabled: boolean }, { todo: find, setStatus: actions.setStatus, open: (id) => (location.hash = id) });
followAddress();
void componentsReady();
void start();
