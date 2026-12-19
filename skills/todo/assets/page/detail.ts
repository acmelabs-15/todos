/** Everything about one to-do, in a drawer. Its steps are a stepper, and its blockers are links. */
import type { HistoryRow } from "../../scripts/list";
import type { WorkedStep, WorkedTodo } from "../../scripts/todo-rules";
import { dueText } from "./arrange";
import { createBadge, linkOut, linksToTodos, statusMark, type TodoActions, type TodoView, updateBadge } from "./card";
import { fill, h, keyed } from "./dom";
import { drawHistory, nameIds } from "./view";

export interface DetailView extends TodoView {
  todo: WorkedTodo;
  blockedBy: WorkedTodo[];
  blocks: WorkedTodo[];
  history: HistoryRow[];
  /** The doc holds more History than the page. */
  hasOlder: boolean;
  /** The title of the to-do that a link was followed from, or blank. */
  cameFrom: string;
}

export interface DetailActions extends TodoActions {
  back(): void;
}

const sentence = (text: string) => text[0]!.toUpperCase() + text.slice(1);

type Steps = HTMLElement & { value: number };

const section = (name: string, heading: string, ...children: Node[]) =>
  h("section", { class: name }, h("h3", {}, heading), ...children);

function createDetail(actions: DetailActions) {
  const back = h("acme-button", { class: "back", variant: "tertiary", size: "small" });
  back.addEventListener("click", actions.back);
  return [
    back,
    h("acme-data-list", {}, h("dl")),
    section("steps-section", "Steps", h("acme-steps", { orientation: "vertical", "aria-label": "Steps" }, h("p", { slot: "completed" }, "Every step is done."))),
    section("blocked-by", "Blocked by", h("ul", { class: "related" })),
    section("blocks", "Blocks", h("ul", { class: "related" })),
    h("section", { class: "past", "aria-label": "History" }),
  ];
}

function createPanel(step: WorkedStep, actions: DetailActions) {
  const button = h("acme-button", { size: "small" });
  button.addEventListener("click", () => actions.tick(step.id, button.dataset.done !== "true"));
  return h("acme-step-content", { slot: "panels", value: step.id }, h("p", { class: "text" }), h("p", { class: "why" }), button);
}

function updatePanel(panel: HTMLElement, step: WorkedStep, view: DetailView) {
  panel.querySelector(".text")!.textContent = step.text;
  const why = panel.querySelector(".why") as HTMLElement;
  why.hidden = !step.openBlockers.length;
  fill(why, [step.openBlockers, step.openBlockers.map((id) => view.names.get(id))], "Blocked by: ", ...linksToTodos(step.openBlockers, view.names));
  const button = panel.querySelector("acme-button") as HTMLElement & { disabled: boolean; loading: boolean };
  button.dataset.done = String(step.done);
  button.textContent = step.done ? "Mark not done" : "Mark done";
  button.setAttribute("variant", step.done ? "secondary" : "default");
  button.disabled = step.openBlockers.length > 0;
  button.loading = view.saving.has(step.id);
}

/** Steps owns the choice of a step. The page moves it only to another to-do, or on to the next step after a tick. */
function updateSteps(steps: Steps, view: DetailView, actions: DetailActions) {
  const { todo } = view;
  const isStep = (child: Element) => child.localName === "acme-step";
  const keep = new Set(todo.steps.map((step) => step.id));
  for (const child of [...steps.children]) {
    const value = child.getAttribute("value");
    if (value && !keep.has(value)) child.remove();
  }
  for (const step of todo.steps) {
    let mark = [...steps.children].find((child) => isStep(child) && child.getAttribute("value") === step.id) as
      | (HTMLElement & { completed: boolean })
      | undefined;
    let panel = [...steps.children].find((child) => !isStep(child) && child.getAttribute("value") === step.id) as HTMLElement | undefined;
    if (!mark || !panel) {
      mark = h("acme-step", { value: step.id }, h("acme-step-trigger")) as HTMLElement & { completed: boolean };
      panel = createPanel(step, actions);
      steps.append(mark, panel);
    }
    mark.completed = step.done;
    mark.querySelector("acme-step-trigger")!.textContent = step.text;
    updatePanel(panel, step, view);
  }
  const next = todo.nextStep ? todo.steps.findIndex((step) => step.id === todo.nextStep!.id) : todo.steps.length;
  const moved = `${todo.id} ${todo.steps.map((step) => Number(step.done)).join("")}`;
  if (steps.dataset.moved !== moved) {
    steps.dataset.moved = moved;
    steps.value = next;
  }
}

const updateRelated = (element: HTMLElement, todos: WorkedTodo[]) => {
  element.hidden = !todos.length;
  keyed(element.querySelector("ul")!, todos, (todo) => todo.id,
    () => h("li", {}, h("a"), h("span"), createBadge()),
    (row, todo) => {
      const link = row.querySelector("a")!;
      link.href = `#${todo.id}`;
      link.textContent = todo.title;
      fill(row.querySelector("a + span")!, todo.status, statusMark(todo));
      updateBadge(row.querySelector("acme-badge")!, todo);
    });
};

export function drawDetail(drawer: HTMLElement, view: DetailView, actions: DetailActions) {
  const body = drawer.querySelector(".detail") as HTMLElement;
  if (!body.firstElementChild) body.append(...createDetail(actions));
  const find = (selector: string) => body.querySelector(selector) as HTMLElement;
  const { todo } = view;

  const heading = drawer.querySelector('[slot="heading"]') as HTMLElement;
  heading.textContent = todo.title;
  // The link that was followed is gone, so the focus would be lost with it.
  if (drawer.dataset.todo !== todo.id && (drawer as HTMLElement & { open: boolean }).open) heading.focus();
  drawer.dataset.todo = todo.id;
  const back = find(".back");
  back.hidden = !view.cameFrom;
  back.textContent = `Back to ${view.cameFrom}`;
  const state = drawer.querySelector(".state")!;
  if (!state.firstElementChild) state.append(h("span"), createBadge(), h("span", { class: "id" }));
  fill(state.querySelector("span")!, todo.status, statusMark(todo));
  updateBadge(state.querySelector("acme-badge")!, todo);
  state.querySelector(".id")!.textContent = todo.id;

  const due = todo.due && dueText(todo.due, view.today);
  const facts: [string, (Node | string)[]][] = [
    ["Category", [todo.category]],
    ["Due", due ? [todo.status === "Done" ? todo.due : `${sentence(due.text.replace(/^Due /, ""))}${due.text.includes("late") ? ` (${todo.due})` : ""}`] : []],
    ["Tags", todo.tags.map((tag) => h("acme-tag", { size: "small" }, tag))],
    ["Waiting on", todo.waitingOn ? [todo.waitingOn] : []],
    ["Links", todo.links.map(linkOut)],
    ["Notes", todo.notes ? [todo.notes] : []],
  ];
  fill(find("dl"), [todo.category, todo.due, view.today, todo.status, todo.tags, todo.waitingOn, todo.links, todo.notes],
    ...facts.filter(([, value]) => value.length).map(([name, value]) => h("div", {}, h("dt", {}, name), h("dd", {}, ...value))));

  updateSteps(find("acme-steps") as Steps, view, actions);
  updateRelated(find(".blocked-by"), view.blockedBy);
  updateRelated(find(".blocks"), view.blocks);
  const ownSteps = (row: HistoryRow) => row.id.split(/,\s*/).filter((id) => id.startsWith(`${todo.id}.`));
  const changes = view.history.length === 1 ? "1 change" : `${view.history.length} changes`;
  drawHistory(find(".past"), view.history, `History, ${changes}`, (row) => nameIds(ownSteps(row).join(", "), view.names), view.hasOlder);
}
