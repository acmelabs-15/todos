/** To-dos as a table: the name, which opens the detail view, then the priority and the status, which can be changed, and a button that takes one out. */
import type { Link } from "../../scripts/list";
import type { WorkedTodo } from "../../scripts/todo-rules";
import { createPriorityMenu, createStatusMenu, updatePriorityMenu, updateStatusMenu } from "./badge-menus";
import type { TodoActions } from "./context";
import { h, keyedParts, setAttribute, setText } from "./dom";
import { linkOut } from "./marks";

type Row = WorkedTodo | Link;
const isTodo = (row: Row): row is WorkedTodo => "id" in row;

export const createTodoTable = (name: string) =>
  h("acme-table", { class: "todo-table", size: "small" },
    h("table", { "aria-label": name },
      h("thead", {}, h("tr", {},
        h("th", { scope: "col" }, "Name"), h("th", { scope: "col" }, "Priority"), h("th", { scope: "col" }, "Status"),
        h("th", { scope: "col" }, h("span", { class: "sr" }, "Remove")))),
      h("tbody")));

/** A name stays on one line. The whole of it shows when a person points at it. */
const oneLine = (text = "") => h("acme-text", { as: "span", truncate: true, title: text }, text);

/** What the buttons of each table do now. A row stays when the table shows the blockers of another to-do. */
const removers = new WeakMap<Element, (id: string) => void>();

function createTodoRow(actions: TodoActions, removeSays: string) {
  const button = h("acme-icon-button", { class: "remove", variant: "tertiary", size: "small" }, h("acme-close-icon"));
  button.addEventListener("click", () => removers.get(button.closest("tbody")!)!(button.closest("tr")!.dataset.key!));
  return h("tr", {}, h("th", { scope: "row" }, h("a", {}, oneLine())), h("td", {}, createPriorityMenu(actions)), h("td", {}, createStatusMenu(actions)), h("td", {}, h("acme-tooltip", { content: removeSays, side: "bottom", align: "end" }, button)));
}

/** Something outside the list has no priority or status here, and only Claude can take it away. */
const createLinkRow = (link: Link) =>
  h("tr", {}, h("th", { scope: "row" }, linkOut(link, oneLine(link.text))), h("td"), h("td", {}, h("acme-badge", { size: "small", contrast: "low" }, "External")), h("td"));

export function updateTodoTable(root: HTMLElement, rows: Row[], actions: TodoActions, remove: (id: string) => void, removeSays = "Remove this blocker") {
  const body = root.querySelector("tbody")!;
  removers.set(body, remove);
  keyedParts(body, rows, (row, index) => (isTodo(row) ? row.id : `${index} ${row.text} ${row.url}`),
    (row) => (isTodo(row) ? createTodoRow(actions, removeSays) : createLinkRow(row)),
    (element, row) => {
      if (!isTodo(row)) return;
      const link = element.querySelector("a")!;
      setAttribute(link, "href", `#${row.id}`);
      setText(link.firstElementChild!, row.title);
      setAttribute(link.firstElementChild!, "title", row.title);
      updatePriorityMenu(element.querySelector(".priority-menu")!, row);
      updateStatusMenu(element.querySelector(".status-menu")!, row);
      setAttribute(element.querySelector(".remove")!, "aria-label", `Remove ${row.title}`);
    });
}
