# Carried patches

The [Dockerfile](../Dockerfile) applies patches with `patch -p1 --forward --fuzz=0`.
Root patches apply to the `rust-teos` submodule; `lightningd/` patches apply to the signed CLN source release.

## lightningd

**Retire when:** the signed binary releases prevent rune holders from invoking the wallet's
block-watcher callbacks. Drop the patch and both Dockerfile steps that use it, then restore
`lightningd-tarball` for each published architecture in the same change. Rune authorization
covers credentials issued before an upgrade or recovered from backups.

## 0001 — don't panic on duplicate appointment receipts

**Retire when:** the `rust-teos` pin contains
[talaia-labs/rust-teos#283](https://github.com/talaia-labs/rust-teos/pull/283) (issue
[#282](https://github.com/talaia-labs/rust-teos/issues/282)), or an equivalent fix. Delete this
file's section and the patch together.

A tower can return a second receipt for an appointment it already accepted. `watchtower-client`
then fails its plain `INSERT` on the `(locator, tower_id)` key and unwraps the error while holding
the client mutex, which poisons it, so the plugin stops sending appointments until `lightningd`
restarts. The patch upserts the receipt in place and logs instead of panicking.
