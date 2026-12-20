/** The Status view, a board: a table with a column for each status and a lane for each group. */
import { STATUSES } from "../../scripts/todo-rules";
import type { Status, WorkedTodo } from "../../scripts/todo-rules";
import { createPriorityMenu, updatePriorityMenu } from "./badge-menus";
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
import { createDue, PRIORITY_MARKS, statusMark, updateDue } from "./marks";
import { whileNear } from "./near";
import { createSteps, updateStepLine, updateSteps } from "./steps";
import { hushTooltip } from "./tooltips";

const createCount = () => h("acme-badge", { class: "count", size: "small", contrast: "low" });

/** What each card shows now. */
const shows = new WeakMap<HTMLElement, { todo: WorkedTodo; context: DrawContext }>();

/**
 * The body of a card far from what is in sight: the same facts and step line in plain
 * HTML, of the same size. The design system's parts cost too much for every card
 * (RES-016), so only a card that comes near gets them.
 */
type Far = { body: HTMLElement; due: HTMLElement; priority: HTMLElement; line: HTMLElement };
/** The body of a card that is near, built like a card in the List view (DEC-062). */
type Near = { body: HTMLElement; due: HTMLElement; menu: HTMLElement; steps: HTMLElement };
const fars = new WeakMap<HTMLElement, Far>();
const nears = new WeakMap<HTMLElement, Near>();
/** The bodies of cards that went away, for the next ones that come near. */
const spareNears: Near[] = [];

const createFact = (name: string, value: HTMLElement) =>
  h("div", { class: `${name.toLowerCase()}-fact` }, h("dt", {}, name), h("dd", {}, value));

function createFar(): Far {
  const due = h("span", { class: "due" });
  const priority = h("span");
  const line = h(
    "span",
    { class: "step-line" },
    h("span", { class: "section-name" }),
    " ",
    h("span", { class: "text" }),
  );
  const facts = h(
    "dl",
    { class: "facts" },
    createFact("Due", due),
    createFact("Priority", priority),
  );
  return { body: h("div", { class: "far" }, facts, line), due, priority, line };
}

function createNear(actions: TodoActions): Near {
  const due = createDue();
  const menu = createPriorityMenu(actions);
  const steps = createSteps(actions, { buttons: "content" });
  const facts = h(
    "acme-data-list",
    { class: "facts", size: "small" },
    h("dl", {}, createFact("Due", due), createFact("Priority", menu)),
  );
  // The gap is the only space between the parts of a card, as on a list card.
  const body = h("acme-v-stack", { gap: "16px", "align-items": "stretch" }, facts, steps);
  return { body, due, menu, steps };
}

function updateFacts(card: HTMLElement) {
  const { todo, context } = noted(shows, card);
  const isDone = todo.status === "Done";
  const due = isDone ? undefined : dueOf(todo, context.today);
  const near = nears.get(card);
  const far = noted(fars, card);
  const body = near?.body ?? far.body;
  setHidden(part(body, ".due-fact"), !due);
  setHidden(part(body, ".priority-fact"), isDone);
  // A done to-do has no due date either.
  setHidden(part(body, ".facts"), isDone);
  // The card has no room for the date in brackets, and the name Due says the rest.
  if (near) {
    if (due) {
      updateDue(near.due, { ...due, text: due.short });
    }
    updatePriorityMenu(near.menu, todo);
    updateSteps(near.steps, todo, context);
  } else {
    setText(far.due, due?.short ?? "");
    setAttribute(far.due, "data-level", due?.level ?? "");
    setText(far.priority, (PRIORITY_MARKS[todo.priority] ?? PRIORITY_MARKS.P2).label);
    updateStepLine(far.line, todo);
  }
}

function createBoardCard(actions: TodoActions) {
  // The browser would drag the link by itself, and not the card.
  const link = h("a", { class: "todo-link", draggable: "false" });
  const far = createFar();
  far.body.prepend(link);
  const card = h("li", {}, h("acme-card", {}, h("acme-card-body", {}, far.body)));
  fars.set(card, far);
  letDrag(card);
  whileNear(card, {
    arrive() {
      if (nears.has(card)) {
        return;
      }
      const near = spareNears.pop() ?? createNear(actions);
      near.body.prepend(link);
      far.body.replaceWith(near.body);
      nears.set(card, near);
      updateFacts(card);
    },
    // Without this, cards that are used again would spread the menus to every to-do (RES-005).
    leave() {
      const near = nears.get(card);
      if (!near || card.contains(document.activeElement)) {
        return;
      }
      far.body.prepend(link);
      near.body.replaceWith(far.body);
      nears.delete(card);
      spareNears.push(near);
      updateFacts(card);
    },
  });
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

const drawCards = (
  list: HTMLElement,
  todos: WorkedTodo[],
  context: DrawContext,
  actions: BoardActions,
) =>
  keyed(
    list,
    todos,
    (todo) => todo.id,
    () => spares.take(() => createBoardCard(actions)),
    (card, todo) => updateBoardCard(card, todo, context),
    spares.putAside,
  );

/** Which lanes a person closed. */
const closed = new Set<string>();
/** Which columns a person collapsed. They stay as a strip that still takes a card. */
const collapsed = new Set<Status>();
/** In which lanes a person wants to see all that is done. */
const whole = new Set<string>();

/** What is done piles up, so a lane shows only this many of it at first. */
const MOST_DONE = 10;

const turn = <T>(names: Set<T>, name: T) => names.delete(name) || names.add(name);

function createLane({ key, gives }: Lane, { draw }: BoardActions) {
  const toggle = h(
    "acme-button",
    { class: "lane-toggle", variant: "tertiary", size: "small" },
    h("acme-keyboard-arrow-down-icon", { slot: "start" }),
    h("span"),
    " ",
    createCount(),
  );
  toggle.addEventListener("click", () => {
    turn(closed, key);
    draw();
  });
  return h(
    "tbody",
    gives ? { "data-gives": "" } : {},
    h("tr", { class: "lane" }, h("th", { scope: "rowgroup" }, toggle)),
    h("tr", { class: "lane-cells" }),
  );
}

function createCell({ key, gives }: Lane, status: Status, actions: BoardActions) {
  const more = h("acme-button", { class: "more", variant: "tertiary", size: "small" });
  more.addEventListener("click", () => {
    turn(whole, key);
    actions.draw();
  });
  const cell = h(
    "td",
    { "data-status": status },
    h("ul"),
    status === "Done" && more,
    h("div", { class: "strip" }, h("span", {}, status), createCount()),
  );
  letDrop(cell, actions, gives);
  // For the mouse only. The button in the column's head does the same.
  cell.addEventListener("click", () => {
    if (collapsed.delete(status)) {
      actions.draw();
    }
  });
  return cell;
}

function updateCell(
  cell: HTMLElement,
  { lane, status, todos: all }: { lane: string; status: Status; todos: WorkedTodo[] },
  context: DrawContext,
  actions: BoardActions,
) {
  const isCollapsed = collapsed.has(status);
  cell.toggleAttribute("data-collapsed", isCollapsed);
  setText(part(cell, ".strip .count"), String(all.length));
  const isWhole = whole.has(lane);
  const more = cell.querySelector<HTMLElement>(".more");
  const todos = more ? latest(all, isWhole ? all.length : MOST_DONE) : all;
  if (more) {
    more.hidden = isCollapsed || all.length <= MOST_DONE;
    setText(more, isWhole ? "Show fewer" : `Show ${all.length - MOST_DONE} more`);
  }
  // What is out of sight draws nothing, which keeps a long list fast.
  drawCards(part(cell, "ul"), isCollapsed || closed.has(lane) ? [] : todos, context, actions);
}

function updateLane(body: HTMLElement, lane: Lane, context: DrawContext, actions: BoardActions) {
  const { key, name, cells } = lane;
  const isClosed = closed.has(key);
  part(body, ".lane").hidden = !name;
  const toggle = body.querySelector(".lane-toggle") as HTMLElement;
  const count = cells.flatMap((cell) => cell.todos).length;
  part<HTMLTableCellElement>(body, "th").colSpan = cells.length;
  setAttribute(toggle, "aria-expanded", String(!isClosed));
  setAttribute(toggle, "aria-label", `${name} ${count}`);
  setText(part(toggle, "span"), name);
  setText(part(toggle, ".count"), String(count));
  const row = body.querySelector(".lane-cells") as HTMLElement;
  row.hidden = isClosed;
  const hasRefused = cells.some((cell) => cell.todos.some(({ id }) => id === context.refused?.id));
  keyedParts(
    row,
    cells,
    (cell) => cell.status,
    ({ status }) => createCell(lane, status, actions),
    (cell, { status, todos }) => {
      cell.toggleAttribute("data-refused", hasRefused && status === context.refused?.status);
      updateCell(cell, { lane: key, status, todos }, context, actions);
    },
  );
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
  return h("section", { class: "board" }, bar, scroller);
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
      count: lanes.flatMap(({ cells }) => cells.find((cell) => cell.status === status)?.todos ?? [])
        .length,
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
      drawCards(list, [], context, actions);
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
      // In another column, a to-do gets another card, and the focus goes with it.
      if (held) {
        focusTodo(held);
      }
    },
    /** Hands the place over to another view or a message. */
    leave: () => board?.remove(),
  };
}
