import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '26.6.10:17',
  releaseNotes: {
    en_US: `- **General Settings** has a new Auto-clean group: choose how many days Core Lightning keeps failed forwards, failed payments, expired invoices and network events before deleting them. Values you set earlier with \`setconfig\` appear there.`,
    es_ES: `- **Configuración general** tiene un nuevo grupo, Limpieza automática: elige cuántos días conserva Core Lightning los reenvíos fallidos, los pagos fallidos, las facturas vencidas y los eventos de red antes de eliminarlos. Los valores que hayas fijado antes con \`setconfig\` aparecen ahí.`,
    de_DE: `- **Allgemeine Einstellungen** hat eine neue Gruppe Automatische Bereinigung: Lege fest, wie viele Tage Core Lightning fehlgeschlagene Weiterleitungen, fehlgeschlagene Zahlungen, abgelaufene Rechnungen und Netzwerkereignisse aufbewahrt, bevor es sie löscht. Werte, die du früher mit \`setconfig\` gesetzt hast, erscheinen dort.`,
    pl_PL: `- **Ustawienia ogólne** mają nową grupę Automatyczne czyszczenie: wybierz, przez ile dni Core Lightning przechowuje nieudane przekazania, nieudane płatności, wygasłe faktury i zdarzenia sieciowe przed ich usunięciem. Wartości ustawione wcześniej przez \`setconfig\` pojawiają się tam.`,
    fr_FR: `- **Paramètres généraux** comporte un nouveau groupe, Nettoyage automatique : choisissez pendant combien de jours Core Lightning conserve les transferts échoués, les paiements échoués, les factures expirées et les événements réseau avant de les supprimer. Les valeurs définies auparavant avec \`setconfig\` y apparaissent.`,
  },
  migrations: {
    up: async () => {},
    down: IMPOSSIBLE,
  },
})
