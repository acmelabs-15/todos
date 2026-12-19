/** What blocks a to-do, and what it blocks: a list in a section that opens, on a card and in a detail. */
import type { WorkedTodo } from "../../scripts/todo-rules";
import { h, keyed, setText } from "./dom";
import { createPriority, createStatus, updateMarks } from "./marks";

export type Relation = "Blocked by" | "Blocks";

export const createRelated = (name: Relation, expanded: boolean) =>
  h("acme-collapsible", { class: name === "Blocks" ? "blocks" : "blocked-by", expanded },
    h("acme-collapsible-trigger", {}, `${name} `, h("acme-badge", { class: "count", size: "small", contrast: "low" })),
    h("acme-collapsible-content", {}, h("ul", { class: "related", "aria-label": name })));

const createRow = () =>
  h("li", {}, h("acme-item", { size: "small" }, h("acme-item-content", {}, h("a")), h("acme-item-metadata", {}, h("div", { class: "marks" }, createStatus(), createPriority()))));

export function updateRelated(section: HTMLElement, todos: WorkedTodo[]) {
  section.hidden = !todos.length;
  setText(section.querySelector(".count")!, String(todos.length));
  keyed(section.querySelector("ul")!, todos, (todo) => todo.id, createRow, (row, todo) => {
    const link = row.querySelector("a")!;
    link.href = `#${todo.id}`;
    setText(link, todo.title);
    updateMarks(row, todo);
  });
}
