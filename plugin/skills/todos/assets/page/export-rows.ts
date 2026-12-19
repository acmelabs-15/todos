/** The whole list as rows, for an export of the page. It holds every to-do, also the ones that filters hide. */
import type { WorkedTodo } from "../../scripts/todo-rules";

export const exportRows = (todos: WorkedTodo[]) =>
  todos.map((todo) => ({
    ID: todo.id,
    "To-do": todo.title,
    Status: todo.status,
    Category: todo.category,
    Priority: todo.priority,
    Due: todo.due,
    "Blocked by": [...todo.openBlockers, ...todo.externalBlockers.map(({ text }) => text)].join(
      ", ",
    ),
    Steps: todo.steps
      .map((step) => `[${step.done ? "x" : " "}] ${step.id} ${step.text}`)
      .join("; "),
    Links: todo.links.map((link) => `${link.text}: ${link.url}`).join("; "),
    Details: todo.details,
  }));
