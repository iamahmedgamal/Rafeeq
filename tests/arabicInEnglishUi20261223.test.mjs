// Muse review 4b7d7d66, item 8: ten places printed Arabic inside the English screen. Every trEn/et/communityText call was
// already translated - what leaked was text written straight into JSX or into a data field with no language branch. Each
// spot now branches, and every string it sends through a lookup has an English entry; source figures that are the
// authority's own words stay Arabic and the screen says so, because a hand-translated number is a number nobody checked.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { build } from 'esbuild'

import { englishUiText } from '../src/utils/englishUiText.js'
import { enrPlaceName } from '../src/utils/enrDay.js'
import { ENR_STATIONS } from '../src/data/enrStations.js'
import { trEn } from '../src/utils/i18nContent.js'
import { communityText } from '../src/utils/communityI18n.js'
import { ABROAD_META } from '../src/data/abroad.js'
import { UTILITY_RATES } from '../src/data/utilityRates.js'

const root = new URL('../', import.meta.url)
const read = p => fs.readFileSync(new URL(p, root), 'utf8')
const require = createRequire(import.meta.url)

// The screen's own sentences are called here, not matched in the source: a regex over the source line passed on a build
// that printed the Arabic name in English, and it broke whenever the line was reworded. This bundle loads the component
// and hands the test the three functions it writes those sentences with (final build review, 23 Dec 2026).
let lifeTimeline = null
async function loadLifeTimeline() {
  if (lifeTimeline) return lifeTimeline
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'life-timeline-'))
  const out = path.join(dir, 'life-timeline.cjs')
  const entry = `export { vaultDocTitle, vaultDocLine, nearestMetroLine } from './src/components/LifeTimeline.jsx';`
  await build({
    stdin: { contents: entry, resolveDir: fileURLToPath(root), loader: 'jsx' },
    bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic',
    define: { 'import.meta.env': '{}' }, outfile: out, logLevel: 'error'
  })
  globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} }
  globalThis.window = globalThis.window || globalThis
  lifeTimeline = require(out)
  return lifeTimeline
}

// One helper per file, bundled the same way, so each check calls the function the screen calls.
let brandMark = null
async function loadBrandMark() {
  if (brandMark) return brandMark
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'brand-mark-'))
  const out = path.join(dir, 'brand-mark.cjs')
  const entry = `export { brandAlt } from './src/components/BrandMark.jsx';`
  await build({
    stdin: { contents: entry, resolveDir: fileURLToPath(root), loader: 'jsx' },
    bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic',
    define: { 'import.meta.env': '{}' }, outfile: out, logLevel: 'error'
  })
  brandMark = require(out)
  return brandMark
}

const ARABIC = /[\u0600-\u06FF]/

test('the lookups really answer in English, not only in the source', () => {
  assert.equal(englishUiText('مستند في الخزنة', 'en'), 'A document in the vault')
  assert.equal(englishUiText('مستند في الخزنة', 'ar'), 'مستند في الخزنة')
  assert.equal(trEn('مصدر مجتمعي غير رسمي — اتأكد من التشغيل قبل ما تتحرك', 'en').startsWith('Community source'), true)
  assert.equal(communityText('en', 'أسهل طريقة أطلع بدل فاقد للبطاقة من الجيزة؟').startsWith('Easiest way'), true)
  assert.equal(ABROAD_META.noteEn.startsWith('Official working hours'), true)
})

test('the vault rows and the nearest-station button follow the reader', async () => {
  const { vaultDocTitle, vaultDocLine, nearestMetroLine } = await loadLifeTimeline()
  // Every sentence the screen writes itself, in English, with the arguments the screen really hands it.
  const english = [
    vaultDocTitle('', 'en'),
    vaultDocLine(-3, 'en'),
    vaultDocLine(0, 'en'),
    vaultDocLine(1, 'en'),
    vaultDocLine(5, 'en'),
    nearestMetroLine({ lang: 'en' }),
    nearestMetroLine({ locating: true, lang: 'en' }),
    nearestMetroLine({ station: { name: 'Sadat', dKm: 1.2 }, lang: 'en' })
  ]
  for (const line of english) assert.doesNotMatch(line, ARABIC, `Arabic on the English screen: ${line}`)

  // English says what happened, without pinning the wording.
  assert.match(vaultDocLine(-1, 'en'), /expired/i)
  assert.match(vaultDocLine(1, 'en'), /1\b/)
  assert.match(vaultDocLine(1, 'en'), /\bday\b/, 'one day is singular')
  assert.match(vaultDocLine(5, 'en'), /5\b/)
  assert.match(vaultDocLine(5, 'en'), /\bdays\b/, 'five days is plural')
  assert.match(nearestMetroLine({ station: { name: 'Sadat', dKm: 1.2 }, lang: 'en' }), /Sadat/)
  assert.match(nearestMetroLine({ station: { name: 'Sadat', dKm: 1.2 }, lang: 'en' }), /1\.2/)

  // A document's own title is the person's words and stays as written; the screen's line is the one that translates.
  assert.equal(vaultDocTitle('بطاقة التموين', 'en'), 'بطاقة التموين')
  assert.doesNotMatch(vaultDocTitle('', 'en'), ARABIC)

  // Arabic keeps the app's own words, and is not the English line.
  assert.match(vaultDocTitle('', 'ar'), ARABIC)
  assert.match(vaultDocLine(-1, 'ar'), ARABIC)
  assert.match(vaultDocLine(3, 'ar'), ARABIC)
  assert.notEqual(vaultDocLine(3, 'ar'), vaultDocLine(3, 'en'))
  assert.match(nearestMetroLine({ lang: 'ar' }), ARABIC)
  assert.match(nearestMetroLine({ station: { name: 'Sadat', dKm: 1.2 }, lang: 'ar' }), ARABIC)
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

test('station names and the brand mark carry the reader’s language', async () => {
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

  // The brand's alt text is the only thing a screen reader hears from the logo, so it is read from the function.
  const { brandAlt } = await loadBrandMark()
  const alt = brandAlt('Domty', 'en')
  assert.doesNotMatch(alt, ARABIC, `Arabic alt text on the English screen: ${alt}`)
  assert.match(alt, /Domty/, 'the brand name stays in the alt text')
  assert.match(brandAlt('Domty', 'ar'), ARABIC, 'Arabic keeps the app’s own wording')
})

test('the utility cards name themselves in English and mark the source figures as quoted', () => {
  for (const row of UTILITY_RATES) assert.ok(row.titleEn, `missing English title for ${row.id}`)
  const calc = read('src/components/BillCalculator.jsx')
  assert.match(calc, /\{en \? \(r\.titleEn \|\| r\.title\) : r\.title\}/)
  assert.match(calc, /الأرقام دي منشورة بالعربي في المصدر، ومنقولة زي ما هي\./)
})
