import { rm } from 'node:fs/promises'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import {
  adminCommandoEnv,
  blacklistRuneRange,
  errorMessage,
  lightningCli,
  mainMounts,
} from '../utils'

export const revokeRunes = sdk.Action.withoutInput(
  // id
  'revoke-runes',

  // metadata
  async ({ effects }) => ({
    name: i18n('Revoke All Runes'),
    description: i18n(
      "Revokes every rune recorded in this node's database. Runes missing from a restored database may still work. Use this if a rune may have been copied or exposed, or if an app with RPC access to this node may have created one without your knowledge.",
    ),
    warning: i18n(
      'This revokes the recorded runes, including ones you still rely on. Services that depend on Core Lightning get new runes when it restarts. Once Core Lightning is running again, restart Ride The Lightning if it uses this node, connect wallets again from Show CLNrest Connection or the Connect Wallet screen in the web UI, whichever set them up, and give any other app a new rune from Create Rune.',
    ),
    allowedStatuses: 'only-running',
    group: null,
    visibility: 'enabled',
  }),

  // the execution function
  async ({ effects }) => {
    const outcome = await sdk.SubContainer.withTemp(
      effects,
      { imageId: 'lightning' },
      mainMounts,
      'revoke-runes',
      async (subc) => {
        const shown = await subc.exec([...lightningCli, '-J', 'showrunes'])
        if (shown.exitCode !== 0) return { error: errorMessage(shown) } as const

        const { runes } = JSON.parse(shown.stdout as string) as {
          runes: { unique_id: string }[]
        }
        if (!runes.length) return { revoked: 0 } as const

        // A restored database may omit previously issued runes.
        const last = Math.max(...runes.map((r) => Number(r.unique_id)))
        const blacklisted = await blacklistRuneRange(subc, '0', String(last))
        return blacklisted.exitCode === 0
          ? ({ revoked: runes.length } as const)
          : ({ error: errorMessage(blacklisted) } as const)
      },
    )

    if ('error' in outcome)
      return {
        version: '1',
        title: i18n('Failed to Revoke Runes'),
        message: i18n('Revoking the runes failed. Its error output is below.'),
        result: {
          type: 'multiline',
          value: String(outcome.error),
          copyable: true,
          masked: false,
          qr: false,
          filename: null,
        },
      }

    // The commando-config and export-credentials oneshots replace the UI's and dependents' runes on the way back up.
    if (outcome.revoked) {
      // Show CLNrest Connection then reports not ready until commando-config writes the replacement.
      await rm(adminCommandoEnv, { force: true })
      await sdk.restart(effects)
    }

    return {
      version: '1',
      title: i18n('Success'),
      message: outcome.revoked
        ? i18n(
            'All recorded runes are now revoked, and Core Lightning is restarting to issue fresh runes to the web UI and to services that depend on it. Once Core Lightning is running again, restart Ride The Lightning if it uses this node, connect wallets again from Show CLNrest Connection or the Connect Wallet screen in the web UI, whichever set them up, and give any other app a new rune from the "Create Rune" action.',
          )
        : i18n("This node's database contains no runes."),
      result: null,
    }
  },
)
