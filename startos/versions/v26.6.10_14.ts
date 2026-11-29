import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'
import { sdk } from '../sdk'

export const v_26_6_10_14 = VersionInfo.of({
  version: '26.6.10:14',
  releaseNotes: {
    en_US: `- Removes the Clams Remote setting and the Clams Websocket interface, since Clams Remote is no longer maintained. Core Lightning stops listening on port 7272, and the Clams Websocket host is retired: its external ports are released, and any domain you attached to it is removed.`,
    es_ES: `- Elimina el ajuste Clams Remote y la interfaz Clams Websocket, ya que Clams Remote ya no se mantiene. Core Lightning deja de escuchar en el puerto 7272 y se retira el host Clams Websocket: se liberan sus puertos externos y se elimina cualquier dominio que le hayas asociado.`,
    de_DE: `- Entfernt die Einstellung Clams Remote und die Schnittstelle Clams Websocket, da Clams Remote nicht mehr gepflegt wird. Core Lightning lauscht nicht mehr auf Port 7272, und der Host Clams Websocket wird entfernt: Seine externen Ports werden freigegeben, und jede ihm zugeordnete Domain wird gelöscht.`,
    pl_PL: `- Usuwa ustawienie Clams Remote i interfejs Clams Websocket, ponieważ Clams Remote nie jest już utrzymywany. Core Lightning przestaje nasłuchiwać na porcie 7272, a host Clams Websocket zostaje usunięty: jego porty zewnętrzne są zwalniane, a przypisane do niego domeny są usuwane.`,
    fr_FR: `- Supprime le réglage Clams Remote et l’interface Clams Websocket, Clams Remote n’étant plus maintenu. Core Lightning cesse d’écouter sur le port 7272 et l’hôte Clams Websocket est retiré : ses ports externes sont libérés et tout domaine que vous lui avez associé est supprimé.`,
  },
  migrations: {
    up: async ({ effects }) => {
      await sdk.MultiHost.of(effects, 'websocket').retire()
    },
    down: IMPOSSIBLE,
  },
})
