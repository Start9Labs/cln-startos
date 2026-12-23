import { copyFile } from 'fs/promises'
import {
  prepareEmergencyRecovery,
  requestReplicaRestore,
} from './actions/restoreDatabase'
import { channelDbBackupExclusions } from './channelDatabase'
import { storeJson } from './fileModels/store.json'
import { i18n } from './i18n'
import { sdk } from './sdk'

export const { createBackup, restoreInit } = sdk.setupBackups(
  async ({ effects }) =>
    sdk.Backups.ofVolumes('main')
      .setOptions({
        exclude: [
          ...channelDbBackupExclusions,
          'bitcoin/gossip_store',
          'data/app/application-cln.log',
          // Copies the SDK sets aside of config files it couldn't parse.
          '/config.unparseable-*',
          '/store.json.unparseable-*',
          '/data/app/config.json.unparseable-*',
          '/.teos/teos.toml.unparseable-*',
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
