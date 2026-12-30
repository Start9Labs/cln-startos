<p align="center">
  <img src="icon.svg" alt="Core Lightning Logo" width="21%">
</p>

# Core Lightning on StartOS

> Everything not listed in this document should behave the same as upstream
> Core Lightning. If a feature, setting, or behavior is not mentioned here, the
> upstream documentation is accurate and fully applicable — see the
> Documentation section of `instructions.md` for links.

[Core Lightning](https://github.com/ElementsProject/lightning) is a Lightning Network node implementation. This package bundles extra plugins, runs a web UI alongside it, and can act as — or subscribe to — a BOLT13 watchtower.

- **Upstream repo:** <https://github.com/ElementsProject/lightning>
- **Wrapper repo:** <https://github.com/Start9Labs/cln-startos>

---

## Table of Contents

- [Image and Container Runtime](#image-and-container-runtime)
- [Volume and Data Layout](#volume-and-data-layout)
- [File Models](#file-models)
- [Dependencies](#dependencies)
- [Network Access and Interfaces](#network-access-and-interfaces)
- [Installation and First-Run Flow](#installation-and-first-run-flow)
- [Actions](#actions)
- [Tasks](#tasks)
- [Health Checks](#health-checks)
- [Backups and Restore](#backups-and-restore)
- [Limitations and Differences](#limitations-and-differences)
- [Quick Reference for AI Consumers](#quick-reference-for-ai-consumers)

---

## Image and Container Runtime

The node image is built here on slim Debian; the web UI image is pulled as published. Core Lightning comes from the signed release artifacts, not the `elementsproject/lightningd` image. The `lightningd-dist` stage picks binaries or source per architecture; 26.12.1 uses the signed source zip to carry the [rune authorization patch](patches/README.md#lightningd). Both stages pin checksums from the release's signed manifest. `bitcoin-cli` is pinned and checksummed the same way in the `bitcoin-cli` stage, because `plugin-bcli` and the `check-synced` health check both exec it.

| Property      | Value                                                                                             |
| ------------- | ------------------------------------------------------------------------------------------------- |
| Images        | Built from `Dockerfile` on `debian:bookworm-slim`, plus `ghcr.io/elementsproject/cln-application` |
| Architectures | x86_64, aarch64 — both images declare `emulateMissing: true`                                      |
| Entrypoint    | `lightningd` with an explicit config path; the UI runs its own server                             |

The final stage also installs `wireguard-tools`, `iptables` and `iproute2` for the tunnel the hidden Clearnet VPN action brings up, and the manifest sets `virtualNetworking` so the container can create its interface. Four plugins are dropped into the plugin directory at build time: **CLBOSS** (automated channel management), **xrebalance** (the rebalance executor CLBOSS drives) and **watchtower-client**/**teosd** from rust-teos (BOLT13 watchtower, both client and server) are compiled from their git submodules (rust-teos with the fixes in `patches/`, each listed in its README), and **sling** (rebalancing) is an upstream release binary pinned by `SLING_VERSION` in the `Dockerfile` and checked against a per-architecture SHA-256. Nothing is fetched at runtime, so the image is self-contained.

| Subcontainer          | Purpose                                                                                                                   |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `lightning-sub`       | `lightningd`, the watchtower server, and every oneshot — the one to `attach` to                                           |
| `cln-application-sub` | The web UI, which talks to the node over commando with its restricted rune; it mounts only `main`'s `ui/` and `data/app/` |

## Volume and Data Layout

Two volumes.

| Volume   | Mount Point        | Purpose                                                                                                                                |
| -------- | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| `main`   | `/root/.lightning` | The lightning directory: `config`, the node's `hsm_secret` and channel database, the UI's own data, the watchtower's, and `store.json` |
| `public` | `/mnt/public`      | What dependent services connect with, one subdirectory per tier, including the RPC socket. Not backed up                               |

**Dependents mount a tier of `public`, never `main`**, which holds `hsm_secret`. The tiers:

| Tier       | Holds                                                                | Kept by                                                                                   |
| ---------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `rpc`      | `lightning-rpc`, the node's RPC socket — full control                | `lightningd` itself: `rpc-file` is enforced to `/mnt/public/rpc/lightning-rpc`            |
| `grpc`     | `ca.pem`, `client.pem`, `client-key.pem` — full control              | `export-credentials`, copied from the cln-grpc plugin's files in `bitcoin/` on each start |
| `admin`    | `.commando-env` — the admin rune and the node id                     | `commando-config`                                                                         |
| `invoice`  | `rune` — creating and looking up invoices only, for use over CLNRest | `export-credentials`                                                                      |
| `payments` | `rune` — invoicing and paying only, for use over CLNRest             | `export-credentials`                                                                      |
| `readonly` | `rune` — reading only, for use over CLNRest                          | `export-credentials`                                                                      |

The invoice rune is restricted to `invoice` and `listinvoices` (`invoiceRestrictions` in `startos/utils.ts`): it cannot spend, but it can read every invoice on the node. The payments rune is restricted to `listfunds`, `invoice`, `pay`, `listinvoices`, `listpays` and `waitanyinvoice` (`paymentsRestrictions` in `startos/utils.ts`). The readonly rune is restricted to `getinfo`, `listfunds`, `listpeerchannels`, `listtransactions`, `listinvoices` and `listpays` (`readonlyRestrictions`): the node's identity, on-chain funds and transactions, channels, and invoice and payment history. On each start `export-credentials` keeps each of these runes if `checkrune` still accepts it and mints a new one otherwise. `commando-config` keeps an admin rune only if it is valid for this node and has the current policy. After **Revoke All Runes** dependents get fresh runes at the next start. A dependent that reads its rune only when it starts, such as Ride The Lightning, needs a restart to pick up the new one. Every copy is written to a temporary file and renamed into place, so a dependent never reads a partial file.

Only Bitcoin's `public` volume is mounted, **read-only** at `/mnt/bitcoin`, which is how both `lightningd` and the watchtower read its RPC cookie without a password ever being stored; the rest of Bitcoin's data directory is not visible.

With **Database Replica** on, the chosen shared volume is mounted read/write at `/mnt/db-replica` in `lightning-sub`, and `lightningd` gets `--wallet=sqlite3:///root/.lightning/bitcoin/lightningd.sqlite3:/mnt/db-replica/<node id>/lightningd.sqlite3`: it writes every database change to both files synchronously, and stops if a write to the replica fails. The per-node folder keeps two nodes' replicas on one volume apart; each start creates it if missing, so a wiped or replaced drive gets a new replica. The manifest declares `sharedVolumes` for this alone.

The watchtower client's own database is deliberately relocated onto this volume. Upstream defaults it to the user's home directory, which is not persistent here, and the effect of leaving it there is silent: the client would re-key and forget every registered tower on each container rebuild.

## File Models

Four models. One is the node's own configuration, one is the web UI's, one is the watchtower's, and one is StartOS-side state.

| File                    | Format | Modelled                | Written by                                                                  |
| ----------------------- | ------ | ----------------------- | --------------------------------------------------------------------------- |
| `/config`               | INI    | Yes — `FileHelper.raw`  | Every init, the config actions, and `watchHosts` on address changes         |
| `/store.json`           | JSON   | Yes — `FileHelper.json` | Every init, the watchtower, rescan and replica actions, `main`, and restore |
| `/data/app/config.json` | JSON   | Yes — `FileHelper.json` | Every init, and the Create/Reset UI Password action                         |
| `/.teos/teos.toml`      | TOML   | Yes — `FileHelper.toml` | Every init                                                                  |

### config

**Enforced** — rewritten whenever the package writes the file: `network`, `bitcoin-datadir`, `bind-addr`, `grpc-port`, `grpc-host`, `rpc-file`, and `clnrest-protocol`. `bitcoin-rpcuser` and `bitcoin-rpcpassword` are modelled as "must be absent" and deleted if present, because authentication is by the cookie read through the mount.

`clnrest-protocol` is the one enforced value that is an override rather than a constant: **upstream defaults CLNrest to HTTPS, and this package forces plaintext.** A Tor onion address already encrypts, and wallets reaching the node that way cannot validate a StartOS-issued certificate; LAN and clearnet callers still get TLS, terminated by StartOS at the edge. See [Network Access and Interfaces](#network-access-and-interfaces).

**Derived, and rewritten whenever the underlying address changes:** `proxy` (Tor's SOCKS address, written as the server's bridge IP because lightningd will not resolve a proxy hostname while Tor Only is on), `announce-addr` (the onion and public addresses published on the peer interface, or your custom external host in place of the IPs), and `bitcoin-rpcconnect` / `bitcoin-rpcport`. Editing any of these by hand does not stick.

Everything else — alias, colour, fee policy, channel minimums, the Bitcoin retry timeout, the plugin selection, CLBOSS's tuning, the experimental flags — is yours, through the config actions. The only override install makes is switching `clnrest` on.

One interaction is worth knowing because it produces a state neither setting explains alone: a **custom external host is dropped rather than written while Tor Only is enabled**. `always-use-proxy` disables lightningd's DNS resolution, and an `announce-addr` it cannot resolve is a fatal startup error rather than a warning — so the package omits it and raises a health check saying so.

### store.json

`watchtowerServer`, `watchtowerClients` and `watchtowerLabels` are the watchtower configuration — the labels are kept apart from the tower URIs, keyed by tower id, so renaming a tower does not restart the node — `customExternalHosts` the user-managed announced address overrides, `clearnetVpn` the Clearnet VPN's WireGuard configuration and companion-managed public address (kept verbatim; `vpn/wg0.conf` is generated from it on every start and never hand-edited), `uiPasswordSet` whether the user holds a UI password (absent on installs that predate it, where init derives it from `config.json`), `dbReplica` the shared volume id and node id of the database replica (`null` when off), and `rescan` and `restore` are one-shot request flags.

Those two flags are deliberately **not** cleared when `main` reads them. A session where `lightningd` never comes up must not consume a request, or it vanishes silently — which is how a rescan requested during a crash loop used to be lost. A oneshot clears them only once the node answers RPC, and `main` ignores that clearing write so it does not bounce the service.

### config.json and teos.toml

The web UI's `config.json` carries its display preferences and its password hash, in cln-application's own `scrypt$16384$<salt>$<key>` format. It never holds an empty password: upstream lets any visitor set the first one, so init replaces an empty password with an unusable hash until the user runs Create UI Password. `teos.toml` is entirely enforced apart from Bitcoin's address, which is derived like the node's: every port, bind address, and subscription parameter is a fixed value, so the watchtower is not configurable from here.

## Dependencies

One, and it is required.

| Dependency | Kind      | Health checks               | Mount                                 | Why                                     |
| ---------- | --------- | --------------------------- | ------------------------------------- | --------------------------------------- |
| Bitcoin    | `running` | `bitcoind`, `sync-progress` | `public` at `/mnt/bitcoin`, read-only | Chain data over RPC, and the RPC cookie |

Both health checks are required, not just "running": a node that is up but still syncing cannot serve a Lightning node correctly, and the sync state is surfaced again in this package's own [`check-synced`](#health-checks).

Bitcoin's RPC address is resolved from its own binding over the service bridge, so nothing is configured by hand and a Bitcoin update does not move it. When Bitcoin is absent the address keys are cleared rather than left stale, and `lightningd` fails to connect until it returns.

The node additionally **restarts when Bitcoin writes a replacement RPC cookie**, but not when the cookie merely disappears — an absent cookie means Bitcoin is down, and stopping `lightningd` at that moment hangs its shutdown.

## Network Access and Interfaces

Three interfaces always, and two more depending on what is enabled.

| Interface       | Id           | Type | Port | Present                                     |
| --------------- | ------------ | ---- | ---- | ------------------------------------------- |
| Web UI          | `ui`         | ui   | 4500 | always                                      |
| Peer            | `peer`       | p2p  | 9735 | always                                      |
| gRPC            | `grpc`       | api  | 2106 | always                                      |
| CLNrest         | `clnrest`    | api  | 3010 | when CLNrest is enabled (it is, at install) |
| TEOS Watchtower | `watchtower` | api  | 9814 | when the watchtower server is enabled       |

The peer, gRPC and watchtower ports are forwarded over TCP only.

**gRPC is forwarded as a plain TCP port, with no StartOS TLS listener in front of it.** The plugin performs its own mutual TLS, and its certificate names only `cln` and `localhost`, so every client that verifies it sends `cln` as the TLS server name whatever address it dials. A terminating listener would present the device certificate and strip the client's; a passthrough listener routes by server name and refuses one that is not an address of the interface, which `cln` never is. The binding is a raw forward deliberately — either TLS arrangement would look correct and refuse every client.

**CLNrest's address carries no credential.** Any installed service can read another's exported interfaces, query string included, so the admin rune is handed out only by the **Show CLNrest Connection** action. The interface's scheme is overridden to `clnrest+https` or `clnrest+http` so that a wallet reading the scheme knows which transport to use — a bare `clnrest://` is assumed to be TLS, which would be wrong for the Tor address.

## Installation and First-Run Flow

Install seeds the four models and switches CLNrest on — there is no wizard, and no credential is asked for. The service remains stopped until the user starts it; `lightningd` then creates `hsm_secret` on its first start.

The setup the package performs is its runes, starting with the web UI's credentials. The `commando-config` oneshot writes `main/ui/.commando-env` with the node's public key, a rune restricted to the methods cln-application's backend forwards (`uiRestrictions` in `startos/utils.ts`), and an invoice rune restricted to `invoice` and `listinvoices` (`invoiceRestrictions`), which the UI's Connect Wallet screen offers. It keeps each rune while the node's identity is unchanged and `checkrune` still accepts it; it blacklists a UI rune that would allow `blacklistrune` (one minted without method restrictions) and replaces any rune that fails. The UI's own connect URLs therefore carry the restricted rune, not full access. The UI cannot start until the oneshot has run.

For dependent services such as RTL, and for Show CLNrest Connection, the same oneshot writes `public/admin/.commando-env` with the admin rune. It can spend funds, but the methods in `adminDeniedMethods` (`startos/utils.ts`) are denied. `getlog` is among them, because CLNrest logs every call's parameters, other apps' runes included. The wallet's block-watcher callbacks require local RPC access; no rune grants access to them. On each start the oneshot checks the saved rune with `checkrune`, which also records it in a database that lacks it, such as one recovered without a replica, so a replacement never reuses its id. It keeps the rune if it is valid and its restrictions, which a rune carries in plain text, are exactly `adminRestrictions`; it blacklists a valid rune whose restrictions differ, and replaces either.

The ordering that matters is Bitcoin's: the node starts, but `check-synced` reports Bitcoin's progress and then its own until both are caught up, which on a fresh Bitcoin node is the length of an initial block download.

## Actions

Twenty-four actions. Three configure the node, three concern the watchtower, four drive CLBOSS, three handle payments, two keep and restore the channel database's replica (one of them hidden), one is hidden and exists for a companion package, and the rest are credentials, recovery and information.

### Configuration — General Settings, Plugins, Experimental Features

Three actions writing `/config`, grouped together. Each writes only the fields it presents, costs seconds plus a restart, and is safe to re-run — the forms are pre-filled from the current file.

- **General Settings** carries node identity, fee policy, channel minimums, Tor Only, the custom external host, and `bitcoin-retry-timeout` — how long `plugin-bcli` retries a failing `bitcoin-cli` call before `lightningd` exits with `The Bitcoin backend died` (upstream default 60 seconds, which also raises the RPC client timeout to match). One combination produces a visible consequence rather than an error: Tor Only with a custom external host drops the host and raises a health check. Its Auto-clean group sets, in days, the ages at which CLN's built-in `autoclean` plugin deletes failed forwards, failed payments, expired invoices and network events (`autoclean-failedforwards-age`, `-failedpays-age`, `-expiredinvoices-age`, `-networkevents-age`). An empty field leaves the key out of `config`, so upstream's default applies: kept forever, except network events at 30 days. Succeeded forwards, succeeded payments and paid invoices are not exposed, since fee and accounting tools read that history. `lightning-cli setconfig` writes these keys to `config.setconfig` (pulled in by an `include` line it appends to `config`), where they override `config`: the form pre-fills from there, and saving comments them out of `config.setconfig` and writes them to `config`, restarting the node. The form rejects ages greater than the time elapsed since the Unix epoch; otherwise CLN’s cleanup cutoff would wrap and delete the whole category. Package upgrades and other actions leave the configured ages unchanged.
- **Plugins** selects which of the built-in plugins load, and carries CLBOSS's tuning.
- **Experimental Features** exposes upstream's experimental flags, which are not standardized across implementations and may break between releases. Its dual-funding amounts are written to the `funder-*` options as bare numbers, which the funder plugin reads as satoshis; the lease's `channel-fee-max-base-msat` is the one amount in millisatoshis.

### Watchtower Server, Watchtower Info, Watchtower Client Info

**Watchtower Server** turns this node into a BOLT13 tower for others, which starts the `teosd` daemon and publishes an interface. It also registers and de-registers the towers **this** node subscribes to: a tower removed from the list is abandoned on the next start. Once the client has been enabled, `watchtower-client` stays in the config's `plugin` list even after the last tower is removed — it is the only source of `abandontower`, so removing it would strand the registrations it still holds in `watchtowers_db.sql3`.

Each subscribed tower is stored as the user typed it and parsed by `startos/actions/watchtower/towerUri.ts` into the tower id, host, and port that the `watchtower-client` oneshot passes to `registertower` as the `tower_id`, `host` and `port` keywords. The host keeps any `https://` prefix, which is what makes the plugin talk TLS to that tower; `lightning-cli` would send a bare IPv4 host as a JSON number, so the host is passed pre-quoted. The same module reconstructs the address `listtowers` reports a tower under, so that an entry written without a port or scheme matches the tower already registered instead of being abandoned and re-registered on every start.

Each tower takes an optional label, stored in `watchtowerLabels` against the tower id parsed from its URI and shown by Watchtower Client Info and the `watchtowers` health check. A label change alone does not restart the node.

- **What it changes:** `watchtowerServer`, `watchtowerClients` and `watchtowerLabels` in `store.json`, and through the first two the daemon chain and the exported interfaces.
- **Cost:** seconds, then a restart.
- **Repeat safety:** safe both ways.

**Watchtower Info** and **Watchtower Client Info** are read-only, available only while running, and each is hidden unless the corresponding side is enabled: the first reports this node's tower identity, the second the towers it is subscribed to. When the underlying `teos-cli gettowerinfo` or `lightning-cli listtowers` fails, the result shows its error output in a copyable field.

### Show CLNrest Connection

Shows the URL of each enabled, non-local CLNrest address (LAN, Tor, domains) with `?rune=` and the admin rune from `public/admin/.commando-env` appended, one masked, copyable, QR-scannable field per address. This is the connection string Zeus and similar wallets take.

- **Visibility:** disabled with a reason while CLNrest is off in Plugins.
- **Availability:** only while Core Lightning is running. The action checks that the saved rune has exactly `adminRestrictions` and uses `showrunes` to confirm that it belongs to the current node and has not been revoked. If either check fails, it reports that CLNrest is not ready.
- **Repeat safety:** read-only. `commando-config` replaces a revoked admin rune on the next start.

### Create Rune, Revoke All Runes

**Create Rune** mints an access credential for an external application, with the permissions chosen in its form:

- **Read-only** — Core Lightning's built-in `readonly` set less what would hand an app other apps' secrets: any `list*` or `get*` command and `summary`, except `listdatastore`, `getlog` (CLNrest logs each call's parameters) and `listinvoicerequests` (invoice requests anyone can redeem). CLNrest's websocket, which carries each new invoice's preimage, checks runes against `clnrest-notifications`, which the set does not match.
- **Custom restrictions** — a JSON array of restrictions as `createrune` takes them, the argument an app's own `lightning-cli createrune restrictions='…'` recipe carries. The action refuses anything but a non-empty array of non-empty arrays of strings: `[]` would mint an unrestricted rune, and Core Lightning stores a rune with an empty restriction that crashes `lightningd` whenever `showrunes`, which Revoke All Runes runs, reads it back. Core Lightning validates the restrictions themselves, and its error is what the action shows.
- **Unrestricted** — full control of the node, funds included.

Available only while running; each run produces a new rune and does not affect existing ones.

**Revoke All Runes** invalidates runes through the highest ID recorded in the node's database. The web UI's and the `public/admin`, `public/invoice`, `public/payments` and `public/readonly` runes are normally in that range and are regenerated automatically when the action restarts the node. Run it when a credential may have been exposed. It is not selective — that is the point of it — so every app given a rune by hand, from Create Rune, Show CLNrest Connection or the web UI's Connect Wallet screen, must be reconnected with a new one afterwards. Runes missing from a restored database may still work.

If `createrune`, `showrunes` or `blacklistrune` fails, either action shows the error output in a copyable field.

### Display BIP-39 Seed

Shows the 12 seed words backing the on-chain wallet, for disaster recovery, as a numbered grid of three rows in a masked, copyable field. Note what it is not: the seed alone cannot recover channel funds.

- **Visibility:** hidden entirely when no wallet exists yet, and shown as disabled with an explanation on a node whose wallet predates BIP-39 seeds — such a wallet cannot be given one, and moving the funds to a fresh install is the only route.
- **Repeat safety:** read-only.

### Rescan Blockchain

Re-scans the chain for wallet outputs. Run it after recovering without a database replica, or when an on-chain balance is missing.

- **Input:** a depth from the tip, or an absolute block height written with a leading hyphen.
- **What it changes:** sets the `rescan` request flag, which the next start turns into a `lightningd` argument and then clears.
- **Cost:** hours. `check-synced` stays red for the duration; leave the node and Bitcoin running.
- **Repeat safety:** safe to re-run. Because the flag is only consumed once the node answers RPC, a request survives a failed start rather than being silently dropped.

### Database Replica

Keeps a continuous copy of the channel database on a shared volume, so that a restore can resume the node rather than force-close its channels. Only while running.

- **Input:** a shared volume, or Off. Only volumes Core Lightning has been granted read/write access to and that sit on an attached drive (`kind` `disk`) are offered. `local` volumes are refused because they share the server's data drive — a volume restored from a StartOS backup also comes back as `local`, and is a stale snapshot — and `network` shares are refused because SQLite over SMB is untested here and upstream recommends NFSv4. The condition is `replicaCapable` in `startos/channelDatabase.ts`.
- **What it changes:** reads the node id from `getinfo` (or the stored one, if `lightningd` is down), creates `<node id>/` on the volume, and stores `dbReplica`. Off stores `null` and leaves the replica files where they are. Either way the node restarts.
- **Consequence:** while it is on, Core Lightning does not run without the replica, and runs at the drive's speed: every database write waits for it. Whenever the replica's `data_version` differs from the main database's (a new replica; one left a transaction behind because its drive went away or its grant was revoked while the node ran; or one the node ran without, with Database Replica off or set to another volume), `lightningd` copies the whole database over it before its RPC comes up, and while the RPC is down the `lightningd` check adds that a new or out-of-date replica takes a full copy; for a 506 MB database on a USB 2 stick that took 8 to 12 minutes. If the grant is revoked or made read-only, or the drive is unavailable, `main` starts no daemons and the `db-replica` health check says why; turning the replica off, or choosing another volume, starts the node again.
- **Repeat safety:** safe. A replica left by an earlier session is overwritten from the main database when the node starts.
- **Warning:** the replica is a plain copy of `lightningd.sqlite3`. It holds the full text of every rune the node has issued (the `runes` table), including the admin rune, and the node's payment history, so anyone holding the drive can use those runes against the node over commando or CLNrest. It does not hold `hsm_secret`, so revoking the runes closes that path. The drive is a second copy of what the server's own data drive holds, but one that can be lost apart from the server, so the action's warning tells the user to keep it as secure as the server itself and, if it is lost, to choose Off, then run Revoke All Runes once the node is back up and reconnect affected apps with new runes. Revoke All Runes needs `lightningd`'s RPC, and with the replica drive missing `main` starts no `lightningd`; Off stores `null` without contacting `lightningd`, so it clears the block.

### Restore Database from Replica — hidden

Raised as a **critical** task after a restore of a node that kept a replica, or when the main database is missing or empty while a replica is configured. Only while stopped. Neither choice runs over a populated main database.

- **From replica:** select a granted read/write `disk` volume and confirm that no copy of the node has run since the replica was last written. There is no default volume: IDs can change across servers, and more than one drive can hold a copy of the same node. The action reads a non-empty `<node id>/lightningd.sqlite3` and any `-journal` or `-wal` from the read-only mount. It stages them on the main volume, saves the selected volume and clears `restore` before committing the staged copy. An interrupted action can be retried while the task holds the node stopped. On startup the package installs the staged sidecars and database, without replacing a populated main database.
- **Without replica:** clears staged files and orphaned sidecars, stores `dbReplica` as `null`, sets `restore` and raises Rescan Blockchain. The force-closing recovery in [Backups and Restore](#backups-and-restore) runs.

### Create UI Password / Reset UI Password

Generates a 22-character web UI password, applies scrypt to its lowercase SHA-256 hex digest (matching the browser's login submission), writes that hash to `config.json`, sets `uiPasswordSet`, and shows the password once (masked, copyable). Named Create until a password is set, Reset afterwards, when it asks for confirmation. Sessions the UI has already issued live in its memory and stay valid until Core Lightning restarts. It does not touch the node, its runes, or any external application's access.

### Delete Gossip Store

Deletes the network gossip database, which the node rebuilds from peers. Run it if gossip is suspected corrupt.

- **Availability:** only while stopped, since the file is open in use. Asks for confirmation before running.
- **Cost:** the node re-learns the network graph after starting, which takes time and affects routing until it does.
- **Repeat safety:** idempotent.

### Clearnet VPN — hidden

Not user-facing, and raised as a task by a companion package with its tunnel configuration and public address filled in. Its only known uses are the TunnelSats community package and running it by hand with some other WireGuard configuration, which is unsupported. It is not how a node is made reachable or routed: inbound reachability comes from addresses on the node's StartOS interfaces, and outbound traffic leaves through the gateway StartOS selects for it. It stores the companion-managed address separately from `customExternalHosts`; `watchHosts` announces both without overwriting addresses the user configured. It also turns Tor Only off, since Tor Only would suppress the announcement and proxy the clearnet peers the tunnel exists for. Costs a restart. A new configuration replaces the tunnel; an empty one turns it off and drops only the address it had advertised. Safe to repeat.

### Decode Invoice, Pay Invoice, Receive Payment

Grouped under Payments. **Decode Invoice** runs `lightning-cli -k decode string=<invoice>` on a pasted BOLT11 invoice and pays nothing: it returns the amount (or that the invoice is amountless), payee, description (its hash when the invoice commits to one instead), creation and expiry times, network (from the invoice's currency) and payment hash, and its message says whether the invoice has expired. Text that does not begin with `ln` (after an optional `lightning:` prefix, in either case) is refused before lightningd is asked, and a BOLT12 offer or invoice is refused with a message saying so, since Pay Invoice pays only BOLT11. Only while running. Read-only and safe to repeat. Pay Invoice uses the same decode, so it refuses BOLT12 the same way.

**Pay Invoice** pays a BOLT11 invoice from the node's own funds: paste the invoice, whether its amount is stated in it or entered here — an invoice that leaves the amount open requires one, one that states it refuses one — and the most it may spend in routing fees as a percentage. The form does not submit until the user ticks an acknowledgement that they decoded the invoice, with Decode Invoice or another tool, and confirmed its amount and destination. It starts unticked every time, and StartOS never applies a prefill or task value to it. A task may preset only the invoice: the prompt refuses to open for one whose prefill sets the amount, fee or acknowledgement to anything but its default (as stated in the invoice, 1 %, unticked). A task-prefilled invoice is decoded before the prompt opens, displays its amount and destination, and cannot be edited; execution rejects an invoice that differs from the reviewed one. It then pays with a 60-second retry window and returns the amount, fee, description, destination and preimage. Any other outcome, a timeout included, is settled by `listpays bolt11=<invoice>`: a completed payment is reported as sent; a pending one, or one whose status cannot be confirmed (the listing fails, or `pay` was cut off), returns **Payment pending** with the payment hash, since an in-flight HTLC can still settle; and only a listing with nothing complete or pending, after `pay` exited normally, returns lightningd's reason. Running it again with the same invoice is safe and reports the final result. Only while running. Not idempotent — running it twice pays twice if the invoice allows it, which a single-use BOLT11 does not. A companion service can raise it as a task with the invoice filled in, so a payment it needs is one reviewed prompt; the node never hands out a rune for it.

**Receive Payment** creates a BOLT11 invoice for this node: an optional amount (none makes an amount-less invoice the payer fills in), an optional description carried in the invoice, and an expiry in hours, default 24. Runs `lightning-cli invoice` under a generated `startos-<uuid>` label; lightningd chooses the route hints. Returns the invoice as text and QR code, plus the payment hash. Only while running. Safe to repeat — each run registers a new invoice and nothing is charged.

### Node Info

Read-only, running only: the node's identity and current state.

### CLBOSS — Status, Ignore On-chain Funds, Resume On-chain Management, Unmanage Peer

Grouped under CLBOSS, running only, and disabled with a reason unless CLBOSS is enabled in Plugins. Each runs one `clboss-*` RPC command and changes nothing outside CLBOSS's own database.

CLBOSS rebalances only through the **xrebalance** plugin, so the Plugins action loads and unloads the two together, and the 26.6.10:9 migration adds xrebalance to a config that already loads CLBOSS, on an update or a restore of an older backup. `clboss-rebalance-mode` is left at its default. xrebalance keeps no files: what it learns from rebalance attempts goes into a persistent askrene layer (`xrebalance`) inside lightningd's database, so like the channel database it is not backed up, which costs nothing since its constraints expire after six hours by default.

- **CLBOSS Status** summarizes `clboss-status`: version, connectivity, its low/high fee judgment, whether on-chain funds are being ignored and until when, the channel-candidate count, the unmanaged peers with their tags, and the swap totals from `swap_report`. Read-only.
- **Ignore On-chain Funds** runs `clboss-ignore-onchain` for a number of hours (default 24), so on-chain funds can be spent or put into channels by hand. CLBOSS resumes by itself when the time runs out; re-running extends it.
- **Resume On-chain Management** runs `clboss-notice-onchain`, after asking for confirmation. Idempotent.
- **Unmanage Peer** runs `clboss-unmanage` with a node id and any of the `lnfee`, `open`, `close` and `balance` tags; selecting none returns the peer to full management. It replaces that peer's tags rather than adding to them, and CLBOSS Status is where the current set is read back.

## Tasks

The package raises Create UI Password until the user has a UI password, Rescan Blockchain on the emergency-recovery path, and Restore Database from Replica after a restore of a node that kept a replica; a companion package can raise the hidden Clearnet VPN action as another.

| Task                          | Severity    | Raised when                                                                                                                    | Cleared when                                                         |
| ----------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------- |
| Create UI Password            | `important` | On init while `uiPasswordSet` is false or `config.json` has no password                                                        | The action runs                                                      |
| Rescan Blockchain             | `important` | On entering emergency recovery without a replica                                                                               | The action runs                                                      |
| Restore Database from Replica | `critical`  | After restoring a backup with `dbReplica` set, or when the configured replica has no populated main database or staged restore | The action runs                                                      |
| Clearnet VPN                  | `important` | Only when a companion package raises it with a tunnel for this node                                                            | The stored configuration matches what the companion package proposes |

Restore Database from Replica is `critical` so the node cannot start on an empty database before the user chooses: `lightningd` started that way would copy the empty database over the replica.

Create UI Password is `important` rather than `critical` because the UI is already locked; blocking start would only take a running node offline. Rescan Blockchain is raised because a node recovering without a replica reports an **on-chain balance of zero** until the chain is rescanned, and nothing else in the interface explains why. `important` rather than `critical`: the node should keep running — indeed it must, for the rescan to proceed.

## Health Checks

Three checks are always present, with six more for conditional features or recovery states.

| Check                  | Displayed                     | Method                                                                    | Present                                   |
| ---------------------- | ----------------------------- | ------------------------------------------------------------------------- | ----------------------------------------- |
| `lightningd`           | "RPC Interface"               | `lightning-cli getinfo` succeeds within three tries                       | always                                    |
| `cln-application`      | "Web Interface"               | The UI's port is listening                                                | always                                    |
| `check-synced`         | "Synced"                      | `getinfo`'s sync warnings and block height, against Bitcoin's block count | always                                    |
| `watchtower-server`    | "TEOS Watchtower Server"      | `teos-cli gettowerinfo` succeeds                                          | while the watchtower server is enabled    |
| `watchtowers`          | "Watchtowers"                 | `listtowers` status of every subscribed tower                             | while towers are subscribed               |
| `custom-external-host` | "Custom External Host"        | Always fails, with an explanation                                         | while Tor Only and a custom host conflict |
| `vpn-tunnel`           | "Clearnet VPN"                | Age of the tunnel's last WireGuard handshake                              | while a tunnel is configured              |
| `restored`             | "Backup Restoration Detected" | Always fails, with an explanation                                         | after an emergency recovery               |
| `db-replica`           | "Database Replica"            | Succeeds naming the volume, or fails naming the fault                     | while a replica is configured             |

**`check-synced` distinguishes three states**, which is what makes it worth reading: Bitcoin not yet synced, the node catching up to Bitcoin (reported as a block count against Bitcoin's own), and synced. It fails when `lightning-cli` errors on three tries in a row, or when `bitcoin-cli` cannot get the block count from Bitcoin; the message carries the error.

**`watchtowers` reports the towers this node subscribes to**, by label where one is set. It runs after the registration oneshots, succeeds when every tower is `reachable`, is `loading` while any is `temporary_unreachable` (the client is retrying and queuing appointments), and fails when any is `unreachable`, `misbehaving`, `subscription_error`, or not registered at all — typically an onion tower with Tor not running. Whether other nodes can reach this node's own tower cannot be checked from inside; `watchtower-server` only confirms `teosd` answers.

**`vpn-tunnel` reads the tunnel's last handshake.** `starting` until the first one, `failure` once it is more than three minutes old — WireGuard rekeys about every two minutes under traffic. A failing tunnel does not leak: the routing rules the package installs send clearnet traffic nowhere but the tunnel, and drop it if the tunnel's interface goes away, so it is never sent over the ISP connection. The `vpn` oneshot that brings the tunnel up runs before `lightningd` and blocks it if the tunnel cannot be created.

**`db-replica` is the only check when it fails.** With a replica configured, `main` starts no daemons when there is no populated main database or staged restore (it raises Restore Database from Replica), or when the grant is gone, read-only, not on an attached drive, or the drive cannot be mounted. Daemon retries also recheck the main database and go through this guard if it disappears. Otherwise the check succeeds once `lightningd` is up.

**Two checks are deliberate permanent failures**, used as a way to say something the interface has nowhere else to put. `custom-external-host` reports that an announced address is being suppressed by Tor Only, and names both settings to change. `restored` reports that an emergency recovery has happened and that the node should be drained and reinstalled rather than kept in service — a state that is not a fault in the running software but is a serious one for the operator.

## Backups and Restore

The `main` volume is copied wholesale — `sdk.Backups.ofVolumes('main')` — but the exclusions are the substance, because **the channel database is deliberately not backed up.**

- **Excluded:** `lightningd.sqlite3`, its journal and write-ahead sidecars, any staged replica restore, the gossip store, the application log, and the SDK's `.unparseable-*` copies alongside the [managed config files](#file-models). Each backup also deletes these paths from the target, so a copy an earlier backup left there does not survive. The `public` volume is not backed up at all.
- **Included:** `hsm_secret`, `config`, `store.json`, the emergency-recovery file, the watchtower's data, and the UI's settings.

Restoring a Lightning node's channel database is dangerous — a stale copy claims a channel state the network has moved past — so this package does not restore one from a backup. What comes back is the node's identity and enough to recover funds. A node can be resumed only from its [Database Replica](#database-replica), which is current to the last write.

**With a replica configured in the backup**, the restore raises the critical [Restore Database from Replica](#restore-database-from-replica--hidden) task. The node stays stopped until the user chooses. Restoring from the replica skips steps 2, 3 and 4. The replica itself is never part of a service backup: StartOS backs shared volumes up separately, and such a copy restores as a stale `local` volume, which Database Replica refuses. A volume holding only the replica can therefore be left out of StartOS backups; one shared with other services' data still needs backing up.

**What a restore without a replica does, automatically:**

1. The emergency-recovery file is copied aside before anything runs. Upstream's own plugin rewrites that file to describe the _current_ channel set, so the restored copy is the last record able to reconstruct the pre-backup channels, and the copy is never touched again.
2. `emergencyrecover` runs, and a permanently-failing health check appears saying what that means: **all channels will be force-closed**, funds swept on-chain, and the node should be drained and reinstalled afterwards rather than kept.
3. Ten thousand wallet addresses are pre-generated. A restored database restarts the address counter at zero, and the node only recognises addresses within a fixed window past the highest known-used index — so without this, a rescan silently misses outputs beyond the first gap. The window this widens applies to every later rescan too.
4. The [Rescan Blockchain](#tasks) task is raised, because until it runs the on-chain balance reads zero.

Restoring a replica last written by a build that issued an unrestricted admin rune can bring that rune back. This includes 26.6.10:21 and earlier releases and early builds of 26.6.10:22. `commando-config` learns the admin rune only from `public/admin/.commando-env`, which is not backed up, so it never blacklists that one, and nothing tells it apart from an unrestricted rune made with Create Rune; the instructions tell users to run Revoke All Runes.

The rune blacklist lives in the channel database, so a restore without a replica clears it, and Core Lightning accepts any rune derived from the restored `hsm_secret`. Every revoked rune works again, the admin rune this package replaced included. Revoke All Runes blacklists ids up to the highest one `showrunes` lists. After the restore that list holds only runes used or minted since, and new runes reuse low ids, so any rune issued before the restore with a higher id stays valid.

## Limitations and Differences

1. **A restore is a recovery, not a resumption**, unless Database Replica was on. Without a replica, channels are force-closed by design; plan to sweep the funds and reinstall.
2. **The channel database is excluded from backups**, deliberately.
3. **CLNrest is served as plaintext by the node**, with TLS added at the edge for LAN and clearnet only.
4. **gRPC cannot be reached through a StartOS TLS listener**, terminating or passthrough, because the plugin authenticates clients with their own certificates and its own certificate names only `cln` and `localhost`.
5. **A custom external host is incompatible with Tor Only** and is dropped while both are set.
6. **The watchtower is not configurable.** Its ports, bind addresses, and subscription parameters are fixed.
7. **Plugins are those built into the image.** Adding another means changing the image, not dropping a file on the volume.
8. **No riscv64 build**, and on hardware without a native image the aarch64 build runs emulated.
9. **Database Replica accepts only a volume on an attached drive.** The server's data drive and network shares are refused, and the node stops if the drive goes away.
10. **An `hsm_secret` protected by a passphrase cannot be used.** `hsm-passphrase` (formerly `encrypted-hsm`) prompts on a terminal at startup, which the service does not have. A legacy encrypted secret must be decrypted with `lightning-hsmtool decrypt` before it is copied in.

---

## Quick Reference for AI Consumers

```yaml
package_id: c-lightning
image: ./Dockerfile # on debian:bookworm-slim; plus ghcr.io/elementsproject/cln-application
architectures:
  - x86_64
  - aarch64
subcontainers:
  - lightning-sub # lightningd, teosd, and every oneshot; the one to attach to
  - cln-application-sub # the web UI
volumes:
  main: /root/.lightning
  public: /mnt/public # rpc socket and credentials for dependents, one dir per tier; not backed up
shared_volumes:
  db-replica: /mnt/db-replica # in lightning-sub, only while Database Replica is on; replica at <node id>/lightningd.sqlite3
file_models:
  - /root/.lightning/config
  - /root/.lightning/store.json
  - /root/.lightning/data/app/config.json
  - /root/.lightning/.teos/teos.toml
  - /root/.lightning/vpn/wg0.conf # generated from store.json's clearnetVpn on every start
startos_managed_env_vars:
  - TOWERS_DATA_DIR # lightningd
  - BITCOIN_NETWORK # web UI
  - APP_PROTOCOL # web UI
  - APP_HOST # web UI
  - APP_PORT # web UI
  - APP_CONFIG_FILE # web UI
  - APP_LOG_FILE # web UI
  - LIGHTNING_VARS_FILE # web UI
  - LIGHTNING_WS_PORT # web UI
  - LIGHTNING_REST_PORT # web UI
  - LIGHTNING_REST_PROTOCOL # web UI
  - LIGHTNING_GRPC_PORT # web UI
dependencies:
  - bitcoind # required; its public volume mounted read-only at /mnt/bitcoin
interfaces:
  ui: { type: ui, port: 4500 }
  peer: { type: p2p, port: 9735 }
  grpc: { type: api, port: 2106 } # raw TCP forward; the plugin's own mutual TLS
  clnrest: { type: api, port: 3010 } # when enabled; carries no credential
  watchtower: { type: api, port: 9814 } # when the watchtower server is enabled
actions:
  - config
  - plugins
  - experimental
  - watchtower
  - watchtower-info # hidden unless the server is enabled
  - watchtower-client-info # hidden unless clients are registered
  - clnrest-connection # disabled unless CLNrest is enabled; shows the URLs with the admin rune
  - createrune # only-running; read-only, custom restrictions, or unrestricted
  - revoke-runes
  - display-seed # hidden with no wallet; disabled on a pre-BIP-39 wallet
  - rescan-blockchain
  - reset-password
  - delete-gossip-store # only-stopped
  - node-info
  - clboss-status # only-running; disabled unless CLBOSS is enabled
  - clboss-ignore-onchain # only-running; disabled unless CLBOSS is enabled
  - clboss-notice-onchain # only-running; disabled unless CLBOSS is enabled
  - clboss-unmanage # only-running; disabled unless CLBOSS is enabled
  - decode-invoice # only-running; read-only
  - pay-invoice # only-running; a companion service may raise it as a task
  - receive-payment # only-running
  - clearnet-vpn # hidden; raised as a task by a companion package
  - database-replica # only-running; disk shared volumes only
  - restore-database # hidden, only-stopped; raised as a critical task
tasks:
  - { action: reset-password, severity: important } # until a UI password exists
  - { action: rescan-blockchain, severity: important } # raised after a restore
  - { action: clearnet-vpn, severity: important } # only when a companion package raises it
  - { action: restore-database, severity: critical } # after restoring a node that kept a replica, or with the main DB missing
health_checks:
  - lightningd # displayed "RPC Interface"
  - cln-application # displayed "Web Interface"
  - check-synced # displayed "Synced"
  - watchtower-server # when the watchtower server is enabled
  - watchtowers # while towers are subscribed; per-tower listtowers status
  - custom-external-host # only while Tor Only conflicts with a custom host
  - vpn-tunnel # displayed "Clearnet VPN"; only while a tunnel is configured; last-handshake age
  - restored # only after an emergency recovery
  - db-replica # while a replica is configured; alone, failing, when the replica or the main DB is unusable
```
