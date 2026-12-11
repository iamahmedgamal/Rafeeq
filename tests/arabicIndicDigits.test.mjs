import test from 'node:test'
import assert from 'node:assert/strict'
import { hasArabicIndicDigits } from '../src/utils/dataValidation.js'
import { validateOverrideItem, normalizeAppContent } from '../src/utils/appContent.js'
import { normalizeSiteContent, validateSiteContentPublication } from '../src/utils/siteContent.js'
import { cardsStudio } from '../src/utils/cardsStudio.js'
import { liveConfiguration } from '../src/utils/liveControl.js'

// Ahmed's rule: a number on a screen is Latin digits. The guard belongs where content enters the panel,
// because a formatter only covers the fields someone remembered to pass through it.

test('the guard knows both digit sets and leaves Latin digits alone', () => {
  assert.equal(hasArabicIndicDigits('١٢٣'), true, 'Arabic-Indic')
  assert.equal(hasArabicIndicDigits('۱۲۳'), true, 'Eastern Arabic-Indic')
  assert.equal(hasArabicIndicDigits('123'), false, 'Latin')
  assert.equal(hasArabicIndicDigits('من 9 لـ 5'), false, 'Latin inside Arabic')
  assert.equal(hasArabicIndicDigits('بدون أرقام'), false, 'no digits at all')
  assert.equal(hasArabicIndicDigits(null), false, 'not a string')
})

const placeItem = text => ({ kind: 'placeDetails', itemId: 'office-1', patch: { name: text }, sourceUrl: 'https://example.gov.eg/office', sourceDate: '2026-12-01' })

test('content items: a field with Arabic-Indic digits does not publish, and the item is not silently blanked', () => {
  assert.equal(validateOverrideItem(placeItem('مكتب ١٢')), null, 'Arabic-Indic digits refused')
  assert.ok(validateOverrideItem(placeItem('مكتب 12')), 'Latin digits accepted')
  const mixed = normalizeAppContent({ schemaVersion: 1, items: [placeItem('مكتب ١٢'), placeItem('مكتب 12')] })
  assert.equal(mixed.items.length, 1, 'the bad row is dropped, the good row survives')
})

test('site content: a feature body with Arabic-Indic digits neither normalises nor publishes', () => {
  // Provenance and a source are required on any new publication; the digit rule is what this test pins.
  const row = body => ({ title: 'خدمات', body, titleEn: '', bodyEn: '', reviewedAt: '2026-12-06', reviewedBy: 'owner@rafeeq.test', source: 'https://www.gov.eg/services' })
  const good = { schemaVersion: 1, features: { services: row('من 9 لـ 5') }, trainNotes: {} }
  const bad = { schemaVersion: 1, features: { services: row('من ٩ لـ ٥') }, trainNotes: {} }
  assert.ok(validateSiteContentPublication(good), 'Latin digits publish')
  assert.equal(validateSiteContentPublication(bad), null, 'Arabic-Indic digits do not publish')
  assert.equal(normalizeSiteContent(bad).features.services.body, '', 'and the fallback text is used')
})

const card = body => ({ schemaVersion: 1, templates: [{ id: 'card-1', title: 'بطاقة', body, source: 'https://rafeeq-eg.pages.dev/', palette: 'nile', published: true }] })

// 11 Dec 2026: the studio now converts the digits on the way in instead of refusing the card. The refusal this
// test used to pin was only visible on a required field; on the optional source line the same guard returned an
// empty string, so a Quran card published with no credit line and no message. Ahmed's rule is Latin digits on
// screen, and converting keeps the text and the rule, so the assertion is stronger than before: the card
// publishes AND its text survives with Latin digits.
test('a card body with Arabic-Indic digits publishes with Latin digits, not refused and not blanked', () => {
  assert.ok(cardsStudio(card('نص عادي')), 'plain body accepted')
  const converted = cardsStudio(card('نص ١٢٣'))
  assert.ok(converted, 'the card still publishes')
  assert.equal(converted.templates[0].body, 'نص 123', 'the digits are Latin and the text is kept')
})

test('the source line printed on the card survives a surah number in Arabic-Indic digits', () => {
  const withCredit = { schemaVersion: 1, templates: [{ id: 'quran-93-5', title: 'آية الضحى', body: 'وَلَسَوْفَ يُعْطِيكَ رَبُّكَ فَتَرْضَىٰٓ', attribution: 'سورة الضحى، الآية ٥', source: 'https://quran.com/93/5', kind: 'devotional', palette: 'nile', published: true }] }
  const out = cardsStudio(withCredit)
  assert.ok(out, 'the card publishes')
  assert.equal(out.templates[0].attribution, 'سورة الضحى، الآية 5', 'the credit keeps its text and reads in Latin digits')
})

test('live control: one bad label falls back to the compiled default instead of blanking the title', () => {
  assert.ok(liveConfiguration({ schemaVersion: 1, cards: [{ id: 'services', title: 'الخدمات' }] }), 'clean config accepted')
  assert.equal(liveConfiguration({ schemaVersion: 1, cards: [{ id: 'services', title: 'الخدمات ١٢' }] }), null, 'a digit label refuses the config')
})
