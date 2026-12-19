/** What narrows the list: the categories in the sidebar, and the Filters menu in the toolbar. */
import { PRIORITIES } from "../../scripts/list";
import { STATUSES } from "../../scripts/todo-rules";
import { activeFilters, type Filter } from "./arrange";
import { hideTooltipWhileOpen } from "./choice-menu";
import { h, keyed, setAttribute, setText } from "./dom";
import { PRIORITY_MARKS, tagName } from "./marks";

type Change = (filter: Partial<Filter>) => void;

type Toc = HTMLElement & { items: { id: string; href: string; label: string; level: number }[] };

/** What the address calls a category. Blank is every category. */
export const categoryId = (name: string) => (name ? `category-${name.trim().replace(/\s+/g, "-")}` : "all");

/** The category that an address names, blank for every category. Nothing when it names none, or can't be read. */
export function categoryIn(address: string, names: string[]): string | undefined {
  try {
    const id = decodeURIComponent(address);
    return ["", ...names].find((name) => categoryId(name) === id);
  } catch {
    return undefined;
  }
}

/** The address of a category, with its #. */
export const categoryAddress = (name: string) => `#${encodeURIComponent(categoryId(name))}`;

/**
 * The categories, as the design system's table of contents. It marks the heading
 * that is on the page, so each category has a heading and only the chosen one shows.
 */
export function drawCategories(root: HTMLElement, headings: HTMLElement, categories: { name: string; open: number }[], chosen: string, go: (address: string) => void) {
  const total = categories.reduce((sum, category) => sum + category.open, 0);
  const all = [{ name: "", open: total }, ...categories];
  keyed(headings, all, ({ name }) => name || "all", ({ name }) => h("h2", { id: categoryId(name) }, name || "Everything"),
    (heading, { name }) => void (heading.hidden = name !== chosen));

  if (!root.querySelector("acme-toc")) {
    const toc = h("acme-toc", { "aria-label": "Categories", source: `#${headings.id}` });
    // It would only scroll to the heading, and the list has to change first.
    toc.addEventListener("click", (event) => {
      const link = event.composedPath().find((node) => node instanceof HTMLAnchorElement) as HTMLAnchorElement | undefined;
      if (!link || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      go(link.hash);
    }, { capture: true });
    root.replaceChildren(h("acme-heading", { class: "text-heading-14" }, "Categories"), toc);
  }
  const items = all.map(({ name, open }) => ({ id: categoryId(name), href: categoryAddress(name), label: `${name || "Everything"} (${open})`, level: 1 }));
  const toc = root.querySelector("acme-toc") as Toc;
  if (toc.dataset.shows === JSON.stringify(items)) return;
  toc.dataset.shows = JSON.stringify(items);
  toc.items = items;
}

/** One filter of the menu: a section of checked choices. */
interface Section {
  name: string;
  chosen: string[];
  choices: { value: string; label: string }[];
  choose(chosen: string[]): void;
}

/** What a choice in each section does now. */
const choosers = new WeakMap<Element, (value: string, checked: boolean) => void>();

function updateSection(section: HTMLElement, { name, chosen, choices, choose }: Section) {
  section.hidden = !choices.length;
  keyed(section, choices, ({ value }) => value,
    ({ value, label }) => h("acme-menu-item", { type: "checkbox", value, name }, label),
    (element, { value }) => {
      (element as HTMLElement & { checked: boolean }).checked = chosen.includes(value);
    });
  // Set again on each draw, so that a choice adds to what is chosen now.
  choosers.set(section, (value, checked) => choose(checked ? [...chosen, value] : chosen.filter((each) => each !== value)));
}

/** Follows the choices in the menu, which stays open for more than one. */
export function followFilterMenu(root: HTMLElement) {
  const menu = root.querySelector("acme-menu") as HTMLElement & { closeOnSelect: boolean };
  menu.closeOnSelect = false;
  hideTooltipWhileOpen(root);
  menu.addEventListener("acme-change", (event) => {
    const { value, checked } = (event as CustomEvent<{ value: string; checked: boolean }>).detail;
    choosers.get((event.target as Element).closest("acme-menu-section")!)?.(value, checked);
  }, { capture: true });
}

export function drawFilterMenu(root: HTMLElement, filter: Filter, tags: string[], change: Change) {
  const active = activeFilters(filter);
  const label = (value: string) => PRIORITY_MARKS[value as keyof typeof PRIORITY_MARKS]?.label ?? tagName(value);
  const trigger = root.querySelector("acme-menu-trigger")!;
  trigger.toggleAttribute("data-on", active.length > 0);
  setAttribute(trigger, "aria-label", active.length ? `Filters, ${active.length} on` : "Filters");
  const says = active.map(({ name, chosen }) => `${name}: ${chosen.map(label).join(", ") || "Any"}`).join(" · ");
  setAttribute(root.querySelector("acme-tooltip")!, "content", says || "Filter by status, priority or tag");
  const count = root.querySelector(".count") as HTMLElement;
  count.hidden = !active.length;
  setText(count, String(active.length));
  const choices = (values: readonly string[]) => values.map((value) => ({ value, label: label(value) }));
  const sections = [
    { name: "Status", chosen: filter.statuses, choices: choices(STATUSES), choose: (statuses) => change({ statuses: statuses as Filter["statuses"] }) },
    { name: "Priority", chosen: filter.priorities, choices: choices(PRIORITIES), choose: (priorities) => change({ priorities: priorities as Filter["priorities"] }) },
    { name: "Tags", chosen: filter.tags, choices: choices(tags), choose: (chosen) => change({ tags: chosen }) },
  ] satisfies Section[];
  keyed(root.querySelector(".sections")!, sections, ({ name }) => name, ({ name }) => h("acme-menu-section", { heading: name }), updateSection);
  (root.querySelector(".clear") as HTMLElement & { disabled: boolean }).disabled = !active.length;
}
