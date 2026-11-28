import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '26.6.10:15',
  releaseNotes: {
    en_US: `- Fixes Clearnet VPN reply routing so clients connecting to Core Lightning over gRPC or TEOS Watchtower from LAN, .local, Tailscale, StartTunnel, or WAN can reach the node while the tunnel is active, without allowing outbound node traffic to bypass the tunnel.`,
    es_ES: `- Corrige el enrutamiento de respuestas de la VPN de clearnet para que los clientes que se conectan a Core Lightning por gRPC o TEOS Watchtower desde la red local, .local, Tailscale, StartTunnel o WAN puedan comunicarse con el nodo mientras el túnel está activo, sin permitir que el tráfico saliente del nodo evite el túnel.`,
    de_DE: `- Behebt das Antwort-Routing beim Clearnet-VPN, sodass Clients, die sich über gRPC oder TEOS Watchtower aus dem LAN, über .local, Tailscale, StartTunnel oder WAN mit Core Lightning verbinden, den Node auch bei aktivem Tunnel erreichen, ohne dass ausgehender Node-Traffic den Tunnel umgehen kann.`,
    pl_PL: `- Naprawia routing odpowiedzi Clearnet VPN, dzięki czemu klienci łączący się z Core Lightning przez gRPC lub TEOS Watchtower z sieci LAN, .local, Tailscale, StartTunnel lub WAN mogą łączyć się z węzłem przy aktywnym tunelu, bez możliwości omijania tunelu przez ruch wychodzący węzła.`,
    fr_FR: `- Corrige le routage des réponses du VPN clearnet afin que les clients se connectant à Core Lightning via gRPC ou TEOS Watchtower depuis le réseau local, .local, Tailscale, StartTunnel ou le WAN puissent joindre le nœud lorsque le tunnel est actif, sans permettre au trafic sortant du nœud de contourner le tunnel.`,
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})
