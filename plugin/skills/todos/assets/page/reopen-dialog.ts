/**
 * The dialog for a to-do that is open again. It asks for the step to go back to,
 * and which of the to-dos that it blocks have to start over.
 */
import type { Change } from "../../scripts/list";
import type { WorkedTodo } from "../../scripts/todo-rules";
import { askDialog } from "./dialog";
import { around, h, keyed, markOf, part, setText } from "./dom";
import { createStatus, updateStatus } from "./marks";
import { affectedBy, everyone, openedBy, review, startOver } from "./moves";
import type { Affected } from "./moves";

type Question = {
  todo: WorkedTodo;
  todos: () => WorkedTodo[];
  /** Asks for the step. Otherwise the step that `changes` gets is the last one. */
  asksStep: boolean;
  /** What it takes to open the to-do again, at a step. */
  changes: (step: number) => Change[];
};

function progress({ steps, done }: WorkedTodo) {
  if (steps.length) {
    return `${steps.filter((step) => step.done).length} of ${steps.length} steps done`;
  }
  return done ? "Done, without steps" : "Nothing done yet";
}

function createRow() {
  return h(
    "li",
    {},
    h(
      "div",
      { class: "affected" },
      h(
        "div",
        {},
        h("acme-text", { class: "affected-title" }),
        h(
          "acme-h-stack",
          { gap: "8px", "flex-wrap": "wrap" },
          createStatus(),
          h("acme-text", { as: "span", class: "progress text-copy-13", color: "var(--text-2)" }),
        ),
      ),
      h("acme-switch", {}, "Reset steps"),
    ),
    h("ul", { class: "rows" }),
  );
}

/** The to-dos that are blocked again, each with what it blocks in turn once it starts over. */
export function drawAffected(list: Element, affected: Affected[], resets: Set<string>) {
  (list as HTMLElement).hidden = !affected.length;
  keyed(
    list,
    affected,
    ({ todo }) => todo.id,
    createRow,
    (row, { todo, hasProgress, under }) => {
      setText(part(row, ".affected-title"), todo.title);
      updateStatus(part(row, ".status"), todo);
      setText(part(row, ".progress"), progress(todo));
      const reset = row.querySelector("acme-switch") as HTMLElement & { checked: boolean };
      reset.hidden = !hasProgress;
      reset.checked = resets.has(todo.id);
      reset.setAttribute("aria-label", `Reset steps: ${todo.title}`);
      setText(reset, todo.steps.length ? "Reset steps" : "Reset");
      drawAffected(part(row, ".rows"), under, resets);
    },
  );
}

/** What the question is about. When Claude changes that meanwhile, it has no answer any more. */
const standing = (todo: WorkedTodo | undefined) =>
  JSON.stringify([todo?.done, todo?.started, todo?.steps.map(({ id, done }) => [id, done])]);

/** Follows the switches of a list that `drawAffected` drew. */
export const followResets =
  (resets: Set<string>, draw: () => void) =>
  ({ target, detail }: CustomEvent<{ checked: boolean }>) => {
    const id = markOf(around(target as Element, "li"), "key");
    if (detail.checked) {
      resets.add(id);
    } else {
      resets.delete(id);
    }
    draw();
  };

/** Asks, and hands over every change it takes. Nothing happens when the person cancels. */
export function askReopen(
  { todo, todos, asksStep, changes }: Question,
  reopen: (changes: Change[]) => void,
  ended: () => void,
) {
  const { find, on, end, open } = askDialog("reopen", ended);
  const resets = new Set<string>();
  let step = todo.steps.length - 1;
  const affected = () => affectedBy(todos(), openedBy(todo, changes(step)), resets);
  const draw = () => {
    if (standing(todos().find(({ id }) => id === todo.id)) !== standing(todo)) {
      return end();
    }
    find(".blocked").hidden = !affected().length;
    drawAffected(find(".blocked > .rows"), affected(), resets);
  };

  setText(find('[slot="heading"]'), `Reopen “${todo.title}”?`);
  find(".which").hidden = !asksStep;
  const choices = find<HTMLElement & { value: string }>(".which acme-radio-group");
  choices.replaceChildren(
    ...todo.steps.map((each, index) =>
      h("acme-radio", { value: String(index) }, `${index + 1}. ${each.text}`),
    ),
  );
  choices.value = String(step);

  on<{ value: string }>(".which acme-radio-group", "acme-change", ({ detail }) => {
    step = Number(detail.value);
    draw();
  });
  on(".blocked", "acme-change", followResets(resets, draw));
  on(".go", "click", () => {
    const blocked = everyone(affected());
    const all = [
      ...changes(step),
      ...blocked.filter(({ id }) => resets.has(id)).flatMap(startOver),
    ];
    end();
    reopen([...all, ...review(todo.id, blocked)]);
  });
  open(draw);
}
