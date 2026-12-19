/** The facts of a to-do by name, the same on a card and in the detail view. */
import type { WorkedTodo } from "../../scripts/todo-rules";
import { dueOf } from "./arrange";
import { h, keyedParts, part, setText } from "./dom";
import { createCategory, createDue, tagName, updateCategory, updateDue } from "./marks";

export const createFacts = () => h("acme-data-list", { size: "small" }, h("dl"));

type Fact = {
  name: string;
  /** Makes what stands beside the name. The tags make their own. */
  create?: () => HTMLElement;
  update: (value: HTMLElement) => void;
};

/** The detail view also has the ID, which a person needs only to tell Claude which to-do they mean. */
export function updateFacts(root: HTMLElement, todo: WorkedTodo, today: string, withId = false) {
  const due = dueOf(todo, today);
  // The most useful for what to do next comes first. A card and the detail view share this order.
  const facts: (Fact | false | undefined)[] = [
    due && {
      name: "Due",
      create: createDue,
      update: (value) => updateDue(part(value, "acme-badge"), due),
    },
    {
      name: "Category",
      create: createCategory,
      update: (value) => updateCategory(part(value, "acme-badge"), todo.category),
    },
    todo.tags.length > 0 && {
      name: "Tags",
      update: (value) =>
        keyedParts(
          value,
          todo.tags,
          (_, index) => String(index),
          () => h("acme-tag", { size: "small" }),
          (element, tag) => setText(element, tagName(tag)),
        ),
    },
    withId && {
      name: "ID",
      create: () => h("span", { class: "id" }),
      update: (value) => setText(part(value, ".id"), todo.id),
    },
  ];
  keyedParts(
    part(root, "dl"),
    facts.filter((fact): fact is Fact => Boolean(fact)),
    ({ name }) => name,
    ({ name, create }) => h("div", {}, h("dt", {}, name), h("dd", {}, create?.())),
    (row, fact) => fact.update(row.lastElementChild as HTMLElement),
  );
}
