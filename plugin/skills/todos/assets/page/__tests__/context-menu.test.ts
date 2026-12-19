import { expect, test } from "bun:test";

import { picnicList } from "../../../scripts/__tests__/fixtures/lists";
import { workOut } from "../../../scripts/todo-rules";
import { nameFor } from "../context-menu";

const [, blanket] = workOut(picnicList().todos);

test("a to-do is named the way a person can paste it to Claude", () => {
  expect(nameFor(blanket!)).toBe("T-002: Buy a blanket");
  // In a chat, hidden words would count as the person's own.
  const hidden = { ...blanket!, title: "Buy a blanket\n\u{E0041}" };
  expect(nameFor(hidden)).toMatch(/^T-002: Buy a blanket *$/u);
});
