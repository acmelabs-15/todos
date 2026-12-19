import {
  FACTS,
  group,
  ids,
  links,
  OWN_CHECKBOX,
  QUOTE,
  STEP_BLOCKERS,
  unquote,
  words,
} from "./doc-format";
import type { Fact } from "./doc-format";
import type { HistoryRow, List, Step, Todo } from "./list";

const FACT = /^[-*] \*\*(?<name>.+?)\*\*: (?<value>.*)$/u;
const STEP = /^\s*[-*] \[(?<box>[ xX])\] (?<id>T-\S+) (?<rest>.*)$/u;

/** The lines that stand as `- **Name**: value`, by name. */
const namedLines = (markdown: string) =>
  new Map(
    [...markdown.matchAll(new RegExp(FACT, "gmu"))].map((match) => [
      group(match, "name"),
      group(match, "value"),
    ]),
  );

/** What stands before the next section, or all of it when none follows. */
const beforeSection = (markdown: string) => markdown.replace(/\n## .*$/su, "");

const SECTIONS = ["To-dos", "History"];

/** Nobody reads another section, so what stands in it would get lost. */
function checkSections(markdown: string) {
  const names = [...markdown.matchAll(/^## (?<name>.*)$/gmu)].map((match) => group(match, "name"));
  const extra = names.find(
    (name, index) => !SECTIONS.includes(name) || names.indexOf(name) < index,
  );
  if (extra) {
    throw new Error(`the doc has a section too many: ${extra}. It has ${SECTIONS.join(", ")}`);
  }
}

function section(markdown: string, heading: string) {
  const [, after] = `\n${markdown}`.split(`\n## ${heading}\n`);
  if (after === undefined) {
    throw new Error(`the doc has no ${heading} section`);
  }
  return beforeSection(after);
}

function readStep(match: RegExpMatchArray): Step {
  const rest = group(match, "rest");
  return {
    id: group(match, "id"),
    text: words(rest.replace(STEP_BLOCKERS, "")),
    done: group(match, "box") !== " ",
    blockedBy: ids(rest.match(STEP_BLOCKERS)?.groups?.blockers),
  };
}

function readFact(id: string, fact: Fact, value: string) {
  try {
    return fact.read(value);
  } catch (error) {
    throw new Error(`${id} has ${(error as Error).message}`, { cause: error });
  }
}

/** The ID and the title. Without an ID, the whole heading is the title. */
function readHeading(heading: string) {
  const { id = "", title = heading } = heading.match(/^(?<id>\S+): (?<title>.*)$/u)?.groups ?? {};
  return { id, title: words(title) };
}

/** Reads every line of a to-do. One that fits nothing is an error, because skipping it would lose what it says. */
function readTodo(markdown: string): Todo {
  const [heading = "", ...lines] = markdown.split("\n");
  const { id, title } = readHeading(heading);
  const todo: Todo = {
    id,
    title,
    category: "",
    priority: "" as Todo["priority"],
    due: "",
    tags: [],
    blockedBy: [],
    externalBlockers: [],
    links: [],
    details: "",
    steps: [],
    done: false,
    started: false,
    suggestion: "",
  };
  const seen = new Set<string>();
  const details: string[] = [];
  const own: Step[] = [];
  for (const line of lines.filter((each) => each.trim())) {
    const stepMatch = line.match(STEP);
    const quoted = line.match(QUOTE);
    const { name, value = "" } = line.match(FACT)?.groups ?? {};
    const fact = FACTS.find((each) => each.name === name);
    if (stepMatch) {
      const step = readStep(stepMatch);
      (step.id === id ? own : todo.steps).push(step);
    } else if (quoted) {
      details.push(group(quoted, "text"));
    } else if (!fact) {
      throw new Error(
        `${id || heading} has a line that is not a fact, a detail or a step: ${line}`,
      );
    } else if (seen.has(fact.name) && fact.name !== "External blocker") {
      throw new Error(`${id} has ${fact.name} twice`);
    } else {
      // Each external blocker has a line of its own, so they add up.
      const { externalBlockers = [], ...others } = readFact(id, fact, value);
      todo.externalBlockers.push(...externalBlockers);
      Object.assign(todo, others);
    }
    if (fact) {
      seen.add(fact.name);
    }
  }
  // Without this line nobody could check the to-do off, and beside steps it could say something else than they do.
  if (
    own.length !== (todo.steps.length ? 0 : 1) ||
    own.some(({ text, blockedBy }) => text !== OWN_CHECKBOX || blockedBy.length)
  ) {
    throw new Error(
      `${id || heading} needs steps, or else the one line "- [ ] ${id} ${OWN_CHECKBOX}"`,
    );
  }
  return { ...todo, done: own.some(({ done }) => done), details: unquote(details) };
}

function readHistoryRow(line: string): HistoryRow {
  const cells = line.split(/(?<!\\)\|/u);
  if (cells.length !== 5) {
    throw new Error(`History has a line that is not a row: ${line}`);
  }
  const [, date, id, change] = cells;
  return { date: words(date), id: words(id), change: words(change) };
}

function readHistory(markdown: string): HistoryRow[] {
  const lines = markdown.split("\n").filter((line) => line.trim());
  const head = lines.findIndex((line) =>
    /^\|\s*Date\s*\|\s*ID\s*\|\s*Change\s*\|$/u.test(line.trim()),
  );
  if (head === -1) {
    throw new Error("History has no table with Date, ID and Change");
  }
  const stray = lines.slice(0, head).find((line) => !line.startsWith("One row for each change"));
  if (stray) {
    throw new Error(`History has a line before its table: ${stray}`);
  }
  // The line under the head is the table's rule.
  return lines.slice(head + 2).map(readHistoryRow);
}

function readTodos(markdown: string): Todo[] {
  const [before = "", ...todos] = markdown.split(/^### /mu);
  if (before.trim()) {
    throw new Error(`To-dos has a line before its first to-do: ${before.trim().split("\n")[0]}`);
  }
  return todos.map(readTodo);
}

/** Without its categories or tags a list would read as one that has none. */
function fromTop(top: Map<string, string>, name: string) {
  const value = top.get(name);
  if (value === undefined) {
    throw new Error(`the top of the doc has no ${name} line`);
  }
  return words(value);
}

/**
 * Reads a list out of its doc, as Claude Docs exports it in markdown. The doc
 * does not hold its own address, so `docUrl` is blank.
 */
export function readDoc(markdown: string): List {
  const top = namedLines(beforeSection(markdown));
  const list: List = {
    title: words(markdown.match(/^# (?<title>.*)$/mu)?.groups?.title),
    timeZone: words(top.get("Time zone")),
    docUrl: "",
    pageUrl: links(top.get("Page"))[0]?.url ?? "",
    syncTaskId: top.get("Sync task")?.match(/trig_\w+/u)?.[0] ?? "",
    categories: ids(fromTop(top, "Categories")),
    tags: fromTop(top, "Tags").match(/#\S+/gu) ?? [],
    todos: readTodos(section(markdown, "To-dos")),
    history: readHistory(section(markdown, "History")),
  };
  checkSections(markdown);
  return list;
}
