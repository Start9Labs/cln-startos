import { FileHelper, T, z } from '@start9labs/start-sdk'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import {
  bitcoinDataDir,
  clnrestPort,
  grpcPort,
  peerPort,
  rpcFile,
  wsPort,
} from '../utils'

// INI coercion helpers: INI parsing returns strings, with duplicate keys producing arrays.
// Each uses .catch(undefined) to match the old optional(t) = t.optional().onMismatch(undefined)

const iniString = z
  .union([z.array(z.string()).transform((a) => a.at(-1)!), z.string()])
  .optional()
  .catch(undefined)

const iniStringArray = z
  .union([z.array(z.string()), z.string().transform((s) => [s])])
  .optional()
  .catch(undefined)

const iniNumber = z
  .union([
    z.array(z.string()).transform((a) => Number(a.at(-1))),
    z.string().transform(Number),
    z.number(),
  ])
  .pipe(z.number())
  .optional()
  .catch(undefined)

// for bare keys: i.e. experimental-dual-fund
const iniBoolean = z
  .union([
    z.string().transform((s) => s === 'true' || s === '1'),
    z.number().transform((n) => !!n),
    z.boolean(),
  ])
  .optional()
  .catch(undefined)

// for keys with boolean values (=true/false)
const iniStringBoolean = z
  .union([
    z.string().transform((s) => s === 'true' || s === '1'),
    z.number().transform((n) => !!n),
    z.boolean(),
  ])
  .transform((x) => `${x}` as 'true' | 'false')
  .optional()
  .catch(undefined)

const iniEnum = <const T extends [string, ...string[]]>(values: T) =>
  z
    .union([z.array(z.string()).transform((a) => a.at(-1)!), z.string()])
    .pipe(z.enum(values))
    .optional()
    .catch(undefined)

export const funderPolicies = ['match', 'available', 'fixed'] as const
export const clbossZerobasefees = [
  'default',
  'required',
  'allow',
  'disallow',
] as const

export const shape = z.looseObject({
  // Enforced by StartOS
  network: z.literal('bitcoin').catch('bitcoin'),
  'bitcoin-rpcconnect': iniString,
  'bitcoin-rpcport': iniNumber,
  'bitcoin-retry-timeout': iniNumber,
  'bitcoin-datadir': z.literal(bitcoinDataDir).catch(bitcoinDataDir),
  'bind-addr': z
    .union([z.array(z.string()), z.string().transform((s) => [s])])
    .catch([`:${peerPort}`, `ws::${wsPort}`]),
  'bitcoin-rpcuser': z.undefined().catch(undefined),
  'bitcoin-rpcpassword': z.undefined().catch(undefined),
  'grpc-port': z.literal(grpcPort).catch(grpcPort),
  'grpc-host': z.literal('[::]').catch('[::]'),
  'rpc-file': z.literal(rpcFile).catch(rpcFile),

  // Dynamic (set at runtime)
  'announce-addr': iniStringArray,
  proxy: iniString,

  // User-configurable
  'always-use-proxy': iniStringBoolean,
  alias: iniString,
  rgb: iniString,
  'clnrest-host': iniString,
  'clnrest-port': iniNumber,
  // Enforced to plaintext (CLN defaults to https) so the Tor onion path can
  // serve plain HTTP; StartOS adds SSL for LAN/clearnet. See interfaces.ts.
  'clnrest-protocol': z.literal('http').optional().catch('http'),
  'fee-base': iniNumber,
  'fee-per-satoshi': iniNumber,
  'min-capacity-sat': iniNumber,
  'funding-confirms': iniNumber,
  'xpay-handle-pay': iniStringBoolean,
  plugin: iniStringArray,
  'funder-lease-requests-only': iniStringBoolean,
  'funder-policy': iniEnum([...funderPolicies]),
  'lease-fee-base-sat': iniNumber,
  'lease-fee-basis': iniNumber,
  'lease-funding-weight': iniNumber,
  'channel-fee-max-base-msat': iniNumber,
  'channel-fee-max-proportional-thousandths': iniNumber,
  'funder-fuzz-percent': iniNumber,
  'funder-fund-probability': iniNumber,
  'funder-policy-mod': iniNumber,
  'funder-min-their-funding': iniNumber,
  'funder-max-their-funding': iniNumber,
  'funder-per-channel-min': iniNumber,
  'funder-per-channel-max': iniNumber,
  'funder-reserve-tank': iniNumber,

  // Experimental
  'experimental-dual-fund': iniBoolean,
  'experimental-shutdown-wrong-funding': iniBoolean,

  // CLBOSS (plugin options, read from config when plugin is loaded at startup)
  'clboss-min-onchain': iniNumber,
  // CLBOSS registers this as a bool option, so a bare key (no =value) makes lightningd refuse to start
  'clboss-auto-close': iniStringBoolean,
  'clboss-zerobasefee': iniEnum([...clbossZerobasefees]),
  'clboss-min-channel': iniNumber,
  'clboss-max-channel': iniNumber,
})

const { InputSpec, Value } = sdk
const secondsPerDay = 86_400

// CLN's unsigned cutoff wraps when the age exceeds Unix time.
const maxAutocleanDays = () => Math.floor(Date.now() / 1000) / secondsPerDay

const autocleanOptions = {
  'failed-forwards': 'autoclean-failedforwards-age',
  'failed-payments': 'autoclean-failedpays-age',
  'expired-invoices': 'autoclean-expiredinvoices-age',
  'network-events': 'autoclean-networkevents-age',
} as const

type AutocleanField = keyof typeof autocleanOptions
type AutocleanInput = Record<AutocleanField, number | null>
const autocleanFields = Object.keys(autocleanOptions) as AutocleanField[]
const autocleanKeys = Object.values(autocleanOptions)

const autocleanAge = (
  name: string,
  description: string,
  defaultLabel = i18n('kept forever'),
) =>
  Value.dynamicNumber(() => ({
    name,
    description,
    default: null,
    required: false as const,
    min: 0,
    max: maxAutocleanDays(),
    integer: false,
    units: 'days',
    footnote: `${i18n('Default')}: ${defaultLabel}`,
  }))

export const autocleanSpec = Value.object(
  {
    name: i18n('Auto-clean'),
    description: i18n(
      "Leave a field empty to use Core Lightning's default, or enter 0 to keep those records forever. These settings do not change retention for successful forwards, successful payments or paid invoices.",
    ),
  },
  InputSpec.of({
    'failed-forwards': autocleanAge(
      i18n('Failed Forwards'),
      i18n(
        'Delete failed forwarding attempts older than this. A busy routing node can collect hundreds of thousands of them, which grows the database and slows tools that read the full forwarding history.',
      ),
    ),
    'failed-payments': autocleanAge(
      i18n('Failed Payments'),
      i18n('Delete failed outgoing payments older than this.'),
    ),
    'expired-invoices': autocleanAge(
      i18n('Expired Invoices'),
      i18n('Delete invoices that expired unpaid longer ago than this.'),
    ),
    'network-events': autocleanAge(
      i18n('Network Events'),
      i18n(
        'Delete records of peer connections, disconnections and other network events older than this.',
      ),
      '30 days',
    ),
  }),
)

export const fullConfigSpec = InputSpec.of({
  raw: Value.hidden(shape),

  // Node identity
  alias: Value.text({
    name: i18n('Alias'),
    default: null,
    required: false,
    description: i18n(
      'The name other Lightning nodes and network explorers show for your node. Leave it empty and Core Lightning uses a name derived from your node ID.',
    ),
    patterns: [
      {
        regex: '.{1,32}',
        description: i18n(
          'Must be at least 1 character and no more than 32 characters',
        ),
      },
    ],
  }),
  color: Value.text({
    name: i18n('Color'),
    default: {
      charset: 'a-f,0-9',
      len: 6,
    },
    required: true,
    description: i18n(
      'The public color of your node on the Lightning Network in hexadecimal.  <b>Default: Random color</b>',
    ),
    patterns: [
      {
        regex: '[0-9a-fA-F]{6}',
        description: i18n(
          'Must be a valid 6 digit hexadecimal RGB value. The first two digits are red, the middle two are green, and the final two are blue.',
        ),
      },
    ],
    footnote: `${i18n('Default')}: randomly generated`,
  }),

  // Network
  'tor-only': Value.triState({
    name: i18n('Tor Only'),
    default: null,
    description: i18n(
      'Only use tor connections.  This increases privacy, at the cost of some performance and reliability.  <b>Default: False</b>',
    ),
    footnote: `${i18n('Default')}: false`,
  }),
  'custom-external-host': Value.text({
    name: i18n('Custom External Host'),
    default: null,
    required: false,
    description: i18n(
      'A public address at which your node can be reached through an external tunnel or VPN endpoint. Enter a domain, optionally followed by a port (e.g. example.com:22222); the port defaults to 9735. This is announced in place of any public IP address StartOS detects, so peers are not handed the home IP the tunnel exists to hide. Your Tor address is still announced.',
    ),
    placeholder: 'example.com:22222',
    patterns: [
      {
        regex: '^([a-zA-Z0-9-]+\\.)+[a-zA-Z]{2,}(:[0-9]{1,5})?$',
        description: i18n(
          'Must be a domain name, optionally followed by :port (e.g. example.com:9735).',
        ),
      },
    ],
    footnote: i18n(
      'Core Lightning resolves this name once at startup and announces the address it resolves to, so restart Core Lightning if the endpoint moves to a new address. It is not announced while Tor Only is on, because Core Lightning cannot resolve a hostname with every connection forced through the proxy.',
    ),
  }),

  // Channels
  'fee-base': Value.number({
    name: i18n('Routing Base Fee'),
    description: i18n(
      'The base fee in millisatoshis you will charge for forwarding payments on your channels.  <b>Default: 1000</b>',
    ),
    default: null,
    required: false,
    min: 0,
    integer: true,
    units: 'millisatoshis',
    footnote: `${i18n('Default')}: 1000 millisatoshis`,
  }),
  'fee-rate': Value.number({
    name: i18n('Routing Fee Rate'),
    description: i18n(
      'The fee rate used when forwarding payments on your channels. The total fee charged is the Base Fee + (amount * Fee Rate / 1,000,000), where the amount is the forwarded amount.  Measured in sats per million.  <b>Default: 10</b>',
    ),
    default: null,
    required: false,
    min: 1,
    max: 1_000_000,
    integer: true,
    units: 'sats per million',
    footnote: `${i18n('Default')}: 10 sats per million`,
  }),
  'min-capacity': Value.number({
    name: i18n('Minimum Channel Capacity'),
    description: i18n(
      "This value defines the minimal effective channel capacity in satoshis to accept for channel opening requests.  This will reject any opening of a channel which can't pass an HTLC of at least this value. Usually this prevents a peer opening a tiny channel, but it can also prevent a channel you open with a reasonable amount and the peer is requesting such a large reserve that the capacity of the channel falls below this.  <b>Default: 10,000</b>",
    ),
    default: null,
    required: false,
    min: 1,
    max: 16_777_215,
    integer: true,
    units: 'satoshis',
    footnote: `${i18n('Default')}: 10000 satoshis`,
  }),
  'funding-confirms': Value.number({
    name: i18n('Required Funding Confirmations'),
    description: i18n(
      'Confirmations required for the funding transaction when the other side opens a channel before the channel is usable.  <b>Default: 3</b>',
    ),
    default: null,
    required: false,
    min: 1,
    max: 6,
    integer: true,
    units: 'blocks',
    footnote: `${i18n('Default')}: 3 blocks`,
  }),

  // Bitcoin
  'bitcoin-retry-timeout': Value.number({
    name: i18n('Bitcoin Retry Timeout'),
    description: i18n(
      'How long Core Lightning keeps retrying a request to Bitcoin before it shuts down. Raise it if Core Lightning stops with "The Bitcoin backend died" while Bitcoin is busy, for example during a reindex.',
    ),
    default: null,
    required: false,
    min: 1,
    integer: true,
    units: 'seconds',
    footnote: `${i18n('Default')}: 60 seconds`,
  }),

  // Payments
  'xpay-handle-pay': Value.triState({
    name: i18n('Xpay'),
    default: null,
    description: i18n(
      'Setting this makes xpay intercept simply pay commands (default false). Note that the response will be different from the normal pay command, however.  <b>Default: Disabled</b>',
    ),
    footnote: `${i18n('Default')}: false`,
  }),

  // Plugins
  clnrest: Value.toggle({
    name: i18n('CLNrest'),
    default: true,
    description: i18n(
      "Distinct from the C-Lightning-REST plugin, CLNRest is a lightweight Python-based built-in Core Lightning plugin (from v23.08) that transforms RPC calls into a REST service. It also broadcasts Core Lightning notifications to listeners connected to its websocket server. By generating REST API endpoints, it enables the execution of Core Lightning's RPC methods behind the scenes and provides responses in JSON format.  <b>Default: True</b>",
    ),
  }),
})

// lightningd reads each value verbatim to the end of the line: no quoting, escaping or inline comments.
function clnIniStringify(data: Record<string, unknown>): string {
  const lines: string[] = []
  const bareFlags: string[] = []

  for (const [key, val] of Object.entries(data)) {
    if (val === undefined || val === false) continue
    if (val === true) {
      bareFlags.push(`${key}\n`)
    } else {
      for (const v of [val].flat()) {
        if (v !== undefined) lines.push(`${key}=${String(v)}\n`)
      }
    }
  }

  return [...lines, ...bareFlags].join('')
}

function clnIniParse(text: string): Record<string, string | string[] | true> {
  const result: Record<string, string | string[] | true> = {}

  for (const line of text.split('\n').map((l) => l.trim())) {
    if (!line || line.startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq < 0) {
      result[line] = true
      continue
    }
    const key = line.slice(0, eq).trim()
    const val = line.slice(eq + 1).trim()
    const prev = result[key]
    result[key] = prev === undefined || prev === true ? val : [prev, val].flat()
  }

  return result
}

export function fileToForm(
  input: z.infer<typeof shape>,
): T.DeepPartial<typeof fullConfigSpec._TYPE> {
  const {
    alias,
    rgb,
    'always-use-proxy': alwaysUseProxy,
    'fee-base': feeBase,
    'fee-per-satoshi': feePerSatoshi,
    'min-capacity-sat': minCapacitySat,
    'funding-confirms': fundingConfirms,
    'bitcoin-retry-timeout': bitcoinRetryTimeout,
    'xpay-handle-pay': xpayHandlePay,
    'clnrest-host': clnrestHost,
    'clnrest-port': clnrestPort,
  } = input

  return {
    raw: input ?? {},
    // The form's text validators reject '', which a bare `alias=` or `rgb=` line parses to.
    alias: alias || undefined,
    color: rgb || undefined,
    'tor-only': alwaysUseProxy === undefined ? null : alwaysUseProxy === 'true',
    'fee-base': feeBase,
    'fee-rate': feePerSatoshi,
    'min-capacity': minCapacitySat,
    'funding-confirms': fundingConfirms,
    'bitcoin-retry-timeout': bitcoinRetryTimeout,
    'xpay-handle-pay':
      xpayHandlePay === undefined ? null : xpayHandlePay === 'true',
    clnrest: !!clnrestHost && !!clnrestPort,
  }
}

function formToFile(
  input: T.DeepPartial<typeof fullConfigSpec._TYPE>,
): z.infer<typeof shape> {
  const {
    raw,
    alias,
    color,
    'tor-only': torOnly,
    'fee-base': feeBase,
    'fee-rate': feeRate,
    'min-capacity': minCapacity,
    'funding-confirms': fundingConfirms,
    'bitcoin-retry-timeout': bitcoinRetryTimeout,
    'xpay-handle-pay': xpayHandlePay,
    clnrest,
  } = input

  // Preserve plugin array from raw (managed externally by plugin actions)
  const plugins = (raw?.plugin || []).filter(
    (p): p is string => typeof p === 'string',
  )

  return {
    ...raw,

    // Clean up DeepPartial array types from raw spread
    'announce-addr': raw?.['announce-addr']?.filter((a): a is string => !!a),

    // Enforced
    network: 'bitcoin' as const,
    // bitcoin-rpcconnect / bitcoin-rpcport come from `raw` (set to bitcoind's
    // bridge address by watchHosts), preserved across config-action writes;
    // absent until bitcoind's binding resolves.
    'bitcoin-rpcconnect': raw?.['bitcoin-rpcconnect'],
    'bitcoin-rpcport': raw?.['bitcoin-rpcport'],
    'bitcoin-datadir': bitcoinDataDir,
    'bitcoin-rpcuser': undefined,
    'bitcoin-rpcpassword': undefined,
    'grpc-port': grpcPort,
    'grpc-host': '[::]',
    'rpc-file': rpcFile,

    // Node identity
    alias: alias || undefined,
    rgb: color,

    // Network
    'always-use-proxy':
      torOnly == null ? undefined : torOnly ? 'true' : 'false',
    'bind-addr': [`:${peerPort}`, `ws::${wsPort}`],

    // Channels
    'fee-base': feeBase ?? undefined,
    'fee-per-satoshi': feeRate ?? undefined,
    'min-capacity-sat': minCapacity ?? undefined,
    'funding-confirms': fundingConfirms ?? undefined,

    // Bitcoin
    'bitcoin-retry-timeout': bitcoinRetryTimeout ?? undefined,

    // Payments
    'xpay-handle-pay':
      xpayHandlePay == null ? undefined : xpayHandlePay ? 'true' : 'false',

    // Plugins
    plugin: plugins.length > 0 ? plugins : undefined,
    'clnrest-host': clnrest ? '0.0.0.0' : undefined,
    'clnrest-port': clnrest ? clnrestPort : undefined,
    'clnrest-protocol': clnrest ? 'http' : undefined,
  }
}

type FormData = T.DeepPartial<typeof fullConfigSpec._TYPE>

const clnConfigPath = { base: sdk.volumes.main, subpath: '/config' }

export const clnConfig = FileHelper.raw<FormData>(
  clnConfigPath,
  (formData) =>
    clnIniStringify(formToFile(formData) as Record<string, unknown>),
  (iniString) => {
    const base = shape.parse(clnIniParse(iniString))
    return fileToForm(base)
  },
  (data) => fullConfigSpec.partialValidator.parse(data),
)

const setconfigFilename = 'config.setconfig'
const clnSetconfig = FileHelper.string({
  base: sdk.volumes.main,
  subpath: `/${setconfigFilename}`,
})

const includesSetconfig = (raw: FormData['raw']) =>
  raw?.[`include ${setconfigFilename}`] === true

const isAutocleanLine = (line: string) =>
  autocleanKeys.some((k) => line.trim().startsWith(`${k}=`))

function parseClnUnsignedInteger(value: string): number | null {
  const digits = value.trim().replace(/^\+/, '')
  if (!/^(?:[1-9][0-9]*|0[0-7]*|0x[0-9a-f]+)$/i.test(digits)) return null
  return /^0[0-7]+$/.test(digits) ? Number.parseInt(digits, 8) : Number(digits)
}

function readAutocleanDays(value: unknown): number | null {
  const raw = Array.isArray(value) ? value.at(-1) : value
  const seconds = typeof raw === 'string' ? parseClnUnsignedInteger(raw) : null
  return seconds === null ? null : seconds / secondsPerDay
}

export async function readAutoclean(raw: FormData['raw']) {
  const text = includesSetconfig(raw) ? await clnSetconfig.read().once() : null
  const effective: Record<string, unknown> = {
    ...raw,
    ...clnIniParse(text ?? ''),
  }
  return Object.fromEntries(
    autocleanFields.map((field) => [
      field,
      readAutocleanDays(effective[autocleanOptions[field]]),
    ]),
  ) as AutocleanInput
}

// Preserve raw ages on reads and unrelated writes; validate only submitted ages.
export function autocleanConfigPatch(input: AutocleanInput) {
  const maxDays = maxAutocleanDays()
  return Object.fromEntries(
    autocleanFields.map((field) => {
      const key = autocleanOptions[field]
      const days = input[field]
      if (days === null) return [key, undefined]
      if (days > maxDays)
        throw new Error(i18n('The auto-clean age is too large.'))
      // Zero disables cleanup; a positive age cannot round to it.
      const seconds =
        days === 0 ? 0 : Math.max(1, Math.round(days * secondsPerDay))
      return [key, seconds]
    }),
  )
}

// Preserve line numbers until lightningd restarts.
export async function releaseSetconfigAutoclean(effects: T.Effects) {
  if (!(await clnConfig.read((conf) => includesSetconfig(conf.raw)).once())) {
    return false
  }
  let changed = false
  await clnSetconfig.update(effects, (text) => {
    if (text === null) return null
    const next = text
      .split('\n')
      .map((line) => (isAutocleanLine(line) ? `# ${line}` : line))
      .join('\n')
    changed = next !== text
    return changed ? next : null
  })
  return changed
}

const slingJobs = FileHelper.string({
  base: sdk.volumes.main,
  subpath: '/bitcoin/sling/jobs.json',
})

// The return hop counts toward BOLT 4's 20-hop limit.
export async function capLegacySlingHopLimits(effects: T.Effects) {
  const maxHops = 19
  const previousMaxHops = maxHops + 1
  const capConfig = (text: string | null) =>
    text?.replace(
      /^([\t ]*sling-maxhops=)([^\r\n]*)/gm,
      (line, prefix, value) =>
        parseClnUnsignedInteger(value) === previousMaxHops
          ? `${prefix}${maxHops}`
          : line,
    ) ?? null

  await FileHelper.string(clnConfigPath).update(effects, capConfig)
  await clnSetconfig.update(effects, capConfig)
  // Other job fields can contain full-precision u64 values.
  await slingJobs.update(
    effects,
    (text) =>
      text?.replace(
        /("maxhops"\s*:\s*)(\d+)(?=\s*[,}])/g,
        (field, prefix, value) =>
          Number(value) === previousMaxHops ? `${prefix}${maxHops}` : field,
      ) ?? null,
  )
}
