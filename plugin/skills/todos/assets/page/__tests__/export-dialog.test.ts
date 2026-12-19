import { expect, test } from "bun:test";

import { failureOf, leftBehindSays, savedSays } from "../export-dialog";
import { addressOf } from "../export-file";

test("the dialog names the blockers that stay behind", () => {
  expect(leftBehindSays([])).toBe("");
  expect(leftBehindSays(["Buy a blanket"])).toBe(
    "Blocked by “Buy a blanket”, which won’t be in the file.",
  );
  expect(leftBehindSays(["Buy a blanket", "Plan the picnic"])).toBe(
    "Blocked by “Buy a blanket” and “Plan the picnic”, which won’t be in the file.",
  );
});

test("the message says how many to-dos went into which file", () => {
  expect(savedSays(1, "Summer plans.csv")).toBe("Exported 1 to-do to “Summer plans.csv”.");
  expect(savedSays(12, "Summer plans.csv")).toBe("Exported 12 to-dos to “Summer plans.csv”.");
});

test("another try is offered only where it can help", () => {
  expect(failureOf("host_unavailable").canRetry).toBe(false);
  for (const code of ["unavailable", "rate_limited", undefined]) {
    expect(failureOf(code).canRetry).toBe(true);
  }
});

test("the page finds the artifact's ID in its address, or leaves it out", () => {
  const id = "0a1b2c3d-0000-4000-8000-000000000000";
  expect(addressOf(`https://${id}.example.com/page#T-001`).id).toBe(id);
  expect(addressOf("http://localhost:4173/")).toEqual({ id: "", url: "" });
});
