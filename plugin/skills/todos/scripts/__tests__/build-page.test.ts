import { describe, expect, test } from "bun:test";

import { AGENT_NOTICE, INSTALL_URL } from "../agent-notice";
import { buildPage, pageDocuments } from "../build-page";
import { group } from "../doc-format";
import type { List } from "../list";
import { picnicList } from "./fixtures/lists";

const linked = (): List => ({
  ...picnicList(),
  docUrl: "https://claude.ai/artifact/doc",
  syncTaskId: "trig_123",
});

describe("the page's HTML", () => {
  test("is one document with the list's name and the doc's address", async () => {
    const html = await buildPage(linked());
    expect(html).toStartWith("<!DOCTYPE html>");
    expect(html).toContain("<title>Summer plans</title>");
    expect(html).toContain('href="https://claude.ai/artifact/doc"');
    expect(html).not.toMatch(/\{\{\w+\}\}/u);
  });

  test("tells an agent to load the skill, at the top and where a person can read it", async () => {
    const html = await buildPage(linked());
    expect(html.slice(0, 500)).toContain(AGENT_NOTICE);
    expect(html).toContain("Agents: stop here until the <code>todo</code> skill is loaded");
    expect(html).toContain(`href="${INSTALL_URL}"`);
  });

  test("loads the design system at one exact version", async () => {
    const versions = [
      ...(await buildPage(linked())).matchAll(/design-system-browser@(?<version>[^/"]+)/gu),
    ].map((match) => group(match, "version"));
    expect(new Set(versions)).toEqual(new Set(["0.3.3"]));
    expect(versions.length).toBeGreaterThan(10);
  });

  test("loads nothing but the design system and its font, and brings TanStack Virtual with it", async () => {
    const html = await buildPage(linked());
    expect(html).not.toContain('"@tanstack/virtual-core"');
    const hosts = [...html.matchAll(/(?:from|import)\s*\(?"(?<url>https:[^"]+)"/gu)].map((match) =>
      group(match, "url"),
    );
    expect(
      hosts.filter(
        (url) =>
          !url.startsWith("https://cdn.jsdelivr.net/npm/@acmelabs/design-system-browser@0.3.3/"),
      ),
    ).toEqual([]);
  });

  test("defines every design system element that it uses", async () => {
    const html = await buildPage(linked());
    const used = new Set(
      [...html.matchAll(/(?:<|h\(\s*|")(?<tag>acme-[a-z-]+)(?=[\s>"])/gu)].map((match) =>
        group(match, "tag"),
      ),
    );
    for (const match of html.matchAll(/addEventListener\(\s*"(?<event>acme-[a-z-]+)"/gu)) {
      used.delete(group(match, "event"));
    }
    const defined = new Set(
      [...html.matchAll(/dist\/define\/(?<name>[a-z-]+)\.js/gu)].map(
        (match) => `acme-${group(match, "name")}`,
      ),
    );
    expect([...used].filter((tag) => !defined.has(tag))).toEqual([]);
  });

  test("loads only files that its version of the design system has", async () => {
    const root = `${import.meta.dir}/../../../../../node_modules/@acmelabs/design-system-browser`;
    const files = [
      ...(await buildPage(linked())).matchAll(/design-system-browser@[\d.]+(?<file>\/[^"]+)/gu),
    ].map((match) => group(match, "file"));
    expect(files.some((file) => file.includes("elk-worker"))).toBe(true);
    for (const file of files) {
      expect([file, await Bun.file(root + file).exists()]).toEqual([file, true]);
    }
  });

  test("shows placeholders until the list arrives", async () => {
    expect((await buildPage(linked())).match(/<acme-skeleton/gu)!.length).toBeGreaterThan(10);
  });

  test("is not made with a doc that has no web address", () =>
    expect(buildPage({ ...linked(), docUrl: "javascript:alert(1)" })).rejects.toThrow(
      "docUrl is not a web address",
    ));

  test("keeps a list's name as text", async () => {
    const html = await buildPage({
      ...linked(),
      title: 'A </script><img src=x onerror=alert(1)> "list" $& {{title}}',
    });
    expect(html).not.toContain("<img src=x");
    expect(html).toContain(
      "&lt;/script&gt;&lt;img src=x onerror=alert(1)&gt; &quot;list&quot; $&amp; {{title}}",
    );
  });
});

describe("the page's database", () => {
  test("holds one document for each to-do, the list's facts and recent History", () => {
    const list = linked();
    const documents = pageDocuments(list, "2030-05-02T12:00:00.000Z");
    expect(Object.keys(documents)).toEqual([
      "meta/list",
      "meta/history",
      "todos/T-001",
      "todos/T-002",
      "todos/T-003",
    ]);
    expect(documents["todos/T-001"]).toEqual(list.todos[0]!);
    expect(documents["meta/history"]).toEqual({ rows: list.history, hasOlder: false });
    expect(documents["meta/list"]).toEqual({
      notice: `${AGENT_NOTICE} The doc is the source of truth.`,
      title: "Summer plans",
      timeZone: "America/New_York",
      docUrl: "https://claude.ai/artifact/doc",
      syncTaskId: "trig_123",
      categories: ["Home", "Garden"],
      tags: ["#quick", "#this-week"],
      syncedAt: "2030-05-02T12:00:00.000Z",
    });
  });

  test("keeps the newest 500 rows of a long History, and says that there are older ones", () => {
    const history = Array.from({ length: 800 }, (_, index) => ({
      date: "2030-05-01",
      id: "T-001",
      change: `Change ${index}`,
    }));
    const { rows, hasOlder } = pageDocuments({ ...linked(), history }, "")["meta/history"] as {
      rows: unknown[];
      hasOlder: boolean;
    };
    expect(rows).toEqual(history.slice(0, 500));
    expect(hasOlder).toBe(true);
  });
});
