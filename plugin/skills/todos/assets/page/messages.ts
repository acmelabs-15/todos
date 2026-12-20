/** What the page says about itself: a message over the list, and an empty list. */
import type { WorkedTodo } from "../../scripts/todo-rules";
import { fill, h } from "./dom";

type Notice = {
  variant: "error" | "warning" | "default";
  heading: string;
  text: string;
  action?: { label: string; run: () => void };
};

/** What the page knows that a person should. */
type News = {
  cantRead: boolean;
  /** It read the list before, and then lost it. */
  isOld: boolean;
  hasFailed: boolean;
  /** A change is on its way for longer than usual. */
  isSaveSlow: boolean;
  /** The to-dos that lost something. */
  damaged: string[];
  isSlow: boolean;
  /** A newer release of the skill made the list, so the page writes nothing to it. */
  isNewer: boolean;
  todos: WorkedTodo[];
};

/** The most important thing to say, or nothing. */
export function noticeFor(
  { cantRead, isOld, hasFailed, isSaveSlow, damaged, isSlow, isNewer, todos }: News,
  open: (id: string) => void,
): Notice | undefined {
  if (cantRead) {
    return {
      variant: "error",
      heading: "This page can't reach its list",
      text: "Open it in Claude while you are signed in.",
    };
  }
  if (isNewer) {
    return {
      variant: "warning",
      heading: "A newer release of the skill made this list",
      text: "This page can't change it. Ask Claude to install the newest release of the todos skill, and to publish this page again.",
    };
  }
  if (hasFailed) {
    return {
      variant: "error",
      heading: "Your last change was not saved",
      text: "Check your connection, then try it again.",
    };
  }
  if (isOld) {
    return {
      variant: "error",
      heading: "This list may be out of date",
      text: "The page lost its connection to the list. Load it again.",
    };
  }
  if (isSaveSlow) {
    return {
      variant: "warning",
      heading: "Your last change is not saved yet",
      text: "Check your connection, and keep this page open until this message goes away.",
    };
  }
  if (damaged.length) {
    return {
      variant: "warning",
      heading: "Part of this list is damaged",
      text: `Ask Claude to restore ${damaged.join(", ")}.`,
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
  return {
    variant: "default",
    heading: more.length ? `There are ${more.length + 1} suggestions` : "There is a suggestion",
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
  /** It stands in a section, under a heading that is small too. */
  isSmall?: boolean;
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

function createEmpty({ icon, heading, text, action, isSmall = false }: Empty) {
  const button =
    action &&
    h(
      "acme-button",
      { slot: "actions", variant: "secondary", size: isSmall ? "small" : "medium" },
      action,
    );
  const made: { element: HTMLElement; run?: () => void } = {
    element: h(
      "acme-empty-state",
      { variant: "outline" },
      h(
        "acme-empty-state-indicator",
        { slot: "indicator" },
        h(icon, { size: isSmall ? "24px" : "32px" }),
      ),
      h(
        "acme-heading",
        {
          slot: "heading",
          as: "h2",
          class: isSmall ? "text-heading-14" : "text-heading-20",
        },
        heading,
      ),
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
