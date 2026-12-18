import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '26.12.1:1',
  releaseNotes: {
    en_US:
      'Translates the Synced health check while Core Lightning catches up to Bitcoin, and the node and watchtower URI labels.',
    es_ES:
      'Traduce la comprobación de estado Sincronizado mientras Core Lightning se pone al día con Bitcoin, y las etiquetas de los URI del nodo y del watchtower.',
    de_DE:
      'Übersetzt die Statusprüfung „Synchronisiert“, während Core Lightning zu Bitcoin aufholt, sowie die Bezeichnungen der Node- und Watchtower-URIs.',
    pl_PL:
      'Tłumaczy kontrolę stanu Zsynchronizowany, gdy Core Lightning nadrabia zaległości względem Bitcoin, oraz etykiety URI węzła i watchtowera.',
    fr_FR:
      'Traduit la vérification d’état Synchronisé pendant que Core Lightning rattrape Bitcoin, ainsi que les libellés des URI du nœud et du watchtower.',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
