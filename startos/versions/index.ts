import { VersionGraph } from '@start9labs/start-sdk'
import { current } from './current'
import { v_26_6_2_0 } from './v26.6.2_0'
import { v_26_6_8_3 } from './v26.6.8_3'
import { v_26_6_10_3 } from './v26.6.10_3'
import { v_26_6_10_7 } from './v26.6.10_7'
import { v_26_6_10_9 } from './v26.6.10_9'
import { v_26_6_10_14 } from './v26.6.10_14'
import { v_26_12_0 } from './v26.12_0'

export const versionGraph = VersionGraph.of({
  current,
  other: [
    v_26_6_2_0,
    v_26_6_8_3,
    v_26_6_10_3,
    v_26_6_10_7,
    v_26_6_10_9,
    v_26_6_10_14,
    v_26_12_0,
  ],
})
