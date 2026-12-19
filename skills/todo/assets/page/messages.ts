/** What the page says about itself: the sync state, a message over the list, and an empty list. */
import { fill, h } from "./dom";

export interface SyncLook {
  kind: "busy" | "success" | "info" | "warning" | "error";
  /** A word or two, for the button in the header and the badge in its panel. */
  text: string;
  /** What else the panel lists, by name. A blank value is left out. */
  facts: [name: string, value: string][];
  /** One sentence about what happens next, or blank. */
  note: string;
  /** The label of the panel's button, when the person can do something. */
  action?: string | undefined;
}

const KIND_VARIANTS = { busy: "blue", success: "green", info: "blue", warning: "amber", error: "red" } as const;

/** A failure has a shape of its own, because a phone shows no word beside it and a color alone is easy to miss. */
function indicator(kind: SyncLook["kind"]) {
  if (kind === "busy") return h("acme-spinner", { size: "small" });
  return kind === "error" ? h("acme-error-icon", { class: "error" }) : h("span", { class: `dot ${kind}` });
}

/** The button in the header shows the state, and opens a panel that says more. */
export function drawSync(tip: HTMLElement, said: HTMLElement, look: SyncLook) {
  const { kind, text, facts, note, action } = look;
  const state = tip.querySelector(".sync-state") as HTMLElement;
  state.dataset.kind = kind;
  fill(state, [kind, text], indicator(kind), h("span", { class: "word" }, text));
  if (said.textContent !== text) said.textContent = text;
  const badge = h("acme-badge", { size: "small", contrast: "low", variant: KIND_VARIANTS[kind] }, h("span", { slot: "start", class: "dot" }), text);
  fill(tip.querySelector("dl")!, [kind, text, facts],
    h("div", {}, h("dt", {}, "Status"), h("dd", {}, badge)),
    ...facts.filter(([, value]) => value).map(([name, value]) => h("div", {}, h("dt", {}, name), h("dd", {}, value))));
  const words = tip.querySelector("acme-text") as HTMLElement;
  words.hidden = !note;
  words.textContent = note;
  const button = tip.querySelector("acme-button") as HTMLElement;
  button.hidden = !action;
  button.textContent = action ?? "";
}

/** A message over the list. No message takes it away. */
export function drawNotice(root: HTMLElement, notice?: { variant: "error" | "warning" | "default"; heading: string; text: string; action?: { label: string; run: () => void } | undefined }) {
  const button = notice?.action && h("acme-button", { slot: "actions", variant: "secondary", size: "small" }, notice.action.label);
  button?.addEventListener("click", notice!.action!.run);
  fill(root, notice ?? null,
    notice && h("acme-alert", { variant: notice.variant, role: notice.variant === "default" ? "status" : "alert", heading: notice.heading }, notice.text, button));
}

export function drawEmpty(root: HTMLElement, heading: string, text: string, action?: { label: string; run: () => void }) {
  const button = action && h("acme-button", { slot: "actions", variant: "secondary", size: "small" }, action.label);
  button?.addEventListener("click", action!.run);
  root.replaceChildren(
    h("acme-empty-state", {}, h("acme-heading", { slot: "heading", class: "text-heading-16" }, heading), h("acme-text", { slot: "description" }, text), button),
  );
}
