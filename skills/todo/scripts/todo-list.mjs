// The commands an agent runs on a list. Results go to stdout as JSON, messages to stderr.
import { readFileSync } from "node:fs";
import { findProblems } from "./list-problems.mjs";

const USAGE = "usage: todo-list.sh check <list.json>";

class UsageError extends Error {}

function readList(path) {
  if (!path) throw new UsageError(USAGE);
  let text;
  try {
    text = readFileSync(path, "utf8");
  } catch {
    throw new UsageError(`cannot read ${path}`);
  }
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new UsageError(`${path} is not JSON: ${error.message}`);
  }
}

function check([path]) {
  const problems = findProblems(readList(path));
  console.log(JSON.stringify({ ok: !problems.length, problems }, null, 2));
  return problems.length ? 1 : 0;
}

const commands = { check };

try {
  const [name, ...args] = process.argv.slice(2);
  if (!Object.hasOwn(commands, name ?? "")) throw new UsageError(USAGE);
  process.exitCode = commands[name](args);
} catch (error) {
  if (!(error instanceof UsageError)) throw error;
  console.error(error.message);
  process.exitCode = 2;
}
