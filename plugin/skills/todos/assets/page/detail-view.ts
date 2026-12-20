/** Everything about one to-do, in a drawer. */

import type { WorkedTodo } from "../../scripts/todo-rules";
import { createBadgeMenus, updateBadgeMenus } from "./badge-menus";
import type { DetailActions, DrawContext } from "./context";
import { createDetails, updateDetails } from "./details";
import { h, markOf, part, setText } from "./dom";
import type { Openable } from "./dom";
import { createFacts, updateFacts } from "./facts";
import { createHistory, createHistorySearch, ownHistory, updateHistory } from "./history";
import {
  createLinks,
  createSection,
  createTodoSection,
  updateCount,
  updateLinks,
  updateTodoSection,
} from "./sections";
import { createSteps, updateSteps } from "./steps";

type DetailView = {
  todo: WorkedTodo;
  blockedBy: WorkedTodo[];
  blocks: WorkedTodo[];
} & DrawContext;

function createHistorySection({ revert }: DetailActions) {
  const field = createHistorySearch();
  const section = createSection("History", createHistory(field, revert));
  part(section, ".section-head").append(field);
  return section;
}

/** The heads of the sections stop under the drawer's own, which is higher when the title needs two lines. */
function followHeader(drawer: HTMLElement) {
  const header = drawer.shadowRoot?.querySelector<HTMLElement>('[part~="header"]');
  if (header) {
    new ResizeObserver(() =>
      drawer.style.setProperty("--drawer-header", `${header.offsetHeight}px`),
    ).observe(header);
  }
}

function createDetail(actions: DetailActions, shown: () => string) {
  const dismiss = h(
    "acme-button",
    { slot: "actions", variant: "secondary", size: "small" },
    "Dismiss",
  );
  dismiss.addEventListener("click", () => actions.dismiss(shown()));
  return [
    h("acme-alert", { class: "suggestion", heading: "Suggestion" }, h("span"), dismiss),
    createFacts(),
    // First what it is, then what to do, then what is in the way, and last what belongs to it.
    createDetails(),
    createSteps(actions, { inDetail: true }),
    createTodoSection("blockedBy", () => actions.askBlockers(shown(), "blockedBy")),
    createTodoSection("blocks", () => actions.askBlockers(shown(), "blocks")),
    createLinks(),
    createHistorySection(actions),
  ];
}

export function drawDetail(drawer: Openable, view: DetailView, actions: DetailActions) {
  const body = drawer.querySelector(".detail") as HTMLElement;
  // The sections stay when another to-do takes the place of this one.
  const shown = () => markOf(drawer, "todo");
  if (!body.firstElementChild) {
    body.append(...createDetail(actions, shown));
    followHeader(drawer);
  }
  const find = (selector: string) => body.querySelector(selector) as HTMLElement;
  const { todo } = view;
  // What a person opened stays open while they go from one to-do to the next, and is closed again the next time.
  if (!drawer.open) {
    for (const section of body.querySelectorAll<HTMLElement & { expanded: boolean }>(".section")) {
      section.expanded = false;
    }
  }

  const heading = drawer.querySelector('[slot="heading"]') as HTMLElement;
  setText(heading, todo.title);
  // The link that was followed is gone, so the focus would be lost with it.
  if (drawer.dataset.todo !== todo.id && drawer.open) {
    heading.focus();
  }
  drawer.dataset.todo = todo.id;
  const line = part(drawer, ".status-line");
  if (!line.firstElementChild) {
    line.append(createBadgeMenus(actions));
  }
  updateBadgeMenus(part(line, ".badge-menus"), todo);

  find(".suggestion").hidden = !todo.suggestion;
  setText(find(".suggestion > span"), todo.suggestion);
  updateFacts(find("acme-data-list"), todo, view.today, true);
  updateSteps(find(".steps"), todo, view);
  updateDetails(find(".details"), todo.id, todo.details);
  const isDone = todo.status === "Done";
  updateTodoSection(
    find(".blocked-by"),
    { side: "blockedBy", rows: view.blockedBy, isDone },
    actions,
    (blocker) => actions.unblock(shown(), blocker),
  );
  updateTodoSection(
    find(".blocks"),
    { side: "blocks", rows: view.blocks, isDone },
    actions,
    (blocked) => actions.unblock(blocked, shown()),
  );
  updateLinks(find(".links"), todo.links);
  const items = ownHistory(todo, view.effects);
  find(".history").hidden = !items.length;
  updateCount(find(".history"), items.length);
  updateHistory(find(".history-rows"), {
    items,
    isWhole: false,
    owner: todo.id,
    names: view.names,
    effects: view.effects,
    timeZone: view.timeZone,
    today: view.today,
  });
}
