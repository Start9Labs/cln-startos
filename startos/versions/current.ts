import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '26.6.10:18',
  releaseNotes: {
    en_US:
      'Updated the CLN UI to 26.12.2. Fixes a race that could allow sign-in with a just-replaced password. Full notes: https://github.com/ElementsProject/cln-application/releases/tag/v26.12.2',
    es_ES:
      'Se actualizó la interfaz de CLN a 26.12.2. Corrige un fallo que podía permitir iniciar sesión con la contraseña anterior justo después de cambiarla. Notas completas: https://github.com/ElementsProject/cln-application/releases/tag/v26.12.2',
    de_DE:
      'Die CLN-Oberfläche wurde auf 26.12.2 aktualisiert. Behebt einen Fehler, durch den ein gerade ersetztes Passwort bei der Anmeldung noch akzeptiert werden konnte. Vollständige Hinweise: https://github.com/ElementsProject/cln-application/releases/tag/v26.12.2',
    pl_PL:
      'Zaktualizowano interfejs CLN do wersji 26.12.2. Naprawiono błąd, który tuż po zmianie hasła mógł umożliwić zalogowanie się poprzednim hasłem. Pełne informacje: https://github.com/ElementsProject/cln-application/releases/tag/v26.12.2',
    fr_FR:
      'Interface CLN mise à jour vers 26.12.2. Corrige un problème qui pouvait permettre de se connecter avec un mot de passe tout juste remplacé. Notes complètes : https://github.com/ElementsProject/cln-application/releases/tag/v26.12.2',
  },
  migrations: {
    up: async () => {},
    down: IMPOSSIBLE,
  },
})
