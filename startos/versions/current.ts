import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

const upstreamRelease =
  '[26.12](https://github.com/ElementsProject/lightning/releases/tag/v26.12)'

export const current = VersionInfo.of({
  version: '26.12:0',
  releaseNotes: {
    en_US: `Updates Core Lightning to ${upstreamRelease}.

- xpay limits how many parts a payment is split into and avoids nodes that keep failing, and route finding learns from the outcome of earlier payments.
- Forwarding history shows why a forward failed for lack of liquidity or HTLC slots.
- Fixes in splicing, dual funding, offers, onchaind and the watchtower penalty transaction, and against several crashes.
- Updates Sling to 4.3.4, with fixes to rebalancing jobs and their statistics.
- The admin rune is replaced at startup to deny the node's internal chain-tracking commands. Restart RTL and reconnect wallets set up through **Show CLNrest Connection**.`,
    es_ES: `Actualiza Core Lightning a ${upstreamRelease}.

- xpay limita en cuántas partes se divide un pago y evita los nodos que fallan repetidamente, y la búsqueda de rutas aprende del resultado de pagos anteriores.
- El historial de reenvíos muestra por qué un reenvío falló por falta de liquidez o de espacios para HTLC.
- Correcciones en el splicing, la financiación dual, las ofertas, onchaind y la transacción de penalización del watchtower, y contra varios fallos.
- Actualiza Sling a 4.3.4, con correcciones en los trabajos de reequilibrio y sus estadísticas.
- La runa de administración se reemplaza al iniciarse para denegar los comandos internos de seguimiento de la cadena del nodo. Reinicia RTL y vuelve a conectar las billeteras configuradas desde **Mostrar conexión CLNrest**.`,
    de_DE: `Aktualisiert Core Lightning auf ${upstreamRelease}.

- xpay begrenzt, in wie viele Teile eine Zahlung aufgeteilt wird, und meidet Nodes, die wiederholt fehlschlagen; die Routensuche lernt aus dem Ergebnis früherer Zahlungen.
- Der Weiterleitungsverlauf zeigt, warum eine Weiterleitung mangels Liquidität oder HTLC-Plätzen fehlschlug.
- Korrekturen an Splicing, Dual Funding, Angeboten, onchaind und der Straftransaktion für Watchtower sowie gegen mehrere Abstürze.
- Aktualisiert Sling auf 4.3.4, mit Korrekturen an Rebalancing-Jobs und deren Statistiken.
- Die Admin-Rune wird beim Start ersetzt, um die internen Befehle des Nodes zur Verfolgung der Blockchain zu sperren. Starte RTL neu und verbinde Wallets, die über **CLNrest-Verbindung anzeigen** eingerichtet wurden, erneut.`,
    pl_PL: `Aktualizuje Core Lightning do ${upstreamRelease}.

- xpay ogranicza liczbę części, na które dzielona jest płatność, i omija węzły, które wielokrotnie zawodzą, a wyszukiwanie tras uczy się na wynikach wcześniejszych płatności.
- Historia przekazań pokazuje, dlaczego przekazanie nie powiodło się z braku płynności lub miejsc na HTLC.
- Poprawki w splicingu, podwójnym finansowaniu, ofertach, onchaind i transakcji karnej watchtowera oraz chroniące przed kilkoma awariami.
- Aktualizuje Sling do 4.3.4, z poprawkami zadań rebalansowania i ich statystyk.
- Runa administracyjna jest zastępowana przy uruchomieniu, aby zablokować wewnętrzne polecenia węzła do śledzenia łańcucha. Uruchom ponownie RTL i połącz ponownie portfele skonfigurowane przez **Pokaż połączenie CLNrest**.`,
    fr_FR: `Met à jour Core Lightning vers ${upstreamRelease}.

- xpay limite le nombre de parties d’un paiement et évite les nœuds qui échouent à répétition, et la recherche d’itinéraires tient compte du résultat des paiements précédents.
- L’historique des transferts indique pourquoi un transfert a échoué faute de liquidité ou d’emplacements HTLC.
- Corrections du splicing, du double financement, des offres, d’onchaind et de la transaction de pénalité du watchtower, ainsi que de plusieurs plantages.
- Met à jour Sling vers 4.3.4, avec des corrections des tâches de rééquilibrage et de leurs statistiques.
- La rune d’administration est remplacée au démarrage pour interdire les commandes internes de suivi de la chaîne du nœud. Redémarrez RTL et reconnectez les portefeuilles configurés via **Afficher la connexion CLNrest**.`,
  },
  migrations: {
    up: async () => {},
    down: IMPOSSIBLE,
  },
})
