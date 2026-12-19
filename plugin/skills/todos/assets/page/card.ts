/** A to-do as a card, and the groups of cards in the List view. */
import type { WorkedTodo } from "../../scripts/todo-rules";
import type { CardGroup } from "./arrange";
import { createBadgeMenus, updateBadgeMenus } from "./badge-menus";
import type { DrawContext, TodoActions } from "./context";
import { createSpares, h, keyed, part, setAttribute, setText } from "./dom";
import { createFacts, updateFacts } from "./facts";
import { createSteps, updateSteps } from "./steps";

const createTodo = (actions: TodoActions) =>
  h(
    "li",
    { class: "todo" },
    h(
      "acme-card",
      { as: "article" },
      h(
        "acme-card-body",
        {},
        // The gap is the only space between the parts of a card.
        h(
          "acme-v-stack",
          { gap: "16px", "align-items": "stretch" },
          h(
            "div",
            { class: "title" },
            h(
              "acme-heading",
              { as: "h3", class: "text-heading-16" },
              h("a", { class: "todo-link" }),
            ),
            createBadgeMenus(actions),
          ),
          // What blocks it, what it blocks and its links are only in the detail view.
          createFacts(),
          createSteps(actions, false),
        ),
      ),
    ),
  );

function updateTodo(element: HTMLElement, todo: WorkedTodo, context: DrawContext) {
  const find = (selector: string) => element.querySelector(selector) as HTMLElement;
  element.dataset.entry = todo.id;
  element.dataset.todo = todo.id;
  element.toggleAttribute("data-done", todo.status === "Done");
  element.toggleAttribute("data-refused", todo.id === context.refused?.id);
  const title = find(".title a");
  setText(title, todo.title);
  setAttribute(title, "href", `#${todo.id}`);
  updateBadgeMenus(find(".badge-menus"), todo);

  updateFacts(find("acme-data-list"), todo, context.today);
  updateSteps(find(".steps"), todo, context);
}

const spares = createSpares();

function putAside(card: HTMLElement) {
  delete card.dataset.todo;
  spares.putAside(card);
}

/** The placeholders of the first moments look like cards, and stay out of this. */
function putAllAside(root: HTMLElement) {
  for (const card of root.querySelectorAll<HTMLElement>("[data-todo]")) {
    putAside(card);
  }
}

/** Takes every card out of the list. */
export function clearCards(root: HTMLElement) {
  putAllAside(root);
  root.replaceChildren();
}

/** An address can't have a space in it. */
export const headingId = (label: string) => `group-${label.replaceAll(" ", "-")}`;

/** Draws each group under its label. With `onlyNew`, the cards that are there stay as they are. */
export function drawCards(
  root: HTMLElement,
  groups: CardGroup[],
  context: DrawContext,
  actions: TodoActions,
  onlyNew = false,
) {
  keyed(
    root,
    groups,
    ({ label }) => label,
    ({ label }) =>
      h(
        "section",
        { class: "group", "aria-labelledby": headingId(label) },
        h(
          "acme-heading",
          { id: headingId(label), "data-entry": headingId(label), class: "text-heading-14" },
          label,
        ),
        h("ol", { class: "todos" }),
      ),
    (section, { todos }) => {
      keyed(
        part(section, ".todos"),
        todos,
        (todo) => todo.id,
        () => spares.take(() => createTodo(actions)),
        (element, todo) => {
          if (!onlyNew || !element.dataset.todo) {
            updateTodo(element, todo, context);
          }
        },
        putAside,
      );
    },
    putAllAside,
  );
}
