/** Short messages over the page. One about something that is done goes away by itself. */

import { $ } from "./dom";

type Message = {
  description: string;
  variant?: "error";
  /** In milliseconds. With 0 it stays until the person closes it. */
  duration?: number;
};

type Doing = {
  action?: { label: string; run: () => void };
  /** Runs when it is gone, whoever took it away. */
  closed?: () => void;
};

type ToastStore = {
  add: (message: Message & { action?: { id: string; label: string } }) => string;
  dismiss: (id: string) => void;
};

const store = () => $<HTMLElement & { store?: ToastStore }>("toasts").store;

/** What each message that is open does. */
const doing = new Map<string, Doing>();

/** Shows a message, and hands back how to take it away. Nothing shows while the design system still loads. */
export function toast(message: Message, { action, closed }: Doing = {}) {
  const id = store()?.add({
    ...message,
    ...(action && { action: { id: "run", label: action.label } }),
  });
  if (id) {
    doing.set(id, { ...(action && { action }), ...(closed && { closed }) });
  }
  return id && (() => store()?.dismiss(id));
}

/**
 * Puts the messages into the drawer that is open. A drawer blocks every click on
 * what is outside of it, and a message has a button.
 */
function followDrawers(viewport: HTMLElement) {
  const { parentElement: home } = viewport;
  const place = () => {
    const host = document.querySelector("acme-drawer[open]") ?? home;
    if (host && viewport.parentElement !== host) {
      host.append(viewport);
    }
  };
  // A message that goes in before the drawer itself shows would stand behind it.
  const watch = new MutationObserver(() =>
    requestAnimationFrame(() => requestAnimationFrame(place)),
  );
  for (const drawer of document.querySelectorAll("acme-drawer")) {
    watch.observe(drawer, { attributeFilter: ["open"] });
  }
  place();
}

export function followToasts() {
  followDrawers($("toasts"));
  $("toasts").addEventListener("acme-dismiss", (event) => {
    const { id } = (event as CustomEvent<{ id: string }>).detail;
    doing.get(id)?.closed?.();
    doing.delete(id);
  });
  $("toasts").addEventListener("acme-request", (event) => {
    const { action, id } = (event as CustomEvent<{ action: string; id: string }>).detail;
    if (action === "toast-action") {
      doing.get(id)?.action?.run();
      // It would stay for as long as its button has the focus.
      store()?.dismiss(id);
    }
  });
}
