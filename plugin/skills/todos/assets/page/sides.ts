/** The two ends of "blocks", and how the page speaks of each. */
import type { Empty } from "./messages";

/** What has to be done before a to-do, and what can't be done before it. */
export type Side = "blockedBy" | "blocks";

type Words = {
  /** The section of the detail view, and its button. */
  name: "Blocked by" | "Blocks";
  addSays: string;
  empty: Empty;
  /** The button of a row, in the section and in the dialog. */
  removeSays: string;
  /** The dialog. */
  asks: (title: string) => string;
  hint: string;
  nothing: string;
  table: string;
  /** The message after a change. */
  changed: string;
};

export const SIDES: Record<Side, Words> = {
  blockedBy: {
    name: "Blocked by",
    addSays: "Add what blocks this to-do",
    empty: {
      icon: "acme-lock-open-icon",
      heading: "Nothing blocks this to-do",
      text: "Add what has to be done before it.",
      action: "Add a blocker",
      isSmall: true,
    },
    removeSays: "Remove this blocker",
    asks: (title) => `What blocks “${title}”?`,
    hint: "Pick each to-do that has to be done before this one.",
    nothing: "No to-do fits. One that is done, or that this one blocks, can’t block it.",
    table: "What blocks it",
    changed: "Blockers changed",
  },
  blocks: {
    name: "Blocks",
    addSays: "Add what this to-do blocks",
    empty: {
      icon: "acme-account-tree-icon",
      heading: "This to-do blocks nothing",
      text: "Add what can’t be done before it.",
      action: "Add a to-do",
      isSmall: true,
    },
    removeSays: "Remove it from what this to-do blocks",
    asks: (title) => `What does “${title}” block?`,
    hint: "Pick each to-do that can’t be done before this one.",
    nothing: "No to-do fits. One that is done, or that blocks this one, can’t be blocked by it.",
    table: "What it blocks",
    changed: "What it blocks changed",
  },
};
