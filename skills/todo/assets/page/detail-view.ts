/** Everything about one to-do, in a drawer. Its steps are a stepper, and its blockers are links. */
import type { HistoryRow } from "../../scripts/list";
import type { WorkedTodo } from "../../scripts/todo-rules";
import { ids } from "../../scripts/doc-format";
import { dueFact, dueText } from "./arrange";
import type { DrawContext, TodoActions } from "./card";
import { nameFor } from "./context-menu";
import { fill, h, setText } from "./dom";
import { drawHistory, nameIds } from "./history";
import { createPriority, createStatus, categoryMark, dueMark, updateMarks } from "./marks";
import { createDetails, updateDetails } from "./details";
import { createListSection, updateLinks, updateTodoList } from "./sections";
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

function createDetail(actions: DetailActions) {
  const back = h("acme-button", { class: "back", variant: "tertiary", size: "small" });
  back.addEventListener("click", actions.back);
  return [
    back,
    h("acme-data-list", {}, h("dl")),
    createSteps(actions, true),
    createDetails(),
    createListSection("Blocked by", true),
    createListSection("Blocks", true),
    createListSection("Links", true),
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
    ["Category", [categoryMark(todo.category)]],
    ["Due", due ? [dueMark({ text: due, urgent: todo.status !== "Done" && dueText(todo.due, view.today).urgent })] : []],
    ["Tags", todo.tags.map((tag) => h("acme-tag", { size: "small" }, tag))],
    ["Waiting on", todo.waitingOn ? [todo.waitingOn] : []],
  ];
  fill(find("dl"), [todo.category, todo.due, view.today, todo.status, todo.tags, todo.waitingOn],
    ...facts.filter(([, value]) => value.length).map(([name, value]) => h("div", {}, h("dt", {}, name), h("dd", {}, ...value))));

  updateSteps(find(".steps"), todo, view);
  updateDetails(find(".details"), todo.id, todo.details);
  updateTodoList(find(".blocked-by"), view.blockedBy);
  updateTodoList(find(".blocks"), view.blocks);
  updateLinks(find(".links"), todo.links);
  const ownSteps = (row: HistoryRow) => ids(row.id).filter((id) => id.startsWith(`${todo.id}.`));
  drawHistory(find(".past"), view.history, "History", (row) => nameIds(ownSteps(row).join(", "), view.names), view.hasOlder);
}
