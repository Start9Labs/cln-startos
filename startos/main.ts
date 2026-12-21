import { FileHelper } from '@start9labs/start-sdk'
import { manifest as bitcoinManifest } from 'bitcoin-core-startos/startos/manifest'
import { rpcCookieName, rpcVolumeId } from 'bitcoin-core-startos/startos/utils'
import { createHash } from 'node:crypto'
import { parse } from 'dotenv'
import {
  access,
  copyFile,
  mkdir,
  readFile,
  rename,
  rm,
  writeFile,
} from 'fs/promises'
import { setTimeout as sleep } from 'node:timers/promises'
import { dirname } from 'node:path'
import {
  parseTowerUri,
  towerKey,
  towerNetAddr,
} from './actions/watchtower/towerUri'
import { requestReplicaRestore } from './actions/restoreDatabase'
import {
  hasPrimaryDatabase,
  prepareDatabaseReplica,
  replicaHealthId,
} from './channelDatabase'
import { watchtowerClientPlugin } from './actions/watchtower/watchtower'
import { ListTowers } from './actions/watchtower/watchtowerClientInfo'
import { clnConfig } from './fileModels/config'
import { storeJson } from './fileModels/store.json'
import { vpnConfFile } from './fileModels/vpn.conf'
import { i18n } from './i18n'
import { sdk } from './sdk'
import {
  adminCommandoEnv,
  adminPolicy,
  adminRestrictions,
  bitcoinDataDir,
  bitcoindRpcBridge,
  blacklistRuneRange,
  cliJson,
  clnrestPort,
  commandoEnv,
  decodeRune,
  errorMessage,
  grpcCertFiles,
  grpcPort,
  invoiceRestrictions,
  invoiceRuneFile,
  lightningCli,
  mainMounts,
  paymentsRestrictions,
  paymentsRuneFile,
  readonlyRestrictions,
  readonlyRuneFile,
  rootDir,
  runeRefusalCodes,
  uiPort,
  uiRestrictions,
  wsPort,
} from './utils'
import {
  handshakeStaleMs,
  parseWireguardConfig,
  renderWgQuick,
  vpnDownScript,
  vpnIface,
  vpnUpScript,
} from './vpn'

export const main = sdk.setupMain(async ({ effects }) => {
  /**
   * ======================== Setup (optional) ========================
   *
   * In this section, we fetch any resources or run any desired preliminary commands.
   */
  console.info(i18n('Starting Core Lightning!'))

  // watch cln config for changes
  const conf = await clnConfig.read().const(effects)

  // Clearing consumed rescan or restore requests must not restart lightningd.
  const store = await storeJson
    .read(
      (s) => s,
      (prev, next) =>
        prev?.watchtowerServer === next?.watchtowerServer &&
        JSON.stringify(prev?.watchtowerClients) ===
          JSON.stringify(next?.watchtowerClients) &&
        JSON.stringify(prev?.customExternalHosts) ===
          JSON.stringify(next?.customExternalHosts) &&
        JSON.stringify(prev?.clearnetVpn) ===
          JSON.stringify(next?.clearnetVpn) &&
        JSON.stringify(prev?.dbReplica) === JSON.stringify(next?.dbReplica) &&
        (next?.rescan === undefined || prev?.rescan === next?.rescan) &&
        (next?.restore === undefined || prev?.restore === next?.restore),
    )
    .const(effects)

  if (!store) throw new Error('no store.json')

  const lightningSub = sdk.SubContainer.of(
    effects,
    { imageId: 'lightning' },
    mainMounts.mountDependency<typeof bitcoinManifest>({
      dependencyId: 'bitcoind',
      mountpoint: bitcoinDataDir,
      subpath: null,
      readonly: true,
      volumeId: rpcVolumeId,
    }),
    'lightning-sub',
  )
  const replica = await prepareDatabaseReplica(
    effects,
    store.dbReplica,
    lightningSub,
  )
  if (replica.kind === 'blocked') {
    await lightningSub.destroy()
    if (replica.needsRestore) {
      await requestReplicaRestore(effects, replica.reason)
    }
    return sdk.Daemons.of(effects).addHealthCheck(replicaHealthId, {
      ready: replica.health,
      requires: [],
    })
  }

  const bitcoind = await bitcoindRpcBridge(effects)
  const watchtowerClientLoaded = !!conf?.raw?.plugin?.includes(
    watchtowerClientPlugin,
  )
  const lightningdArgs = ['--database-upgrade=true']
  if (replica.kind === 'ready') lightningdArgs.push(replica.walletArg)

  const vpn =
    store.clearnetVpn && parseWireguardConfig(store.clearnetVpn.config)
  if (vpn && 'error' in vpn) {
    throw new Error(`invalid clearnet VPN configuration: ${vpn.error}`)
  }
  if (vpn) {
    await mkdir(sdk.volumes.main.subpath('./vpn'), { recursive: true })
    await vpnConfFile.write(effects, renderWgQuick(vpn.config))
  } else {
    await rm(sdk.volumes.main.subpath(`./vpn/${vpnIface}.conf`), {
      force: true,
    })
  }

  await mkdir(sdk.volumes.public.subpath('./rpc'), { recursive: true })

  if (store.rescan) {
    lightningdArgs.push(`--rescan=${store.rescan}`)
  }

  // `rescan` and `restore` are one-shot request flags (rescan set by the
  // Rescan Blockchain action, restore by the post-restore hook in backups.ts).
  // They are deliberately NOT cleared here: a session where lightningd never
  // comes up must not consume them, or the user's request silently vanishes
  // (a rescan requested during a crash loop used to be lost this way). The
  // consume-flags oneshot at the end of the chain clears both once lightningd
  // answers RPC — which happens early in a rescan, so a mid-scan crash still
  // resumes from where it got to rather than re-running the whole scan. The
  // store watch below ignores flag *clears*, so that write doesn't bounce
  // main.

  /**
   * ======================== Daemons ========================
   *
   * In this section, we create one or more daemons that define the service runtime.
   *
   * Each daemon defines its own health check, which can optionally be exposed to the user.
   */

  const lightningGetinfo = async (signal: AbortSignal) => {
    for (let attempt = 1; ; attempt++) {
      const res = await lightningSub.exec([...lightningCli, 'getinfo'], {
        abort: signal,
      })
      if (
        (res.exitCode === 0 && res.stdout.length > 0) ||
        res.timedOutAfter !== null ||
        attempt === 3
      )
        return res
      await sleep(1_000, undefined, { signal })
    }
  }

  // Restart only when bitcoind writes a replacement cookie — an absent cookie
  // means bitcoind is down, and stopping lightningd then hangs its shutdown.
  await FileHelper.string(
    `${await lightningSub.rootfs}${bitcoinDataDir}/${rpcCookieName}`,
  )
    .read(
      (cookie) => cookie,
      (prev, next) => next === null || prev === next,
    )
    .const(effects)

  const allows = async (rune: string, method: string) => {
    const res = await lightningSub.exec([
      ...lightningCli,
      '-k',
      'checkrune',
      `rune=${rune}`,
      `method=${method}`,
    ])
    const out = cliJson<{ valid?: boolean; code?: number }>(res.stdout)
    if (res.exitCode === 0 && out?.valid === true) return true
    if (res.exitCode === 1 && runeRefusalCodes.includes(out?.code ?? 0))
      return false
    throw new Error(`checkrune failed: ${errorMessage(res)}`)
  }
  const createrune = async (restrictions: string[][]) => {
    const res = await lightningSub.exec([
      ...lightningCli,
      'createrune',
      'null',
      JSON.stringify(restrictions),
    ])
    if (res.exitCode !== 0) {
      throw new Error(`createrune failed: ${errorMessage(res)}`)
    }
    return JSON.parse(res.stdout as string).rune as string
  }
  const blacklist = async (rune: string) => {
    const id = decodeRune(rune)?.id
    if (id === undefined) throw new Error('blacklistrune: not a rune')
    const res = await blacklistRuneRange(lightningSub, id, id)
    if (res.exitCode !== 0) {
      throw new Error(`blacklistrune failed: ${errorMessage(res)}`)
    }
  }
  const exportFile = async (
    dst: string,
    write: (tmp: string) => Promise<void>,
  ) => {
    await mkdir(dirname(dst), { recursive: true })
    await write(`${dst}.tmp`)
    await rename(`${dst}.tmp`, dst)
  }

  let vpnHealthConfig = store.clearnetVpn?.config ?? null
  let vpnNoHandshakeSince = Date.now()
  const vpnConfigHash = createHash('sha256')
    .update(vpnHealthConfig ?? '')
    .digest('hex')

  const baseDaemons = sdk.Daemons.of(effects)
    .addOneshot('vpn', {
      subcontainer: lightningSub,
      exec: {
        command: ['sh', '-c', vpn ? vpnUpScript : vpnDownScript],
        env: { STARTOS_VPN_CONFIG_HASH: vpnConfigHash },
      },
      requires: [],
    })
    .addDaemon('lightningd', {
      subcontainer: lightningSub,
      exec: {
        fn: async (_, signal) => {
          // Daemon retries do not rerun main's replica guard.
          if (replica.kind === 'ready' && !(await hasPrimaryDatabase())) {
            signal.throwIfAborted()
            await effects.restart()
            return null
          }
          return {
            command: [
              'lightningd',
              `--lightning-dir=${rootDir}`,
              `--conf=${rootDir}/config`,
              ...lightningdArgs,
            ],
            // watchtower-client keeps its identity key and registered towers in
            // watchtowers_db.sql3 under $TOWERS_DATA_DIR, defaulting to
            // $HOME/.watchtower — outside the only persistent mount. Without this
            // it re-keys and forgets every tower on each container rebuild.
            env: { TOWERS_DATA_DIR: `${rootDir}/.watchtower` },
          }
        },
      },
      ready: {
        display: i18n('RPC Interface'),
        fn: async (signal) => {
          const res = await lightningGetinfo(signal)
          if (res.exitCode === 0) {
            return {
              message: i18n('The RPC interface is ready'),
              result: 'success',
            }
          }
          return {
            message:
              replica.kind === 'ready'
                ? i18n(
                    'The RPC interface is not ready. If the replica on ${volume} is new or out of date (its drive was disconnected or its access revoked while Core Lightning ran, or the node ran with Database Replica off or set to another volume), Core Lightning first copies the whole channel database to it, which can take several minutes.',
                    { volume: replica.volume },
                  )
                : i18n('The RPC interface is not ready'),
            result: 'starting',
          }
        },
      },
      requires: ['vpn'],
    })
    .addOneshot('commando-config', {
      subcontainer: lightningSub,
      exec: {
        fn: async () => {
          const getinfoRes = await lightningSub.exec([
            ...lightningCli,
            'getinfo',
          ])
          if (getinfoRes.exitCode !== 0) {
            throw new Error(`getinfo failed: ${String(getinfoRes.stderr)}`)
          }
          const { id: pubkey } = JSON.parse(getinfoRes.stdout as string)

          const ui = parse(await readFile(commandoEnv, 'utf-8').catch(() => ''))
          const sameNode = ui.LIGHTNING_PUBKEY === pubkey
          let uiRune = sameNode ? ui.LIGHTNING_RUNE : undefined
          let invoiceRune = sameNode ? ui.INVOICE_RUNE : undefined

          if (uiRune && (await allows(uiRune, 'blacklistrune'))) {
            console.log('Commando config: revoking an unrestricted UI rune')
            await blacklist(uiRune)
            uiRune = undefined
          }
          if (!uiRune || !(await allows(uiRune, 'getinfo'))) {
            console.log('Commando config: generating the UI rune')
            uiRune = await createrune(uiRestrictions)
          }
          if (
            !invoiceRune ||
            !(await allows(invoiceRune, 'invoice')) ||
            !(await allows(invoiceRune, 'listinvoices')) ||
            (await allows(invoiceRune, 'getinfo'))
          ) {
            console.log('Commando config: generating the invoice rune')
            invoiceRune = await createrune(invoiceRestrictions)
          }
          if (
            !sameNode ||
            uiRune !== ui.LIGHTNING_RUNE ||
            invoiceRune !== ui.INVOICE_RUNE
          ) {
            await exportFile(commandoEnv, (tmp) =>
              writeFile(
                tmp,
                `LIGHTNING_PUBKEY="${pubkey}"\nLIGHTNING_RUNE="${uiRune}"\nINVOICE_RUNE="${invoiceRune}"\n`,
              ),
            )
          }

          const admin = parse(
            await readFile(adminCommandoEnv, 'utf-8').catch(() => ''),
          )
          let adminRune =
            admin.LIGHTNING_PUBKEY === pubkey ? admin.LIGHTNING_RUNE : undefined
          // checkrune records a rune a restored database lacks, so its replacement gets a higher id.
          if (adminRune && !(await allows(adminRune, 'getinfo'))) {
            adminRune = undefined
          }
          if (adminRune && decodeRune(adminRune)?.conditions !== adminPolicy) {
            console.log('Commando config: revoking an outdated admin rune')
            await blacklist(adminRune)
            adminRune = undefined
          }
          if (!adminRune) {
            console.log('Commando config: generating the admin rune')
            adminRune = await createrune(adminRestrictions)
            await exportFile(adminCommandoEnv, (tmp) =>
              writeFile(
                tmp,
                `LIGHTNING_PUBKEY="${pubkey}"\nLIGHTNING_RUNE="${adminRune}"\n`,
              ),
            )
          }
          return null
        },
      },
      requires: ['lightningd'],
    })
    .addOneshot('export-credentials', {
      subcontainer: lightningSub,
      exec: {
        fn: async (_subcontainer, abort) => {
          // cln-grpc creates these on its first start, not necessarily before lightningd answers RPC.
          for (const file of grpcCertFiles) {
            while (
              !(await access(
                sdk.volumes.main.subpath(`./bitcoin/${file}`),
              ).then(
                () => true,
                () => false,
              ))
            ) {
              if (abort.aborted) return null
              await sleep(2_000, undefined, { signal: abort }).catch(() => {})
            }
          }
          for (const file of grpcCertFiles) {
            await exportFile(
              sdk.volumes.public.subpath(`./grpc/${file}`),
              (tmp) =>
                copyFile(sdk.volumes.main.subpath(`./bitcoin/${file}`), tmp),
            )
          }

          const exportRune = async (
            file: string,
            method: string,
            restrictions: string[][],
          ) => {
            const existing = (
              await readFile(file, 'utf-8').catch(() => '')
            ).trim()
            if (existing && (await allows(existing, method))) return
            const rune = await createrune(restrictions)
            await exportFile(file, (tmp) => writeFile(tmp, rune))
          }
          await exportRune(invoiceRuneFile, 'invoice', invoiceRestrictions)
          await exportRune(paymentsRuneFile, 'listfunds', paymentsRestrictions)
          await exportRune(readonlyRuneFile, 'getinfo', readonlyRestrictions)
          return null
        },
      },
      requires: ['lightningd', 'commando-config'],
    })
    .addDaemon('cln-application', {
      subcontainer: sdk.SubContainer.of(
        effects,
        {
          imageId: 'ui',
        },
        sdk.Mounts.of()
          .mountVolume({
            volume: sdk.volumes.main,
            subpath: 'ui',
            mountpoint: `${rootDir}/ui`,
            readonly: false,
          })
          .mountVolume({
            volume: sdk.volumes.main,
            subpath: 'data/app',
            mountpoint: `${rootDir}/data/app`,
            readonly: false,
          }),
        'cln-application-sub',
      ),
      exec: {
        command: ['node', '/app/apps/backend/dist/server.js'],
        env: {
          BITCOIN_NETWORK: 'bitcoin',
          APP_PROTOCOL: 'https',
          APP_HOST: '0.0.0.0',
          APP_PORT: String(uiPort),
          APP_CONFIG_FILE: `${rootDir}/data/app/config.json`,
          APP_LOG_FILE: `${rootDir}/data/app/application-cln.log`,
          LIGHTNING_VARS_FILE: `${rootDir}/ui/.commando-env`,
          LIGHTNING_WS_PORT: String(wsPort),
          LIGHTNING_REST_PORT: String(clnrestPort),
          // clnrest runs plaintext (clnrest-protocol=http); the app defaults
          // this to https and would otherwise look for TLS certs.
          LIGHTNING_REST_PROTOCOL: 'http',
          LIGHTNING_GRPC_PORT: String(grpcPort),
        },
      },
      ready: {
        display: i18n('Web Interface'),
        fn: () =>
          sdk.healthCheck.checkPortListening(effects, uiPort, {
            successMessage: i18n('The Web Interface is ready'),
            errorMessage: i18n('The Web Interface is not ready'),
          }),
      },
      requires: ['lightningd', 'commando-config'],
    })
    .addHealthCheck('check-synced', {
      ready: {
        display: i18n('Synced'),
        fn: async (signal) => {
          const getinfoRes = await lightningGetinfo(signal)

          // Check the exit code before parsing: when lightningd's RPC is not
          // answering, lightning-cli exits non-zero with empty stdout, and
          // JSON.parse('') would fail the check with the unhelpful
          // "Unexpected end of JSON input" instead of the real error.
          if (getinfoRes.exitCode !== 0) {
            return {
              result: 'failure',
              message: i18n("Error calling 'lightning-cli getinfo': ${error}", {
                error: String(getinfoRes.stderr),
              }),
            }
          }

          let getinfo: {
            warning_lightningd_sync?: string
            warning_bitcoind_sync?: string
            blockheight: number
          }
          try {
            getinfo = JSON.parse(getinfoRes.stdout as string)
          } catch {
            return {
              result: 'failure',
              message: i18n(
                "'lightning-cli getinfo' returned unparseable output: ${output}",
                { output: String(getinfoRes.stdout) },
              ),
            }
          }
          const {
            warning_lightningd_sync,
            warning_bitcoind_sync,
            blockheight,
          } = getinfo

          if (warning_bitcoind_sync) {
            return {
              message: i18n('Bitcoind is not up-to-date with network.'),
              result: 'loading',
            }
          } else if (warning_lightningd_sync) {
            if (!bitcoind) {
              return {
                message: i18n(
                  'Lightningd is still loading latest blocks, but bitcoind is not yet reachable over the bridge',
                ),
                result: 'loading',
              }
            }
            const bitcoinGetblockcount = await lightningSub.exec(
              [
                'bitcoin-cli',
                `--rpcconnect=${bitcoind.host}`,
                `--rpcport=${bitcoind.port}`,
                `--rpccookiefile=${bitcoinDataDir}/${rpcCookieName}`,
                'getblockcount',
              ],
              { abort: signal },
            )
            if (bitcoinGetblockcount.exitCode !== 0) {
              return {
                message: i18n(
                  'Lightningd is still loading latest blocks from bitcoind, but bitcoin-cli failed to getblockcount from bitcoind',
                ),
                result: 'failure',
              }
            }
            return {
              message: i18n(
                'Catching up to blocks from bitcoind. This may take several hours. Progress: ${height} of ${total}',
                {
                  height: String(blockheight),
                  total: String(bitcoinGetblockcount.stdout).trim(),
                },
              ),
              result: 'loading',
            }
          }

          return {
            result: 'success',
            message: i18n(
              'Synced to chain and ready to perform on-chain operations',
            ),
          }
        },
      },
      requires: ['lightningd'],
    })

  // emergency-recover and watchtower-server are added conditionally via thunks so
  // both can coexist in a single chain. (Previously each `if` rebuilt from
  // `baseDaemons`, so enabling the watchtower server silently dropped the
  // emergency-recover oneshot after a restore.)
  return baseDaemons
    .addOneshot('emergency-recover', () =>
      store.restore
        ? {
            subcontainer: lightningSub,
            exec: {
              fn: async () => {
                await sdk.setHealth(effects, {
                  id: 'restored',
                  name: i18n('Backup Restoration Detected'),
                  message: i18n(
                    'It is not recommended to continue using a Core Lightning node after emergency recovery. All channels will be force-closed and funds swept to the on-chain wallet. Please wait for all channels to resolve, then sweep remaining funds to another wallet. Afterwards, Core Lightning should be uninstalled and re-installed fresh if you would like to continue using it.',
                  ),
                  result: 'failure',
                })
                return {
                  command: [
                    'lightning-cli',
                    `--lightning-dir=${rootDir}`,
                    'emergencyrecover',
                  ],
                }
              },
            },
            requires: ['lightningd'],
          }
        : null,
    )
    .addOneshot('address-pregen', () =>
      store.restore
        ? {
            subcontainer: lightningSub,
            exec: {
              // A restored database restarts the wallet's address counter at
              // zero, and CLN only recognizes addresses up to 50 past the
              // highest known-used index (keyscan_gap, hardcoded upstream).
              // The node's previous life burned indexes far faster than
              // on-chain hits advance that window — the web UIs issue a fresh
              // address per Receive view, observed in the field at ~140/day
              // (index 4,838 within five weeks of node birth) — so without
              // this a post-restore rescan silently misses wallet outputs
              // beyond the first >50-index gap. newaddr persists
              // bip32_max_index, so pre-registering 10,000 addresses widens
              // the window for every later rescan. (1,000 was field-tested
              // and proven too shallow.)
              command: [
                'sh',
                '-c',
                `i=0; while [ $i -lt 10000 ]; do lightning-cli --lightning-dir=${rootDir} newaddr all > /dev/null || exit 1; i=$((i+1)); done`,
              ],
            },
            requires: ['lightningd'],
          }
        : null,
    )
    .addOneshot('consume-flags', () =>
      store.rescan || store.restore
        ? {
            subcontainer: lightningSub,
            exec: {
              fn: async () => {
                // lightningd is up (and the restore oneshots above are done),
                // so the request can no longer be lost to a failed start. The
                // store watch in main ignores these clears, so this write
                // doesn't restart the service.
                await storeJson.merge(effects, {
                  rescan: undefined,
                  restore: undefined,
                })
                return null
              },
            },
            requires: store.restore
              ? ['lightningd', 'emergency-recover', 'address-pregen']
              : ['lightningd'],
          }
        : null,
    )
    .addDaemon('watchtower-server', () =>
      store.watchtowerServer
        ? {
            subcontainer: lightningSub,
            exec: {
              command: ['teosd', '--datadir=/root/.lightning/.teos'],
            },
            ready: {
              display: i18n('TEOS Watchtower Server'),
              fn: async (signal) => {
                const gettowerinfoRes = await lightningSub.exec(
                  [
                    'teos-cli',
                    '--datadir=/root/.lightning/.teos',
                    'gettowerinfo',
                  ],
                  { abort: signal },
                )
                if (gettowerinfoRes.exitCode === 0) {
                  return {
                    result: 'success',
                    message: i18n('The Watchtower Server is online'),
                  }
                }

                return {
                  result: 'starting',
                  message: i18n('TEOSd is starting...'),
                }
              },
            },
            requires: ['lightningd'],
          }
        : null,
    )
    .addOneshot('watchtower-client', {
      subcontainer: lightningSub,
      exec: {
        fn: async (subcontainer, abort) => {
          if (!watchtowerClientLoaded) return null

          const listtowersRes = await subcontainer.exec(
            ['lightning-cli', 'listtowers'],
            { cwd: rootDir },
          )

          if (listtowersRes.exitCode === 0) {
            const parsedTowers: ListTowers = JSON.parse(
              listtowersRes.stdout as string,
            )
            const registered = new Set(
              Object.entries(parsedTowers).map(([id, t]) =>
                towerKey(id, t.net_addr),
              ),
            )
            for (const entry of store.watchtowerClients || []) {
              if (abort.aborted) break
              const tower = parseTowerUri(entry)
              if (!tower) {
                console.log(
                  `Watchtower client cannot read ${entry} as <tower id>@<host>:<port>`,
                )
                continue
              }
              if (registered.has(towerKey(tower.id, towerNetAddr(tower)))) {
                continue
              }

              console.log(`Watchtower client adding ${entry}`)
              // The host goes over as a JSON string literal because
              // lightning-cli leaves an argument that reads as a number
              // unquoted, which would send an IPv4 host as malformed JSON.
              const res = await subcontainer.exec(
                [
                  'lightning-cli',
                  '-k',
                  'registertower',
                  `tower_id=${tower.id}`,
                  `host=${JSON.stringify(tower.host)}`,
                  `port=${tower.port}`,
                ],
                {
                  cwd: rootDir,
                  abort,
                },
              )

              if (
                res.exitCode === 0 &&
                res.stdout !== '' &&
                typeof res.stdout === 'string'
              ) {
                console.log(`Result adding tower ${entry}: ${res.stdout}`)
              } else {
                console.log(
                  `Error adding tower ${entry}: ${String(res.stderr)}`,
                )
              }
            }
          } else {
            console.log("failed to run 'listtowers':", listtowersRes)
          }
          return null
        },
      },
      requires: ['lightningd'],
    })
    .addOneshot('abandontowers', {
      subcontainer: lightningSub,
      exec: {
        fn: async (subcontainer, abort) => {
          if (!watchtowerClientLoaded) return null

          const listtowersRes = await subcontainer.exec(
            ['lightning-cli', 'listtowers'],
            { cwd: rootDir },
          )

          if (listtowersRes.exitCode === 0) {
            const parsedTowers: ListTowers = JSON.parse(
              listtowersRes.stdout as string,
            )
            const configured = new Set(
              (store.watchtowerClients || []).flatMap((entry) => {
                const tower = parseTowerUri(entry)
                return tower ? [towerKey(tower.id, towerNetAddr(tower))] : []
              }),
            )
            for (const [id, t] of Object.entries(parsedTowers)) {
              if (abort.aborted) break
              if (configured.has(towerKey(id, t.net_addr))) continue

              const tower = `${id}@${t.net_addr}`
              console.log(`Watchtower client removing ${tower}`)
              const res = await subcontainer.exec(
                ['lightning-cli', 'abandontower', id],
                {
                  cwd: rootDir,
                  abort,
                },
              )

              if (
                res.exitCode === 0 &&
                res.stdout !== '' &&
                typeof res.stdout === 'string'
              ) {
                console.log(`Result removing tower ${tower}: ${res.stdout}`)
              } else {
                console.log(
                  `Error removing tower ${tower}: ${String(res.stderr)}`,
                )
              }
            }
          } else {
            console.log(
              'Failed to run listtowers while checking for abandoned towers',
              listtowersRes,
            )
          }
          return null
        },
      },
      // Client-side tower cleanup: runs after watchtower-client to remove towers
      // no longer in the store, down to and including an empty list. Both are
      // always registered and skip their work internally, so this ordering
      // holds. Does NOT need the conditional
      // watchtower *server* (teosd) — requiring it broke the chain when the
      // server was disabled (SDK 2.0's Daemons.build enforces requires-ordering).
      requires: ['lightningd', 'watchtower-client'],
    })
    .addHealthCheck('watchtowers', () =>
      watchtowerClientLoaded && store.watchtowerClients.length
        ? {
            ready: {
              display: i18n('Watchtowers'),
              trigger: sdk.trigger.statusTrigger(60_000, { starting: 5_000 }),
              fn: async (signal) => {
                const res = await lightningSub.exec(
                  ['lightning-cli', 'listtowers'],
                  { cwd: rootDir, abort: signal },
                )
                if (res.exitCode !== 0) {
                  return {
                    result: 'failure',
                    message: i18n('Could not list watchtowers: ${error}', {
                      error: errorMessage(res),
                    }),
                  }
                }
                const registered: ListTowers = JSON.parse(res.stdout as string)
                const labels =
                  (await storeJson.read((s) => s.watchtowerLabels).once()) ?? []
                const statuses = store.watchtowerClients.map((entry) => {
                  const id = parseTowerUri(entry)?.id
                  return {
                    name: labels.find((l) => l.id === id)?.label ?? id ?? entry,
                    status: (id && registered[id]?.status) || 'unregistered',
                  }
                })
                const down = statuses.filter(
                  (t) =>
                    t.status !== 'reachable' &&
                    t.status !== 'temporary_unreachable',
                )
                if (down.length) {
                  return {
                    result: 'failure',
                    message: i18n(
                      '${count} of ${total} watchtowers are unreachable or not registered: ${towers}',
                      {
                        count: String(down.length),
                        total: String(statuses.length),
                        towers: down.map((t) => t.name).join(', '),
                      },
                    ),
                  }
                }
                const retrying = statuses.filter(
                  (t) => t.status === 'temporary_unreachable',
                )
                if (retrying.length) {
                  return {
                    result: 'loading',
                    message: i18n(
                      'Retrying ${count} of ${total} watchtowers: ${towers}',
                      {
                        count: String(retrying.length),
                        total: String(statuses.length),
                        towers: retrying.map((t) => t.name).join(', '),
                      },
                    ),
                  }
                }
                return {
                  result: 'success',
                  message: i18n('All ${total} watchtowers are reachable', {
                    total: String(statuses.length),
                  }),
                }
              },
            },
            requires: ['abandontowers'],
          }
        : null,
    )
    .addHealthCheck('vpn-tunnel', () =>
      vpn
        ? {
            ready: {
              display: i18n('Clearnet VPN'),
              trigger: sdk.trigger.statusTrigger(30_000, {
                starting: 5_000,
                failure: 30_000,
              }),
              fn: async (signal) => {
                const currentConfig =
                  (await storeJson
                    .read((s) => s.clearnetVpn?.config ?? null)
                    .once()) ?? null
                if (currentConfig !== vpnHealthConfig) {
                  vpnHealthConfig = currentConfig
                  vpnNoHandshakeSince = Date.now()
                }
                const noHandshake = () => {
                  const ageMs = Date.now() - vpnNoHandshakeSince
                  return ageMs > handshakeStaleMs
                    ? {
                        result: 'failure' as const,
                        message: i18n(
                          'No WireGuard handshake for ${minutes} minutes. Clearnet traffic is held until the tunnel returns, not sent over your ISP connection.',
                          { minutes: String(Math.floor(ageMs / 60_000)) },
                        ),
                      }
                    : {
                        result: 'starting' as const,
                        message: i18n(
                          'Waiting for the first WireGuard handshake.',
                        ),
                      }
                }
                let res
                try {
                  res = await lightningSub.exec(
                    ['wg', 'show', vpnIface, 'latest-handshakes'],
                    { timeout: 10_000, abort: signal },
                  )
                } catch {
                  return noHandshake()
                }
                if (res.exitCode !== 0) return noHandshake()
                const epoch = Number(
                  String(res.stdout).trim().split(/\s+/)[1] ?? 0,
                )
                if (!epoch) return noHandshake()
                const ageMs = Date.now() - epoch * 1000
                if (ageMs > handshakeStaleMs) {
                  return {
                    result: 'failure',
                    message: i18n(
                      'No WireGuard handshake for ${minutes} minutes. Clearnet traffic is held until the tunnel returns, not sent over your ISP connection.',
                      { minutes: String(Math.floor(ageMs / 60_000)) },
                    ),
                  }
                }
                return {
                  result: 'success',
                  message: i18n('Tunnel up; last handshake ${seconds}s ago.', {
                    seconds: String(Math.floor(ageMs / 1000)),
                  }),
                }
              },
            },
            requires: ['vpn'],
          }
        : null,
    )
    .addHealthCheck(replicaHealthId, () =>
      replica.kind === 'ready'
        ? { ready: replica.health, requires: ['lightningd'] }
        : null,
    )
    .addHealthCheck('custom-external-host', () =>
      conf?.['tor-only'] === true && store.customExternalHosts.length
        ? {
            ready: {
              display: i18n('Custom External Host'),
              // The result only changes when main restarts, so check once.
              gracePeriod: 0,
              trigger: async function* () {
                yield
              },
              fn: async () => ({
                result: 'failure' as const,
                message: i18n(
                  'Your custom external host is not being announced, because Core Lightning cannot resolve a hostname while Tor Only is enabled. In General Settings, either turn off Tor Only or clear the custom external host.',
                ),
              }),
            },
            requires: [],
          }
        : null,
    )
})
