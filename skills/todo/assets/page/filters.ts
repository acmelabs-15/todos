/** What narrows the list: the categories in the sidebar, and the Filters menu in the toolbar. */
import { PRIORITIES } from "../../scripts/list";
import { STATUSES } from "../../scripts/todo-rules";
import { activeFilters, type Filter } from "./arrange";
import { h, keyed, setText } from "./dom";
import { PRIORITY_MARKS } from "./marks";

type Change = (filter: Partial<Filter>) => void;

export function drawCategories(root: HTMLElement, categories: { name: string; open: number }[], chosen: string, change: Change) {
  if (!root.querySelector(".categories")) {
    root.replaceChildren(h("h2", {}, "Categories"), h("ul", { class: "categories" }));
  }
  const total = categories.reduce((sum, category) => sum + category.open, 0);
  keyed(root.querySelector(".categories")!, [{ name: "", open: total }, ...categories], (category) => category.name || "everything",
    ({ name }) => {
      const button = h("button", { type: "button", class: "category" }, h("span", {}, name || "Everything"), h("span"));
      button.addEventListener("click", () => change({ category: name }));
      return h("li", {}, button);
    },
    (element, { name, open }) => {
      const button = element.firstElementChild!;
      button.setAttribute("aria-pressed", String(name === chosen));
      button.setAttribute("aria-label", `${name || "Everything"}, ${open} open`);
      setText(button.lastElementChild!, String(open));
    });
}

/** What a choice in each submenu does now. */
const choosers = new WeakMap<HTMLElement, (value: string, checked: boolean) => void>();

/** One filter of the menu: an item that opens a submenu of checked choices. */
function createSubmenu({ name }: Submenu) {
  const submenu = h("acme-menu", { slot: "submenu" }, h("acme-menu-content", { "aria-label": name })) as HTMLElement & { closeOnSelect: boolean };
  submenu.closeOnSelect = false;
  const item = h("acme-menu-item", { value: name, "text-value": name }, name, h("span", { slot: "end", class: "chosen" }), submenu);
  submenu.addEventListener("acme-change", (event) => {
    const { value, checked } = (event as CustomEvent<{ value: string; checked: boolean }>).detail;
    choosers.get(item)!(value, checked);
  }, { capture: true });
  return item;
}

interface Submenu {
  name: string;
  chosen: string[];
  choices: { value: string; label: string }[];
  choose(chosen: string[]): void;
}

function updateSubmenu(item: HTMLElement, { name, chosen, choices, choose }: Submenu) {
  item.hidden = !choices.length;
  const labels = choices.filter(({ value }) => chosen.includes(value)).map(({ label }) => label);
  setText(item.querySelector(".chosen")!, labels.length === 1 ? labels[0]! : labels.length ? `${labels.length} of ${choices.length}` : "Any");
  keyed(item.querySelector("acme-menu-content")!, choices, ({ value }) => value,
    ({ value, label }) => h("acme-menu-item", { type: "checkbox", value, name }, label),
    (element, { value }) => {
      (element as HTMLElement & { checked: boolean }).checked = chosen.includes(value);
    });
  // Set again on each draw, so that a choice adds to what is chosen now.
  choosers.set(item, (value, checked) => choose(checked ? [...chosen, value] : chosen.filter((each) => each !== value)));
}

export function drawFilterMenu(root: HTMLElement, filter: Filter, tags: string[], change: Change) {
  const active = activeFilters(filter);
  const trigger = root.querySelector("acme-menu-trigger")!;
  trigger.toggleAttribute("data-on", active.length > 0);
  trigger.setAttribute("aria-label", active.length ? `Filters, ${active.length} on` : "Filters");
  root.querySelector("acme-tooltip")!.setAttribute("content", active.length ? `Filters on: ${active.join(", ")}` : "Filter by status, priority or tag");
  const count = root.querySelector(".count") as HTMLElement;
  count.hidden = !active.length;
  setText(count, String(active.length));
  const submenus = [
    { name: "Status", chosen: filter.statuses, choices: STATUSES.map((value) => ({ value, label: value })), choose: (statuses) => change({ statuses: statuses as Filter["statuses"] }) },
    { name: "Priority", chosen: filter.priorities, choices: PRIORITIES.map((value) => ({ value, label: PRIORITY_MARKS[value].label })), choose: (priorities) => change({ priorities: priorities as Filter["priorities"] }) },
    { name: "Tags", chosen: filter.tags, choices: tags.map((value) => ({ value, label: value })), choose: (chosen) => change({ tags: chosen }) },
  ] satisfies Submenu[];
  keyed(root.querySelector(".submenus")!, submenus, ({ name }) => name, createSubmenu, updateSubmenu);
  (root.querySelector(".clear") as HTMLElement & { disabled: boolean }).disabled = !active.length;
}
