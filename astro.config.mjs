// @ts-check
import { defineConfig, fontProviders } from 'astro/config';

import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';

import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  output: 'static',
  site: 'https://lucaswinkler.dev',
  trailingSlash: 'never',
  compressHTML: true,

  image: {
    service: {
      entrypoint: 'astro/assets/services/sharp',
      config: {
        webp: { effort: 6 },
        avif: { effort: 4 },
        jpeg: { mozjpeg: true },
      },
    },
  },

  integrations: [
    react(),
    sitemap({
      lastmod: new Date(),
      serialize(item) {
        if (item.url.includes('/404')) {
          return undefined;
        }

        return item;
      },
    }),
  ],

  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Inter',
      cssVariable: '--font-inter',
      options: {
        variants: [
          {
            weight: '100 900',
            style: 'normal',
            src: ['./src/assets/fonts/InterVariable.woff2'],
            display: 'swap',
          },
        ],
      },
    },
    {
      provider: fontProviders.local(),
      name: 'IBM Plex Mono',
      cssVariable: '--font-ibm-plex-mono',
      fallbacks: ['ui-monospace', 'SFMono-Regular', 'monospace'],
      options: {
        variants: [
          {
            weight: '400',
            style: 'normal',
            src: ['./src/assets/fonts/IBMPlexMono-Regular.woff2'],
            display: 'swap',
          },
          {
            weight: '500',
            style: 'normal',
            src: ['./src/assets/fonts/IBMPlexMono-Medium.woff2'],
            display: 'swap',
          },
        ],
      },
    },
  ],

  vite: {
    plugins: [tailwindcss()],
    resolve: {
      dedupe: ['react', 'react-dom', 'motion'],
    },
    optimizeDeps: {
      include: ['motion/react'],
    },
  },
});
