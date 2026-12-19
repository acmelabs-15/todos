/** A menu with one choice, behind an icon button that a tooltip explains. */

import { part, setAttribute } from "./dom";

type Tooltip = HTMLElement & { disabled: boolean };
const tooltipOf = (button: HTMLElement) => button.closest("acme-tooltip") as Tooltip;

/** Where the pointer is. A browser also says that it enters a button when only something over the button went away. */
let pointer = "";
const placeOf = ({ screenX, screenY }: MouseEvent) => `${screenX} ${screenY}`;
export const followPointer = () =>
  document.addEventListener(
    "pointermove",
    (event) => {
      pointer = placeOf(event);
    },
    { capture: true, passive: true },
  );

/** Keeps a button's tooltip away when the page gives it the focus. It is back once a person points at the button or leaves it. */
export function hushTooltip(button: HTMLElement) {
  const tooltip = tooltipOf(button);
  const hush = new AbortController();
  tooltip.disabled = true;
  const end = (event: Event) => {
    if (event instanceof PointerEvent && placeOf(event) === pointer) {
      return;
    }
    hush.abort();
    tooltip.disabled = false;
  };
  // Before the tooltip hears of it, so that it shows for this very pointer.
  const options = { signal: hush.signal, capture: true };
  tooltip.addEventListener("pointerenter", end, options);
  tooltip.addEventListener("focusout", end, options);
  return hush;
}

/** Keeps a button's tooltip away while what it opens is open, and when that closes and the focus comes back to the button. */
export function hushWhileOpen(button: HTMLElement, opened: HTMLElement) {
  let hush: AbortController | undefined;
  opened.addEventListener("acme-open-change", (event) => {
    // The tooltips inside send the same event, so only its own counts.
    if (event.target !== opened) {
      return;
    }
    hush?.abort();
    if ((event as CustomEvent<{ open: boolean }>).detail.open) {
      tooltipOf(button).disabled = true;
    } else {
      hush = hushTooltip(button);
    }
  });
}
export const hushMenu = (root: HTMLElement) =>
  hushWhileOpen(part(root, "acme-menu-trigger"), part(root, "acme-menu"));

/** One tooltip for several buttons that stand together: it says what the one under the pointer or with the focus does. */
export function tellPointed(
  tooltip: HTMLElement,
  says: (path: Element[]) => string | null | undefined,
) {
  for (const kind of ["pointerover", "focusin"]) {
    tooltip.addEventListener(
      kind,
      (event) => {
        const words = says(
          event.composedPath().filter((node): node is Element => node instanceof Element),
        );
        if (words) {
          setAttribute(tooltip, "content", words);
        }
      },
      { capture: true },
    );
  }
}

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
