/** The facts of a to-do by name, the same on a card and in the detail view. */
import type { WorkedTodo } from "../../scripts/todo-rules";
import { dueFact, dueText } from "./arrange";
import { fill, h } from "./dom";
import { categoryMark, dueMark, tagName } from "./marks";

export const createFacts = () => h("acme-data-list", { size: "small" }, h("dl"));

export function updateFacts(root: HTMLElement, todo: WorkedTodo, today: string) {
  const due = dueFact(todo, today);
  const facts: [name: string, value: Node[]][] = [
    ["Category", [categoryMark(todo.category)]],
    ["Due", due ? [dueMark({ text: due, urgent: todo.status !== "Done" && dueText(todo.due, today).urgent })] : []],
    ["Tags", todo.tags.map((tag) => h("acme-tag", { size: "small" }, tagName(tag)))],
  ];
  fill(root.querySelector("dl")!, [todo.category, todo.due, todo.tags, todo.status, today],
    ...facts.filter(([, value]) => value.length).map(([name, value]) => h("div", {}, h("dt", {}, name), h("dd", {}, ...value))));
}
