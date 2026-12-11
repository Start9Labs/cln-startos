import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '26.6.10:21',
  releaseNotes: {
    en_US:
      "Database Replica warns that anyone holding the replica's drive can use the node's runes, so keep it as secure as the server itself. With Database Replica on, Core Lightning's starting status says that a new or out-of-date replica first takes a full copy.",
    es_ES:
      'Réplica de la base de datos advierte que cualquiera que tenga la unidad de la réplica puede usar las runas del nodo, así que mantenla tan segura como el propio servidor. Con Réplica de la base de datos activada, el estado de inicio de Core Lightning indica que una réplica nueva o desactualizada recibe primero una copia completa.',
    de_DE:
      'Datenbankreplikat weist darauf hin, dass jeder, der das Laufwerk des Replikats hat, die Runes des Nodes verwenden kann; bewahre es daher so sicher auf wie den Server selbst. Mit aktiviertem Datenbankreplikat weist der Startstatus von Core Lightning darauf hin, dass ein neues oder veraltetes Replikat zuerst eine vollständige Kopie erhält.',
    pl_PL:
      'Replika bazy danych ostrzega, że każdy, kto ma dysk z repliką, może użyć run węzła, więc przechowuj go tak bezpiecznie jak sam serwer. Przy włączonej Replice bazy danych stan uruchamiania Core Lightning informuje, że nowa lub nieaktualna replika najpierw otrzymuje pełną kopię.',
    fr_FR:
      'Réplique de la base de données avertit que quiconque détient le disque de la réplique peut utiliser les runes du nœud : gardez-le donc aussi bien protégé que le serveur lui-même. Avec la Réplique de la base de données activée, l’état de démarrage de Core Lightning indique qu’une réplique nouvelle ou périmée reçoit d’abord une copie complète.',
  },
  migrations: {
    up: async () => {},
    down: IMPOSSIBLE,
  },
})
