/** What the page says about itself: the sync state, a message over the list, and an empty list. */
import { fill, h } from "./dom";

export interface SyncLook {
  kind: "busy" | "success" | "info" | "warning" | "error";
  text: string;
  /** The button's label, when the person can do something. */
  action?: string | undefined;
  acting?: boolean;
}

export function drawSync(output: HTMLElement, button: HTMLElement, look: SyncLook) {
  fill(output, [look.kind, look.text],
    look.kind === "busy"
      ? h("span", { class: "tools" }, h("acme-spinner", { size: "small" }), look.text)
      : h("acme-status", { value: look.kind, variant: look.kind, label: look.text }),
  );
  button.hidden = !look.action;
  if (look.action) button.textContent = look.action;
  button.toggleAttribute("loading", Boolean(look.acting));
}

/** A message over the list. No message takes it away. */
export function drawNotice(root: HTMLElement, notice?: { variant: "error" | "warning"; heading: string; text: string }) {
  fill(root, notice ?? null,
    notice && h("acme-alert", { variant: notice.variant, role: "alert", heading: notice.heading }, notice.text));
}

export function drawEmpty(root: HTMLElement, heading: string, text: string, action?: { label: string; run: () => void }) {
  const button = action && h("acme-button", { slot: "actions", variant: "secondary", size: "small" }, action.label);
  button?.addEventListener("click", action!.run);
  root.replaceChildren(
    h("acme-empty-state", {}, h("h2", { slot: "heading" }, heading), h("p", { slot: "description" }, text), button),
  );
}
