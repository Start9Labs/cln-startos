import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'
import { capLegacySlingHopLimits } from '../fileModels/config'

const upstreamRelease =
  '[26.12](https://github.com/ElementsProject/lightning/releases/tag/v26.12)'

export const v_26_12_0 = VersionInfo.of({
  version: '26.12:0',
  releaseNotes: {
    en_US: `Updates Core Lightning to ${upstreamRelease}.

- xpay limits how many parts a payment is split into and avoids nodes that keep failing, and route finding learns from the outcome of earlier payments.
- Forwarding history shows why a forward failed for lack of liquidity or HTLC slots.
- Fixes in splicing, dual funding, offers, onchaind and the watchtower penalty transaction, and against several crashes.
- Updates Sling to 4.3.4, with fixes to rebalancing jobs and their statistics. Saved hop limits of 20 change to 19 to leave room for the return hop.
- The channel database is upgraded. StartOS cannot downgrade this update.`,
    es_ES: `Actualiza Core Lightning a ${upstreamRelease}.

- xpay limita en cuántas partes se divide un pago y evita los nodos que fallan repetidamente, y la búsqueda de rutas aprende del resultado de pagos anteriores.
- El historial de reenvíos muestra por qué un reenvío falló por falta de liquidez o de espacios para HTLC.
- Correcciones en el splicing, la financiación dual, las ofertas, onchaind y la transacción de penalización del watchtower, y contra varios fallos.
- Actualiza Sling a 4.3.4, con correcciones en los trabajos de reequilibrio y sus estadísticas. Los límites guardados de 20 saltos pasan a 19 para dejar espacio para el salto de vuelta.
- Se actualiza la base de datos de canales. StartOS no puede volver a una versión anterior tras esta actualización.`,
    de_DE: `Aktualisiert Core Lightning auf ${upstreamRelease}.

- xpay begrenzt, in wie viele Teile eine Zahlung aufgeteilt wird, und meidet Nodes, die wiederholt fehlschlagen; die Routensuche lernt aus dem Ergebnis früherer Zahlungen.
- Der Weiterleitungsverlauf zeigt, warum eine Weiterleitung mangels Liquidität oder HTLC-Plätzen fehlschlug.
- Korrekturen an Splicing, Dual Funding, Angeboten, onchaind und der Straftransaktion für Watchtower sowie gegen mehrere Abstürze.
- Aktualisiert Sling auf 4.3.4, mit Korrekturen an Rebalancing-Jobs und deren Statistiken. Gespeicherte Limits von 20 Hops werden auf 19 gesenkt, damit Platz für den Rückweg bleibt.
- Die Kanaldatenbank wird aktualisiert. StartOS kann danach nicht auf eine ältere Version zurückwechseln.`,
    pl_PL: `Aktualizuje Core Lightning do ${upstreamRelease}.

- xpay ogranicza liczbę części, na które dzielona jest płatność, i omija węzły, które wielokrotnie zawodzą, a wyszukiwanie tras uczy się na wynikach wcześniejszych płatności.
- Historia przekazań pokazuje, dlaczego przekazanie nie powiodło się z braku płynności lub miejsc na HTLC.
- Poprawki w splicingu, podwójnym finansowaniu, ofertach, onchaind i transakcji karnej watchtowera oraz chroniące przed kilkoma awariami.
- Aktualizuje Sling do 4.3.4, z poprawkami zadań rebalansowania i ich statystyk. Zapisane limity 20 przeskoków zmieniają się na 19, aby uwzględnić przeskok powrotny.
- Baza danych kanałów zostaje zaktualizowana. Po tej aktualizacji StartOS nie może wrócić do wcześniejszej wersji.`,
    fr_FR: `Met à jour Core Lightning vers ${upstreamRelease}.

- xpay limite le nombre de parties d’un paiement et évite les nœuds qui échouent à répétition, et la recherche d’itinéraires tient compte du résultat des paiements précédents.
- L’historique des transferts indique pourquoi un transfert a échoué faute de liquidité ou d’emplacements HTLC.
- Corrections du splicing, du double financement, des offres, d’onchaind et de la transaction de pénalité du watchtower, ainsi que de plusieurs plantages.
- Met à jour Sling vers 4.3.4, avec des corrections des tâches de rééquilibrage et de leurs statistiques. Les limites enregistrées de 20 sauts passent à 19 pour laisser une place au saut de retour.
- La base de données des canaux est mise à niveau. StartOS ne peut pas revenir à une version antérieure après cette mise à jour.`,
  },
  migrations: {
    up: async ({ effects }) => capLegacySlingHopLimits(effects),
    down: IMPOSSIBLE,
  },
})
