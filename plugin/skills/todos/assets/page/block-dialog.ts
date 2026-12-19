/** The dialog that says which to-dos have to wait for which: a person searches for each, and it joins a list. */
import type { Change } from "../../scripts/list";
import { blockersOf, todoOf } from "../../scripts/todo-rules";
import type { WorkedTodo } from "../../scripts/todo-rules";
import { block, blockOthers, canBlock, canWait } from "./blockers";
import type { Side } from "./blockers";
import type { TodoActions } from "./context";
import { askDialog } from "./dialog";
import { $, h, isNew, part, setAttribute, setText } from "./dom";
import { createTodoTable, updateTodoTable } from "./todo-table";

type Combobox = HTMLElement & { clear: () => void };

/** What the dialog says and does for each side. */
const SIDES: Record<
  Side,
  {
    asks: (title: string) => string;
    hint: string;
    nothing: string;
    table: string;
    removeSays?: string;
    start: (todo: WorkedTodo, todos: WorkedTodo[]) => string[];
    choices: typeof canBlock;
    changes: (todo: WorkedTodo, todos: WorkedTodo[], picked: string[]) => Change[];
  }
> = {
  blockedBy: {
    asks: (title) => `What blocks “${title}”?`,
    hint: "Pick each to-do that has to be done before this one.",
    nothing: "No to-do fits. One that is done, or that this one blocks, can’t block it.",
    table: "What blocks it",
    start: ({ blockedBy }) => [...blockedBy],
    choices: canBlock,
    changes: (todo, _, picked) => block(todo, picked),
  },
  blocks: {
    asks: (title) => `What does “${title}” block?`,
    hint: "Pick each to-do that can’t be done before this one.",
    nothing: "No to-do fits. One that is done, or that blocks this one, can’t wait for it.",
    table: "What it blocks",
    removeSays: "Stop blocking this one",
    start: ({ id }, todos) =>
      todos.filter((other) => blockersOf(other).has(id)).map((other) => other.id),
    choices: canWait,
    changes: ({ id }, todos, picked) => blockOthers(todos, id, picked),
  },
};

/** Asks, and hands over what it takes. Nothing happens when the person cancels. */
export function askBlockers(
  id: string,
  side: Side,
  todos: () => WorkedTodo[],
  actions: TodoActions,
  save: (changes: Change[]) => void,
) {
  const todo = () => {
    const found = todos().find((each) => each.id === id);
    if (!found) {
      throw new Error(`The list has no ${id}`);
    }
    return found;
  };
  const { asks, hint, nothing, table, removeSays, start, choices: choose, changes } = SIDES[side];
  let picked = start(todo(), todos());
  const search = part<Combobox>($("block"), "acme-combobox");
  const { find, on, end, open } = askDialog("block", () => {
    search.clear();
    // After Cancel the menu still has "Blocked…" chosen, and would not offer it again.
    actions.draw();
  });
  const holder = find(".picked");
  if (!holder.firstElementChild) {
    holder.append(createTodoTable(table, true));
  }
  setAttribute(part(holder, "table"), "aria-label", table);
  setText(find(".none"), hint);
  setText(part(search, '[slot="empty"]'), nothing);

  const draw = () => {
    const all = todos();
    const rows = all.filter((each) => picked.some((other) => todoOf(other) === each.id));
    setText(find('[slot="heading"]'), asks(todo().title));
    const choices = choose(all, todo(), picked);
    if (
      isNew(
        search,
        choices.map(({ title }) => title),
      )
    ) {
      for (const option of search.querySelectorAll("acme-option")) {
        option.remove();
      }
      search.append(
        ...choices.map((choice) =>
          h("acme-option", { value: choice.id, label: choice.title }, choice.title),
        ),
      );
    }
    holder.hidden = !rows.length;
    find(".none").hidden = rows.length > 0;
    updateTodoTable(
      holder,
      rows,
      actions,
      (removed) => {
        picked = picked.filter((other) => todoOf(other) !== removed);
        draw();
      },
      removeSays,
    );
    find<HTMLElement & { disabled: boolean }>(".save").disabled = !changes(todo(), all, picked)
      .length;
  };

  on<{ value: string }>("acme-combobox", "acme-change", ({ detail: { value } }) => {
    if (!value) {
      return;
    }
    picked.push(value);
    search.clear();
    draw();
  });
  // The detail view of a to-do opens in place of this question.
  on(".picked", "click", ({ target }) => (target as Element).closest("a") && end());
  on(".save", "click", () => {
    const made = changes(todo(), todos(), picked);
    end();
    save(made);
  });

  open(() => {
    // Claude can change the list meanwhile. Without its to-do the question has no answer.
    if (todos().some((each) => each.id === id)) {
      draw();
    } else {
      end();
    }
  });
}
