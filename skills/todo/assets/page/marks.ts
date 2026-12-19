/** The marks and links that every view shows for a to-do. */
import type { Link } from "../../scripts/list";
import { type Status, todoOf, type WorkedTodo } from "../../scripts/todo-rules";
import { fill, h, setText } from "./dom";

export const PRIORITY_MARKS = {
  P0: { label: "Today", variant: "red" },
  P1: { label: "Now", variant: "amber" },
  P2: { label: "Soon", variant: "gray" },
  P3: { label: "Someday", variant: "gray" },
} as const;

/** A link to the detail of the to-do that an ID belongs to. */
export const linkToTodo = (id: string, names: Map<string, string>) =>
  h("acme-link", { href: `#${todoOf(id)}` }, names.get(id) ?? id);

/** Links with words between them: "Pick a park, Buy a blanket and Sweep". */
export const linksToTodos = (ids: string[], names: Map<string, string>) =>
  ids.flatMap((id, index) => [index === 0 ? "" : index === ids.length - 1 ? " and " : ", ", linkToTodo(id, names)]);

const STATUS_VARIANTS = { "To do": "gray", "In progress": "blue", Waiting: "amber", Blocked: "red", Done: "green" } as const;

/** Where a to-do stands. Its badge has a dot, and the badge of the priority has none, so the two never look alike. */
export const statusMark = (status: Status) =>
  h("acme-badge", { size: "small", contrast: "low", variant: STATUS_VARIANTS[status] }, h("span", { slot: "start", class: "dot" }), status);

export const categoryMark = (category: string) => h("acme-badge", { class: "category-mark", size: "small", contrast: "low" }, category);

/** When a to-do is due. Only an urgent date gets a color. */
export const dueMark = ({ text, urgent }: { text: string; urgent: boolean }) =>
  h("acme-badge", { size: "small", contrast: "low", variant: urgent ? "red" : "gray" }, h("acme-event-icon", { slot: "start" }), text);

/** Both marks of a to-do. `updateMarks` finds them anywhere in what it is given. */
export const createStatus = () => h("span", { class: "status" });
export const createPriority = () => h("acme-badge", { class: "priority", size: "small", contrast: "low" });

/** Says how urgent a to-do is. A done one has nothing urgent left. */
export function updatePriority(badge: HTMLElement, { status, priority }: WorkedTodo) {
  const { label, variant } = PRIORITY_MARKS[priority] ?? PRIORITY_MARKS.P2;
  badge.hidden = status === "Done";
  badge.setAttribute("variant", variant);
  setText(badge, label);
  badge.title = `Priority ${priority}`;
}

export function updateMarks(element: Element, todo: WorkedTodo) {
  fill(element.querySelector(".status")!, todo.status, statusMark(todo.status));
  updatePriority(element.querySelector(".priority")!, todo);
}

/** A link to somewhere else, with the icon that says so. An address that is not a web address gets no link. */
export const linkOut = ({ text, url }: Link) =>
  h("a", { href: /^https?:\/\//.test(url) ? url : false, target: "_blank", rel: "noopener" }, text, h("acme-open-in-new-icon", { size: "14" }));
