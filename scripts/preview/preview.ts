/** Serves the page with a stand-in for Claude, to look at it while you work: bun run preview, or bun run preview <list.json> */
import { buildPage, DESIGN_SYSTEM } from "../../plugin/skills/todos/scripts/build-page";
import { listDocuments } from "../../plugin/skills/todos/scripts/documents";
import type { List } from "../../plugin/skills/todos/scripts/list";
import { checkList } from "../../plugin/skills/todos/scripts/list-problems";

const root = `${import.meta.dir}/../..`;
const installed = `${root}/node_modules/@acmelabs/design-system-browser`;

/** What a claude.ai page may load, as far as it matters here: scripts from the CDN, and no downloads by its own code. */
const policy = (origin: string) =>
  `default-src 'none'; script-src 'self' 'unsafe-inline' blob: ${origin}; style-src 'unsafe-inline' ${origin} https://fonts.googleapis.com; font-src ${origin} data: https://fonts.gstatic.com; img-src data: blob:; worker-src 'self' blob:; connect-src 'self'`;

/** Serves the installed design system from an origin of its own, the way the CDN does. SLOW=300 makes each file take 300 ms. */
const serveDesignSystem = () =>
  Bun.serve({
    hostname: "localhost",
    port: 0,
    async fetch(request) {
      await Bun.sleep(Number(Bun.env.SLOW ?? 0));
      return new Response(Bun.file(installed + new URL(request.url).pathname), {
        headers: { "access-control-allow-origin": "*" },
      });
    },
  });

async function fakeClaude() {
  const {
    outputs: [output],
  } = await Bun.build({
    entrypoints: [`${import.meta.dir}/fake-claude.ts`],
    target: "browser",
    format: "iife",
  });
  if (!output) {
    throw new Error("the stand-in for Claude was not built");
  }
  return output.text();
}

export function servePage(list: List, port = 0) {
  const { origin } = serveDesignSystem().url;
  return Bun.serve({
    hostname: "localhost",
    port,
    async fetch(request) {
      if (new URL(request.url).pathname !== "/") {
        return new Response("not found", { status: 404 });
      }
      const page = await buildPage(list);
      const html = page.replaceAll(DESIGN_SYSTEM, origin);
      const documents = JSON.stringify(listDocuments(list)).replaceAll("<", "\\u003c");
      const runtime = `<script>var previewDocuments=${documents};</script><script>${await fakeClaude()}</script>`;
      return new Response(
        html.replace("<head>", () => `<head>${runtime}`),
        {
          headers: {
            "content-type": "text/html; charset=utf-8",
            "content-security-policy": policy(origin),
          },
        },
      );
    },
  });
}

if (import.meta.main) {
  const path = Bun.argv[2] ?? `${root}/evals/fixtures/todos/spring-projects.json`;
  const { list } = checkList(await Bun.file(path).json());
  console.log(`The page is at ${servePage(list, 4173).url}`);
}
