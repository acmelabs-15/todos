/** Everything about one to-do, in a drawer. Its steps are a stepper, and its blockers are links. */
import type { HistoryRow } from "../../scripts/list";
import type { WorkedTodo } from "../../scripts/todo-rules";
import { ids } from "../../scripts/doc-format";
import type { DrawContext, TodoActions } from "./card";
import { createBadgeMenus, updateBadgeMenus } from "./badge-menus";
import { h, setText } from "./dom";
import { createFacts, updateFacts } from "./facts";
import { createHistory, nameIds, updateHistory } from "./history";
import { createDetails, updateDetails } from "./details";
import { createLinks, createSection, createTodoSection, updateCount, updateLinks, updateTodoSection } from "./sections";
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
  /** Asks whether a to-do should no longer block another one. */
  unblock(id: string, blocker: string): void;
}

function createDetail(actions: DetailActions) {
  const back = h("acme-button", { class: "back", variant: "tertiary", size: "small" });
  back.addEventListener("click", actions.back);
  const dismiss = h("acme-button", { slot: "actions", variant: "secondary", size: "small" }, "Dismiss");
  dismiss.addEventListener("click", () => actions.dismiss(dismiss.closest<HTMLElement>("[data-todo]")!.dataset.todo!));
  return [
    back,
    h("acme-alert", { class: "suggestion", heading: "Claude suggests" }, h("span"), dismiss),
    createFacts(),
    // First what it is, then what to do, then what is in the way, and last what belongs to it.
    createDetails(),
    createSteps(actions, true),
    createTodoSection("Blocked by"),
    createTodoSection("Blocks"),
    createLinks(),
    createSection("History", ...createHistory()),
  ];
}

export function drawDetail(drawer: HTMLElement, view: DetailView, actions: DetailActions) {
  const body = drawer.querySelector(".detail") as HTMLElement;
  if (!body.firstElementChild) body.append(...createDetail(actions));
  const find = (selector: string) => body.querySelector(selector) as HTMLElement;
  const { todo } = view;
  // What a person opened stays open while they go from one to-do to the next, and is closed again the next time.
  if (!(drawer as HTMLElement & { open: boolean }).open) {
    for (const section of body.querySelectorAll<HTMLElement & { expanded: boolean }>(".section")) section.expanded = false;
  }

  const heading = drawer.querySelector('[slot="heading"]') as HTMLElement;
  setText(heading, todo.title);
  // The link that was followed is gone, so the focus would be lost with it.
  if (drawer.dataset.todo !== todo.id && (drawer as HTMLElement & { open: boolean }).open) heading.focus();
  drawer.dataset.todo = todo.id;
  const back = find(".back");
  back.hidden = !view.cameFrom;
  setText(back, `Back to ${view.cameFrom}`);
  const line = drawer.querySelector(".status-line")!;
  if (!line.firstElementChild) line.append(createBadgeMenus(actions), h("acme-text", { as: "span", class: "id text-label-13-mono", color: "var(--text-2)" }));
  updateBadgeMenus(line.querySelector(".badge-menus")!, todo);
  setText(line.querySelector(".id")!, todo.id);

  find(".suggestion").hidden = !todo.suggestion;
  setText(find(".suggestion > span"), todo.suggestion);
  updateFacts(find("acme-data-list"), todo, view.today);
  updateSteps(find(".steps"), todo, view);
  updateDetails(find(".details"), todo.id, todo.details);
  // The sections stay when another to-do takes the place of this one.
  const shown = () => drawer.dataset.todo!;
  updateTodoSection(find(".blocked-by"), [...view.blockedBy, ...(todo.status === "Done" ? [] : todo.externalBlockers)], actions, (blocker) => actions.unblock(shown(), blocker));
  updateTodoSection(find(".blocks"), view.blocks, actions, (blocked) => actions.unblock(blocked, shown()), "Stop blocking this one");
  updateLinks(find(".links"), todo.links);
  const ownSteps = (row: HistoryRow) => ids(row.id).filter((id) => id.startsWith(`${todo.id}.`));
  updateCount(find(".history"), view.history.length);
  updateHistory(find(".history"), view.history, (row) => nameIds(ownSteps(row).join(", "), view.names), view.hasOlder);
}
