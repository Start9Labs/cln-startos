import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '26.6.10:22',
  releaseNotes: {
    en_US:
      "The rune that RTL and Show CLNrest Connection use cannot load plugins, change Core Lightning's configuration, export or replace secrets, read Core Lightning's full log, or manage runes. Once Core Lightning has started, wallets that connected with this rune need to connect again, and RTL needs a restart. Read-only runes from Create Rune leave out Core Lightning's full log, CLNrest's websocket and invoice requests; to apply that to read-only runes created earlier, run Revoke All Runes and create new ones.",
    es_ES:
      'La runa que usan RTL y Mostrar conexión CLNrest no puede cargar plugins, cambiar la configuración de Core Lightning, exportar ni reemplazar secretos, leer el registro completo de Core Lightning ni gestionar runas. Cuando Core Lightning se haya iniciado, las billeteras que se conectaron con esta runa deben volver a conectarse, y RTL necesita reiniciarse. Las runas de Solo lectura de Crear runa excluyen el registro completo de Core Lightning, el websocket de CLNrest y las solicitudes de factura; para aplicarlo a las runas de solo lectura creadas antes, ejecuta Revocar todas las runas y crea otras nuevas.',
    de_DE:
      'Die Rune, die RTL und CLNrest-Verbindung anzeigen verwenden, kann keine Plugins laden, die Konfiguration von Core Lightning nicht ändern, keine Geheimnisse exportieren oder ersetzen, das vollständige Protokoll von Core Lightning nicht lesen und keine Runes verwalten. Sobald Core Lightning gestartet ist, müssen sich Wallets, die sich mit dieser Rune verbunden haben, neu verbinden, und RTL braucht einen Neustart. Runes mit Nur Lesen aus Rune erstellen schließen das vollständige Protokoll von Core Lightning, den Websocket von CLNrest und Rechnungsanfragen aus; um das auf früher erstellte Nur-Lesen-Runes anzuwenden, führe Alle Runes widerrufen aus und erstelle neue.',
    pl_PL:
      'Runa używana przez RTL i Pokaż połączenie CLNrest nie może ładować wtyczek, zmieniać konfiguracji Core Lightning, eksportować ani zastępować sekretów, czytać pełnego dziennika Core Lightning ani zarządzać runami. Gdy Core Lightning się uruchomi, portfele połączone tą runą muszą połączyć się ponownie, a RTL wymaga ponownego uruchomienia. Runy Tylko do odczytu z Utwórz runę nie obejmują pełnego dziennika Core Lightning, websocketu CLNrest ani żądań faktur; aby objąć tym runy tylko do odczytu utworzone wcześniej, uruchom Unieważnij wszystkie runy i utwórz nowe.',
    fr_FR:
      'La rune qu’utilisent RTL et Afficher la connexion CLNrest ne peut pas charger de plugins, modifier la configuration de Core Lightning, exporter ni remplacer de secrets, lire le journal complet de Core Lightning, ni gérer les runes. Une fois Core Lightning démarré, les portefeuilles connectés avec cette rune doivent se reconnecter, et RTL doit être redémarré. Les runes Lecture seule de Créer une rune excluent le journal complet de Core Lightning, le websocket de CLNrest et les demandes de facture ; pour l’appliquer aux runes en lecture seule créées auparavant, lancez Révoquer toutes les runes et créez-en de nouvelles.',
  },
  migrations: {
    up: async () => {},
    down: IMPOSSIBLE,
  },
})
