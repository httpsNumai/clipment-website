import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://clipment.app',
  trailingSlash: 'never',
  build: { format: 'file' },
  // Scripts stay files of their own, so that vercel.json can forbid every inline script.
  vite: { build: { assetsInlineLimit: 0 } },
});
