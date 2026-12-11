import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '26.6.10:21',
  releaseNotes: {
    en_US:
      "Database Replica warns that the replica is not encrypted and holds the node's runes, so keep its drive physically secure.",
    es_ES:
      'Réplica de la base de datos advierte que la réplica no está cifrada y contiene las runas del nodo, así que mantén su unidad físicamente segura.',
    de_DE:
      'Datenbankreplikat weist darauf hin, dass das Replikat nicht verschlüsselt ist und die Runes des Nodes enthält; bewahre sein Laufwerk daher physisch sicher auf.',
    pl_PL:
      'Replika bazy danych ostrzega, że replika nie jest zaszyfrowana i zawiera runy węzła, więc przechowuj jej dysk w fizycznie bezpiecznym miejscu.',
    fr_FR:
      'Réplique de la base de données avertit que la réplique n’est pas chiffrée et contient les runes du nœud : gardez donc son disque en lieu sûr.',
  },
  migrations: {
    up: async () => {},
    down: IMPOSSIBLE,
  },
})
