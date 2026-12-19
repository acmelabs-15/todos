/**
 * The dialog before an action is reverted (DEC-041). It says what goes back, what
 * stays and what follows. It asks only about the to-dos that this one blocks and
 * that somebody worked on.
 */
import type { Change, List } from "../../scripts/list";
import { blockersOf, stepBlockers, todoOf, workOut } from "../../scripts/todo-rules";
import type { WorkedTodo } from "../../scripts/todo-rules";
import { askDialog } from "./dialog";
import { around, fill, h, markOf, setText } from "./dom";
import { momentsOf } from "./moments";
import { affectedBy, everyone, openedBy, reviewAfter, startOver } from "./moves";
import type { Affected } from "./moves";
import { drawAffected } from "./reopen-dialog";
import { reversalOf } from "./revert";
import type { Stay } from "./revert";
import { factName, wordsOf } from "./words";
import type { Naming } from "./words";

export type Reverting = Pick<List, "categories" | "tags"> & {
  todos: WorkedTodo[];
  /** The to-do that has the entry, and the time of it. */
  id: string;
  at: string;
};

/** An entry says what somebody did. Before it is done, the same words say what to do. */
const AHEAD: Record<string, string> = {
  Completed: "Complete",
  Reopened: "Reopen",
  Added: "Add",
  Removed: "Remove",
  Moved: "Move",
  Started: "Mark it as started",
  "No longer started": "Mark it as not started",
};
const ahead = (words: string) =>
  words.replace(
    /^(?:Completed|Reopened|Added|Removed|Moved|Started|No longer started)\b/u,
    (done) => AHEAD[done] ?? done,
  );

const changesOf = (changes: Change[], id: string) =>
  changes.filter((change) => todoOf(change.id) === id);

/** What these changes do to each to-do, in the words that its History will have. */
export function saysOf(todos: WorkedTodo[], changes: Change[], naming: Naming): string[] {
  const after = workOut(todos, changes);
  return [...new Set(changes.map(({ id }) => todoOf(id)))].flatMap((id, index) => {
    const before = todos.find((todo) => todo.id === id);
    const then = after.find((todo) => todo.id === id);
    if (!before || !then) {
      return [];
    }
    const changed: Record<string, Record<string, [unknown, unknown]>> = {};
    for (const { id: about, fact, value } of changesOf(changes, id)) {
      // The words need to know only that it is another value, and the to-do has the rest.
      const item = about === id ? before : before.steps.find((step) => step.id === about);
      const old = (item as Record<string, unknown> | undefined)?.[fact];
      changed[about] = { ...changed[about], [fact]: [old, value] };
    }
    const entry = { at: "", by: "", changed, because: "", reverts: "" };
    const { head, lines } = wordsOf({ entry, before, after: then, unexplained: [] }, naming);
    const words = [head, ...lines.map((line) => line.words)].map(ahead);
    return index ? words.map((each) => `${before.title}: ${each}`) : words;
  });
}

/** The other to-dos that these changes block or unblock, also when they start over. */
export function followsOf(todos: WorkedTodo[], changes: Change[], starting: Change[]): string[] {
  const own = new Set(changes.map(({ id }) => todoOf(id)));
  return workOut(todos, [...changes, ...starting]).flatMap(({ id, title, status }, index) => {
    const was = todos[index]?.status;
    if (own.has(id) || was === status || ![was, status].includes("Blocked")) {
      return [];
    }
    return [status === "Blocked" ? `${title} is blocked again` : `${title} is no longer blocked`];
  });
}

/** Says why something stays as it is. */
export function staySays(todos: WorkedTodo[], { id, fact, why }: Stay): string {
  const todo = todos.find((each) => each.id === todoOf(id));
  const step = todo?.steps.find((each) => each.id === id);
  const name = todo ? factName(todo, id, fact) : "It";
  if (why === "blocked" && todo) {
    const blockers = step ? stepBlockers(todo, step) : [...blockersOf(todo)];
    const open = blockers.flatMap((blocker) => {
      const other = todos.find((each) => each.id === todoOf(blocker));
      return other && other !== todo && other.status !== "Done" ? [other.title] : [];
    });
    const by = open.length ? new Intl.ListFormat("en-US").format(open) : "a step before it";
    return `${name} stays open, because it is blocked by ${by}`;
  }
  const reasons = {
    "changed later": "because it changed again later",
    unsure: "because the History doesn’t say for sure what it was before",
    blocked: "because it is blocked",
    circle: "because these to-dos would block each other",
    gone: "because the list no longer has the old one",
  };
  return `${name} stays as it is, ${reasons[why]}`;
}

/** Asks, and hands over every change that it takes. */
export function askRevert(
  { id, at, ...list }: Reverting,
  naming: Naming,
  revert: (changes: Change[]) => void,
) {
  const { todos } = list;
  const { changes, stays } = reversalOf(list, id, at);
  const { find, on, end, open } = askDialog("revert");
  const main = todos.find((each) => each.id === id);
  const moment = main && momentsOf(main).find(({ entry }) => entry.at === at);
  setText(find(".what"), moment ? `${main.title}: ${wordsOf(moment, naming).head}` : "");
  const resets = new Set<string>();
  const opened = todos.flatMap((todo) => openedBy(todo, changesOf(changes, todo.id)));
  const affected = (): Affected[] => affectedBy(todos, opened, resets);
  const starting = () =>
    everyone(affected())
      .filter((todo) => resets.has(todo.id))
      .flatMap(startOver);

  const show = (section: string, lines: string[]) => {
    find(`${section}`).hidden = !lines.length;
    fill(find(`${section} > ul`), lines, ...lines.map((line) => h("li", {}, line)));
  };
  const draw = () => {
    show(".back", saysOf(todos, changes, naming));
    show(
      ".stays",
      stays.map((stay) => staySays(todos, stay)),
    );
    show(".follows", followsOf(todos, changes, starting()));
    const choices = affected().filter(({ hasProgress }) => hasProgress);
    find(".blocked").hidden = !choices.length;
    drawAffected(find(".blocked > .rows"), choices, resets);
  };

  find(".nothing").hidden = changes.length > 0;
  find<HTMLElement & { disabled: boolean }>(".go").disabled = !changes.length;
  on<{ checked: boolean }>(".blocked", "acme-change", ({ target, detail }) => {
    const about = markOf(around(target as Element, "li"), "key");
    if (detail.checked) {
      resets.add(about);
    } else {
      resets.delete(about);
    }
    draw();
  });
  on(".go", "click", () => {
    const all = [...changes, ...starting()];
    end();
    revert([...all, ...(main ? reviewAfter(main, affected(), workOut(todos, all)) : [])]);
  });
  setText(find(".nothing"), "Nothing of it can go back now.");
  draw();
  open();
}
