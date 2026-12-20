import { COMPANY_BRAND_LOGOS } from './brandLogosCompanies.js'
import { MUSE_BRAND_LOGOS } from './brandLogosMuse.js'
import { FIRST_PARTY_BRAND_LOGOS } from './brandLogosFirstParty.js'
import { BATCH2_BRAND_LOGOS } from './brandLogosBatch2.js'
import { BRAND_LOGOS_BATCH3 } from './brandLogosBatch3.js'
import { COMMONS_BRAND_LOGOS } from './brandLogosCommons.js'
// Identification artwork from Simple Icons 16.38.1. Its package is CC0; individual artwork rights and trademark rules may differ. See each entry and the included disclaimer.
const SIMPLE_ICONS_BRAND_LOGOS = {
  "intel": {
    "src": "/brand-logos/intel.svg",
    "srcLight": "/brand-logos/ink-intel.svg",
    "srcDark": "/brand-logos/white-intel.svg",
    "title": "Intel",
    "source": "https://www.intel.com/content/www/us/en/newsroom/resources/press-kits-intel-overview.html",
    "license": null,
    "guidelines": null,
    "packageVersion": "16.38.1"
  },
  "dell": {
    "src": "/brand-logos/dell.svg",
    "srcLight": "/brand-logos/ink-dell.svg",
    "srcDark": "/brand-logos/white-dell.svg",
    "title": "Dell",
    "source": "https://www.dell.com",
    "license": null,
    "guidelines": "https://brand.delltechnologies.com/logos/",
    "packageVersion": "16.38.1"
  },
  "siemens": {
    "src": "/brand-logos/siemens.svg",
    "srcLight": "/brand-logos/ink-siemens.svg",
    "srcDark": "/brand-logos/white-siemens.svg",
    "title": "Siemens",
    "source": "https://siemens.com",
    "license": null,
    "guidelines": null,
    "packageVersion": "16.38.1"
  },
  "hp": {
    "src": "/brand-logos/hp.svg",
    "title": "HP",
    "source": "https://brandcentral.hp.com/us/en/elements/hp-logo.html",
    "license": null,
    "guidelines": "https://brandcentral.hp.com/us/en/elements/hp-logo.html",
    "packageVersion": "16.38.1"
  },
  "carrefour": {
    "src": "/brand-logos/carrefour.svg",
    "srcLight": "/brand-logos/ink-carrefour.svg",
    "srcDark": "/brand-logos/white-carrefour.svg",
    "title": "Carrefour",
    "source": "https://www.carrefour.com/en",
    "license": null,
    "guidelines": null,
    "packageVersion": "16.38.1"
  },
  "reebok": {
    "src": "/brand-logos/reebok.svg",
    "srcLight": "/brand-logos/ink-reebok.svg",
    "srcDark": "/brand-logos/white-reebok.svg",
    "title": "Reebok",
    "source": "https://www.reebok.com/us",
    "license": null,
    "guidelines": null,
    "packageVersion": "16.38.1"
  },
  "mcdonalds": {
    "src": "/brand-logos/mcdonalds.svg",
    "srcLight": "/brand-logos/ink-mcdonalds.svg",
    "srcDark": "/brand-logos/white-mcdonalds.svg",
    "title": "McDonald's",
    "source": "https://www.mcdonalds.com/gb/en-gb/newsroom.html",
    "license": null,
    "guidelines": null,
    "packageVersion": "16.38.1"
  },
  "cocacola": {
    "src": "/brand-logos/cocacola.svg",
    "srcLight": "/brand-logos/ink-cocacola.svg",
    "srcDark": "/brand-logos/white-cocacola.svg",
    "title": "Coca-Cola",
    "source": "https://commons.wikimedia.org/wiki/File:Coca-Cola_logo.svg",
    "license": null,
    "guidelines": null,
    "packageVersion": "16.38.1"
  },
  "burgerking": {
    "src": "/brand-logos/burgerking.svg",
    "title": "Burger King",
    "source": "https://www.bk.com",
    "license": null,
    "guidelines": "https://www.bk.com/trademarks",
    "packageVersion": "16.38.1"
  },
  "wix": {
    "src": "/brand-logos/wix.svg",
    "srcLight": "/brand-logos/ink-wix.svg",
    "srcDark": "/brand-logos/white-wix.svg",
    "title": "Wix",
    "source": "https://www.wix.com/about/design-assets",
    "license": null,
    "guidelines": "https://www.wix.com/about/design-assets",
    "packageVersion": "16.38.1"
  },
  "google": {
    "src": "/brand-logos/google.svg",
    "srcLight": "/brand-logos/ink-google.svg",
    "srcDark": "/brand-logos/white-google.svg",
    "title": "Google",
    "source": "https://partnermarketinghub.withgoogle.com",
    "license": null,
    "guidelines": "https://about.google/brand-resource-center/brand-elements/",
    "packageVersion": "16.38.1"
  },
  "booking": {
    "src": "/brand-logos/bookingdotcom.svg",
    "title": "Booking.com",
    "source": "https://www.bookingholdings.com/media-room",
    "license": null,
    "guidelines": "https://www.bookingholdings.com/media-room",
    "packageVersion": "16.38.1"
  },
  "airbnb": {
    "src": "/brand-logos/airbnb.svg",
    "srcLight": "/brand-logos/ink-airbnb.svg",
    "srcDark": "/brand-logos/white-airbnb.svg",
    "title": "Airbnb",
    "source": "https://www.airbnb.com",
    "license": null,
    "guidelines": null,
    "packageVersion": "16.38.1"
  },
  "expedia": {
    "src": "/brand-logos/expedia.svg",
    "title": "Expedia",
    "source": "https://www.expediagroup.com/",
    "license": null,
    "guidelines": "https://www.expediagroup.com/",
    "packageVersion": "16.38.1"
  },
  "kfc": {
    "src": "/brand-logos/kfc.svg",
    "srcLight": "/brand-logos/ink-kfc.svg",
    "srcDark": "/brand-logos/white-kfc.svg",
    "title": "KFC",
    "source": "https://global.kfc.com/",
    "license": null,
    "guidelines": null,
    "packageVersion": "16.38.1"
  },
  "starbucks": {
    "src": "/brand-logos/starbucks.svg",
    "srcLight": "/brand-logos/ink-starbucks.svg",
    "srcDark": "/brand-logos/white-starbucks.svg",
    "title": "Starbucks",
    "source": "https://starbucks.com",
    "license": null,
    "guidelines": "https://creative.starbucks.com",
    "packageVersion": "16.38.1"
  },
  "tide": {
    "src": "/brand-logos/tide.svg",
    "srcLight": "/brand-logos/ink-tide.svg",
    "srcDark": "/brand-logos/white-tide.svg",
    "title": "Tide",
    "source": "https://www.tide.co/newsroom",
    "license": null,
    "guidelines": null,
    "packageVersion": "16.38.1"
  },
  "adidas": {
    "src": "/brand-logos/adidas.svg",
    "srcLight": "/brand-logos/ink-adidas.svg",
    "srcDark": "/brand-logos/white-adidas.svg",
    "title": "Adidas",
    "source": "https://www.adidas.com",
    "license": null,
    "guidelines": null,
    "packageVersion": "16.38.1"
  },
  "nike": {
    "src": "/brand-logos/nike.svg",
    "srcLight": "/brand-logos/ink-nike.svg",
    "srcDark": "/brand-logos/white-nike.svg",
    "title": "Nike",
    "source": "https://www.nike.com",
    "license": null,
    "guidelines": null,
    "packageVersion": "16.38.1"
  },
  "zara": {
    "src": "/brand-logos/zara.svg",
    "srcLight": "/brand-logos/ink-zara.svg",
    "srcDark": "/brand-logos/white-zara.svg",
    "title": "Zara",
    "source": "https://www.zara.com",
    "license": null,
    "guidelines": null,
    "packageVersion": "16.38.1"
  },
  "hm": {
    "src": "/brand-logos/handm.svg",
    "srcLight": "/brand-logos/ink-hm.svg",
    "srcDark": "/brand-logos/white-hm.svg",
    "title": "H&M",
    "source": "https://www2.hm.com/en_gb/index.html",
    "license": null,
    "guidelines": null,
    "packageVersion": "16.38.1"
  },
  "unilever": {
    "src": "/brand-logos/unilever.svg",
    "srcLight": "/brand-logos/ink-unilever.svg",
    "srcDark": "/brand-logos/white-unilever.svg",
    "title": "Unilever",
    "source": "https://www.unilever.com/our-company/the-logo",
    "license": null,
    "guidelines": null,
    "packageVersion": "16.38.1"
  },
  "netflix": {
    "src": "/brand-logos/netflix.svg",
    "srcLight": "/brand-logos/ink-netflix.svg",
    "srcDark": "/brand-logos/white-netflix.svg",
    "title": "Netflix",
    "source": "https://brand.netflix.com/en/assets/logos",
    "license": null,
    "guidelines": "https://brand.netflix.com/en/assets/logos",
    "packageVersion": "16.38.1"
  },
  "ikea": {
    "src": "/brand-logos/ikea.svg",
    "title": "IKEA",
    "source": "https://www.ikea.com",
    "license": null,
    "guidelines": null,
    "packageVersion": "16.38.1"
  },
  "volvo": {
    "src": "/brand-logos/volvo.svg",
    "title": "Volvo",
    "source": "https://www.media.volvocars.com/global/en-gb/logos",
    "license": null,
    "guidelines": null,
    "packageVersion": "16.38.1"
  },
  "scania": {
    "src": "/brand-logos/scania.svg",
    "title": "Scania",
    "source": "https://digitaldesign.scania.com/resources/brand/logotype",
    "license": null,
    "guidelines": "https://digitaldesign.scania.com/resources/brand/logotype",
    "packageVersion": "16.38.1"
  },
  "spotify": {
    "src": "/brand-logos/spotify.svg",
    "title": "Spotify",
    "source": "https://developer.spotify.com/documentation/general/design-and-branding/#using-our-logo",
    "license": null,
    "guidelines": "https://developer.spotify.com/documentation/general/design-and-branding/#using-our-logo",
    "packageVersion": "16.38.1"
  },
  "kodak": {
    "src": "/brand-logos/kodak.svg",
    "title": "Kodak",
    "source": "https://www.kodak.com",
    "license": null,
    "guidelines": "https://www.kodak.com/en/company/page/site-terms",
    "packageVersion": "16.38.1"
  },
  "ring": {
    "src": "/brand-logos/ring.svg",
    "title": "Ring",
    "source": "https://store.ring.com/press",
    "license": null,
    "guidelines": null,
    "packageVersion": "16.38.1"
  }
}

// Muse entries that carry artwork replace whatever came before; Muse entries that only carry an official page
// fill a gap and never replace a brand that already has artwork (pageOnly must not blank an existing logo).
const MUSE_LOGOS_WITH_IMAGE = Object.fromEntries(Object.entries(MUSE_BRAND_LOGOS).filter(([, logo]) => logo.src && !logo.background))
const MUSE_PAGE_ONLY = Object.fromEntries(Object.entries(MUSE_BRAND_LOGOS).filter(([, logo]) => !logo.src || logo.background))
// The 20 Dec 2026 batch fills the gaps: a brand that already carries artwork keeps it (and its licensing record), and
// a brand that was only a page reference — 17 of them say pageOnly with no file — gets the verified logo instead of
// nothing. A brand in neither stays without artwork, and the app draws its letter square.
const REGISTERED_BRAND_LOGOS = { ...MUSE_PAGE_ONLY, ...SIMPLE_ICONS_BRAND_LOGOS, ...COMMONS_BRAND_LOGOS, ...FIRST_PARTY_BRAND_LOGOS, ...BATCH2_BRAND_LOGOS, ...COMPANY_BRAND_LOGOS, ...MUSE_LOGOS_WITH_IMAGE }
const hasArtwork = entry => Boolean(entry && (entry.src || (entry.srcLight && entry.srcDark)))
const FILLED_BY_BATCH3 = Object.fromEntries(Object.entries(BRAND_LOGOS_BATCH3).filter(([key]) => !hasArtwork(REGISTERED_BRAND_LOGOS[key])))
export const BRAND_LOGOS = {
  ...Object.fromEntries(Object.entries(REGISTERED_BRAND_LOGOS).filter(([key]) => !FILLED_BY_BATCH3[key])),
  ...FILLED_BY_BATCH3,
}

// The picture for a brand. It starts from the shipped map and is replaced when a published document arrives; a brand with
// no entry - in the document or in the shipped map - keeps the letter square.
let publishedLogos = null
export function setBrandLogoRows(rows) {
  if (!Array.isArray(rows) || !rows.length) { publishedLogos = null; return false }
  // The whole row, not just the file: the screens read the source, the provenance, the paired light/dark files and the
  // plate off it, and a row stripped to its path printed «no official page published» on brands that have one.
  publishedLogos = Object.fromEntries(rows.map(row => { const { brand, ...entry } = row; return [brand, entry] }))
  return true
}
export function brandLogoFor(key) {
  if (publishedLogos && Object.hasOwn(publishedLogos, key)) return publishedLogos[key]
  return BRAND_LOGOS[key]
}
