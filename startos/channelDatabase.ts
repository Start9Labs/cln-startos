import { T } from '@start9labs/start-sdk'
import type { Stats } from 'node:fs'
import {
  copyFile,
  link,
  lstat,
  mkdir,
  mkdtemp,
  open,
  readdir,
  rename,
  rm,
} from 'node:fs/promises'
import { dirname } from 'node:path'
import { type ReplicaSelection, storeJson } from './fileModels/store.json'
import { i18n } from './i18n'
import { sdk } from './sdk'
import { mainMounts, rootDir } from './utils'

const dbName = 'lightningd.sqlite3'
const dbDir = 'bitcoin'
const dbPath = `${dbDir}/${dbName}`
const stagedName = '.replica-restore'
const stagedPath = `${dbDir}/${stagedName}`
const incomingPrefix = `${stagedName}-`
const primary = sdk.volumes.main.subpath(dbPath)
const primaryDir = dirname(primary)
const stagedDir = sdk.volumes.main.subpath(stagedPath)
const replicaMountpoint = '/mnt/db-replica'
const recoverySidecars = ['-journal', '-wal']
const sidecars = [...recoverySidecars, '-shm']

export const replicaHealthId = 'db-replica'

export const channelDbBackupExclusions = [
  dbPath,
  ...sidecars.map((suffix) => dbPath + suffix),
  `${stagedPath}*`,
]

// Restored shared volumes are local snapshots, not live replicas.
export const replicaCapable = (volume: T.GrantedSharedVolume) =>
  !volume.readonly && volume.kind === 'disk'

const replicaDir = (nodeId: string) => `${replicaMountpoint}/${nodeId}`
const replicaDb = (nodeId: string) => `${replicaDir(nodeId)}/${dbName}`

/** Ensures the node's directory exists on an already-mounted writable replica volume. */
export async function ensureReplicaDirectory(
  sub: Pick<ReturnType<typeof sdk.SubContainer.of>, 'execFail'>,
  nodeId: string,
) {
  await sub.execFail(['mkdir', '-p', replicaDir(nodeId)])
}

export const replicaMount = (id: string) => ({
  id,
  mountpoint: replicaMountpoint,
})

async function statIfPresent(path: string): Promise<Stats | null> {
  try {
    return await lstat(path)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
    throw error
  }
}

const populated = (file: Stats | null) => !!file?.isFile() && file.size > 0
const replaceable = (file: Stats | null) =>
  !file || (file.isFile() && file.size === 0)

export const canRestoreChannelDb = async () =>
  replaceable(await statIfPresent(primary))

export const hasPrimaryDatabase = async () =>
  populated(await statIfPresent(primary))

async function syncPath(path: string) {
  const file = await open(path, 'r')
  try {
    await file.sync()
  } finally {
    await file.close()
  }
}

async function removePrimarySidecars() {
  for (const suffix of sidecars) await rm(primary + suffix, { force: true })
}

async function removeIncompleteCopies() {
  for (const entry of await readdir(primaryDir)) {
    if (entry.startsWith(incomingPrefix)) {
      await rm(`${primaryDir}/${entry}`, { recursive: true, force: true })
    }
  }
}

export async function discardPendingReplicaRestore() {
  if (!(await statIfPresent(primaryDir))) return
  const live = await statIfPresent(primary)
  if (live?.isFile() && live.size === 0) await rm(primary)
  await removePrimarySidecars()
  await rm(stagedDir, { recursive: true, force: true })
  await removeIncompleteCopies()
  await syncPath(primaryDir)
}

export async function stageReplicaRestore(
  effects: T.Effects,
  volume: T.GrantedSharedVolume,
  nodeId: string,
) {
  await mkdir(primaryDir, { recursive: true })
  await removeIncompleteCopies()
  const incoming = await mkdtemp(`${primaryDir}/${incomingPrefix}`)
  try {
    await sdk.SubContainer.withTemp(
      effects,
      { imageId: 'lightning' },
      mainMounts.mountSharedVolume({
        ...replicaMount(volume.id),
        readonly: true,
      }),
      'restore-database',
      async (sub) => {
        const source = sub.subpath(replicaDb(nodeId))
        if (!populated(await statIfPresent(source))) {
          throw new Error(
            i18n('${volume} holds no non-empty replica of node ${nodeId}.', {
              volume: volume.name,
              nodeId,
            }),
          )
        }
        for (const suffix of ['', ...recoverySidecars]) {
          if (suffix && !(await statIfPresent(source + suffix))) continue
          const target = `${incoming}/${dbName}${suffix}`
          await copyFile(source + suffix, target)
          await syncPath(target)
        }
      },
    )
    await syncPath(incoming)
    await rm(stagedDir, { recursive: true, force: true })
    await syncPath(primaryDir)
    await storeJson.merge(effects, {
      dbReplica: { volumeId: volume.id, nodeId },
      restore: undefined,
    })
    await rename(incoming, stagedDir)
    await syncPath(primaryDir)
  } finally {
    await rm(incoming, { recursive: true, force: true })
  }
}

// Startup may install only a copy sealed after persisting its selection.
async function ensurePrimaryDatabase() {
  const live = await statIfPresent(primary)
  const pending = await statIfPresent(stagedDir)
  if (!pending) return populated(live)
  if (!populated(live)) {
    const staged = `${stagedDir}/${dbName}`
    if (!replaceable(live) || !populated(await statIfPresent(staged)))
      return false
    if (live) await rm(primary)
    await removePrimarySidecars()
    // Keep staged sidecars intact until the primary is durable.
    for (const suffix of recoverySidecars) {
      if (await statIfPresent(staged + suffix)) {
        await link(staged + suffix, primary + suffix)
      }
    }
    await syncPath(primaryDir)
    await link(staged, primary)
    await syncPath(primaryDir)
  }
  await rm(stagedDir, { recursive: true })
  await syncPath(primaryDir)
  return true
}

const replicaHealth = (result: 'success' | 'failure', message: string) => ({
  display: i18n('Database Replica'),
  gracePeriod: 0,
  trigger: sdk.trigger.onceTrigger,
  fn: () => ({ result, message }),
})

const blocked = (reason: string, needsRestore = false) => ({
  kind: 'blocked' as const,
  reason,
  needsRestore,
  health: replicaHealth('failure', reason),
})

export async function prepareDatabaseReplica(
  effects: T.Effects,
  selection: ReplicaSelection | null,
  sub: ReturnType<typeof sdk.SubContainer.of>,
) {
  if (!selection) return { kind: 'off' as const }
  // lightningd copies an empty primary over the replica.
  if (!(await ensurePrimaryDatabase())) {
    return blocked(
      i18n(
        'The channel database is missing or empty. Run Restore Database from Replica.',
      ),
      true,
    )
  }
  const volume = (await sdk.getSharedVolumes(effects).const()).find(
    (candidate) => candidate.id === selection.volumeId,
  )
  if (!volume) {
    return blocked(
      i18n(
        'Core Lightning no longer has the shared volume chosen in Database Replica. Grant it again, or turn Database Replica off.',
      ),
    )
  }
  const name = volume.name
  if (volume.readonly) {
    return blocked(
      i18n(
        'Core Lightning has read-only access to ${volume}. Grant it read and write access.',
        { volume: name },
      ),
    )
  }
  if (!replicaCapable(volume)) {
    return blocked(
      i18n(
        '${volume} is not on an attached drive. Choose another volume in Database Replica, or turn it off.',
        { volume: name },
      ),
    )
  }
  const mount = await sub.tryMountSharedVolume({
    ...replicaMount(volume.id),
    readonly: false,
  })
  if (mount.kind === 'unavailable') {
    return blocked(
      i18n(
        'The drive holding ${volume} is not available. Reconnect it, or turn Database Replica off.',
        { volume: name },
      ),
    )
  }
  await ensureReplicaDirectory(sub, selection.nodeId)
  return {
    kind: 'ready' as const,
    volume: name,
    walletArg: `--wallet=sqlite3://${rootDir}/${dbPath}:${replicaDb(selection.nodeId)}`,
    health: replicaHealth(
      'success',
      i18n('Every database change is copied to ${volume}.', { volume: name }),
    ),
  }
}
