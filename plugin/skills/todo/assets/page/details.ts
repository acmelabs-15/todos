/** The details of a to-do: markdown that can run long, so it opens in two stages. */
import { h } from "./dom";
import { markExternal } from "./marks";

const lengths = new ResizeObserver((entries) => entries.forEach(({ target }) => measure(target.closest(".details") as HTMLElement)));

/** Details that fit need no button. Open ones keep it, to close them again. */
function measure(root: HTMLElement) {
  const view = root.querySelector(".details-text")!;
  const isLong = view.scrollHeight > view.clientHeight + 1;
  root.toggleAttribute("data-cut", isLong);
  (root.querySelector("acme-show-more") as HTMLElement).hidden = !isLong && !root.hasAttribute("data-open");
}

function open(root: HTMLElement, isOpen: boolean) {
  root.toggleAttribute("data-open", isOpen);
  (root.querySelector("acme-show-more") as HTMLElement & { expanded: boolean }).expanded = isOpen;
  measure(root);
}

export function createDetails() {
  const text = h("acme-markdown");
  const more = h("acme-show-more");
  const view = h("div", { class: "details-text" }, text);
  const root = h("section", { class: "details" }, h("acme-heading", { as: "h3", class: "text-heading-14" }, "Details"), view, more);
  more.addEventListener("acme-expanded-change", (event) => open(root, (event as CustomEvent<{ expanded: boolean }>).detail.expanded));
  // The Tab key can reach a link in the part that is cut off.
  view.addEventListener("focusin", () => root.hasAttribute("data-cut") && open(root, true));
  lengths.observe(text);
  // The component draws its links again with each new text.
  new MutationObserver(() => text.querySelectorAll("a").forEach(markExternal)).observe(text, { childList: true, subtree: true });
  return root;
}

export function updateDetails(root: HTMLElement, todoId: string, details: string) {
  root.hidden = !details;
  if (root.dataset.of !== todoId) open(root, false);
  root.dataset.of = todoId;
  (root.querySelector("acme-markdown") as HTMLElement & { text: string }).text = details;
}
