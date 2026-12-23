# AGENTS.md

This is a StartOS service-package repository — it builds a `.s9pk` for StartOS.

Develop it inside a StartOS packaging workspace created by `start-cli s9pk init-workspace`,
which provides the packaging guide and agent context one level up. If you're reading this in a
bare clone with no workspace, the full guide is at <https://docs.start9.com/packaging>.

## This repo

- **Package id is `c-lightning`, not `cln`.** Dependents, `effects` calls, and `start-cli` all take `c-lightning`.
- **`startos/utils.ts`, `startos/manifest`, and the `clearnet-vpn`, `pay-invoice` and `revoke-runes` actions are a public API.** Sibling packages import ports from `utils` (`clnrestPort`, `grpcPort`), the manifest, and those three action objects. Renaming or moving one breaks their builds — grep both registries before you do.
- **`rescan` and `restore` in `store.json` must not be cleared where they are read.** The `consume-flags` oneshot clears them only once the node answers RPC, and `main`'s store watch treats a clear-to-`undefined` as equal so that write does not restart the service. Keep both halves if you add another one-shot flag.
- **Check the `rust-teos`, `clboss` and `xrebalance` gitlinks before every commit.** A tree-wide `git add -A`/`git commit -a` made while a submodule working directory sits on an older commit rewrites its pin as one silent line, and the image compiles all three from the pin — `git diff --cached rust-teos clboss xrebalance` is the check.
- **Keep the invoice's own description out of Pay Invoice's form hint; Decode Invoice and the payment result show it**: the payee writes it, so beside the decoded amount and destination it can pass for payment details.
- **Never start `lightningd` with a configured replica and a missing or empty main database**: it copies an empty main database over the replica. SDK daemon retries must recheck the primary; they do not rerun `prepareDatabaseReplica`.
