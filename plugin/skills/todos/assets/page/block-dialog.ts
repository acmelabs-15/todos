/** The dialog that says what blocks a to-do, or what it blocks: a person searches for each, and it joins a list. */
import type { Change } from "../../scripts/list";
import { blockersOf } from "../../scripts/todo-rules";
import type { WorkedTodo } from "../../scripts/todo-rules";
import { block, blockOthers, canBlock, canBeBlocked, related } from "./blockers";
import type { TodoActions } from "./context";
import { askDialog } from "./dialog";
import { $, h, part, setAttribute, setText } from "./dom";
import { SIDES } from "./sides";
import type { Side } from "./sides";
import { createTodoTable, updateTodoTable } from "./todo-table";

type Combobox = HTMLElement & { clear: () => void };

/** What the dialog starts with, what it offers, and what Save changes, for each side. */
const PICKS: Record<
  Side,
  {
    start: (todo: WorkedTodo, todos: WorkedTodo[]) => Iterable<string>;
    choices: typeof canBlock;
    changes: (todo: WorkedTodo, todos: WorkedTodo[], picked: string[]) => Change[];
  }
> = {
  blockedBy: {
    start: blockersOf,
    choices: canBlock,
    changes: (todo, _, picked) => block(todo, picked),
  },
  blocks: {
    start: ({ id }, todos) => related(todos, id).blocks.map((other) => other.id),
    choices: canBeBlocked,
    changes: ({ id }, todos, picked) => blockOthers(todos, id, picked),
  },
};

/** The options of the search, which stay: the design system keeps every one that is thrown away in memory (RES-006). */
const options = new Map<string, HTMLElement>();
function updateOptions(search: HTMLElement, choices: WorkedTodo[]) {
  const fits = new Set(choices.map(({ id }) => id));
  for (const [id, option] of options) {
    if (!fits.has(id)) {
      option.remove();
    }
  }
  let last: HTMLElement | undefined;
  const first = search.querySelector("acme-option");
  for (const { id, title } of choices) {
    const option = options.get(id) ?? h("acme-option", { value: id });
    options.set(id, option);
    setAttribute(option, "label", title);
    setText(option, title);
    // Moving one that is there already would make the search read all of them again.
    if (!option.isConnected) {
      if (last) {
        last.after(option);
      } else if (first) {
        first.before(option);
      } else {
        search.append(option);
      }
    }
    last = option;
  }
}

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
  const { asks, hint, nothing, table, removeSays } = SIDES[side];
  const { start, choices: choose, changes } = PICKS[side];
  let picked = [...start(todo(), todos())];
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
    const rows = all.filter((each) => picked.includes(each.id));
    setText(find('[slot="heading"]'), asks(todo().title));
    const choices = choose(all, todo(), picked);
    updateOptions(search, choices);
    holder.hidden = !rows.length;
    find(".none").hidden = rows.length > 0;
    updateTodoTable(holder, rows, actions, {
      run(removed) {
        picked = picked.filter((other) => other !== removed);
        draw();
      },
      says: removeSays,
    });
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
