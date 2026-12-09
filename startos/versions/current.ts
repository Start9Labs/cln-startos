import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '26.6.10:19',
  releaseNotes: {
    en_US:
      'Pay Invoice asks you to tick that you decoded the invoice and confirmed its amount and destination before it sends. Stopping Core Lightning no longer waits on a health check that is still running, and its peer, gRPC and watchtower ports are forwarded over TCP only. The next backup to a drive deletes any copy of the channel database an older version left there.',
    es_ES:
      'Pagar factura te pide marcar que has decodificado la factura y confirmado su importe y destino antes de enviar el pago. Detener Core Lightning ya no espera a una comprobación de estado en curso, y sus puertos de pares, gRPC y watchtower se reenvían solo por TCP. La próxima copia de seguridad en una unidad elimina cualquier copia de la base de datos de canales que una versión anterior haya dejado allí.',
    de_DE:
      'Rechnung bezahlen verlangt vor dem Senden, dass du bestätigst, die Rechnung dekodiert und Betrag und Ziel geprüft zu haben. Das Stoppen von Core Lightning wartet nicht mehr auf eine laufende Zustandsprüfung, und die Peer-, gRPC- und Watchtower-Ports werden nur noch über TCP weitergeleitet. Die nächste Sicherung auf ein Laufwerk löscht jede Kopie der Kanaldatenbank, die eine ältere Version dort hinterlassen hat.',
    pl_PL:
      'Zapłać fakturę wymaga przed wysłaniem zaznaczenia, że faktura została zdekodowana, a jej kwota i miejsce docelowe potwierdzone. Zatrzymanie Core Lightning nie czeka już na trwające sprawdzenie stanu, a porty peer, gRPC i watchtower są przekierowywane tylko przez TCP. Następna kopia zapasowa na dysku usuwa każdą kopię bazy danych kanałów pozostawioną tam przez starszą wersję.',
    fr_FR:
      'Payer une facture vous demande de cocher que vous avez décodé la facture et confirmé son montant et sa destination avant l’envoi. L’arrêt de Core Lightning n’attend plus une vérification d’état en cours, et ses ports pair, gRPC et watchtower sont transférés en TCP uniquement. La prochaine sauvegarde sur un disque supprime toute copie de la base de données des canaux laissée par une version antérieure.',
  },
  migrations: {
    up: async () => {},
    down: IMPOSSIBLE,
  },
})
