import { expect, test } from "bun:test";

import { fillTemplate } from "../fill-template";

test("puts each part in its place, and leaves the words of a part as they are", () => {
  expect(
    fillTemplate("{{name}}, {{name}}: {{words}}", { name: "List", words: "$& {{name}}" }),
  ).toBe("List, List: $& {{name}}");
});

test("a template that names a part nobody fills is an error", () => {
  expect(() => fillTemplate("Time zone: {{timezone}}", { timeZone: "UTC" })).toThrow(
    "the template needs timezone",
  );
});
