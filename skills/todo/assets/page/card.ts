/** A to-do as a card, and the groups of cards in the Order and Dates views. */
import type { WorkedStep, WorkedTodo } from "../../scripts/todo-rules";
import { dueText } from "./arrange";
import { fill, h, keyed, setText } from "./dom";
import { createPriority, createStatus, linkOut, linksToTodos, updateMarks } from "./marks";
import { createStepper, updateStepper } from "./stepper";

/** What every view needs to draw a to-do. */
export interface DrawContext {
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

interface CardActions extends TodoActions {
  draw(): void;
}

function createStep(step: WorkedStep, actions: TodoActions) {
  const checkbox = h("acme-checkbox", { size: "large" }, h("span", { class: "text" }), h("span", { slot: "description" }));
  checkbox.addEventListener("acme-change", (event) =>
    actions.tick(step.id, (event as CustomEvent<{ checked: boolean }>).detail.checked),
  );
  return h("li", { class: "step" }, checkbox);
}

function updateStep(element: HTMLElement, step: WorkedStep, todo: WorkedTodo, context: DrawContext) {
  const checkbox = element.querySelector("acme-checkbox") as HTMLElement & { checked: boolean; disabled: boolean };
  // The card already says what blocks the whole to-do.
  const own = step.openBlockers.filter((id) => !todo.openBlockers.includes(id));
  const why = checkbox.querySelector('[slot="description"]') as HTMLElement;
  why.hidden = !own.length;
  setText(why, own.length ? `After: ${own.map((id) => context.names.get(id) ?? id).join(", ")}` : "");
  setText(checkbox.querySelector(".text")!, step.text);
  checkbox.checked = step.done;
  checkbox.disabled = step.openBlockers.length > 0;
  element.toggleAttribute("data-done", step.done);
  const spinner = element.querySelector("acme-spinner");
  if (!context.saving.has(step.id)) spinner?.remove();
  else if (!spinner) element.append(h("acme-spinner", { size: "small", label: "Saving" }));
}

/** The steps of a card. A to-do with more than one step gets a section that opens to show them all. */
function createSteps(actions: CardActions) {
  const all = h("acme-collapsible", { class: "all-steps" },
    h("acme-collapsible-trigger"),
    h("acme-collapsible-content", {}, createStepper()),
  );
  // The stepper is drawn only while it is open, because most cards stay closed.
  all.addEventListener("acme-expanded-change", actions.draw);
  return [all, h("ul", { class: "steps now" })];
}

const createTodo = (actions: CardActions) =>
  h("li", { class: "todo" },
    h("acme-card", { as: "article" },
      h("acme-card-body", {},
        h("div", { class: "title" }, h("h3", {}, h("a")), createPriority()),
        h("div", { class: "facts" }, createStatus(), h("span", { class: "more" })),
        h("acme-data-list", { size: "small", class: "relations" }, h("dl")),
        ...createSteps(actions),
        h("div", { class: "links" }),
      ),
    ),
  );

function updateTodo(element: HTMLElement, todo: WorkedTodo, context: DrawContext, actions: CardActions) {
  const find = (selector: string) => element.querySelector(selector) as HTMLElement;
  const isDone = todo.status === "Done";
  const isHeld = todo.status === "Waiting" || todo.status === "Blocked";
  element.dataset.todo = todo.id;
  element.toggleAttribute("data-done", isDone);
  find("acme-card").setAttribute("variant", isDone || isHeld ? "subtle" : "default");
  const title = find("h3 a");
  setText(title, todo.title);
  title.setAttribute("href", `#${todo.id}`);
  updateMarks(element, todo);

  const due = todo.due && !isDone ? dueText(todo.due, context.today) : undefined;
  fill(find(".facts .more"), [todo.category, todo.tags, due],
    due && h("span", { class: due.urgent ? "urgent" : "" }, due.text),
    h("span", {}, todo.category),
    ...todo.tags.map((tag) => h("acme-tag", { size: "small" }, tag)),
  );

  const waiting = isDone ? [] : (context.neededFor.get(todo.id) ?? []);
  const relations: [name: string, value: (Node | string)[]][] = isDone
    ? []
    : [
        ["Waiting on", todo.waitingOn ? [todo.waitingOn] : []],
        ["Blocked by", linksToTodos(todo.openBlockers, context.names)],
        ["Needed for", linksToTodos(waiting, context.names)],
      ];
  const shown = relations.filter(([, value]) => value.length);
  find("acme-data-list").hidden = !shown.length;
  fill(find("dl"), [isDone, todo.waitingOn, todo.openBlockers, waiting, [...todo.openBlockers, ...waiting].map((id) => context.names.get(id))],
    ...shown.map(([name, value]) => h("div", {}, h("dt", {}, name), h("dd", {}, ...value))));

  const inSight = todo.steps.filter((step) => step === todo.nextStep || context.touched.has(step.id));
  keyed(find(".now"), inSight, (step) => step.id, (step) => createStep(step, actions), (row, step) => updateStep(row, step, todo, context));
  const all = find(".all-steps") as HTMLElement & { expanded: boolean };
  all.hidden = todo.steps.length < 2;
  setText(find("acme-collapsible-trigger"), `${todo.steps.filter((step) => step.done).length} of ${todo.steps.length} steps done`);
  if (all.expanded) updateStepper(find("acme-steps"), todo, context, actions);

  fill(find(".links"), todo.links, ...todo.links.map(linkOut));
}

export interface CardGroup {
  /** Stays the same when the name counts something. */
  key: string;
  name: string;
  todos: WorkedTodo[];
}

const headingId = ({ key }: CardGroup) => `group-${key.toLowerCase().replaceAll(" ", "-")}`;

export function drawCards(root: HTMLElement, groups: CardGroup[], context: DrawContext, actions: CardActions) {
  keyed(root, groups, (group) => group.key,
    (group) => h("section", { class: "group", "aria-labelledby": headingId(group) }, h("h2", { id: headingId(group) }), h("ol", { class: "todos" })),
    (section, group) => {
      setText(section.querySelector("h2")!, group.name);
      keyed(section.querySelector(".todos")!, group.todos, (todo) => todo.id, () => createTodo(actions), (element, todo) =>
        updateTodo(element, todo, context, actions));
    });
}
