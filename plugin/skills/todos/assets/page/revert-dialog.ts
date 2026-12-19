/**
 * The dialog before an action is reverted (DEC-041). It says what goes back, what
 * stays and what follows. It asks only about the to-dos that this one blocks and
 * that somebody worked on.
 */
import type { Change, List } from "../../scripts/list";
import {
  blockersOf,
  namesOf,
  openAmong,
  stepBlockers,
  todoOf,
  workOut,
} from "../../scripts/todo-rules";
import type { WorkedTodo } from "../../scripts/todo-rules";
import { askDialog } from "./dialog";
import { isNew, setText } from "./dom";
import { createPool, fillLines } from "./lines";
import { affectedBy, everyone, openedBy, reviewAfter, startOver } from "./moves";
import type { Affected } from "./moves";
import { drawAffected, followResets } from "./reopen-dialog";
import { reversalOf } from "./revert";
import type { Stay } from "./revert";
import { factName, linesOf } from "./words";
import type { Line, Naming } from "./words";

export type Reverting = {
  /** The to-do that has the entry, and the time of it. */
  id: string;
  at: string;
  /** The list as it is now. Claude can change it while the question is open. */
  list: () => Pick<List, "categories" | "tags"> & { todos: WorkedTodo[] };
  today: string;
};

const changesOf = (changes: Change[], id: string) =>
  changes.filter((change) => todoOf(change.id) === id);

/** What these changes do to each to-do, as its History will tell it. */
export function backLines(todos: WorkedTodo[], changes: Change[], today: string): Line[] {
  const after = workOut(todos, changes);
  const naming: Naming = { names: namesOf(todos), today, isAhead: true };
  return [...new Set(changes.map(({ id }) => todoOf(id)))].flatMap((id, index) => {
    const before = todos.find((todo) => todo.id === id);
    const then = after.find((todo) => todo.id === id);
    if (!before || !then) {
      return [];
    }
    const changed: Record<string, Record<string, [unknown, unknown]>> = {};
    for (const { id: about, fact, value } of changesOf(changes, id)) {
      const item = about === id ? before : before.steps.find((step) => step.id === about);
      const old = (item as Record<string, unknown> | undefined)?.[fact];
      changed[about] = { ...changed[about], [fact]: [old, value] };
    }
    const entry = { at: "", by: "", changed, because: "", reverts: "" };
    const lines = linesOf({ entry, before, after: then, unexplained: [] }, naming);
    return index
      ? lines.map(({ icon, pieces }) => ({ icon, pieces: [`${before.title}: `, ...pieces] }))
      : lines;
  });
}

/** The other to-dos that these changes block or unblock, also when they start over. */
export function followLines(todos: WorkedTodo[], changes: Change[], starting: Change[]): Line[] {
  const own = new Set(changes.map(({ id }) => todoOf(id)));
  return workOut(todos, [...changes, ...starting]).flatMap(
    ({ id, title, status }, index): Line[] => {
      const was = todos[index]?.status;
      if (own.has(id) || was === status || ![was, status].includes("Blocked")) {
        return [];
      }
      return [
        status === "Blocked"
          ? { icon: "blocked", pieces: [`${title} is blocked again`] }
          : { icon: "unblocked", pieces: [`${title} is no longer blocked`] },
      ];
    },
  );
}

/** Says why something stays as it is. */
export function staySays(todos: WorkedTodo[], { id, fact, why }: Stay): string {
  const todo = todos.find((each) => each.id === todoOf(id));
  if (!todo) {
    return "One to-do is no longer here";
  }
  const step = todo.steps.find((each) => each.id === id);
  if (why === "added") {
    return `${step ? factName(todo, id, fact) : todo.title} stays, because nothing is ever deleted`;
  }
  const name = factName(todo, id, fact);
  if (why === "blocked") {
    const names = namesOf(todos);
    const open = openAmong(todos)(step ? stepBlockers(todo, step) : [...blockersOf(todo)])
      .filter((blocker) => todoOf(blocker) !== todo.id)
      .map((blocker) => names.get(todoOf(blocker)) ?? blocker);
    const by = open.length
      ? new Intl.ListFormat("en-US").format(new Set(open))
      : "a step before it";
    return `${name} stays open, because it is blocked by ${by}`;
  }
  const reasons = {
    "changed later": "because it changed again later",
    unsure: "because the History doesn’t say for sure what it was before",
    circle: "because these to-dos would block each other",
    gone: "because the list no longer has the old one",
  };
  return `${name} stays as it is, ${reasons[why]}`;
}

const pools = new WeakMap<Element, ReturnType<typeof createPool>>();

/** Asks, and hands over every change that it takes. */
export function askRevert({ id, at, list, today }: Reverting, revert: (changes: Change[]) => void) {
  const { find, on, end, open } = askDialog("revert");
  const resets = new Set<string>();

  /** Worked out each time, so that it never takes away what changed since the dialog opened. */
  function workOutRevert() {
    const { todos } = list();
    const { changes, stays } = reversalOf(list(), id, at);
    const opened = todos.flatMap((todo) => openedBy(todo, changesOf(changes, todo.id)));
    const affected: Affected[] = affectedBy(todos, opened, resets);
    const starting = everyone(affected)
      .filter((todo) => resets.has(todo.id))
      .flatMap(startOver);
    return { todos, changes, stays, affected, starting };
  }

  function show(section: string, lines: Line[]) {
    const root = find(`${section} acme-list`);
    find(section).hidden = !lines.length;
    if (isNew(root, lines)) {
      const pool = pools.get(root) ?? createPool();
      pools.set(root, pool);
      pool.startOver();
      fillLines(root, lines, pool);
    }
  }

  function draw() {
    const { todos, changes, stays, affected, starting } = workOutRevert();
    setText(find(".what"), todos.find((todo) => todo.id === id)?.title ?? "");
    show(".back", backLines(todos, changes, today));
    show(
      ".stays",
      stays.map((stay) => ({ icon: "stays", pieces: [staySays(todos, stay)] })),
    );
    show(".follows", followLines(todos, changes, starting));
    const choices = affected.filter(({ hasProgress }) => hasProgress);
    find(".blocked").hidden = !choices.length;
    drawAffected(find(".blocked > .rows"), choices, resets);
    find(".nothing").hidden = changes.length > 0;
    find<HTMLElement & { disabled: boolean }>(".go").disabled = !changes.length;
  }

  on(".blocked", "acme-change", followResets(resets, draw));
  on(".go", "click", () => {
    const { todos, changes, affected, starting } = workOutRevert();
    const all = [...changes, ...starting];
    const todo = todos.find((each) => each.id === id);
    end();
    revert([...all, ...(todo ? reviewAfter(todo, affected, workOut(todos, all)) : [])]);
  });
  open(draw);
}
