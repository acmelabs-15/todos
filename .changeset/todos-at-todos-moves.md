---
"@acmelabs/todos": patch
---

This is the last version of `todos@todos`, the install from this repository's own marketplace. Nothing changes for you if you installed `todos@acmelabs`.

From the next release, todos installs from the ACMElabs marketplace only. To move:

1. `claude plugin uninstall todos@todos`
2. `claude plugin marketplace remove todos`
3. `claude plugin marketplace add https://github.com/acmelabs-15/marketplace.git`
4. `claude plugin install todos@acmelabs`

If you installed it for a project, add `--scope project` to steps 1 and 4.
