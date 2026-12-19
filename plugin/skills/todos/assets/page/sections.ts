/** Sections that open, the same on a card and in the detail view: a name, a count, and a list or a timeline. */
import type { Link } from "../../scripts/list";
import type { WorkedTodo } from "../../scripts/todo-rules";
import type { TodoActions } from "./context";
import { h, keyed, part, setText } from "./dom";
import { linkOut } from "./marks";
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

/** A section with to-dos in it. They stand in a table, where a person can change them and take one out. */
export const createTodoSection = (name: "Blocked by" | "Blocks") =>
  createSection(name, createTodoTable(name, true));

export function updateTodoSection(
  section: HTMLElement,
  rows: (WorkedTodo | Link)[],
  actions: TodoActions,
  remove: (id: string) => void,
  removeSays?: string,
) {
  updateCount(section, rows.length);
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
