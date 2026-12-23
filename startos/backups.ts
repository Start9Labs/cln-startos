import { copyFile } from 'fs/promises'
import { posix } from 'node:path'
import {
  prepareEmergencyRecovery,
  requestReplicaRestore,
} from './actions/restoreDatabase'
import { channelDbBackupExclusions } from './channelDatabase'
import { clnConfig } from './fileModels/config'
import { configJson } from './fileModels/config.json'
import { storeJson } from './fileModels/store.json'
import { teosToml } from './fileModels/teos.toml'
import { i18n } from './i18n'
import { sdk } from './sdk'

const backupVolume = sdk.volumes.main

export const { createBackup, restoreInit } = sdk.setupBackups(
  async ({ effects }) =>
    sdk.Backups.ofVolumes(backupVolume.id)
      .setOptions({
        exclude: [
          ...channelDbBackupExclusions,
          'bitcoin/gossip_store',
          'data/app/application-cln.log',
          // Copies the SDK sets aside of config files it couldn't parse.
          ...[clnConfig, storeJson, configJson, teosToml].map(
            ({ path }) =>
              `/${posix.relative(backupVolume.path, path)}.unparseable-*`,
          ),
        ],
      })
      .setPostRestore(async (effects) => {
        // CLN's chanbackup plugin keeps emergency.recover describing the
        // CURRENT channel set, so once the restored node processes (and
        // forgets) the old channels, it rewrites the file without them.
        // Snapshot the restored copy first: it is the last file that can
        // rebuild recovery stubs for the pre-backup channels (lightning-cli
        // emergencyrecover / recoverchannel), and this copy is never touched.
        const scb = '/media/startos/volumes/main/bitcoin/emergency.recover'
        await copyFile(
          scb,
          `${scb}.restored-${new Date().toISOString().slice(0, 10)}`,
        ).catch(() => {})

        if (await storeJson.read((s) => s.dbReplica).once()) {
          await requestReplicaRestore(
            effects,
            i18n(
              'This node kept a replica of its channel database. Restore the database from the replica to resume your channels, or recover without it by force-closing every channel.',
            ),
          )
        } else {
          await prepareEmergencyRecovery(effects)
        }
      }),
)
