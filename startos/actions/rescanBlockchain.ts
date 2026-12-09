import { T } from '@start9labs/start-sdk'
import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { sdk } from '../sdk'

const { InputSpec, Value } = sdk

const rescanBlockchainSpec = InputSpec.of({
  rescan: Value.number({
    name: i18n('Depth (or Blockheight if prefixed with a hyphen)'),
    description: i18n(
      'A positive number rescans that many blocks back from the tip. A negative number rescans from that block height to the tip: -800000 starts at block 800,000.',
    ),
    default: null,
    integer: true,
    required: true,
    placeholder: '-600000',
  }),
})

export const rescanBlockchain = sdk.Action.withInput(
  // id
  'rescan-blockchain',

  // metadata
  async ({ effects }) => ({
    name: i18n('Rescan Blockchain'),
    description: i18n(
      "Rescan the blockchain from a specified height or depth. If rescanning from a specific blockheight, enter a negative number i.e. '-600000' to rescan from block 600,000 to the tip. Alternatively, you can enter a positive number as the depth i.e. '10000' to rescan the last 10,000 blocks from the tip",
    ),
    warning: null,
    allowedStatuses: 'any',
    group: null,
    visibility: 'enabled',
  }),

  // Input Spec
  rescanBlockchainSpec,

  // Read
  async ({ effects }) => {},

  // the execution function
  async ({ effects, input }) => {
    await storeJson.merge(effects, { rescan: input.rescan })

    return {
      version: '1',
      title: i18n('Success'),
      message: i18n(
        'If CLN is running it will be restarted now to begin the rescan. If CLN is stopped it will rescan the next time CLN is started',
      ),
      result: null,
    }
  },
)

// A restored wallet database is empty: the balance reads zero until a
// blockchain rescan re-discovers the wallet's coins, and nothing else in the
// UI says so.
export const raiseRescanTask = (effects: T.Effects) =>
  sdk.action.createOwnTask(effects, rescanBlockchain, 'important', {
    reason: i18n(
      'After restoring from backup, your on-chain balance reads zero until the blockchain is rescanned. Run this action with a blockheight from before your node was first created, prefixed with a hyphen (for example -800000). The rescan takes hours; the Synced health check stays red while it works — leave Core Lightning and Bitcoin running until it turns green.',
    ),
  })
