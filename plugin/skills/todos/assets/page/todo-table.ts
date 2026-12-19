/** To-dos as a table: its title, which opens the detail view, then the priority and the status, which can be changed, and in some tables a button that takes one out. */
import type { Link } from "../../scripts/list";
import type { WorkedTodo } from "../../scripts/todo-rules";
import {
  createPriorityMenu,
  createStatusMenu,
  updatePriorityMenu,
  updateStatusMenu,
} from "./badge-menus";
import { externalId } from "./blockers";
import type { TodoActions } from "./context";
import { around, h, keyedParts, markOf, noted, part, setAttribute, setText } from "./dom";
import { linkOut } from "./marks";

type Row = WorkedTodo | Link;
const isTodo = (row: Row): row is WorkedTodo => "id" in row;

/** `canRemove` adds the column for the button. */
export const createTodoTable = (name: string, canRemove = false) =>
  h(
    "acme-table",
    { class: "todo-table", size: "small" },
    h(
      "table",
      { "aria-label": name },
      h(
        "thead",
        {},
        h(
          "tr",
          {},
          h("th", { scope: "col" }, "To-do"),
          h("th", { scope: "col" }, "Priority"),
          h("th", { scope: "col" }, "Status"),
          canRemove && h("th", { scope: "col" }, h("span", { class: "sr" }, "Remove")),
        ),
      ),
      h("tbody"),
    ),
  );

/** A name stays on one line. The whole of it shows when a person points at it. */
const oneLine = (text = "") => h("acme-text", { as: "span", truncate: true, title: text }, text);

/** What the buttons of each table do now. A row stays when the table shows the blockers of another to-do. */
const removers = new WeakMap<HTMLElement, (id: string) => void>();

function createRemove(removeSays: string) {
  const button = h(
    "acme-icon-button",
    { class: "remove", variant: "tertiary", size: "small" },
    h("acme-close-icon"),
  );
  button.addEventListener("click", () => {
    const remove = noted(removers, around(button, "tbody"));
    remove(markOf(around(button, "tr"), "key"));
  });
  return h("acme-tooltip", { content: removeSays, side: "bottom", align: "end" }, button);
}

const createTodoRow = (actions: TodoActions, removeSays?: string) =>
  h(
    "tr",
    {},
    h("th", { scope: "row" }, h("a", {}, oneLine())),
    h("td", {}, createPriorityMenu(actions)),
    h("td", {}, createStatusMenu(actions)),
    removeSays !== undefined && h("td", {}, createRemove(removeSays)),
  );

/** Something outside the list has no priority or status here. */
const createLinkRow = (link: Link, removeSays?: string) =>
  h(
    "tr",
    {},
    h("th", { scope: "row" }, linkOut(link, oneLine(link.text))),
    h("td"),
    h("td", {}, h("acme-badge", { size: "small", contrast: "low" }, "External")),
    removeSays !== undefined && h("td", {}, createRemove(removeSays)),
  );

export function updateTodoTable(
  root: HTMLElement,
  rows: Row[],
  actions: TodoActions,
  /** Gets the ID of the to-do, or what `externalId` calls it. */
  remove?: (id: string) => void,
  removeSays = "Remove this blocker",
) {
  const body = part(root, "tbody");
  if (remove) {
    removers.set(body, remove);
  }
  keyedParts(
    body,
    rows,
    (row) => (isTodo(row) ? row.id : externalId(row)),
    (row) =>
      isTodo(row)
        ? createTodoRow(actions, remove && removeSays)
        : createLinkRow(row, remove && removeSays),
    (element, row) => {
      if (remove) {
        const name = isTodo(row) ? row.title : row.text;
        setAttribute(part(element, ".remove"), "aria-label", `Remove ${name}`);
      }
      if (!isTodo(row)) {
        return;
      }
      setAttribute(part(element, "a"), "href", `#${row.id}`);
      const name = part(element, "a > acme-text");
      setText(name, row.title);
      setAttribute(name, "title", row.title);
      updatePriorityMenu(part(element, ".priority-menu"), row);
      updateStatusMenu(part(element, ".status-menu"), row);
    },
  );
}
