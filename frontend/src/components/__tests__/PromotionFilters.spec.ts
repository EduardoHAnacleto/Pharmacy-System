import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import i18n from '@/i18n'

const getCategories = vi.fn()

vi.mock('@/services/itemPromotionService', () => ({
  getCategories: () => getCategories(),
}))

const { default: PromotionFilters } = await import('@/components/PromotionFilters.vue')

type Exposed = { retryCategories(): Promise<void> }

function mountFilters() {
  return mount(PromotionFilters, { global: { plugins: [i18n] } })
}

function chipNames(wrapper: ReturnType<typeof mountFilters>) {
  return wrapper.findAll('.chip').map((chip) => chip.text())
}

describe('PromotionFilters categories', () => {
  beforeEach(() => {
    getCategories.mockReset()
  })

  it('fetches the categories again after a failed first attempt', async () => {
    // The API down at page load: no chip row. When the storefront's "try
    // again" brings the offers back, the categories have to come back with
    // them — nothing else would ever ask again.
    getCategories
      .mockRejectedValueOnce(new Error('Request failed with status code 502'))
      .mockResolvedValueOnce([{ id: 1, name: 'Higiene' }])

    const wrapper = mountFilters()
    await flushPromises()

    expect(chipNames(wrapper)).toEqual([])

    await (wrapper.vm as unknown as Exposed).retryCategories()
    await flushPromises()

    // "All" plus the one category.
    expect(chipNames(wrapper)).toHaveLength(2)
    expect(chipNames(wrapper)).toContain('Higiene')
  })

  it('does not ask again when the first attempt succeeded', async () => {
    // The retry fires on every "try again", including one for page N of the
    // grid; categories that loaded fine must not be refetched each time.
    getCategories.mockResolvedValue([{ id: 1, name: 'Higiene' }])

    const wrapper = mountFilters()
    await flushPromises()

    await (wrapper.vm as unknown as Exposed).retryCategories()

    expect(getCategories).toHaveBeenCalledTimes(1)
  })
})
