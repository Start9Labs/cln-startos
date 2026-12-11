import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '26.6.10:21',
  releaseNotes: {
    en_US:
      "Database Replica warns that anyone holding the replica's drive can use the node's runes, so keep it as secure as the server itself. While Core Lightning brings its database replica up to date, its status says so.",
    es_ES:
      'Réplica de la base de datos advierte que cualquiera que tenga la unidad de la réplica puede usar las runas del nodo, así que mantenla tan segura como el propio servidor. Mientras Core Lightning actualiza su réplica de la base de datos, su estado lo indica.',
    de_DE:
      'Datenbankreplikat weist darauf hin, dass jeder, der das Laufwerk des Replikats hat, die Runes des Nodes verwenden kann; bewahre es daher so sicher auf wie den Server selbst. Während Core Lightning sein Datenbankreplikat auf den neuesten Stand bringt, zeigt sein Status das an.',
    pl_PL:
      'Replika bazy danych ostrzega, że każdy, kto ma dysk z repliką, może użyć run węzła, więc przechowuj go tak bezpiecznie jak sam serwer. Gdy Core Lightning aktualizuje replikę bazy danych, jego stan to pokazuje.',
    fr_FR:
      'Réplique de la base de données avertit que quiconque détient le disque de la réplique peut utiliser les runes du nœud : gardez-le donc aussi bien protégé que le serveur lui-même. Pendant que Core Lightning met à jour sa réplique de la base de données, son état l’indique.',
  },
  migrations: {
    up: async () => {},
    down: IMPOSSIBLE,
  },
})
