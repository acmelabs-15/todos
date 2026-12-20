import { describe, expect, test } from "bun:test";

import { CLOSE_DAYS } from "../../assets/page/dates";
import { AGENT_NOTICE, INSTALL_URL } from "../agent-notice";
import { buildPage } from "../build-page";
import { picnicList } from "./fixtures/lists";

const linked = picnicList;

/** A named group of a match. Only for a group that every match of its pattern has. */
function group(match: RegExpMatchArray, name: string): string {
  const text = match.groups?.[name];
  if (text === undefined) {
    throw new Error(`The pattern has no group ${name}`);
  }
  return text;
}

describe("the page's HTML", () => {
  test("is one document with the list's name, and it needs no connector", async () => {
    const html = await buildPage(linked());
    expect(html).toStartWith("<!DOCTYPE html>");
    expect(html).toContain("<title>Summer plans</title>");
    expect(html).not.toMatch(/fire_trigger|use\("mcp"\)|docUrl/u);
    expect(html).not.toMatch(/\{\{\w+\}\}/u);
  });

  test("tells an agent to load the skill, at the top and where a person can read it", async () => {
    const html = await buildPage(linked());
    expect(html.slice(0, 500)).toContain(AGENT_NOTICE);
    expect(html).toContain("Agents: load the <code>todos</code> skill before you change this list");
    expect(html).toContain(`href="${INSTALL_URL}"`);
  });

  test("loads the design system at one exact version", async () => {
    const versions = [
      ...(await buildPage(linked())).matchAll(/design-system-browser@(?<version>[^/"]+)/gu),
    ].map((match) => group(match, "version"));
    expect(new Set(versions)).toEqual(new Set(["0.3.5"]));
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
          !url.startsWith("https://cdn.jsdelivr.net/npm/@acmelabs/design-system-browser@0.3.5/"),
      ),
    ).toEqual([]);
  });

  test("defines every design system element that it uses, and no other", async () => {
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
    expect([...defined].filter((tag) => !used.has(tag))).toEqual([]);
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

  test("says in its help from when on a due date counts as close", async () => {
    expect(await buildPage(linked())).toContain(`Amber is due in the next ${CLOSE_DAYS} days`);
  });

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
