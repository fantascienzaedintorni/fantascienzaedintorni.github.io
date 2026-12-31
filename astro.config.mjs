import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { basePath, siteUrl } from './site.config.mjs';

export default defineConfig({
  site: siteUrl,
  base: basePath,
  output: 'static',
  server: { host: false },
  integrations: [sitemap()],
});
