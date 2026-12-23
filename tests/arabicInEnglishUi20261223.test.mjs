// Muse review 4b7d7d66, item 8: ten places printed Arabic inside the English screen. Every trEn/et/communityText call was
// already translated - what leaked was text written straight into JSX or into a data field with no language branch. Each
// spot now branches, and every string it sends through a lookup has an English entry; source figures that are the
// authority's own words stay Arabic and the screen says so, because a hand-translated number is a number nobody checked.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

import { englishUiText } from '../src/utils/englishUiText.js'
import { enrPlaceName } from '../src/utils/enrDay.js'
import { ENR_STATIONS } from '../src/data/enrStations.js'
import { trEn } from '../src/utils/i18nContent.js'
import { communityText } from '../src/utils/communityI18n.js'
import { ABROAD_META } from '../src/data/abroad.js'
import { UTILITY_RATES } from '../src/data/utilityRates.js'

const root = new URL('../', import.meta.url)
const read = p => fs.readFileSync(new URL(p, root), 'utf8')

test('the lookups really answer in English, not only in the source', () => {
  assert.equal(englishUiText('مستند في الخزنة', 'en'), 'A document in the vault')
  assert.equal(englishUiText('مستند في الخزنة', 'ar'), 'مستند في الخزنة')
  assert.equal(trEn('مصدر مجتمعي غير رسمي — اتأكد من التشغيل قبل ما تتحرك', 'en').startsWith('Community source'), true)
  assert.equal(communityText('en', 'أسهل طريقة أطلع بدل فاقد للبطاقة من الجيزة؟').startsWith('Easiest way'), true)
  assert.equal(ABROAD_META.noteEn.startsWith('Official working hours'), true)
})

test('the vault rows and the nearest-station button follow the reader', () => {
  const src = read('src/components/LifeTimeline.jsx')
  assert.match(src, /englishUiText\('مستند في الخزنة'\)/)
  assert.match(src, /englishUiText\('منتهي الصلاحية — يُنصح بالتجديد'\)/)
  assert.match(src, /days === 1 \? 'day' : 'days'/)
  assert.match(src, /englishUiText\('جاري تحديد أقرب محطة\.\.\.'\)/)
  assert.match(src, /englishUiText\('تحديد أقرب محطة مترو لموقعي'\)/)
})

test('abroad, community, the bus line and the gold alert branch on the language', () => {
  assert.match(read('src/components/Abroad.jsx'), /en\?' \(address not confirmed\)'/)
  assert.match(read('src/components/Abroad.jsx'), /en \? ABROAD_META\.noteEn : ABROAD_META\.note/)
  assert.match(read('src/components/Community.jsx'), /communityText\(lang,'أسهل طريقة أطلع بدل فاقد للبطاقة من الجيزة؟'\)/)
  const bus = read('src/components/BusRowParts.jsx')
  assert.match(bus, /export const communitySourceLine = \(lang = getSavedLang\(\)\) => trEn\(COMMUNITY_SOURCE_LINE, lang\)/)
  assert.match(bus, /\{communitySourceLine\(\)\}/)
  const gold = read('src/components/DailyGoldAlerts.jsx')
  assert.doesNotMatch(gold, /failureText\(e, 'ar'\)/, 'a network error must not arrive in Arabic on an English screen')
})

test('station names and the brand mark carry the reader’s language', () => {
  // Run the function, not the source line: the first version of this test matched a regex and passed on code that
  // printed the Arabic name with ENR's own spelling on the English screen (independent review, 23 Dec 2026).
  assert.equal(enrPlaceName('القاهره', 'en'), 'CAIRO')
  assert.equal(enrPlaceName('الاسكندريه', 'en'), 'ALEXANDRIA')
  assert.equal(enrPlaceName('القاهره', 'ar'), 'القاهرة', 'Arabic keeps the app’s own spelling, not ENR’s')
  for (const station of ENR_STATIONS) {
    const english = enrPlaceName(station.ar, 'en')
    assert.doesNotMatch(english, /[\u0600-\u06FF]/, `${station.ar} still prints Arabic in English: ${english}`)
  }
  const board = read('src/components/EnrDayBoard.jsx')
  assert.doesNotMatch(board, /lang === 'en' \? \(fromNameValue \|\| ''\)/, 'the raw value is not printed in English')
  assert.equal((board.match(/enrPlaceName\(/g) || []).length >= 4, true, 'both screens use the lookup')
  const brand = read('src/components/BrandMark.jsx')
  assert.match(brand, /englishUiText\('شعار \{brand\}'\)/)
})

test('the utility cards name themselves in English and mark the source figures as quoted', () => {
  for (const row of UTILITY_RATES) assert.ok(row.titleEn, `missing English title for ${row.id}`)
  const calc = read('src/components/BillCalculator.jsx')
  assert.match(calc, /\{en \? \(r\.titleEn \|\| r\.title\) : r\.title\}/)
  assert.match(calc, /الأرقام دي منشورة بالعربي في المصدر، ومنقولة زي ما هي\./)
})
