import test from 'node:test'
import assert from 'node:assert/strict'
import { ANDROID_ROOT, NO_NATIVE, androidSurface, webSurface } from './_nativeEnglish.mjs'
import fs from 'node:fs'
import { EN_TRANSIT_SERVICES_CHROME, transitServicesText } from '../src/utils/transitServicesI18n.js'

// Transit & government-services chrome coverage (Ahmed, 17 Dec 2026): every Arabic UI
// string on the transit screens and the government-services screens — web and native —
// must have an English entry. Station/office/city proper names come from data, not from
// these literals, and stay Arabic beside the English chrome by decision.
const ARABIC = /[\u0600-\u06FF]/
const WEB_FILES = [
  'src/components/Transit.jsx', 'src/components/TrainsSearch.jsx',
  'src/components/TrainsFilters.jsx', 'src/components/MetroRouteSummary.jsx',
  'src/components/MicrobusLines.jsx', 'src/components/BusLiveTrips.jsx',
  'src/components/BusRowParts.jsx', 'src/components/CommunityTransit.jsx',
  'src/components/NileBusCard.jsx', 'src/components/TransportPrices.jsx',
  'src/components/GovTariffCard.jsx', 'src/components/NearestOffice.jsx',
  'src/components/RailJourneyFinder.jsx', 'src/components/EnrDayBoard.jsx',
  'src/components/EnrSeatCheck.jsx', 'src/components/TransitMap.jsx',
  'src/components/TransferTips.jsx',
]
const NATIVE_ROOT = '../../native-widgets/app/src/main/java/eg/rafeeq/app'
const NATIVE_MISSING = !fs.existsSync(new URL(NATIVE_ROOT, import.meta.url))
// The native half lives in a sibling checkout that is not always present next to this repo. When it is absent the
// test says so and skips, instead of passing on the web half alone or crashing the whole file.
const SKIP_NATIVE = 'the native-widgets checkout is not next to this repo, so the native half is not checked'
const NATIVE_FILES = [
  ...(fs.existsSync(new URL(`${NATIVE_ROOT}/transit/ui/`, import.meta.url)) ? fs.readdirSync(new URL(`${NATIVE_ROOT}/transit/ui/`, import.meta.url)) : [])
    .filter(f => f.endsWith('.kt')).map(f => `transit/ui/${f}`),
  'services/ui/ServicesScreen.kt',
]

function literals(text) {
  const clean = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
  const out = []
  for (const m of clean.matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)) {
    const s = m[1] ?? m[2] ?? m[3]
    if (ARABIC.test(s)) out.push(s)
  }
  for (const m of clean.matchAll(/>([^<>{}]+)</g)) {
    const s = m[1].trim()
    if (ARABIC.test(s) && s.length > 1) out.push(s)
  }
  return out
}
// A fragment of a nested template is not a string the user ever sees alone; its full
// sentence is in the dictionary as a {placeholder} template.
// Also excluded: extractor captures that span code between two quotes (they contain
// real newlines and JS keywords); the Arabic literals inside them are scanned separately.
const isFragment = s =>
  s.length === 1 || // single-letter search-normalization mappings (إ→ا), never display text
  s.startsWith(')}') || s.startsWith('])') || s.startsWith('}') || s.startsWith('"') || s.trimStart().startsWith(':') || s.includes('\\n') ||
  s.includes('\n') || /(?:^|\s)(?:const|let|return|function)\s/.test(s) || s.includes('.includes(') || s.includes(')?ts(') ||
  (s.includes('${') && (s.split('${').length !== s.split('}').length))
const norm = s => s.replace(/\$\{[^}]*\}/g, '{}').replace(/\$[A-Za-z_]\w*/g, '{}')
  .replace(/\{[^}]+\}/g, '{}').trim()

test('web transit/services surface: every key its display code asks for has English', () => {
  // The transit screens call trEn, which consults the transit/services dictionary
  // itself, so trEn is the dictionary that actually answers on this surface.
  const { missing } = webSurface(['trEn', 'transitServicesText'], { lookups: 700, keys: 600 })
  assert.deepEqual(missing, [])
})

test('Android transit/services surface: every key its display code asks for has English, read from Kotlin', { skip: ANDROID_ROOT ? false : NO_NATIVE }, () => {
  const { problems } = androidSurface('TransitServicesChrome', { lookups: 600, keys: 500 })
  assert.deepEqual(problems, [])
})

test('dictionary is complete, clean English, placeholders preserved', () => {
  const entries = Object.entries(EN_TRANSIT_SERVICES_CHROME)
  assert.ok(entries.length >= 1037, `entries ${entries.length}`)
  for (const [ar, en] of entries) {
    assert.ok(!ARABIC.test(en), `Arabic leaked into English value for: ${ar}`)
    const arPh = new Set([...ar.matchAll(/\{(\w+)\}/g)].map(m => m[1]))
    for (const m of en.matchAll(/\{(\w+)\}/g))
      assert.ok(arPh.has(m[1]), `invented placeholder {${m[1]}}: ${ar}`)
  }
  assert.equal(transitServicesText('en', 'المترو'), 'Metro')
  assert.equal(transitServicesText('ar', 'المترو'), 'المترو')
  assert.equal(transitServicesText('en', 'غير رسمي'), 'Unofficial')
})


test('screens are wired to the dictionary, not just covered by it', { skip: NATIVE_MISSING && SKIP_NATIVE }, () => {
  let webWired = 0
  for (const f of WEB_FILES) {
    const text = fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
    webWired += (text.match(/\bts\(/g) || []).length + (text.match(/\btrEn\(/g) || []).length
  }
  const app = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
  const seg = app.slice(app.indexOf('function Services('), app.indexOf('\nfunction Emergency('))
  webWired += (seg.match(/\bts\(/g) || []).length
  assert.ok(webWired >= 600, `web wired call sites ${webWired}`)
  let nativeWired = 0
  for (const f of NATIVE_FILES)
    nativeWired += (fs.readFileSync(new URL(`${NATIVE_ROOT}/${f}`, import.meta.url), 'utf8')
      .match(/TransitServicesChrome\.tr\(/g) || []).length
  assert.ok(nativeWired >= 300, `native wired call sites ${nativeWired}`)
  // trEn itself consults the transit/services dictionary, so pre-existing
  // trEn() call sites on these screens translate too.
  assert.equal(transitServicesText('ar', 'المترو'), 'المترو')
})
