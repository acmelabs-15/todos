/** The page: it holds what it read and what the person chose, and draws the list from both. */
import { asTodo, isTodoId } from "../../scripts/list";
import type { Change, Todo } from "../../scripts/list";
import { namesOf, orderOf, todoOf, workOut } from "../../scripts/todo-rules";
import type { Status, WorkedTodo } from "../../scripts/todo-rules";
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
  withoutStatuses,
} from "./arrange";
import type { Filter, Sort } from "./arrange";
import { arrowsOf } from "./arrows";
import { createBoard } from "./board";
import { createCardList } from "./card-list";
import { createChanges } from "./changes";
import { drawChoiceMenu, followChoiceMenu } from "./choice-menu";
import { findDatabase, findRoom } from "./claude";
import type { DrawContext } from "./context";
import { followContextMenu } from "./context-menu";
import { drawDetail } from "./detail-view";
import { redrawDialogs } from "./dialog";
import { follow } from "./documents";
import type { About } from "./documents";
import { $, fill, h, part, PHONE, setText } from "./dom";
import type { Openable } from "./dom";
import { effectsOf } from "./effects";
import { exportRows } from "./export-rows";
import {
  categoryAddress,
  categoryIn,
  drawCategories,
  drawFilterMenu,
  followFilterMenu,
} from "./filters";
import { createHistory, updateHistory, wholeHistory } from "./history";
import { createMap } from "./map";
import {
  ALL_DONE,
  drawEmpty,
  drawNotice,
  NO_ARROWS,
  NO_TODOS,
  noMatches,
  noticeFor,
} from "./messages";
import { moveTo } from "./moves";
import { createNote } from "./note";
import { closeSidebar, followSidebar } from "./sidebar";
import { followToasts, toast } from "./toast";

const LOAD_LIMIT_MS = 10_000;
/** How long the placeholders wait for the design system. After that the list shows as plain text, which can be read. */
const COMPONENTS_LIMIT_MS = 4000;

type View = "list" | "status" | "deps";
const VIEWS: Record<View, { name: string; icon: string }> = {
  list: { name: "List", icon: "acme-view-list-icon" },
  status: { name: "Status", icon: "acme-view-kanban-icon" },
  deps: { name: "Deps", icon: "acme-account-tree-icon" },
};

/** What the page read. */
const store = {
  list: undefined as About | undefined,
  todos: undefined as Todo[] | undefined,
  damaged: [] as string[],
  cantRead: false,
  isOld: false,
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
  /** The to-do that was refused a status, while the message about it is open, and how to close that. */
  refused: undefined as { id: string; status: Status; close: () => void } | undefined,
  /** Set once and kept while the person works, so that no card moves under the pointer. */
  order: [] as string[],
};

const note = createNote();
const changes = createChanges(() => draw());
/** The to-dos as the database has them, or as they would be with more changes. */
const worked = (more: Change[] = []) => workOut(store.todos ?? [], more);
const open = (id: string) => {
  location.hash = id;
};

const actions = createActions({
  todos: worked,
  after: worked,
  save(made, reverts) {
    const inSight = new Set(arrange(worked(), look.order, shownFilter()).open.map(({ id }) => id));
    for (const { id } of made) {
      if (inSight.has(todoOf(id))) {
        look.filter.keep.add(todoOf(id));
      }
    }
    if (made.some(({ id }) => todoOf(id) === look.refused?.id)) {
      look.refused?.close();
    }
    return changes.save(made, worked(), reverts);
  },
  about: () => store.list ?? { categories: [], tags: [] },
  today: () => today(),
  refuse(id, status, reason) {
    look.refused?.close();
    const closed = () => {
      look.refused = undefined;
      draw();
    };
    const close = toast({ description: reason, variant: "error", duration: 0 }, { closed });
    look.refused = close ? { id, status, close } : undefined;
  },
  draw: () => draw(),
});
const cards = createCardList($("list"), actions);
const board = createBoard($("list"), {
  closed: look.closed,
  whole: new Set(),
  can: (id, status) => {
    const todo = worked().find((each) => each.id === id);
    return todo !== undefined && moveTo(todo, status, worked) !== undefined;
  },
  drop: actions.setStatus,
  draw: () => draw(),
});
const map = createMap($("list"), actions, open);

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
    return board.draw(byLane(all, categories), context);
  }
  const found = arrowsOf(worked(), all);
  if (found.arrows.length) {
    return map.draw(found, look.filter.category);
  }
  leaveView();
  drawEmpty($("list"), NO_ARROWS);
}

/** The list in the view that is chosen, or why it is empty. */
function drawList({ categories }: About, todos: WorkedTodo[], context: DrawContext) {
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
  const hasFilters = Boolean(
    look.filter.category || activeFilters(look.filter, look.view === "list").length,
  );
  if (hasSearch || hasFilters) {
    return drawEmpty(root, noMatches(hasSearch, hasFilters), clearFilters);
  }
  drawEmpty(root, ALL_DONE, () => narrow({ statuses: [] }));
}

function drawOpenDetail(todos: WorkedTodo[], context: DrawContext) {
  const drawer = $<Openable>("detail");
  const todo = todos.find((each) => each.id === look.detail);
  if (todo) {
    drawDetail(drawer, { ...context, ...related(todos, todo.id), todo }, actions);
  }
  if (drawer.open !== Boolean(todo)) {
    drawer.open = Boolean(todo);
  }
}

function drawToolbar({ tags }: About, todos: WorkedTodo[]) {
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
    { tags: tags.filter((tag) => used.has(tag)), hasStatuses: look.view !== "status" },
    narrow,
  );
}

function drawSidebar({ categories }: About, todos: WorkedTodo[]) {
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

function drawHistory(about: About, todos: WorkedTodo[], context: DrawContext) {
  if ($<Openable>("history").open) {
    const { names, effects, timeZone, today: day } = context;
    updateHistory(part($("history"), ".history-rows"), {
      items: wholeHistory(todos, asTodo(about)),
      isWhole: true,
      owner: "list",
      names,
      effects,
      timeZone,
      today: day,
    });
  }
}

/** Working out what each action did to others takes a while in a long list, and only a History shows it. */
const isHistoryOpen = () => Boolean(look.detail) || $<Openable>("history").open;

/** Takes the placeholders away. */
function stopLoading() {
  $("main").removeAttribute("aria-busy");
  setText($("loading"), "");
}

function draw() {
  if (!look.ready) {
    return;
  }
  const { list, damaged, cantRead, isOld, isSlow } = store;
  const todos = worked();
  drawNotice(
    $("notice"),
    noticeFor(
      {
        cantRead,
        isOld,
        isSlow,
        damaged,
        hasFailed: changes.hasFailed,
        isSaveSlow: changes.isSlow,
        todos,
      },
      open,
    ),
  );
  if (cantRead) {
    // Nothing more will come, so nothing stands in for it.
    for (const id of ["list", "categories"]) {
      $(id).replaceChildren();
    }
    return stopLoading();
  }
  if (!list || !store.todos) {
    return;
  }
  stopLoading();
  // Claude can give the list another name, and the one in the page's code stays the old one.
  for (const heading of document.querySelectorAll(".identity acme-heading")) {
    setText(heading, list.title || heading.textContent);
  }

  const placed = new Set(look.order);
  if (todos.some((todo) => !placed.has(todo.id))) {
    look.order = orderOf(todos);
  }
  const names = namesOf(todos);
  const context: DrawContext = {
    names,
    today: today(),
    timeZone: list.timeZone,
    saving: changes.saving,
    refused: look.refused,
    effects: isHistoryOpen() ? effectsOf(store.todos) : [],
  };
  drawList(list, todos, context);
  drawOpenDetail(todos, context);
  redrawDialogs();
  drawToolbar(list, todos);
  drawSidebar(list, todos);
  drawHistory(list, todos, context);
}

// What the person looks at

/** A filter counts only in a view that has the button to change it. */
function shownFilter() {
  if (look.view === "deps") {
    return withoutMenu(look.filter);
  }
  return look.view === "status" ? withoutStatuses(look.filter) : look.filter;
}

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

/** No filters, and the one that the view doesn't have as the person left it. */
const cleared = () =>
  look.view === "list" ? everything : { ...everything, statuses: look.filter.statuses };

function clearFilters() {
  $<HTMLElement & { value: string }>("search").value = "";
  narrow(look.view === "deps" ? { category: "", query: "" } : cleared());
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
  note.update(store.todos, look.detail);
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
      narrow({ ...cleared(), category: look.filter.category, query: look.filter.query });
    }
  });
  $("detail").addEventListener("acme-open-change", (event) => {
    if (event.target === $("detail") && !(event as CustomEvent<{ open: boolean }>).detail.open) {
      location.hash = categoryAddress(look.filter.category);
    }
  });
  const historySearch = $<HTMLElement & { value: string }>("history-search");
  $("history").append(createHistory(historySearch, actions.revert, true));
  $("show-history").addEventListener("click", () => {
    historySearch.value = "";
    $<Openable>("history").open = true;
    draw();
  });
  const help = $<Openable>("help");
  $("show-help").addEventListener("click", () => {
    help.open = true;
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
      store.isOld = false;
    }
    draw();
  };
  follow(db, {
    about(about) {
      const isFirst = !store.list;
      store.list = about;
      // Only now is it known which category the address means.
      if (isFirst) {
        followAddress();
      }
      arrived();
    },
    todos({ todos, damaged }) {
      Object.assign(store, { todos, damaged });
      note.update(todos, look.detail);
      arrived();
    },
    failed(error) {
      console.warn("The list could not be read:", error);
      store.isOld = Boolean(store.list && store.todos);
      store.cantRead = !store.isOld;
      draw();
    },
  });
  changes.connect(db);
}

async function tellClaude() {
  const room = await findRoom();
  if (room) {
    note.connect(room);
  }
}

followPerson();
followAddress();
void componentsReady();
void readList();
void tellClaude();
