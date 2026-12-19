/** Sections that open, the same on a card and in the detail view: a name, a count, and a list or a timeline. */
import type { Link } from "../../scripts/list";
import type { WorkedTodo } from "../../scripts/todo-rules";
import { h, keyed, setText } from "./dom";
import { createPriority, createStatus, linkOut, updateMarks } from "./marks";

export function createSection(name: string, expanded: boolean, ...content: Node[]) {
  return h("acme-collapsible", { class: name.toLowerCase().replaceAll(" ", "-"), expanded },
    h("acme-collapsible-trigger", {}, h("span", { class: "section-name" }, name), " ", h("acme-badge", { class: "count", size: "small", contrast: "low" })),
    h("acme-collapsible-content", {}, ...content));
}

/** A section with nothing in it is left out. */
export function updateCount(section: HTMLElement, count: number) {
  section.hidden = !count;
  setText(section.querySelector(".count")!, String(count));
}

export const createListSection = (name: "Blocked by" | "Blocks" | "Links", expanded: boolean) =>
  createSection(name, expanded, h("ul", { class: "rows", "aria-label": name }));

const createRow = (...metadata: Node[]) =>
  h("li", {}, h("acme-item", { size: "small" }, h("acme-item-content"), h("acme-item-metadata", {}, h("div", { class: "marks" }, ...metadata))));

/** The to-dos that block one, or that it blocks. */
export function updateTodoList(section: HTMLElement, todos: WorkedTodo[]) {
  updateCount(section, todos.length);
  keyed(section.querySelector("ul")!, todos, (todo) => todo.id,
    () => {
      const row = createRow(createStatus(), createPriority());
      row.querySelector("acme-item-content")!.append(h("a"));
      return row;
    },
    (row, todo) => {
      const link = row.querySelector("a")!;
      link.href = `#${todo.id}`;
      setText(link, todo.title);
      updateMarks(row, todo);
    });
}

/** The site that a link leads to, which says what to expect before a click. */
export const siteOf = (url: string) => (URL.parse(url)?.hostname ?? "").replace(/^www\./, "");

export function updateLinks(section: HTMLElement, links: Link[]) {
  updateCount(section, links.length);
  keyed(section.querySelector("ul")!, links, ({ text, url }) => `${text} ${url}`,
    (link) => {
      const row = createRow(h("span", { class: "site" }, siteOf(link.url)));
      row.querySelector("acme-item-content")!.append(linkOut(link));
      return row;
    },
    () => {});
}
