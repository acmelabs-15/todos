import { describe, expect, test } from "bun:test";

import { FACTS, group, link, links, plain, words } from "../doc-format";
import { readDoc } from "../read-doc";

test("words keep every character on the way into the doc and back", () => {
  const odd = "Choose *red* | blue <b> \\ [x](y) snake_case ~now~ `code`";
  expect(words(plain(odd))).toBe(odd);
});

test("a link keeps its text, and its address stays whole", () => {
  const wool = { text: "Wool [thick]", url: "https://example.com/wool_(fibre)" };
  expect(links(link(wool))).toEqual([
    { text: "Wool [thick]", url: "https://example.com/wool_%28fibre%29" },
  ]);
});

describe("the skill's reference on the doc", async () => {
  const format = await Bun.file(`${import.meta.dir}/../../references/list-format.md`).text();
  const facts = FACTS.map(({ name }) => name);

  test("explains every fact, in the order the doc holds them", () => {
    expect(
      [...format.matchAll(/^\| \*\*(?<name>.+?)\*\* \|/gmu)].map((match) => group(match, "name")),
    ).toEqual(facts);
  });

  test("has an example with every fact, which the doc's reader takes as it stands", () => {
    const example = group(format.match(/```markdown\n(?<example>[\s\S]*?)```/u)!, "example");
    expect([
      ...new Set(
        [...example.matchAll(/^- \*\*(?<name>.+?)\*\*:/gmu)].map((match) => group(match, "name")),
      ),
    ]).toEqual(facts);
    const doc = `# x\n\n- **Categories**: Garden\n- **Tags**: #outside\n\n## To-dos\n\n${example}\n## History\n\n| Date | ID | Change |\n| --- | --- | --- |\n`;
    expect(readDoc(doc).todos).toHaveLength(1);
  });
});
