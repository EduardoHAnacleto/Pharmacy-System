import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
import vueDevTools from 'vite-plugin-vue-devtools'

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
  plugins: [vue(), vueJsx(), ...devTools],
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
