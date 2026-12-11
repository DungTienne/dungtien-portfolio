// @ts-check
import { readdir, readFile, rename, rmdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import cloudflare from '@astrojs/cloudflare';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, fontProviders } from 'astro/config';
import { loadEnv } from 'vite';
import { applyScriptHashes, collectInlineScriptHashes } from './src/lib/csp.ts';

// astro.config runs before Vite exposes env, so read PUBLIC_SITE_URL explicitly.
const env = loadEnv(process.env.NODE_ENV ?? 'development', process.cwd(), '');
const site = (process.env.PUBLIC_SITE_URL ?? env.PUBLIC_SITE_URL) || 'https://dungtienne.id.vn';

/**
 * Workers Static Assets (`not_found_handling: "404-page"`) looks for `<dir>/404.html`, but Astro
 * emits `en/404/index.html` for every page except the root one. Flatten it so /en/* gets the
 * English 404 page. Runs after the build, on the final client output.
 * @type {import('astro').AstroIntegration}
 */
const flatEnglish404 = {
  name: 'flat-english-404',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      const from = fileURLToPath(new URL('en/404/index.html', dir));
      const to = fileURLToPath(new URL('en/404.html', dir));
      await rename(from, to);
      await rmdir(fileURLToPath(new URL('en/404/', dir)));
    },
  },
};

/**
 * Astro and the theme snippet emit inline scripts, so the Content-Security-Policy in
 * `public/_headers` allows them by hash instead of `'unsafe-inline'`. Collects the hashes from the
 * final HTML and fills the placeholder; the adapter's own `_headers` edit only appends a rule, so
 * the order of the two build hooks does not matter.
 * @type {import('astro').AstroIntegration}
 */
const cspScriptHashes = {
  name: 'csp-script-hashes',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      const root = fileURLToPath(dir);
      const hashes = new Set();
      for (const entry of await readdir(root, { recursive: true })) {
        if (!entry.endsWith('.html')) continue;
        const html = await readFile(`${root}${entry}`, 'utf8');
        for (const hash of collectInlineScriptHashes(html)) hashes.add(hash);
      }
      const headersPath = `${root}_headers`;
      const headers = await readFile(headersPath, 'utf8');
      await writeFile(headersPath, applyScriptHashes(headers, [...hashes].sort()));
    },
  },
};

// https://astro.build/config
export default defineConfig({
  site,
  output: 'static',
  // The adapter boots workerd in dev mode, which breaks Vitest (getViteConfig); skip it there.
  // Static site: optimize images at build time and skip the auto-provisioned Images/KV bindings.
  adapter: process.env.VITEST
    ? undefined
    : cloudflare({
        prerenderEnvironment: 'node',
        imageService: 'compile',
        imagesBindingName: /** @type {any} */ (false),
      }),
  // No server sessions needed; prevents the adapter from provisioning a SESSION KV namespace.
  session: /** @type {any} */ (false),
  // Self-hosted at build time via the Fonts API (Fontsource). Italics are not used, so skip them.
  fonts: [
    {
      provider: fontProviders.fontsource(),
      name: 'Bricolage Grotesque',
      cssVariable: '--font-bricolage',
      weights: [500, 700, 800],
      styles: ['normal'],
      subsets: ['latin', 'latin-ext', 'vietnamese'],
      fallbacks: ['sans-serif'],
    },
    {
      provider: fontProviders.fontsource(),
      name: 'Be Vietnam Pro',
      cssVariable: '--font-be-vietnam',
      weights: [400, 500, 600, 700],
      styles: ['normal'],
      subsets: ['latin', 'latin-ext', 'vietnamese'],
      fallbacks: ['system-ui', 'sans-serif'],
    },
    {
      provider: fontProviders.fontsource(),
      name: 'JetBrains Mono',
      cssVariable: '--font-jetbrains',
      weights: [400, 700],
      styles: ['normal'],
      subsets: ['latin', 'latin-ext', 'vietnamese'],
      fallbacks: ['monospace'],
    },
    {
      provider: fontProviders.fontsource(),
      name: 'Shantell Sans',
      cssVariable: '--font-shantell',
      weights: [500, 700],
      styles: ['normal'],
      subsets: ['latin', 'latin-ext', 'vietnamese'],
      fallbacks: ['cursive'],
    },
  ],
  // The 404 pages are served for unknown URLs and are noindex, so they stay out of the sitemap.
  integrations: [
    react(),
    sitemap({ filter: (page) => !/\/404\/?$/.test(page) }),
    flatEnglish404,
    cspScriptHashes,
  ],
  i18n: {
    defaultLocale: 'vi',
    locales: ['vi', 'en'],
    routing: { prefixDefaultLocale: false },
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
