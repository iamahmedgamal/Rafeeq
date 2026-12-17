import test from 'node:test'
import assert from 'node:assert/strict'
import { ayahNumber, latinDigits } from '../src/utils/digits.js'

test('a hand-typed time shows Latin digits', () => {
  assert.equal(latinDigits('السبت إلى الخميس ٩ ص - ٥ م'), 'السبت إلى الخميس 9 ص - 5 م')
  assert.equal(latinDigits('۹ ص'), '9 ص')
  assert.equal(latinDigits('السبت إلى الخميس 9 ص - 3 م'), 'السبت إلى الخميس 9 ص - 3 م')
  assert.equal(latinDigits(undefined), '')
})

import { latinDigitsDeep } from '../src/utils/digits.js'
import { mergeProductSources } from '../src/utils/productMerge.js'
import { BUILTIN } from '../src/data/services.js'

const ARABIC_INDIC = /[٠-٩۰-۹٫٪]/

test('arabic decimal and percent travel with the digits', () => {
  assert.equal(latinDigits('٤٫٧ مليون و٥٦٪'), '4.7 مليون و56%')
  assert.equal(latinDigits('٢٥٬٠٠٠ جنيه'), '25,000 جنيه')
})

test('deep conversion normalises display text, skips identity and links, never mutates', () => {
  const row = { id: 'svc-١', name: 'خدمة ٣', fees: [{ label: 'حتى ٤٠ ألف', price: '١٠٠', source: 'https://example.com/١' }], docs: ['صورة ٢'] }
  const shown = latinDigitsDeep(row)
  assert.equal(shown.id, 'svc-١')
  assert.equal(shown.name, 'خدمة 3')
  assert.equal(shown.fees[0].label, 'حتى 40 ألف')
  assert.equal(shown.fees[0].price, '100')
  assert.equal(shown.fees[0].source, 'https://example.com/١')
  assert.equal(shown.docs[0], 'صورة 2')
  assert.equal(row.name, 'خدمة ٣')
})

test('merged product rows show Latin digits and keep gtin identity', () => {
  const [row] = mergeProductSources([], [{ id: 'x١', gtin: '6223000350065', name: 'برجر ٨ قطع', offQuantity: '٧٥ جرام' }])
  assert.equal(row.name, 'برجر 8 قطع')
  assert.equal(row.offQuantity, '75 جرام')
  assert.equal(row.gtin, '6223000350065')
  assert.equal(row.id, 'off:x١')
})

test('every builtin service displays without Arabic-Indic digits', () => {
  for (const service of BUILTIN) {
    const shown = JSON.stringify(latinDigitsDeep(service))
    assert.ok(!ARABIC_INDIC.test(shown.replace(/https?:\/\/[^"]+/g, '')), service.id)
  }
})

test('ayah-end markers inside the Quran text keep Arabic-Indic digits', () => {
  assert.equal(ayahNumber(1), '١')
  assert.equal(ayahNumber(152), '١٥٢')
  assert.equal(ayahNumber(286), '٢٨٦')
  // Chrome around the text stays Latin: the marker helper is the only exception.
  assert.equal(latinDigits('آية ١٥٢'), 'آية 152')
})
