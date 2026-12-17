import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

const upstreamRelease =
  '[26.12.1](https://github.com/ElementsProject/lightning/releases/tag/v26.12.1)'

export const current = VersionInfo.of({
  version: '26.12.1:0',
  releaseNotes: {
    en_US: `Updates Core Lightning to ${upstreamRelease}.

- Fixes Core Lightning using a huge amount of memory and CPU and no longer responding after a restart, on nodes with a recently closed channel still being resolved on chain. An affected node recovers on its first start after this update.
- Recovers from a chain reorganization that happens while a closed channel's on-chain resolution is replayed.
- Fixes a channel staying stuck waiting for lockin when the peer confirms it after a restart. A channel already stuck this way recovers on its next start.`,
    es_ES: `Actualiza Core Lightning a ${upstreamRelease}.

- Corrige que Core Lightning usara una cantidad enorme de memoria y CPU y dejara de responder tras un reinicio, en nodos con un canal cerrado recientemente que aún se está resolviendo en cadena. Un nodo afectado se recupera en su primer arranque tras esta actualización.
- Se recupera de una reorganización de la cadena que ocurra mientras se reproduce la resolución en cadena de un canal cerrado.
- Corrige que un canal quedara atascado esperando el lockin cuando el par lo confirma tras un reinicio. Un canal ya atascado así se recupera en su próximo arranque.`,
    de_DE: `Aktualisiert Core Lightning auf ${upstreamRelease}.

- Behebt, dass Core Lightning nach einem Neustart enorm viel Speicher und CPU verbrauchte und nicht mehr reagierte, auf Nodes mit einem kürzlich geschlossenen Kanal, der noch on-chain abgewickelt wird. Ein betroffener Node erholt sich beim ersten Start nach diesem Update.
- Erholt sich von einer Chain-Reorganisation, die während der Wiederholung der On-Chain-Abwicklung eines geschlossenen Kanals auftritt.
- Behebt, dass ein Kanal beim Warten auf das Lockin hängen blieb, wenn die Gegenseite ihn nach einem Neustart bestätigt. Ein bereits so hängender Kanal erholt sich beim nächsten Start.`,
    pl_PL: `Aktualizuje Core Lightning do ${upstreamRelease}.

- Naprawia zużywanie przez Core Lightning ogromnej ilości pamięci i CPU oraz brak odpowiedzi po ponownym uruchomieniu na węzłach z niedawno zamkniętym kanałem, który wciąż jest rozliczany w łańcuchu. Węzeł, którego to dotyczy, wraca do normy przy pierwszym uruchomieniu po tej aktualizacji.
- Obsługuje reorganizację łańcucha, która nastąpi podczas odtwarzania rozliczenia zamkniętego kanału w łańcuchu.
- Naprawia kanał zawieszony w oczekiwaniu na lockin, gdy druga strona potwierdzi go po ponownym uruchomieniu. Kanał już zawieszony w ten sposób wraca do normy przy następnym uruchomieniu.`,
    fr_FR: `Met à jour Core Lightning vers ${upstreamRelease}.

- Corrige une consommation énorme de mémoire et de CPU et l’absence de réponse de Core Lightning après un redémarrage, sur les nœuds ayant un canal récemment fermé encore en cours de règlement on-chain. Un nœud concerné se rétablit au premier démarrage après cette mise à jour.
- Se rétablit après une réorganisation de la chaîne survenant pendant la relecture du règlement on-chain d’un canal fermé.
- Corrige un canal resté bloqué en attente du lockin lorsque le pair le confirme après un redémarrage. Un canal déjà bloqué ainsi se rétablit à son prochain démarrage.`,
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
