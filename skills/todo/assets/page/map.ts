/** The Map view: an arrow from each blocker to what it blocks. */
import type { WorkedTodo } from "../../scripts/todo-rules";
import { related } from "./arrange";
import { createBadge, updateBadge } from "./card";
import { h, keyed } from "./dom";

type Diagram = HTMLElement & {
  nodes: { id: string; label: string; width: number }[];
  edges: { id: string; source: string; target: string }[];
  direction: "right" | "down";
};

/** The to-dos that have an arrow, and the arrows. Both ends of an arrow have to be in sight. */
export function arrows(todos: WorkedTodo[]) {
  const edges = todos.flatMap((todo) =>
    related(todos, todo.id).blockedBy.map((blocker) => ({ id: `${blocker.id}-${todo.id}`, source: blocker.id, target: todo.id })),
  );
  const linked = new Set(edges.flatMap((edge) => [edge.source, edge.target]));
  return { linked: todos.filter((todo) => linked.has(todo.id)), edges };
}

export function drawMap(root: HTMLElement, todos: WorkedTodo[], open: (id: string) => void) {
  const { linked, edges } = arrows(todos);
  let map = root.querySelector(".map") as HTMLElement | null;
  if (!map) {
    const diagram = h("acme-flow-diagram", { "aria-label": "What blocks what" });
    diagram.addEventListener("acme-request", (event) => {
      const { action, id } = (event as CustomEvent<{ action: string; id: string }>).detail;
      if (action === "node") open(id);
    });
    map = h("section", { class: "map", "data-key": "map", "aria-label": "Map" }, h("h2"), diagram, h("p"));
    root.replaceChildren(map);
  }
  const diagram = map.querySelector("acme-flow-diagram") as Diagram;
  const apart = todos.length - linked.length;
  map.querySelector("h2")!.textContent = "Arrows go from what comes first to what waits for it";
  map.querySelector("p")!.textContent = apart === 0 ? "" : `${apart === 1 ? "1 to-do has" : `${apart} to-dos have`} no arrow: nothing blocks ${apart === 1 ? "it, and it blocks" : "them, and they block"} nothing.`;
  keyed(diagram, linked, (todo) => todo.id,
    (todo) => h("acme-flow-node", { "node-id": todo.id }, h("div", { class: "node" }, createBadge(), h("span"))),
    (node, todo) => {
      updateBadge(node.querySelector("acme-badge")!, todo);
      node.querySelector("span")!.textContent = todo.status === "Done" ? "" : todo.status;
    });
  const shows = JSON.stringify([linked.map((todo) => [todo.id, todo.title]), edges]);
  if (diagram.dataset.shows === shows) return;
  diagram.dataset.shows = shows;
  diagram.direction = innerWidth < 600 ? "down" : "right";
  diagram.nodes = linked.map((todo) => ({ id: todo.id, label: todo.title, width: 220 }));
  diagram.edges = edges;
}
