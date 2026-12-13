# Updating the upstream version

Core Lightning is built from a custom `Dockerfile` (the `lightning` image) that unpacks upstream's signed release tarball onto a `debian:bookworm-slim` base, plus a sidecar `ui` image pulled by tag. Several upstream components feed into the build, and a bump usually touches more than one.

## Determining the upstream version

For each independent upstream source below: a link to its canonical repo, one command to fetch the latest available version, and where the current pin lives in this repo.

### lightningd

- Upstream: [ElementsProject/lightning](https://github.com/ElementsProject/lightning).
- **Take lightningd from the release tarballs, not the `elementsproject/lightningd` Docker image.** The tarballs are covered by a GPG-signed checksum manifest; the images carry no signature or provenance, so a tag or digest pin only fixes whichever artifact it captured.
- Latest release tag:
  ```sh
  gh release view -R ElementsProject/lightning --json tagName -q .tagName
  ```
- Get the checksums and verify the manifest signature before trusting either:
  ```sh
  gh release download <tag> -R ElementsProject/lightning -p 'SHA256SUMS-*'
  gpg --verify SHA256SUMS-<tag>.asc SHA256SUMS-<tag>
  ```
  Maintainer fingerprints are listed on the release page.
- Current pin: the global `CLN_VERSION` at the top of `Dockerfile`, the per-arch `CLN_SHA256_*` args in the `lightningd-tarball` stage, and `CLN_SRC_SHA256` in the `lightningd-source` stage.

### bitcoin-cli

- Upstream: [Bitcoin Core](https://bitcoincore.org/bin/). Only `bitcoin-cli` is taken; nothing else from the release is used.
- **It is a hard runtime dependency, not a convenience.** CLN's own `plugin-bcli` execs it, and so does the `check-synced` health check. Without it `lightningd` exits at startup with `The Bitcoin backend died` and the service crash-loops.
- It talks JSON-RPC to whatever `bitcoind` the user runs, so it does not need to track that package's version. **A new Bitcoin Core release is not a bump on its own: refresh this pin only when `CLN_VERSION` moves.**
- Checksums:
  ```sh
  curl -fsS https://bitcoincore.org/bin/bitcoin-core-<version>/SHA256SUMS | grep -E 'x86_64-linux-gnu.tar.gz|aarch64-linux-gnu.tar.gz'
  ```
- Current pin: `BITCOIN_VERSION` plus the `BITCOIN_SHA256_*` args in the `bitcoin-cli` stage of `Dockerfile`.

### CLN Application (Web UI)

- Upstream: [ElementsProject/cln-application](https://github.com/ElementsProject/cln-application) (published as the `ghcr.io/elementsproject/cln-application` image).
- Latest release tag:
  ```sh
  gh release view -R ElementsProject/cln-application --json tagName -q .tagName
  ```
- Cross-check that the tag's image is published, and read its index digest:
  ```sh
  docker buildx imagetools inspect ghcr.io/elementsproject/cln-application:<version>
  ```
- Current pin: `images.ui.source.dockerTag` in `startos/manifest/index.ts` (`ghcr.io/elementsproject/cln-application:<version>@sha256:<index digest>`).
- On every bump, diff `ALLOWED_METHODS` in the new tag's `apps/backend/source/controllers/lightning.ts` against `uiRestrictions` in `startos/utils.ts`, and add any new method except `createrune`. A method missing there is refused by the UI's rune, so that part of the UI fails. `commando-config` keeps any existing UI rune that still passes `getinfo`, so a changed list also needs the old rune replaced on update, or existing installs keep it.

### CLBOSS

- Upstream: [ZmnSCPxj/clboss](https://github.com/ZmnSCPxj/clboss).
- Latest release tag:
  ```sh
  gh release view -R ZmnSCPxj/clboss --json tagName -q .tagName
  ```
- If no GitHub release is published for the bump, fall back to tags:
  ```sh
  gh api repos/ZmnSCPxj/clboss/tags --jq '.[0].name'
  ```
- Current pin: commit checked out in the `clboss/` git submodule. Inspect with `git -C clboss describe --tags --always`.

### xrebalance

- Upstream: [ksedgwic/xrebalance](https://github.com/ksedgwic/xrebalance), the rebalance executor CLBOSS 0.17+ drives. It is loaded only while CLBOSS is enabled, so it moves with CLBOSS: CLBOSS 0.17.0 requires xrebalance v0.4.5 or later, and a CLBOSS bump should check its upgrade notes for a newer minimum.
- No GitHub releases are published; take the latest tag:
  ```sh
  gh api repos/ksedgwic/xrebalance/tags --jq '.[0].name'
  ```
- Current pin: commit checked out in the `xrebalance/` git submodule. Inspect with `git -C xrebalance describe --tags --always`.

### TEOS (watchtower)

- Upstream: [talaia-labs/rust-teos](https://github.com/talaia-labs/rust-teos).
- The newest release, `v0.2.0`, is from 2023 and the pin sits well past it on `master`, so move the pin along `master` and check any candidate is a descendant of the current one:
  ```sh
  git -C rust-teos ls-remote origin HEAD
  git -C rust-teos merge-base --is-ancestor HEAD <candidate> && echo "safe to advance"
  ```
- Current pin: commit checked out in the `rust-teos/` git submodule. Inspect with `git -C rust-teos describe --tags --always` — the `-N-g<sha>` suffix is how far ahead of the last release it is.

### Sling

- Upstream: [daywalker90/sling](https://github.com/daywalker90/sling) (consumed as a prebuilt release binary).
- Latest release tag:
  ```sh
  gh release view -R daywalker90/sling --json tagName -q .tagName
  ```
- Current pin: `ARG SLING_VERSION=v<version>` and its `SLING_SHA256_*` checksums in the `sling` stage of `Dockerfile`.

## Applying the bump

For lightningd and every plugin, read the release's new RPC methods against `adminDeniedMethods` in `startos/utils.ts`. The admin rune allows every method not listed there, so add any that runs code, changes node configuration, exposes or derives secrets, manages runes, or lets a caller choose the method that runs. Changing the set replaces every install's admin rune on its first start. The release notes must tell users to restart RTL and reconnect wallets set up with Show CLNrest Connection.

**Whatever you bump, check each new method that lightningd or a bundled plugin registers with a name starting `list` or `get`, and each such name a plugin checks runes against without registering it, as CLNrest does `listclnrest-notifications` for its websocket.** Create Rune's Read-only allows it with no change here, so it must not change anything or return a secret or another app's request, as `getlog`, that websocket and `listinvoicerequests` do. To shut one out, add a `method/<name>` restriction to `readOnlyPreset` in `startos/actions/generateRune.ts`, add it to the exclusions the action's Permissions description lists in every locale, and tell users in the release notes to run **Revoke All Runes**: Read-only runes issued earlier admit every `list*` and `get*` method they don't name.

### lightningd

- Update `CLN_VERSION` and both `CLN_SHA256_*` args in the `lightningd-tarball` stage of `Dockerfile`, taking the hashes from the GPG-verified `SHA256SUMS` for the `Ubuntu-22.04` tarballs. That build's glibc runs on the bookworm final stage, which is what every other binary in the image is compiled against — check that still holds if you move to a different tarball.
- **If the release has no arm64 tarball**, arm64 builds from source: set `CLN_SRC_SHA256` to the manifest's hash for `clightning-<tag>.zip`, leave `CLN_SHA256_ARM64` empty, and point `lightningd-dist-arm64` at `lightningd-source`. When arm64 tarballs are published again, fill in `CLN_SHA256_ARM64` and point it back at `lightningd-tarball`.

### bitcoin-cli

- Only alongside a lightningd bump. Update `BITCOIN_VERSION` and both `BITCOIN_SHA256_*` args in the `bitcoin-cli` stage of `Dockerfile`.

### CLN Application (Web UI)

- Bump the `dockerTag` for the `ui` image in `startos/manifest/index.ts` to `ghcr.io/elementsproject/cln-application:<new version>@sha256:<index digest>`, taking the digest from the cross-check above.

### CLBOSS

- `cd clboss && git fetch --tags && git checkout <new ref> && cd .. && git add clboss`.

### xrebalance

- `cd xrebalance && git fetch --tags && git checkout <new tag> && cd .. && git add xrebalance`. It builds in the `builder-rust` stage with `cargo install --locked --path`, so a tag whose `Cargo.lock` is out of date fails the build rather than resolving new dependencies.

### TEOS

- `cd rust-teos && git fetch --tags && git checkout <new ref> && cd .. && git add rust-teos`.
- Check each **Retire when** in [patches/README.md](patches/README.md). Delete a patch the new pin absorbs, along with its section; re-derive one whose context changed. A stale or absorbed patch fails the build.

### Sling

- Update the `SLING_VERSION` ARG in `Dockerfile` to the new release tag (including the leading `v`), and both `SLING_SHA256_*` args to the `x86_64-linux-gnu` and `aarch64-linux-gnu` tarballs' digests (`gh release view <tag> -R daywalker90/sling --json assets`), checked against a `sha256sum` of the downloaded files.
