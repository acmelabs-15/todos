/** The dialog that makes a to-do blocked: a person searches for what has to be done first, and it joins a list. */
import type { Change } from "../../scripts/list";
import { todoOf, type WorkedTodo } from "../../scripts/todo-rules";
import { block, canBlock } from "./blockers";
import type { TodoActions } from "./context";
import { askDialog } from "./dialog";
import { h, isNew, setText } from "./dom";
import { createTodoTable, updateTodoTable } from "./todo-table";

type Combobox = HTMLElement & { clear(): void };

/** Draws the open dialog again, after one of its to-dos changed. */
let redraw: (() => void) | undefined;
export const redrawBlockDialog = () => redraw?.();

/** Asks, and hands over what it takes. Nothing happens when the person cancels. */
export function askBlock(id: string, todos: () => WorkedTodo[], actions: TodoActions, save: (changes: Change[]) => void) {
  const todo = () => todos().find((each) => each.id === id)!;
  let picked = [...todo().blockedBy];
  const { find, on, end, open } = askDialog("block", () => {
    redraw = undefined;
    search.clear();
    // After Cancel the menu still has "Blocked…" chosen, and would not offer it again.
    actions.draw();
  });
  const search = find<Combobox>("acme-combobox");
  const holder = find(".picked");
  if (!holder.firstElementChild) holder.append(createTodoTable("What blocks it"));

  const remove = (blocker: string) => {
    picked = picked.filter((each) => todoOf(each) !== blocker);
    draw();
  };
  const draw = () => {
    const all = todos();
    const blockers = all.filter((each) => picked.some((blocker) => todoOf(blocker) === each.id));
    setText(find('[slot="heading"]'), `What blocks “${todo().title}”?`);
    const choices = canBlock(all, todo(), picked);
    if (isNew(search, choices.map(({ title }) => title))) {
      for (const option of search.querySelectorAll("acme-option")) option.remove();
      search.append(...choices.map(({ id, title }) => h("acme-option", { value: id, label: title }, title)));
    }
    holder.hidden = !blockers.length;
    find(".none").hidden = blockers.length > 0;
    updateTodoTable(holder, blockers, actions, remove);
    find<HTMLElement & { disabled: boolean }>(".save").disabled = !block(todo(), picked).length;
  };

  on<{ value: string }>("acme-combobox", "acme-change", ({ detail: { value } }) => {
    if (!value) return;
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

  redraw = draw;
  draw();
  open();
}
