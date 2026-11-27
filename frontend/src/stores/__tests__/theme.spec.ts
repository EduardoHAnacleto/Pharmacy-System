import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { readThemeCookie, THEME_MAX_AGE_SECONDS, themeCookie, useThemeStore } from '@/stores/theme'

/** What the visitor's browser would hold before the page loads. */
function savedChoice(value: string) {
  document.cookie = `theme=${value}; Path=/`
}

function attribute() {
  return document.documentElement.getAttribute('data-bs-theme')
}

describe('theme cookie', () => {
  it('finds the choice among the other cookies, and only a choice of ours', () => {
    expect(readThemeCookie('a=1; theme=dark; b=2')).toBe('dark')
    expect(readThemeCookie('theme=light')).toBe('light')
    expect(readThemeCookie('theme=blue')).toBeNull()
    expect(readThemeCookie('mytheme=dark; theme_x=dark')).toBeNull()
    expect(readThemeCookie('')).toBeNull()
  })

  it('lasts 400 days on the whole site, and is Secure only over https', () => {
    expect(THEME_MAX_AGE_SECONDS).toBe(34_560_000)
    expect(themeCookie('dark', 'http:')).toBe('theme=dark; Max-Age=34560000; Path=/; SameSite=Lax')
    expect(themeCookie('light', 'https:')).toBe(
      'theme=light; Max-Age=34560000; Path=/; SameSite=Lax; Secure',
    )
  })
})

describe('theme store', () => {
  let written: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    setActivePinia(createPinia())
    document.documentElement.removeAttribute('data-bs-theme')
    written = vi.spyOn(Document.prototype, 'cookie', 'set')
  })

  afterEach(() => {
    written.mockRestore()
    document.cookie = 'theme=; Max-Age=0; Path=/'
  })

  it('is day on a first visit, whatever the system prefers, and leaves no cookie', () => {
    const theme = useThemeStore()

    expect(theme.theme).toBe('light')
    expect(theme.isDark).toBe(false)
    expect(attribute()).toBe('light')
    expect(written).not.toHaveBeenCalled()
  })

  it('brings back a saved night, and renews the cookie for another 400 days', () => {
    savedChoice('dark')
    written.mockClear()

    const theme = useThemeStore()

    expect(theme.isDark).toBe(true)
    expect(attribute()).toBe('dark')
    expect(written).toHaveBeenCalledWith(themeCookie('dark', 'http:'))
  })

  it('treats a value it did not write as no choice at all', () => {
    savedChoice('sepia')
    written.mockClear()

    expect(useThemeStore().theme).toBe('light')
    expect(written).not.toHaveBeenCalled()
  })

  it('switches both ways, keeping each choice - day included', () => {
    const theme = useThemeStore()

    theme.toggle()
    expect(attribute()).toBe('dark')
    expect(document.cookie).toContain('theme=dark')

    theme.toggle()
    expect(theme.theme).toBe('light')
    expect(attribute()).toBe('light')
    // Saved, not deleted: day chosen on purpose survives as well.
    expect(document.cookie).toContain('theme=light')
  })
})
