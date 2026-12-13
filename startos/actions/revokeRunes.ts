import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { errorMessage, mainMounts, rootDir } from '../utils'

export const revokeRunes = sdk.Action.withoutInput(
  // id
  'revoke-runes',

  // metadata
  async ({ effects }) => ({
    name: i18n('Revoke All Runes'),
    description: i18n(
      'Blacklists every rune this node has issued, so none of them can authenticate again. Use this if a rune may have been copied or exposed, or if an app with RPC access to this node may have created one without your knowledge.',
    ),
    warning: i18n(
      'This revokes every rune, including ones you still rely on. Services that depend on Core Lightning get new runes when it restarts. Once Core Lightning is running again, restart Ride The Lightning if it uses this node, connect wallets again from Show CLNrest Connection or the Connect Wallet screen in the web UI, whichever set them up, and give any other app a new rune from Create Rune.',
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
        const shown = await subc.exec(['lightning-cli', 'showrunes'], {
          cwd: rootDir,
        })
        if (shown.exitCode !== 0) return { error: errorMessage(shown) } as const

        const { runes } = JSON.parse(shown.stdout as string) as {
          runes: { unique_id: string }[]
        }
        if (!runes.length) return { revoked: 0 } as const

        // blacklistrune takes a unique_id range, so one call covers every rune
        // the node has issued.
        const last = Math.max(...runes.map((r) => Number(r.unique_id)))
        const blacklisted = await subc.exec(
          ['lightning-cli', 'blacklistrune', '0', String(last)],
          { cwd: rootDir },
        )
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
    if (outcome.revoked) await sdk.restart(effects)

    return {
      version: '1',
      title: i18n('Success'),
      message: outcome.revoked
        ? i18n(
            'Every rune this node had issued is now revoked, and Core Lightning is restarting to issue fresh runes to the web UI and to services that depend on it. Once Core Lightning is running again, restart Ride The Lightning if it uses this node, connect wallets again from Show CLNrest Connection or the Connect Wallet screen in the web UI, whichever set them up, and give any other app a new rune from the "Create Rune" action.',
          )
        : i18n(
            'This node has not issued any runes, so there was nothing to revoke.',
          ),
      result: null,
    }
  },
)
