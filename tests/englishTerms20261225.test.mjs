// One English word for two different Arabic concepts is how an English screen ends up saying "Active" for a member, a
// running service and an account. Ahmed's rule (25 Dec 2026): the English in Rafeeq is not a literal translation, the
// terminology is fixed (Services · Transit · Vault · Papers · Travel & money), and the same label is used everywhere.
//
// What this file does NOT assert: that two Arabic keys never share one English value. They legitimately do - a
// singular, a dual and a plural of the same sentence are one sentence, and «جرّب تاني» and «حاول تاني» are one
// instruction. The duplication that is a defect is the one where the same English word carries two concepts, and those
// pairs are named here one by one.
import test from 'node:test'
import assert from 'node:assert/strict'

import { DICT } from '../src/utils/i18nData.js'
import { EN_COMMUNITY } from '../src/utils/communityI18n.js'
import { EN_TRANSIT_SERVICES_CHROME } from '../src/utils/transitServicesI18n.js'
import { ADMIN_EN_COMMUNITY } from '../src/admin/adminI18nCommunity.js'
import { ADMIN_EN_STAFF_PRICES } from '../src/admin/adminI18nStaffPrices.js'
import { ADMIN_EN_USERS_COVERAGE } from '../src/admin/adminI18nUsersCoverage.js'
import { ADMIN_EN_CATALOG_IMPORT } from '../src/admin/adminI18nCatalogImport.js'
import { ADMIN_EN_PRODUCTS } from '../src/admin/adminI18nProducts.js'
import { ADMIN_EN_ASSETS_SITE } from '../src/admin/adminI18nAssetsSite.js'
import { ADMIN_EN_LIVE_SETTINGS } from '../src/admin/adminI18nLiveSettings.js'
import { ADMIN_EN_SERVICES } from '../src/admin/adminI18nServices.js'
import { ADMIN_EN_SCHOOLS } from '../src/admin/adminI18nSchools.js'
import { ADMIN_EN_CARDS } from '../src/admin/adminI18nCards.js'
import { ADMIN_EN_HEALTH } from '../src/admin/adminI18nHealth.js'
import { TIERS } from '../src/utils/communityProfile.js'

test('the five section terms are the same words everywhere', () => {
  assert.equal(DICT.en.services, 'Services')
  assert.equal(DICT.en.transit, 'Transit')
  assert.equal(DICT.en.vault, 'Vault')
  assert.equal(DICT.en.abroad, 'Travel & money')
  // Papers is the papers/fees/offices card under Services, not a second name for the section.
  assert.equal(DICT.en.card_services_t, 'Papers')
  assert.equal(DICT.en.card_transit_t, 'Transit')
  assert.equal(DICT.en.card_vault_t, 'Vault')
  assert.equal(DICT.en.card_abroad_t, 'Travel & money')
  assert.equal(DICT.en.card_products_t, 'Products')
})

test('a member is a member, an account is active, a service is running', () => {
  // «مشارك» is the community rank and the right English is "Member"; it moves with the native commit that carries the
  // same change to Rafeeq-native's main. Until then the three files must agree, so an edit on one side fails here.
  assert.equal(EN_COMMUNITY['مشارك'], ADMIN_EN_COMMUNITY['مشارك'])
  assert.equal(EN_COMMUNITY['مشارك'], TIERS.find(tier => tier.id === 'active')?.en, 'one rank, one word, three files')
  assert.equal(ADMIN_EN_USERS_COVERAGE['نشط'], 'Active', 'an account is active')
  assert.equal(ADMIN_EN_STAFF_PRICES['شغالة'], 'Running', 'a service is running')
  assert.notEqual(ADMIN_EN_USERS_COVERAGE['نشط'], ADMIN_EN_STAFF_PRICES['شغالة'], 'two concepts, two words')
})

test('restore is putting a row back, revert is undoing a change', () => {
  for (const map of [ADMIN_EN_ASSETS_SITE, ADMIN_EN_CARDS, ADMIN_EN_HEALTH, ADMIN_EN_LIVE_SETTINGS]) {
    assert.equal(map['استرجاع'], 'Revert')
  }
  for (const map of [ADMIN_EN_SERVICES, ADMIN_EN_SCHOOLS]) {
    assert.equal(map['استعادة'], 'Restore')
  }
})

test('retry is the button, try again is the sentence', () => {
  assert.equal(EN_TRANSIT_SERVICES_CHROME['إعادة المحاولة'], 'Retry')
})

test('the products directory and the alternatives are two different things', () => {
  assert.equal(ADMIN_EN_CATALOG_IMPORT['المنتجات والبدائل'], 'Products & alternatives')
  for (const map of [ADMIN_EN_PRODUCTS, ADMIN_EN_ASSETS_SITE, ADMIN_EN_LIVE_SETTINGS]) {
    assert.equal(map['دليل المنتجات'], 'Products')
  }
  assert.notEqual(ADMIN_EN_CATALOG_IMPORT['المنتجات والبدائل'], ADMIN_EN_PRODUCTS['دليل المنتجات'])
})
