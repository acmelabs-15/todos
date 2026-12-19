/** The Deps view, a map: an arrow from each blocker to what it blocks. */
import { blockersOf } from "../../scripts/todo-rules";
import type { WorkedTodo } from "../../scripts/todo-rules";
import { h, isNew, isPhone, keyedParts, part, setText } from "./dom";
import { createPriority, createStatus, updateMarks } from "./marks";

type Diagram = HTMLElement & {
  nodes: { id: string; label: string; width: number }[];
  edges: { id: string; source: string; target: string }[];
  direction: "right" | "down";
};

/** The to-dos that have an arrow, and the arrows. Both ends of an arrow have to be in sight. */
export function arrows(todos: WorkedTodo[]) {
  const inSight = new Set(todos.map(({ id }) => id));
  const edges = todos.flatMap((todo) =>
    [...blockersOf(todo)]
      .filter((id) => inSight.has(id))
      .map((id) => ({ id: `${id}-${todo.id}`, source: id, target: todo.id })),
  );
  const linked = new Set(edges.flatMap((edge) => [edge.source, edge.target]));
  return { linked: todos.filter((todo) => linked.has(todo.id)), edges };
}

function apartText(count: number) {
  if (count === 0) {
    return "";
  }
  return `${count === 1 ? "1 to-do is" : `${count} to-dos are`} not on the map. Nothing in this view blocks ${count === 1 ? "it, and it blocks" : "them, and they block"} nothing here.`;
}

function createFrame(open: (id: string) => void) {
  const diagram = h("acme-flow-diagram", { "aria-label": "What blocks what" });
  diagram.addEventListener("acme-request", (event) => {
    const { action, id } = (event as CustomEvent<{ action: string; id: string }>).detail;
    if (action === "node") {
      open(id);
    }
  });
  return h(
    "section",
    { class: "map", "aria-label": "Blockers" },
    h("acme-heading", { class: "text-heading-14" }),
    diagram,
    h("acme-text", { color: "var(--text-2)" }),
  );
}

/** `count` is how many to-dos the view has, also the ones without an arrow. */
function updateMap(map: HTMLElement, { linked, edges }: ReturnType<typeof arrows>, count: number) {
  const diagram = map.querySelector("acme-flow-diagram") as Diagram;
  setText(part(map, "acme-heading"), "Arrows go from what comes first to what waits for it");
  setText(part(map, "acme-text"), apartText(count - linked.length));
  keyedParts(
    diagram,
    linked,
    (todo) => todo.id,
    (todo) =>
      h(
        "acme-flow-node",
        { "node-id": todo.id },
        h("div", { class: "node" }, createStatus(), createPriority()),
      ),
    updateMarks,
  );
  if (!isNew(diagram, [linked.map((todo) => [todo.id, todo.title]), edges])) {
    return;
  }
  diagram.direction = isPhone() ? "down" : "right";
  diagram.nodes = linked.map((todo) => ({ id: todo.id, label: todo.title, width: 220 }));
  diagram.edges = edges;
}

/** The map is made once and comes back, as the board does. */
export function createMap(root: HTMLElement, open: (id: string) => void) {
  let map: HTMLElement | undefined;
  return {
    draw(found: ReturnType<typeof arrows>, count: number) {
      map ??= createFrame(open);
      if (!map.isConnected) {
        root.replaceChildren(map);
      }
      updateMap(map, found, count);
    },
    /** Hands the place over to another view or a message. */
    leave: () => map?.remove(),
  };
}
