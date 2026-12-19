import { HISTORY_COLUMNS, TODO_COLUMNS } from "./doc-tables";
import type { Link, List, Priority, Status, Step, Todo } from "./list";

const LINK = /\[((?:\\.|[^\]\\])*)\]\(([^)\s]+)\)/g;

/** Takes markdown's escapes out, which gives the person's own words back. */
const words = (markdown: string) =>
  markdown
    .replace(/<br\s*\/?>/g, "\n")
    .replace(/\\([!-/:-@[-`{-~])/g, "$1")
    .trim();

const ids = (text: string) => text.split(",").map((id) => id.trim()).filter(Boolean);

const links = (cell: string): Link[] => [...cell.matchAll(LINK)].map(([, text = "", url = ""]) => ({ text: words(text), url }));

function section(markdown: string, heading: string) {
  const [, after] = `\n${markdown}`.split(`\n## ${heading}\n`);
  if (after === undefined) throw new Error(`the doc has no ${heading} section`);
  return after.split("\n## ")[0]!;
}

/** The cells of a table's rows, still as markdown. */
function tableRows(markdown: string, heading: string, columns: string[]) {
  const rows = section(markdown, heading)
    .split("\n")
    .filter((line) => line.startsWith("|"))
    .map((line) => line.split(/(?<!\\)\|/).slice(1, -1).map((cell) => cell.trim()));
  if (rows[0]?.join() !== columns.join()) {
    throw new Error(`the ${heading} table does not have the ${columns.length} columns`);
  }
  return rows.slice(2);
}

/** What a format rule or a line at the top says after its bold name. */
const fact = (markdown: string, name: string) => markdown.match(new RegExp(`^[-*] \\*\\*${name}\\*\\*: (.*)$`, "m"))?.[1] ?? "";

/** Every step in Details, under its to-do's ID. */
function readSteps(markdown: string) {
  const steps = new Map<string, Step[]>();
  for (const line of section(markdown, "Details").split("\n")) {
    const [, box, id, rest] = line.match(/^\s*[-*] \[([ xX])\] (T-\d+\.\d+) (.*)$/) ?? [];
    if (!box || !id || rest === undefined) continue;
    const [, text = rest, blockers = ""] = rest.match(/^(.*?)\s*\(blocked by ([^)]*)\)$/) ?? [];
    const todo = id.split(".")[0]!;
    steps.set(todo, [...(steps.get(todo) ?? []), { id, text: words(text), done: box !== " ", blockedBy: ids(blockers) }]);
  }
  return steps;
}

function readTodo(cells: string[], steps: Step[]): Todo {
  const [id, task, category, tags, priority, status, due, nextStep, linkCell, , notes, blockedBy] = cells as [
    string, string, string, string, string, string, string, string, string, string, string, string,
  ];
  return {
    id,
    task: words(task),
    category: words(category),
    tags: words(tags).split(/\s+/).filter(Boolean),
    // A wrong value stays as it is, so that the checker can name it.
    priority: priority as Priority,
    status: status as Status,
    due,
    nextStep: words(nextStep),
    links: links(linkCell),
    notes: words(notes),
    blockedBy: ids(blockedBy),
    steps,
  };
}

/**
 * Reads a list out of its doc, as Claude Docs exports it in markdown. The doc
 * does not hold its own address, so `docUrl` is blank.
 */
export function readDoc(markdown: string): List {
  const steps = readSteps(markdown);
  return {
    title: words(markdown.match(/^# (.*)$/m)?.[1] ?? ""),
    timeZone: words(fact(markdown, "Time zone")),
    docUrl: "",
    pageUrl: links(fact(markdown, "Page"))[0]?.url ?? "",
    syncTaskId: fact(markdown, "Sync task").match(/trig_\w+/)?.[0] ?? "",
    categories: words(fact(markdown, "Category").match(/exactly one of (.*?)\.(?:\s|$)/)?.[1] ?? "").split(/,\s*/).filter(Boolean),
    tags: words(fact(markdown, "Tags")).match(/#[\w-]+/g) ?? [],
    todos: tableRows(markdown, "To-dos", TODO_COLUMNS).map((cells) => readTodo(cells, steps.get(cells[0]!) ?? [])),
    history: tableRows(markdown, "History", HISTORY_COLUMNS).map(([date = "", id = "", change = ""]) => ({ date, id, change: words(change) })),
  };
}
