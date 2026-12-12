import { T } from '@start9labs/start-sdk'
import { createHash, randomBytes, scrypt } from 'node:crypto'
import { promisify } from 'node:util'
import {
  rpcHostId as btcRpcHostId,
  rpcPort as btcRpcPort,
} from 'bitcoin-core-startos/startos/utils'
import { sdk } from './sdk'

export const uiPort = 4500
export const wsPort = 4269
export const peerPort = 9735
export const clnrestPort = 3010
export const watchtowerPort = 9814
export const grpcPort = 2106

export const rootDir = '/root/.lightning'
export const lightningCli = ['lightning-cli', `--lightning-dir=${rootDir}`]
export const bitcoinDataDir = '/mnt/bitcoin'

/** Host path of the CLN Application UI's vars file: the node id, its rune and its invoice rune. */
export const commandoEnv = '/media/startos/volumes/main/ui/.commando-env'

/** Host path of the admin rune and node id dependents mount as `public/admin`. */
export const adminCommandoEnv =
  '/media/startos/volumes/public/admin/.commando-env'

export const publicMountpoint = '/mnt/public'
export const rpcFile = `${publicMountpoint}/rpc/lightning-rpc`

export const mainMounts = sdk.Mounts.of()
  .mountVolume({
    volume: sdk.volumes.main,
    subpath: null,
    mountpoint: rootDir,
    readonly: false,
  })
  .mountVolume({
    volume: sdk.volumes.public,
    subpath: null,
    mountpoint: publicMountpoint,
    readonly: false,
  })

// The methods cln-application's backend forwards (ALLOWED_METHODS in apps/backend/source/controllers/lightning.ts), less createrune, which lightningd allows only an unrestricted rune; its invoice rune is minted here.
export const uiRestrictions = [
  [
    'getinfo',
    'listfunds',
    'listpeers',
    'listpeerchannels',
    'listnodes',
    'sql',
    'listsqlschemas',
    'feerates',
    'fundchannel',
    'close',
    'withdraw',
    'newaddr',
    'pay',
    'keysend',
    'invoice',
    'offer',
    'decode',
    'fetchinvoice',
  ].map((m) => `method=${m}`),
]

// What cln-application's Connect Wallet screen creates and recognizes as its invoice rune.
export const invoiceRestrictions = [['method=invoice', 'method=listinvoices']]

/** RPC methods never authorized by the package-issued admin rune. */
export const adminDeniedMethods = [
  'plugin',
  'setconfig',
  'exposesecret',
  'makesecret',
  'recover',
  'createrune',
  'showrunes',
  'blacklistrune',
  'clnrest-register-path',
  'reckless',
]
const adminConditions = adminDeniedMethods.map((method) => `method/${method}`)
export const adminRestrictions = adminConditions.map((condition) => [condition])

/** Host path of the rune dependents mount as `public/payments`. */
export const paymentsRuneFile = '/media/startos/volumes/public/payments/rune'

/** cln-grpc's mTLS files in the lightning dir, copied to `public/grpc` for dependents. */
export const grpcCertFiles = ['ca.pem', 'client.pem', 'client-key.pem']

// Invoicing and paying only: no withdraw, close, fundchannel or connect.
export const paymentsRestrictions = [
  [
    'method=listfunds',
    'method=invoice',
    'method=pay',
    'method=listinvoices',
    'method=listpays',
    'method=waitanyinvoice',
  ],
]

const invalidParamsCode = -32602
export const runeRefusalCodes = [invalidParamsCode, 1501, 1502, 1503]

type RuneSubcontainer = Pick<ReturnType<typeof sdk.SubContainer.of>, 'exec'>
type RuneInfo = {
  unique_id: string
  our_rune?: false
  blacklisted?: true
  restrictions: {
    alternatives: { fieldname: string; condition: string; value: string }[]
  }[]
}

/** Null for a malformed, foreign, or revoked rune. Does not record use. */
export async function readActiveRune(
  subc: RuneSubcontainer,
  rune: string,
): Promise<RuneInfo | null> {
  const res = await subc.exec([
    ...lightningCli,
    '-J',
    '-k',
    'showrunes',
    `rune=${rune}`,
  ])
  const reply = cliJson<{ code?: number; runes?: RuneInfo[] }>(res.stdout)
  if (res.exitCode === 1 && reply?.code === invalidParamsCode) return null
  if (res.exitCode !== 0) {
    throw new Error(`showrunes failed (exit code ${res.exitCode})`)
  }
  const info = reply?.runes?.[0]
  if (
    !info ||
    typeof info.unique_id !== 'string' ||
    !Array.isArray(info.restrictions)
  ) {
    throw new Error('showrunes returned no rune details')
  }
  return info.our_rune === false || info.blacklisted === true ? null : info
}

/** Only a live rune with the exact package policy is current. */
export async function inspectAdminRune(subc: RuneSubcontainer, rune: string) {
  const info = await readActiveRune(subc, rune)
  if (!info) return null

  const conditions = new Set(
    info.restrictions.map(({ alternatives }) => {
      if (alternatives.length !== 1) return null
      const [{ fieldname, condition, value }] = alternatives
      return `${fieldname}${condition}${value}`
    }),
  )
  return {
    id: info.unique_id,
    current:
      info.restrictions.length === adminConditions.length &&
      adminConditions.every((condition) => conditions.has(condition)),
  }
}

export const blacklistRuneRange = (
  subc: RuneSubcontainer,
  start: string,
  end: string,
) =>
  subc.exec([
    ...lightningCli,
    '-k',
    'blacklistrune',
    `start=${start}`,
    `end=${end}`,
  ])

export function cliJson<T>(stdout: unknown): T | null {
  if (typeof stdout !== 'string') return null
  try {
    return JSON.parse(stdout.slice(stdout.indexOf('{'))) as T
  } catch {
    return null
  }
}

// lightning-cli reports an RPC error as a JSON object on stdout, exit code 1, sometimes after `# …` progress lines.
export const errorMessage = (res: { stdout: unknown; stderr: unknown }) => {
  const raw = String(res.stdout || res.stderr).trim()
  const parsed = cliJson<{ message?: unknown }>(raw)
  return parsed?.message ? String(parsed.message) : raw || 'unknown'
}

/**
 * bitcoind's RPC bridge address, resolved through `sdk.host.getBridgeAddress` and
 * split into the `{ host, port }` pair lightningd's config, teos.toml, and the
 * sync health check consume. `.const()` stays churn-free: bitcoind's assigned
 * RPC port persists across its updates/restarts, so CLN restarts only if
 * bitcoind is (re)installed on a new port. `null` while bitcoind's binding is
 * absent, so callers omit the address rather than writing a placeholder.
 */
export const bitcoindRpcBridge = async (effects: T.Effects) => {
  const addr = await sdk.host
    .getBridgeAddress(effects, {
      packageId: 'bitcoind',
      hostId: btcRpcHostId,
      internalPort: btcRpcPort,
      ssl: false,
    })
    .const()
  if (!addr) return null
  const [host, port] = addr.split(':')
  return { host, port: Number(port) }
}

// cln-application's stored format (shared/utils.ts hashPassword): scrypt$N$salt$key, N=16384, keylen 64.
const uiPasswordHash = (salt: Buffer, key: Buffer) =>
  ['scrypt', 16384, salt.toString('hex'), key.toString('hex')].join('$')

// cln-application's browser submits the password's SHA-256 hex digest.
export async function hashUiPassword(password: string) {
  const salt = randomBytes(16)
  const digest = createHash('sha256').update(password).digest('hex')
  return uiPasswordHash(
    salt,
    (await promisify(scrypt)(digest, salt, 64)) as Buffer,
  )
}

export const lockedUiPassword = () =>
  uiPasswordHash(randomBytes(16), randomBytes(64))
