/** The dialog that makes a to-do blocked: a person searches for what has to be done first, and it joins a list. */
import type { Change } from "../../scripts/list";
import { todoOf, type WorkedTodo } from "../../scripts/todo-rules";
import { block, canBlock } from "./blockers";
import type { TodoActions } from "./card";
import { h, setText } from "./dom";
import { createTodoTable, updateTodoTable } from "./todo-table";

type Dialog = HTMLElement & { open: boolean };
type Combobox = HTMLElement & { clear(): void };

/** Draws the open dialog again, after one of its to-dos changed. */
let redraw: (() => void) | undefined;
export const redrawBlock = () => redraw?.();

/** Asks, and hands over what it takes. Nothing happens when the person cancels. */
export function askBlock(dialog: Dialog, id: string, todos: () => WorkedTodo[], actions: TodoActions, save: (changes: Change[]) => void) {
  const find = (selector: string) => dialog.querySelector(selector) as HTMLElement;
  const todo = () => todos().find((each) => each.id === id)!;
  const search = find("acme-combobox") as Combobox;
  let picked = [...todo().blockedBy];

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
    if (search.dataset.shows !== JSON.stringify(choices.map(({ title }) => title))) {
      search.dataset.shows = JSON.stringify(choices.map(({ title }) => title));
      for (const option of search.querySelectorAll("acme-option")) option.remove();
      search.append(...choices.map(({ id, title }) => h("acme-option", { value: id, label: title }, title)));
    }
    holder.hidden = !blockers.length;
    find(".none").hidden = blockers.length > 0;
    updateTodoTable(holder, blockers, actions, remove);
    (find(".save") as HTMLElement & { disabled: boolean }).disabled = !block(todo(), picked).length;
  };

  // Each question has listeners of its own, which go with it.
  const asked = new AbortController();
  const { signal } = asked;
  const end = () => {
    asked.abort();
    redraw = undefined;
    dialog.open = false;
    search.clear();
  };
  search.addEventListener("acme-change", (event) => {
    const { value } = (event as CustomEvent<{ value: string }>).detail;
    if (!value) return;
    picked.push(value);
    search.clear();
    draw();
  }, { signal });
  // The detail view of a blocker opens in place of this question.
  holder.addEventListener("click", (event) => (event.target as Element).closest("a") && end(), { signal });
  find(".cancel").addEventListener("click", end, { signal });
  dialog.addEventListener("acme-open-change", (event) => event.target === dialog && !dialog.open && end(), { signal });
  find(".save").addEventListener("click", () => {
    const changes = block(todo(), picked);
    end();
    save(changes);
  }, { signal });

  redraw = draw;
  draw();
  dialog.open = true;
}
