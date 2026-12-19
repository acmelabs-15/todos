/** Draws what an action did: a list with an icon for each type of change, and values that look as they do on a card. */
import type { Status } from "../../scripts/todo-rules";
import { h, setText } from "./dom";
import type { Child } from "./dom";
import {
  createCategory,
  createDue,
  createPriority,
  linkOut,
  PRIORITY_MARKS,
  statusMark,
  updateBadge,
  updateCategory,
  updateDue,
  updateStatusMark,
} from "./marks";
import { ICONS } from "./words";
import type { Line, Piece } from "./words";

/**
 * Elements by kind, used again for whatever comes next in the same place. The
 * design system (0.3.3) keeps each one that it ever made in memory (RES-006).
 */
export function createPool() {
  const made = new Map<string, HTMLElement[]>();
  const used = new Map<string, number>();
  return {
    startOver: () => used.clear(),
    take(kind: string, create: () => HTMLElement) {
      const all = made.get(kind) ?? [];
      const count = used.get(kind) ?? 0;
      made.set(kind, all);
      used.set(kind, count + 1);
      return (all[count] ??= create());
    },
  };
}
export type Pool = ReturnType<typeof createPool>;

type Mark = Extract<Piece, { is: "status" | "priority" | "due" | "category" | "tag" }>["is"];
const MARKS: Record<
  Mark,
  { create: () => HTMLElement; update: (mark: HTMLElement, text: string) => void }
> = {
  status: {
    create: () => statusMark("To do"),
    update: (mark, text) => updateStatusMark(mark, text as Status),
  },
  priority: {
    create: createPriority,
    update: (mark, text) =>
      updateBadge(
        mark,
        text,
        Object.values(PRIORITY_MARKS).find(({ label }) => label === text)?.variant ?? "gray",
      ),
  },
  // What was due then says nothing about now, so it has no color.
  due: {
    create: createDue,
    update: (mark, text) => updateDue(mark, { text, short: "", level: "later" }),
  },
  category: { create: createCategory, update: updateCategory },
  tag: { create: () => h("acme-tag", { size: "small" }), update: setText },
};

function drawPiece(piece: Piece, pool: Pool): Child {
  if (typeof piece === "string") {
    return piece;
  }
  switch (piece.is) {
    case "todo": {
      return h("a", { href: `#${piece.id}` }, piece.text);
    }
    case "link": {
      return linkOut(piece, undefined, () =>
        pool.take("external", () => h("acme-open-in-new-icon", { size: "14" })),
      );
    }
    case "entry": {
      return h("button", { type: "button", class: "see", "data-see": piece.at }, piece.text);
    }
    case "block": {
      return h("span", { class: "block" }, piece.text);
    }
    default: {
      const { create, update } = MARKS[piece.is];
      const mark = pool.take(piece.is, create);
      update(mark, piece.text);
      return mark;
    }
  }
}

export const createLines = () => h("acme-list", { marker: "custom", class: "lines" }, h("ul", {}));

/** Fills what `createLines` made. The pool is for this place alone, and `startOver` was called on it. */
export function fillLines(root: Element, lines: Line[], pool: Pool) {
  root.querySelector("ul")?.replaceChildren(
    ...lines.map(({ icon, pieces }) =>
      h(
        "li",
        {},
        h(
          "span",
          { "data-acme-list-part": "marker", "aria-hidden": "true", class: `marker ${icon}` },
          // By the name of its element, because an icon and a badge can stand for the same fact.
          pool.take(ICONS[icon], () => h(ICONS[icon], { size: "16" })),
        ),
        h("span", { class: "said" }, ...pieces.map((piece) => drawPiece(piece, pool))),
      ),
    ),
  );
}
