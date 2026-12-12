import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '26.6.10:22',
  releaseNotes: {
    en_US:
      "Read-only runes from Create Rune leave out Core Lightning's full log, CLNrest's websocket and invoice requests; to apply that to read-only runes created earlier, run Revoke All Runes and create new ones.",
    es_ES:
      'Las runas de Solo lectura de Crear runa excluyen el registro completo de Core Lightning, el websocket de CLNrest y las solicitudes de factura; para aplicarlo a las runas de solo lectura creadas antes, ejecuta Revocar todas las runas y crea otras nuevas.',
    de_DE:
      'Runes mit Nur Lesen aus Rune erstellen schließen das vollständige Protokoll von Core Lightning, den Websocket von CLNrest und Rechnungsanfragen aus; um das auf früher erstellte Nur-Lesen-Runes anzuwenden, führe Alle Runes widerrufen aus und erstelle neue.',
    pl_PL:
      'Runy Tylko do odczytu z Utwórz runę nie obejmują pełnego dziennika Core Lightning, websocketu CLNrest ani żądań faktur; aby objąć tym runy tylko do odczytu utworzone wcześniej, uruchom Unieważnij wszystkie runy i utwórz nowe.',
    fr_FR:
      'Les runes Lecture seule de Créer une rune excluent le journal complet de Core Lightning, le websocket de CLNrest et les demandes de facture ; pour l’appliquer aux runes en lecture seule créées auparavant, lancez Révoquer toutes les runes et créez-en de nouvelles.',
  },
  migrations: {
    up: async () => {},
    down: IMPOSSIBLE,
  },
})
