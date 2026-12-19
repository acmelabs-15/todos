/**
 * Prepares what Claude changes (DEC-059). Claude names the new values, and this adds
 * the old ones, the time, the History entry and the backup, for one call to the database.
 */
import { reversalOf } from "../assets/page/revert";
import type { Stay } from "../assets/page/revert";
import { withVersion } from "./backups";
import { added, merge, readDocuments, todoDocument, withoutBlanks, writesFor } from "./documents";
import type { Parts } from "./documents";
import { fillList, IS_KIND } from "./fill-list";
import { asTodo, factsFor, isStepId, isTodoId } from "./list";
import type { Change, Entry, List, Todo } from "./list";
import { checkList, isAhead } from "./list-problems";
import type { Problem } from "./list-problems";
import { CallError } from "./saved";
import type { Database } from "./saved";
import { namesOf, openAmong, stepBlockers, toCheck, todoOf, workOut } from "./todo-rules";

export type Write = { op: "set" | "update"; path: string; ifVersion?: number; data: Parts };

/** The new values of the facts of one thing. */
type Facts = [id: string, facts: Parts];

/** What one request changes: under each ID the new value of each fact. Or an action to revert. */
type Action = { by: string; revert: string; at: string; facts: Facts[] };

const pathOf = (id: string) => (id === "list" ? "meta/list" : `todos/${id}`);

function readAction(value: unknown): Action {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new CallError('an action is an object, such as {"T-004": {"priority": "P0"}}');
  }
  const { by = "Claude", revert = "", at = "", ...facts } = value as Parts;
  if (![by, revert, at].every((text) => typeof text === "string")) {
    throw new CallError("by, revert and at are text");
  }
  for (const [id, parts] of Object.entries(facts)) {
    if (typeof parts !== "object" || parts === null || Array.isArray(parts)) {
      throw new CallError(`${id} needs its new values, such as {"priority": "P0"}`);
    }
  }
  if (revert && Object.keys(facts).length) {
    throw new CallError(
      'a revert is an action of its own; name the other changes in a second one: [{"revert": …, "at": …}, {…}]',
    );
  }
  return { by, revert, at, facts: Object.entries(facts) as [string, Parts][] } as Action;
}

/** Refuses a fact that the to-do, the step or the list can't have, before it gets into an entry. */
function checkFacts(id: string, facts: Parts, also: string[] = []) {
  const kinds = factsFor(id);
  for (const [fact, value] of Object.entries(facts).filter(([name]) => !also.includes(name))) {
    const kind = Object.hasOwn(kinds, fact) ? kinds[fact] : undefined;
    if (!kind) {
      const names = [...Object.keys(kinds), ...also].join(", ");
      throw new CallError(`${fact} is not a fact of ${id}; it has ${names}`);
    }
    if (!IS_KIND[kind](value)) {
      throw new CallError(`${fact} of ${id} can't be ${JSON.stringify(value)}`);
    }
  }
}

/** The number after the highest one that was ever used. */
const nextOf = (ids: string[]) => Math.max(0, ...ids.map((id) => Number(/\d+$/u.exec(id)))) + 1;

/** The day in the list's time zone. */
const dayOf = (now: number, timeZone: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone, dateStyle: "short" }).format(now);

/** Done is for a whole to-do: with steps, it completes the ones that are still open. */
function finish(todo: Todo): Change[] {
  return todo.steps.length
    ? todo.steps
        .filter(({ done }) => !done)
        .map(({ id }) => ({ id, fact: "done" as const, value: true }))
    : [{ id: todo.id, fact: "done", value: true }];
}

const changesTo = (id: string, facts: Parts) =>
  Object.entries(facts).map(([fact, value]) => ({ id, fact, value }) as Change);

/** The changes to a to-do that is there already, or to the list itself. */
function changeTodo(todo: Todo, facts: Parts, today: string): Change[] {
  checkFacts(todo.id, facts, todo.id === "list" ? [] : ["dropped"]);
  const { done, dropped, ...others } = facts;
  if (done === false && todo.steps.length) {
    throw new CallError(`${todo.id} has steps; name the ones that start over, with "done": false`);
  }
  const changes = changesTo(todo.id, others);
  if (dropped !== undefined) {
    if (typeof dropped !== "string" || !dropped.trim()) {
      throw new CallError(`dropped of ${todo.id} says why, in a few words`);
    }
    const details = typeof others.details === "string" ? others.details : todo.details;
    const why = `Dropped on ${today}: ${dropped}`;
    return [
      ...changes.filter(({ fact }) => fact !== "details"),
      ...finish(todo),
      { id: todo.id, fact: "details", value: [why, details].filter(Boolean).join("\n\n") },
    ];
  }
  if (done === true) {
    return [...changes, ...finish(todo)];
  }
  return done === false ? [...changes, { id: todo.id, fact: "done", value: false }] : changes;
}

/** A new step takes the next number of its to-do. */
function checkNewStep(owner: Todo, others: Facts[], id: string, values: Parts) {
  checkFacts(id, values);
  const next = `${owner.id}.${nextOf([...owner.steps, ...others.map(([each]) => ({ id: each }))].map((step) => step.id))}`;
  if (id !== next || !values.text) {
    throw new CallError(`${id} is not in ${owner.id}; a new step is ${next} and needs a text`);
  }
}

type Entered = Pick<Entry, "by" | "because"> & { at: string };

function newTodo(id: string, facts: Parts, { at, by, because }: Entered): Parts {
  const { steps = [], ...others } = facts;
  checkFacts(id, others);
  const { list, problems } = fillList({
    todos: [
      {
        ...others,
        id,
        steps: Array.isArray(steps)
          ? steps.map((step, index) => ({ id: `${id}.${index + 1}`, ...(step as Parts) }))
          : steps,
      },
    ],
  });
  const [problem] = problems;
  const [todo] = list.todos;
  if (!todo || problem) {
    throw new CallError(`${problem?.id ?? id}: ${problem?.problem ?? "it can't be read"}`);
  }
  return todoDocument({ ...todo, history: [{ ...(added(todo, at, by)[0] as Entry), because }] });
}

const sayProblems = (problems: Problem[]) =>
  problems.map(({ id, problem }) => `${id}: ${problem}`).join("\n");

/** The steps and to-dos that this completes while something still blocks them. Nobody can complete those, also not on the page. */
function stillBlocked(before: List, { todos }: List, dropped: Set<string>) {
  const wasOpen = openAmong(before.todos);
  const isOpen = openAmong(todos);
  const names = namesOf(todos);
  return todos
    .filter(({ id }) => !dropped.has(id))
    .flatMap((todo) => [
      ...todo.steps
        .filter(({ done }) => done)
        .map((step) => ({ id: step.id, blockers: stepBlockers(todo, step) })),
      ...(todo.done ? [{ id: todo.id, blockers: todo.blockedBy }] : []),
    ])
    .filter(({ id }) => wasOpen([id]).length)
    .flatMap(({ id, blockers }) =>
      isOpen(blockers).map((blocker) => ({
        id,
        problem: `it can't be done while ${blocker} “${names.get(blocker)}” is open; ask whether that is done too, or whether it still has to come first`,
      })),
    );
}

export type Prepared = {
  changed: { id: string; title: string; status?: string }[];
  /** What a revert leaves as it is, with the reason. */
  stays: Stay[];
  /** The to-dos that somebody worked on, and that wait for one that this opens again. */
  toCheck: Record<string, string[]>;
  writes: Write[];
};

export function changeList(
  { documents, backups }: Database,
  given: unknown,
  now = Date.now(),
): Prepared {
  const versions = new Map(documents.map(({ id, version }) => [id, version]));
  const held = new Map(documents.map(({ id, data }) => [id, data]));
  const writes = new Map<string, Pick<Write, "op" | "data">>();
  const times = new Set<string>();
  const dropped = new Set<string>();
  const stays: Stay[] = [];
  const read = () => readDocuments([...held].map(([id, data]) => ({ id, data })));
  const { list: before, problems: old } = checkList(read(), now);
  if (!held.has("list")) {
    throw new CallError("no file has the document meta/list; save meta, todos and backups");
  }

  const write = (id: string, op: Write["op"], data: Parts) => {
    const earlier = writes.get(id);
    writes.set(id, { op: earlier?.op ?? op, data: merge(earlier?.data ?? {}, data) });
    held.set(id, merge(held.get(id) ?? {}, data));
  };

  const listNow = () => {
    const { todos, ...about } = fillList(read()).list;
    return { about, todos: [asTodo(about), ...todos] };
  };

  /** Now, or just after the newest entry of these, because a revert goes by the order of the entries. */
  function timeFor(todos: Todo[], ids: string[]) {
    const newest = todos
      .filter(({ id }) => ids.includes(id))
      .flatMap(({ history }) => history)
      .filter(({ at }) => !isAhead(at, now))
      .map(({ at }) => Date.parse(at) + 1 || 0);
    const at = new Date(Math.max(now, ...newest)).toISOString();
    times.add(at);
    return at;
  }

  function writeAll(made: ReturnType<typeof writesFor>) {
    for (const [id, data] of made) {
      write(id, "update", data);
    }
  }

  function revertAction({ by, revert, at: reverts }: Action) {
    const { about, todos } = listNow();
    if (!todos.find(({ id }) => id === revert)?.history.some(({ at }) => at === reverts)) {
      throw new CallError(
        `${revert} has no entry at ${reverts || "no time"}; "at" is the time of the entry to revert`,
      );
    }
    const reversal = reversalOf({ ...about, todos: workOut(todos) }, revert, reverts);
    stays.push(...reversal.stays);
    const at = timeFor(
      todos,
      reversal.changes.map(({ id }) => todoOf(id)),
    );
    writeAll(writesFor(todos, reversal.changes, { at, by, reverts }));
  }

  /** A new step comes last when it doesn't say where. */
  function addSteps(owner: Todo, steps: Facts[], { at, by, because }: Entered) {
    let last = Math.floor(Math.max(0, ...owner.steps.map(({ order }) => order)));
    for (const [id, { text, done = false, order, blockedBy }] of steps) {
      last += 1;
      write(owner.id, "update", {
        steps: {
          [id]: {
            text,
            done,
            order: order ?? last,
            ...withoutBlanks({ blockedBy: blockedBy ?? [] }),
          },
        },
        history: {
          [at]: { ...withoutBlanks({ by, because }), changed: { [id]: { text: ["", text] } } },
        },
      });
    }
  }

  function changeFacts({ by, facts }: Action) {
    const { about, todos } = listNow();
    const at = timeFor(
      todos,
      facts.map(([id]) => todoOf(id)),
    );
    const cause = todoOf(facts[0]?.[0] ?? "");
    const entered = (id: string) => ({ at, by, because: id === cause ? "" : cause });
    const today = dayOf(now, about.timeZone);
    const changes: Change[] = [];
    const newSteps = new Map<Todo, Facts[]>();
    for (const [id, values] of facts) {
      const owner = todos.find((todo) => todo.id === todoOf(id));
      if (id === owner?.id) {
        changes.push(...changeTodo(owner, values, today));
        if (values.dropped) {
          dropped.add(id);
        }
      } else if (owner?.steps.some((step) => step.id === id)) {
        checkFacts(id, values);
        changes.push(...changesTo(id, values));
      } else if (owner && isStepId(id)) {
        const others = newSteps.get(owner) ?? [];
        checkNewStep(owner, others, id, values);
        newSteps.set(owner, [...others, [id, values]]);
        // What it did as one action is a step now, so the to-do itself is no longer done.
        if (owner.done && !others.length) {
          changes.push({ id: owner.id, fact: "done", value: false });
        }
      } else if (isTodoId(id)) {
        const next = `T-${String(nextOf([...held.keys(), ...backups.map((each) => each.id)])).padStart(3, "0")}`;
        if (id !== next || !values.title) {
          throw new CallError(`${id} is not in the list; a new to-do is ${next} and needs a title`);
        }
        write(id, "set", newTodo(id, values, entered(id)));
      } else {
        throw new CallError(`${String(id)} is not in the list`);
      }
    }
    writeAll(writesFor(todos, changes, { at, by, cause }));
    for (const [owner, steps] of newSteps) {
      addSteps(owner, steps, entered(owner.id));
    }
  }

  for (const action of Array.isArray(given) ? given : [given]) {
    const asked = readAction(action);
    (asked.revert ? revertAction : changeFacts)(asked);
  }
  if (!writes.size) {
    throw new CallError(
      stays.length
        ? `nothing of it can go back: ${JSON.stringify(stays)}`
        : "nothing changes; the list already says all of it",
    );
  }

  const { list: after, problems } = checkList(read(), now);
  const known = new Set(old.map(({ id, problem }) => `${id} ${problem}`));
  const wrong = [
    ...problems.filter(({ id, problem }) => !known.has(`${id} ${problem}`)),
    ...stillBlocked(before, after, dropped),
  ];
  if (wrong.length) {
    throw new CallError(
      `This would break the list, so nothing was prepared:\n${sayProblems(wrong)}`,
    );
  }

  // Nobody could restore what is changed now, because a damaged to-do gets no backup.
  const damaged = problems.filter(({ id }) => writes.has(todoOf(id)));
  if (damaged.length) {
    throw new CallError(
      `This is damaged already, so nothing was prepared. Restore it first, or repair all of it with this change:\n${sayProblems(damaged)}`,
    );
  }
  const saved = new Map(backups.map(({ id, data, version }) => [id, { data, version }]));
  const worked = new Map(workOut(after.todos).map((todo) => [todo.id, todo]));
  const ids = [...writes.keys()].toSorted((a, b) => Number(b === "list") - Number(a === "list"));
  return {
    changed: ids.map((id) => ({
      id,
      title: worked.get(id)?.title ?? after.title,
      ...(worked.has(id) ? { status: worked.get(id)?.status } : {}),
    })),
    stays,
    toCheck: Object.fromEntries(
      after.todos
        .filter(({ id }) => writes.has(id))
        .map((todo) => [todo.id, toCheck(after.todos, todo, ({ at }) => times.has(at))] as const)
        .filter(([, others]) => others.length),
    ),
    writes: ids.flatMap((id): Write[] => {
      const { op, data } = writes.get(id) as Pick<Write, "op" | "data">;
      const ifVersion = versions.get(id);
      const backup = saved.get(id);
      return [
        { op, path: pathOf(id), ...(ifVersion ? { ifVersion } : {}), data },
        {
          op: "set",
          path: `backups/${id}`,
          ...(backup?.version ? { ifVersion: backup.version } : {}),
          data: withVersion(backup?.data, held.get(id) as Parts),
        },
      ];
    }),
  };
}
