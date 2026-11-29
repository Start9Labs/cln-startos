import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '26.6.10:15',
  releaseNotes: {
    en_US:
      "- With Clearnet VPN on, Core Lightning's gRPC and TEOS Watchtower interfaces are reachable from your local network, Tailscale and StartTunnel.",
    es_ES:
      '- Con Clearnet VPN activada, las interfaces gRPC y TEOS Watchtower de Core Lightning son accesibles desde tu red local, Tailscale y StartTunnel.',
    de_DE:
      '- Bei aktiviertem Clearnet VPN sind die gRPC- und TEOS-Watchtower-Schnittstellen von Core Lightning aus dem lokalen Netzwerk sowie über Tailscale und StartTunnel erreichbar.',
    pl_PL:
      '- Gdy Clearnet VPN jest włączony, interfejsy gRPC i TEOS Watchtower Core Lightning są dostępne z sieci lokalnej oraz przez Tailscale i StartTunnel.',
    fr_FR:
      '- Lorsque Clearnet VPN est activé, les interfaces gRPC et TEOS Watchtower de Core Lightning sont accessibles depuis votre réseau local, Tailscale et StartTunnel.',
  },
  migrations: {
    up: async () => {},
    down: IMPOSSIBLE,
  },
})
