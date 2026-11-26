import { afterEach, describe, expect, it, vi } from 'vitest'
import api, { API_ROOT } from '@/services/api'
import { flush, installUnloadFlush, track } from '@/services/analytics'

describe('analytics transport', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('posts batches as plain text, so a cross-origin API needs no preflight', async () => {
    // As application/json every batch cost an OPTIONS round trip to the origin
    // once the storefront moved to Pages and the API to its own host.
    const post = vi.spyOn(api, 'post').mockResolvedValue({ data: { accepted: 1 } })

    track('cart_view')
    await flush()

    expect(post).toHaveBeenCalledTimes(1)

    const [url, body, config] = post.mock.calls[0]!
    expect(url).toBe('/analytics/events')
    expect(JSON.parse(body as string).events[0].eventType).toBe('cart_view')
    expect(config?.headers?.['Content-Type']).toMatch(/^text\/plain/)
  })

  it('beacons the last batch as plain text, to the configured API', () => {
    // sendBeacon refuses a cross-origin application/json body outright, and the
    // batch it carries - flushed as the page closes - is usually the WhatsApp
    // handoff.
    const sendBeacon = vi.fn().mockReturnValue(true)
    Object.defineProperty(navigator, 'sendBeacon', { value: sendBeacon, configurable: true })

    installUnloadFlush()
    track('whatsapp_click')
    window.dispatchEvent(new Event('pagehide'))

    expect(sendBeacon).toHaveBeenCalledTimes(1)

    const [url, blob] = sendBeacon.mock.calls[0]!
    expect(url).toBe(`${API_ROOT}/analytics/events`)
    expect((blob as Blob).type).toMatch(/^text\/plain/)
  })
})
