/** Sections that open, the same on a card and in the detail view: a name, a count, and a list or a timeline. */
import type { Link } from "../../scripts/list";
import type { WorkedTodo } from "../../scripts/todo-rules";
import type { TodoActions } from "./context";
import { h, keyed, part, setText } from "./dom";
import { linkOut } from "./marks";
import { drawEmpty } from "./messages";
import type { Empty } from "./messages";
import { createTodoTable, updateTodoTable } from "./todo-table";

/**
 * A section starts closed: its name and its count say enough to choose one. In the
 * detail view its head stays in sight while a person scrolls through what is in it.
 */
export function createSection(name: string, ...content: Node[]) {
  const head = h(
    "div",
    { class: "section-head" },
    h(
      "acme-collapsible-trigger",
      {},
      h("span", { class: "section-name" }, name),
      " ",
      h("acme-badge", { class: "count", size: "small", contrast: "low" }),
    ),
  );
  const section = h(
    "acme-collapsible",
    { class: `section ${name.toLowerCase().replaceAll(" ", "-")}` },
    head,
    h("acme-collapsible-content", {}, ...content),
  );
  section.addEventListener("acme-expanded-change", (event) => {
    const { expanded } = (event as CustomEvent<{ expanded: boolean }>).detail;
    // Closed from far down, it would stand above what is in sight.
    if (!expanded && head.getBoundingClientRect().top > section.getBoundingClientRect().top + 1) {
      section.scrollIntoView();
    }
  });
  return section;
}

/** A section with nothing in it is left out. */
export function updateCount(section: HTMLElement, count: number) {
  section.hidden = !count;
  setText(part(section, ".count"), String(count));
}

/** What a section of to-dos says on its button, and when there is none in it. */
type TodoSection = {
  name: "Blocked by" | "Blocks";
  addSays: string;
  removeSays?: string;
  empty: Empty;
};

export const BLOCKED_BY: TodoSection = {
  name: "Blocked by",
  addSays: "Add what blocks this to-do",
  empty: {
    icon: "acme-lock-open-icon",
    heading: "Nothing blocks this to-do",
    text: "Add what has to be done before it.",
    action: "Add a blocker",
    isSmall: true,
  },
};
export const BLOCKS: TodoSection = {
  name: "Blocks",
  addSays: "Add what this to-do blocks",
  removeSays: "Stop blocking this one",
  empty: {
    icon: "acme-account-tree-icon",
    heading: "This to-do blocks nothing",
    text: "Add what can’t be done before it.",
    action: "Add a to-do",
    isSmall: true,
  },
};

/** A section with to-dos in it. They stand in a table, where a person can change them and take one out. The button in its head adds more. */
export function createTodoSection({ name, addSays, empty }: TodoSection, add: () => void) {
  const button = h(
    "acme-icon-button",
    { variant: "tertiary", size: "small", "aria-label": addSays },
    h("acme-add-icon"),
  );
  button.addEventListener("click", add);
  const nothing = h("div", { class: "nothing" });
  drawEmpty(nothing, empty, add);
  const section = createSection(name, createTodoTable(name, true), nothing);
  part(section, ".section-head").append(
    h("acme-tooltip", { class: "add", content: addSays, side: "bottom", align: "end" }, button),
  );
  return section;
}

/** A to-do that is done waits for nothing and holds up nothing, so there is nothing to add to it. */
export function updateTodoSection(
  section: HTMLElement,
  { rows, isDone }: { rows: WorkedTodo[]; isDone: boolean },
  actions: TodoActions,
  remove: (id: string) => void,
  removeSays?: string,
) {
  updateCount(section, rows.length);
  section.hidden = isDone && !rows.length;
  part(section, ".add").hidden = isDone;
  part(section, ".nothing").hidden = rows.length > 0;
  part(section, ".todo-table").hidden = !rows.length;
  updateTodoTable(section, rows, actions, remove, removeSays);
}

export const createLinks = () =>
  createSection("Links", h("ul", { class: "rows", "aria-label": "Links" }));

/** The site that a link leads to, which says what to expect before a click. */
export const siteOf = (url: string) => (URL.parse(url)?.hostname ?? "").replace(/^www\./u, "");

export function updateLinks(section: HTMLElement, links: Link[]) {
  updateCount(section, links.length);
  keyed(
    part(section, "ul"),
    links,
    ({ text, url }) => `${text} ${url}`,
    (link) =>
      h(
        "li",
        {},
        h(
          "acme-item",
          { size: "small" },
          h("acme-item-content", {}, linkOut(link)),
          h("acme-item-metadata", {}, h("span", { class: "site" }, siteOf(link.url))),
        ),
      ),
  );
}
