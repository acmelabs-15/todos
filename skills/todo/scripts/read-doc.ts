import type { HistoryRow, Link, List, Priority, Step, Todo } from "./list";

/** Takes markdown's escapes out, which gives the person's own words back. */
const words = (markdown = "") => markdown.replace(/\\([!-/:-@[-`{-~])/g, "$1").trim();

const ids = (text = "") => text.split(",").map((id) => id.trim()).filter(Boolean);

const links = (markdown = ""): Link[] =>
  [...markdown.matchAll(/\[((?:\\.|[^\]\\])*)\]\(([^)\s]+)\)/g)].map(([, text, url]) => ({ text: words(text), url: url! }));

/** The facts that stand as `- **Name**: value` lines, by name. */
const factsIn = (markdown: string) =>
  new Map([...markdown.matchAll(/^[-*] \*\*(.+?)\*\*: (.*)$/gm)].map(([, name, value]) => [name!, value!]));

function section(markdown: string, heading: string) {
  const [, after] = `\n${markdown}`.split(`\n## ${heading}\n`);
  if (after === undefined) throw new Error(`the doc has no ${heading} section`);
  return after.split("\n## ")[0]!;
}

function readStep([, box, id, rest]: RegExpMatchArray): Step {
  const [, text = rest, blockers] = rest!.match(/^(.*?)\s*\(blocked by ([^)]*)\)$/) ?? [];
  return { id: id!, text: words(text), done: box !== " ", blockedBy: ids(blockers) };
}

function readTodo(markdown: string): Todo {
  const [, id = "", title] = markdown.match(/^(\S+): (.*)$/m) ?? [];
  const facts = factsIn(markdown);
  return {
    id,
    title: words(title),
    category: words(facts.get("Category")),
    // A wrong value stays as it is, so that the checker can name it.
    priority: words(facts.get("Priority")) as Priority,
    due: words(facts.get("Due")),
    tags: words(facts.get("Tags")).split(/\s+/).filter(Boolean),
    waitingOn: words(facts.get("Waiting on")),
    blockedBy: ids(facts.get("Blocked by")),
    links: links(facts.get("Links")),
    notes: words(facts.get("Notes")),
    steps: [...markdown.matchAll(/^\s*[-*] \[([ xX])\] (\S+) (.*)$/gm)].map(readStep),
  };
}

const readHistoryRow = (line: string): HistoryRow => {
  const [, date, id, change] = line.split(/(?<!\\)\|/);
  return { date: words(date), id: words(id), change: words(change) };
};

/**
 * Reads a list out of its doc, as Claude Docs exports it in markdown. The doc
 * does not hold its own address, so `docUrl` is blank.
 */
export function readDoc(markdown: string): List {
  const top = factsIn(markdown.split("\n## ")[0]!);
  const format = factsIn(section(markdown, "Format"));
  return {
    title: words(markdown.match(/^# (.*)$/m)?.[1]),
    timeZone: words(top.get("Time zone")),
    docUrl: "",
    pageUrl: links(top.get("Page"))[0]?.url ?? "",
    syncTaskId: top.get("Sync task")?.match(/trig_\w+/)?.[0] ?? "",
    categories: words(format.get("Category")?.match(/^one of (.*)\.$/)?.[1]).split(/,\s*/).filter(Boolean),
    tags: words(format.get("Tags")?.match(/^any of (.*)\.$/)?.[1]).match(/#\S+/g) ?? [],
    todos: section(markdown, "To-dos").split(/^### /m).slice(1).map(readTodo),
    history: section(markdown, "History").split("\n").filter((line) => line.startsWith("|")).slice(2).map(readHistoryRow),
  };
}
