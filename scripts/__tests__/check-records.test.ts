import { describe, expect, test } from "bun:test";

import { recordProblems } from "../check-records";
import type { Records } from "../check-records";

const records = (change: Partial<Records> = {}): Records => ({
  spec: "---\nspec: SPEC-001\nsources: [DEC-001, RES-001]\n---\n",
  plan: "- DEC-001: Use a doc\n\n| 01 | Build it | task | in-progress | — | — |\n| 02 | Ship it | task | open | 01 | — |\n",
  tasks: "## Task 01: Build it\n\n- `src/a.ts`\n\n## Task 02: Ship it\n\n- `src/later.ts`\n",
  titles: new Map([
    ["DEC-001", "Use a doc"],
    ["RES-001", "Does it work?"],
  ]),
  guides: new Map([["README.md", "See `src/a.ts` and run `bun run preview`."]]),
  files: new Set(["src/a.ts"]),
  commands: new Set(["preview"]),
  ...change,
});

describe("the records", () => {
  test("have no problem when everything is named", () => {
    expect(recordProblems(records())).toEqual([]);
  });

  test("name a decision or a piece of research that the spec leaves out", () => {
    expect(recordProblems(records({ spec: "---\nsources: [DEC-001]\n---\n" }))).toEqual([
      "spec.md does not list RES-001 in its sources",
    ]);
  });

  test("name a source that does not exist", () => {
    expect(
      recordProblems(records({ spec: "---\nsources: [DEC-001, RES-001, DEC-009]\n---\n" })),
    ).toEqual(["spec.md lists DEC-009 in its sources, which does not exist"]);
  });

  test("name a decision that the plan leaves out or calls something else", () => {
    const { plan } = records();
    expect(recordProblems(records({ plan: plan.replace("Use a doc", "Use a sheet") }))).toEqual([
      "plan.md has no line “- DEC-001: Use a doc”",
    ]);
  });

  test("name a file of a started task that is gone, but not of an open one", () => {
    expect(recordProblems(records({ files: new Set(["src/b.ts"]), guides: new Map() }))).toEqual([
      "todo.md, task 01, names src/a.ts, which does not exist",
    ]);
  });

  test("name a file or a command in a guide that does not exist", () => {
    const guides = new Map([
      ["AGENTS.md", "Read `docs/old.md`.\n```\nbun run lint   # nothing\n```"],
    ]);
    expect(recordProblems(records({ guides }))).toEqual([
      "AGENTS.md names docs/old.md, which does not exist",
      "AGENTS.md names bun run lint, which package.json does not have",
    ]);
  });
});
