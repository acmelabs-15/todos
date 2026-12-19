import { expect, test } from "bun:test";
import { FACTS, link, links, plain, words } from "../doc-format";

test("words keep every character on the way into the doc and back", () => {
  const odd = "Choose *red* | blue <b> \\ [x](y) snake_case ~now~ `code`";
  expect(words(plain(odd))).toBe(odd);
});

test("a link keeps its text, and its address stays whole", () => {
  const wool = { text: "Wool [thick]", url: "https://example.com/wool_(fibre)" };
  expect(links(link(wool))).toEqual([{ text: "Wool [thick]", url: "https://example.com/wool_%28fibre%29" }]);
});

test("the doc template explains every fact, in the order the doc holds them", async () => {
  const template = await Bun.file(`${import.meta.dir}/../../assets/doc-template.md`).text();
  const format = template.split("## Format")[1]!.split("Each step is")[0]!;
  expect([...format.matchAll(/^- \*\*(.+?)\*\*:/gm)].map(([, name]) => name!)).toEqual(FACTS.map(({ name }) => name));
});
