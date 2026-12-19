/** The Deps view, a map: an arrow from each blocker to what it blocks. Under it stand the to-dos that have none. */
import type { WorkedTodo } from "../../scripts/todo-rules";
import { fitMap, READABLE, shapeOf } from "./arrows";
import type { arrowsOf } from "./arrows";
import {
  createPriorityMenu,
  createStatusMenu,
  updatePriorityMenu,
  updateStatusMenu,
} from "./badge-menus";
import type { TodoActions } from "./context";
import { h, isNew, keyedParts, noted, part, setText } from "./dom";
import { createCategory, updateCategory } from "./marks";
import { whenNear } from "./near";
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
/** Room for the widest status beside the widest priority. */
const NODE_WIDTH = 240;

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

/** The to-do that each node shows now. */
const shows = new WeakMap<HTMLElement, WorkedTodo>();

function updateMenus(node: HTMLElement) {
  const status = node.querySelector<HTMLElement>(".status-menu");
  if (status) {
    updateStatusMenu(status, noted(shows, node));
    updatePriorityMenu(part(node, ".priority-menu"), noted(shows, node));
  }
}

const createNode = ({ id }: WorkedTodo) =>
  h(
    "acme-flow-node",
    { "node-id": id, "data-todo": id },
    h("div", { class: "node" }, createCategory()),
  );

/** Gives the nodes their menus as they come into sight. Before the layout is done, all of them stand at the same place. */
function equipNodes(diagram: Diagram, actions: TodoActions) {
  for (const node of diagram.querySelectorAll<HTMLElement>("acme-flow-node")) {
    if (!node.querySelector(".status-menu")) {
      whenNear(node, () => {
        part(node, ".node").prepend(createStatusMenu(actions), createPriorityMenu(actions));
        updateMenus(node);
      });
    }
  }
}

/** `category` is the one that the view shows. A to-do from another one says which. */
function updateNode(node: HTMLElement, todo: WorkedTodo, category: string) {
  shows.set(node, todo);
  updateMenus(node);
  const mark = part(node, ".category-mark");
  updateCategory(mark, todo.category);
  mark.hidden = !category || todo.category === category;
}

function createFrame() {
  return h(
    "section",
    { class: "map", "aria-label": "Dependencies" },
    h(
      "acme-heading",
      { class: "text-heading-14" },
      "An arrow goes from a blocker to what it blocks",
    ),
    h("acme-flow-diagram", { "aria-label": "What blocks what", "max-zoom": "1.25" }),
    createSection(
      "No dependencies",
      h(
        "div",
        {},
        h(
          "acme-text",
          { color: "var(--text-2)" },
          "Do these whenever you like. Nothing blocks them, and they block nothing.",
        ),
        createTodoTable("No dependencies"),
        h("acme-button", { class: "more", variant: "secondary", size: "small" }),
      ),
    ),
  );
}

async function start(diagram: Diagram, actions: TodoActions) {
  await showStart(diagram);
  equipNodes(diagram, actions);
}

function updateDiagram(
  diagram: Diagram,
  { linked, arrows }: Shown,
  category: string,
  actions: TodoActions,
) {
  keyedParts(
    diagram,
    linked,
    ({ id }) => id,
    createNode,
    (node, item) => updateNode(node, item, category),
  );
  const { direction, height } = fitMap(
    shapeOf(arrows),
    diagram.clientWidth || innerWidth,
    Math.min(544, innerHeight * 0.7),
  );
  const nodes = linked.map(({ id, title }) => ({ id, label: title, width: NODE_WIDTH }));
  if (isNew(diagram, [nodes, arrows, direction, height])) {
    diagram.style.setProperty("--acme-flow-height", `${height}px`);
    Object.assign(diagram, { direction, nodes, edges: arrows });
    void start(diagram, actions);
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
    updateDiagram(part<Diagram>(map, "acme-flow-diagram"), shown, category, actions);
    const section = part(map, ".no-dependencies");
    const { apart } = shown;
    section.hidden = !apart.length;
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
        open(id);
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
