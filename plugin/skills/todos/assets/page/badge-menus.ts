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

/** The to-do that each menu shows now. */
const shows = new WeakMap<HTMLElement, WorkedTodo>();

/**
 * A menu whose choices are made when a person points at its badge or reaches it
 * with the Tab key. Each menu of the design system (0.3.5) reads the whole theme
 * again when anything around it changes, so a list full of them takes seconds.
 */
function badgeMenu(
  name: string,
  mark: HTMLElement,
  choices: { value: string; label: string }[],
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
  return menu;
}

const BLOCKED: Status = "Blocked";

/** What a person can choose as the status. The dots say that a dialog comes next, which asks for what blocks it. */
export const STATUS_CHOICES = STATUSES.map((value) => ({
  value,
  label: value === BLOCKED ? "Blocked…" : value,
}));

/**
 * Follows the statuses in a menu. A choice that is made already sends no change,
 * but the blockers of a to-do can still be changed.
 */
export function followStatuses(
  menu: HTMLElement,
  shown: () => WorkedTodo | undefined,
  { setStatus }: Pick<TodoActions, "setStatus">,
) {
  onChoice(menu, (value) => {
    const todo = shown();
    if (todo) {
      setStatus(todo.id, value as Status);
    }
  });
  menu.addEventListener("click", (event) => {
    const todo = shown();
    const isBlocked = (event.target as Element).closest(`acme-menu-item[value="${BLOCKED}"]`);
    if (isBlocked && todo?.status === BLOCKED) {
      setStatus(todo.id, BLOCKED);
    }
  });
}

export function createStatusMenu(actions: TodoActions) {
  const menu = badgeMenu("Status", createStatus(), STATUS_CHOICES, (each, todo) =>
    markChoice(each, todo.status),
  );
  followStatuses(menu, () => noted(shows, menu), actions);
  return menu;
}

export function createPriorityMenu(actions: TodoActions) {
  const menu = badgeMenu(
    "Priority",
    createPriority(),
    PRIORITIES.map((value) => ({ value, label: PRIORITY_MARKS[value].label })),
    (each, { priority }) => markChoice(each, priority),
  );
  onChoice(menu, (value) => actions.setPriority(noted(shows, menu).id, value as Priority));
  return menu;
}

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
  markChoice(menu, todo.status);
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
