import type { Parts } from "../../scripts/documents";
/** The page: it holds what it read and what the person chose, and draws the list from both. */
import { asTodo, isTodoId } from "../../scripts/list";
import type { Change, Todo } from "../../scripts/list";
import { namesOf, todoOf, workOut } from "../../scripts/todo-rules";
import type { Status, WorkedTodo } from "../../scripts/todo-rules";
import { createActions } from "./actions";
import { followAppearance } from "./appearance";
import { activeFilters, arrange, cleared, everything, shownIn } from "./arrange";
import type { Filter, View } from "./arrange";
import { arrowsOf } from "./arrows";
import { createBackups } from "./backups";
import { related } from "./blockers";
import { createBoard } from "./board";
import { createCardList } from "./card-list";
import { createChanges } from "./changes";
import { drawChoiceMenu, followChoiceMenu } from "./choice-menu";
import { findDatabase, findDownloads, findRoom } from "./claude";
import type { DrawContext } from "./context";
import { followContextMenu } from "./context-menu";
import { drawDetail } from "./detail-view";
import { redrawDialogs } from "./dialog";
import { follow } from "./documents";
import type { About } from "./documents";
import { $, focusTodo, followBands, part, setText } from "./dom";
import type { Openable } from "./dom";
import { effectsOf } from "./effects";
import { followExport } from "./export-dialog";
import { exportRows } from "./export-rows";
import {
  categoryAddress,
  categoryIn,
  drawCategories,
  drawFilterMenu,
  followFilterMenu,
} from "./filters";
import { createHistory, updateHistory, wholeHistory } from "./history";
import { byLane, groupingSays } from "./lanes";
import type { Grouping } from "./lanes";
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
import { canWrite, guarded, isNewer } from "./newer";
import { createNote } from "./note";
import { closeSidebar, followSidebar } from "./sidebar";
import { cardGroups, placesOf, sortSays, withNew } from "./sorts";
import type { Place, Sort } from "./sorts";
import { clearToasts, followToasts, toast } from "./toast";
import { followPointer, hushWhileOpen } from "./tooltips";

const LOAD_LIMIT_MS = 10_000;
/** How long the placeholders wait for the design system. After that the list shows as plain text, which can be read. */
const COMPONENTS_LIMIT_MS = 4000;

const VIEW_NAMES: Record<View, string> = { list: "List", status: "Status", deps: "Deps" };

/** What the page read. */
const store = {
  list: undefined as About | undefined,
  todos: undefined as Todo[] | undefined,
  damaged: [] as string[],
  /** The same as it stands in the database, by ID. The list itself is `list`. */
  documents: new Map<string, Parts>(),
  cantRead: false,
  isOld: false,
  isSlow: false,
  /** The format of the list, once read. The page writes nothing before, nor to a list that is newer than it knows. */
  format: undefined as number | undefined,
};

/** The order to do things in. */
const FIRST_SORT: Sort = { by: "priority", order: "ascending" };

/** What the person looks at. */
const look = {
  /** The components are here, or the page has waited long enough for them. */
  ready: false,
  view: "list" as View,
  sort: FIRST_SORT,
  /** What the lanes of the Status view are. */
  grouping: "category" as Grouping,
  /** The to-do whose detail is open, or blank. */
  detail: "",
  filter: { ...everything, keep: new Set<string>() },
  /** The to-do that was refused a status, while the message about it is open, and how to close that. */
  refused: undefined as { id: string; status: Status; close: () => void } | undefined,
  /** Worked out once for a day and kept while the person works, so that no card moves under the pointer. */
  places: [] as Place[],
  placedOn: "",
};

const note = createNote();
const backups = createBackups(() => store);
const changes = createChanges(
  () => draw(),
  (id) => {
    void backups.save(id);
  },
);
/** The to-dos as the database has them, or as they would be with more changes. */
const worked = (more: Change[] = []) => workOut(store.todos ?? [], more);
const open = (id: string) => {
  location.hash = id;
};

const actions = createActions({
  todos: worked,
  after: worked,
  save(made, reverts) {
    const inSight = new Set(arrange(worked(), look.places, shownFilter()).open.map(({ id }) => id));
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
const board = createBoard($("list"), actions);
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
    return cards.draw(cardGroups(shown, look.places), context);
  }
  const all = [...shown.open, ...shown.done];
  if (look.view === "status") {
    return board.draw(byLane(all, look.grouping, { categories, today: today() }), context);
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
  const shown = arrange(todos, look.places, shownFilter());
  if (shown.open.length + shown.done.length) {
    return drawView(shown, categories, context);
  }
  leaveView();
  const root = $("list");
  if (!todos.length) {
    return drawEmpty(root, NO_TODOS);
  }
  const hasSearch = Boolean(look.filter.query.trim());
  const hasFilters = Boolean(look.filter.category || activeFilters(look.filter, look.view).length);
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
  $("group").hidden = look.view !== "status";
  $("filters").hidden = look.view === "deps";
  drawChoiceMenu($("sort"), sortSays(look.sort), look.sort.by, look.sort.order);
  drawChoiceMenu($("group"), groupingSays[look.grouping], look.grouping);
  drawChoiceMenu($("view-menu"), `View: ${VIEW_NAMES[look.view]}`, look.view);
  const used = new Set(todos.flatMap((todo) => todo.tags));
  if (look.view !== "deps") {
    drawFilterMenu(
      $("filters"),
      look.filter,
      { tags: tags.filter((tag) => used.has(tag)), view: look.view },
      narrow,
    );
  }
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
        isNewer: isNewer(store.format),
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

  // Only the List view has the button to sort.
  const sort = look.view === "list" ? look.sort : FIRST_SORT;
  look.places =
    look.places.length && look.placedOn === today()
      ? withNew(look.places, todos, sort, today())
      : placesOf(todos, sort, today());
  look.placedOn = today();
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

const shownFilter = () => shownIn(look.view, look.filter);

/** Puts every to-do where it belongs now. One that changed keeps its place only while the person looks at the same list. */
function startAgain() {
  look.filter = { ...look.filter, keep: new Set() };
  look.places = [];
}

function narrow(filter: Partial<Filter>) {
  look.filter = { ...look.filter, ...filter };
  startAgain();
  toTop();
  closeSidebar();
  if (!look.detail) {
    history.replaceState(null, "", categoryAddress(look.filter.category));
  }
  draw();
}

function clearFilters() {
  $<HTMLElement & { value: string }>("search").value = "";
  narrow(cleared(look.filter, look.view));
}

/** Another order or other filters start at the top again. */
const toTop = () => look.view === "list" && scrollTo({ top: 0, behavior: "instant" });

function chooseView(view: View) {
  // A message is about what the person did in the view that they leave.
  clearToasts();
  look.view = view;
  startAgain();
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
  followPointer();
  followAppearance();
  followToasts();
  followSidebar();
  followFilterMenu($("filters"));
  followChoiceMenu($("sort"), (chosen) => {
    look.sort =
      chosen === "ascending" || chosen === "descending"
        ? { ...look.sort, order: chosen }
        : { ...look.sort, by: chosen as Sort["by"] };
    narrow({});
  });
  followChoiceMenu($("group"), (grouping) => {
    look.grouping = grouping as Grouping;
    draw();
  });
  followChoiceMenu($("view-menu"), (view) => chooseView(view as View));
  followContextMenu($("context") as HTMLElement & { disabled: boolean }, {
    todo: (id) => worked().find((todo) => todo.id === id),
    setStatus: actions.setStatus,
    open,
  });
  addEventListener("hashchange", followAddress);
  followBands(draw);
  $("view").addEventListener("acme-change", (event) =>
    chooseView((event as CustomEvent<{ value: View }>).detail.value),
  );
  $("search").addEventListener("acme-input", (event) =>
    narrow({ query: (event as CustomEvent<{ value: string }>).detail.value }),
  );
  $("filters").addEventListener("acme-request", (event) => {
    const { action, value } = (event as CustomEvent<{ action: string; value?: string }>).detail;
    if (action === "select" && value === "clear") {
      narrow({
        ...cleared(look.filter, look.view),
        category: look.filter.category,
        query: look.filter.query,
      });
    }
  });
  $("detail").addEventListener("acme-open-change", (event) => {
    if (event.target === $("detail") && !(event as CustomEvent<{ open: boolean }>).detail.open) {
      location.hash = categoryAddress(look.filter.category);
    }
  });
  $("detail").addEventListener("acme-after-close", ({ target }) => {
    if (target === $("detail")) {
      focusTodo($("detail").dataset.todo ?? "");
    }
  });
  const historySearch = $<HTMLElement & { value: string }>("history-search");
  $("history").append(createHistory(historySearch, actions.revert, true));
  $("show-history").addEventListener("click", () => {
    historySearch.value = "";
    $<Openable>("history").open = true;
    draw();
  });
  hushWhileOpen($("show-history"), $("history"));
  const help = $<Openable>("help");
  $("show-help").addEventListener("click", () => {
    help.open = true;
  });
  hushWhileOpen($("show-help"), help);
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
  const found = await findDatabase();
  if (!found) {
    clearTimeout(slow);
    store.cantRead = true;
    return draw();
  }
  const db = guarded(found, () => canWrite(store.format));
  const arrived = () => {
    if (store.list && store.todos) {
      backups.connect(db);
      clearTimeout(slow);
      store.isSlow = false;
      store.cantRead = false;
      store.isOld = false;
    }
    draw();
  };
  follow(db, {
    about(about, data) {
      const isFirst = !store.list;
      store.list = about;
      store.documents.set("list", data);
      // Only now is it known which category the address means.
      if (isFirst) {
        followAddress();
      }
      arrived();
    },
    todos({ todos, damaged }, stored) {
      Object.assign(store, { todos, damaged });
      for (const { id, data } of stored) {
        store.documents.set(id, data);
      }
      note.update(todos, look.detail);
      arrived();
    },
    format(format) {
      if (format !== store.format) {
        store.format = format;
        draw();
      }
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

/** Without a way to save a file, the page has no button for it. */
async function offerExport() {
  const downloads = await findDownloads();
  if (downloads) {
    followExport(downloads, () => store.list && { about: store.list, todos: worked() });
  }
}

followPerson();
followAddress();
void componentsReady();
void readList();
void tellClaude();
void offerExport();
