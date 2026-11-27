import { readonly, ref } from 'vue'
import { createI18n } from 'vue-i18n'
import enNZ from './locales/en-NZ'
import ptBR from './locales/pt-BR'

/**
 * Locales the storefront ships with.
 *
 * pt-BR is the fallback because it is the language the existing shop runs in and
 * the one every string was written in first. en-NZ exists so the same build can
 * be sold outside Brazil. The API keeps its own list, with the translations of
 * its messages (backend/Localization/Languages.cs): the two must agree.
 */
export const SUPPORTED_LOCALES = ['pt-BR', 'en-NZ'] as const

export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number]

export const DEFAULT_LOCALE: SupportedLocale = 'pt-BR'

const enabled = ref<SupportedLocale[]>([...SUPPORTED_LOCALES])

/**
 * The locales this deployment offers, first one the default.
 *
 * Chosen by whoever runs it - ENABLED_LOCALES in the API's .env - and reported
 * with the shop's settings. Until those arrive, every locale the app ships.
 */
export const enabledLocales = readonly(enabled)

/**
 * Takes the deployment's list, keeping only locales there are messages for.
 * Nothing usable - an older API, a typo - means all of them, never none.
 */
export function setEnabledLocales(locales: readonly string[] | null | undefined) {
  const known = (locales ?? [])
    .map((locale) => SUPPORTED_LOCALES.find((l) => l.toLowerCase() === locale.toLowerCase()))
    .filter((locale): locale is SupportedLocale => locale !== undefined)

  enabled.value = known.length > 0 ? [...new Set(known)] : [...SUPPORTED_LOCALES]
}

/**
 * Maps a shop's configured locale onto an enabled one there are messages for.
 *
 * Matches on the language subtag, so a shop set to `en-AU` or plain `en` gets
 * English rather than silently falling back to Portuguese. A locale the
 * deployment has not enabled gets the deployment's default instead.
 */
export function resolveLocale(locale: string | undefined | null): SupportedLocale {
  const fallback = enabled.value[0]!
  if (!locale) return fallback

  const exact = enabled.value.find((l) => l.toLowerCase() === locale.toLowerCase())
  if (exact) return exact

  const language = locale.split('-')[0]?.toLowerCase()

  return enabled.value.find((l) => l.split('-')[0]?.toLowerCase() === language) ?? fallback
}

/**
 * A locale's name in its own language - "Português (Brasil)", "English (New
 * Zealand)" - the way a language picker lists them: someone who cannot read
 * the current language can still find their own.
 */
export function localeName(locale: string): string {
  const name = new Intl.DisplayNames([locale], { type: 'language' }).of(locale) ?? locale
  return name.charAt(0).toLocaleUpperCase(locale) + name.slice(1)
}

const i18n = createI18n({
  // Composition API mode. `legacy: false` is what makes `useI18n()` usable in
  // <script setup> and keeps `t` reactive when the locale changes at runtime.
  legacy: false,
  locale: DEFAULT_LOCALE,
  fallbackLocale: DEFAULT_LOCALE,
  messages: {
    'pt-BR': ptBR,
    'en-NZ': enNZ,
  },
})

/**
 * Switches the active locale, and the document's `lang` with it.
 *
 * Called once the shop's settings arrive, so the very first paint is in the
 * fallback locale and everything after it is in the shop's own.
 */
export function setLocale(locale: string | undefined | null) {
  const resolved = resolveLocale(locale)

  i18n.global.locale.value = resolved

  if (typeof document !== 'undefined') {
    document.documentElement.lang = resolved
  }
}

export default i18n
