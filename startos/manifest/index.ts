import { setupManifest } from '@start9labs/start-sdk'
import { long, short } from './i18n'

export const manifest = setupManifest({
  id: 'c-lightning',
  title: 'Core Lightning',
  license: 'mit',
  packageRepo: 'https://github.com/Start9Labs/cln-startos',
  upstreamRepo: 'https://github.com/ElementsProject/lightning',
  marketingUrl: 'https://blockstream.com/lightning',
  donationUrl: null,
  description: { short, long },
  volumes: ['main', 'public'],
  virtualNetworking: true,
  images: {
    lightning: {
      source: {
        dockerBuild: {
          dockerfile: 'Dockerfile',
          workdir: '.',
        },
      },
      arch: ['x86_64', 'aarch64'],
      emulateMissing: true,
    },
    ui: {
      source: {
        dockerTag:
          'ghcr.io/elementsproject/cln-application:26.12.1@sha256:787b899878a58313b66bf360be5656d6832d0d49ac606b904e62e4a706eddae7',
      },
      arch: ['x86_64', 'aarch64'],
      emulateMissing: true,
    },
  },
})
