import { $, focusTodo, linkOf, mapTitleOf } from "./dom";
import type { Openable } from "./dom";
/** A dialog that asks one question. */
import { hushTooltip } from "./tooltips";

/**
 * Where the focus goes when a dialog closes. One that a menu opened can't give it
 * back to the item, because the menu is closed by then. A to-do is named and not
 * kept, because it gets another card when the answer moves it.
 */
function meantTodo() {
  const item = document.activeElement;
  // The context menu stands around the list, so a badge in a card asks for that card first.
  return (
    item?.closest<HTMLElement>("#list [data-todo]")?.dataset.todo ??
    item?.closest<HTMLElement>("acme-context-menu")?.dataset.meant
  );
}
function cameFrom(): HTMLElement | string | undefined {
  const item = document.activeElement;
  const meant = meantTodo();
  return (
    (meant && (mapTitleOf(meant) ?? linkOf(meant))) ||
    item?.closest("acme-menu")?.querySelector<HTMLElement>("acme-menu-trigger") ||
    undefined
  );
}

/** The question that each dialog asks now. */
const questions = new Map<string, { end: () => void; redraw?: () => void }>();

/** Draws every open question again. Claude can change the list while a person reads it. */
export function redrawDialogs() {
  for (const { redraw } of questions.values()) {
    redraw?.();
  }
}

/**
 * Listens to a dialog for one question. Its listeners go when the question ends:
 * with an answer, with Cancel, or when the person closes it. `ended` runs then.
 * Another question for the same dialog takes its place.
 */
export function askDialog(id: string, ended?: () => void) {
  questions.get(id)?.end();
  const dialog = $<Openable & { returnFocus: HTMLElement | string | undefined }>(id);
  const asked = new AbortController();
  const { signal } = asked;
  let opener: HTMLElement | null | undefined;
  const find = <T extends HTMLElement>(selector: string) => dialog.querySelector(selector) as T;
  const end = () => {
    if (signal.aborted) {
      return;
    }
    asked.abort();
    questions.delete(id);
    if (opener) {
      hushTooltip(opener);
    }
    dialog.open = false;
    ended?.();
  };
  questions.set(id, { end });
  dialog.addEventListener(
    "acme-open-change",
    (event) => event.target === dialog && !dialog.open && end(),
    { signal },
  );
  find(".cancel").addEventListener("click", end, { signal });
  return {
    find,
    end,
    on: <T>(selector: string, kind: string, listen: (event: CustomEvent<T>) => void) =>
      find(selector).addEventListener(kind, (event) => listen(event as CustomEvent<T>), { signal }),
    /** Opens it. `draw` runs now, and again each time the list changes. */
    open: (draw?: () => void) => {
      draw?.();
      if (!signal.aborted) {
        questions.set(id, { end, ...(draw && { redraw: draw }) });
        // The focus comes back to this button, and its tooltip must not come with it.
        opener = document.activeElement?.closest<HTMLElement>("acme-tooltip acme-icon-button");
        const meant = meantTodo();
        if (meant) {
          // In Deps the answer can move it from the table to the map, or back.
          const back = new AbortController();
          dialog.addEventListener(
            "acme-after-close",
            ({ target }) => {
              if (target === dialog) {
                back.abort();
                focusTodo(meant);
              }
            },
            { signal: back.signal },
          );
        }
        dialog.returnFocus = cameFrom();
        dialog.open = true;
      }
    },
  };
}
