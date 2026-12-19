/** The status and the priority of a to-do as badges that open a menu, where a person can change them. */
import { PRIORITIES, type Priority } from "../../scripts/list";
import { type Status, STATUSES, type WorkedTodo } from "../../scripts/todo-rules";
import type { TodoActions } from "./card";
import { markChoice, onChoice } from "./choice-menu";
import { h, setAttribute } from "./dom";
import { createPriority, createStatus, PRIORITY_MARKS, updateMarks } from "./marks";
import { finish } from "./moves";

type Item = HTMLElement & { disabled: boolean };

/** The to-do that each pair of menus shows now. */
const shows = new WeakMap<HTMLElement, WorkedTodo>();

/**
 * A menu whose choices are made when a person points at its badge or reaches it
 * with the Tab key. Each menu of the design system (0.3.3) reads the whole theme
 * again when anything around it changes, so a list full of them takes seconds.
 */
function badgeMenu(name: string, mark: HTMLElement, choices: { value: string; label: string }[], choose: (value: string) => void, update: () => void) {
  const menu = h("acme-menu", { class: `${name.toLowerCase()}-menu`, placement: "bottom-end" },
    h("acme-menu-trigger", { slot: "trigger", variant: "unstyled" }, mark));
  const fill = () => {
    if (menu.querySelector("acme-menu-content")) return;
    menu.append(h("acme-menu-content", { "aria-label": name }, ...choices.map(({ value, label }) => h("acme-menu-item", { type: "radio", name, value }, label))));
    update();
  };
  for (const kind of ["pointerover", "pointerdown", "focusin"]) menu.addEventListener(kind, fill);
  onChoice(menu, choose);
  return menu;
}

export function createBadgeMenus(actions: TodoActions) {
  const now = () => shows.get(root)!;
  const update = () => updateItems(root, now());
  const root = h("acme-h-stack", { class: "badge-menus", gap: "8px" },
    badgeMenu("Status", createStatus(), STATUSES.map((value) => ({ value, label: value })), (value) => actions.setStatus(now().id, value as Status), update),
    badgeMenu("Priority", createPriority(), PRIORITIES.map((value) => ({ value, label: PRIORITY_MARKS[value].label })), (value) => actions.setPriority(now().id, value as Priority), update));
  return root;
}

function updateItems(root: HTMLElement, todo: WorkedTodo) {
  const isBlocked = todo.status === "Blocked";
  const isOff = (status: Status) => (status === "Done" ? todo.status !== "Done" && !finish(todo) : status !== "Blocked" && isBlocked);
  for (const item of root.querySelectorAll<Item>(".status-menu acme-menu-item")) {
    const status = item.getAttribute("value") as Status;
    // Only blockers make a to-do Blocked, and it stays so until they are gone or it is done.
    item.hidden = status === "Blocked" && !isBlocked;
    item.disabled = isOff(status);
  }
  markChoice(root.querySelector(".status-menu")!, todo.status);
  markChoice(root.querySelector(".priority-menu")!, todo.priority);
}

export function updateBadgeMenus(root: HTMLElement, todo: WorkedTodo) {
  shows.set(root, todo);
  updateMarks(root, todo);
  updateItems(root, todo);
  const trigger = (menu: string) => root.querySelector(`${menu} acme-menu-trigger`)!;
  setAttribute(trigger(".status-menu"), "aria-label", `Status: ${todo.status}`);
  setAttribute(trigger(".priority-menu"), "aria-label", `Priority: ${PRIORITY_MARKS[todo.priority]?.label ?? todo.priority}`);
  (root.querySelector(".priority-menu") as HTMLElement).hidden = todo.status === "Done";
}
