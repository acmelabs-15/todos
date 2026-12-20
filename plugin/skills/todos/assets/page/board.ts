/** The Status view, a board: a table with a column for each status and a lane for each group. */
import {
  defaultRangeExtractor,
  observeWindowOffset,
  observeWindowRect,
  Virtualizer,
  windowScroll,
} from "@tanstack/virtual-core";
import type { VirtualizerOptions } from "@tanstack/virtual-core";

import { STATUSES } from "../../scripts/todo-rules";
import type { Status, WorkedTodo } from "../../scripts/todo-rules";
import { createPriorityMenu, updatePriorityMenu } from "./badge-menus";
import { withFocused } from "./card-list";
import type { DrawContext, TodoActions } from "./context";
import { dueOf } from "./dates";
import {
  createSpares,
  focusTodo,
  h,
  keyed,
  keyedParts,
  markOf,
  noted,
  part,
  setAttribute,
  setHidden,
  setText,
} from "./dom";
import { letDrag, letDrop } from "./drag";
import type { Dropping } from "./drag";
import { latest } from "./lanes";
import type { Lane } from "./lanes";
import { createDue, statusMark, updateDue } from "./marks";
import { createSteps, updateSteps } from "./steps";
import { hushTooltip } from "./tooltips";

const createCount = () => h("acme-badge", { class: "count", size: "small", contrast: "low" });

/** What each card shows now. */
const shows = new WeakMap<HTMLElement, { todo: WorkedTodo; context: DrawContext }>();

const createFact = (name: string, value: HTMLElement) =>
  h("div", { class: `${name.toLowerCase()}-fact` }, h("dt", {}, name), h("dd", {}, value));

/** A card is built like a card in the List view, with the due date and the priority as its facts (DEC-062). */
function updateFacts(card: HTMLElement) {
  const { todo, context } = noted(shows, card);
  const isDone = todo.status === "Done";
  const due = isDone ? undefined : dueOf(todo, context.today);
  const dueFact = part(card, ".due-fact");
  setHidden(dueFact, !due);
  if (due) {
    // The card has no room for the date in brackets, and the name Due says the rest.
    updateDue(part(dueFact, "acme-badge"), { ...due, text: due.short });
  }
  setHidden(part(card, ".priority-fact"), isDone);
  // A done to-do has no due date either.
  setHidden(part(card, ".facts"), isDone);
  updatePriorityMenu(part(card, ".priority-menu"), todo);
  updateSteps(part(card, ".steps"), todo, context);
}

function createBoardCard(actions: TodoActions) {
  const facts = h(
    "acme-data-list",
    { class: "facts", size: "small" },
    h(
      "dl",
      {},
      createFact("Due", createDue()),
      createFact("Priority", createPriorityMenu(actions)),
    ),
  );
  const card = h(
    "li",
    {},
    h(
      "acme-card",
      {},
      h(
        "acme-card-body",
        {},
        // The gap is the only space between the parts of a card, as on a list card.
        h(
          "acme-v-stack",
          { gap: "16px", "align-items": "stretch" },
          // The browser would drag the link by itself, and not the card.
          h("a", { class: "todo-link", draggable: "false" }),
          facts,
          // The card is narrow, so the step's words take the heading, and the buttons stand after the steps (DEC-064).
          createSteps(actions, { buttons: "content" }),
        ),
      ),
    ),
  );
  letDrag(card);
  return card;
}

const spares = createSpares();

function updateBoardCard(element: HTMLElement, todo: WorkedTodo, context: DrawContext) {
  const link = part<HTMLAnchorElement>(element, "a");
  link.href = `#${todo.id}`;
  setText(link, todo.title);
  // A write of the same value makes the menus in the card read their theme again (RES-005).
  if (element.dataset.todo !== todo.id) {
    element.dataset.todo = todo.id;
  }
  element.toggleAttribute("data-refused", todo.id === context.refused?.id);
  shows.set(element, { todo, context });
  updateFacts(element);
}

type BoardActions = Dropping & TodoActions;

/** A card is about this high before it is measured, in pixels. Its real height replaces it. */
const GUESS = 160;
/** The space between two cards, in pixels. */
const GAP = 8;

/** The list of a group's column, which draws only its cards near the screen (DEC-065). */
type VirtualList = {
  virtualizer: Virtualizer<Window, HTMLElement>;
  todos: WorkedTodo[];
  context: DrawContext;
  actions: BoardActions;
  placing: boolean;
};
const virtualLists = new WeakMap<HTMLElement, VirtualList>();

const top = (list: HTMLElement) => list.getBoundingClientRect().top + scrollY;

/** The cards that stay drawn while a person holds them: the one with the focus, and the one that is dragged. */
const heldIndexes = (list: HTMLElement, todos: WorkedTodo[]) =>
  [...list.querySelectorAll<HTMLElement>("li[data-dragged], li:focus-within")].map((card) =>
    todos.findIndex(({ id }) => id === card.dataset.todo),
  );

/** Draws the cards near the screen where they belong, and makes the list as tall as all of them. */
function place(list: HTMLElement) {
  const virtual = virtualLists.get(list);
  if (!virtual || virtual.placing) {
    return;
  }
  virtual.placing = true;
  const { virtualizer, todos, context, actions } = virtual;
  // What stands above it grows and shrinks as its cards are measured.
  if (Math.abs(top(list) - virtualizer.options.scrollMargin) > 1) {
    virtualizer.setOptions({ ...virtualizer.options, scrollMargin: top(list) });
  }
  const near = virtualizer.getVirtualItems();
  const starts = new Map(near.map(({ index, start }) => [todos[index]?.id, { index, start }]));
  keyed(
    list,
    near.map(({ index }) => todos[index]).filter((todo): todo is WorkedTodo => Boolean(todo)),
    (todo) => todo.id,
    () => spares.take(() => createBoardCard(actions)),
    (card, todo) => {
      updateBoardCard(card, todo, context);
      const { index, start } = starts.get(todo.id) ?? { index: 0, start: 0 };
      card.dataset.index = String(index);
      card.style.top = `${start - virtualizer.options.scrollMargin}px`;
    },
    spares.putAside,
  );
  list.style.height = `${virtualizer.getTotalSize()}px`;
  // It holds on to every card that it measured. This lets go of the ones that are gone.
  virtualizer.measureElement(null);
  virtual.placing = false;
  // The components draw themselves right after this, and have their height only then.
  requestAnimationFrame(() => {
    for (const card of list.querySelectorAll<HTMLElement>(":scope > li")) {
      virtualizer.measureElement(card);
    }
  });
}

/** Stops following the window, and gives the cards back. */
function leaveList(list: HTMLElement) {
  const virtual = virtualLists.get(list);
  if (virtual) {
    virtual.virtualizer._didMount()();
    virtualLists.delete(list);
  }
  keyed(
    list,
    [] as WorkedTodo[],
    (todo) => todo.id,
    () => h("li"),
    undefined,
    spares.putAside,
  );
  list.style.height = "";
}

function drawList(
  list: HTMLElement,
  todos: WorkedTodo[],
  context: DrawContext,
  actions: BoardActions,
) {
  if (!todos.length) {
    leaveList(list);
    return;
  }
  const virtual = virtualLists.get(list);
  const options: VirtualizerOptions<Window, HTMLElement> = {
    count: todos.length,
    getScrollElement: () => window,
    observeElementRect: observeWindowRect,
    observeElementOffset: observeWindowOffset,
    // The page scrolls smoothly, and a correction must not be seen.
    scrollToFn: (offset, how, instance) =>
      windowScroll(offset, { ...how, behavior: how.behavior ?? "instant" }, instance),
    getItemKey: (index) => todos[index]?.id ?? index,
    estimateSize: () => GUESS,
    scrollMargin: top(list),
    gap: GAP,
    overscan: 1,
    rangeExtractor(range) {
      let indexes = defaultRangeExtractor(range);
      for (const held of heldIndexes(list, todos)) {
        indexes = withFocused(indexes, held);
      }
      return indexes;
    },
    onChange: () => place(list),
  };
  if (virtual) {
    Object.assign(virtual, { todos, context, actions });
    virtual.virtualizer.setOptions(options);
  } else {
    virtualLists.set(list, {
      virtualizer: new Virtualizer(options),
      todos,
      context,
      actions,
      placing: false,
    });
  }
  // What a framework would call after each draw: it finds the window and follows its scrolling.
  noted(virtualLists, list).virtualizer._willUpdate();
  place(list);
}

/** Which lanes a person closed. */
const closed = new Set<string>();
/** Which columns a person collapsed. They stay as a strip that still takes a card. */
const collapsed = new Set<Status>();
const turn = <T>(names: Set<T>, name: T) => names.delete(name) || names.add(name);

/** The button that names a lane, says how many to-dos it has, and closes or opens it. */
const createLaneToggle = () =>
  h(
    "acme-button",
    { class: "lane-toggle", variant: "tertiary", size: "small" },
    h("acme-keyboard-arrow-down-icon", { slot: "start" }),
    h("span"),
    " ",
    createCount(),
  );

function createLane({ key, gives }: Lane, { draw }: BoardActions) {
  const toggle = createLaneToggle();
  toggle.addEventListener("click", () => {
    turn(closed, key);
    draw();
  });
  return h(
    "tbody",
    gives ? { "data-gives": "" } : {},
    h("tr", { class: "lane", "data-lane": key }, h("th", { scope: "rowgroup" }, toggle)),
    h("tr", { class: "lane-columns" }),
  );
}

function createGroupsColumn({ gives }: Lane, status: Status, actions: BoardActions) {
  const groupsColumn = h(
    "td",
    { "data-status": status },
    h("ul"),
    h("div", { class: "strip" }, h("span", {}, status), createCount()),
  );
  letDrop(groupsColumn, actions, gives);
  // For the mouse only. The button in the column's head does the same.
  groupsColumn.addEventListener("click", () => {
    if (collapsed.delete(status)) {
      actions.draw();
    }
  });
  return groupsColumn;
}

function updateGroupsColumn(
  groupsColumn: HTMLElement,
  { lane, status, todos: all }: { lane: string; status: Status; todos: WorkedTodo[] },
  context: DrawContext,
  actions: BoardActions,
) {
  const isCollapsed = collapsed.has(status);
  groupsColumn.toggleAttribute("data-collapsed", isCollapsed);
  setText(part(groupsColumn, ".strip .count"), String(all.length));
  // Done shows all of it, the last changed first (DEC-065).
  const todos = status === "Done" ? latest(all, all.length) : all;
  // A collapsed column and a closed lane draw nothing.
  drawList(
    part(groupsColumn, "ul"),
    isCollapsed || closed.has(lane) ? [] : todos,
    context,
    actions,
  );
}

function updateLane(body: HTMLElement, lane: Lane, context: DrawContext, actions: BoardActions) {
  const { key, name, columns } = lane;
  const isClosed = closed.has(key);
  part(body, ".lane").hidden = !name;
  const toggle = body.querySelector(".lane-toggle") as HTMLElement;
  const count = columns.flatMap((groupsColumn) => groupsColumn.todos).length;
  part<HTMLTableCellElement>(body, "th").colSpan = columns.length;
  setAttribute(toggle, "aria-expanded", String(!isClosed));
  setAttribute(toggle, "aria-label", `${name} ${count}`);
  setText(part(toggle, "span"), name);
  setText(part(toggle, ".count"), String(count));
  const row = body.querySelector(".lane-columns") as HTMLElement;
  row.hidden = isClosed;
  const hasRefused = columns.some((groupsColumn) =>
    groupsColumn.todos.some(({ id }) => id === context.refused?.id),
  );
  keyedParts(
    row,
    columns,
    (groupsColumn) => groupsColumn.status,
    ({ status }) => createGroupsColumn(lane, status, actions),
    (groupsColumn, { status, todos }) => {
      groupsColumn.toggleAttribute(
        "data-refused",
        hasRefused && status === context.refused?.status,
      );
      updateGroupsColumn(groupsColumn, { lane: key, status, todos }, context, actions);
    },
  );
}

/**
 * Which lane's heading the bar under the names of the columns shows: the last one
 * whose heading went past the bar's line, at the places `tops` on the screen. The
 * next heading pushes the bar up as it comes to the line (DEC-065).
 */
export function laneInSight(tops: number[], line: number, height: number) {
  const index = tops.findLastIndex((at) => at < line);
  const next = tops[index + 1];
  const push = next === undefined ? 0 : Math.min(0, next - line - height);
  return index === -1 ? undefined : { index, push };
}

/** The lane's heading rows that a person can see, in order. */
const laneRows = (board: HTMLElement) =>
  [...board.querySelectorAll<HTMLElement>(".board-scroller tr.lane")].filter((row) => !row.hidden);

/** Where the bar shows a lane: right under the names of the columns. */
const lineOf = (board: HTMLElement) => part(board, ".board-head").getBoundingClientRect().bottom;

/**
 * The heading of the lane in sight, which stays under the names of the columns. It is
 * apart from the table, because the table scrolls sideways in its own box and so can't
 * hold anything in place while the page scrolls. A screen reader has the heading in
 * the table, so this one is hidden from it.
 */
function createLaneBar() {
  const toggle = createLaneToggle();
  toggle.tabIndex = -1;
  const laneBar = h(
    "div",
    { class: "lane-bar", "aria-hidden": "true", hidden: true },
    h("div", {}, toggle),
  );
  toggle.addEventListener("click", () => {
    const board = laneBar.closest<HTMLElement>(".board");
    const row =
      board && laneRows(board).find((each) => markOf(each, "lane") === laneBar.dataset.lane);
    if (!board || !row) {
      return;
    }
    part(row, ".lane-toggle").click();
    // The person keeps their place: the lane's heading comes right under the names of the columns.
    scrollTo({
      top: scrollY + row.getBoundingClientRect().top - lineOf(board),
      behavior: "instant",
    });
  });
  return laneBar;
}

/** Shows the heading of the lane in sight in the bar, or hides the bar. */
function followLane(board: HTMLElement) {
  const laneBar = part(board, ".lane-bar");
  const inner = part(laneBar, ":scope > div");
  board.style.setProperty("--board-head", `${part(board, ".board-head").offsetHeight}px`);
  const rows = laneRows(board);
  const shown = laneInSight(
    rows.map((row) => row.getBoundingClientRect().top),
    lineOf(board),
    inner.offsetHeight,
  );
  const row = shown && rows[shown.index];
  setHidden(laneBar, !row);
  if (!shown || !row) {
    return;
  }
  inner.style.transform = shown.push ? `translateY(${shown.push}px)` : "";
  const from = part(row, ".lane-toggle");
  const to = part(laneBar, ".lane-toggle");
  setText(part(to, "span"), part(from, "span").textContent ?? "");
  setText(part(to, ".count"), part(from, ".count").textContent ?? "");
  setAttribute(to, "aria-expanded", from.getAttribute("aria-expanded") ?? "true");
  laneBar.dataset.lane = markOf(row, "lane");
}

/**
 * The table scrolls sideways where it has too little room, and what scrolls one way
 * holds on to everything in it. So the names that stay in sight while the page
 * scrolls stand in a bar over it. The table has them for a screen reader.
 */
function createFrame() {
  const bar = h("div", { class: "board-head" }, h("div"));
  const scroller = h(
    "div",
    { class: "board-scroller", role: "region", "aria-label": "To-dos by status", tabindex: "0" },
    h(
      "table",
      {},
      h("colgroup", { "data-key": "colgroup" }),
      h("thead", { "data-key": "thead", class: "sr" }, h("tr")),
    ),
  );
  scroller.addEventListener("scroll", () => {
    bar.scrollLeft = scroller.scrollLeft;
  });
  // The focus on a button that is out of sight scrolls the bar.
  bar.addEventListener("scroll", () => {
    scroller.scrollLeft = bar.scrollLeft;
  });
  // A lane that grows moves the columns under it, which then draw other cards.
  const table = part(scroller, "table");
  new ResizeObserver(() => {
    for (const list of table.querySelectorAll<HTMLElement>("td ul")) {
      place(list);
    }
  }).observe(table);
  const board = h("section", { class: "board" }, bar, createLaneBar(), scroller);
  let waiting = false;
  addEventListener(
    "scroll",
    () => {
      if (!waiting && board.isConnected) {
        waiting = true;
        requestAnimationFrame(() => {
          waiting = false;
          followLane(board);
        });
      }
    },
    { passive: true },
  );
  return board;
}

/** The name of a column, and the button that collapses it. Collapsed, only the button is left, with the count in the color of the status. */
function createColumnHead(status: Status, { draw }: BoardActions) {
  const toggle = h(
    "acme-button",
    { variant: "tertiary", size: "small", shape: "square" },
    h("acme-unfold-less-icon"),
    statusMark(status),
  );
  toggle.addEventListener("click", () => {
    hushTooltip(toggle);
    turn(collapsed, status);
    draw();
  });
  return h(
    "div",
    {},
    h("div", { "aria-hidden": "true" }, statusMark(status), createCount()),
    h("acme-tooltip", { side: "bottom" }, toggle),
  );
}

function updateColumnHead(
  head: HTMLElement,
  { status, count, isCollapsed }: { status: Status; count: number; isCollapsed: boolean },
) {
  head.toggleAttribute("data-collapsed", isCollapsed);
  setText(part(head, ".count"), String(count));
  setText(part(head, "acme-button .words"), String(count));
  const toggle = part(head, "acme-button");
  setAttribute(toggle, "aria-expanded", String(!isCollapsed));
  setAttribute(toggle, "aria-label", `${status} ${count}`);
  setAttribute(
    part(head, "acme-tooltip"),
    "content",
    `${isCollapsed ? "Expand" : "Collapse"} ${status}`,
  );
}

function updateBoard(
  board: HTMLElement,
  lanes: Lane[],
  context: DrawContext,
  actions: BoardActions,
) {
  board.style.setProperty("--collapsed", String(collapsed.size));
  board.style.setProperty("--open", String(STATUSES.length - collapsed.size));
  const heads = part(board, ".board-head > div");
  heads.style.gridTemplateColumns = STATUSES.map((status) =>
    collapsed.has(status) ? "var(--strip)" : "minmax(0, 1fr)",
  ).join(" ");
  keyedParts(
    heads,
    STATUSES.map((status) => ({
      status,
      count: lanes.flatMap(
        ({ columns }) =>
          columns.find((groupsColumn) => groupsColumn.status === status)?.todos ?? [],
      ).length,
      isCollapsed: collapsed.has(status),
    })),
    ({ status }) => status,
    ({ status }) => createColumnHead(status, actions),
    updateColumnHead,
  );
  const table = part<HTMLTableElement>(board, "table");
  keyedParts(
    part(table, "colgroup"),
    STATUSES,
    (status) => status,
    () => h("col"),
    (column, status) => column.toggleAttribute("data-collapsed", collapsed.has(status)),
  );
  keyedParts(
    part(table, "thead tr"),
    STATUSES,
    (status) => status,
    (status) => h("th", { scope: "col" }, status),
  );
  const shown = new Set(lanes.map(({ key }) => key));
  for (const body of table.tBodies) {
    // A lane that goes away gives its cards to the others.
    for (const list of shown.has(markOf(body, "key")) ? [] : body.querySelectorAll("ul")) {
      leaveList(list);
    }
  }
  keyedParts<Lane | HTMLElement>(
    table,
    [part(table, "colgroup"), part(table, "thead"), ...lanes],
    (each) => (each instanceof HTMLElement ? each.localName : each.key),
    (each) => (each instanceof HTMLElement ? each : createLane(each, actions)),
    (body, each) => {
      if (!(each instanceof HTMLElement)) {
        updateLane(body, each, context, actions);
      }
    },
  );
}

/** The board is made once and comes back, because the design system would keep every one that is thrown away in memory (RES-006). */
export function createBoard(root: HTMLElement, actions: BoardActions) {
  let board: HTMLElement | undefined;
  return {
    draw(lanes: Lane[], context: DrawContext) {
      board ??= createFrame();
      if (!board.isConnected) {
        root.replaceChildren(board);
      }
      const held = document.activeElement?.closest<HTMLElement>(".board li")?.dataset.todo;
      updateBoard(board, lanes, context, actions);
      followLane(board);
      // In another column, a to-do gets another card, and the focus goes with it.
      if (held) {
        focusTodo(held);
      }
    },
    /** Hands the place over to another view or a message, and stops following the window. */
    leave() {
      for (const list of board?.querySelectorAll<HTMLElement>("td ul") ?? []) {
        leaveList(list);
      }
      board?.remove();
    },
  };
}
