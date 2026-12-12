import { T } from '@start9labs/start-sdk'
import {
  canRestoreChannelDb,
  discardPendingReplicaRestore,
  replicaCapable,
  stageReplicaRestore,
} from '../channelDatabase'
import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { raiseRescanTask } from './rescanBlockchain'

const { InputSpec, Value, Variants } = sdk

export const restoreDatabase = sdk.Action.withInput(
  // id
  'restore-database',

  // metadata
  async ({ effects }) => ({
    name: i18n('Restore Database from Replica'),
    description: i18n(
      'Bring back the channel database from its replica, so the node resumes its channels. Without the replica, Core Lightning recovers its funds by force-closing every channel.',
    ),
    warning: null,
    allowedStatuses: 'only-stopped',
    group: null,
    visibility: 'hidden',
  }),

  // input spec
  InputSpec.of({
    source: Value.union({
      name: i18n('Recover'),
      default: 'replica',
      variants: Variants.of({
        replica: {
          name: i18n('From replica'),
          spec: InputSpec.of({
            volume: Value.dynamicSelect(async ({ effects }) => {
              const volumes = (
                await sdk.getSharedVolumes(effects).once()
              ).filter(replicaCapable)
              return {
                name: i18n('Shared volume'),
                description: i18n(
                  'The shared volume holding the replica, on its attached drive. Grant Core Lightning read and write access to it for it to appear here; Core Lightning keeps writing the replica there afterwards.',
                ),
                values: Object.fromEntries(volumes.map((v) => [v.id, v.name])),
                default: null,
              }
            }),
            current: Value.toggle({
              name: i18n(
                'No copy of this node has run since the replica was last written',
              ),
              description: i18n(
                "Starting from a replica that is behind your channels' latest state can lose the funds in them. A replica is out of date if this node ran on another server, or here with Database Replica turned off or set to another volume, after it was last written.",
              ),
              default: false,
            }),
          }),
        },
        none: {
          name: i18n('Without replica: recover by force-closing all channels'),
          spec: InputSpec.of({}),
        },
      }),
    }),
  }),

  // pre-fill
  async ({ effects }) => {},

  // execution
  async ({ effects, input }) => {
    if (!(await canRestoreChannelDb())) {
      throw new Error(
        i18n(
          'Core Lightning already has a channel database, so it was not replaced.',
        ),
      )
    }
    if (input.source.selection === 'none') {
      await discardPendingReplicaRestore()
      await prepareEmergencyRecovery(effects)
      return null
    }

    const { volume: volumeId, current } = input.source.value
    if (!current) {
      throw new Error(
        i18n(
          'Confirm that no copy of this node has run since the replica was last written.',
        ),
      )
    }
    const nodeId = await storeJson.read((s) => s.dbReplica?.nodeId).once()
    if (!nodeId) {
      throw new Error(
        i18n(
          'This node has no record of a replica. Choose Without replica instead.',
        ),
      )
    }
    const volume = (await sdk.getSharedVolumes(effects).once()).find(
      (v) => v.id === volumeId,
    )
    if (!volume || !replicaCapable(volume)) {
      throw new Error(
        i18n(
          'Grant Core Lightning read and write access to the shared volume holding the replica, then choose it here.',
        ),
      )
    }

    await stageReplicaRestore(effects, volume, nodeId)
    return null
  },
)

export const requestReplicaRestore = (effects: T.Effects, reason: string) =>
  sdk.action.createOwnTask(effects, restoreDatabase, 'critical', { reason })

export async function prepareEmergencyRecovery(effects: T.Effects) {
  await storeJson.merge(effects, { dbReplica: null, restore: true })
  await raiseRescanTask(effects)
}
