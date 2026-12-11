import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '26.6.10:21',
  releaseNotes: {
    en_US:
      "Pay Invoice asks you to tick that you decoded the invoice and confirmed its amount and destination before it sends. Stopping Core Lightning no longer waits on a health check that is still running, and its peer, gRPC and watchtower ports are forwarded over TCP only. The next backup to a drive deletes any copy of the channel database an older version left there. The new Database Replica action keeps a live copy of the channel database on a separate drive, and a restore can resume your channels from it instead of force-closing them. Database Replica warns that the replica is not encrypted and holds the node's runes, so keep its drive physically secure.",
    es_ES:
      'Pagar factura te pide marcar que has decodificado la factura y confirmado su importe y destino antes de enviar el pago. Detener Core Lightning ya no espera a una comprobación de estado en curso, y sus puertos de pares, gRPC y watchtower se reenvían solo por TCP. La próxima copia de seguridad en una unidad elimina cualquier copia de la base de datos de canales que una versión anterior haya dejado allí. La nueva acción Réplica de la base de datos mantiene una copia continua de la base de datos de canales en otra unidad, y una restauración puede reanudar tus canales desde ella en lugar de cerrarlos forzosamente. Réplica de la base de datos advierte que la réplica no está cifrada y contiene las runas del nodo, así que mantén su unidad físicamente segura.',
    de_DE:
      'Rechnung bezahlen verlangt vor dem Senden, dass du bestätigst, die Rechnung dekodiert und Betrag und Ziel geprüft zu haben. Das Stoppen von Core Lightning wartet nicht mehr auf eine laufende Zustandsprüfung, und die Peer-, gRPC- und Watchtower-Ports werden nur noch über TCP weitergeleitet. Die nächste Sicherung auf ein Laufwerk löscht jede Kopie der Kanaldatenbank, die eine ältere Version dort hinterlassen hat. Die neue Aktion Datenbankreplikat hält eine fortlaufende Kopie der Kanaldatenbank auf einem anderen Laufwerk, und eine Wiederherstellung kann deine Kanäle daraus fortsetzen, statt sie zwangsweise zu schließen. Datenbankreplikat weist darauf hin, dass das Replikat nicht verschlüsselt ist und die Runes des Nodes enthält; bewahre sein Laufwerk daher physisch sicher auf.',
    pl_PL:
      'Zapłać fakturę wymaga przed wysłaniem zaznaczenia, że faktura została zdekodowana, a jej kwota i miejsce docelowe potwierdzone. Zatrzymanie Core Lightning nie czeka już na trwające sprawdzenie stanu, a porty peer, gRPC i watchtower są przekierowywane tylko przez TCP. Następna kopia zapasowa na dysku usuwa każdą kopię bazy danych kanałów pozostawioną tam przez starszą wersję. Nowa akcja Replika bazy danych utrzymuje ciągłą kopię bazy danych kanałów na innym dysku, a przywracanie może z niej wznowić kanały zamiast wymuszać ich zamknięcie. Replika bazy danych ostrzega, że replika nie jest zaszyfrowana i zawiera runy węzła, więc przechowuj jej dysk w fizycznie bezpiecznym miejscu.',
    fr_FR:
      'Payer une facture vous demande de cocher que vous avez décodé la facture et confirmé son montant et sa destination avant l’envoi. L’arrêt de Core Lightning n’attend plus une vérification d’état en cours, et ses ports pair, gRPC et watchtower sont transférés en TCP uniquement. La prochaine sauvegarde sur un disque supprime toute copie de la base de données des canaux laissée par une version antérieure. La nouvelle action Réplique de la base de données conserve une copie continue de la base de données des canaux sur un autre disque, et une restauration peut reprendre vos canaux depuis celle-ci au lieu de les fermer de force. Réplique de la base de données avertit que la réplique n’est pas chiffrée et contient les runes du nœud : gardez donc son disque en lieu sûr.',
  },
  migrations: {
    up: async () => {},
    down: IMPOSSIBLE,
  },
})
