/** What a person can do with a to-do. Some of it needs an answer first, which a dialog asks for. */
import type { Change, List } from "../../scripts/list";
import { namesOf, todoOf } from "../../scripts/todo-rules";
import type { Status, WorkedTodo } from "../../scripts/todo-rules";
import { askBlockers } from "./block-dialog";
import { unblock } from "./blockers";
import type { DetailActions } from "./context";
import { askDialog } from "./dialog";
import { setText } from "./dom";
import { PRIORITY_MARKS } from "./marks";
import { affectedBy, blockedAgain, moveTo, openedBy, reviewAfter, start, whyNot } from "./moves";
import { askReopen } from "./reopen-dialog";
import { reversalOf } from "./revert";
import { askRevert } from "./revert-dialog";
import { SIDES } from "./sides";
import { toast } from "./toast";

export type Host = {
  todos: () => WorkedTodo[];
  /** What the to-dos would be with these changes. */
  after: (changes: Change[]) => WorkedTodo[];
  /** Writes one action. It says at which time that stands in the History, and later whether the database took it. */
  save: (changes: Change[], reverts?: string) => { at: string; saved: Promise<boolean> };
  /** What the list itself has. */
  about: () => Pick<List, "categories" | "tags">;
  today: () => string;
  /** Says why a to-do can't have a status. */
  refuse: (id: string, status: Status, reason: string) => void;
  draw: () => void;
};

/** The message over the list says when a change was refused, and the short one would still say the opposite. */
async function dismissUnless(saved: Promise<boolean>, dismiss: () => void) {
  if (!(await saved)) {
    dismiss();
  }
}

export function createActions({
  todos,
  after,
  save,
  about,
  today,
  refuse,
  draw,
}: Host): DetailActions {
  const find = (id: string) => todos().find((todo) => todo.id === id);
  /** The same, for an ID that the page took from the list. */
  const known = (id: string) => {
    const todo = find(id);
    if (!todo) {
      throw new Error(`The list has no ${id}`);
    }
    return todo;
  };

  /** Reverts an action that was just made. Nobody has to be asked, because it is clear what it was. */
  function undo(id: string, at: string) {
    const todo = find(id);
    const { changes } = reversalOf({ ...about(), todos: todos() }, id, at);
    if (todo && changes.length) {
      const affected = affectedBy(todos(), openedBy(todo, changes), new Set());
      save([...changes, ...reviewAfter(todo, affected, after(changes))], at);
    }
  }

  /** Makes changes together. A message offers to take all of them back. */
  function make(changes: Change[], message = "") {
    // The menu shows the choice that was made, so it is drawn again also when nothing changes.
    if (!changes.length) {
      return draw();
    }
    const id = todoOf(changes[0]?.id ?? "");
    const { at, saved } = save(changes);
    const dismiss =
      message &&
      toast({ description: message }, { action: { label: "Undo", run: () => undo(id, at) } });
    if (dismiss) {
      void dismissUnless(saved, dismiss);
    }
  }

  const ask = (todo: WorkedTodo, asksStep: boolean, changes: (step: number) => Change[]) =>
    askReopen(
      { todo, todos, asksStep, changes },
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
      [...changes, ...reviewAfter(todo, affected, then)],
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
    setStatus(id, status, also = []) {
      const todo = find(id);
      const move = todo && moveTo(todo, status, after);
      if (!move) {
        if (todo) {
          refuse(id, status, whyNot(todo, status, after, namesOf(todos())));
        }
        return draw();
      }
      if ("changes" in move) {
        return change(todo, [...move.changes, ...also], `${status}: ${todo.title}`);
      }
      if (move.asks === "step") {
        return ask(todo, true, (step) => [...start(todo, step), ...also]);
      }
      askBlockers(id, "blockedBy", todos, actions, (changes) =>
        make([...changes, ...also], `${SIDES.blockedBy.changed}: ${todo.title}`),
      );
    },
    askBlockers(id, side) {
      const { title } = known(id);
      askBlockers(id, side, todos, actions, (changes) =>
        make(changes, `${SIDES[side].changed}: ${title}`),
      );
    },
    can(id, status) {
      const todo = find(id);
      return todo !== undefined && moveTo(todo, status, after) !== undefined;
    },
    drop(id, status, gives) {
      const { status: now, title } = known(id);
      if (status !== now) {
        return actions.setStatus(id, status, gives ? [{ id, ...gives }] : []);
      }
      if (gives) {
        const { label } =
          gives.fact === "priority" ? PRIORITY_MARKS[gives.value] : { label: gives.value };
        make([{ id, ...gives }], `${label}: ${title}`);
      }
    },
    setPriority: (id, value) => make([{ id, fact: "priority", value }]),
    dismiss: (id) => make([{ id, fact: "suggestion", value: "" }]),
    revert: (id, at) =>
      askRevert(
        { id, at, list: () => ({ ...about(), todos: todos() }), today: today() },
        (changes) => save(changes, at),
      ),
    unblock(id, blocker) {
      const todo = known(id);
      const { find: findPart, on, end, open } = askDialog("unblock");
      setText(
        findPart('[slot="description"]'),
        `“${known(blocker).title}” will no longer block “${todo.title}”. Both to-dos stay in the list.`,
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
