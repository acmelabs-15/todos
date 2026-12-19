/** A menu with one choice, behind an icon button that a tooltip explains. */

import { setAttribute } from "./dom";

/** Keeps a menu's tooltip away while the menu is open, because it would stand behind it. */
export function hideTooltipWhileOpen(root: HTMLElement) {
  const menu = root.querySelector("acme-menu")!;
  menu.addEventListener("acme-open-change", (event) => {
    // The tooltip sends the same event, so only the menu's own counts.
    if (event.target !== menu) return;
    (root.querySelector("acme-tooltip") as HTMLElement & { disabled: boolean }).disabled = (event as CustomEvent<{ open: boolean }>).detail.open;
  });
}

/** Keeps a button's tooltip away when the page gives it the focus. It is back once a person points at the button or leaves it. */
export function hushTooltip(button: HTMLElement) {
  const tooltip = button.closest("acme-tooltip") as HTMLElement & { disabled: boolean };
  tooltip.disabled = true;
  for (const kind of ["pointerenter", "focusout"]) button.addEventListener(kind, () => void (tooltip.disabled = false), { once: true });
}

/** One tooltip for several buttons that stand together: it says what the one under the pointer or with the focus does. */
export function tellPointed(tooltip: HTMLElement, says: (path: Element[]) => string | null | undefined) {
  for (const kind of ["pointerover", "focusin"]) {
    tooltip.addEventListener(kind, (event) => {
      const words = says(event.composedPath().filter((node): node is Element => node instanceof Element));
      if (words) setAttribute(tooltip, "content", words);
    }, { capture: true });
  }
}

/** The event of a choice does not travel up, so it is caught on its way down. */
export const onChoice = (root: HTMLElement, choose: (value: string) => void) =>
  root.addEventListener("acme-change", (event) => choose((event as CustomEvent<{ value: string }>).detail.value), { capture: true });

export function markChoice(root: HTMLElement, value: string) {
  for (const item of root.querySelectorAll("acme-menu-item")) (item as HTMLElement & { checked: boolean }).checked = item.getAttribute("value") === value;
}

export function followChoiceMenu(root: HTMLElement, choose: (value: string) => void) {
  hideTooltipWhileOpen(root);
  onChoice(root, choose);
}

/** Marks what is chosen, and says it in the tooltip. */
export function drawChoiceMenu(root: HTMLElement, value: string, says: string) {
  markChoice(root, value);
  setAttribute(root.querySelector("acme-tooltip")!, "content", says);
  setAttribute(root.querySelector("acme-menu-trigger")!, "aria-label", says);
}
