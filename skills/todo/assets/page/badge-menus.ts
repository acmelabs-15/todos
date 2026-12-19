/** The status and the priority of a to-do as badges that open a menu, where a person can change them. */
import { PRIORITIES, type Priority } from "../../scripts/list";
import { type Status, STATUSES, type WorkedTodo } from "../../scripts/todo-rules";
import type { TodoActions } from "./card";
import { markChoice, onChoice } from "./choice-menu";
import { h, setAttribute } from "./dom";
import { createPriority, createStatus, PRIORITY_MARKS, updatePriority, updateStatus } from "./marks";
import { finish } from "./moves";

type Item = HTMLElement & { disabled: boolean };

/** The to-do that each menu shows now. */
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

const BLOCKED: Status = "Blocked";

export function createStatusMenu(actions: TodoActions) {
  const now = () => shows.get(menu)!;
  // The dots say that a dialog comes next, which asks for what blocks it.
  const menu: HTMLElement = badgeMenu("Status", createStatus(), STATUSES.map((value) => ({ value, label: value === BLOCKED ? "Blocked…" : value })),
    (value) => actions.setStatus(now().id, value as Status), () => updateStatusItems(menu, now()));
  // A choice that is made already sends no change, but its blockers can still be changed.
  menu.addEventListener("click", (event) => {
    if ((event.target as Element).closest(`acme-menu-item[value="${BLOCKED}"]`) && now().status === BLOCKED) actions.setStatus(now().id, BLOCKED);
  });
  return menu;
}

export function createPriorityMenu(actions: TodoActions) {
  const now = () => shows.get(menu)!;
  const menu: HTMLElement = badgeMenu("Priority", createPriority(), PRIORITIES.map((value) => ({ value, label: PRIORITY_MARKS[value].label })),
    (value) => actions.setPriority(now().id, value as Priority), () => markChoice(menu, now().priority));
  return menu;
}

export const createBadgeMenus = (actions: TodoActions) =>
  h("acme-h-stack", { class: "badge-menus", gap: "8px" }, createStatusMenu(actions), createPriorityMenu(actions));

function updateStatusItems(menu: HTMLElement, todo: WorkedTodo) {
  for (const item of menu.querySelectorAll<Item>("acme-menu-item")) {
    const status = item.getAttribute("value");
    // Only blockers make a to-do Blocked, so it stays so until they are gone or it is done. A done one has to be opened again first.
    item.disabled = status === "Done" ? todo.status !== "Done" && !finish(todo) : status === BLOCKED ? todo.status === "Done" : todo.status === BLOCKED;
  }
  markChoice(menu, todo.status);
}

export function updateStatusMenu(menu: HTMLElement, todo: WorkedTodo) {
  shows.set(menu, todo);
  updateStatus(menu.querySelector(".status")!, todo);
  updateStatusItems(menu, todo);
  setAttribute(menu.querySelector("acme-menu-trigger")!, "aria-label", `Status: ${todo.status}`);
}

export function updatePriorityMenu(menu: HTMLElement, todo: WorkedTodo) {
  shows.set(menu, todo);
  updatePriority(menu.querySelector(".priority")!, todo);
  markChoice(menu, todo.priority);
  setAttribute(menu.querySelector("acme-menu-trigger")!, "aria-label", `Priority: ${PRIORITY_MARKS[todo.priority]?.label ?? todo.priority}`);
  menu.hidden = todo.status === "Done";
}

export function updateBadgeMenus(root: HTMLElement, todo: WorkedTodo) {
  updateStatusMenu(root.querySelector(".status-menu")!, todo);
  updatePriorityMenu(root.querySelector(".priority-menu")!, todo);
}
