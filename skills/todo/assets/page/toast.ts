/** Short messages about something that is done. They go away by themselves. */

interface ToastStore {
  add(toast: { description: string; action?: { id: string; label: string } }): string;
}

type Viewport = HTMLElement & { store?: ToastStore };

/** What the Undo of each message does. */
const undoes = new Map<string, () => void>();

export function toast(description: string, undo?: () => void) {
  const { store } = document.getElementById("toasts") as Viewport;
  const id = store?.add({ description, ...(undo ? { action: { id: "undo", label: "Undo" } } : {}) });
  if (id && undo) undoes.set(id, undo);
}

export const followToasts = () => document.getElementById("toasts")!.addEventListener("acme-request", (event) => {
  const { id, actionId } = (event as CustomEvent<{ id: string; actionId?: string }>).detail;
  if (actionId === "undo") undoes.get(id)?.();
});
