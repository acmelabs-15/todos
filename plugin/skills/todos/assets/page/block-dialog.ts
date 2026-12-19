/** The dialog that makes a to-do blocked: a person searches for what has to be done first, and it joins a list. */
import type { Change } from "../../scripts/list";
import { todoOf } from "../../scripts/todo-rules";
import type { WorkedTodo } from "../../scripts/todo-rules";
import { block, canBlock } from "./blockers";
import type { TodoActions } from "./context";
import { askDialog } from "./dialog";
import { $, h, isNew, part, setText } from "./dom";
import { createTodoTable, updateTodoTable } from "./todo-table";

type Combobox = HTMLElement & { clear: () => void };

/** Draws the open dialog again, after one of its to-dos changed. */
let redraw: (() => void) | undefined;
export const redrawBlockDialog = () => redraw?.();

/** Asks, and hands over what it takes. Nothing happens when the person cancels. */
export function askBlock(
  id: string,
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
  let picked = [...todo().blockedBy];
  const search = part<Combobox>($("block"), "acme-combobox");
  const { find, on, end, open } = askDialog("block", () => {
    redraw = undefined;
    search.clear();
    // After Cancel the menu still has "Blocked…" chosen, and would not offer it again.
    actions.draw();
  });
  const holder = find(".picked");
  if (!holder.firstElementChild) {
    holder.append(createTodoTable("What blocks it", true));
  }

  const draw = () => {
    const all = todos();
    const blockers = all.filter((each) => picked.some((blocker) => todoOf(blocker) === each.id));
    setText(find('[slot="heading"]'), `What blocks “${todo().title}”?`);
    const choices = canBlock(all, todo(), picked);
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
    holder.hidden = !blockers.length;
    find(".none").hidden = blockers.length > 0;
    updateTodoTable(holder, blockers, actions, (removed) => {
      picked = picked.filter((blocker) => todoOf(blocker) !== removed);
      draw();
    });
    find<HTMLElement & { disabled: boolean }>(".save").disabled = !block(todo(), picked).length;
  };

  on<{ value: string }>("acme-combobox", "acme-change", ({ detail: { value } }) => {
    if (!value) {
      return;
    }
    picked.push(value);
    search.clear();
    draw();
  });
  // The detail view of a blocker opens in place of this question.
  on(".picked", "click", ({ target }) => (target as Element).closest("a") && end());
  on(".save", "click", () => {
    const changes = block(todo(), picked);
    end();
    save(changes);
  });

  redraw = () => {
    // Claude can change the list meanwhile. Without its to-do the question has no answer.
    if (todos().some((each) => each.id === id)) {
      draw();
    } else {
      end();
    }
  };
  draw();
  open();
}
