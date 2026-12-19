/** Details in the markup that Jira writes and reads, such as `*bold*` and `[words|address]`. */
import type { BlockNode, InlineNode, TableCellNode } from "@tanstack/markdown";
import { parseMarkdown } from "@tanstack/markdown/parser";

/** A character that would start some markup of Jira's is only itself again behind a backslash. */
const plain = (text: string) => text.replaceAll(/[{[|]|(?<!\w)[*_+^~-](?=\w)/gu, "\\$&");

const jiraLink = (text: string, url: string) => `[${text}|${url}]`;

function inline(nodes: InlineNode[]): string {
  return nodes
    .map((node) => {
      switch (node.type) {
        case "strong": {
          return `*${inline(node.children)}*`;
        }
        case "emphasis": {
          return `_${inline(node.children)}_`;
        }
        case "strike": {
          return `-${inline(node.children)}-`;
        }
        case "link": {
          return jiraLink(inline(node.children), node.href);
        }
        case "image": {
          return jiraLink(plain(node.alt || node.src), node.src);
        }
        case "inlineCode": {
          return `{{${node.value}}}`;
        }
        case "footnoteReference": {
          return `(${node.number})`;
        }
        case "break": {
          return "\n";
        }
        default: {
          return plain(node.value);
        }
      }
    })
    .join("");
}

const row = (cells: TableCellNode[], mark: string) =>
  `${mark}${cells.map(({ children }) => inline(children) || " ").join(mark)}${mark}`;

const checkbox = (checked: boolean | undefined) =>
  checked === undefined ? "" : `${plain(checked ? "[x]" : "[ ]")} `;

/** `outer` has the marks of the lists around it. Every level has one more: `*` for a point and `#` for a number. */
function block(node: BlockNode, outer = ""): string {
  const inside = (nodes: BlockNode[]) => nodes.map((each) => block(each)).join("\n\n");
  switch (node.type) {
    case "heading": {
      return `h${node.depth}. ${inline(node.children)}`;
    }
    case "paragraph": {
      return inline(node.children);
    }
    case "list": {
      const marks = outer + (node.ordered ? "#" : "*");
      return node.items
        .map(
          ({ checked, children }) =>
            `${marks} ${checkbox(checked)}${children.map((child) => block(child, marks)).join("\n")}`,
        )
        .join("\n");
    }
    case "code": {
      return `{code}\n${node.value}\n{code}`;
    }
    case "table": {
      return [row(node.header, "||"), ...node.rows.map((cells) => row(cells, "|"))].join("\n");
    }
    case "thematicBreak": {
      return "----";
    }
    case "html": {
      return plain(node.value);
    }
    case "footnotes": {
      return node.items.map((item) => `(${item.number}) ${inside(item.children)}`).join("\n");
    }
    case "blockquote": {
      return `{quote}\n${inside(node.children)}\n{quote}`;
    }
    default: {
      return inside(node.children);
    }
  }
}

/** Markdown as Jira's markup. */
export const jiraText = (markdown: string) =>
  parseMarkdown(markdown)
    .children.map((node) => block(node))
    .join("\n\n");

/** Pages as a list of links under a bold word, such as Links. */
export const jiraLinks = (heading: string, links: { text: string; url: string }[]) =>
  links.length
    ? `*${heading}*\n\n${links.map(({ text, url }) => `* ${jiraLink(plain(text), url)}`).join("\n")}`
    : "";
