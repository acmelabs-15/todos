/** Everything about one to-do, in a drawer. Its steps are a stepper, and its blockers are links. */
import type { HistoryRow } from "../../scripts/list";
import type { WorkedTodo } from "../../scripts/todo-rules";
import { ids } from "../../scripts/doc-format";
import type { DrawContext, TodoActions } from "./card";
import { nameFor } from "./context-menu";
import { h, setText } from "./dom";
import { createFacts, updateFacts } from "./facts";
import { drawHistory, nameIds } from "./history";
import { createPriority, createStatus, updateMarks } from "./marks";
import { createDetails, updateDetails } from "./details";
import { createListSection, updateBlockers, updateLinks, updateTodoList } from "./sections";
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
    createFacts(),
    // First what it is, then what is in the way, then what to do, and last what was done.
    createDetails(),
    createListSection("Links", true),
    createListSection("Blocked by", true),
    createListSection("Blocks", true),
    createSteps(actions, true),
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

  updateFacts(find("acme-data-list"), todo, view.today);
  updateSteps(find(".steps"), todo, view);
  updateDetails(find(".details"), todo.id, todo.details);
  updateBlockers(find(".blocked-by"), view.blockedBy, todo.status === "Done" ? [] : todo.externalBlockers);
  updateTodoList(find(".blocks"), view.blocks);
  updateLinks(find(".links"), todo.links);
  const ownSteps = (row: HistoryRow) => ids(row.id).filter((id) => id.startsWith(`${todo.id}.`));
  drawHistory(find(".past"), view.history, "History", (row) => nameIds(ownSteps(row).join(", "), view.names), view.hasOlder);
}
