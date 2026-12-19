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

/** A row of a list: a to-do, or something outside the list. */
type Row = { todo: WorkedTodo } | { link: Link; badge?: string };

const keyOf = (row: Row) => ("todo" in row ? row.todo.id : `${row.link.text} ${row.link.url}`);

function createTodoRow() {
  const row = createRow(createStatus(), createPriority());
  row.querySelector("acme-item-content")!.append(h("a"));
  return row;
}

function createLinkRow({ link, badge }: { link: Link; badge?: string }) {
  const row = createRow(badge ? h("acme-badge", { size: "small", contrast: "low" }, badge) : h("span", { class: "site" }, siteOf(link.url)));
  row.querySelector("acme-item-content")!.append(linkOut(link));
  return row;
}

function updateRows(section: HTMLElement, rows: Row[]) {
  updateCount(section, rows.length);
  keyed(section.querySelector("ul")!, rows, keyOf, (row) => ("todo" in row ? createTodoRow() : createLinkRow(row)), (element, row) => {
    if (!("todo" in row)) return;
    const link = element.querySelector("a")!;
    link.href = `#${row.todo.id}`;
    setText(link, row.todo.title);
    updateMarks(element, row.todo);
  });
}

export const updateTodoList = (section: HTMLElement, todos: WorkedTodo[]) => updateRows(section, todos.map((todo) => ({ todo })));

/** What holds a to-do up: other to-dos, which open their detail view, and things outside the list, which open in a new window. */
export const updateBlockers = (section: HTMLElement, todos: WorkedTodo[], external: Link[]) =>
  updateRows(section, [...todos.map((todo) => ({ todo })), ...external.map((link) => ({ link, badge: "External" }))]);

export const updateLinks = (section: HTMLElement, links: Link[]) => updateRows(section, links.map((link) => ({ link })));

/** The site that a link leads to, which says what to expect before a click. */
export const siteOf = (url: string) => (URL.parse(url)?.hostname ?? "").replace(/^www\./, "");
