import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '26.6.10:18',
  releaseNotes: {
    en_US:
      'Updated the CLN UI to 26.12.2. Signing in with the old password no longer succeeds while the password is being changed. Full notes: https://github.com/ElementsProject/cln-application/releases/tag/v26.12.2',
    es_ES:
      'Se actualizó la interfaz de CLN a 26.12.2. Iniciar sesión con la contraseña anterior ya no funciona mientras se está cambiando la contraseña. Notas completas: https://github.com/ElementsProject/cln-application/releases/tag/v26.12.2',
    de_DE:
      'Die CLN-Oberfläche wurde auf 26.12.2 aktualisiert. Eine Anmeldung mit dem alten Passwort gelingt nicht mehr, während das Passwort gerade geändert wird. Vollständige Hinweise: https://github.com/ElementsProject/cln-application/releases/tag/v26.12.2',
    pl_PL:
      'Zaktualizowano interfejs CLN do wersji 26.12.2. Logowanie starym hasłem nie powiedzie się już w trakcie zmiany hasła. Pełne informacje: https://github.com/ElementsProject/cln-application/releases/tag/v26.12.2',
    fr_FR:
      'Interface CLN mise à jour vers 26.12.2. La connexion avec l’ancien mot de passe n’aboutit plus pendant un changement de mot de passe. Notes complètes : https://github.com/ElementsProject/cln-application/releases/tag/v26.12.2',
  },
  migrations: {
    up: async () => {},
    down: IMPOSSIBLE,
  },
})
