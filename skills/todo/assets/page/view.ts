/** Draws the list. It changes what is there instead of drawing it again, so focus and scroll stay. */
import type { HistoryRow, Todo } from "../../scripts/list";
import type { WorkedStep, WorkedTodo } from "../../scripts/todo-rules";
import { dueText } from "./arrange";

type Child = Node | string | false | undefined;

/** Makes an element. Text is always text, so nothing a list holds can turn into markup. */
export function h(tag: string, attributes: Record<string, string | boolean> = {}, ...children: Child[]): HTMLElement {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (value !== false) element.setAttribute(name, value === true ? "" : value);
  }
  element.append(...children.filter((child): child is Node | string => Boolean(child)));
  return element;
}

/** Makes a parent hold one child for each item, in order, and keeps the ones it already has. */
function keyed<T>(parent: Element, items: T[], key: (item: T) => string, create: (item: T) => HTMLElement, update: (element: HTMLElement, item: T) => void) {
  const old = new Map([...parent.children].map((child) => [(child as HTMLElement).dataset.key, child as HTMLElement]));
  let place = parent.firstElementChild;
  for (const item of items) {
    const element = old.get(key(item)) ?? create(item);
    element.dataset.key = key(item);
    old.delete(key(item));
    update(element, item);
    if (element === place) place = place.nextElementSibling;
    else parent.insertBefore(element, place);
  }
  for (const element of old.values()) element.remove();
}

/** Fills an element again only when what it shows has changed. */
function fill(element: Element, shows: unknown, ...children: Child[]) {
  const mark = JSON.stringify(shows);
  const holder = element as HTMLElement;
  if (holder.dataset.shows === mark) return;
  holder.dataset.shows = mark;
  element.replaceChildren(...children.filter((child): child is Node | string => Boolean(child)));
}

const PRIORITIES = {
  P0: { label: "Today", variant: "red" },
  P1: { label: "Now", variant: "amber" },
  P2: { label: "Soon", variant: "gray" },
  P3: { label: "Someday", variant: "gray" },
} as const;

const GROUPS = { open: "to do, in order", done: "done" };
type Group = keyof typeof GROUPS;

export interface ListView {
  groups: Record<Group, WorkedTodo[]>;
  /** The to-dos that wait for each to-do. */
  neededFor: Map<string, string[]>;
  /** Every to-do and step, to name a blocker. */
  names: Map<string, string>;
  today: string;
  /** To-dos that show all their steps. */
  open: Set<string>;
  /** Steps that were ticked on this visit. They stay in sight, so that an undo is one click. */
  touched: Set<string>;
  /** Steps whose tick is being saved. */
  saving: Set<string>;
}

export interface Actions {
  tick(stepId: string, done: boolean): void;
  toggle(todoId: string): void;
}

/** Names to-dos and steps the way a person says it: "Pick a park, Buy a blanket and 2 more". */
export function named(ids: string[], names: Map<string, string>) {
  const known = ids.map((id) => names.get(id) ?? id);
  const last = known.length > 3 ? `${known.length - 2} more` : known.at(-1)!;
  const first = known.slice(0, known.length > 3 ? 2 : -1);
  return first.length ? `${first.join(", ")} and ${last}` : last;
}

function createStep(step: WorkedStep, actions: Actions) {
  const checkbox = h("acme-checkbox", { size: "large" }, h("span", { class: "text" }), h("span", { slot: "description" }));
  checkbox.addEventListener("acme-change", (event) => actions.tick(step.id, (event as CustomEvent<{ checked: boolean }>).detail.checked));
  return h("li", { class: "step" }, checkbox);
}

function updateStep(element: HTMLElement, step: WorkedStep, view: ListView) {
  const checkbox = element.querySelector("acme-checkbox") as HTMLElement & { checked: boolean; disabled: boolean };
  const blocked = step.openBlockers.length > 0;
  checkbox.querySelector(".text")!.textContent = step.text;
  const why = checkbox.querySelector('[slot="description"]') as HTMLElement;
  why.textContent = blocked ? `After ${named(step.openBlockers, view.names)}` : "";
  why.hidden = !blocked;
  checkbox.checked = step.done;
  checkbox.disabled = blocked;
  element.toggleAttribute("data-done", step.done);
  const spinner = element.querySelector("acme-spinner");
  if (view.saving.has(step.id)) {
    if (!spinner) element.append(h("acme-spinner", { size: "small", label: "Saving" }));
  } else spinner?.remove();
}

function createTodo(todo: WorkedTodo, actions: Actions) {
  const more = h("acme-button", { variant: "tertiary", size: "small", class: "expand", "aria-expanded": "false" });
  more.addEventListener("click", () => actions.toggle(todo.id));
  return h("li", { class: "todo" },
    h("acme-card", { as: "article" },
      h("acme-card-body", {},
        h("div", { class: "title" }, h("h3"), h("acme-badge", { size: "small", contrast: "low" })),
        h("div", { class: "facts" }),
        h("p", { class: "held" }),
        h("p", { class: "needed" }),
        h("ul", { class: "steps" }),
        h("p", { class: "notes" }),
        h("div", { class: "more" }, more, h("span", { class: "links" })),
      ),
    ),
  );
}

/** The steps to show: all of them when the to-do is open, else the next one and the ones just ticked. */
const stepsInSight = (todo: WorkedTodo, view: ListView) =>
  view.open.has(todo.id) ? todo.steps : todo.steps.filter((step) => step === todo.nextStep || view.touched.has(step.id));

function updateTodo(element: HTMLElement, todo: WorkedTodo, view: ListView, actions: Actions) {
  const find = (selector: string) => element.querySelector(selector) as HTMLElement;
  const { label, variant } = PRIORITIES[todo.priority] ?? PRIORITIES.P2;
  const isOpen = view.open.has(todo.id);
  const isDone = todo.status === "Done";
  const doneSteps = todo.steps.filter((step) => step.done).length;
  const steps = stepsInSight(todo, view);

  element.toggleAttribute("data-done", isDone);
  find("h3").textContent = todo.title;
  const badge = find("acme-badge");
  badge.setAttribute("variant", isDone ? "green" : variant);
  badge.textContent = isDone ? "Done" : label;
  badge.title = isDone ? "Every step is done" : `Priority ${todo.priority}`;

  const due = todo.due && !isDone ? dueText(todo.due, view.today) : undefined;
  const progress = todo.steps.length > 1 && !isDone && `${doneSteps} of ${todo.steps.length} done`;
  fill(find(".facts"), [todo.category, todo.tags, due, progress],
    due && h("span", { class: due.urgent ? "urgent" : "" }, due.text),
    h("span", {}, todo.category),
    progress && h("span", {}, progress),
    ...todo.tags.map((tag) => h("acme-tag", { size: "small" }, tag)),
  );

  const held = isDone ? "" : todo.waitingOn || (todo.openBlockers.length ? named(todo.openBlockers, view.names) : "");
  const heldLine = find(".held");
  heldLine.hidden = !held;
  fill(heldLine, [held, Boolean(todo.waitingOn)],
    h(todo.waitingOn ? "acme-schedule-icon" : "acme-block-icon", { size: "16" }),
    h("span", {}, `${todo.waitingOn ? "Waiting on" : "Blocked by"}: ${held}`),
  );

  const waiting = isDone ? [] : (view.neededFor.get(todo.id) ?? []);
  const neededLine = find(".needed");
  neededLine.hidden = !waiting.length;
  neededLine.textContent = waiting.length ? `Needed for: ${named(waiting, view.names)}` : "";
  find("acme-card").setAttribute("variant", isDone || todo.status === "Waiting" || todo.status === "Blocked" ? "subtle" : "default");

  keyed(find(".steps"), steps, (step) => step.id, (step) => createStep(step, actions), (row, step) => updateStep(row, step, view));

  const notes = find(".notes");
  notes.hidden = !isOpen || !todo.notes;
  notes.textContent = todo.notes;

  const expand = find(".expand");
  expand.hidden = todo.steps.length === 1 && !todo.notes;
  expand.setAttribute("aria-expanded", String(isOpen));
  expand.setAttribute("aria-label", `${isOpen ? "Show less of" : "Show all of"} ${todo.title}`);
  expand.textContent = isOpen ? "Show less" : todo.steps.length === 1 ? "Show notes" : `Show all ${todo.steps.length} steps`;
  fill(find(".links"), todo.links, ...todo.links.map(linkTo));
}

const linkTo = ({ text, url }: Todo["links"][number]) =>
  h("acme-link", { href: /^https?:\/\//.test(url) ? url : false, target: "_blank", rel: "noopener" }, text);

export function drawList(root: HTMLElement, view: ListView, actions: Actions) {
  root.querySelector(".skeleton-list")?.remove();
  const groups = (Object.keys(GROUPS) as Group[]).filter((group) => view.groups[group].length);
  keyed(root, groups, (group) => group,
    (group) => h("section", { class: "group", "aria-labelledby": `group-${group}` }, h("h2", { id: `group-${group}` }), h("ol", { class: "todos" })),
    (section, group) => {
      fill(section.querySelector("h2")!, view.groups[group].length, `${view.groups[group].length} ${GROUPS[group]}`);
      keyed(section.querySelector(".todos")!, view.groups[group], (todo) => todo.id,
        (todo) => createTodo(todo, actions),
        (element, todo) => updateTodo(element, todo, view, actions));
    });
}

export interface FilterView {
  categories: { name: string; open: number }[];
  category: string;
  tags: string[];
  chosenTags: string[];
}

export interface FilterActions {
  category(name: string): void;
  tag(name: string, chosen: boolean): void;
}

export function drawFilters(root: HTMLElement, view: FilterView, actions: FilterActions) {
  if (root.querySelector(".bones")) {
    root.replaceChildren(
      h("section", {}, h("h2", {}, "Categories"), h("ul", { class: "categories" })),
      h("section", { class: "tag-section" }, h("h2", {}, "Tags"), h("div", { class: "tags" })),
    );
  }
  const total = view.categories.reduce((sum, category) => sum + category.open, 0);
  keyed(root.querySelector(".categories")!, [{ name: "", open: total }, ...view.categories], (category) => category.name || "everything",
    ({ name }) => {
      const button = h("button", { type: "button", class: "category" }, h("span", {}, name || "Everything"), h("span"));
      button.addEventListener("click", () => actions.category(name));
      return h("li", {}, button);
    },
    (element, { name, open }) => {
      const button = element.firstElementChild!;
      button.setAttribute("aria-pressed", String(name === view.category));
      button.setAttribute("aria-label", `${name || "Everything"}, ${open} open`);
      button.lastElementChild!.textContent = String(open);
    });
  (root.querySelector(".tag-section") as HTMLElement).hidden = !view.tags.length;
  keyed(root.querySelector(".tags")!, view.tags, (tag) => tag,
    (tag) => {
      const button = h("acme-toggle-button", { size: "small", variant: "secondary" }, tag);
      button.addEventListener("acme-change", (event) => actions.tag(tag, (event as CustomEvent<{ pressed: boolean }>).detail.pressed));
      return button;
    },
    (button, tag) => ((button as HTMLElement & { pressed: boolean }).pressed = view.chosenTags.includes(tag)));
}

const shortDate = (date: string) =>
  new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

export function drawHistory(root: HTMLElement, rows: HistoryRow[], names: Map<string, string>) {
  if (!rows.length) return root.replaceChildren();
  if (!root.firstElementChild) {
    root.append(
      h("acme-collapsible", {},
        h("acme-collapsible-trigger", {}, "Recent history"),
        h("acme-collapsible-content", {}, h("ul", { class: "rows" })),
      ),
    );
  }
  fill(root.querySelector(".rows")!, rows,
    ...rows.map((row) => h("li", {}, h("time", { datetime: row.date }, shortDate(row.date)), h("span", { title: row.id }, `${named(row.id.split(/,\s*/), names)}: ${row.change}`))));
}

export interface SyncLook {
  kind: "busy" | "success" | "info" | "warning" | "error";
  text: string;
  /** The button's label, when the person can do something. */
  action?: string;
  acting?: boolean;
}

export function drawSync(output: HTMLElement, button: HTMLElement, look: SyncLook) {
  fill(output, [look.kind, look.text],
    look.kind === "busy"
      ? h("span", { class: "tools" }, h("acme-spinner", { size: "small" }), look.text)
      : h("acme-status", { value: look.kind, variant: look.kind, label: look.text }),
  );
  button.hidden = !look.action;
  if (look.action) button.textContent = look.action;
  button.toggleAttribute("loading", Boolean(look.acting));
}

/** A message over the list. No message takes it away. */
export function drawNotice(root: HTMLElement, notice?: { variant: "error" | "warning"; heading: string; text: string }) {
  fill(root, notice ?? null,
    notice && h("acme-alert", { variant: notice.variant, role: "alert", heading: notice.heading }, notice.text));
}

export function drawEmpty(root: HTMLElement, heading: string, text: string, action?: { label: string; run: () => void }) {
  const button = action && h("acme-button", { slot: "actions", variant: "secondary", size: "small" }, action.label);
  button?.addEventListener("click", action!.run);
  root.replaceChildren(
    h("acme-empty-state", { "data-key": "empty" }, h("h2", { slot: "heading" }, heading), h("p", { slot: "description" }, text), button),
  );
}
