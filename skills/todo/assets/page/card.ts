/** A to-do as a card, and the groups of cards in the Order and Dates views. */
import type { WorkedTodo } from "../../scripts/todo-rules";
import { h, keyed, setText } from "./dom";
import { createFacts, updateFacts } from "./facts";
import { createPriority, createStatus, updateMarks } from "./marks";
import { createSteps, updateSteps } from "./steps";

/** What every view needs to draw a to-do. */
export interface DrawContext {
  /** The title of each to-do and the text of each step. */
  names: Map<string, string>;
  today: string;
  /** The step that a person moved to, by to-do. Every other to-do shows its next step. */
  shown: Map<string, string>;
  /** Steps whose tick is being saved. */
  saving: Set<string>;
}

export interface TodoActions {
  tick(stepId: string, done: boolean): void;
  /** Moves to a step, without changing it. */
  show(stepId: string): void;
  draw(): void;
}

const createTodo = (actions: TodoActions) =>
  h("li", { class: "todo" },
    h("acme-card", { as: "article" },
      h("acme-card-body", {},
        // The gap is the only space between the parts of a card.
        h("acme-v-stack", { gap: "16px", "align-items": "stretch" },
          h("div", { class: "title" }, h("acme-heading", { as: "h3", class: "text-heading-16" }, h("a")), h("acme-h-stack", { gap: "8px" }, createStatus(), createPriority())),
          // What blocks it, what it blocks and its links are only in the detail view.
          createFacts(),
          createSteps(actions, false),
        ),
      ),
    ),
  );

function updateTodo(element: HTMLElement, todo: WorkedTodo, context: DrawContext) {
  const find = (selector: string) => element.querySelector(selector) as HTMLElement;
  const isDone = todo.status === "Done";
  element.dataset.todo = todo.id;
  element.toggleAttribute("data-done", isDone);
  find("acme-card").setAttribute("variant", isDone || todo.status === "Blocked" ? "subtle" : "default");
  const title = find(".title a");
  setText(title, todo.title);
  title.setAttribute("href", `#${todo.id}`);
  updateMarks(element, todo);

  updateFacts(find("acme-data-list"), todo, context.today);
  updateSteps(find(".steps"), todo, context);
}

export interface CardGroup {
  /** Stays the same when the name counts something. */
  key: string;
  name: string;
  todos: WorkedTodo[];
}

const headingId = ({ key }: CardGroup) => `group-${key.toLowerCase().replaceAll(" ", "-")}`;

export function drawCards(root: HTMLElement, groups: CardGroup[], context: DrawContext, actions: TodoActions) {
  keyed(root, groups, (group) => group.key,
    (group) => h("section", { class: "group", "aria-labelledby": headingId(group) }, h("acme-heading", { id: headingId(group), class: "text-heading-14" }), h("ol", { class: "todos" })),
    (section, group) => {
      setText(section.querySelector("acme-heading")!, group.name);
      keyed(section.querySelector(".todos")!, group.todos, (todo) => todo.id, () => createTodo(actions), (element, todo) =>
        updateTodo(element, todo, context));
    });
}
