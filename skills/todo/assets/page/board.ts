/** The Board view: a table with a column for each status and a lane for each category. */
import type { WorkedTodo } from "../../scripts/todo-rules";
import { dueText, type Lane } from "./arrange";
import type { DrawContext } from "./card";
import { fill, h, keyed, setText } from "./dom";
import { createPriority, statusMark, updatePriority } from "./marks";

const createBoardCard = () =>
  h("li", {}, h("acme-card", {}, h("acme-card-body", {}, h("a"), h("div", { class: "board-card-facts" }, h("span"), createPriority()))));

function updateBoardCard(element: HTMLElement, todo: WorkedTodo, context: DrawContext) {
  const link = element.querySelector("a")!;
  link.href = `#${todo.id}`;
  setText(link, todo.title);
  element.dataset.todo = todo.id;
  element.toggleAttribute("data-done", todo.status === "Done");
  updatePriority(element.querySelector(".priority")!, todo);
  const due = todo.due && todo.status !== "Done" ? dueText(todo.due, context.today) : undefined;
  const steps = `${todo.steps.filter((step) => step.done).length} of ${todo.steps.length} steps`;
  fill(element.querySelector(".board-card-facts > span")!, [due, steps],
    due && h("span", { class: due.urgent ? "urgent" : "" }, due.text), h("span", {}, steps));
}

const createLane = () =>
  h("tbody", {}, h("tr", { class: "lane" }, h("th", { scope: "rowgroup" }, h("span"), h("span", { class: "count" }))), h("tr", { class: "lane-cells" }));

function updateLane(body: HTMLElement, { name, cells }: Lane, context: DrawContext) {
  const heading = body.querySelector("th")!;
  heading.colSpan = cells.length;
  setText(heading.firstElementChild!, name);
  setText(heading.lastElementChild!, String(cells.flatMap((cell) => cell.todos).length));
  keyed(body.querySelector(".lane-cells")!, cells, (cell) => cell.status, () => h("td", {}, h("ul")), (cell, { todos }) =>
    keyed(cell.querySelector("ul")!, todos, (todo) => todo.id, createBoardCard, (card, todo) => updateBoardCard(card, todo, context)));
}

export function drawBoard(root: HTMLElement, lanes: Lane[], context: DrawContext) {
  if (!root.querySelector(".board")) {
    root.replaceChildren(
      h("section", { class: "board", "aria-label": "To-dos by status", tabindex: "0" },
        h("table", {}, h("thead", {}, h("tr")))),
    );
  }
  const table = root.querySelector("table")!;
  const columns = (lanes[0]?.cells ?? []).map(({ status }) => ({
    status,
    count: lanes.flatMap((lane) => lane.cells).filter((cell) => cell.status === status).flatMap((cell) => cell.todos).length,
  }));
  fill(table.querySelector("thead tr")!, columns,
    ...columns.map(({ status, count }) => h("th", { scope: "col" }, statusMark(status), h("span", { class: "count" }, String(count)))));
  table.style.setProperty("--columns", String(columns.length));
  const head = table.tHead as HTMLElement;
  head.dataset.key = "head";
  keyed<Lane | undefined>(table, [undefined, ...lanes], (lane) => (lane ? `lane ${lane.name}` : "head"), createLane, (body, lane) => {
    if (lane) updateLane(body, lane, context);
  });
}
