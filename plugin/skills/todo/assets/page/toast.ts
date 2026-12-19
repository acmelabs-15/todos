/** Short messages over the page. One about something that is done goes away by itself, and one about a problem waits for the person. */

interface Message {
  id?: string;
  heading?: string;
  description: string;
  variant?: "default" | "success" | "warning" | "error";
  /** In milliseconds. 0 waits for the person. */
  duration?: number;
}

interface ToastStore {
  add(message: Message & { action?: { id: string; label: string } }): string;
  dismiss(id: string): void;
}

const store = () => (document.getElementById("toasts") as HTMLElement & { store?: ToastStore }).store;

/** What the button of each message does. A click on it also closes the message. */
const actions = new Map<string, () => void>();

/** Shows a message. It answers false while the design system still loads, and then nothing shows. */
export function toast(message: Message, action?: { label: string; run: () => void }) {
  const id = store()?.add({ ...message, ...(action && { action: { id: "run", label: action.label } }) });
  if (id && action) actions.set(id, action.run);
  return Boolean(id);
}

export const closeToast = (id: string) => store()?.dismiss(id);

export const followToasts = () => document.getElementById("toasts")!.addEventListener("acme-request", (event) => {
  const { action, id } = (event as CustomEvent<{ action: string; id: string }>).detail;
  if (action === "toast-action") actions.get(id)?.();
});
