/** The page: it holds what it read and what the person chose, and draws the list from both. */
import { ids } from "../../scripts/doc-format";
import { isTodoId } from "../../scripts/list";
import type { Change, HistoryDocument, ListDocument, Todo } from "../../scripts/list";
import { orderOf, todoOf, workOut } from "../../scripts/todo-rules";
import type { WorkedTodo } from "../../scripts/todo-rules";
import { createActions } from "./actions";
import { followAppearance } from "./appearance";
import {
  activeFilters,
  arrange,
  byLane,
  cardGroups,
  everything,
  related,
  sortName,
  withoutMenu,
} from "./arrange";
import type { Filter, Sort } from "./arrange";
import { redrawBlockDialog } from "./block-dialog";
import { createBoard } from "./board";
import { createCardList } from "./card-list";
import { createChanges } from "./changes";
import { drawChoiceMenu, followChoiceMenu } from "./choice-menu";
import { findDatabase } from "./claude";
import type { DrawContext } from "./context";
import { followContextMenu } from "./context-menu";
import { drawDetail } from "./detail-view";
import { follow } from "./documents";
import { $, fill, h, part, PHONE, setText } from "./dom";
import type { Openable } from "./dom";
import { exportRows } from "./export-rows";
import {
  categoryAddress,
  categoryIn,
  drawCategories,
  drawFilterMenu,
  followFilterMenu,
} from "./filters";
import { createHistory, nameIds, updateHistory } from "./history";
import { arrows, createMap } from "./map";
import {
  ALL_DONE,
  drawEmpty,
  drawNotice,
  drawSync,
  NO_ARROWS,
  NO_TODOS,
  noMatches,
  noticeFor,
  syncLook,
  tellFailure,
} from "./messages";
import type { SyncNews } from "./messages";
import { closeSidebar, followSidebar } from "./sidebar";
import { followToasts } from "./toast";

const LOAD_LIMIT_MS = 10_000;
/** How long the placeholders wait for the design system. After that the list shows as plain text, which can be read. */
const COMPONENTS_LIMIT_MS = 4000;
/** How many changes the recent history shows. */
const RECENT_ROWS = 50;

type View = "list" | "status" | "deps";
const VIEWS: Record<View, { name: string; icon: string }> = {
  list: { name: "List", icon: "acme-view-list-icon" },
  status: { name: "Status", icon: "acme-view-kanban-icon" },
  deps: { name: "Deps", icon: "acme-account-tree-icon" },
};

/** What the page read. */
const store = {
  list: undefined as ListDocument | undefined,
  todos: undefined as Todo[] | undefined,
  damaged: [] as string[],
  history: { rows: [], hasOlder: false } as HistoryDocument,
  cantRead: false,
  isSlow: false,
};

/** What the person looks at. */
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
};

const changes = createChanges(() => draw());
const worked = (more: Change[] = []) => workOut(store.todos ?? [], [...changes.waiting(), ...more]);
const open = (id: string) => {
  location.hash = id;
};
const startRun = () => {
  void changes.startRun(store.list);
};

const actions = createActions({
  todos: worked,
  after: worked,
  waiting: changes.waiting,
  save(made) {
    const inSight = new Set(arrange(worked(), look.order, shownFilter()).open.map(({ id }) => id));
    for (const { id } of made) {
      if (inSight.has(todoOf(id))) {
        look.filter.keep.add(todoOf(id));
      }
    }
    changes.save(made, { todos: store.todos ?? [], list: store.list });
  },
  draw: () => draw(),
});
const cards = createCardList($("list"), actions);
const board = createBoard($("list"), { closed: look.closed, draw: () => draw() });
const map = createMap($("list"), open);

/** Hands the place of the list over to another view or a message. */
function leaveView() {
  for (const view of [cards, board, map]) {
    view.leave();
  }
}

// Drawing

const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: store.list?.timeZone || undefined }).format(
    new Date(),
  );

function drawView(shown: ReturnType<typeof arrange>, categories: string[], context: DrawContext) {
  if (look.view === "list") {
    return cards.draw(cardGroups(shown, look.sort, look.filter.category), context);
  }
  const all = [...shown.open, ...shown.done];
  if (look.view === "status") {
    return board.draw(byLane(all, categories, look.filter.statuses), context);
  }
  const found = arrows(all);
  if (found.edges.length) {
    return map.draw(found, all.length);
  }
  leaveView();
  drawEmpty($("list"), NO_ARROWS);
}

/** The list in the view that is chosen, or why it is empty. */
function drawList({ categories }: ListDocument, todos: WorkedTodo[], context: DrawContext) {
  const shown = arrange(todos, look.order, shownFilter());
  if (shown.open.length + shown.done.length) {
    return drawView(shown, categories, context);
  }
  leaveView();
  const root = $("list");
  if (!todos.length) {
    return drawEmpty(root, NO_TODOS);
  }
  const hasSearch = Boolean(look.filter.query.trim());
  const hasFilters = Boolean(look.filter.category || activeFilters(shownFilter()).length);
  if (hasSearch || hasFilters) {
    return drawEmpty(root, noMatches(hasSearch, hasFilters), clearFilters);
  }
  drawEmpty(root, ALL_DONE, () => narrow({ statuses: [] }));
}

function drawOpenDetail(todos: WorkedTodo[], context: DrawContext) {
  const drawer = $<Openable>("detail");
  const todo = todos.find((each) => each.id === look.detail);
  if (todo) {
    const history = store.history.rows.filter((row) =>
      ids(row.id).some((id) => todoOf(id) === todo.id),
    );
    drawDetail(
      drawer,
      { ...context, ...related(todos, todo.id), todo, history, hasOlder: store.history.hasOlder },
      actions,
    );
  }
  if (drawer.open !== Boolean(todo)) {
    drawer.open = Boolean(todo);
  }
}

function drawToolbar({ tags }: ListDocument, todos: WorkedTodo[]) {
  $("sort").hidden = look.view !== "list";
  $("filters").hidden = look.view === "deps";
  drawChoiceMenu($("sort"), look.sort, `Sorted by ${sortName(look.sort)}`);
  const { name, icon } = VIEWS[look.view];
  fill(part($("view-menu"), ".now"), icon, h(icon));
  drawChoiceMenu($("view-menu"), look.view, `View: ${name}`);
  const used = new Set(todos.flatMap((todo) => todo.tags));
  drawFilterMenu(
    $("filters"),
    look.filter,
    tags.filter((tag) => used.has(tag)),
    narrow,
  );
}

function drawSidebar({ categories }: ListDocument, todos: WorkedTodo[]) {
  const countOpen = (name: string) =>
    todos.filter((todo) => todo.category === name && todo.status !== "Done").length;
  drawCategories(
    $("categories"),
    $("chosen-category"),
    categories.map((name) => ({ name, open: countOpen(name) })),
    look.filter.category,
    (address) => {
      closeSidebar();
      location.hash = address;
    },
  );
}

function drawRecent({ names }: DrawContext) {
  const { rows, hasOlder } = store.history;
  if ($<Openable>("recent").open) {
    updateHistory(
      $("recent"),
      rows.slice(0, RECENT_ROWS),
      (row) => nameIds(row.id, names),
      rows.length > RECENT_ROWS || hasOlder,
    );
  }
}

let timer: ReturnType<typeof setTimeout> | undefined;

/** Shows how the sync stands, and wakes the page when it has to act again. */
function drawSyncState() {
  const state = changes.state(store.list);
  const news: SyncNews = {
    state,
    list: store.list,
    changes: changes.waiting().length,
    isSaving: changes.saving.size > 0,
    saveFailed: changes.saveFailed,
    isStarting: changes.isStarting,
  };
  $("sync").hidden = false;
  drawSync($("sync"), $("sync-said"), syncLook(news));
  tellFailure(news, startRun);
  clearTimeout(timer);
  if ("wakeAt" in state) {
    timer = setTimeout(
      state.name === "waiting" ? startRun : draw,
      Math.max(0, state.wakeAt - Date.now()),
    );
  }
}

/** Takes the placeholders away. */
function stopLoading() {
  $("main").removeAttribute("aria-busy");
  setText($("loading"), "");
}

function draw() {
  if (!look.ready) {
    return;
  }
  const { list, damaged, cantRead, isSlow } = store;
  const todos = worked();
  drawNotice(
    $("notice"),
    noticeFor({ cantRead, isSlow, damaged, saveFailed: changes.saveFailed, todos }, open),
  );
  if (cantRead) {
    // Nothing more will come, so nothing stands in for it.
    for (const id of ["list", "categories"]) {
      $(id).replaceChildren();
    }
    $("sync").hidden = true;
    return stopLoading();
  }
  if (!list || !store.todos) {
    return;
  }
  stopLoading();

  const placed = new Set(look.order);
  if (todos.some((todo) => !placed.has(todo.id))) {
    look.order = orderOf(todos);
  }
  const names = new Map(
    todos.flatMap((todo) => [
      [todo.id, todo.title] as const,
      ...todo.steps.map((step) => [step.id, step.text] as const),
    ]),
  );
  const context: DrawContext = { names, today: today(), saving: changes.saving };
  drawList(list, todos, context);
  drawOpenDetail(todos, context);
  redrawBlockDialog();
  drawToolbar(list, todos);
  drawSidebar(list, todos);
  drawRecent(context);
  drawSyncState();
}

// What the person looks at

/** A filter counts only in a view that has the button to change it. */
const shownFilter = () => (look.view === "deps" ? withoutMenu(look.filter) : look.filter);

function narrow(filter: Partial<Filter>) {
  // Changed to-dos stay in place only while the person looks at the same list.
  look.filter = { ...look.filter, ...filter, keep: new Set() };
  look.order = [];
  toTop();
  closeSidebar();
  if (!look.detail) {
    history.replaceState(null, "", categoryAddress(look.filter.category));
  }
  draw();
}

function clearFilters() {
  $<HTMLElement & { value: string }>("search").value = "";
  narrow(look.view === "deps" ? { category: "", query: "" } : everything);
}

/** Another order or other filters start at the top again. */
const toTop = () => look.view === "list" && scrollTo({ top: 0, behavior: "instant" });

function chooseView(view: View) {
  look.view = view;
  $<HTMLElement & { value: string }>("view").value = view;
  leaveView();
  $("list").replaceChildren();
  document.body.dataset.view = look.view;
  draw();
}

/** The address names the open detail or the category, so that links, Back and bookmarks work. */
function followAddress() {
  const address = location.hash.slice(1);
  look.detail = isTodoId(address) ? address : "";
  const category = categoryIn(address, store.list?.categories ?? []);
  if (category === undefined || category === look.filter.category) {
    return draw();
  }
  narrow({ category });
}

function followPerson() {
  followAppearance();
  followToasts();
  followSidebar();
  followFilterMenu($("filters"));
  followChoiceMenu($("sort"), (sort) => {
    look.sort = sort as Sort;
    toTop();
    draw();
  });
  followChoiceMenu($("view-menu"), (view) => chooseView(view as View));
  followContextMenu($("context") as HTMLElement & { disabled: boolean }, {
    todo: (id) => worked().find((todo) => todo.id === id),
    setStatus: actions.setStatus,
    open,
  });
  addEventListener("hashchange", followAddress);
  matchMedia(PHONE).addEventListener("change", draw);
  $("view").addEventListener("acme-change", (event) =>
    chooseView((event as CustomEvent<{ value: View }>).detail.value),
  );
  $("search").addEventListener("acme-input", (event) =>
    narrow({ query: (event as CustomEvent<{ value: string }>).detail.value }),
  );
  $("filters").addEventListener("acme-request", (event) => {
    const { action, value } = (event as CustomEvent<{ action: string; value?: string }>).detail;
    if (action === "select" && value === "clear") {
      narrow({ ...everything, category: look.filter.category, query: look.filter.query });
    }
  });
  $("detail").addEventListener("acme-open-change", (event) => {
    if (event.target === $("detail") && !(event as CustomEvent<{ open: boolean }>).detail.open) {
      location.hash = categoryAddress(look.filter.category);
    }
  });
  part($("recent"), ".past").append(...createHistory());
  $("show-recent").addEventListener("click", () => {
    $<Openable>("recent").open = true;
    draw();
  });
  $("sync-now").addEventListener("click", startRun);
  $("sync-close").addEventListener("click", () => {
    $<Openable>("sync").open = false;
  });
  // Leaving the page should not leave changes behind.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && changes.madeAny && changes.state(store.list).name === "waiting") {
      startRun();
    }
  });
  addEventListener("claude:export", (event) =>
    (event as CustomEvent<{ setRows: (selector: string, rows: object[]) => void }>).detail.setRows(
      "#list",
      exportRows(worked()),
    ),
  );
}

// Loading

async function componentsReady() {
  const missing = new Set(
    [...document.querySelectorAll(":not(:defined)")].map((element) => element.localName),
  );
  const defined = [...missing, "acme-button", "acme-badge"].map((name) =>
    customElements.whenDefined(name),
  );
  const limit = Promise.withResolvers();
  setTimeout(limit.resolve, COMPONENTS_LIMIT_MS);
  await Promise.race([Promise.all(defined), limit.promise]);
  look.ready = true;
  draw();
}

async function readList() {
  const slow = setTimeout(() => {
    store.isSlow = !store.todos;
    draw();
  }, LOAD_LIMIT_MS);
  const db = await findDatabase();
  if (!db) {
    clearTimeout(slow);
    store.cantRead = true;
    return draw();
  }
  const arrived = () => {
    if (store.list && store.todos) {
      clearTimeout(slow);
      store.isSlow = false;
      store.cantRead = false;
    }
    draw();
  };
  follow(db, {
    list(list) {
      const isFirst = !store.list;
      store.list = list;
      // Only now is it known which category the address means.
      if (isFirst) {
        followAddress();
      }
      arrived();
    },
    todos({ todos, damaged }) {
      Object.assign(store, { todos, damaged });
      arrived();
    },
    changes: changes.hearChanges,
    run: changes.hearRun,
    history(history) {
      store.history = history;
      draw();
    },
    failed(error) {
      console.warn("The list could not be read:", error);
      store.cantRead = !store.todos;
      draw();
    },
  });
  await changes.connect(db);
}

followPerson();
followAddress();
void componentsReady();
void readList();
