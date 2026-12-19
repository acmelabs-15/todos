/** The Deps view, a map: an arrow from each blocker to what it blocks. */
import { blockersOf, type WorkedTodo } from "../../scripts/todo-rules";
import { h, isPhone, keyed, setText } from "./dom";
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
    [...blockersOf(todo)].filter((id) => inSight.has(id)).map((id) => ({ id: `${id}-${todo.id}`, source: id, target: todo.id })),
  );
  const linked = new Set(edges.flatMap((edge) => [edge.source, edge.target]));
  return { linked: todos.filter((todo) => linked.has(todo.id)), edges };
}

function apartText(count: number) {
  if (count === 0) return "";
  return `${count === 1 ? "1 to-do is" : `${count} to-dos are`} not on the map. Nothing in this view blocks ${count === 1 ? "it, and it blocks" : "them, and they block"} nothing here.`;
}

/** `count` is how many to-dos the view has, also the ones without an arrow. */
export function drawMap(root: HTMLElement, { linked, edges }: ReturnType<typeof arrows>, count: number, open: (id: string) => void) {
  let map = root.querySelector(".map") as HTMLElement | null;
  if (!map) {
    const diagram = h("acme-flow-diagram", { "aria-label": "What blocks what" });
    diagram.addEventListener("acme-request", (event) => {
      const { action, id } = (event as CustomEvent<{ action: string; id: string }>).detail;
      if (action === "node") open(id);
    });
    map = h("section", { class: "map", "aria-label": "Blockers" }, h("acme-heading", { class: "text-heading-14" }), diagram, h("acme-text", { color: "var(--text-2)" }));
    root.replaceChildren(map);
  }
  const diagram = map.querySelector("acme-flow-diagram") as Diagram;
  setText(map.querySelector("acme-heading")!, "Arrows go from what comes first to what waits for it");
  setText(map.querySelector("acme-text")!, apartText(count - linked.length));
  keyed(diagram, linked, (todo) => todo.id,
    (todo) => h("acme-flow-node", { "node-id": todo.id }, h("div", { class: "node" }, createStatus(), createPriority())),
    updateMarks);
  const shows = JSON.stringify([linked.map((todo) => [todo.id, todo.title]), edges]);
  if (diagram.dataset.shows === shows) return;
  diagram.dataset.shows = shows;
  diagram.direction = isPhone() ? "down" : "right";
  diagram.nodes = linked.map((todo) => ({ id: todo.id, label: todo.title, width: 220 }));
  diagram.edges = edges;
}
