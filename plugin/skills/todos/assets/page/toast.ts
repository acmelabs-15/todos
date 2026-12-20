/** Short messages over the page. One about something that is done goes away by itself. */

import { $, h } from "./dom";

type Message = {
  description: string;
  variant?: "error" | "success";
  /** In milliseconds. With 0 it stays until the person closes it. */
  duration?: number;
};

type Doing = {
  action?: { label: string; run: () => unknown };
  /** Runs when it is gone, whoever took it away. */
  closed?: () => void;
};

type ToastStore = {
  add: (message: Message & { action?: { id: string; label: string } }) => string;
  dismiss: (id: string) => void;
  clear: () => void;
};

const store = () => $<HTMLElement & { store?: ToastStore }>("toasts").store;

/** What each message that is open does. */
const doing = new Map<string, Doing>();

/**
 * Puts a message on the page with its words as normal text. Without this, the
 * design system would give them the color of the variant, like the icon.
 */
function present(id: string, description: string) {
  // One that has closed has no status any more.
  for (const gone of $("toasts").querySelectorAll<HTMLElement & { status?: string }>(
    "acme-toast",
  )) {
    if (!gone.status) {
      gone.remove();
    }
  }
  $("toasts").append(
    h(
      "acme-toast",
      { "toast-id": id },
      h("acme-text", { as: "span", color: "var(--text)" }, description),
    ),
  );
}

/** Shows a message, and hands back how to take it away. Nothing shows while the design system still loads. */
export function toast(message: Message, { action, closed }: Doing = {}) {
  const id = store()?.add({
    ...message,
    ...(action && { action: { id: "run", label: action.label } }),
  });
  if (id) {
    present(id, message.description);
    doing.set(id, { ...(action && { action }), ...(closed && { closed }) });
  }
  return id && (() => store()?.dismiss(id));
}

/** Takes every message away. */
export const clearToasts = () => store()?.clear();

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
