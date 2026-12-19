import { expect, test } from "bun:test";
import sample from "../evals/fixtures/todo/spring-projects.json";
import { buildDoc } from "../skills/todo/scripts/build-doc";
import type { List } from "../skills/todo/scripts/list";
import { readDoc } from "../skills/todo/scripts/read-doc";
import { picnicList } from "./lists";

test("reads back the list that a real exported doc was built from", async () => {
  // exported-doc.md came out of Claude Docs on 2026-12-18. Only the name in it was changed.
  const exported = await Bun.file(`${import.meta.dir}/fixtures/exported-doc.md`).text();
  expect(readDoc(exported)).toEqual(sample as List);
});

test("reads the page's address and the sync task once they are filled in", async () => {
  const list = { ...picnicList(), pageUrl: "https://claude.ai/artifact/page", syncTaskId: "trig_123" };
  expect(readDoc((await buildDoc(list)).doc.markdown)).toEqual(list);
});

test("gives a to-do's own words back unchanged", async () => {
  const list = picnicList();
  list.todos[1]!.task = "Choose *red* | blue <b> \\ [x](y) snake_case";
  list.todos[0]!.steps[1]!.text = "Invite `two` friends (and a dog)";
  const { todos } = readDoc((await buildDoc(list)).doc.markdown);
  expect(todos[1]!.task).toBe(list.todos[1]!.task);
  expect(todos[0]!.steps[1]).toEqual(list.todos[0]!.steps[1]!);
});

test("reads a category line that says more after the names", async () => {
  const markdown = (await buildDoc(picnicList())).doc.markdown.replace(
    "exactly one of Home, Garden.",
    "exactly one of Home, Garden. Drives the side nav.",
  );
  expect(readDoc(markdown).categories).toEqual(["Home", "Garden"]);
});

test("keeps a value that is wrong, so that the checker can name it", async () => {
  const markdown = (await buildDoc(picnicList())).doc.markdown.replace("| P2 |", "| High |");
  expect(readDoc(markdown).todos[1]!.priority as string).toBe("High");
});

test.each([
  ["## To-dos", "the doc has no To-dos section"],
  ["| ID | Task |", "the To-dos table does not have the 12 columns"],
  ["| Date | ID |", "the History table does not have the 3 columns"],
])("says what is missing when %p is gone", async (part, message) => {
  const markdown = (await buildDoc(picnicList())).doc.markdown.replace(part, "| gone |");
  expect(() => readDoc(markdown)).toThrow(message);
});
