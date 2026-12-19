/** A menu with one choice, behind an icon button that a tooltip explains. */
import { part, setAttribute } from "./dom";
import { hushMenu } from "./tooltips";

/** The event of a choice does not travel up, so it is caught on its way down. */
export const onChoice = (root: HTMLElement, choose: (value: string) => void) =>
  root.addEventListener(
    "acme-change",
    (event) => choose((event as CustomEvent<{ value: string }>).detail.value),
    { capture: true },
  );

/** A menu with several sections has a choice in each. */
export function markChoice(root: HTMLElement, ...values: string[]) {
  for (const item of root.querySelectorAll("acme-menu-item")) {
    (item as HTMLElement & { checked: boolean }).checked = values.includes(
      item.getAttribute("value") ?? "",
    );
  }
}

export function followChoiceMenu(root: HTMLElement, choose: (value: string) => void) {
  hushMenu(root);
  onChoice(root, choose);
}

/** Marks what is chosen, and says it in the tooltip. */
export function drawChoiceMenu(root: HTMLElement, says: string, ...values: string[]) {
  markChoice(root, ...values);
  setAttribute(part(root, "acme-tooltip"), "content", says);
  setAttribute(part(root, "acme-menu-trigger"), "aria-label", says);
}
