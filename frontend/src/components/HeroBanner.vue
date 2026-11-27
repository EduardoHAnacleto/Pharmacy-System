<template>
  <header class="hero">
    <div class="container px-4 px-lg-5">
      <div class="hero-layout">
        <!-- THE BRAND: the shop's name in full, from 768px (THE FIRST SCREEN). -->
        <p class="hero-brand">{{ brand }}</p>

        <h1 class="hero-title">{{ t('home.heroTitle') }}</h1>

        <!--
          Beside the words, never above them - see THE FIRST SCREEN below. No alt
          text: the shop's name is right next to it, and a screen reader saying
          it twice tells nobody anything. A real photo that shows something the
          words do not (the shop front, the team) would earn one.
        -->
        <img class="hero-image" :src="heroImage" alt="" width="400" height="300" decoding="async" />

        <p class="hero-sub">{{ subtitle }}</p>

        <!-- WHAT THE SHOP PROMISES -->
        <ul v-if="promises.length > 0" class="hero-promises" :aria-label="t('home.promisesLabel')">
          <li v-for="promise in promises" :key="promise">{{ promise }}</li>
        </ul>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useSettingsStore } from '@/stores/settings'
import { formatMoney } from '@/utils/format'

/**
 * The shop's picture. A placeholder for now: to use the real one, put the file
 * beside this one in src/assets and import it here instead. Imported rather than
 * served from public/, so the build fingerprints it and a new picture is never
 * hidden behind the old one in a browser's cache.
 */
import heroImage from '@/assets/hero-placeholder.svg'

/**
 * THE FIRST SCREEN
 *
 * This once was the shop's logo on a dark band and nothing else — 173px of a
 * phone's 844, carrying no words, above a six-field filter form. Measured on
 * the running stack, the first product card began at 571px: more than two
 * thirds of the fold spent before anything was for sale. Text replaced it,
 * because text answers the question a visitor arrives with.
 *
 * The brand came back without undoing that. The picture sits beside the title
 * instead of above it, where it costs no height at all. The name's own line
 * shows from 768px only: on a phone that one line, measured on an iPhone 14,
 * left less than half of the first offer on the screen - and half is what
 * ProductGrid waits for before it counts the offer as seen, so the views on
 * the insights screen dropped as well. The bar above names the shop there.
 * The E2E suite holds the line: half of the first offer on the first screen.
 *
 * Every promise below is read from store_settings, so a shop that does not
 * deliver never claims to. Nothing here is hardcoded about this pharmacy.
 */
const { t } = useI18n()
const settings = useSettingsStore()

// Empty until the settings arrive (the defaults have no name), and where the
// line shows it keeps its height meanwhile, so the title does not jump.
const brand = computed(() => settings.settings.storeName.trim())

const subtitle = computed(() => settings.settings.tagline?.trim() || t('home.heroSubtitle'))

const promises = computed<string[]>(() => {
  // Nothing until the shop's own settings have actually arrived.
  //
  // main.ts starts settings.load() without awaiting it, so the first render
  // runs against DEFAULT_SETTINGS - and those carry deliveryEnabled: true with
  // deliveryFee: 0, while the backend's own default fee is 8. Reading them
  // would print "Entrega grátis" above the fold for a shop that charges, on
  // every cold load. The error case is worse: load() swallows its failure and
  // leaves the defaults in place, so the false claim would never correct
  // itself. An empty hero for a moment is the honest version.
  if (!settings.loaded || settings.error) return []

  const s = settings.settings
  const out: string[] = []

  if (s.pickupEnabled) out.push(t('home.promisePickup'))

  if (s.deliveryEnabled) {
    const cities = settings.deliveryCities

    // One city is worth naming; a list is not, and "entrega em 6 cidades" is
    // the honest summary rather than a truncated list ending in an ellipsis.
    if (cities.length === 1) {
      out.push(t('home.promiseDeliveryCity', { city: cities[0] }))
    } else if (cities.length > 1) {
      out.push(t('home.promiseDeliveryCities', { count: cities.length }))
    } else {
      out.push(t('home.promiseDelivery'))
    }

    if (s.deliveryFee <= 0) {
      out.push(t('home.promiseFreeDelivery'))
    } else if (s.minDeliveryTotal > 0) {
      out.push(t('home.promiseMinOrder', { amount: formatMoney(s.minDeliveryTotal) }))
    }
  }

  return out
})
</script>

<style scoped>
/*
 * A dark wash over the shop's own colour, rather than the colour alone.
 * primaryColor is whatever a shop typed into its settings — it can be pale
 * yellow — and white text on it would be unreadable. The overlay guarantees
 * contrast for any value while still letting the brand through.
 */
.hero {
  background:
    linear-gradient(rgba(0, 0, 0, 0.55), rgba(0, 0, 0, 0.68)), var(--brand-primary, #212529);
  color: #fff;
  padding: 1.15rem 0 1.25rem;
}

/*
 * On a phone: the picture beside the title and the subtitle, the promises the
 * full width under them, and no line for the name - see THE FIRST SCREEN.
 */
.hero-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-areas:
    'title image'
    'sub image'
    'promises promises';
  column-gap: 1rem;
  align-items: start;
}

.hero-brand {
  grid-area: brand;
  display: none;
  margin: 0 0 0.2rem;
  /* One line's height even while the name is on its way. */
  min-height: 1.35em;
  font-size: 0.95rem;
  font-weight: 600;
  line-height: 1.35;
  letter-spacing: 0.01em;
  overflow-wrap: anywhere;
}

/*
 * Shorter than the title and the subtitle together, so it adds no height, and
 * narrow enough that the title still fits on one line beside it: at 92px wide
 * it wrapped onto two.
 */
.hero-image {
  grid-area: image;
  align-self: center;
  width: 4rem;
  height: auto;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  border-radius: 0.75rem;
}

.hero-title {
  grid-area: title;
  margin: 0;
  font-size: clamp(1.5rem, 5.5vw, 2.25rem);
  font-weight: 700;
  line-height: 1.12;
  text-wrap: balance;
}

.hero-sub {
  grid-area: sub;
  margin: 0.35rem 0 0;
  font-size: clamp(0.92rem, 2.6vw, 1.02rem);
  line-height: 1.4;
  color: rgba(255, 255, 255, 0.88);
  max-width: 44ch;
}

.hero-promises {
  grid-area: promises;
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin: 0.7rem 0 0;
  padding: 0;
  list-style: none;
}

.hero-promises li {
  font-size: 0.82rem;
  line-height: 1;
  padding: 0.4rem 0.7rem;
  border-radius: 50rem;
  background: rgba(255, 255, 255, 0.14);
  border: 1px solid rgba(255, 255, 255, 0.22);
}

/*
 * From 768px the name has its line, in full however long, and the picture sits
 * beside all of the text, about as tall as it is. 1fr on the last row: what the
 * picture has to spare goes under the promises, not between the lines.
 */
@media (min-width: 768px) {
  .hero-layout {
    grid-template-rows: auto auto auto 1fr;
    grid-template-areas:
      'brand image'
      'title image'
      'sub image'
      'promises image';
    column-gap: 2rem;
  }

  .hero-brand {
    display: block;
  }

  .hero-image {
    width: 11rem;
  }
}
</style>
