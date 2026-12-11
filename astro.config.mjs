// @ts-check
import cloudflare from '@astrojs/cloudflare';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';

// astro.config runs before Vite exposes env, so read PUBLIC_SITE_URL explicitly.
const env = loadEnv(process.env.NODE_ENV ?? 'development', process.cwd(), '');
const site = (process.env.PUBLIC_SITE_URL ?? env.PUBLIC_SITE_URL) || 'https://dungtienne.id.vn';

// https://astro.build/config
export default defineConfig({
  site,
  output: 'static',
  // The adapter boots workerd in dev mode, which breaks Vitest (getViteConfig); skip it there.
  // Static site: optimize images at build time and skip the auto-provisioned Images/KV bindings.
  adapter: process.env.VITEST
    ? undefined
    : cloudflare({ imageService: 'compile', imagesBindingName: /** @type {any} */ (false) }),
  // No server sessions needed; prevents the adapter from provisioning a SESSION KV namespace.
  session: /** @type {any} */ (false),
  integrations: [react(), sitemap()],
  i18n: {
    defaultLocale: 'vi',
    locales: ['vi', 'en'],
    routing: { prefixDefaultLocale: false },
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
