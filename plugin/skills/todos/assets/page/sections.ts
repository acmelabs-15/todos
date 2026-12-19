/** Sections that open, in the detail view and under the map: a name, a count, and a table, a list or a timeline. */
import type { Link } from "../../scripts/list";
import type { WorkedTodo } from "../../scripts/todo-rules";
import type { TodoActions } from "./context";
import { h, keyed, part, setText } from "./dom";
import { linkOut } from "./marks";
import { drawEmpty } from "./messages";
import { SIDES } from "./sides";
import type { Side } from "./sides";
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

export function updateCount(section: HTMLElement, count: number) {
  setText(part(section, ".count"), String(count));
}

/** A section with to-dos in it. They stand in a table, where a person can change them and take one out. The button in its head adds more. */
export function createTodoSection(side: Side, add: () => void) {
  const { name, addSays, empty } = SIDES[side];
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

/** Nothing blocks a to-do that is done, and it holds up nothing, so there is nothing to add to it. */
export function updateTodoSection(
  section: HTMLElement,
  { side, rows, isDone }: { side: Side; rows: WorkedTodo[]; isDone: boolean },
  actions: TodoActions,
  remove: (id: string) => void,
) {
  updateCount(section, rows.length);
  section.hidden = isDone && !rows.length;
  part(section, ".add").hidden = isDone;
  part(section, ".nothing").hidden = rows.length > 0;
  part(section, ".todo-table").hidden = !rows.length;
  updateTodoTable(section, rows, actions, { run: remove, says: SIDES[side].removeSays });
}

export const createLinks = () =>
  createSection("Links", h("ul", { class: "rows", "aria-label": "Links" }));

/** The site that a link leads to, which says what to expect before a click. */
export const siteOf = (url: string) => (URL.parse(url)?.hostname ?? "").replace(/^www\./u, "");

export function updateLinks(section: HTMLElement, links: Link[]) {
  section.hidden = !links.length;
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
