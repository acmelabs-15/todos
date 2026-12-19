/**
 * The actions of a to-do, on a right click or a long press. One menu serves the
 * whole list: it looks up which to-do was meant when it opens.
 */
import type { Status, WorkedTodo } from "../../scripts/todo-rules";
import { setText } from "./dom";
import { moveTo } from "./moves";
import { toast } from "./toast";

type Actions = {
  todo: (id: string) => WorkedTodo | undefined;
  setStatus: (id: string, status: Status) => void;
  open: (id: string) => void;
};

/** The status that the menu offers. */
const otherStatus = ({ status }: WorkedTodo): Status =>
  status === "Done" ? "In progress" : "Done";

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

/**
 * The component makes its whole region a stop for the Tab key. Here that is the
 * whole list, with no name, and the menu key already works from every card.
 */
async function skipRegion(menu: HTMLElement) {
  await customElements.whenDefined("acme-context-menu");
  requestAnimationFrame(() =>
    menu.shadowRoot?.querySelector('[part="trigger"]')?.removeAttribute("tabindex"),
  );
}

export function followContextMenu(menu: HTMLElement & { disabled: boolean }, actions: Actions) {
  let meant = "";
  const move = menu.querySelector('[value="done"]') as HTMLElement & { disabled: boolean };

  /** Where a page can't copy, the detail shows the ID and the title. */
  async function copyName(todo: WorkedTodo) {
    if (await copy(nameFor(todo))) {
      toast({ description: `Copied ${todo.id}` });
    } else {
      actions.open(todo.id);
    }
  }

  // Before the menu sees the event, so that it opens for the right to-do or not at all.
  addEventListener(
    "contextmenu",
    (event) => {
      const target = event.target as Element;
      const id = target.closest?.<HTMLElement>("[data-todo]")?.dataset.todo ?? "";
      const todo = target.closest?.('a[target="_blank"]') ? undefined : actions.todo(id);
      menu.disabled = !todo;
      if (!todo) {
        return;
      }
      meant = id;
      move.disabled = !moveTo(todo, otherStatus(todo));
      setText(move, todo.status === "Done" ? "Reopen" : "Mark as done");
    },
    { capture: true },
  );

  menu.addEventListener("acme-request", (event) => {
    const { action, value } = (event as CustomEvent<{ action: string; value?: string }>).detail;
    const todo = actions.todo(meant);
    if (action !== "select" || !todo) {
      return;
    }
    if (value === "open") {
      actions.open(todo.id);
    }
    if (value === "done") {
      actions.setStatus(todo.id, otherStatus(todo));
    }
    if (value === "copy") {
      void copyName(todo);
    }
  });

  void skipRegion(menu);
}
