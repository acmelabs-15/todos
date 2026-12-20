---
id: RES-017
status: resolved # in-progress | resolved
kind: research
from: user # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
date: 2026-12-20
outcome: answered
---
# RES-017: Upgrade an older page

## Question
People install a new release of the `todos` skill. A page that an older release published keeps its old HTML and its old documents. When the new skill meets such a page, what must happen, so that nothing breaks and the agent only runs a script? How do other systems version stored data, detect old data, and handle old and new code side by side? Do codemods fit, or is regeneration the usual practice?

## Answer
**Regenerate the page. Do not change its HTML with a codemod.** The page is 100% generated from `meta` and `todos`, and nobody edits it by hand. Codemods exist to change hand-written source and keep its style. Generated output is built again from its input, as Rails builds a database from its schema file.

**Keep the database.** The user's idea is right for the page, but not for the database. Do not write the documents again. The database survives new versions of the page. A second write of each to-do changes nothing, makes a new version of each document, and races the person on the open page. Write documents only when their format changes.

**Recommendation: two stamps, one gate command, ordered steps.**

1. **Stamps.** A new document `meta/stamp` holds `{"format": 1, "page": "0.4.0"}`. `format` is an integer for the shape of the documents. `page` is the release (semver) that built `index.html`. A list without a stamp is format 1, with a page from before the stamp. An integer suits the format, because many releases share one format (npm's `lockfileVersion`, SQLite).
2. **Gate.** A new command `upgrade <folder> <saved>...` reads the stamp from the saved `meta` files, which the agent saves before each change already. It prints one of these:
   - `none`: the stamp matches the skill.
   - `page`: the page is older. It writes `index.html` and the new `meta/stamp`. The agent publishes the page over the same artifact, then writes the stamp.
   - `documents`: the format is older. It runs the steps from the stored format to the current one, in order, as redux-persist does. It prepares their writes with their backups, then does `page`.
   - `skill`: the format is newer than this skill knows. It writes nothing and exits 2. The agent tells the person to install the newest release of the skill.
3. **Block until upgraded.** `change`, `restore` and `page` refuse while the stamp differs, and name `upgrade`. `status`, `read` and `export` still work, because they only read. SQLite does the same with a newer write version.
4. **Skill guidance.** One step at the start of each run: after the collections are saved, run `upgrade` and do what it prints before anything else. This step replaces "They want the newest page".
5. **Page guard.** Each page built from now on holds its own format. When `meta/stamp` names a newer format, it shows a notice and makes no writes. Pages from before this release have no guard. So a format change adds names and does not rename or remove one for at least one release. `update` keeps names that a page doesn't know. Each step is safe to run twice, so a later `upgrade` catches a write from an old page that was still open.

**This release** changes only how the page draws the list. No page has a stamp, so `upgrade` prints `page`. It rebuilds `index.html` and writes the first stamp. No to-do changes.

**Trade-offs.** One more document. Each new release republishes each page once, also when the page did not change; a hash of `index.html` in the stamp would prevent that. A page that is open during an upgrade keeps its old code until it loads again. Steps that change documents need tests for each older format.

**Unknown.** Whether publishing over the same artifact reloads a page that is open. Whether a step writes a History entry.

## Findings
- I loaded the `firecrawl-deep-research` skill, and the Firecrawl server answered a real search. Source: https://www.mongodb.com/company/blog/building-with-patterns-the-schema-versioning-pattern, checked 2026-12-20.
- Rails keeps the applied migrations in a `schema_migrations` table, one version each. Source: https://guides.rubyonrails.org/active_record_migrations.html, checked 2026-12-20.
- Rails builds a new database faster and with fewer errors from its schema file than by replaying all migrations. Source: https://guides.rubyonrails.org/active_record_migrations.html, checked 2026-12-20.
- Flyway applies each versioned migration once, in order, and stores a checksum to detect a changed one. Changes go forward in a new migration. Source: https://documentation.red-gate.com/fd/versioned-migrations-273973333.html, checked 2026-12-20.
- Prisma's `_prisma_migrations` table shows whether a migration ran, was deleted or was changed. Source: https://www.prisma.io/docs/orm/prisma-migrate/understanding-prisma-migrate/migration-histories, checked 2026-12-20.
- MongoDB's pattern puts a `schema_version` in each document. A document without it is version 1. Documents change all at once, when read, or never. Source: https://www.mongodb.com/company/blog/building-with-patterns-the-schema-versioning-pattern, checked 2026-12-20.
- While two shapes exist, each query and each write has to handle both. Source: https://www.mongodb.com/docs/manual/data-modeling/design-patterns/data-versioning/schema-versioning/, checked 2026-12-20.
- IndexedDB calls `upgradeneeded` when code opens a database with a higher version than the stored one. Source: https://developer.mozilla.org/en-US/docs/Web/API/IDBOpenDBRequest/upgradeneeded_event, checked 2026-12-20.
- When the stored version is higher than the code's, IndexedDB refuses to open it with a `VersionError`. Source: https://w3c.github.io/IndexedDB/, checked 2026-12-20.
- redux-persist runs each migration above the stored version, in ascending order, up to the current one. Source: https://github.com/rt2zz/redux-persist/blob/master/docs/migrations.md, checked 2026-12-20.
- zustand stores a version next to the values. When it differs, `migrate` gets the values and the old version, and the result is written back. Source: https://zustand.docs.pmnd.rs/reference/middlewares/persist.html, checked 2026-12-20.
- Replicache sends a `schemaVersion` with each push and pull, and advises to set it from the start, to avoid a "no version" case. Source: https://doc.replicache.dev/howto/launch, checked 2026-12-20.
- Cambria translates data in both directions with lenses. It keeps them where old programs can read them, so old code reads newer documents. Source: https://www.inkandswitch.com/cambria/, checked 2026-12-20.
- SQLite opens a file read-only when its write version is too new, and refuses it when its read version is too new. Source: https://www.sqlite.org/fileformat.html, checked 2026-12-20.
- npm stamps an integer `lockfileVersion`, apart from its own release, and upgrades an old lockfile when it finds one. Source: https://docs.npmjs.com/cli/v10/configuring-npm/package-lock-json, checked 2026-12-20.
- Old protobuf code keeps the values it doesn't know, unless it copies the message value by value. Source: https://protobuf.dev/programming-guides/proto3/, checked 2026-12-20.
- Vercel calls old and new code that run at once "version skew", and avoids it by locking each client to one release. Source: https://vercel.com/docs/skew-protection, checked 2026-12-20.
- jscodeshift runs transforms over source files and keeps the style of the original code. Source: https://github.com/facebook/jscodeshift/blob/main/README.md, checked 2026-12-20.
- Go marks generated files with a "Code generated ... DO NOT EDIT." line, because a tool makes them again. Source: https://pkg.go.dev/cmd/go, checked 2026-12-20.
- The skill renews a page only when the person asks. It rebuilds `index.html` from `meta` and `todos` and keeps the database. Source: plugin/skills/todos/SKILL.md:251, checked 2026-12-20.
- Before each change, the agent saves `meta`, `todos` and `backups` as files. Source: plugin/skills/todos/SKILL.md:155, checked 2026-12-20.
- No document holds a format version today. Source: plugin/skills/todos/references/list-format.md:21-27, checked 2026-12-20.
- `update` keeps the names it doesn't change, and the database survives new versions of the page. Source: docs/research/RES-008-page-database.md:28-30, checked 2026-12-20.
- The page reads `meta/list` by name, so a new `meta/stamp` doesn't change what it shows. Source: plugin/skills/todos/assets/page/documents.ts:100, checked 2026-12-20.
- The release is semver in `package.json`, now 0.3.0. Source: package.json:3, checked 2026-12-20.

## Follow-ups
- Does a step that changes documents write a History entry, or is it like Restore, with none?
- Where does the script find its own release: in `plugin.json`, or in a constant that `version:sync` writes?
- Does publishing over the same artifact reload a page that is open? Try it on a throwaway page. RES-019 answers it: the page loads the new one by itself.
- Renew on each release, or only when the built `index.html` differs, with a hash in the stamp?

## Next action
None.
