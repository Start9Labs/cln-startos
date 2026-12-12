import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '26.6.10:21',
  releaseNotes: {
    en_US:
      "Database Replica warns that anyone holding the replica's drive can use the node's runes, so keep it as secure as the server itself. The rune that RTL and Show CLNrest Connection use cannot load plugins, change Core Lightning's configuration, export or replace secrets, or manage runes. Once Core Lightning has started, wallets that connected with this rune need to connect again, and RTL needs a restart.",
    es_ES:
      'Réplica de la base de datos advierte que cualquiera que tenga la unidad de la réplica puede usar las runas del nodo, así que mantenla tan segura como el propio servidor. La runa que usan RTL y Mostrar conexión CLNrest no puede cargar plugins, cambiar la configuración de Core Lightning, exportar ni reemplazar secretos ni gestionar runas. Cuando Core Lightning se haya iniciado, las billeteras que se conectaron con esta runa deben volver a conectarse, y RTL necesita reiniciarse.',
    de_DE:
      'Datenbankreplikat weist darauf hin, dass jeder, der das Laufwerk des Replikats hat, die Runes des Nodes verwenden kann; bewahre es daher so sicher auf wie den Server selbst. Die Rune, die RTL und CLNrest-Verbindung anzeigen verwenden, kann keine Plugins laden, die Konfiguration von Core Lightning nicht ändern, keine Geheimnisse exportieren oder ersetzen und keine Runes verwalten. Sobald Core Lightning gestartet ist, müssen sich Wallets, die sich mit dieser Rune verbunden haben, neu verbinden, und RTL braucht einen Neustart.',
    pl_PL:
      'Replika bazy danych ostrzega, że każdy, kto ma dysk z repliką, może użyć run węzła, więc przechowuj go tak bezpiecznie jak sam serwer. Runa używana przez RTL i Pokaż połączenie CLNrest nie może ładować wtyczek, zmieniać konfiguracji Core Lightning, eksportować ani zastępować sekretów, ani zarządzać runami. Gdy Core Lightning się uruchomi, portfele połączone tą runą muszą połączyć się ponownie, a RTL wymaga ponownego uruchomienia.',
    fr_FR:
      'Réplique de la base de données avertit que quiconque détient le disque de la réplique peut utiliser les runes du nœud : gardez-le donc aussi bien protégé que le serveur lui-même. La rune qu’utilisent RTL et Afficher la connexion CLNrest ne peut pas charger de plugins, modifier la configuration de Core Lightning, exporter ni remplacer de secrets, ni gérer les runes. Une fois Core Lightning démarré, les portefeuilles connectés avec cette rune doivent se reconnecter, et RTL doit être redémarré.',
  },
  migrations: {
    up: async () => {},
    down: IMPOSSIBLE,
  },
})
