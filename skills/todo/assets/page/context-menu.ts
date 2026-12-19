/**
 * The actions of a to-do, on a right click or a long press. One menu serves the
 * whole list: it looks up which to-do was meant when it opens.
 */
import type { WorkedTodo } from "../../scripts/todo-rules";
import { setText } from "./dom";
import { toast } from "./toast";

interface Actions {
  todo(id: string): WorkedTodo | undefined;
  tick(stepId: string, done: boolean): void;
  open(id: string): void;
}

/** What a person pastes to tell Claude which to-do they mean. */
export const nameFor = ({ id, title }: WorkedTodo) => `${id}: ${title}`;

/** Copies text, and says whether it worked: a page can be kept from the clipboard. */
export async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** The step that "mark done" is about, or nothing when none can be done now. */
export const stepToDo = ({ nextStep }: WorkedTodo) => (nextStep?.openBlockers.length ? undefined : nextStep);

export function followContextMenu(menu: HTMLElement & { disabled: boolean }, actions: Actions) {
  let meant = "";
  const markDone = menu.querySelector('[value="done"]') as HTMLElement & { disabled: boolean };

  // Before the menu sees the event, so that it opens for the right to-do or not at all.
  addEventListener("contextmenu", (event) => {
    const target = event.target as Element;
    const id = target.closest?.("[data-todo]")?.getAttribute("data-todo") ?? "";
    const todo = target.closest?.('a[target="_blank"], acme-link[target="_blank"]') ? undefined : actions.todo(id);
    menu.disabled = !todo;
    if (!todo) return;
    meant = id;
    const step = stepToDo(todo);
    markDone.disabled = !step;
    setText(markDone, step ? `Mark done: ${step.text}` : todo.status === "Done" ? "Every step is done" : "The next step is blocked");
  }, { capture: true });

  menu.addEventListener("acme-request", (event) => {
    const { action, value } = (event as CustomEvent<{ action: string; value?: string }>).detail;
    const todo = actions.todo(meant);
    if (action !== "select" || !todo) return;
    if (value === "open") actions.open(todo.id);
    const step = stepToDo(todo);
    if (value === "done" && step) {
      actions.tick(step.id, true);
      toast(`Done: ${step.text}`, () => actions.tick(step.id, false));
    }
    // Where a page can't copy, the detail shows the ID and the title.
    if (value === "copy") void copy(nameFor(todo)).then((copied) => (copied ? toast(`Copied ${todo.id}`) : actions.open(todo.id)));
  });

  // The component makes its whole region a stop for the Tab key. Here that is the
  // whole list, with no name, and the menu key already works from every card.
  void customElements.whenDefined("acme-context-menu").then(() =>
    requestAnimationFrame(() => menu.shadowRoot?.querySelector('[part="trigger"]')?.removeAttribute("tabindex")),
  );
}
