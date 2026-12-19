/** What a person can do with a to-do. Some of it needs an answer first, which a dialog asks for. */
import type { Change } from "../../scripts/list";
import { factOf } from "../../scripts/todo-rules";
import type { WorkedTodo } from "../../scripts/todo-rules";
import { askBlock } from "./block-dialog";
import { unblock } from "./blockers";
import type { DetailActions } from "./context";
import { askDialog } from "./dialog";
import { setText } from "./dom";
import { affectedBy, blockedAgain, moveTo, openedBy, reviewAfter, start } from "./moves";
import { askReopen } from "./reopen-dialog";
import { toast } from "./toast";

export type Host = {
  todos: () => WorkedTodo[];
  /** What the to-dos would be with these changes. */
  after: (changes: Change[]) => WorkedTodo[];
  /** The changes that the doc does not have yet. */
  waiting: () => Change[];
  save: (changes: Change[]) => void;
  draw: () => void;
};

export function createActions({ todos, after, waiting, save, draw }: Host): DetailActions {
  const find = (id: string) => todos().find((todo) => todo.id === id);
  /** The same, for an ID that the page took from the list. */
  const known = (id: string) => {
    const todo = find(id);
    if (!todo) {
      throw new Error(`The list has no ${id}`);
    }
    return todo;
  };

  /** Makes changes together. A message offers to take all of them back. */
  function make(changes: Change[], message = "") {
    // The menu shows the choice that was made, so it is drawn again also when nothing changes.
    if (!changes.length) {
      return draw();
    }
    const before = todos();
    const back = changes.map((made) => ({ ...made, value: factOf(before, made) }) as Change);
    save(changes);
    if (message) {
      toast({ description: message }, { label: "Undo", run: () => save(back) });
    }
  }

  const ask = (todo: WorkedTodo, asksStep: boolean, changes: (step: number) => Change[]) =>
    askReopen(
      { todo, todos: todos(), asksStep, changes },
      (all) => make(all, `Reopened: ${todo.title}`),
      draw,
    );

  /** Makes changes to one to-do. When they open it again under others that were worked on, the person says what happens to those. */
  function change(todo: WorkedTodo, changes: Change[], message = "") {
    const affected = affectedBy(todos(), openedBy(todo, changes), new Set());
    if (affected.some(({ hasProgress }) => hasProgress)) {
      return ask(todo, false, () => changes);
    }
    const then = after(changes);
    const titles = blockedAgain(affected, then)
      .map(({ title }) => title)
      .join(", ");
    make(
      [...changes, ...reviewAfter(todo, affected, then, waiting())],
      titles ? `Blocked again: ${titles}` : message,
    );
  }

  const actions: DetailActions = {
    draw,
    move(id, changes) {
      const todo = find(id);
      if (todo) {
        change(todo, changes);
      }
    },
    setStatus(id, status) {
      const todo = find(id);
      const move = todo && moveTo(todo, status);
      if (!move) {
        return draw();
      }
      if ("changes" in move) {
        return change(todo, move.changes, `${status}: ${todo.title}`);
      }
      if (move.asks === "step") {
        return ask(todo, true, (step) => start(todo, step));
      }
      askBlock(id, todos, actions, (changes) => make(changes, `Blockers changed: ${todo.title}`));
    },
    setPriority: (id, value) => make([{ id, fact: "priority", value }]),
    dismiss: (id) => make([{ id, fact: "suggestion", value: "" }]),
    unblock(id, blocker) {
      const todo = known(id);
      const { find: findPart, on, end, open } = askDialog("unblock");
      setText(
        findPart('[slot="description"]'),
        `“${todo.title}” will no longer wait for “${known(blocker).title}”. Both to-dos stay in the list.`,
      );
      on(".go", "click", () => {
        end();
        make(unblock(find(id) ?? todo, blocker), `Blocker removed: ${todo.title}`);
      });
      open();
    },
  };
  return actions;
}
