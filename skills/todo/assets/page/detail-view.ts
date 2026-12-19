/** Everything about one to-do, in a drawer. Its steps are a stepper, and its blockers are links. */
import type { HistoryRow } from "../../scripts/list";
import type { WorkedTodo } from "../../scripts/todo-rules";
import { ids } from "../../scripts/doc-format";
import { dueFact, dueText } from "./arrange";
import type { DrawContext, TodoActions } from "./card";
import { nameFor } from "./context-menu";
import { fill, h, setText } from "./dom";
import { drawHistory, nameIds } from "./history";
import { createPriority, createStatus, dueMark, linkOut, updateMarks } from "./marks";
import { createDetails, updateDetails } from "./details";
import { createRelated, updateRelated } from "./related";
import { createSteps, updateSteps } from "./steps";

export interface DetailView extends DrawContext {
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

const section = (name: string, heading: string, ...children: Node[]) =>
  h("section", { class: name }, h("h3", {}, heading), ...children);

function createDetail(actions: DetailActions) {
  const back = h("acme-button", { class: "back", variant: "tertiary", size: "small" });
  back.addEventListener("click", actions.back);
  return [
    back,
    h("acme-data-list", {}, h("dl")),
    section("steps-section", "Steps", createSteps(actions, true)),
    createDetails(),
    createRelated("Blocked by", true),
    createRelated("Blocks", true),
    h("section", { class: "past", "aria-label": "History" }),
  ];
}

export function drawDetail(drawer: HTMLElement, view: DetailView, actions: DetailActions) {
  const body = drawer.querySelector(".detail") as HTMLElement;
  if (!body.firstElementChild) body.append(...createDetail(actions));
  const find = (selector: string) => body.querySelector(selector) as HTMLElement;
  const { todo } = view;

  const heading = drawer.querySelector('[slot="heading"]') as HTMLElement;
  setText(heading, todo.title);
  // The link that was followed is gone, so the focus would be lost with it.
  if (drawer.dataset.todo !== todo.id && (drawer as HTMLElement & { open: boolean }).open) heading.focus();
  drawer.dataset.todo = todo.id;
  const back = find(".back");
  back.hidden = !view.cameFrom;
  setText(back, `Back to ${view.cameFrom}`);
  const line = drawer.querySelector(".status-line")!;
  if (!line.firstElementChild) line.append(createStatus(), createPriority(), h("span", { class: "id" }), h("acme-copy-button", { variant: "tertiary", size: "tiny", "aria-label": "Copy ID and title" }, h("span", { class: "sr" }, "Copy ID and title")));
  updateMarks(line, todo);
  setText(line.querySelector(".id")!, todo.id);

  (line.querySelector("acme-copy-button") as HTMLElement & { value: string }).value = nameFor(todo);

  const due = dueFact(todo, view.today);
  const facts: [string, (Node | string)[]][] = [
    ["Category", [h("acme-tag", { size: "small" }, todo.category)]],
    ["Due", due ? [dueMark({ text: due, urgent: todo.status !== "Done" && dueText(todo.due, view.today).urgent })] : []],
    ["Tags", todo.tags.map((tag) => h("acme-tag", { size: "small" }, tag))],
    ["Waiting on", todo.waitingOn ? [todo.waitingOn] : []],
    ["Links", todo.links.map(linkOut)],
  ];
  fill(find("dl"), [todo.category, todo.due, view.today, todo.status, todo.tags, todo.waitingOn, todo.links],
    ...facts.filter(([, value]) => value.length).map(([name, value]) => h("div", {}, h("dt", {}, name), h("dd", {}, ...value))));

  updateSteps(find(".steps"), todo, view);
  updateDetails(find(".details"), todo.id, todo.details);
  updateRelated(find(".blocked-by"), view.blockedBy);
  updateRelated(find(".blocks"), view.blocks);
  const ownSteps = (row: HistoryRow) => ids(row.id).filter((id) => id.startsWith(`${todo.id}.`));
  const changes = view.history.length === 1 ? "1 change" : `${view.history.length} changes`;
  drawHistory(find(".past"), view.history, `History, ${changes}`, (row) => nameIds(ownSteps(row).join(", "), view.names), view.hasOlder);
}
