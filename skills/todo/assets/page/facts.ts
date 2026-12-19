/** The facts of a to-do by name, the same on a card and in the detail view. */
import type { WorkedTodo } from "../../scripts/todo-rules";
import { dueOf } from "./arrange";
import { fill, h } from "./dom";
import { categoryMark, dueMark, tagName } from "./marks";

export const createFacts = () => h("acme-data-list", { size: "small" }, h("dl"));

/** The detail view also has the ID, which a person needs only to tell Claude which to-do they mean. */
export function updateFacts(root: HTMLElement, todo: WorkedTodo, today: string, withId = false) {
  const due = dueOf(todo, today);
  // The most useful for what to do next comes first. A card and the detail view share this order.
  const facts: [name: string, value: Node[]][] = [
    ["Due", due ? [dueMark(due)] : []],
    ["Category", [categoryMark(todo.category)]],
    ["Tags", todo.tags.map((tag) => h("acme-tag", { size: "small" }, tagName(tag)))],
    ["ID", withId ? [h("span", { class: "id" }, todo.id)] : []],
  ];
  fill(root.querySelector("dl")!, [todo.id, todo.category, todo.due, todo.tags, todo.status, today],
    ...facts.filter(([, value]) => value.length).map(([name, value]) => h("div", {}, h("dt", {}, name), h("dd", {}, ...value))));
}
