/** The filters of the list. */
import { h, keyed, setText } from "./dom";

export interface FilterView {
  categories: { name: string; open: number }[];
  category: string;
  tags: string[];
  chosenTags: string[];
}

export interface FilterActions {
  category(name: string): void;
  tag(name: string, chosen: boolean): void;
}

export function drawFilters(root: HTMLElement, view: FilterView, actions: FilterActions) {
  if (!root.querySelector(".categories")) {
    root.replaceChildren(
      h("section", {}, h("h2", {}, "Categories"), h("ul", { class: "categories" })),
      h("section", { class: "tag-section" }, h("h2", {}, "Tags"), h("div", { class: "tags" })),
    );
  }
  const total = view.categories.reduce((sum, category) => sum + category.open, 0);
  keyed(root.querySelector(".categories")!, [{ name: "", open: total }, ...view.categories], (category) => category.name || "everything",
    ({ name }) => {
      const button = h("button", { type: "button", class: "category" }, h("span", {}, name || "Everything"), h("span"));
      button.addEventListener("click", () => actions.category(name));
      return h("li", {}, button);
    },
    (element, { name, open }) => {
      const button = element.firstElementChild!;
      button.setAttribute("aria-pressed", String(name === view.category));
      button.setAttribute("aria-label", `${name || "Everything"}, ${open} open`);
      setText(button.lastElementChild!, String(open));
    });
  (root.querySelector(".tag-section") as HTMLElement).hidden = !view.tags.length;
  keyed(root.querySelector(".tags")!, view.tags, (tag) => tag,
    (tag) => {
      const button = h("acme-toggle-button", { size: "small", variant: "secondary" }, tag);
      button.addEventListener("acme-change", (event) => actions.tag(tag, (event as CustomEvent<{ pressed: boolean }>).detail.pressed));
      return button;
    },
    (button, tag) => ((button as HTMLElement & { pressed: boolean }).pressed = view.chosenTags.includes(tag)));
}
