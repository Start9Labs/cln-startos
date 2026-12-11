import { replicaCapable, replicaDir, replicaMount } from '../channelDatabase'
import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { errorMessage, mainMounts, rootDir } from '../utils'
import { literal } from './payments'

const { InputSpec, Value } = sdk

export const databaseReplica = sdk.Action.withInput(
  // id
  'database-replica',

  // metadata
  async ({ effects }) => ({
    name: i18n('Database Replica'),
    description: i18n(
      "Keep a continuous copy of the channel database on a shared volume, so that a restore from backup can resume your channels instead of force-closing them. Choose a volume on a separate drive from the server's data drive. Core Lightning stops if that drive goes away, and stays stopped until it returns or the replica is turned off.",
    ),
    warning: i18n(
      "Anyone holding the replica's drive can read the runes apps use to connect to this node, some with full control of its funds, and the node's payment history. Keep the drive as secure as the server itself.\n\nIf the drive is lost or stolen, select **${off}** to let Core Lightning start without it. Once the node is back up, run **${revokeRunes}** and reconnect affected apps with new runes.",
      { off: i18n('Off'), revokeRunes: i18n('Revoke All Runes') },
    ),
    allowedStatuses: 'only-running',
    group: null,
    visibility: 'enabled',
  }),

  // input spec
  InputSpec.of({
    volume: Value.dynamicSelect(async ({ effects }) => {
      const volumes = (await sdk.getSharedVolumes(effects).once()).filter(
        replicaCapable,
      )
      return {
        name: i18n('Shared volume'),
        description: i18n(
          "A shared volume on an attached drive appears here once you grant Core Lightning read and write access to it. Volumes on the server's data drive, volumes restored from a backup and network shares are not offered.",
        ),
        values: Object.fromEntries([
          ['off', i18n('Off')],
          ...volumes.map((v) => [v.id, v.name]),
        ]),
        default: 'off',
      }
    }),
  }),

  // pre-fill
  async ({ effects }) => ({
    volume:
      (await storeJson.read((s) => s.dbReplica?.volumeId).once()) ?? 'off',
  }),

  // execution
  async ({ effects, input }) => {
    if (input.volume === 'off') {
      await storeJson.merge(effects, { dbReplica: null })
      return null
    }

    const volume = (await sdk.getSharedVolumes(effects).once()).find(
      (v) => v.id === input.volume,
    )
    if (!volume || !replicaCapable(volume)) {
      throw new Error(
        i18n(
          'Grant Core Lightning read and write access to a shared volume on an attached drive first, then choose it here.',
        ),
      )
    }

    const nodeId = await sdk.SubContainer.withTemp(
      effects,
      { imageId: 'lightning' },
      mainMounts.mountSharedVolume({
        ...replicaMount(volume.id),
        readonly: false,
      }),
      'database-replica',
      async (sub) => {
        const getinfo = await sub.exec([
          'lightning-cli',
          `--lightning-dir=${rootDir}`,
          'getinfo',
        ])
        const id =
          getinfo.exitCode === 0
            ? (JSON.parse(getinfo.stdout as string).id as string)
            : await storeJson.read((s) => s.dbReplica?.nodeId).once()
        if (!id) {
          throw new Error(
            i18n('Could not read the node id: ${error}', {
              error: literal(errorMessage(getinfo)),
            }),
          )
        }
        await sub.execFail(['mkdir', '-p', replicaDir(id)])
        return id
      },
    )

    await storeJson.merge(effects, {
      dbReplica: { volumeId: volume.id, nodeId },
    })
    return null
  },
)
