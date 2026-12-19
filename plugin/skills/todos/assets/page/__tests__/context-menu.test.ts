import { expect, test } from "bun:test";

import { picnicList } from "../../../scripts/__tests__/fixtures/lists";
import { workOut } from "../../../scripts/todo-rules";
import { nameFor } from "../context-menu";

const [, blanket] = workOut(picnicList().todos);

test("a to-do is named the way a person can paste it to Claude", () => {
  expect(nameFor(blanket!)).toBe("T-002: Buy a blanket");
});
