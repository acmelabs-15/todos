/** Short messages over the page, about something that is done. They go away by themselves. */

import { $ } from "./dom";

type Message = { description: string };

type ToastStore = {
  add: (message: Message & { action?: { id: string; label: string } }) => string;
};

const store = () => $<HTMLElement & { store?: ToastStore }>("toasts").store;

/** What the button of each message does. A click on it also closes the message. */
const actions = new Map<string, () => void>();

/** Shows a message. It answers false while the design system still loads, and then nothing shows. */
export function toast(message: Message, action?: { label: string; run: () => void }) {
  const id = store()?.add({
    ...message,
    ...(action && { action: { id: "run", label: action.label } }),
  });
  if (id && action) {
    actions.set(id, action.run);
  }
  return Boolean(id);
}

export const followToasts = () =>
  $("toasts").addEventListener("acme-request", (event) => {
    const { action, id } = (event as CustomEvent<{ action: string; id: string }>).detail;
    if (action === "toast-action") {
      actions.get(id)?.();
    }
  });
