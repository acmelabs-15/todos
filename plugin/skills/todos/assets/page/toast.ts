/** Short messages over the page, about something that is done. They go away by themselves. */

import { $ } from "./dom";

type Message = { description: string };

type ToastStore = {
  add: (message: Message & { action?: { id: string; label: string } }) => string;
  dismiss: (id: string) => void;
};

const store = () => $<HTMLElement & { store?: ToastStore }>("toasts").store;

/** What the button of each message does. */
const actions = new Map<string, () => void>();

/** Shows a message, and hands back how to take it away. Nothing shows while the design system still loads. */
export function toast(message: Message, action?: { label: string; run: () => void }) {
  const id = store()?.add({
    ...message,
    ...(action && { action: { id: "run", label: action.label } }),
  });
  if (id && action) {
    actions.set(id, action.run);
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
  $("toasts").addEventListener("acme-request", (event) => {
    const { action, id } = (event as CustomEvent<{ action: string; id: string }>).detail;
    if (action === "toast-action") {
      actions.get(id)?.();
      // It would stay for as long as its button has the focus.
      store()?.dismiss(id);
    }
  });
}
