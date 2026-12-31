import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { basePath, siteUrl } from './site.config.mjs';

export default defineConfig({
  site: siteUrl,
  base: basePath,
  output: 'static',
  server: { host: false },
  // Keep the preview's browser script compatible with its self-only CSP.
  vite: { build: { assetsInlineLimit: (file) => file.endsWith('.js') ? false : undefined } },
  integrations: [sitemap({
    filter: (url) => !new URL(url).pathname.startsWith(`${basePath.replace(/\/$/, '')}/anteprime/`),
  })],
});
