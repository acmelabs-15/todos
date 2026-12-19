/** A to-do as a card, and the groups of cards in the Order and Dates views. */
import type { WorkedStep, WorkedTodo } from "../../scripts/todo-rules";
import { dueText } from "./arrange";
import { fill, h, keyed } from "./dom";

const PRIORITIES = {
  P0: { label: "Today", variant: "red" },
  P1: { label: "Now", variant: "amber" },
  P2: { label: "Soon", variant: "gray" },
  P3: { label: "Someday", variant: "gray" },
} as const;

/** What every view needs to draw a to-do. */
export interface TodoView {
  /** The title of each to-do and the text of each step. */
  names: Map<string, string>;
  /** The open to-dos that wait for each to-do. */
  neededFor: Map<string, string[]>;
  today: string;
  /** Steps that were ticked on this visit. They stay in sight, so that an undo is one click. */
  touched: Set<string>;
  /** Steps whose tick is being saved. */
  saving: Set<string>;
}

export interface TodoActions {
  tick(stepId: string, done: boolean): void;
}

/** A link to the detail of the to-do that an ID belongs to. */
export const linkToTodo = (id: string, names: Map<string, string>) =>
  h("acme-link", { href: `#${id.split(".")[0]}` }, names.get(id) ?? id);

/** Links with words between them: "Pick a park, Buy a blanket and Sweep". */
export const linksToTodos = (ids: string[], names: Map<string, string>) =>
  ids.flatMap((id, index) => [index === 0 ? "" : index === ids.length - 1 ? " and " : ", ", linkToTodo(id, names)]);

/** Says how urgent a to-do is. A done one has nothing urgent left. */
export function updateBadge(badge: HTMLElement, todo: WorkedTodo) {
  const { label, variant } = PRIORITIES[todo.priority] ?? PRIORITIES.P2;
  badge.hidden = todo.status === "Done";
  badge.setAttribute("variant", variant);
  badge.textContent = label;
  badge.title = `Priority ${todo.priority}`;
}

const STATUSES = { "To do": "neutral", "In progress": "info", Waiting: "warning", Blocked: "error", Done: "success" } as const;

/** Where a to-do stands, as a dot with its word. Priority is a pill, so the two never look alike. */
export const statusMark = ({ status }: Pick<WorkedTodo, "status">) => h("acme-status", { class: "status", value: status, label: status, variant: STATUSES[status] });

export const createBadge = () => h("acme-badge", { size: "small", contrast: "low" });

function createStep(step: WorkedStep, actions: TodoActions) {
  const checkbox = h("acme-checkbox", { size: "large" }, h("span", { class: "text" }), h("span", { slot: "description" }));
  checkbox.addEventListener("acme-change", (event) =>
    actions.tick(step.id, (event as CustomEvent<{ checked: boolean }>).detail.checked),
  );
  return h("li", { class: "step" }, checkbox);
}

function updateStep(element: HTMLElement, step: WorkedStep, todo: WorkedTodo, view: TodoView) {
  const checkbox = element.querySelector("acme-checkbox") as HTMLElement & { checked: boolean; disabled: boolean };
  // The card already says what blocks the whole to-do.
  const own = step.openBlockers.filter((id) => !todo.openBlockers.includes(id));
  const why = checkbox.querySelector('[slot="description"]') as HTMLElement;
  why.hidden = !own.length;
  why.textContent = own.length ? `After: ${own.map((id) => view.names.get(id) ?? id).join(", ")}` : "";
  checkbox.querySelector(".text")!.textContent = step.text;
  checkbox.checked = step.done;
  checkbox.disabled = step.openBlockers.length > 0;
  element.toggleAttribute("data-done", step.done);
  const spinner = element.querySelector("acme-spinner");
  if (!view.saving.has(step.id)) spinner?.remove();
  else if (!spinner) element.append(h("acme-spinner", { size: "small", label: "Saving" }));
}

/** The steps of a card. A to-do with more than one step gets a section that opens to show them all. */
const createSteps = () => [
  h("acme-collapsible", { class: "all-steps" },
    h("acme-collapsible-trigger"),
    h("acme-collapsible-content", {}, h("ul", { class: "steps" })),
  ),
  h("ul", { class: "steps now" }),
];

const createTodo = () =>
  h("li", { class: "todo" },
    h("acme-card", { as: "article" },
      h("acme-card-body", {},
        h("div", { class: "title" }, h("h3", {}, h("a")), createBadge()),
        h("div", { class: "facts" }),
        h("p", { class: "held" }),
        h("p", { class: "needed" }),
        ...createSteps(),
        h("div", { class: "links" }),
      ),
    ),
  );

function updateTodo(element: HTMLElement, todo: WorkedTodo, view: TodoView, actions: TodoActions) {
  const find = (selector: string) => element.querySelector(selector) as HTMLElement;
  const isDone = todo.status === "Done";
  const isHeld = todo.status === "Waiting" || todo.status === "Blocked";
  element.toggleAttribute("data-done", isDone);
  find("acme-card").setAttribute("variant", isDone || isHeld ? "subtle" : "default");
  const title = find("h3 a");
  title.textContent = todo.title;
  title.setAttribute("href", `#${todo.id}`);
  updateBadge(find("acme-badge"), todo);

  const due = todo.due && !isDone ? dueText(todo.due, view.today) : undefined;
  fill(find(".facts"), [todo.status, todo.category, todo.tags, due],
    statusMark(todo),
    due && h("span", { class: due.urgent ? "urgent" : "" }, due.text),
    h("span", {}, todo.category),
    ...todo.tags.map((tag) => h("acme-tag", { size: "small" }, tag)),
  );

  const held = find(".held");
  held.hidden = isDone || !(todo.waitingOn || todo.openBlockers.length);
  fill(held, [todo.waitingOn, todo.openBlockers, todo.openBlockers.map((id) => view.names.get(id))],
    h(todo.waitingOn ? "acme-schedule-icon" : "acme-block-icon", { size: "16" }),
    todo.waitingOn ? h("span", {}, `Waiting on: ${todo.waitingOn}`) : h("span", {}, "Blocked by: ", ...linksToTodos(todo.openBlockers, view.names)),
  );

  const waiting = isDone ? [] : (view.neededFor.get(todo.id) ?? []);
  const needed = find(".needed");
  needed.hidden = !waiting.length;
  fill(needed, [waiting, waiting.map((id) => view.names.get(id))], "Needed for: ", ...linksToTodos(waiting, view.names));

  const inSight = todo.steps.filter((step) => step === todo.nextStep || view.touched.has(step.id));
  const drawSteps = (list: HTMLElement, steps: WorkedStep[]) =>
    keyed(list, steps, (step) => step.id, (step) => createStep(step, actions), (row, step) => updateStep(row, step, todo, view));
  drawSteps(find(".now"), inSight);
  const all = find(".all-steps");
  all.hidden = todo.steps.length < 2;
  find("acme-collapsible-trigger").textContent = `${todo.steps.filter((step) => step.done).length} of ${todo.steps.length} steps done`;
  if (!all.hidden) drawSteps(all.querySelector(".steps")!, todo.steps);

  fill(find(".links"), todo.links, ...todo.links.map(linkOut));
}

/** A link to somewhere else. An address that is not a web address gets no link. */
export const linkOut = ({ text, url }: WorkedTodo["links"][number]) =>
  h("acme-link", { href: /^https?:\/\//.test(url) ? url : false, target: "_blank", rel: "noopener" }, text);

export interface CardGroup {
  name: string;
  todos: WorkedTodo[];
}

export function drawCards(root: HTMLElement, groups: CardGroup[], view: TodoView, actions: TodoActions) {
  keyed(root, groups, (group) => group.name.replace(/^\d+ /, ""),
    (group) => h("section", { class: "group", "aria-label": group.name }, h("h2"), h("ol", { class: "todos" })),
    (section, group) => {
      section.querySelector("h2")!.textContent = group.name;
      keyed(section.querySelector(".todos")!, group.todos, (todo) => todo.id, createTodo, (element, todo) =>
        updateTodo(element, todo, view, actions));
    });
}
