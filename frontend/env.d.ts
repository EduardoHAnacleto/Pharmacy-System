/// <reference types="vite/client" />

// One VITE_* variable, and only one. Vite inlines these at build time, which
// would bake shop-specific values into the bundle; everything configurable about
// a shop still comes from /api/v1/store-settings at runtime instead.
//
// The exception is where that API lives. It cannot come from the API itself, and
// it is a fact about the deployment, not the shop: empty for the all-in-one image
// and `npm run dev` (nginx or Vite's proxy serve /api on the same origin), set at
// build time for Cloudflare Pages, where the SPA and the API are on different
// hosts.
interface ImportMetaEnv {
  /** Origin of the API, e.g. https://api.example.com. No trailing /api/v1. */
  readonly VITE_API_BASE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
