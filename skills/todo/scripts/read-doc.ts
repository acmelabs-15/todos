import { type Fact, FACTS, ids, links, OWN_CHECKBOX, QUOTE, STEP_BLOCKERS, unquote, words } from "./doc-format";
import type { HistoryRow, List, Step, Todo } from "./list";

const FACT = /^[-*] \*\*(.+?)\*\*: (.*)$/;
const STEP = /^\s*[-*] \[([ xX])\] (T-\S+) (.*)$/;

/** The lines that stand as `- **Name**: value`, by name. */
const namedLines = (markdown: string) =>
  new Map([...markdown.matchAll(new RegExp(FACT, "gm"))].map(([, name, value]) => [name!, value!]));

const SECTIONS = ["Format", "Rules", "To-dos", "History"];

/** Nobody reads another section, so what stands in it would get lost. */
function checkSections(markdown: string) {
  const names = [...markdown.matchAll(/^## (.*)$/gm)].map(([, name]) => name!);
  const extra = names.find((name, index) => !SECTIONS.includes(name) || names.indexOf(name) < index);
  if (extra) throw new Error(`the doc has a section too many: ${extra}. It has ${SECTIONS.join(", ")}`);
}

function section(markdown: string, heading: string) {
  const [, after] = `\n${markdown}`.split(`\n## ${heading}\n`);
  if (after === undefined) throw new Error(`the doc has no ${heading} section`);
  return after.split("\n## ")[0]!;
}

function readStep([, box, id, rest]: RegExpMatchArray): Step {
  const blockers = rest!.match(STEP_BLOCKERS)?.[1];
  return { id: id!, text: words(rest!.replace(STEP_BLOCKERS, "")), done: box !== " ", blockedBy: ids(blockers) };
}

function readFact(id: string, fact: Fact, value: string) {
  try {
    return fact.read(value);
  } catch (error) {
    throw new Error(`${id} has ${(error as Error).message}`);
  }
}

/** Reads every line of a to-do. One that fits nothing is an error, because skipping it would lose what it says. */
function readTodo(markdown: string): Todo {
  const [heading = "", ...lines] = markdown.split("\n");
  const [, id = "", title = heading] = heading.match(/^(\S+): (.*)$/) ?? [];
  const todo: Todo = {
    id, title: words(title), category: "", priority: "" as Todo["priority"], due: "", tags: [], blockedBy: [], externalBlockers: [],
    links: [], details: "", steps: [], done: false, started: false, suggestion: "",
  };
  const seen = new Set<string>();
  const details: string[] = [];
  const own: Step[] = [];
  for (const line of lines.filter((line) => line.trim())) {
    const step = line.match(STEP);
    const quoted = line.match(QUOTE);
    const [, name, value = ""] = line.match(FACT) ?? [];
    const fact = FACTS.find((fact) => fact.name === name);
    if (step) (step[2] === id ? own : todo.steps).push(readStep(step));
    else if (quoted) details.push(quoted[1]!);
    else if (!fact) throw new Error(`${id || heading} has a line that is not a fact, a detail or a step: ${line}`);
    else if (fact.name === "External blocker") todo.externalBlockers.push(...readFact(id, fact, value).externalBlockers!);
    else if (seen.has(fact.name)) throw new Error(`${id} has ${fact.name} twice`);
    else Object.assign(todo, readFact(id, fact, value));
    if (fact) seen.add(fact.name);
  }
  // Without this line nobody could check the to-do off, and beside steps it could say something else than they do.
  if (own.length !== (todo.steps.length ? 0 : 1) || own.some(({ text, blockedBy }) => text !== OWN_CHECKBOX || blockedBy.length)) {
    throw new Error(`${id || heading} needs steps, or else the one line "- [ ] ${id} ${OWN_CHECKBOX}"`);
  }
  return { ...todo, done: own.some(({ done }) => done), details: unquote(details) };
}

function readHistoryRow(line: string): HistoryRow {
  const cells = line.split(/(?<!\\)\|/);
  if (cells.length !== 5) throw new Error(`History has a line that is not a row: ${line}`);
  const [, date, id, change] = cells;
  return { date: words(date), id: words(id), change: words(change) };
}

function readHistory(markdown: string): HistoryRow[] {
  const lines = markdown.split("\n").filter((line) => line.trim());
  const head = lines.findIndex((line) => /^\|\s*Date\s*\|\s*ID\s*\|\s*Change\s*\|$/.test(line.trim()));
  if (head < 0) throw new Error("History has no table with Date, ID and Change");
  const stray = lines.slice(0, head).find((line) => !line.startsWith("One row for each change"));
  if (stray) throw new Error(`History has a line before its table: ${stray}`);
  // The line under the head is the table's rule.
  return lines.slice(head + 2).map(readHistoryRow);
}

function readTodos(markdown: string): Todo[] {
  const [before = "", ...todos] = markdown.split(/^### /m);
  if (before.trim()) throw new Error(`To-dos has a line before its first to-do: ${before.trim().split("\n")[0]}`);
  return todos.map(readTodo);
}

/** What the Format section allows for a fact, from a line such as "one of Home, Garden." */
function allowed(format: Map<string, string>, name: string) {
  const values = format.get(name)?.match(/^(?:one|any) of (.*)\.$/)?.[1];
  if (values === undefined) throw new Error(`the Format section has no ${name} line that ends in a full stop`);
  return words(values);
}

/**
 * Reads a list out of its doc, as Claude Docs exports it in markdown. The doc
 * does not hold its own address, so `docUrl` is blank.
 */
export function readDoc(markdown: string): List {
  const top = namedLines(markdown.split("\n## ")[0]!);
  const format = namedLines(section(markdown, "Format"));
  const list: List = {
    title: words(markdown.match(/^# (.*)$/m)?.[1]),
    timeZone: words(top.get("Time zone")),
    docUrl: "",
    pageUrl: links(top.get("Page"))[0]?.url ?? "",
    syncTaskId: top.get("Sync task")?.match(/trig_\w+/)?.[0] ?? "",
    categories: ids(allowed(format, "Category")),
    tags: allowed(format, "Tags").match(/#\S+/g) ?? [],
    todos: readTodos(section(markdown, "To-dos")),
    history: readHistory(section(markdown, "History")),
  };
  checkSections(markdown);
  return list;
}
