import { afterAll, beforeAll, expect, test } from "bun:test";

import { GlobalRegistrator } from "@happy-dom/global-registrator";

import { createLines, createPool, fillLines } from "../lines";
import type { Line } from "../words";

beforeAll(() => GlobalRegistrator.register());
afterAll(() => GlobalRegistrator.unregister());

test("a row that is used again shows a value as a badge, also where the last one had an icon of that name", () => {
  const root = createLines();
  const pool = createPool();
  const show = (lines: Line[]) => {
    pool.startOver();
    fillLines(root, lines, pool);
    return [...root.querySelectorAll(".said")].map((said) => said.textContent);
  };
  expect(show([{ icon: "status", pieces: [{ is: "status", text: "Blocked" }] }])).toEqual([
    "Blocked",
  ]);
  expect(
    show([
      { icon: "reopened", pieces: ["Reopened step 1: Ask for a quote"] },
      { icon: "because", pieces: ["It is ", { is: "status", text: "To do" }, " again"] },
    ]),
  ).toEqual(["Reopened step 1: Ask for a quote", "It is To do again"]);
});
