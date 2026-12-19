/** Says in words what a History entry did. The entry itself holds only the old and the new values. */
import { isAdded } from "../../scripts/history";
import type { Moment } from "../../scripts/history";
import type { Link, Todo } from "../../scripts/list";
import { isDone, same, todoOf } from "../../scripts/todo-rules";
import { dateText } from "./arrange";
import { PRIORITY_MARKS, tagName } from "./marks";

/** One thing that an action did. `to` is the to-do that it names, for a link. */
export type Line = { words: string; to?: string };

/** The first line says what the action was, and the others what else it did. */
export type Words = { head: string; lines: Line[] };

export type Naming = {
  /** The title of each to-do and the text of each step. */
  names: Map<string, string>;
  today: string;
};

/** Where a to-do stands by itself. Whether something blocks it is not its own doing. */
function ownStatus(todo: Todo) {
  if (isDone(todo)) {
    return "Done";
  }
  return todo.started || todo.steps.some((step) => step.done) ? "In progress" : "To do";
}

/** Such as "step 2: Pick a park", or "steps 2 and 3" for several. */
function stepsIn(todo: Todo, ids: string[]) {
  const found = todo.steps.flatMap((step, index) =>
    ids.includes(step.id) ? [{ number: String(index + 1), text: step.text }] : [],
  );
  const [first] = found;
  if (found.length === 1 && first) {
    return `step ${first.number}: ${first.text}`;
  }
  return `steps ${new Intl.ListFormat("en-US").format(found.map(({ number }) => number))}`;
}

const numberOf = (todo: Todo, id: string) => todo.steps.findIndex((step) => step.id === id) + 1;

const NAMES: Record<string, string> = {
  title: "The title",
  category: "The category",
  priority: "The priority",
  due: "The due date",
  tags: "The tags",
  blockedBy: "What blocks it",
  links: "The links",
  details: "The details",
  suggestion: "The suggestion",
};
/** What to call a fact in a sentence about it. */
export const factName = (todo: Todo, id: string, fact: string) =>
  id === todo.id ? (NAMES[fact] ?? "The status") : `Step ${numberOf(todo, id)}`;

/** Long words are cut, because an entry is read in passing. */
const LONGEST = 200;
const short = (text: string) => (text.length > LONGEST ? `${text.slice(0, LONGEST)}…` : text);

const texts = (value: unknown) => (Array.isArray(value) ? value.map(String) : []);
const without = <T>(values: T[], others: T[]) =>
  values.filter((value) => !others.some((other) => same(value, other)));

/** What came into a list of values and what went out of it, or the whole of both when only the order changed. */
function difference(name: string, what: string, [from, to]: [string[], string[]]): string[] {
  const all = [
    ...without(to, from).map((value) => `Added the ${what} ${value}`),
    ...without(from, to).map((value) => `Removed the ${what} ${value}`),
  ];
  return all.length ? all : [`${name}: ${from.join(", ")} → ${to.join(", ")}`];
}

/** What the words for a fact need to know. `about` is the to-do, the step or the list that it belongs to. */
type Telling = Naming & { moment: Moment; about: string; from: unknown; to: unknown };

const say = (...words: string[]): Line[] => words.map((each) => ({ words: each }));

/** The old and the new value, such as "Garden → House". One that is blank is "none". */
function both(
  { from, to }: Pick<Telling, "from" | "to">,
  show: (value: string) => string = String,
) {
  const one = (value: unknown) => (value ? show(String(value)) : "none");
  return `${one(from)} → ${one(to)}`;
}
const quote = (value: string) => `“${short(value)}”`;
const namesOfLinks = (value: unknown) =>
  (Array.isArray(value) ? (value as Link[]) : []).map(({ text, url }) => text || url);

function blockerLines({ moment, about, from, to, names }: Telling): Line[] {
  const { before, after } = moment;
  const line = (words: string) => (id: string) => {
    const whole = `${words} ${names.get(id) ?? id}`;
    return {
      words:
        about === before.id
          ? whole.charAt(0).toUpperCase() + whole.slice(1)
          : `Step ${numberOf(after, about)} is ${whole}`,
      // A step of its own needs no link.
      ...(todoOf(id) !== before.id && { to: todoOf(id) }),
    };
  };
  return [
    ...without(texts(to), texts(from)).map(line("blocked by")),
    ...without(texts(from), texts(to)).map(line("no longer blocked by")),
  ];
}

const TELL: Record<string, (telling: Telling) => Line[]> = {
  title: (telling) => say(`Title: ${both(telling, quote)}`),
  text: ({ moment: { after }, about, ...telling }) =>
    say(
      telling.from === ""
        ? `Added ${stepsIn(after, [about])}`
        : `Step ${numberOf(after, about)}: ${both(telling, quote)}`,
    ),
  order: ({ moment: { after }, about }) =>
    say(`Moved a step: ${after.steps.find(({ id }) => id === about)?.text ?? about}`),
  priority: (telling) =>
    say(
      `Priority: ${both(telling, (value) => PRIORITY_MARKS[value as keyof typeof PRIORITY_MARKS]?.label ?? value)}`,
    ),
  due: (telling) => say(`Due: ${both(telling, (value) => dateText(value, telling.today))}`),
  category: (telling) => say(`Category: ${both(telling)}`),
  timeZone: (telling) => say(`Time zone: ${both(telling)}`),
  details: ({ from, to }) =>
    say(
      "Details changed",
      `Before: ${short(String(from)) || "none"}`,
      `After: ${short(String(to)) || "none"}`,
    ),
  suggestion: ({ from, to }) =>
    say(to ? `Suggestion: ${String(to)}` : `Suggestion removed: ${String(from)}`),
  tags: ({ from, to }) =>
    say(...difference("Tags", "tag", [texts(from).map(tagName), texts(to).map(tagName)])),
  categories: ({ from, to }) =>
    say(...difference("Categories", "category", [texts(from), texts(to)])),
  links: ({ from, to }) =>
    say(...difference("Links", "link", [namesOfLinks(from), namesOfLinks(to)])),
  blockedBy: blockerLines,
};

export function wordsOf(moment: Moment, naming: Naming): Words {
  const { entry, before, after } = moment;
  const { changed } = entry;
  if (isAdded(changed[after.id])) {
    return { head: "Added", lines: [] };
  }
  const turned = (value: boolean) =>
    Object.entries(changed).flatMap(([id, facts]) =>
      id !== after.id && facts.done?.[1] === value && !isAdded(facts) ? [id] : [],
    );
  const [completed, reopened] = [turned(true), turned(false)];
  const lines: Line[] = [
    ...(completed.length ? [{ words: `Completed ${stepsIn(after, completed)}` }] : []),
    ...(reopened.length ? [{ words: `Reopened ${stepsIn(after, reopened)}` }] : []),
    ...Object.entries(changed).flatMap(([id, facts]) =>
      Object.entries(facts)
        .filter(([fact]) => !["done", "started"].includes(fact))
        // A new step says its place and its blockers itself.
        .filter(([fact]) => fact === "text" || id === after.id || !isAdded(facts))
        .flatMap(
          ([fact, [from, to]]) => TELL[fact]?.({ ...naming, moment, about: id, from, to }) ?? [],
        ),
    ),
  ];
  const [was, is] = [ownStatus(before), ownStatus(after)];
  // One step that gets a to-do going is more worth saying than the status that follows from it.
  const isAboutStatus =
    was !== is &&
    (was === "Done" ||
      is === "Done" ||
      Boolean(changed[after.id]?.started) ||
      completed.length + reopened.length > 1);
  const [
    first = { words: changed[after.id]?.started?.[1] ? "Started" : "No longer started" },
    ...rest
  ] = lines;
  return isAboutStatus ? { head: `${was} → ${is}`, lines } : { head: first.words, lines: rest };
}
