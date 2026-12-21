import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '26.12.1:2',
  releaseNotes: {
    en_US:
      'Other services on this server can now connect to Core Lightning with a credential that can create and look up invoices but cannot spend.',
    es_ES:
      'Otros servicios de este servidor ya pueden conectarse a Core Lightning con una credencial que permite crear y consultar facturas, pero no gastar.',
    de_DE:
      'Andere Dienste auf diesem Server können sich jetzt mit Zugangsdaten mit Core Lightning verbinden, die Rechnungen erstellen und abfragen, aber nichts ausgeben können.',
    pl_PL:
      'Inne usługi na tym serwerze mogą teraz łączyć się z Core Lightning za pomocą poświadczenia, które pozwala tworzyć i sprawdzać faktury, ale nie wydawać środków.',
    fr_FR:
      'Les autres services de ce serveur peuvent désormais se connecter à Core Lightning avec un identifiant qui permet de créer et de consulter des factures, mais pas de dépenser.',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
