import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const GAN = process.env.VITE_APP === 'gan';
/** "הגן של אותי" is built from the same code with VITE_APP=gan (npm run build:gan → dist-gan/). */
const ganHtml = {
  name: 'gan-html',
  transformIndexHtml(html: string) {
    if (!GAN) return html;
    return html
      .replace(/<title>[^<]*<\/title>/, '<title>הגן של אותי – גן האותיות וגן המספרים</title>')
      .replace(/(<meta name="description" content=")[^"]*/, '$1משחק לגילאי גן: גן האותיות מ-א עד ת וגן המספרים מ-1 עד 20, עם אותי.')
      .replace(/(<meta property="og:title" content=")[^"]*/, '$1הגן של אותי')
      .replace(/(<meta property="og:url" content=")[^"]*/, '$1https://shirayer1-ship-it.github.io/otti-game/gan/')
      .replace(/https:\/\/shirayer1-ship-it\.github\.io\/otti-game\/og-image\.jpg/g, 'https://shirayer1-ship-it.github.io/otti-game/gan/og-gan.jpg')
      .replace(/(<meta property="og:image:alt" content=")[^"]*/, '$1אותי בחדר משחקים צבעוני, עם קוביות של אותיות ומספרים')
      .replace(/(<meta name="claude:search" content=")[^"]*/g, '$1A kindergarten game in Hebrew with a friendly one-eyed guide: a letters garden from alef to tav and a numbers garden from 1 to 20.')
      .replace(/(<meta property="og:description" content=")[^"]*/, '$1משחק לגילאי גן: גן האותיות מ-א עד ת וגן המספרים מ-1 עד 20, עם אותי.');
  },
};

export default defineConfig({
  base: './',
  build: GAN ? { outDir: 'dist-gan' } : undefined, // published to docs/gan/ → …/otti-game/gan/
  plugins: [
    react(),
    ganHtml,
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon-192.png', 'icon-512.png'],
      manifest: {
        name: GAN ? 'הגן של אותי' : 'אותי – מסע הקריאה שלי',
        short_name: GAN ? 'הגן של אותי' : 'אותי',
        lang: 'he',
        dir: 'rtl',
        display: 'fullscreen',
        orientation: 'landscape',
        background_color: '#3fb8c9',
        theme_color: '#7b3fe4',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2}'],
        // "הגן של אותי" lives under /gan/ on the same site: never answer its pages with this game's index.html
        navigateFallbackDenylist: GAN ? [] : [/\/gan\//],
        runtimeCaching: [
          { urlPattern: /\/assets\/.*\.webp$/, handler: 'CacheFirst', options: { cacheName: 'images', expiration: { maxEntries: 800 } } },
          { urlPattern: /\/audio\/.*\.mp3$/, handler: 'CacheFirst', options: { cacheName: 'audio', expiration: { maxEntries: 4000 } } },
        ],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
      },
    }),
  ],
  test: { environment: 'node' },
} as any);
