import { afterEach, beforeEach, expect, test } from "bun:test";
import { cp, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";

import { FORMAT } from "../../plugin/skills/todos/scripts/format";
import { pageFingerprint } from "../../plugin/skills/todos/scripts/upgrade";
import { stampFixtures } from "../check-skill";

const FIXTURES = new URL("../../evals/fixtures/todos", import.meta.url).pathname;
let folder = "";
beforeEach(async () => {
  folder = await mkdtemp(`${tmpdir()}/fixtures-`);
  await cp(FIXTURES, folder, { recursive: true });
});
afterEach(() => rm(folder, { recursive: true, force: true }));

const lines = async (name: string) =>
  (await Bun.file(`${folder}/${name}`).text())
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as { id: string; data: Record<string, unknown> });

test("a list in the evals has the stamp of this release, and the older one has none", async () => {
  await stampFixtures(folder);
  expect((await lines("backyard-meta.txt")).map(({ id }) => id)).toEqual(["list", "stamp"]);
  expect((await lines("backyard-meta.txt"))[1]!.data).toEqual({
    format: FORMAT,
    page: await pageFingerprint(),
  });
  expect((await lines("backyard-older-meta.txt")).map(({ id }) => id)).toEqual(["list"]);
});
