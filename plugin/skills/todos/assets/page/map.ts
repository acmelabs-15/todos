/** The Deps view, a map: an arrow from each blocker to what waits for it. Under it stand the to-dos that have none. */
import type { WorkedTodo } from "../../scripts/todo-rules";
import { fitMap, READABLE, shapeOf } from "./arrows";
import type { arrowsOf, External } from "./arrows";
import type { TodoActions } from "./context";
import { h, isNew, keyedParts, part, setText } from "./dom";
import {
  createCategory,
  createPriority,
  createStatus,
  linkOut,
  updateCategory,
  updateMarks,
} from "./marks";
import { createSection, updateCount } from "./sections";
import { createTodoTable, updateTodoTable } from "./todo-table";

type Diagram = HTMLElement & {
  nodes: { id: string; label: string; width: number }[];
  edges: { id: string; source: string; target: string; label?: string }[];
  direction: "right" | "down";
  zoom: number;
  updateComplete: Promise<unknown>;
  layout: () => Promise<void>;
  fit: () => void;
  zoomTo: (scale: number) => void;
  panTo: (point: { x: number; y: number }) => void;
};

type Shown = ReturnType<typeof arrowsOf>;

/** Enough to choose from. The others show on a click, because each row has two menus (RES-005). */
const FIRST_ROWS = 10;
const NODE_WIDTH = 200;

/**
 * Shows all of the map, or its beginning when all of it would be too small to
 * read. The Fit button still shows all of it.
 */
async function showStart(diagram: Diagram) {
  try {
    await diagram.updateComplete;
    await diagram.layout();
  } catch {
    // Newer data took its place, or the diagram says itself that it could not draw.
    return;
  }
  diagram.fit();
  if (diagram.zoom < READABLE) {
    diagram.zoomTo(READABLE);
    diagram.panTo({ x: 16, y: 16 });
  }
}

const isTodo = (item: WorkedTodo | External): item is WorkedTodo => "title" in item;

const createNode = (item: WorkedTodo | External) =>
  h(
    "acme-flow-node",
    { "node-id": item.id },
    isTodo(item)
      ? h("div", { class: "node" }, createStatus(), createPriority(), createCategory())
      : h(
          "div",
          { class: "node external" },
          h("acme-badge", { size: "small", contrast: "low" }, "External"),
          item.url && linkOut(item, "Open"),
        ),
  );

/** `category` is the one that the view shows. A to-do from another one says which. */
function updateNode(node: HTMLElement, item: WorkedTodo | External, category: string) {
  if (isTodo(item)) {
    updateMarks(node, item);
    const mark = part(node, ".category-mark");
    updateCategory(mark, item.category);
    mark.hidden = !category || item.category === category;
  }
}

function createFrame() {
  return h(
    "section",
    { class: "map", "aria-label": "Dependencies" },
    h("acme-heading", { class: "text-heading-14" }, "What comes first points to what waits for it"),
    h("acme-flow-diagram", { "aria-label": "What blocks what", "max-zoom": "1.25" }),
    createSection(
      "No dependencies",
      h(
        "div",
        {},
        h(
          "acme-text",
          { color: "var(--text-2)" },
          "Do these whenever you like. Nothing has to come first, and nothing waits for them.",
        ),
        createTodoTable("No dependencies"),
        h("acme-button", { class: "more", variant: "secondary", size: "small" }),
      ),
    ),
  );
}

function updateDiagram(diagram: Diagram, { linked, externals, arrows }: Shown, category: string) {
  const items = [...externals, ...linked];
  keyedParts(
    diagram,
    items,
    ({ id }) => id,
    createNode,
    (node, item) => updateNode(node, item, category),
  );
  const { direction, height } = fitMap(
    shapeOf(arrows),
    diagram.clientWidth || innerWidth,
    Math.min(544, innerHeight * 0.7),
  );
  const nodes = items.map((item) => ({
    id: item.id,
    label: isTodo(item) ? item.title : item.text,
    width: NODE_WIDTH,
  }));
  if (isNew(diagram, [nodes, arrows, direction, height])) {
    diagram.style.setProperty("--acme-flow-height", `${height}px`);
    Object.assign(diagram, { direction, nodes, edges: arrows });
    void showStart(diagram);
  }
}

/** The map is made once and comes back, as the board does. */
export function createMap(root: HTMLElement, actions: TodoActions, open: (id: string) => void) {
  let map: HTMLElement | undefined;
  let last: { shown: Shown; category: string } | undefined;
  let showsAll = false;

  function update() {
    if (!map || !last) {
      return;
    }
    const { shown, category } = last;
    updateDiagram(part<Diagram>(map, "acme-flow-diagram"), shown, category);
    const section = part(map, ".no-dependencies");
    const { apart } = shown;
    updateCount(section, apart.length);
    updateTodoTable(section, showsAll ? apart : apart.slice(0, FIRST_ROWS), actions);
    const more = part(section, ".more");
    more.hidden = showsAll || apart.length <= FIRST_ROWS;
    setText(more, `Show all ${apart.length}`);
  }

  function create() {
    const made = createFrame();
    part(made, "acme-flow-diagram").addEventListener("acme-request", (event) => {
      const { action, id } = (event as CustomEvent<{ action: string; id: string }>).detail;
      if (action === "node") {
        // Something outside the list has no detail view. What it holds up does, and names it.
        open(last?.shown.externals.find((external) => external.id === id)?.holdsUp[0] ?? id);
      }
    });
    part(made, ".no-dependencies").setAttribute("expanded", "");
    part(made, ".more").addEventListener("click", () => {
      showsAll = true;
      update();
    });
    // A window that gets narrower can need the arrows to go the other way.
    new ResizeObserver(update).observe(made);
    return made;
  }

  return {
    draw(shown: Shown, category: string) {
      last = { shown, category };
      map ??= create();
      if (!map.isConnected) {
        showsAll = false;
        root.replaceChildren(map);
      }
      update();
    },
    /** Hands the place over to another view or a message. */
    leave: () => map?.remove(),
  };
}
