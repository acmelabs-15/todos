/** The Board view: a table with a column for each status and a lane for each category. */
import type { WorkedTodo } from "../../scripts/todo-rules";
import { dueText, type Lane } from "./arrange";
import { createBadge, statusMark, type TodoView, updateBadge } from "./card";
import { fill, h, keyed } from "./dom";

const createTicket = () =>
  h("li", {}, h("acme-card", {}, h("acme-card-body", {}, h("a"), h("div", { class: "ticket-facts" }, h("span"), createBadge()))));

function updateTicket(element: HTMLElement, todo: WorkedTodo, view: TodoView) {
  const link = element.querySelector("a")!;
  link.href = `#${todo.id}`;
  link.textContent = todo.title;
  element.toggleAttribute("data-done", todo.status === "Done");
  updateBadge(element.querySelector("acme-badge")!, todo);
  const due = todo.due && todo.status !== "Done" ? dueText(todo.due, view.today) : undefined;
  const steps = `${todo.steps.filter((step) => step.done).length} of ${todo.steps.length} steps`;
  fill(element.querySelector(".ticket-facts > span")!, [due, steps],
    due && h("span", { class: due.urgent ? "urgent" : "" }, due.text), h("span", {}, steps));
}

const createLane = () =>
  h("tbody", {}, h("tr", { class: "lane" }, h("th", { scope: "rowgroup" }, h("span"), h("span", { class: "count" }))), h("tr", { class: "lane-cells" }));

function updateLane(body: HTMLElement, { name, cells }: Lane, view: TodoView) {
  const heading = body.querySelector("th")!;
  heading.colSpan = cells.length;
  heading.firstElementChild!.textContent = name;
  heading.lastElementChild!.textContent = String(cells.flatMap((cell) => cell.todos).length);
  keyed(body.querySelector(".lane-cells")!, cells, (cell) => cell.status, () => h("td", {}, h("ul")), (cell, { todos }) =>
    keyed(cell.querySelector("ul")!, todos, (todo) => todo.id, createTicket, (ticket, todo) => updateTicket(ticket, todo, view)));
}

export function drawBoard(root: HTMLElement, lanes: Lane[], view: TodoView) {
  if (!root.querySelector(".board")) {
    root.replaceChildren(
      h("section", { class: "board", "data-key": "board", "aria-label": "Board", tabindex: "0" },
        h("table", {}, h("thead", {}, h("tr")))),
    );
  }
  const table = root.querySelector("table")!;
  const columns = (lanes[0]?.cells ?? []).map(({ status }) => ({
    status,
    count: lanes.flatMap((lane) => lane.cells).filter((cell) => cell.status === status).flatMap((cell) => cell.todos).length,
  }));
  fill(table.querySelector("thead tr")!, columns,
    ...columns.map(({ status, count }) => h("th", { scope: "col" }, statusMark({ status }), h("span", { class: "count" }, String(count)))));
  table.style.setProperty("--columns", String(columns.length));
  const head = table.tHead as HTMLElement;
  head.dataset.key = "head";
  keyed<Lane | undefined>(table, [undefined, ...lanes], (lane) => (lane ? `lane ${lane.name}` : "head"), createLane, (body, lane) => {
    if (lane) updateLane(body, lane, view);
  });
}
