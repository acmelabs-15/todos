/** The page: it reads its copy of the list, shows it, and saves ticks for a sync run to pick up. */
import type { HistoryRow, Tick, Todo } from "../../scripts/list";
import { neededFor, orderOf, type WorkedTodo, workOut } from "../../scripts/todo-rules";
import { arrange, byDate, byLane, everything, type Filter, related } from "./arrange";
import { drawBoard } from "./board";
import { drawCards, type TodoView } from "./card";
import { type Connectors, type Database, findConnectors, findDatabase } from "./claude";
import { drawDetail } from "./detail";
import { arrows, drawMap } from "./map";
import { nextTick, type SavedTick, type SyncState, syncState } from "./sync";
import { drawEmpty, drawFilters, drawHistory, drawNotice, drawSync, nameIds, type SyncLook } from "./view";

const LOAD_LIMIT_MS = 10_000;

interface ListFacts {
  timeZone: string;
  categories: string[];
  tags: string[];
  syncTaskId: string;
  syncedAt: string;
}

const $ = (id: string) => document.getElementById(id)!;

const store = {
  list: undefined as ListFacts | undefined,
  todos: undefined as Todo[] | undefined,
  history: [] as HistoryRow[],
  hasOlder: false,
  /** Ticks in the database, by step. */
  ticks: new Map<string, SavedTick>(),
  /** Ticks on their way to the database. `undefined` takes a tick away. */
  unsaved: new Map<string, SavedTick | undefined>(),
  startedAt: "",
};
type View = "order" | "board" | "map" | "dates";

const look = {
  view: "order" as View,
  /** The to-do whose detail is open, or blank, and the ones that links were followed from. */
  detail: "",
  trail: [] as string[],
  filter: { ...everything, keep: new Set() } as Filter,
  /** Set once and kept while the person ticks, so that no card moves under the pointer. */
  order: [] as string[],
  touched: new Set<string>(),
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

const sync = (): SyncState =>
  syncState(
    {
      ticks: currentTicks(),
      startedAt: store.startedAt,
      syncedAt: store.list?.syncedAt ?? "",
      failed: look.failed,
      canStart: connectors !== null && Boolean(store.list?.syncTaskId),
    },
    Date.now(),
  );

const worked = (ticks: Tick[] = currentTicks()) => workOut(store.todos ?? [], ticks);

// Drawing

const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: store.list?.timeZone || undefined }).format(new Date());

const clock = (iso: string) => {
  const date = new Date(iso);
  const sameDay = date.toDateString() === new Date().toDateString();
  return new Intl.DateTimeFormat("en-US", sameDay ? { timeStyle: "short" } : { month: "short", day: "numeric" }).format(date);
};

function syncLook(state: SyncState): SyncLook {
  const ticks = currentTicks().length;
  const count = ticks === 1 ? "1 tick" : `${ticks} ticks`;
  if (look.saveFailed) return { kind: "error", text: "Not saved" };
  if (look.saving.size) return { kind: "busy", text: "Saving" };
  if (look.starting || state.name === "syncing") return { kind: "busy", text: "Syncing" };
  if (state.name === "waiting") return { kind: "info", text: `${count} to sync`, action: "Sync now" };
  if (state.name === "stuck") return { kind: "warning", text: `${count} not synced`, action: "Try again" };
  return { kind: "success", text: store.list?.syncedAt ? `Synced ${clock(store.list.syncedAt)}` : "Up to date" };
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
    return drawNotice(notice, { variant: "warning", heading: "Your ticks are safe, but not in the doc yet", text: "Try again, or ask Claude to sync this list. If Claude asks to give this page access, choose Allow." });
  }
  if (look.slow) {
    return drawNotice(notice, { variant: "warning", heading: "This is taking longer than usual", text: "The list shows as soon as it arrives." });
  }
  drawNotice(notice);
}

function drawView({ open, done }: ReturnType<typeof arrange>, view: TodoView) {
  const root = $("list");
  if (look.view === "board") return drawBoard(root, byLane([...open, ...done], store.list!.categories, look.filter.showDone), view);
  if (look.view === "map") {
    const todos = [...open, ...done];
    if (arrows(todos).edges.length) return drawMap(root, todos, (id) => (location.hash = id));
    return drawEmpty(root, "Nothing depends on anything else", "The map draws an arrow when one to-do blocks another.");
  }
  const left = open.filter((todo) => todo.status !== "Done").length;
  const groups = look.view === "dates" ? byDate(open, view.today) : open.length ? [{ name: `${left} to do, in order`, todos: open }] : [];
  drawCards(root, done.length ? [...groups, { name: `${done.length} done`, todos: done }] : groups, view, { tick });
}

type Drawer = HTMLElement & { open: boolean };

function drawOpenDetail(todos: WorkedTodo[], view: TodoView) {
  const drawer = $("detail") as Drawer;
  const todo = todos.find((each) => each.id === look.detail);
  if (todo) {
    const own = new RegExp(`${todo.id}(?!\\d)`);
    const { blockedBy, blocks } = related(todos, todo.id);
    const cameFrom = view.names.get(look.trail.at(-1) ?? "") ?? "";
    const history = store.history.filter((row) => own.test(row.id));
    drawDetail(drawer, { ...view, todo, blockedBy, blocks, history, hasOlder: store.hasOlder, cameFrom }, { tick, back: () => window.history.back() });
  }
  if (drawer.open !== Boolean(todo)) drawer.open = Boolean(todo);
}

/** Takes the placeholders away when there is nothing to wait for. */
function stopLoading() {
  $("main").removeAttribute("aria-busy");
  $("loading").textContent = "";
  for (const id of ["list", "filters", "sync"]) $(id).replaceChildren();
}

let timer: ReturnType<typeof setTimeout> | undefined;

function draw() {
  const state = sync();
  drawMessages(state);
  if (look.noDatabase) return stopLoading();
  if (!store.list || !store.todos) return;
  $("main").removeAttribute("aria-busy");
  $("loading").textContent = "";

  const todos = worked();
  if (todos.some((todo) => !look.order.includes(todo.id))) look.order = orderOf(todos);
  const groups = arrange(todos, look.order, look.filter);
  const names = new Map(todos.flatMap((todo) => [[todo.id, todo.title] as const, ...todo.steps.map((step) => [step.id, step.text] as const)]));
  const count = groups.open.length + groups.done.length;
  const view: TodoView = { names, neededFor: neededFor(todos), today: today(), touched: look.touched, saving: look.saving };
  if (!todos.length) drawEmpty($("list"), "No to-dos yet", "Ask Claude to add the first one.");
  else if (!count && isFiltered()) drawEmpty($("list"), "Nothing matches", "No to-do fits this search and these filters.", { label: "Clear filters", run: clearFilters });
  else if (!count) drawEmpty($("list"), "All done", "Every to-do is finished. Turn on Show done to see them.");
  else drawView(groups, view);
  drawOpenDetail(todos, view);

  drawFilters($("filters"), {
    category: look.filter.category,
    categories: store.list.categories.map((name) => ({ name, open: todos.filter((todo) => todo.category === name && todo.status !== "Done").length })),
    tags: store.list.tags.filter((tag) => todos.some((todo) => todo.tags.includes(tag))),
    chosenTags: look.filter.tags,
  }, {
    category: (name) => change({ category: name }),
    tag: (name, chosen) => change({ tags: chosen ? [...look.filter.tags, name] : look.filter.tags.filter((tag) => tag !== name) }),
  });
  drawHistory($("history"), store.history.slice(0, 50), "Recent history", (row) => nameIds(row.id, names), store.history.length > 50 || store.hasOlder);
  drawSync($("sync"), $("retry"), { ...syncLook(state), acting: look.starting });

  clearTimeout(timer);
  const wakeAt = state.name === "waiting" ? state.startAt : state.name === "syncing" ? state.checkAgainAt : undefined;
  if (wakeAt !== undefined) timer = setTimeout(state.name === "waiting" ? startRun : draw, Math.max(0, wakeAt - Date.now()));
}

// What the person does

const isFiltered = () => Boolean(look.filter.category || look.filter.tags.length || look.filter.query.trim());

function change(filter: Partial<Filter>) {
  // Finished to-dos stay in place only while the person looks at the same list.
  look.filter = { ...look.filter, keep: new Set(), ...filter };
  look.order = [];
  look.touched.clear();
  ($("sidebar") as HTMLElement & { mobileOpen: boolean }).mobileOpen = false;
  draw();
}

function clearFilters() {
  ($("search") as HTMLElement & { value: string }).value = "";
  change({ category: "", tags: [], query: "" });
}

/** The address names the open detail, so that links, Back and bookmarks work. */
function followAddress() {
  const id = location.hash.slice(1);
  const known = /^T-\d+$/.test(id);
  if (!known) look.trail = [];
  else if (look.trail.at(-1) === id) look.trail.pop();
  else if (look.detail && look.detail !== id) look.trail.push(look.detail);
  look.detail = known ? id : "";
  draw();
}
addEventListener("hashchange", followAddress);
$("detail").addEventListener("acme-open-change", (event) => {
  if (event.target === $("detail") && !(event as CustomEvent<{ open: boolean }>).detail.open) location.hash = "all";
});

/** Writes for one step go one after another, so that the last click wins. */
const writing = new Map<string, Promise<void>>();

function tick(stepId: string, done: boolean) {
  const todo = store.todos?.find((each) => each.steps.some((step) => step.id === stepId));
  const step = todo?.steps.find((each) => each.id === stepId);
  if (!db || !todo || !step) return draw();

  if (arrange(worked(), look.order, look.filter).open.some((each) => each.id === todo.id)) look.filter.keep.add(todo.id);
  const saved = nextTick({ id: stepId, done, inDoc: step.done, running: sync().name === "syncing", now: Date.now() });
  store.unsaved.set(stepId, saved);
  look.touched.add(stepId);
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

$("retry").addEventListener("click", startRun);
$("search").addEventListener("acme-input", (event) => change({ query: (event as CustomEvent<{ value: string }>).detail.value }));
$("done").addEventListener("acme-change", (event) => change({ showDone: (event as CustomEvent<{ checked: boolean }>).detail.checked }));
$("view").addEventListener("acme-change", (event) => {
  look.view = (event as CustomEvent<{ value: View }>).detail.value;
  $("list").replaceChildren();
  document.body.dataset.view = look.view;
  draw();
});
$("menu").addEventListener("click", () => (($("sidebar") as HTMLElement & { mobileOpen: boolean }).mobileOpen = true));
// Leaving the page should not leave ticks behind.
document.addEventListener("visibilitychange", () => {
  if (document.hidden && sync().name === "waiting") void startRun();
});

// Appearance: the person's choice, or else what Claude and the system say

const APPEARANCE = "todo:appearance";
const systemDark = matchMedia("(prefers-color-scheme: dark)");
const readAppearance = () => {
  try {
    return localStorage.getItem(APPEARANCE) ?? "auto";
  } catch {
    return "auto";
  }
};
let appearance = readAppearance();
/** One in the header, and one in the drawer that a phone shows. */
const themeSwitchers = document.querySelectorAll<HTMLElement & { value: string }>(".theme");

function applyAppearance() {
  const root = document.documentElement;
  const automatic = root.dataset.theme ?? (systemDark.matches ? "dark" : "light");
  const shown = appearance === "auto" ? automatic : appearance;
  if (root.dataset.acmeAppearance !== shown) root.dataset.acmeAppearance = shown;
  for (const switcher of themeSwitchers) switcher.value = appearance;
}
function chooseAppearance(event: Event) {
  const { action, value } = (event as CustomEvent<{ action: string; value: string }>).detail;
  if (action !== "appearance") return;
  appearance = value;
  try {
    localStorage.setItem(APPEARANCE, value);
  } catch {
    // The choice lasts for this visit only.
  }
  applyAppearance();
}
for (const switcher of themeSwitchers) switcher.addEventListener("acme-request", chooseAppearance);
systemDark.addEventListener("change", applyAppearance);
new MutationObserver(applyAppearance).observe(document.documentElement, { attributeFilter: ["data-theme"] });
applyAppearance();

// The whole list for an export, also the part that filters hide

addEventListener("claude:export", (event) => {
  const rows = worked().map((todo) => ({
    ID: todo.id,
    "To-do": todo.title,
    Status: todo.status,
    Category: todo.category,
    Priority: todo.priority,
    Due: todo.due,
    "Waiting on": todo.waitingOn,
    "Blocked by": todo.openBlockers.join(", "),
    Steps: todo.steps.map((step) => `[${step.done ? "x" : " "}] ${step.id} ${step.text}`).join("; "),
    Links: todo.links.map((link) => `${link.text}: ${link.url}`).join("; "),
    Notes: todo.notes,
  }));
  (event as CustomEvent<{ setRows(selector: string, rows: object[]): void }>).detail.setRows("#list", rows);
});

// Reading the list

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
    if (snapshot.exists) store.list = snapshot.data() as unknown as ListFacts;
    arrived();
  }, failed);
  db.collection("todos").onSnapshot((snapshot) => {
    // An empty answer from the cache can mean that the real one is still on its way.
    if (!snapshot.docs.length && snapshot.metadata?.fromCache) return;
    store.todos = snapshot.docs.map((doc) => doc.data() as unknown as Todo);
    arrived();
  }, failed);
  db.collection("ticks").onSnapshot((snapshot) => {
    store.ticks = new Map(snapshot.docs.map((doc) => [doc.id, doc.data() as unknown as SavedTick]));
    draw();
  }, failed);
  db.doc("meta/sync").onSnapshot((snapshot) => {
    if (snapshot.exists) store.startedAt = String(snapshot.data().startedAt ?? "");
    draw();
  }, failed);
  db.doc("meta/history").onSnapshot((snapshot) => {
    if (!snapshot.exists) return;
    const { rows = [], hasOlder = false } = snapshot.data();
    store.history = rows as HistoryRow[];
    store.hasOlder = Boolean(hasOlder);
    draw();
  }, failed);
  connectors = await findConnectors();
  draw();
}

followAddress();
void start();
