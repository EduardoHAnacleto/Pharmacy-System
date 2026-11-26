import { fileURLToPath } from 'node:url'
import { mergeConfig, defineConfig, configDefaults } from 'vitest/config'
import viteConfig from './vite.config'

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      exclude: [...configDefaults.exclude, 'e2e/**'],
      root: fileURLToPath(new URL('./', import.meta.url)),

      // `npm run test:coverage`. Every source file is measured, not just the
      // ones some test happens to import: a file no test touches has to show
      // up as 0%, or the number flatters exactly the code nobody checked.
      coverage: {
        provider: 'v8',
        include: ['src/**/*.{ts,vue}'],
        exclude: [
          'src/**/__tests__/**',
          // Bootstrap only: createApp, plugins, mount. Exercised by every E2E
          // run, and by nothing a unit test could assert on.
          'src/main.ts',
        ],
        reporter: ['text-summary', 'json-summary', 'html'],

        // A floor, not a target: the run fails below it, so coverage cannot
        // drift down unnoticed. Measured 97% lines / 96.6% statements when set.
        thresholds: {
          lines: 95,
          statements: 95,
        },
      },
    },
  }),
)
