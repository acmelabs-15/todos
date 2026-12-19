/** The Sort menu of the List view. */
import type { Sort } from "./arrange";
import { hideTooltipWhileOpen } from "./filters";

const SORTS: Record<Sort, string> = { priority: "priority", due: "due date", title: "title" };

export function followSortMenu(root: HTMLElement, choose: (sort: Sort) => void) {
  hideTooltipWhileOpen(root);
  // The event of a choice does not travel up, so it is caught on its way down.
  root.addEventListener("acme-change", (event) => choose((event as CustomEvent<{ value: Sort }>).detail.value), { capture: true });
}

export function drawSortMenu(root: HTMLElement, sort: Sort) {
  const says = `Sorted by ${SORTS[sort]}`;
  root.querySelector("acme-tooltip")!.setAttribute("content", says);
  root.querySelector("acme-menu-trigger")!.setAttribute("aria-label", `Sort. ${says}`);
  for (const item of root.querySelectorAll("acme-menu-item")) (item as HTMLElement & { checked: boolean }).checked = item.getAttribute("value") === sort;
}
