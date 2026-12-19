/** The status and the priority of a to-do as badges that open a menu, where a person can change them. */
import { PRIORITIES } from "../../scripts/list";
import type { Priority } from "../../scripts/list";
import { STATUSES } from "../../scripts/todo-rules";
import type { Status, WorkedTodo } from "../../scripts/todo-rules";
import { markChoice, onChoice } from "./choice-menu";
import type { TodoActions } from "./context";
import { h, noted, part, setAttribute } from "./dom";
import {
  createPriority,
  createStatus,
  PRIORITY_MARKS,
  updatePriority,
  updateStatus,
} from "./marks";
import { moveTo } from "./moves";

type Item = HTMLElement & { disabled: boolean };

/** The to-do that each menu shows now. */
const shows = new WeakMap<HTMLElement, WorkedTodo>();

/**
 * A menu whose choices are made when a person points at its badge or reaches it
 * with the Tab key. Each menu of the design system (0.3.3) reads the whole theme
 * again when anything around it changes, so a list full of them takes seconds.
 */
function badgeMenu(
  name: string,
  mark: HTMLElement,
  choices: { value: string; label: string }[],
  choose: (todo: WorkedTodo, value: string) => void,
  update: (menu: HTMLElement, todo: WorkedTodo) => void,
) {
  const menu = h(
    "acme-menu",
    { class: `${name.toLowerCase()}-menu`, placement: "bottom-end" },
    h("acme-menu-trigger", { slot: "trigger", variant: "unstyled" }, mark),
  );
  const fill = () => {
    if (menu.querySelector("acme-menu-content")) {
      return;
    }
    menu.append(
      h(
        "acme-menu-content",
        { "aria-label": name },
        ...choices.map(({ value, label }) =>
          h("acme-menu-item", { type: "radio", name, value }, label),
        ),
      ),
    );
    update(menu, noted(shows, menu));
  };
  for (const kind of ["pointerover", "pointerdown", "focusin"]) {
    menu.addEventListener(kind, fill);
  }
  onChoice(menu, (value) => choose(noted(shows, menu), value));
  return menu;
}

const BLOCKED: Status = "Blocked";

function updateStatusItems(menu: HTMLElement, todo: WorkedTodo) {
  for (const item of menu.querySelectorAll<Item>("acme-menu-item")) {
    item.disabled = !moveTo(todo, item.getAttribute("value") as Status);
  }
  markChoice(menu, todo.status);
}

export function createStatusMenu(actions: TodoActions) {
  // The dots say that a dialog comes next, which asks for what blocks it.
  const menu = badgeMenu(
    "Status",
    createStatus(),
    STATUSES.map((value) => ({ value, label: value === BLOCKED ? "Blocked…" : value })),
    ({ id }, value) => actions.setStatus(id, value as Status),
    updateStatusItems,
  );
  // A choice that is made already sends no change, but its blockers can still be changed.
  menu.addEventListener("click", (event) => {
    if (!(event.target as Element).closest(`acme-menu-item[value="${BLOCKED}"]`)) {
      return;
    }
    const { id, status } = noted(shows, menu);
    if (status === BLOCKED) {
      actions.setStatus(id, BLOCKED);
    }
  });
  return menu;
}

export const createPriorityMenu = (actions: TodoActions) =>
  badgeMenu(
    "Priority",
    createPriority(),
    PRIORITIES.map((value) => ({ value, label: PRIORITY_MARKS[value].label })),
    ({ id }, value) => actions.setPriority(id, value as Priority),
    (menu, { priority }) => markChoice(menu, priority),
  );

export const createBadgeMenus = (actions: TodoActions) =>
  h(
    "acme-h-stack",
    { class: "badge-menus", gap: "8px" },
    createStatusMenu(actions),
    createPriorityMenu(actions),
  );

export function updateStatusMenu(menu: HTMLElement, todo: WorkedTodo) {
  shows.set(menu, todo);
  updateStatus(part(menu, ".status"), todo);
  updateStatusItems(menu, todo);
  setAttribute(part(menu, "acme-menu-trigger"), "aria-label", `Status: ${todo.status}`);
}

export function updatePriorityMenu(menu: HTMLElement, todo: WorkedTodo) {
  shows.set(menu, todo);
  updatePriority(part(menu, ".priority"), todo);
  markChoice(menu, todo.priority);
  setAttribute(
    part(menu, "acme-menu-trigger"),
    "aria-label",
    `Priority: ${PRIORITY_MARKS[todo.priority]?.label ?? todo.priority}`,
  );
  menu.hidden = todo.status === "Done";
}

export function updateBadgeMenus(root: HTMLElement, todo: WorkedTodo) {
  updateStatusMenu(part(root, ".status-menu"), todo);
  updatePriorityMenu(part(root, ".priority-menu"), todo);
}
