/**
 * The actions of a to-do, on a right click or a long press. One menu serves the
 * whole list: it looks up which to-do was meant when it opens.
 */
import type { Status, WorkedTodo } from "../../scripts/todo-rules";
import { followStatuses, STATUS_CHOICES } from "./badge-menus";
import { markChoice } from "./choice-menu";
import { focusTodo, h, part } from "./dom";
import { plain } from "./note";
import { toast } from "./toast";

type Actions = {
  todo: (id: string) => WorkedTodo | undefined;
  setStatus: (id: string, status: Status) => void;
  open: (id: string) => void;
};

/** What a person pastes to tell Claude which to-do they mean. In a shared list, a title can hold characters that nobody sees. */
export const nameFor = ({ id, title }: WorkedTodo) => `${id}: ${plain(title, Infinity)}`;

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

const asksForMenu = ({ key, shiftKey }: KeyboardEvent) =>
  key === "ContextMenu" || (key === "F10" && shiftKey);

export function followContextMenu(menu: HTMLElement & { disabled: boolean }, actions: Actions) {
  const meant = () => menu.dataset.meant ?? "";
  part(menu, "acme-menu-section").append(
    ...STATUS_CHOICES.map(({ value, label }) =>
      h("acme-menu-item", { type: "radio", name: "Status", value }, label),
    ),
  );
  // The region around it holds the list, whose badges have menus of their own.
  followStatuses(part(menu, "acme-menu-section"), () => actions.todo(meant()), actions);

  /** Where a page can't copy, the detail shows the ID and the title. */
  async function copyName(todo: WorkedTodo) {
    if (await copy(nameFor(todo))) {
      toast({ description: `Copied ${todo.id}` });
    } else {
      actions.open(todo.id);
    }
  }

  /**
   * The menu opens by itself after a long press, and no `contextmenu` event comes
   * then. So both say which to-do is meant, before the menu sees them, and it opens
   * for the right one or not at all.
   */
  function notice(event: Event) {
    const target = event.target as Element;
    if (target.closest('[slot="content"]')) {
      return;
    }
    const id = target.closest<HTMLElement>("[data-todo]")?.dataset.todo ?? "";
    const todo = target.closest('a[target="_blank"]') ? undefined : actions.todo(id);
    menu.disabled = !todo;
    if (todo) {
      menu.dataset.meant = id;
      markChoice(menu, todo.status);
    }
  }
  for (const kind of ["contextmenu", "pointerdown"]) {
    addEventListener(kind, notice, { capture: true });
  }

  // From the keyboard, the menu would open below the whole list, which can be out of sight.
  document.addEventListener(
    "keydown",
    (event) => {
      const target = event.target as Element;
      if (asksForMenu(event) && target.closest("#list [data-todo]")) {
        event.preventDefault();
        const { left: clientX, bottom: clientY } = target.getBoundingClientRect();
        const shared = { bubbles: true, composed: true, cancelable: true };
        target.dispatchEvent(new MouseEvent("contextmenu", { ...shared, clientX, clientY }));
      }
    },
    { capture: true },
  );

  // The menu gives the focus back to its region, which is no stop for the Tab key.
  menu.addEventListener("acme-after-close", () => focusTodo(meant()));

  menu.addEventListener("acme-request", (event) => {
    const { action, value } = (event as CustomEvent<{ action: string; value?: string }>).detail;
    const todo = actions.todo(meant());
    if (action !== "select" || !todo) {
      return;
    }
    if (value === "open") {
      actions.open(todo.id);
    }
    if (value === "copy") {
      void copyName(todo);
    }
  });

  void skipRegion(menu);
}
