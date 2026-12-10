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
  sharedVolumes: true,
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
          'ghcr.io/elementsproject/cln-application:26.12.3@sha256:f67b4de48aa94a16438ac368ccc861876e7305036030e8f5f8f0b59fe6df512a',
      },
      arch: ['x86_64', 'aarch64'],
      emulateMissing: true,
    },
  },
})
