/** A dialog that asks one question. */
import { $ } from "./dom";
import type { Openable } from "./dom";

/** Ends the question that each dialog asks now. */
const questions = new Map<string, () => void>();

/**
 * Listens to a dialog for one question. Its listeners go when the question ends:
 * with an answer, with Cancel, or when the person closes it. `ended` runs then.
 * Another question for the same dialog takes its place.
 */
export function askDialog(id: string, ended?: () => void) {
  questions.get(id)?.();
  const dialog = $<Openable>(id);
  const asked = new AbortController();
  const { signal } = asked;
  const find = <T extends HTMLElement>(selector: string) => dialog.querySelector(selector) as T;
  const end = () => {
    if (signal.aborted) {
      return;
    }
    asked.abort();
    questions.delete(id);
    dialog.open = false;
    ended?.();
  };
  questions.set(id, end);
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
    open: () => {
      dialog.open = true;
    },
  };
}
