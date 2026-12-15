import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

const upstreamRelease =
  '[26.06.11](https://github.com/ElementsProject/lightning/releases/tag/v26.06.11)'

export const current = VersionInfo.of({
  version: '26.6.11:0',
  releaseNotes: {
    en_US: `Updates Core Lightning to ${upstreamRelease}, a security release with fixes in runes and CLNrest, splicing, dual funding, BOLT12 offers, xpay, onchaind and the watchtower penalty transaction, and against several crashes a peer can cause.

- If your installed build still uses an unrestricted admin rune, Core Lightning replaces it at startup. Restart RTL and reconnect affected wallets through **Show CLNrest Connection**. If you already use the restricted admin rune, no reconnection is needed.
- If a custom rune relies on \`listclnrest-notifications\` for CLNrest notifications, use **Create Rune** to issue a replacement with \`clnrest-notifications\` instead. Keep the other restrictions and reconnect the client with the new rune.`,
    es_ES: `Actualiza Core Lightning a ${upstreamRelease}, una versión de seguridad con correcciones en las runas y CLNrest, el splicing, la financiación dual, las ofertas BOLT12, xpay, onchaind y la transacción de penalización del watchtower, y contra varios fallos que un par puede provocar en el nodo.

- Si tu instalación aún usa una runa de administración sin restricciones, Core Lightning la reemplaza al iniciarse. Reinicia RTL y vuelve a conectar las billeteras afectadas desde **Mostrar conexión CLNrest**. Si ya usas la runa de administración restringida, no es necesario volver a conectarlas.
- Si una runa personalizada depende de \`listclnrest-notifications\` para recibir notificaciones de CLNrest, usa **Crear runa** para emitir otra con \`clnrest-notifications\` en su lugar. Conserva las demás restricciones y vuelve a conectar el cliente con la nueva runa.`,
    de_DE: `Aktualisiert Core Lightning auf ${upstreamRelease}, eine Sicherheitsversion mit Korrekturen an Runes und CLNrest, Splicing, Dual Funding, BOLT12-Angeboten, xpay, onchaind und der Straftransaktion für Watchtower sowie gegen mehrere Abstürze, die ein Peer auslösen kann.

- Wenn deine Installation noch eine uneingeschränkte Admin-Rune verwendet, ersetzt Core Lightning sie beim Start. Starte RTL neu und verbinde betroffene Wallets über **CLNrest-Verbindung anzeigen** erneut. Wenn du bereits die eingeschränkte Admin-Rune verwendest, ist keine neue Verbindung nötig.
- Wenn eine eigene Rune für CLNrest-Benachrichtigungen auf \`listclnrest-notifications\` angewiesen ist, erstelle mit **Rune erstellen** eine neue Rune, die stattdessen \`clnrest-notifications\` erlaubt. Behalte die übrigen Einschränkungen bei und verbinde den Client mit der neuen Rune.`,
    pl_PL: `Aktualizuje Core Lightning do ${upstreamRelease}, wydania bezpieczeństwa z poprawkami w runach i CLNrest, splicingu, podwójnym finansowaniu, ofertach BOLT12, xpay, onchaind i transakcji karnej watchtowera oraz chroniącego przed kilkoma awariami, które może wywołać peer.

- Jeśli Twoja instalacja nadal używa runy administracyjnej bez ograniczeń, Core Lightning zastąpi ją przy uruchomieniu. Uruchom ponownie RTL i połącz ponownie portfele korzystające z tej runy przez **Pokaż połączenie CLNrest**. Jeśli używasz już runy administracyjnej z ograniczeniami, ponowne łączenie nie jest konieczne.
- Jeśli własna runa korzysta z uprawnienia \`listclnrest-notifications\` do odbierania powiadomień CLNrest, użyj akcji **Utwórz runę**, aby utworzyć nową runę z uprawnieniem \`clnrest-notifications\` zamiast niego. Zachowaj pozostałe ograniczenia i połącz klienta z nową runą.`,
    fr_FR: `Met à jour Core Lightning vers ${upstreamRelease}, une version de sécurité qui corrige les runes et CLNrest, le splicing, le double financement, les offres BOLT12, xpay, onchaind et la transaction de pénalité du watchtower, ainsi que plusieurs plantages qu’un pair peut provoquer.

- Si votre installation utilise encore une rune d’administration sans restriction, Core Lightning la remplace au démarrage. Redémarrez RTL et reconnectez les portefeuilles concernés via **Afficher la connexion CLNrest**. Si vous utilisez déjà la rune d’administration restreinte, aucune reconnexion n’est nécessaire.
- Si une rune personnalisée utilise \`listclnrest-notifications\` pour les notifications CLNrest, utilisez **Créer une rune** pour émettre une nouvelle rune qui autorise \`clnrest-notifications\` à la place. Conservez les autres restrictions et reconnectez le client avec la nouvelle rune.`,
  },
  migrations: {
    up: async () => {},
    down: IMPOSSIBLE,
  },
})
