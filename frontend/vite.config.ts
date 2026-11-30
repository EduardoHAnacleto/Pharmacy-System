import { fileURLToPath, URL } from 'node:url'

import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
import vueDevTools from 'vite-plugin-vue-devtools'
import type { SupportedLocale } from './src/i18n/catalog'
import { buildLocales, localizeIndexHtml, webManifest } from './src/i18n/shell'

/**
 * index.html and the web manifest in the build's default language: the first
 * of VITE_ENABLED_LOCALES, or Portuguese when it is unset. See src/i18n/shell.ts.
 *
 * Read in configResolved, where Vite has the mode's own .env files merged with
 * the process environment - the same values import.meta.env gives the app. A
 * locale with no translations throws there, which fails the build.
 */
function localizedShell(): Plugin {
  let locale: SupportedLocale

  return {
    name: 'storefront:localized-shell',
    configResolved(config) {
      locale = buildLocales(config.env.VITE_ENABLED_LOCALES)[0]!
    },
    transformIndexHtml: (html) => localizeIndexHtml(html, locale),
    // Served by the dev server, emitted into dist by the build.
    configureServer(server) {
      server.middlewares.use('/manifest.webmanifest', (_request, response) => {
        response.setHeader('Content-Type', 'application/manifest+json')
        response.end(webManifest(locale))
      })
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'manifest.webmanifest',
        source: webManifest(locale),
      })
    },
  }
}

// Unless VITE_API_BASE_URL is set (Cloudflare Pages builds), the app talks to the
// API through same-origin relative paths, which nginx proxies in the container
// image (see nginx.conf). The dev server mirrors those routes so the same code
// works under `npm run dev`.
const backendTarget = process.env.VITE_DEV_API_TARGET ?? 'http://localhost:5000'

// Off when the end-to-end tests start the dev server (playwright.config.ts sets
// it): the DevTools button floats over the bottom of every page, and a test
// asking "can the visitor tap the footer's Privacy link?" found the DevTools
// button there instead - an overlay no customer ever sees.
const devTools = process.env.VUE_DEVTOOLS === 'off' ? [] : [vueDevTools()]

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), vueJsx(), localizedShell(), ...devTools],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    proxy: {
      '/api': { target: backendTarget, changeOrigin: true },
      '/images': { target: backendTarget, changeOrigin: true },
    },
  },
})
