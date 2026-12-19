/** What the page says about itself: the sync state, a message over the list, and an empty list. */
import type { ListDocument } from "../../scripts/list";
import type { WorkedTodo } from "../../scripts/todo-rules";
import { fill, h, isPhone, part, setText } from "./dom";
import type { SyncState } from "./sync";
import { closeToast, toast } from "./toast";

export type SyncLook = {
  kind: "busy" | "success" | "info" | "error";
  /** A word or two, for the button in the header and the badge in its panel. */
  text: string;
  /** What else the panel lists, by name. A blank value is left out. */
  facts: [name: string, value: string][];
  /** One sentence about what happens next, or blank. */
  note: string;
  /** The label of the panel's button, when the person can do something. */
  action?: string | undefined;
};

export type SyncNews = {
  state: SyncState;
  list: ListDocument | undefined;
  /** How many changes the doc does not have yet. */
  changes: number;
  isSaving: boolean;
  saveFailed: boolean;
  isStarting: boolean;
};

/** A time as a person says it, seen from now: "Today at 9:30 AM". */
export function moment(iso: string, now: Date): string {
  const date = new Date(iso);
  const day =
    date.toDateString() === now.toDateString()
      ? "Today"
      : new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(date);
  return `${day} at ${new Intl.DateTimeFormat("en-US", { timeStyle: "short" }).format(date)}`;
}

/** Only a list with a sync task can be synced from the page. */
const resync = (list: ListDocument | undefined) => (list?.syncTaskId ? "Resync" : undefined);

export function syncLook(
  { state, list, changes, isSaving, saveFailed, isStarting }: SyncNews,
  now = new Date(),
): SyncLook {
  const facts: SyncLook["facts"] = [
    ["Last synced", list?.syncedAt ? moment(list.syncedAt, now) : "Not yet"],
    ["To sync", changes ? `${changes} ${changes === 1 ? "change" : "changes"}` : ""],
  ];
  if (saveFailed) {
    return {
      kind: "error",
      text: "Not saved",
      facts,
      note: "Your last change was not saved. Check your connection, then try it again.",
    };
  }
  if (isSaving) {
    return { kind: "busy", text: "Saving", facts, note: "" };
  }
  if (isStarting || state.name === "syncing") {
    return {
      kind: "busy",
      text: "Syncing",
      facts,
      note: "Claude is bringing your changes into the doc. This takes about a minute.",
    };
  }
  if (state.name === "waiting") {
    return {
      kind: "info",
      text: `${changes} to sync`,
      facts,
      note: "This goes into the doc by itself in a moment.",
      action: "Sync now",
    };
  }
  if (state.name === "stuck") {
    return {
      kind: "error",
      text: "Sync failed",
      facts,
      note: "Your changes are saved here, but they are not in the doc yet.",
      action: resync(list),
    };
  }
  return { kind: "success", text: "Synced", facts, note: "" };
}

const SYNC_FAILED = "sync-failed";
/** The person was told about the failed sync that the page shows now. */
let isTold = false;

/** Each failed sync gets one message, which stays until the person closes it or the list syncs again. */
export function tellFailure({ state, list, isStarting }: SyncNews, run: () => void) {
  const hasFailed = state.name === "stuck" && !isStarting;
  if (!hasFailed && isTold) {
    closeToast(SYNC_FAILED);
  }
  if (!hasFailed || isTold) {
    isTold = hasFailed;
    return;
  }
  const label = resync(list);
  const description = label
    ? "Your changes are safe."
    : "Your changes are safe. Ask Claude to sync this list.";
  isTold = toast(
    { id: SYNC_FAILED, heading: "Sync failed", description, variant: "error", duration: 0 },
    label && { label, run },
  );
}

const KIND_VARIANTS = { busy: "blue", success: "green", info: "blue", error: "red" } as const;

const indicator = (kind: SyncLook["kind"]) =>
  kind === "busy" ? h("acme-spinner", { size: "small" }) : h("span", { class: `dot ${kind}` });

/** The button in the header shows the state, and opens a panel that says more. */
export function drawSync(tip: HTMLElement, said: HTMLElement, look: SyncLook) {
  const { kind, text, facts, note, action } = look;
  // The component (0.3.3) has no size of its own. Its button is as small as the others here, and square without its word.
  const button = tip.shadowRoot?.querySelector('[part="trigger"]');
  if (button) {
    Object.assign(button, { size: "small", shape: isPhone() ? "square" : undefined });
  }
  const state = tip.querySelector(".sync-state") as HTMLElement;
  state.dataset.kind = kind;
  fill(state, [kind, text], indicator(kind), h("span", { class: "word" }, text));
  setText(said, text);
  const badge = h(
    "acme-badge",
    { size: "small", contrast: "low", variant: KIND_VARIANTS[kind] },
    h("span", { slot: "start", class: "dot" }),
    text,
  );
  fill(
    part(tip, "dl"),
    [kind, text, facts],
    h("div", {}, h("dt", {}, "Status"), h("dd", {}, badge)),
    ...facts
      .filter(([, value]) => value)
      .map(([name, value]) => h("div", {}, h("dt", {}, name), h("dd", {}, value))),
  );
  const words = tip.querySelector("acme-text") as HTMLElement;
  words.hidden = !note;
  setText(words, note);
  const run = tip.querySelector("#sync-now") as HTMLElement;
  run.hidden = !action;
  setText(run, action ?? "");
}

export type Notice = {
  variant: "error" | "warning" | "default";
  heading: string;
  text: string;
  action?: { label: string; run: () => void };
};

/** What the page knows that a person should. */
export type News = {
  cantRead: boolean;
  saveFailed: boolean;
  /** The to-dos whose copy on the page lost something. */
  damaged: string[];
  isSlow: boolean;
  todos: WorkedTodo[];
};

/** The most important thing to say, or nothing. */
export function noticeFor(
  { cantRead, saveFailed, damaged, isSlow, todos }: News,
  open: (id: string) => void,
): Notice | undefined {
  if (cantRead) {
    return {
      variant: "error",
      heading: "This page can't reach its list",
      text: "Open it in Claude while you are signed in.",
    };
  }
  if (saveFailed) {
    return {
      variant: "error",
      heading: "Your last change was not saved",
      text: "Check your connection, then try it again.",
    };
  }
  if (damaged.length) {
    return {
      variant: "warning",
      heading: "Part of this page is damaged",
      text: `The doc is fine. Ask Claude to repair the page's copy of ${damaged.join(", ")}.`,
    };
  }
  if (isSlow) {
    return {
      variant: "warning",
      heading: "This is taking longer than usual",
      text: "The list shows as soon as it arrives.",
    };
  }
  const [first, ...more] = todos.filter((todo) => todo.suggestion);
  if (!first) {
    return undefined;
  }
  const count = more.length ? `${more.length + 1} suggestions` : "a suggestion";
  return {
    variant: "default",
    heading: `Claude has ${count}`,
    text: `For ${[first, ...more].map(({ title }) => title).join(", ")}.`,
    action: { label: "Look at it", run: () => open(first.id) },
  };
}

function createNoticeButton({ label, run }: NonNullable<Notice["action"]>) {
  const button = h("acme-button", { slot: "actions", variant: "secondary", size: "small" }, label);
  button.addEventListener("click", run);
  return button;
}

/** A message over the list. No message takes it away. */
export function drawNotice(root: HTMLElement, notice?: Notice) {
  fill(
    root,
    notice ?? null,
    notice &&
      h(
        "acme-alert",
        {
          variant: notice.variant,
          role: notice.variant === "default" ? "status" : "alert",
          heading: notice.heading,
        },
        notice.text,
        notice.action && createNoticeButton(notice.action),
      ),
  );
}

/** What stands in the place of the list when a view has nothing to show: why, and what to do next. */
export type Empty = {
  icon: string;
  heading: string;
  text: string;
  action?: string;
};

export const NO_TODOS: Empty = {
  icon: "acme-checklist-icon",
  heading: "No to-dos yet",
  text: "Ask Claude to add the first one.",
};
export const ALL_DONE: Empty = {
  icon: "acme-check-icon",
  heading: "All done",
  text: "Every to-do is finished.",
  action: "Show done",
};
export const NO_ARROWS: Empty = {
  icon: "acme-account-tree-icon",
  heading: "Nothing depends on anything else",
  text: "An arrow shows here when one to-do blocks another.",
};

/** Says which of the two hides every to-do, the search or the filters. */
export function noMatches(hasSearch: boolean, hasFilters: boolean): Empty {
  const heading = "No matching to-dos";
  if (!hasSearch) {
    return {
      icon: "acme-filter-list-icon",
      heading,
      text: "Change the filters to find one.",
      action: "Clear filters",
    };
  }
  if (!hasFilters) {
    return {
      icon: "acme-search-icon",
      heading,
      text: "Change the words of your search to find one.",
      action: "Clear search",
    };
  }
  return {
    icon: "acme-search-icon",
    heading,
    text: "Change your search or the filters to find one.",
    action: "Clear search and filters",
  };
}

/** Each message is made once and comes back, as the views do. What its button does can be new each time. */
const empties = new Map<string, { element: HTMLElement; run?: () => void }>();

function createEmpty({ icon, heading, text, action }: Empty) {
  const button = action && h("acme-button", { slot: "actions", variant: "secondary" }, action);
  const made: { element: HTMLElement; run?: () => void } = {
    element: h(
      "acme-empty-state",
      { variant: "outline" },
      h("acme-empty-state-indicator", { slot: "indicator" }, h(icon, { size: "32px" })),
      h("acme-heading", { slot: "heading", as: "h2", class: "text-heading-20" }, heading),
      h("acme-text", { slot: "description", color: "var(--text-2)" }, text),
      button,
    ),
  };
  if (button) {
    button.addEventListener("click", () => made.run?.());
  }
  return made;
}

export function drawEmpty(root: HTMLElement, empty: Empty, run?: () => void) {
  const key = empty.heading + empty.text;
  const made = empties.get(key) ?? createEmpty(empty);
  empties.set(key, made);
  made.run = run;
  if (!made.element.isConnected) {
    root.replaceChildren(made.element);
  }
}
