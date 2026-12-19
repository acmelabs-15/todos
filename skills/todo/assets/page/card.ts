/** A to-do as a card, and the groups of cards in the Order and Dates views. */
import { otherBlockers, type WorkedTodo } from "../../scripts/todo-rules";
import { dueText } from "./arrange";
import { fill, h, keyed, setText } from "./dom";
import { createPriority, createStatus, categoryMark, dueMark, updateMarks } from "./marks";
import { createListSection, updateLinks, updateTodoList } from "./sections";
import { createSteps, updateSteps } from "./steps";

/** What every view needs to draw a to-do. */
export interface DrawContext {
  /** The title of each to-do and the text of each step. */
  names: Map<string, string>;
  todos: Map<string, WorkedTodo>;
  /** The open to-dos that wait for each to-do. */
  neededFor: Map<string, string[]>;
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
        h("div", { class: "title" }, h("h3", {}, h("a")), createPriority()),
        h("div", { class: "facts" }, createStatus(), h("span", { class: "more" })),
        h("acme-data-list", { size: "small" }, h("dl", {}, h("div", {}, h("dt", {}, "Waiting on"), h("dd")))),
        createListSection("Blocked by", false),
        createListSection("Blocks", false),
        createListSection("Links", false),
        createSteps(actions, false),
      ),
    ),
  );

function updateTodo(element: HTMLElement, todo: WorkedTodo, context: DrawContext) {
  const find = (selector: string) => element.querySelector(selector) as HTMLElement;
  const isDone = todo.status === "Done";
  const isHeld = todo.status === "Waiting" || todo.status === "Blocked";
  element.dataset.todo = todo.id;
  element.toggleAttribute("data-done", isDone);
  find("acme-card").setAttribute("variant", isDone || isHeld ? "subtle" : "default");
  const title = find("h3 a");
  setText(title, todo.title);
  title.setAttribute("href", `#${todo.id}`);
  updateMarks(element, todo);

  const due = todo.due && !isDone ? dueText(todo.due, context.today) : undefined;
  fill(find(".facts .more"), [todo.category, todo.tags, due],
    due && dueMark(due),
    categoryMark(todo.category),
    ...todo.tags.map((tag) => h("acme-tag", { size: "small" }, tag)),
  );

  find("acme-data-list").hidden = isDone || !todo.waitingOn;
  setText(find("dd"), todo.waitingOn);

  updateSteps(find(".steps"), todo, context);
  const known = (ids: Iterable<string>) => [...ids].flatMap((id) => context.todos.get(id) ?? []);
  updateTodoList(find(".blocked-by"), known(otherBlockers(todo)));
  updateLinks(find(".links"), todo.links);
  updateTodoList(find(".blocks"), known(context.neededFor.get(todo.id) ?? []));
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
    (group) => h("section", { class: "group", "aria-labelledby": headingId(group) }, h("h2", { id: headingId(group) }), h("ol", { class: "todos" })),
    (section, group) => {
      setText(section.querySelector("h2")!, group.name);
      keyed(section.querySelector(".todos")!, group.todos, (todo) => todo.id, () => createTodo(actions), (element, todo) =>
        updateTodo(element, todo, context));
    });
}
