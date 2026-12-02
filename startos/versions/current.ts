import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '26.6.10:16',
  releaseNotes: {
    en_US: `- [Web UI 26.12.1](https://github.com/ElementsProject/cln-application/releases/tag/v26.12): with the display unit set to BTC, invoice amounts, sent payments, withdrawals and the Bookkeeper tables and charts show the exact amount instead of a rounded value or 0.
- [xrebalance 0.4.12](https://github.com/ksedgwic/xrebalance/compare/v0.4.11...v0.4.12): a failed part of a CLBOSS rebalance no longer keeps its liquidity reserved, so later rebalances can use it again. Affects nodes with CLBOSS enabled.`,
    es_ES: `- [Interfaz web 26.12.1](https://github.com/ElementsProject/cln-application/releases/tag/v26.12): con la unidad de visualización en BTC, los importes de facturas, los pagos enviados, los retiros y las tablas y gráficos de Bookkeeper muestran el importe exacto en lugar de un valor redondeado o 0.
- [xrebalance 0.4.12](https://github.com/ksedgwic/xrebalance/compare/v0.4.11...v0.4.12): una parte fallida de un reequilibrio de CLBOSS ya no deja su liquidez reservada, por lo que los reequilibrios posteriores pueden volver a usarla. Afecta a los nodos con CLBOSS activado.`,
    de_DE: `- [Weboberfläche 26.12.1](https://github.com/ElementsProject/cln-application/releases/tag/v26.12): Mit BTC als Anzeigeeinheit zeigen Rechnungsbeträge, gesendete Zahlungen, Abhebungen sowie die Bookkeeper-Tabellen und -Diagramme den genauen Betrag statt eines gerundeten Werts oder 0.
- [xrebalance 0.4.12](https://github.com/ksedgwic/xrebalance/compare/v0.4.11...v0.4.12): Ein fehlgeschlagener Teil eines CLBOSS-Rebalancings hält seine Liquidität nicht mehr reserviert, sodass spätere Rebalancings sie wieder nutzen können. Betrifft Knoten mit aktiviertem CLBOSS.`,
    pl_PL: `- [Interfejs WWW 26.12.1](https://github.com/ElementsProject/cln-application/releases/tag/v26.12): przy jednostce wyświetlania BTC kwoty faktur, wysłane płatności, wypłaty oraz tabele i wykresy Bookkeeper pokazują dokładną kwotę zamiast zaokrąglonej wartości lub 0.
- [xrebalance 0.4.12](https://github.com/ksedgwic/xrebalance/compare/v0.4.11...v0.4.12): nieudana część równoważenia CLBOSS nie pozostawia już zarezerwowanej płynności, więc kolejne równoważenia mogą z niej ponownie korzystać. Dotyczy węzłów z włączonym CLBOSS.`,
    fr_FR: `- [Interface web 26.12.1](https://github.com/ElementsProject/cln-application/releases/tag/v26.12) : avec l'unité d'affichage en BTC, les montants des factures, les paiements envoyés, les retraits ainsi que les tableaux et graphiques de Bookkeeper affichent le montant exact au lieu d'une valeur arrondie ou de 0.
- [xrebalance 0.4.12](https://github.com/ksedgwic/xrebalance/compare/v0.4.11...v0.4.12) : une partie échouée d'un rééquilibrage CLBOSS ne garde plus sa liquidité réservée, si bien que les rééquilibrages suivants peuvent à nouveau l'utiliser. Concerne les nœuds où CLBOSS est activé.`,
  },
  migrations: {
    up: async () => {},
    down: IMPOSSIBLE,
  },
})
