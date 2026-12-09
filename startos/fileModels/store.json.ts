import { FileHelper, z } from '@start9labs/start-sdk'
import { sdk } from '../sdk'

const replicaSelection = z.looseObject({
  volumeId: z.string(),
  nodeId: z.string(),
})
export type ReplicaSelection = z.infer<typeof replicaSelection>

const shape = z.looseObject({
  rescan: z.number().optional().catch(undefined),
  watchtowerServer: z.boolean().catch(false),
  watchtowerClients: z.array(z.string()).catch([]),
  watchtowerLabels: z
    .array(z.looseObject({ id: z.string(), label: z.string() }))
    .catch([]),
  restore: z.boolean().optional().catch(undefined),
  customExternalHosts: z.array(z.string()).catch([]),
  uiPasswordSet: z.boolean().optional().catch(undefined),
  // Verbatim: the companion's task compares it byte for byte.
  clearnetVpn: z
    .looseObject({
      config: z.string(),
      announce: z.string().nullable().catch(null),
    })
    .nullable()
    .catch(null),
  dbReplica: replicaSelection.nullable().catch(null),
})

export const storeJson = FileHelper.json(
  { base: sdk.volumes.main, subpath: '/store.json' },
  shape,
)
