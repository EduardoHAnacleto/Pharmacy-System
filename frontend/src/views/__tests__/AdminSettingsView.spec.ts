import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import i18n from '@/i18n'
import { useSettingsStore } from '@/stores/settings'
import * as service from '@/services/storeSettingsService'
import { DEFAULT_SETTINGS, type StoreSettings } from '@/types/storeSettings'

const { default: AdminSettingsView } = await import('@/views/AdminSettingsView.vue')

const Blank = defineComponent({ render: () => h('div') })

async function mountSettings() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/admin', component: Blank }],
  })
  const wrapper = mount(AdminSettingsView, { global: { plugins: [i18n, router] } })
  await flushPromises()
  return wrapper
}

function shop(overrides: Partial<StoreSettings> = {}): StoreSettings {
  return {
    ...DEFAULT_SETTINGS,
    storeName: 'Loja de Teste',
    tagline: 'Desde 1990',
    deliveryCities: ['Bauru', 'Agudos'],
    openingHours: { '1': [{ open: '08:00', close: '18:00' }] },
    ...overrides,
  }
}

describe('AdminSettingsView', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("loads the shop's settings into the form when they are not in memory yet", async () => {
    vi.spyOn(service, 'getStoreSettings').mockResolvedValue(shop())

    const wrapper = await mountSettings()

    expect((wrapper.find('#store-name').element as HTMLInputElement).value).toBe('Loja de Teste')
    expect((wrapper.find('#tagline').element as HTMLInputElement).value).toBe('Desde 1990')
    expect((wrapper.find('#delivery-cities').element as HTMLTextAreaElement).value).toBe(
      'Bauru\nAgudos',
    )
  })

  it('saves blanks as null, one city per line, and drops days with no hours', async () => {
    // An empty string where the API expects null renders as a blank line on
    // the storefront.
    const settings = useSettingsStore()
    settings.settings = shop()
    settings.loaded = true
    const save = vi
      .spyOn(service, 'updateStoreSettings')
      .mockImplementation(async (s) => s as StoreSettings)

    const wrapper = await mountSettings()

    await wrapper.find('#tagline').setValue('   ')
    await wrapper.find('#delivery-cities').setValue('Bauru\n\n  Pederneiras  \n')

    // Monday's only range removed, Tuesday given one: Monday must vanish.
    await wrapper.findAll('button.btn-outline-danger')[0]!.trigger('click')
    // One "add range" button per weekday, Monday first.
    await wrapper.findAll('button.btn-outline-secondary')[1]!.trigger('click')

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    const sent = save.mock.calls[0]![0] as StoreSettings
    expect(sent.tagline).toBeNull()
    expect(sent.deliveryCities).toEqual(['Bauru', 'Pederneiras'])
    expect(sent.openingHours).toEqual({ '2': [{ open: '08:00', close: '18:00' }] })
    expect(wrapper.find('.alert-success').exists()).toBe(true)
  })

  it("shows the API's own reason when a save is refused, or a generic one", async () => {
    const settings = useSettingsStore()
    settings.settings = shop()
    settings.loaded = true
    vi.spyOn(service, 'updateStoreSettings')
      .mockRejectedValueOnce({ response: { data: 'TimeZone inválido.' } })
      .mockRejectedValueOnce(new Error('offline'))

    const wrapper = await mountSettings()

    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(wrapper.find('.alert-danger').text()).toBe('TimeZone inválido.')

    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(wrapper.find('.alert-danger').text()).toBe(i18n.global.t('admin.saveFailed'))
  })

  it('locks the WhatsApp field, and says why, when the environment owns the number', async () => {
    // Editing a field that has no effect reads as a broken save.
    const settings = useSettingsStore()
    settings.settings = shop({ whatsAppNumberIsManagedByEnvironment: true })
    settings.loaded = true

    const wrapper = await mountSettings()

    expect(wrapper.find('#whatsapp').attributes('readonly')).toBeDefined()
    expect(wrapper.text()).toContain(i18n.global.t('admin.whatsAppManaged'))
  })

  it('follows a reload of the settings elsewhere until the form is saved', async () => {
    const settings = useSettingsStore()
    settings.settings = shop()
    settings.loaded = true

    const wrapper = await mountSettings()

    settings.settings = shop({ storeName: 'Recarregada' })
    await flushPromises()

    expect((wrapper.find('#store-name').element as HTMLInputElement).value).toBe('Recarregada')
  })
})
