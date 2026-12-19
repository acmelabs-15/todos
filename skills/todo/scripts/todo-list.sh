#!/bin/bash
# Runs todo-list.mjs with Bun, or with Node when Bun is missing.
set -e

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if command -v bun >/dev/null 2>&1; then
  exec bun "$here/todo-list.mjs" "$@"
elif command -v node >/dev/null 2>&1; then
  exec node "$here/todo-list.mjs" "$@"
fi

echo "todo-list.sh needs Bun or Node 18 or later" >&2
exit 2
