/**
 * The dialog for a to-do that is open again. It asks for the step to go back to,
 * and which of the to-dos that wait for it have to start over.
 */
import type { Change } from "../../scripts/list";
import type { WorkedTodo } from "../../scripts/todo-rules";
import { h, keyed, setText } from "./dom";
import { createStatus, updateStatus } from "./marks";
import { type Affected, affectedBy, everyone, openedBy, startOver } from "./moves";

interface Question {
  todo: WorkedTodo;
  todos: WorkedTodo[];
  /** Asks for the step. Otherwise the step that `changes` gets is the last one. */
  asksStep: boolean;
  /** What it takes to open the to-do again, at a step. */
  changes(step: number): Change[];
}

type Dialog = HTMLElement & { open: boolean };

const progress = ({ steps, done }: WorkedTodo) =>
  steps.length ? `${steps.filter((step) => step.done).length} of ${steps.length} steps done` : done ? "Done, without steps" : "Nothing done yet";

function createRow() {
  return h("li", {},
    h("div", { class: "affected" },
      h("div", {}, h("acme-text", { class: "affected-title" }), h("acme-h-stack", { gap: "8px", "flex-wrap": "wrap" }, createStatus(), h("acme-text", { as: "span", class: "progress text-copy-13", color: "var(--text-2)" }))),
      h("acme-switch", {}, "Reset steps")),
    h("ul", { class: "rows" }));
}

function drawAffected(list: Element, affected: Affected[], resets: Set<string>) {
  (list as HTMLElement).hidden = !affected.length;
  keyed(list, affected, ({ todo }) => todo.id, createRow, (row, { todo, hasProgress, under }) => {
    setText(row.querySelector(".affected-title")!, todo.title);
    updateStatus(row.querySelector(".status")!, todo);
    setText(row.querySelector(".progress")!, progress(todo));
    const reset = row.querySelector("acme-switch") as HTMLElement & { checked: boolean };
    reset.hidden = !hasProgress;
    reset.checked = resets.has(todo.id);
    reset.setAttribute("aria-label", `Reset steps: ${todo.title}`);
    setText(reset, todo.steps.length ? "Reset steps" : "Reset");
    drawAffected(row.lastElementChild!, under, resets);
  });
}

/** Asks, and hands over every change it takes. Nothing happens when the person cancels. */
export function askReopen(dialog: Dialog, { todo, todos, asksStep, changes }: Question, reopen: (changes: Change[]) => void, close: () => void) {
  const find = (selector: string) => dialog.querySelector(selector) as HTMLElement;
  const resets = new Set<string>();
  let step = todo.steps.length - 1;
  const affected = () => affectedBy(todos, openedBy(todo, changes(step)), resets);
  const draw = () => {
    find(".waiting").hidden = !affected().length;
    drawAffected(find(".waiting > .rows"), affected(), resets);
  };

  setText(find('[slot="heading"]'), `Reopen “${todo.title}”?`);
  find(".which").hidden = !asksStep;
  const choices = find(".which acme-radio-group") as HTMLElement & { value: string };
  choices.replaceChildren(...todo.steps.map((each, index) => h("acme-radio", { value: String(index) }, `${index + 1}. ${each.text}`)));
  choices.value = String(step);

  // Each question has listeners of its own, which go with it.
  const asked = new AbortController();
  const { signal } = asked;
  const end = () => {
    asked.abort();
    dialog.open = false;
    close();
  };
  choices.addEventListener("acme-change", (event) => {
    step = Number((event as CustomEvent<{ value: string }>).detail.value);
    draw();
  }, { signal });
  find(".waiting").addEventListener("acme-change", (event) => {
    const id = (event.target as Element).closest("li")!.dataset.key!;
    if ((event as CustomEvent<{ checked: boolean }>).detail.checked) resets.add(id);
    else resets.delete(id);
    draw();
  }, { signal });
  find(".cancel").addEventListener("click", end, { signal });
  dialog.addEventListener("acme-open-change", (event) => event.target === dialog && !dialog.open && end(), { signal });
  find(".go").addEventListener("click", () => {
    const waiting = everyone(affected());
    const all = [...changes(step), ...waiting.filter(({ id }) => resets.has(id)).flatMap(startOver)];
    end();
    reopen([...all, ...review(todo.id, waiting)]);
  }, { signal });

  draw();
  dialog.open = true;
}

/** Asks the sync run to look at the to-dos that wait for one that is open again. */
export const review = (id: string, waiting: WorkedTodo[]): Change[] =>
  waiting.length ? [{ id, fact: "review", value: waiting.map((each) => each.id).join(", ") }] : [];
