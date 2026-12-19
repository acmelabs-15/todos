/*!
 * @tanstack/markdown 0.0.13, made by `bun run vendor`. Don't edit it.
 *
 * Its package names the license without the text. This is the text of @tanstack/virtual-core, by the same authors.
 *
 * MIT License
 *
 * Copyright (c) 2021-present Tanner Linsley
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
/* The code below has the SHA-256 517f94a510d5d8857d22b83e1fb5241a31afe90fd71d1ad8ed96f704a1a61dd5. */
function normalizeInput(value) {
  return value.replace(/^\uFEFF/, "").replace(/\r\n?/g, `
`);
}
function isBlank(value) {
  return /^\s*$/.test(value);
}
function stripIndent(value, size) {
  let index = 0;
  while (index < value.length && index < size && value[index] === " ")
    index++;
  return value.slice(index);
}
function plainText(nodes) {
  let value = "";
  for (const node of nodes) {
    if (node.type === "text" || node.type === "inlineCode")
      value += node.value;
    else if ("children" in node)
      value += plainText(node.children);
    else if (node.type === "image")
      value += node.alt;
  }
  return value;
}
function createSlugger() {
  const seen = new Map;
  return (value) => {
    const base = value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/&[a-z0-9#]+;/gi, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "section";
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}-${count + 1}`;
  };
}
function sanitizeUrl(value) {
  const trimmed = value.trim().replace(/[\u0000-\u001F\u007F\s]+/g, "");
  if (!trimmed)
    return "";
  if (/^(#|\/|\.\/|\.\.\/)/.test(trimmed))
    return trimmed;
  if (/^(https?:|mailto:|tel:)/i.test(trimmed))
    return trimmed;
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed))
    return "";
  return trimmed;
}
function normalizeReferenceLabel(value) {
  return value.trim().toLowerCase();
}
function footnoteId(label) {
  return normalizeReferenceLabel(label).replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "");
}

function parseInline(value, options = {}) {
  const nodes = parseInlineRaw(value, options);
  let result = mergeText(nodes);
  for (const extension of options.extensions ?? []) {
    result = extension.transformInline?.(result, { options }) ?? result;
  }
  return result;
}
var maxInlineDepth = 32;
var scansPerCharacter = 16;
function parseInlineRaw(value, options, budget = { scans: Math.max(value.length * scansPerCharacter, 1024), depth: 0 }) {
  if (budget.depth >= maxInlineDepth)
    return value ? [{ type: "text", value }] : [];
  budget.depth++;
  const nodes = [];
  let index = 0;
  let text = "";
  const pushText = () => {
    if (text) {
      nodes.push({ type: "text", value: text });
      text = "";
    }
  };
  while (index < value.length) {
    const char = value[index];
    const next = value[index + 1];
    if (char === "\\") {
      if (next === `
`) {
        pushText();
        nodes.push({ type: "break" });
        index += 2;
        continue;
      }
      if (next && /[\\`*_[\]{}()#+\-.!|~<>]/.test(next)) {
        text += next;
        index += 2;
        continue;
      }
    }
    if (char === "`") {
      const tickCount = countRun(value, index, "`");
      const close = findClosingRun(value, index + tickCount, "`", tickCount, budget);
      if (close !== -1) {
        pushText();
        nodes.push({
          type: "inlineCode",
          value: value.slice(index + tickCount, close).replace(/\s+/g, " ").trim()
        });
        index = close + tickCount;
        continue;
      }
      text += value.slice(index, index + tickCount);
      index += tickCount;
      continue;
    }
    if (char === "!" && next === "[") {
      const parsed = parseLinkish(value, index + 1, options, budget);
      if (parsed) {
        pushText();
        nodes.push({
          type: "image",
          src: sanitizeUrl(parsed.href),
          alt: textFromMarkdown(parsed.label, budget),
          ...parsed.title ? { title: parsed.title } : {}
        });
        index = parsed.end;
        continue;
      }
    }
    if (char === "[") {
      const footnote = parseFootnoteReference(value, index, options, budget);
      if (footnote) {
        pushText();
        nodes.push(footnote.node);
        index = footnote.end;
        continue;
      }
      const parsed = parseLinkish(value, index, options, budget);
      if (parsed) {
        const href = sanitizeUrl(parsed.href);
        pushText();
        if (href) {
          nodes.push({
            type: "link",
            href,
            ...parsed.title ? { title: parsed.title } : {},
            children: parseInlineRaw(parsed.label, options, budget)
          });
        } else {
          nodes.push(...parseInlineRaw(parsed.label, options, budget));
        }
        index = parsed.end;
        continue;
      }
    }
    if (char === "*" && next === "*" && value[index + 2] === "*") {
      const close = findDelimiter(value, index + 3, "***", budget);
      if (close !== -1) {
        pushText();
        nodes.push({
          type: "emphasis",
          children: parseInlineRaw(value.slice(index + 1, close + 2), options, budget)
        });
        index = close + 3;
        continue;
      }
    }
    if (char === "*" && next === "*" || char === "_" && next === "_") {
      const close = char === "_" && !canUseUnderscore(value, index, 2, true) ? -1 : findDelimiter(value, index + 2, char + char, budget);
      if (close !== -1) {
        pushText();
        nodes.push({
          type: "strong",
          children: parseInlineRaw(value.slice(index + 2, close), options, budget)
        });
        index = close + 2;
        continue;
      }
      text += char + next;
      index += 2;
      continue;
    }
    if (char === "~" && next === "~" && value[index + 2] === "~") {
      const run = countRun(value, index, "~");
      text += value.slice(index, index + run);
      index += run;
      continue;
    }
    if (char === "~" && next === "~") {
      const close = findDelimiter(value, index + 2, "~~", budget);
      if (close !== -1) {
        pushText();
        nodes.push({
          type: "strike",
          children: parseInlineRaw(value.slice(index + 2, close), options, budget)
        });
        index = close + 2;
        continue;
      }
      text += "~~";
      index += 2;
      continue;
    }
    if (char === "~") {
      const close = findSingleTildeDelimiter(value, index + 1, budget);
      if (close !== -1) {
        pushText();
        nodes.push({
          type: "strike",
          children: parseInlineRaw(value.slice(index + 1, close), options, budget)
        });
        index = close + 1;
        continue;
      }
    }
    if (char === "*" || char === "_") {
      const close = char === "_" && !canUseUnderscore(value, index, 1, true) ? -1 : findDelimiter(value, index + 1, char, budget);
      if (close !== -1) {
        pushText();
        nodes.push({
          type: "emphasis",
          children: parseInlineRaw(value.slice(index + 1, close), options, budget)
        });
        index = close + 1;
        continue;
      }
    }
    if (char === "<" && options.allowHtml) {
      const close = findCharacter(value, index + 1, ">", budget);
      if (close !== -1 && isInlineHtml(value.slice(index, close + 1))) {
        pushText();
        nodes.push({ type: "inlineHtml", value: value.slice(index, close + 1) });
        index = close + 1;
        continue;
      }
    }
    text += char;
    index++;
  }
  pushText();
  budget.depth--;
  return nodes;
}
function parseFootnoteReference(value, open, options, budget) {
  if (value[open + 1] !== "^")
    return;
  const close = findCharacter(value, open + 2, "]", budget);
  if (close === -1)
    return;
  const label = value.slice(open + 2, close);
  const key = normalizeReferenceLabel(label);
  const definition = options.footnotes?.[key];
  if (!definition || !options.footnoteOrder)
    return;
  let orderIndex = options.footnoteOrder.indexOf(key);
  if (orderIndex === -1) {
    options.footnoteOrder.push(key);
    orderIndex = options.footnoteOrder.length - 1;
  }
  const referenceIndex = (options.footnoteCounts?.[key] ?? 0) + 1;
  if (options.footnoteCounts)
    options.footnoteCounts[key] = referenceIndex;
  return {
    node: {
      type: "footnoteReference",
      id: definition.id ?? (footnoteId(definition.label) || "footnote"),
      number: orderIndex + 1,
      ...referenceIndex > 1 ? { referenceIndex } : {}
    },
    end: close + 1
  };
}
function parseLinkish(value, open, options, budget) {
  const closeBracket = findBalanced(value, open, "[", "]", budget);
  if (closeBracket === -1)
    return;
  const label = value.slice(open + 1, closeBracket);
  if (value[closeBracket + 1] === "(") {
    const closeParen = findBalanced(value, closeBracket + 1, "(", ")", budget);
    if (closeParen === -1)
      return;
    const destination = value.slice(closeBracket + 2, closeParen).trim();
    const parsed = parseDestination(destination);
    if (!parsed)
      return;
    return {
      label,
      href: parsed.href,
      ...parsed.title ? { title: parsed.title } : {},
      end: closeParen + 1
    };
  }
  if (value[closeBracket + 1] === "[") {
    const closeReference = findBalanced(value, closeBracket + 1, "[", "]", budget);
    if (closeReference === -1)
      return;
    const referenceLabel = value.slice(closeBracket + 2, closeReference);
    const definition = options.references?.[normalizeReferenceLabel(referenceLabel || label)];
    if (!definition)
      return;
    return {
      label,
      href: definition.href,
      ...definition.title ? { title: definition.title } : {},
      end: closeReference + 1
    };
  }
  const definition = options.references?.[normalizeReferenceLabel(label)];
  if (definition) {
    return {
      label,
      href: definition.href,
      ...definition.title ? { title: definition.title } : {},
      end: closeBracket + 1
    };
  }
  return;
}
function isInlineHtml(value) {
  if (/^<!--(?:[\s\S]*--|-?)>$/.test(value))
    return true;
  if (/^<\?[\s\S]*\?>$/.test(value) || /^<![A-Z][\s\S]*>$/.test(value) || /^<!\[CDATA\[[\s\S]*\]\]>$/.test(value))
    return true;
  if (/^<\/[A-Za-z][\w:-]*\s*>$/.test(value))
    return true;
  return /^<[A-Za-z][\w:-]*(?:\s+[A-Za-z_:][\w:.-]*(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*\s*\/?>$/.test(value);
}
function parseDestination(value) {
  const match = value.match(/^(\S+)(?:\s+["']([^"']*)["'])?$/);
  if (!match)
    return { href: value };
  return {
    href: match[1].replace(/^<|>$/g, ""),
    ...match[2] ? { title: match[2] } : {}
  };
}
function findBalanced(value, openIndex, open, close, budget) {
  let depth = 0;
  for (let index = openIndex;index < value.length; index++) {
    if (!takeScan(budget))
      return -1;
    if (value[index - 1] === "\\")
      continue;
    if (value[index] === open)
      depth++;
    if (value[index] === close) {
      depth--;
      if (depth === 0)
        return index;
    }
  }
  return -1;
}
function countRun(value, index, char, budget) {
  let count = 0;
  while (value[index + count] === char) {
    if (budget && !takeScan(budget))
      break;
    count++;
  }
  return count;
}
function findClosingRun(value, start, char, count, budget) {
  for (let index = start;index < value.length; index++) {
    if (!takeScan(budget))
      return -1;
    if (value[index] !== char)
      continue;
    if (countRun(value, index, char, budget) >= count)
      return index;
  }
  return -1;
}
function findDelimiter(value, start, delimiter, budget) {
  for (let index = start;index < value.length; index++) {
    if (!takeScan(budget))
      return -1;
    if (value[index - 1] === "\\")
      continue;
    if (!value.startsWith(delimiter, index))
      continue;
    if (value[index + 1] === delimiter) {
      const close = findDelimiter(value, index + 2, delimiter + delimiter, budget);
      if (close > index + 2) {
        index = close + 1;
        continue;
      }
    }
    if (delimiter === "~~" && (value[index - 1] === "~" || value[index + 2] === "~"))
      continue;
    if (delimiter[0] === "_" && !canUseUnderscore(value, index, delimiter.length, false))
      continue;
    return index;
  }
  return -1;
}
function findSingleTildeDelimiter(value, start, budget) {
  if (isWhitespace(value[start] ?? "") || /\d/.test(value[start] ?? ""))
    return -1;
  for (let index = start;index < value.length; index++) {
    if (!takeScan(budget))
      return -1;
    if (value[index - 1] === "\\")
      continue;
    if (value[index] !== "~")
      continue;
    if (value[index - 1] === "~")
      continue;
    if (value[index + 1] === "~")
      continue;
    if (isWhitespace(value[index - 1] ?? ""))
      return -1;
    return index;
  }
  return -1;
}
function findCharacter(value, start, character, budget) {
  for (let index = start;index < value.length; index++) {
    if (!takeScan(budget))
      return -1;
    if (value[index] === character)
      return index;
  }
  return -1;
}
function takeScan(budget) {
  if (budget.scans <= 0)
    return false;
  budget.scans--;
  return true;
}
function canUseUnderscore(value, index, size, opening) {
  const before = value[index - 1];
  const after = value[index + size];
  const leftFlanking = !isDelimiterWhitespace(after) && (!isPunctuation(after) || isDelimiterWhitespace(before) || isPunctuation(before));
  const rightFlanking = !isDelimiterWhitespace(before) && (!isPunctuation(before) || isDelimiterWhitespace(after) || isPunctuation(after));
  return opening ? leftFlanking && (!rightFlanking || isPunctuation(before)) : rightFlanking && (!leftFlanking || isPunctuation(after));
}
function isDelimiterWhitespace(value) {
  return value === undefined || /\s/.test(value);
}
function isPunctuation(value) {
  return value !== undefined && /[^\p{L}\p{N}\s]/u.test(value);
}
function isWhitespace(value) {
  return /\s/.test(value);
}
function textFromMarkdown(value, budget) {
  return parseInlineRaw(value, {}, budget).map((node) => node.type === "text" || node.type === "inlineCode" ? node.value : "").join("");
}
function mergeText(nodes) {
  const result = [];
  for (const node of nodes) {
    const previous = result.at(-1);
    if (previous?.type === "text" && node.type === "text") {
      previous.value += node.value;
    } else {
      result.push(node);
    }
  }
  return result;
}

var maxBlockDepth = 64;
function parseMarkdown(markdown, options = {}) {
  const normalized = normalizeInput(markdown);
  const frontmatterEnabled = options.frontmatter !== false;
  let lines = normalized.split(`
`);
  let frontmatter;
  if (frontmatterEnabled && lines[0] === "---") {
    const end = lines.findIndex((line, index) => index > 0 && line === "---");
    if (end > 0) {
      frontmatter = lines.slice(1, end).join(`
`);
      lines = lines.slice(end + 1);
    }
  }
  const definitions = extractDefinitions(lines);
  lines = definitions.lines;
  const footnoteOrder = [];
  const footnoteCounts = Object.create(null);
  const hasReferences = Object.keys(definitions.references).length > 0;
  const hasFootnotes = Object.keys(definitions.footnotes).length > 0;
  const parseOptions = hasReferences || hasFootnotes ? {
    ...options,
    ...hasReferences ? { references: definitions.references } : {},
    ...hasFootnotes ? { footnotes: definitions.footnotes, footnoteOrder, footnoteCounts } : {}
  } : options;
  const parser = new BlockParser(lines, parseOptions, createSlugger());
  const children = parser.parse();
  if (hasFootnotes && footnoteOrder.length > 0) {
    children.push(createFootnotesBlock(definitions.footnotes, footnoteOrder, parseOptions));
  }
  let document = frontmatter === undefined ? { type: "root", children } : { type: "root", frontmatter, children };
  for (const extension of parseOptions.extensions ?? []) {
    document = extension.transformDocument?.(document, { options: parseOptions }) ?? document;
  }
  return document;
}

class BlockParser {
  lines;
  options;
  slugger;
  budget;
  index = 0;
  constructor(lines, options, slugger, budget = { depth: 0 }) {
    this.lines = lines;
    this.options = options;
    this.slugger = slugger;
    this.budget = budget;
  }
  parse() {
    if (this.budget.depth >= maxBlockDepth) {
      const value = this.lines.slice(this.index).join(`
`);
      this.index = this.lines.length;
      return value ? [{ type: "paragraph", children: parseInline(value, this.options) }] : [];
    }
    this.budget.depth++;
    const nodes = [];
    while (this.index < this.lines.length) {
      if (isBlank(this.current())) {
        this.index++;
        continue;
      }
      const extensionNode = this.parseExtensionBlock();
      if (extensionNode) {
        nodes.push(extensionNode);
        continue;
      }
      const node = this.parseFence() ?? this.parseHeading() ?? this.parseThematicBreak() ?? this.parseBlockquote() ?? this.parseList() ?? this.parseTable() ?? this.parseHtmlBlock() ?? this.parseParagraph();
      nodes.push(node);
    }
    this.budget.depth--;
    return nodes;
  }
  parseExtensionBlock() {
    for (const extension of this.options.extensions ?? []) {
      let consumed = 0;
      const node = extension.parseBlock?.({
        lines: this.lines,
        index: this.index,
        options: this.options,
        parseInline: (value) => parseInline(value, this.options),
        parseBlocks: (value) => new BlockParser(normalizeInput(value).split(`
`), this.options, this.slugger, this.budget).parse(),
        consume: (lines) => {
          consumed = lines;
        }
      });
      if (node) {
        this.index += Math.max(consumed, 1);
        return node;
      }
    }
    return;
  }
  parseFence() {
    const match = this.current().match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (!match)
      return;
    const fence = match[1];
    const marker = fence[0];
    const fenceSize = fence.length;
    const info = match[2].trim();
    const code = [];
    this.index++;
    while (this.index < this.lines.length) {
      const line = this.current();
      const close = line.match(/^ {0,3}(`{3,}|~{3,})\s*$/);
      if (close && close[1][0] === marker && close[1].length >= fenceSize) {
        this.index++;
        break;
      }
      code.push(line);
      this.index++;
    }
    return {
      type: "code",
      value: code.join(`
`),
      ...parseCodeInfo(info)
    };
  }
  parseHeading() {
    const match = this.current().match(/^ {0,3}(#{1,6})(?:[ \t]+(.*)|[ \t]*)$/);
    if (!match)
      return;
    const depth = match[1].length;
    const rawValue = match[2] ?? "";
    const value = (/^#+[ \t]*$/.test(rawValue) ? "" : rawValue.replace(/[ \t]+#+[ \t]*$/, "")).trim();
    const children = parseInline(value, this.options);
    const id = this.createHeadingId(children);
    this.index++;
    return id ? { type: "heading", depth, id, children } : { type: "heading", depth, children };
  }
  parseThematicBreak() {
    if (!/^ {0,3}([-*_])(?:\s*\1){2,}\s*$/.test(this.current()))
      return;
    this.index++;
    return { type: "thematicBreak" };
  }
  parseBlockquote() {
    if (!/^ {0,3}>\s?/.test(this.current()))
      return;
    const quoted = [];
    while (this.index < this.lines.length) {
      const line = this.current();
      if (isBlank(line)) {
        quoted.push("");
        this.index++;
        continue;
      }
      const match = line.match(/^ {0,3}>\s?(.*)$/);
      if (!match)
        break;
      quoted.push(match[1]);
      this.index++;
    }
    return {
      type: "blockquote",
      children: new BlockParser(quoted, this.options, this.slugger, this.budget).parse()
    };
  }
  parseList() {
    const first = listMarker(this.current());
    if (!first)
      return;
    const items = [];
    const ordered = first.ordered;
    const baseIndent = first.indent;
    const start = ordered ? first.number : undefined;
    let loose = false;
    while (this.index < this.lines.length) {
      const marker = listMarker(this.current());
      if (!marker || !sameListType(marker, first) || marker.indent !== baseIndent)
        break;
      let firstLine = marker.content;
      const task = firstLine.match(/^\[([ xX])\]\s+(.*)$/);
      const checked = task ? task[1].toLowerCase() === "x" : undefined;
      if (task)
        firstLine = task[2];
      const itemLines = [firstLine];
      this.index++;
      while (this.index < this.lines.length) {
        const line = this.current();
        const nextMarker = listMarker(line);
        if (nextMarker && nextMarker.indent === baseIndent)
          break;
        if (isBlank(line)) {
          let nextIndex = this.index;
          while (nextIndex < this.lines.length && isBlank(this.lines[nextIndex]))
            nextIndex++;
          const following = this.lines[nextIndex];
          if (following === undefined)
            break;
          const followingMarker = listMarker(following);
          if (followingMarker?.indent === baseIndent) {
            if (!sameListType(followingMarker, first))
              break;
            loose = true;
            this.index = nextIndex;
            break;
          }
          if (leadingSpaces(following) < marker.contentIndent)
            break;
          loose = true;
          itemLines.push("");
          this.index = nextIndex;
          continue;
        }
        if (leadingSpaces(line) >= marker.contentIndent) {
          itemLines.push(stripIndent(line, marker.contentIndent));
          this.index++;
          continue;
        }
        if (isBlockStart(line, this.next()))
          break;
        itemLines.push(line.trimStart());
        this.index++;
      }
      const children = new BlockParser(itemLines, this.options, this.slugger, this.budget).parse();
      const item = { type: "listItem", children };
      if (checked !== undefined)
        item.checked = checked;
      items.push(item);
    }
    return {
      type: "list",
      ordered,
      ...ordered && start !== undefined ? { start } : {},
      ...loose && { loose: true },
      items
    };
  }
  parseTable() {
    const header = this.current();
    const delimiter = this.next();
    if (!delimiter || !looksLikeTableHeader(header, delimiter))
      return;
    const headerCells = splitTableRow(header);
    const align = splitTableRow(delimiter).map(parseAlign);
    const columns = headerCells.length;
    const rows = [];
    this.index += 2;
    while (this.index < this.lines.length) {
      const line = this.current();
      if (isBlank(line) || isBlockStart(line, this.next()))
        break;
      const values = splitTableRow(line);
      rows.push(Array.from({ length: columns }, (_, index) => cell(values[index] ?? "", this.options)));
      this.index++;
    }
    return {
      type: "table",
      align,
      header: headerCells.map((value) => cell(value, this.options)),
      rows
    };
  }
  parseHtmlBlock() {
    if (!this.options.allowHtml || !/^ {0,3}<([A-Za-z][\w:-]*|!--|\/[A-Za-z])/.test(this.current()))
      return;
    const html = [];
    if (/^ {0,3}<!--/.test(this.current())) {
      while (this.index < this.lines.length) {
        const line = this.current();
        html.push(line);
        this.index++;
        if (line.includes("-->"))
          break;
      }
      return { type: "html", value: html.join(`
`) };
    }
    while (this.index < this.lines.length && !isBlank(this.current())) {
      html.push(this.current());
      this.index++;
    }
    return { type: "html", value: html.join(`
`) };
  }
  parseParagraph() {
    const lines = [];
    while (this.index < this.lines.length) {
      const line = this.current();
      if (isBlank(line))
        break;
      if (lines.length > 0 && isBlockStart(line, this.next()))
        break;
      lines.push(line.trim());
      this.index++;
    }
    return {
      type: "paragraph",
      children: parseInline(lines.join(`
`), this.options)
    };
  }
  createHeadingId(children) {
    if (this.options.headingIds === false)
      return;
    const text = plainText(children);
    if (typeof this.options.headingIds === "function")
      return this.options.headingIds(text, this.index);
    return this.slugger(text);
  }
  current() {
    return this.lines[this.index] ?? "";
  }
  next() {
    return this.lines[this.index + 1];
  }
}
function parseCodeInfo(info) {
  if (!info)
    return {};
  const langMatch = info.match(/^([A-Za-z0-9_+.#-]+)/);
  const lang = langMatch?.[1];
  const meta = lang ? info.slice(lang.length).trim() : info;
  const titleMatch = meta.match(/(?:^|\s)(?:title|file)=(?:"([^"]+)"|'([^']+)'|([^\s}]+))/);
  const frameworkMatch = meta.match(/(?:^|\s)framework=(?:"([^"]+)"|'([^']+)'|([^\s}]+))/);
  const rangeMatch = meta.match(/\{([^}]+)\}|(?:^|\s)lines=([^\s]+)/);
  const highlightLines = parseLineRanges(rangeMatch?.[1] ?? rangeMatch?.[2] ?? "");
  const title = titleMatch ? titleMatch[1] ?? titleMatch[2] ?? titleMatch[3] : undefined;
  const framework = frameworkMatch ? frameworkMatch[1] ?? frameworkMatch[2] ?? frameworkMatch[3] : undefined;
  return {
    ...lang ? { lang } : {},
    ...meta ? { meta } : {},
    ...title ? { title, file: title } : {},
    ...framework ? { framework: framework.toLowerCase() } : {},
    ...highlightLines.length ? { highlightLines } : {}
  };
}
function extractDefinitions(lines) {
  const references = Object.create(null);
  const footnotes = Object.create(null);
  const footnoteIds = new Map;
  const remaining = [];
  let fenceMarker;
  let fenceSize = 0;
  let index = 0;
  while (index < lines.length) {
    const line = lines[index];
    const fence = line.match(/^ {0,3}(`{3,}|~{3,})/);
    if (fence) {
      const marker = fence[1][0];
      if (!fenceMarker) {
        fenceMarker = marker;
        fenceSize = fence[1].length;
      } else if (marker === fenceMarker && fence[1].length >= fenceSize) {
        fenceMarker = undefined;
        fenceSize = 0;
      }
      remaining.push(line);
      index++;
      continue;
    }
    if (!fenceMarker) {
      const footnote = line.match(/^ {0,3}\[\^([^\]\n]+)\]:[ \t]*(.*)$/);
      if (footnote) {
        const label = footnote[1];
        const content = [footnote[2] ?? ""];
        index++;
        while (index < lines.length) {
          const continuation = lines[index];
          if (!/^(?: {4,}|\t)/.test(continuation))
            break;
          content.push(continuation.replace(/^(?: {4}|\t)/, ""));
          index++;
        }
        const key = normalizeReferenceLabel(label);
        if (!footnotes[key]) {
          const baseId = footnoteId(label) || "footnote";
          const count = (footnoteIds.get(baseId) ?? 0) + 1;
          footnoteIds.set(baseId, count);
          footnotes[key] = { label, content: content.join(`
`), id: count === 1 ? baseId : `${baseId}-${count}` };
        }
        continue;
      }
      const definition = line.match(/^ {0,3}\[([^\]\n]+)\]:[ \t]*(\S+)(?:[ \t]+(?:"([^"]*)"|'([^']*)'|\(([^)]*)\)))?[ \t]*$/);
      if (definition) {
        const title = definition[3] ?? definition[4] ?? definition[5];
        references[normalizeReferenceLabel(definition[1])] = {
          href: definition[2].replace(/^<|>$/g, ""),
          ...title !== undefined ? { title } : {}
        };
        index++;
        continue;
      }
    }
    remaining.push(line);
    index++;
  }
  return { lines: remaining, references, footnotes };
}
function createFootnotesBlock(footnotes, footnoteOrder, options) {
  const items = [];
  for (let index = 0;index < footnoteOrder.length; index++) {
    const key = footnoteOrder[index];
    const definition = footnotes[key];
    if (!definition)
      continue;
    items.push({
      id: definition.id ?? (footnoteId(definition.label) || "footnote"),
      number: index + 1,
      children: new BlockParser(normalizeInput(definition.content).split(`
`), options, createSlugger()).parse()
    });
  }
  for (const item of items) {
    const count = options.footnoteCounts?.[footnoteOrder[item.number - 1]] ?? 1;
    if (count > 1)
      item.referenceCount = count;
  }
  return { type: "footnotes", items };
}
function parseLineRanges(value) {
  const lines = new Set;
  for (const part of value.split(",")) {
    const match = part.trim().match(/^(\d+)(?:-(\d+))?$/);
    if (!match)
      continue;
    const start = Number(match[1]);
    const end = Number(match[2] ?? match[1]);
    for (let line = start;line <= end && line < start + 1000; line++)
      lines.add(line);
  }
  return [...lines].sort((a, b) => a - b);
}
function listMarker(line) {
  const match = line.match(/^(\s{0,8})([-+*]|\d{1,9}[.)])(?:([ \t]+)(.*))?$/);
  if (!match)
    return;
  const marker = match[2];
  const ordered = /\d/.test(marker[0]);
  return {
    ordered,
    ...ordered ? { number: Number.parseInt(marker, 10) } : {},
    indent: match[1].length,
    marker: ordered ? marker.at(-1) : marker,
    contentIndent: match[1].length + marker.length + (match[3]?.length ?? 1),
    content: match[4] ?? ""
  };
}
function sameListType(left, right) {
  return left.ordered === right.ordered && left.marker === right.marker;
}
function leadingSpaces(line) {
  return line.match(/^ */)?.[0].length ?? 0;
}
function isBlockStart(line, next) {
  const marker = listMarker(line);
  return /^ {0,3}(`{3,}|~{3,})/.test(line) || /^ {0,3}#{1,6}(?:\s+|$)/.test(line) || /^ {0,3}([-*_])(?:\s*\1){2,}\s*$/.test(line) || /^ {0,3}>\s?/.test(line) || marker !== undefined && (!marker.ordered || marker.number === 1) || !!next && looksLikeTableHeader(line, next);
}
function looksLikeTableHeader(header, delimiter) {
  if (!header.includes("|"))
    return false;
  const cells = splitTableRow(delimiter);
  return cells.length === splitTableRow(header).length && cells.every((cell) => /^:?-+:?$/.test(cell.trim()));
}
function splitTableRow(value) {
  let row = value.trim();
  if (row.startsWith("|"))
    row = row.slice(1);
  if (row.endsWith("|"))
    row = row.slice(0, -1);
  const cells = [];
  let current = "";
  for (let index = 0;index < row.length; index++) {
    const char = row[index];
    if (char === "\\" && row[index + 1] === "|") {
      current += "|";
      index++;
      continue;
    }
    if (char === "|") {
      cells.push(current.trim());
      current = "";
      continue;
    }
    current += char;
  }
  cells.push(current.trim());
  return cells;
}
function parseAlign(value) {
  const trimmed = value.trim();
  if (trimmed.startsWith(":") && trimmed.endsWith(":"))
    return "center";
  if (trimmed.endsWith(":"))
    return "right";
  if (trimmed.startsWith(":"))
    return "left";
  return;
}
function cell(value, options) {
  return { type: "tableCell", children: parseInline(value, options) };
}
export {
  parseMarkdown
};
