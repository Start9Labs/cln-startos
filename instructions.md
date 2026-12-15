# Core Lightning

## Documentation

- [Start9 Bitcoin Guides](https://docs.start9.com/bitcoin-guides/) — connecting wallets and dashboards to a Lightning node on StartOS, and how that node reaches Bitcoin.
- [Core Lightning documentation](https://docs.corelightning.org/docs/) — the upstream operator and developer reference.

## What you get on StartOS

- A **Core Lightning** node (`lightningd`) running mainnet, with an auto-created wallet on first start.
- A **Web UI** (CLN Application) for managing channels, payments, and invoices, with its own generated password.
- A **gRPC** interface and (when enabled) a **CLNrest** REST interface for wallet apps such as Zeus.
- A bundled set of plugins built into the image: **CLBOSS** (automated channel management, which rebalances through the bundled **xrebalance** plugin), **Sling** (channel rebalancing), and **TEOS** for watchtower client and server functionality.
- A required dependency on **Bitcoin** — install and fully sync Bitcoin first; CLN will not start without it.

## Getting set up

1. Install and fully sync **Bitcoin** if you haven't already.
2. Start Core Lightning. The wallet is created automatically on first start; no seed phrase setup is required.
3. Run the **Create UI Password** action and save the password it shows — it is independent of your StartOS credentials. Then open the **Web UI** interface and sign in with it. After 5 wrong passwords within 15 minutes, the Web UI pauses logins for everyone for 15 minutes; restart Core Lightning to clear it sooner.
4. To connect a wallet app or other client, run the **Create Rune** action to generate a rune with only the permissions the app needs, or run **Show CLNrest Connection** for a CLNrest connection whose rune controls your node and its funds, but cannot load plugins, change Core Lightning's configuration, export or replace its secrets, read its full log, or manage runes. The Web UI's Connect Wallet screen offers a rune limited to what the Web UI itself does, plus an invoice-only rune.

## Using Core Lightning

### Interfaces

- **Web UI** — the CLN Application web dashboard for day-to-day node operation.
- **Peer** — the Lightning peer-to-peer port; share this address with peers who want to open channels with you.
- **grpc** — the gRPC API for apps and plugins that prefer typed RPC.
- **CLNrest** — REST API. Its address carries no credential: a wallet also needs a rune, which **Show CLNrest Connection** adds for you, or one from **Create Rune**. The scheme tells wallets like Zeus which protocol to use: `clnrest+http://` for plain-HTTP addresses (use this for Tor onion addresses — Tor already encrypts) and `clnrest+https://` for SSL addresses (LAN/clearnet).
- **TEOS Watchtower** — present only when the watchtower server is enabled.

If you publish the **Peer** interface through StartTunnel to keep your home IP private, send Core Lightning's outbound traffic through that tunnel too. Connections Core Lightning opens itself, to the peers it connects to and opens channels with, otherwise leave through your home router, so those peers see your home IP. In Tor-only mode this doesn't apply. If you use the tunnel for another reason, such as a port your router can't forward, there is nothing to change.

### Actions

- **Node Info** — display your node ID and peer URI(s) to share with channel partners.
- **Display BIP-39 Seed** — show the 12-word BIP-39 seed for on-chain recovery. Hidden if your wallet predates BIP-39 support in CLN; the seed alone does not recover channel state.
- **Show CLNrest Connection** — show each CLNrest address with your node's admin rune attached, as text to copy or a QR code to scan, for connecting a wallet such as Zeus. Anyone holding it can spend your funds, so give it only to a wallet you trust; for an app that needs less, use **Create Rune** instead. Available while Core Lightning is running and CLNrest is enabled in **Plugins**. Right after Core Lightning starts it may say CLNrest is not ready; wait a minute and run it again.
- **Create Rune** — generate a rune for an app. **Read-only** lets it view the node but not spend from or change it. **Custom restrictions** takes the restrictions an app asks for, as a JSON array: if the app gives you a `lightning-cli createrune` command, copy what is inside the quotes after `restrictions=`. **Unrestricted** gives full control, funds included, so give it only to an app you trust.
- **Revoke All Runes** — revoke every rune recorded in this node's database. Runes missing from a restored database may still work. Run it if a rune may have been copied or exposed, or if an app with RPC access to your node may have created one without your knowledge — for example if you run BTCPay Server, which reaches Core Lightning over its admin RPC socket and shipped an actively exploited vulnerability in versions before 2.4.2. Core Lightning restarts afterwards and issues fresh runes to the web UI and to services that depend on it. Once it is running again, restart Ride The Lightning if it uses this node, connect wallets again from **Show CLNrest Connection** or the Web UI's Connect Wallet screen, whichever set them up, and re-issue any other app's rune with **Create Rune**.
- **General Settings** — set alias, color, fee base and rate, minimum channel capacity, funding confirmations, Tor-only mode, a custom external host, the Bitcoin retry timeout, and Auto-clean: how many days Core Lightning keeps failed forwards, failed payments, expired invoices and network events before deleting them.
  - **Auto-clean** uses Core Lightning’s defaults when fields are empty: 30 days for network events, and forever for the other three. Enter `0` to keep records forever.
  - **Bitcoin Retry Timeout** is how long Core Lightning keeps retrying Bitcoin before it shuts down with "The Bitcoin backend died". The default is 60 seconds; raise it if that happens while Bitcoin is busy, such as during a reindex.
  - **Custom External Host** announces an external tunnel or VPN endpoint, as your node's public address. It is announced in place of any public IP StartOS detects, so peers are not handed the home IP the tunnel exists to hide; your Tor address is still announced. Core Lightning resolves the name once at startup, so restart it if the endpoint moves to a new address. Nothing is announced while Tor-only mode is on, because Core Lightning cannot resolve a hostname with every connection forced through the proxy — a failing **Custom External Host** health check appears while both are set, to tell you so.
- **Plugins** — enable or disable CLNrest, Sling, and CLBOSS, with sub-settings for CLBOSS (min on-chain reserve, auto-close, zero base fee, channel size limits).
- **Experimental Features** — toggle shutdown-wrong-funding and dual funding / liquidity ads (with policy, fuzz percentage, fund probability, and merchant lease-fee settings). Dual-funding amounts are in satoshis, except Channel Fee Max Base, which is in millisatoshis.
- **Watchtower Settings** — enable the TEOS watchtower server, enable the watchtower client, and add tower URIs to register with. A tower URI is `<pubkey>@<host>:<port>`, reached over plain HTTP; prefix the host with `https://` for a tower that serves its API over TLS. Give each tower an optional label, such as who runs it, so you know who to contact if it goes offline. While you subscribe to towers, the **Watchtowers** health check shows whether each one is reachable.
- **Watchtower Info** — visible when the watchtower server is enabled; shows the server URI and stats.
- **Watchtower Client Info** — visible when at least one tower is configured; shows registered towers and subscription state. Towers you add are registered automatically the next time Core Lightning starts, and stay registered across restarts and updates. If this list is empty, give the service a minute after startup and check it again — registration runs shortly after Core Lightning is up. Tower URIs are usually `.onion` addresses, which need Tor installed and running to reach.
- **Rescan Blockchain** — rescan the blockchain from a given depth or block height. **Required when restoring without a database replica** — the wallet balance reads zero until the rescan completes.
- **Database Replica** — keep a live copy of your channel database on a separate drive, so a restore from backup can resume your channels instead of closing them. First plug in a drive, create a shared volume on it in StartOS, and grant Core Lightning read and write access to it; then choose it here. Volumes on your server's own data drive and network shares are not offered. While the replica is on, Core Lightning stops if the drive is disconnected and starts again once it returns — or once you choose another volume or turn the replica off. Use a fast drive, such as a USB 3 SSD: every change to the channel database waits for it, and when the replica is new or out of date (its drive was disconnected or its access revoked while Core Lightning ran, or Core Lightning ran with the replica off or on another volume), Core Lightning copies the whole database to it before it starts, which takes several minutes on a slow drive. Anyone holding the replica's drive can read the runes apps use to connect to your node, some with full control of its funds, and your payment history, so keep the drive as secure as the server itself. If the drive is lost or stolen, select **Off** in **Database Replica** to let Core Lightning start without it. Once the node is back up, run **Revoke All Runes** and reconnect affected apps with new runes. Available while the service is running.
- **Create UI Password** / **Reset UI Password** — generate a new CLN Application UI password and show it. Resetting asks you to confirm first, because the current password stops working; browsers already signed in stay signed in until Core Lightning restarts.
- **Delete Gossip Store** — delete a corrupted `gossip_store`; CLN will rebuild it from peers on next start, and payments may not find a route until it has. Available when the service is stopped, and asks you to confirm first.
- **CLBOSS** — available while CLBOSS is enabled in **Plugins** and the service is running:
  - **CLBOSS Status** — what CLBOSS sees and is doing: connectivity, its view of on-chain fees, whether it is managing on-chain funds, peers you have excluded, and its swap totals.
  - **Ignore On-chain Funds** — stop CLBOSS from putting on-chain funds into channels for a number of hours, so you can open a channel or withdraw funds yourself. **Resume On-chain Management** ends it early.
  - **Unmanage Peer** — stop CLBOSS managing fees, channel opens, channel closes, or rebalancing for one peer, for example to set your own fees on a channel to a friend. Run it again with nothing selected to hand the peer back.

### Paying and receiving

**Decode Invoice** shows what an invoice asks for without paying it: its amount, destination, description, when it was created and expires, its network and its payment hash. Run it on any invoice you want to check before paying. It reads BOLT11 invoices (`lnbc…`); BOLT12 offers and invoices are not supported here.

**Pay Invoice** pays a BOLT11 invoice from your node without a wallet app: paste it, enter an amount only if the invoice leaves it open, set the most you are willing to pay in routing fees, tick that you decoded the invoice (with **Decode Invoice** or another tool you trust) and confirmed its amount and destination, and send. Payments cannot be reversed. The result shows what was paid and the preimage. If it says **Payment pending**, the payment can still complete: don't pay a replacement invoice, and run Pay Invoice again with the same invoice later to see how it ended. A service that needs a payment from you can raise the same prompt with the invoice locked and its amount and destination shown.

**Receive Payment** creates an invoice for someone to pay you: set an amount (or leave it empty to let them choose), a description they will see, and how long it stays payable, then show them the QR code or send them the invoice text. All three live under **Payments**.

### Backups and restore

StartOS backs up the `main` volume, excluding live database files and the gossip store.

Take a fresh StartOS backup after turning on **Database Replica** so the backup records that the node has a replica. Give the replica a shared volume of its own; that volume can be left out of StartOS backups, since a replica restored from a backup cannot be used. When restoring such a backup, Core Lightning cannot start until you run **Restore Database from Replica**. Connect the drive the node last replicated to, grant Core Lightning read and write access to its shared volume, and choose **From replica**. The channel database is restored when Core Lightning starts; the steps below do not apply. Choose it only if this node has not run anywhere since that replica was last written: not on another server, and not here with the replica turned off or set to another volume. Choose **Without replica** if the drive is lost; Core Lightning then recovers as described below.

Run **Revoke All Runes** once the node is running if the restored replica was last written by Core Lightning 26.6.10:21 or earlier. For 26.6.10:22, do the same unless you know the replica was written by a build that restricted the **Show CLNrest Connection** rune. A replica from an older build can bring back an unrestricted rune.

Without a replica, restoring brings back your keys and settings, but **not** the wallet's record of its own coins — so right after a restore, your on-chain balance reads **zero**. This is expected and your funds are not lost. Runes you revoked also work again, because the list of revoked runes is kept in the channel database, and **Revoke All Runes** can no longer be relied on to reach every rune issued before the restore.

After a restore, Core Lightning automatically:

- runs `emergencyrecover` to attempt recovery of channel funds via peer cooperation (best-effort — it depends on peers responding),
- pre-registers your wallet's addresses so the rescan below finds all of your coins,
- saves an untouched copy of the channel-recovery file as `bitcoin/emergency.recover.restored-<date>` for support and manual recovery,
- prompts you with a task to run **Rescan Blockchain**.

Run the rescan with a blockheight from before your node was created, prefixed with a hyphen (e.g. `-800000`). It takes hours; the **Synced** health check stays red while it works — leave Core Lightning and Bitcoin running until it turns green, then check your balance.

If the balance is still missing funds after the rescan completes, contact support: your funds are recoverable — the wallet's public descriptors can locate every coin exactly, even ones the rescan missed.

Once any recovered channels have resolved, sweep remaining funds to another wallet and reinstall fresh if you want to keep using the node. Restore only what you must: restoring an old backup over a working node replaces its live records with stale ones.

### Moving an existing node to StartOS

You can bring a Core Lightning node from another machine, keeping its node ID and channels, by copying its data into this service.

1. **Stop Core Lightning on the old machine and make sure it cannot start again.** Two running copies of one node will broadcast old channel states and lose funds. Leave it stopped for good once the move is done.
2. Install Core Lightning here, start it once so it creates its data directory, then stop it.
3. From the old node's lightning directory (usually `~/.lightning/bitcoin/`), copy these files to your server's home directory, for example with `scp`: `hsm_secret`, `lightningd.sqlite3`, and `emergency.recover`, plus `lightningd.sqlite3-wal`, `lightningd.sqlite3-shm` and `accounts.sqlite3` if they exist. The gossip store is not needed; the node rebuilds it.
4. SSH into your server and copy the files into the service's data, replacing the ones there:

   ```
   sudo cp ~/hsm_secret ~/lightningd.sqlite3 ~/emergency.recover /media/startos/data/package-data/volumes/c-lightning/data/main/bitcoin/
   ```

   Add any of the optional files you copied to the same command.

5. Start Core Lightning and watch its logs. Settings such as alias and fees are not carried over; set them in **General Settings**.

The old node must run the same Core Lightning version as this service or an older one; its database is upgraded automatically on first start, but it cannot be downgraded. If your `hsm_secret` is encrypted, decrypt it on the old machine with `lightning-hsmtool decrypt` before copying it — this service cannot ask for its password at startup.

## Limitations

- **Mainnet only.** Testnet, signet, and regtest are not exposed.
- **Bitcoin authentication is cookie-based.** `bitcoin-rpcuser` and `bitcoin-rpcpassword` are intentionally not configurable; CLN uses the mounted Bitcoin cookie file.
- **The `config` file is managed through actions.** Manual edits will be overwritten on the next config sync.
