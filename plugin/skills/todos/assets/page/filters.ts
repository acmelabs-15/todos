/** What narrows the list: the categories in the sidebar, and the Filters menu in the toolbar. */
import { PRIORITIES } from "../../scripts/list";
import { STATUSES } from "../../scripts/todo-rules";
import { activeFilters, hasStatusFilter } from "./arrange";
import type { Filter, View } from "./arrange";
import { h, isNew, keyed, part, setAttribute, setText } from "./dom";
import { PRIORITY_MARKS, tagName } from "./marks";
import { hushMenu } from "./tooltips";

type Narrow = (filter: Partial<Filter>) => void;

type Toc = HTMLElement & { items: { id: string; href: string; label: string; level: number }[] };

/** What the address calls a category. Blank is every category. */
export const categoryId = (name: string) =>
  name ? `category-${name.trim().replaceAll(/\s+/gu, "-")}` : "all";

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
export function drawCategories(
  root: HTMLElement,
  headings: HTMLElement,
  categories: { name: string; open: number }[],
  chosen: string,
  go: (address: string) => void,
) {
  const total = categories.reduce((sum, category) => sum + category.open, 0);
  const all = [{ name: "", open: total }, ...categories];
  keyed(
    headings,
    all,
    ({ name }) => name || "all",
    ({ name }) => h("h2", { id: categoryId(name) }, name || "All"),
    (heading, { name }) => {
      heading.hidden = name !== chosen;
    },
  );

  if (!root.querySelector("acme-toc")) {
    const toc = h("acme-toc", { "aria-label": "Categories", source: `#${headings.id}` });
    // It would only scroll to the heading, and the list has to change first.
    toc.addEventListener(
      "click",
      (event) => {
        const link = event.composedPath().find((node) => node instanceof HTMLAnchorElement) as
          | HTMLAnchorElement
          | undefined;
        if (
          !link ||
          event.button ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        ) {
          return;
        }
        event.preventDefault();
        go(link.hash);
      },
      { capture: true },
    );
    root.replaceChildren(h("acme-heading", { class: "text-heading-14" }, "Categories"), toc);
  }
  const items = all.map(({ name, open }) => ({
    id: categoryId(name),
    href: categoryAddress(name),
    label: `${name || "All"} (${open})`,
    level: 1,
  }));
  const toc = root.querySelector("acme-toc") as Toc;
  if (isNew(toc, items)) {
    toc.items = items;
  }
}

/** One filter of the menu: a section of checked choices. */
type Section = {
  name: string;
  chosen: string[];
  choices: { value: string; label: string }[];
  choose: (chosen: string[]) => void;
  isHidden?: boolean;
};

/** What a choice in each section does now. */
const choosers = new WeakMap<Element, (value: string, checked: boolean) => void>();

function updateSection(
  section: HTMLElement,
  { name, chosen, choices, choose, isHidden = !choices.length }: Section,
) {
  section.hidden = isHidden;
  keyed(
    section,
    choices,
    ({ value }) => value,
    ({ value, label }) => h("acme-menu-item", { type: "checkbox", value, name }, label),
    (element, { value }) => {
      (element as HTMLElement & { checked: boolean }).checked = chosen.includes(value);
    },
  );
  // Set again on each draw, so that a choice adds to what is chosen now.
  choosers.set(section, (value, checked) =>
    choose(checked ? [...chosen, value] : chosen.filter((each) => each !== value)),
  );
}

/** Follows the choices in the menu, which stays open for more than one. */
export function followFilterMenu(root: HTMLElement) {
  const menu = root.querySelector("acme-menu") as HTMLElement & { closeOnSelect: boolean };
  menu.closeOnSelect = false;
  hushMenu(root);
  menu.addEventListener(
    "acme-change",
    (event) => {
      const { value, checked } = (event as CustomEvent<{ value: string; checked: boolean }>).detail;
      const section = (event.target as Element).closest("acme-menu-section");
      if (section) {
        choosers.get(section)?.(value, checked);
      }
    },
    { capture: true },
  );
}

const labelOf = (value: string) =>
  PRIORITY_MARKS[value as keyof typeof PRIORITY_MARKS]?.label ?? tagName(value);

/** The menu of filters. The Status view has a column for each status, which a person can collapse. */
export function drawFilterMenu(
  root: HTMLElement,
  filter: Filter,
  { tags, view }: { tags: string[]; view: Exclude<View, "deps"> },
  narrow: Narrow,
) {
  const active = activeFilters(filter, view);
  const trigger = part(root, "acme-menu-trigger");
  trigger.toggleAttribute("data-on", active.length > 0);
  setAttribute(trigger, "aria-label", active.length ? `Filters, ${active.length} on` : "Filters");
  const says = active
    .map(({ name, chosen }) => `${name}: ${chosen.map(labelOf).join(", ") || "Any"}`)
    .join(" · ");
  const hasStatuses = hasStatusFilter(view);
  setAttribute(
    part(root, "acme-tooltip"),
    "content",
    says || `Filter by ${hasStatuses ? "status, " : ""}priority or tag`,
  );
  const count = root.querySelector(".count") as HTMLElement;
  count.hidden = !active.length;
  setText(count, String(active.length));
  const choices = (values: readonly string[]) =>
    values.map((value) => ({ value, label: labelOf(value) }));
  const sections = [
    {
      name: "Status",
      chosen: filter.statuses,
      // Its choices stay in the menu, because the design system would keep the old ones in memory (RES-006).
      isHidden: !hasStatuses,
      choices: choices(STATUSES),
      choose: (statuses) => narrow({ statuses: statuses as Filter["statuses"] }),
    },
    {
      name: "Priority",
      chosen: filter.priorities,
      choices: choices(PRIORITIES),
      choose: (priorities) => narrow({ priorities: priorities as Filter["priorities"] }),
    },
    {
      name: "Tags",
      chosen: filter.tags,
      choices: choices(tags),
      choose: (chosen) => narrow({ tags: chosen }),
    },
  ] satisfies Section[];
  keyed(
    part(root, ".sections"),
    sections,
    ({ name }) => name,
    ({ name }) => h("acme-menu-section", { heading: name }),
    updateSection,
  );
  (root.querySelector(".clear") as HTMLElement & { disabled: boolean }).disabled = !active.length;
}
