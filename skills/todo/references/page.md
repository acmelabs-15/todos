# The page

The page is one HTML file. It holds no to-dos: they stand in the artifact's database, which the page reads live.

## What the database holds

| Document | Holds |
| --- | --- |
| `meta/list` | The list's name, its categories and tags, the doc's address, the sync task's ID, the notice for agents, and `syncedAt`, when the page last matched the doc |
| `todos/<ID>` | One to-do, as `Todo` in [`../scripts/list.ts`](../scripts/list.ts) |
| `meta/history` | The newest 500 History rows when the page was built |
| `history/<time>` | Rows added since, as `{rows: [{date, id, change}]}`. The name is the time in UTC as digits, such as `20300601093000` |
| `changes/<ID>.<fact>` | What the person changed on the page and the doc does not have yet. Only the page adds these |
| `meta/sync` | When a sync run started or failed |

## Create the page

1. Run `bun <skill>/scripts/todo-list.ts page <list> <folder>`. It writes `index.html` and the data files, and prints them as `{html, files}`.
2. Publish `index.html` as a new artifact. Use the list's name as its title and `checklist` as its icon, and declare these capabilities:

   ```json
   {
     "db": {},
     "mcp": { "servers": [{ "server": "Claude Code Remote", "tools": ["fire_trigger"] }] }
   }
   ```

   The first one is the database. The second lets the page start the sync task, and nothing else.
3. Write every entry of `files` to the database, at most 50 in one call.
4. Read `todos` back and count it.

The HTML is finished as it is. Change nothing in it by hand, because the next build would lose it.

## Update the page

Do this after each change to the doc.

1. Export the doc as markdown and turn it into JSON with `read`. Put the doc's address into it as `docUrl`, because a doc doesn't know its own.
2. Run `page` on that JSON, into a folder of its own.
3. Read the versions of the documents you are about to replace. Then write, each with its version:
   - `todos/<ID>` for each to-do that you changed or added, from the files;
   - a new `history/<time>` with only your new rows, newest first. Leave `meta/history` alone, or the rows show twice;
   - `meta/list` last, from its file. Its `syncedAt` is the time of the build.

When `history` has grown to more than about 50 documents, tidy it: write `meta/history` from its file, and delete them all in the same call.

Publishing the HTML again isn't needed for a change to the list. Do that only when this skill has a newer page, over the same artifact and with the same capabilities.

## Build a lost page again

1. Export the doc, run `read`, and add `docUrl`.
2. [Create the page](#create-the-page).
3. Put the new page's link into the doc.
4. The sync task still names the old page. Run `sync` on the JSON with the new `pageUrl`, and replace the task's prompt with the new one.

Changes that waited in the old page are gone with it. Tell the person, so that they can look over what they did last.
