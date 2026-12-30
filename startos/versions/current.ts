import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '26.12.1:3',
  releaseNotes: {
    en_US:
      'The Synced health check now fails when Core Lightning cannot get blocks from Bitcoin, and shows progress when it falls behind.',
    es_ES:
      'La comprobación de estado Sincronizado ahora falla cuando Core Lightning no puede obtener bloques de Bitcoin, y muestra el progreso cuando se queda atrás.',
    de_DE:
      'Die Zustandsprüfung „Synchronisiert“ schlägt jetzt fehl, wenn Core Lightning keine Blöcke von Bitcoin abrufen kann, und zeigt den Fortschritt an, wenn es zurückliegt.',
    pl_PL:
      'Kontrola stanu „Zsynchronizowano” zgłasza teraz błąd, gdy Core Lightning nie może pobrać bloków z Bitcoina, i pokazuje postęp, gdy pozostaje w tyle.',
    fr_FR:
      'Le contrôle d’état « Synchronisé » échoue désormais lorsque Core Lightning ne peut pas obtenir de blocs auprès de Bitcoin, et affiche la progression lorsqu’il prend du retard.',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
