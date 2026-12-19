/** The Status view, a board: a table with a column for each status and a lane for each category. */
import type { WorkedTodo } from "../../scripts/todo-rules";
import { dueOf } from "./arrange";
import type { Lane } from "./arrange";
import type { DrawContext } from "./context";
import {
  createSpares,
  fill,
  h,
  keyed,
  keyedParts,
  markOf,
  part,
  setAttribute,
  setText,
} from "./dom";
import { createPriority, statusMark, updatePriority } from "./marks";

const createBoardCard = () =>
  h(
    "li",
    {},
    h(
      "acme-card",
      {},
      h(
        "acme-card-body",
        {},
        h("a"),
        h("div", { class: "board-card-facts" }, h("span"), createPriority()),
      ),
    ),
  );

const spares = createSpares();

function updateBoardCard(element: HTMLElement, todo: WorkedTodo, context: DrawContext) {
  const link = part<HTMLAnchorElement>(element, "a");
  link.href = `#${todo.id}`;
  setText(link, todo.title);
  element.dataset.todo = todo.id;
  element.toggleAttribute("data-done", todo.status === "Done");
  updatePriority(part(element, ".priority"), todo);
  const due = todo.status === "Done" ? undefined : dueOf(todo, context.today);
  // A to-do without steps has no progress to show.
  const steps =
    todo.steps.length > 0 &&
    `${todo.steps.filter((step) => step.done).length} of ${todo.steps.length} steps`;
  fill(
    part(element, ".board-card-facts > span"),
    [due, steps],
    due && h("span", { class: due.urgent ? "urgent" : "" }, due.short),
    steps && h("span", {}, steps),
  );
}

/** Which lanes a person closed. */
type Lanes = {
  closed: Set<string>;
  draw: () => void;
};

function createLane({ closed, draw }: Lanes) {
  const toggle = h(
    "acme-button",
    { class: "lane-toggle", variant: "tertiary", size: "small" },
    h("acme-keyboard-arrow-down-icon", { slot: "start" }),
    h("span"),
    h("span", { class: "count" }),
  );
  toggle.addEventListener("click", () => {
    const lane = markOf(toggle, "lane");
    if (!closed.delete(lane)) {
      closed.add(lane);
    }
    draw();
  });
  return h(
    "tbody",
    {},
    h("tr", { class: "lane" }, h("th", { scope: "rowgroup" }, toggle)),
    h("tr", { class: "lane-cells" }),
  );
}

function updateLane(
  body: HTMLElement,
  { name, cells }: Lane,
  context: DrawContext,
  isClosed: boolean,
) {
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
  keyed(
    row,
    cells,
    (cell) => cell.status,
    () => h("td", {}, h("ul")),
    (cell, { todos }) =>
      keyed(
        part(cell, "ul"),
        todos,
        (todo) => todo.id,
        () => spares.take(createBoardCard),
        (card, todo) => updateBoardCard(card, todo, context),
        spares.putAside,
      ),
  );
}

const createFrame = () =>
  h(
    "section",
    { class: "board", "aria-label": "To-dos by status", tabindex: "0" },
    h("table", {}, h("thead", {}, h("tr"))),
  );

function updateBoard(board: HTMLElement, lanes: Lane[], context: DrawContext, about: Lanes) {
  const table = part<HTMLTableElement>(board, "table");
  const columns = (lanes[0]?.cells ?? []).map(({ status }) => ({
    status,
    count: lanes
      .flatMap((lane) => lane.cells)
      .filter((cell) => cell.status === status)
      .flatMap((cell) => cell.todos).length,
  }));
  keyedParts(
    part(table, "thead tr"),
    columns,
    ({ status }) => status,
    ({ status }) => h("th", { scope: "col" }, statusMark(status), h("span", { class: "count" })),
    (column, { count }) => setText(part(column, ".count"), String(count)),
  );
  table.style.setProperty("--columns", String(columns.length));
  const head = table.tHead as HTMLElement;
  head.dataset.key = "head";
  keyedParts<Lane | undefined>(
    table,
    [undefined, ...lanes],
    (lane) => (lane ? `lane ${lane.name}` : "head"),
    () => createLane(about),
    (body, lane) => {
      if (lane) {
        updateLane(body, lane, context, about.closed.has(lane.name));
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
      updateBoard(board, lanes, context, about);
    },
    /** Hands the place over to another view or a message. */
    leave: () => board?.remove(),
  };
}
