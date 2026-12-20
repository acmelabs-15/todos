---
"@acmelabs/todos": minor
---

todos now installs from the ACMElabs marketplace only, as `todos@acmelabs`. This repository no longer has a marketplace of its own, so `todos@todos` gets no more updates. If you installed `todos@todos`, run `claude plugin uninstall todos@todos` and `claude plugin marketplace remove todos`, then `claude plugin marketplace add https://github.com/acmelabs-15/marketplace.git` and `claude plugin install todos@acmelabs`.
