/** The Status view, a board: a table with a column for each status and a lane for each category. */
import { STATUSES } from "../../scripts/todo-rules";
import type { Status, WorkedTodo } from "../../scripts/todo-rules";
import { dueOf, latest } from "./arrange";
import type { Lane } from "./arrange";
import type { DrawContext } from "./context";
import {
  around,
  createSpares,
  fill,
  focusTodo,
  h,
  keyed,
  keyedParts,
  markOf,
  part,
  setAttribute,
  setText,
} from "./dom";
import { letDrag, letDrop } from "./drag";
import type { Dropping } from "./drag";
import { createPriority, statusMark, updatePriority } from "./marks";

const createCount = () => h("acme-badge", { class: "count", size: "small", contrast: "low" });

function createBoardCard() {
  const card = h(
    "li",
    {},
    h(
      "acme-card",
      {},
      h(
        "acme-card-body",
        {},
        // The browser would drag the link by itself, and not the card.
        h("a", { draggable: "false" }),
        h("div", { class: "board-card-facts" }, h("span"), createPriority()),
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
  element.dataset.todo = todo.id;
  element.toggleAttribute("data-done", todo.status === "Done");
  element.toggleAttribute("data-refused", todo.id === context.refused);
  updatePriority(part(element, ".priority"), todo);
  const due = todo.status === "Done" ? undefined : dueOf(todo, context.today);
  // A to-do without steps has no progress to show.
  const steps =
    todo.steps.length > 0 &&
    `${todo.steps.filter((step) => step.done).length} of ${todo.steps.length} steps`;
  fill(
    part(element, ".board-card-facts > span"),
    [due, steps],
    due && h("span", { class: due.level }, due.short),
    steps && h("span", {}, steps),
  );
}

type Lanes = {
  /** Which lanes a person closed. */
  closed: Set<string>;
  /** In which lanes a person wants to see all that is done. */
  whole: Set<string>;
  draw: () => void;
} & Dropping;

/** What is done piles up, so a lane shows only this many of it at first. */
const MOST_DONE = 10;

const turn = (names: Set<string>, name: string) => names.delete(name) || names.add(name);

function createLane({ closed, draw }: Lanes) {
  const toggle = h(
    "acme-button",
    { class: "lane-toggle", variant: "tertiary", size: "small" },
    h("acme-keyboard-arrow-down-icon", { slot: "start" }),
    h("span"),
    createCount(),
  );
  toggle.addEventListener("click", () => {
    turn(closed, markOf(toggle, "lane"));
    draw();
  });
  return h(
    "tbody",
    {},
    h("tr", { class: "lane" }, h("th", { scope: "rowgroup" }, toggle)),
    h("tr", { class: "lane-cells" }),
  );
}

function createCell(status: Status, about: Lanes) {
  const more = h("acme-button", { class: "more", variant: "tertiary", size: "small" });
  more.addEventListener("click", () => {
    turn(
      about.whole,
      markOf(around(more, "tbody").querySelector(".lane-toggle") as HTMLElement, "lane"),
    );
    about.draw();
  });
  const cell = h("td", { "data-status": status }, h("ul"), status === "Done" && more);
  letDrop(cell, about);
  return cell;
}

function updateCell(cell: HTMLElement, all: WorkedTodo[], context: DrawContext, isWhole: boolean) {
  const more = cell.querySelector<HTMLElement>(".more");
  const todos = more ? latest(all, isWhole ? all.length : MOST_DONE) : all;
  if (more) {
    more.hidden = all.length <= MOST_DONE;
    setText(more, isWhole ? "Show fewer" : `Show ${all.length - MOST_DONE} more`);
  }
  keyed(
    part(cell, "ul"),
    todos,
    (todo) => todo.id,
    () => spares.take(createBoardCard),
    (card, todo) => updateBoardCard(card, todo, context),
    spares.putAside,
  );
}

function updateLane(body: HTMLElement, { name, cells }: Lane, context: DrawContext, about: Lanes) {
  const isClosed = about.closed.has(name);
  const toggle = body.querySelector(".lane-toggle") as HTMLElement;
  const count = cells.flatMap((cell) => cell.todos).length;
  part<HTMLTableCellElement>(body, "th").colSpan = cells.length;
  toggle.dataset.lane = name;
  setAttribute(toggle, "aria-expanded", String(!isClosed));
  setAttribute(toggle, "aria-label", `${name}, ${count}`);
  setText(part(toggle, "span"), name);
  setText(part(toggle, ".count"), String(count));
  const row = body.querySelector(".lane-cells") as HTMLElement;
  row.hidden = isClosed;
  // A closed lane draws nothing, which keeps a long list fast.
  if (isClosed) {
    for (const card of row.querySelectorAll("li")) {
      spares.putAside(card);
    }
    return row.replaceChildren();
  }
  keyedParts(
    row,
    cells,
    (cell) => cell.status,
    ({ status }) => createCell(status, about),
    (cell, { todos }) => updateCell(cell, todos, context, about.whole.has(name)),
  );
}

/**
 * The table scrolls sideways where it has too little room, and what scrolls one way
 * holds on to everything in it. So the names that stay in sight while the page
 * scrolls stand in a bar over it. The table has them for a screen reader.
 */
function createFrame() {
  const bar = h("div", { class: "board-head", "aria-hidden": "true" }, h("div"));
  const scroller = h(
    "div",
    { class: "board-scroller", role: "region", "aria-label": "To-dos by status", tabindex: "0" },
    h(
      "table",
      {},
      h(
        "thead",
        { class: "sr" },
        h("tr", {}, ...STATUSES.map((status) => h("th", { scope: "col" }, status))),
      ),
    ),
  );
  scroller.addEventListener("scroll", () => {
    bar.scrollLeft = scroller.scrollLeft;
  });
  return h("section", { class: "board" }, bar, scroller);
}

function updateBoard(board: HTMLElement, lanes: Lane[], context: DrawContext, about: Lanes) {
  const table = part<HTMLTableElement>(board, "table");
  keyedParts(
    part(board, ".board-head > div"),
    STATUSES.map((status) => ({
      status,
      count: lanes.flatMap(({ cells }) => cells.find((cell) => cell.status === status)?.todos ?? [])
        .length,
    })),
    ({ status }) => status,
    ({ status }) => h("div", {}, statusMark(status), createCount()),
    (column, { count }) => setText(part(column, ".count"), String(count)),
  );
  const head = table.tHead as HTMLElement;
  head.dataset.key = "head";
  keyedParts<Lane | undefined>(
    table,
    [undefined, ...lanes],
    (lane) => (lane ? `lane ${lane.name}` : "head"),
    () => createLane(about),
    (body, lane) => {
      if (lane) {
        updateLane(body, lane, context, about);
      }
    },
  );
}

/** The board is made once and comes back, because the design system would keep every one that is thrown away in memory (RES-006). */
export function createBoard(root: HTMLElement, about: Lanes) {
  let board: HTMLElement | undefined;
  return {
    draw(lanes: Lane[], context: DrawContext) {
      board ??= createFrame();
      if (!board.isConnected) {
        root.replaceChildren(board);
      }
      const held = document.activeElement?.closest<HTMLElement>(".board li")?.dataset.todo;
      updateBoard(board, lanes, context, about);
      // In another column, a to-do gets another card, and the focus goes with it.
      if (held) {
        focusTodo(held);
      }
    },
    /** Hands the place over to another view or a message. */
    leave: () => board?.remove(),
  };
}
