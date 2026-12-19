/** How the doc writes a list's parts, and how it reads them back. `references/list-format.md` describes the same format in words. */
import type { Link, Priority, Todo } from "./list";

/** Keeps a person's words as words: nothing in them can turn into formatting or a new cell. */
export const plain = (text: string) =>
  text
    .replaceAll(/[\\`*_[\]<>|~]/gu, "\\$&")
    .replaceAll(/\s+/gu, " ")
    .trim();

/** A named group of a match. Only for a group that every match of its pattern has. */
export function group(match: RegExpMatchArray, name: string): string {
  const text = match.groups?.[name];
  if (text === undefined) {
    throw new Error(`The pattern has no group ${name}`);
  }
  return text;
}

/** Takes markdown's escapes out, which gives the person's own words back. */
export const words = (markdown = "") =>
  markdown.replaceAll(/\\(?<mark>[!-/:-@[-`{-~])/gu, "$<mark>").trim();

/** Brackets in an address would end the markdown link early. */
const address = (url: string) => url.replaceAll("(", "%28").replaceAll(")", "%29");

export const link = ({ text, url }: Link) => `[${plain(text)}](${address(url)})`;

const LINK = /\[(?<text>(?:\\.|[^\]\\])*)\]\((?<url>[^)\s]+)\)/gu;

export const links = (markdown = ""): Link[] =>
  [...markdown.matchAll(LINK)].map((match) => ({
    text: words(group(match, "text")),
    url: group(match, "url"),
  }));

/** The links of a Links fact, which holds nothing else. */
function onlyLinks(markdown: string): Link[] {
  const rest = markdown.replace(LINK, " ").trim();
  if (rest) {
    throw new Error(`Links with something that is not a markdown link: ${rest}`);
  }
  return links(markdown);
}

/** An external blocker is a link, or only its name when there is no page for it. */
const external = ({ text, url }: Link) => (url ? link({ text, url }) : plain(text));

function readExternal(markdown: string): Link {
  const [found] = links(markdown);
  if (!found) {
    return { text: words(markdown), url: "" };
  }
  if (markdown.replace(LINK, "").trim()) {
    throw new Error(`an External blocker with something beside its link: ${markdown}`);
  }
  return found;
}

function readYes(markdown: string) {
  if (words(markdown) !== "yes") {
    throw new Error(`Started with something else than yes: ${markdown}`);
  }
  return true;
}

export const ids = (text = "") =>
  text
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);

/**
 * Details are markdown, so they stay as they are, as a quote under the facts. The
 * quote keeps a line of them from passing for a step, a fact or a heading, and a
 * bare < could start one of the doc's own blocks.
 */
export const quote = (markdown: string) =>
  markdown
    .trim()
    .split(/\r?\n/u)
    .map((line) => `> ${line.replaceAll(/(?<!\\)</gu, "\\<")}`.trimEnd())
    .join("\n");

export const QUOTE = /^> ?(?<text>.*)$/u;

/** Gives the details back from the lines of their quote, without the marks. */
export const unquote = (lines: string[]) => lines.join("\n").replaceAll("\\<", "<").trim();

/** What the checkbox of a to-do without steps says, after its ID. */
export const OWN_CHECKBOX = "Done";

/** What a step's line ends in when the step has blockers of its own. */
export const STEP_BLOCKERS = /\s*\(blocked by (?<blockers>[^)]*)\)$/u;

export type Fact = {
  name: string;
  /** One line for each value. A blank one has no line. */
  write: (todo: Todo) => string | string[];
  /** A wrong value stays as it is, so that the checker can name it. Words that would get lost are an error. */
  read: (value: string) => Partial<Todo>;
};

/** The facts of a to-do, in the order the doc holds them. */
export const FACTS: Fact[] = [
  {
    name: "Category",
    write: (todo) => plain(todo.category),
    read: (value) => ({ category: words(value) }),
  },
  {
    name: "Priority",
    write: (todo) => todo.priority,
    read: (value) => ({ priority: words(value) as Priority }),
  },
  { name: "Due", write: (todo) => todo.due, read: (value) => ({ due: words(value) }) },
  {
    name: "Tags",
    write: (todo) => todo.tags.map(plain).join(" "),
    read: (value) => ({ tags: words(value).split(/\s+/u) }),
  },
  {
    name: "Blocked by",
    write: (todo) => todo.blockedBy.join(", "),
    read: (value) => ({ blockedBy: ids(value) }),
  },
  {
    name: "External blocker",
    write: (todo) => todo.externalBlockers.map(external),
    read: (value) => ({ externalBlockers: [readExternal(value)] }),
  },
  {
    name: "Links",
    write: (todo) => todo.links.map(link).join(" "),
    read: (value) => ({ links: onlyLinks(value) }),
  },
  {
    name: "Started",
    write: (todo) => (todo.started ? "yes" : ""),
    read: (value) => ({ started: readYes(value) }),
  },
  {
    name: "Suggestion",
    write: (todo) => plain(todo.suggestion),
    read: (value) => ({ suggestion: words(value) }),
  },
];
