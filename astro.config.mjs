// @ts-check
import { defineConfig, fontProviders } from 'astro/config';

import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';

import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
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
      name: 'Newsreader',
      cssVariable: '--font-newsreader',
      fallbacks: ['Georgia', 'Times New Roman', 'serif'],
      options: {
        variants: [
          {
            weight: '400 500',
            style: 'normal',
            src: ['./src/assets/fonts/Newsreader.woff2'],
            display: 'swap',
          },
        ],
      },
    },
    {
      provider: fontProviders.local(),
      name: 'DM Sans',
      cssVariable: '--font-dm-sans',
      fallbacks: ['system-ui', '-apple-system', 'sans-serif'],
      options: {
        variants: [
          {
            weight: '400 500',
            style: 'normal',
            src: ['./src/assets/fonts/DMSans.woff2'],
            display: 'swap',
          },
        ],
      },
    },
    {
      provider: fontProviders.local(),
      name: 'JetBrains Mono',
      cssVariable: '--font-jetbrains-mono',
      fallbacks: ['ui-monospace', 'SFMono-Regular', 'monospace'],
      options: {
        variants: [
          {
            weight: '400 500',
            style: 'normal',
            src: ['./src/assets/fonts/JetBrainsMono.woff2'],
            display: 'swap',
          },
        ],
      },
    },
  ],

  vite: {
    plugins: [tailwindcss()],
    resolve: {
      dedupe: ['react', 'react-dom'],
    },
  },
});
