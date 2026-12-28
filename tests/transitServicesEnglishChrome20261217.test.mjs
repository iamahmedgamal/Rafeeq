import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
// A Kotlin string literal escapes \n and \uXXXX; a JS string already holds the real character.
// Decoding them the same way is what makes the mirror comparison a comparison of text, not of escapes.
const unesc = s => s.replace(/\\(u[0-9a-fA-F]{4}|.)/g, (_, e) => e.length === 5 && e[0] === 'u' ? String.fromCharCode(parseInt(e.slice(1), 16)) : e === 'n' ? '\n' : e === 't' ? '\t' : e)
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

// A regex is not interface copy, and (? is what makes a literal a pattern: a lookaround or a group the code matches
// with, never a sentence a screen prints. Narrow on purpose, same as the products scanner: a plain |, a bracket, a
// backslash or a word stays counted, because those can be real copy. Anything else that looks like a pattern is
// excluded by name below, not by a rule wide enough to hide real copy.
const isRegexLiteral = s => s.includes('(?') || PATTERNS_EXCLUDED_BY_NAME.has(s)
// Patterns that carry no (? and would otherwise be counted as copy. Each one is named with where it lives, because
// a list you can read is the only thing that keeps an exclusion honest.
const PATTERNS_EXCLUDED_BY_NAME = new Set([
  String.raw`^\\d{1,2}:\\d{2}\\s*(ص|م)?$`, // transit/ui/TripPlannerTab.kt - the clock-time shape the planner matches
])
function literals(text) {
  const clean = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
  const out = []
  for (const m of clean.matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)) {
    const s = m[1] ?? m[2] ?? m[3]
    if (ARABIC.test(s) && !isRegexLiteral(s)) out.push(unesc(s))
  }
  for (const m of clean.matchAll(/>([^<>{}]+)</g)) {
    const s = m[1].trim()
    if (ARABIC.test(s) && s.length > 1) out.push(unesc(s))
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

test('every transit/services chrome string in web + native has an English entry', { skip: NATIVE_MISSING && SKIP_NATIVE }, () => {
  const dictNorm = new Set(Object.keys(EN_TRANSIT_SERVICES_CHROME).map(norm))
  const missing = []
  let checked = 0
  const scan = (label, text) => {
    for (const s of new Set(literals(text))) {
      if (isFragment(s)) continue
      checked += 1
      if (!dictNorm.has(norm(s))) missing.push(`${label}: ${s}`)
    }
  }
  for (const f of WEB_FILES) scan(f, fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'))
  // The web government-services screen is the Services() component inside App.jsx.
  const app = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
  const start = app.indexOf('function Services(')
  const end = app.indexOf('\nfunction Emergency(', start)
  assert.ok(start >= 0 && end > start, 'Services() component not found in App.jsx')
  scan('App.jsx Services()', app.slice(start, end))
  for (const f of NATIVE_FILES) scan(f, fs.readFileSync(new URL(`${NATIVE_ROOT}/${f}`, import.meta.url), 'utf8'))
  assert.ok(checked >= 900, `only ${checked} chrome strings scanned — extractor broke`)
  assert.deepEqual(missing, [])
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

test('native mirror carries the same entries as the web dictionary', { skip: NATIVE_MISSING && SKIP_NATIVE }, () => {
  const kt = fs.readFileSync(new URL(`${NATIVE_ROOT}/i18n/TransitServicesChrome.kt`, import.meta.url), 'utf8')
  const pairs = [...kt.matchAll(/^\s+"((?:[^"\\]|\\.)*)" to "((?:[^"\\]|\\.)*)",$/gm)]
    .map(m => [unesc(m[1]), unesc(m[2])])
  // Coverage, not equality. The question this gate asks is whether a key the web uses has an entry in the native
  // mirror, with the same English. The mirror is a superset on purpose - it carries keys for native-only chrome that
  // has no web counterpart, documented in the header of TransitServicesChrome.kt - so counting the two dictionaries
  // and demanding the same total fails on a correct tree, and a gate that fails on a correct tree gets deleted
  // instead of trusted (22 Dec 2026).
  const native = new Map(pairs)
  const web = new Map(Object.entries(EN_TRANSIT_SERVICES_CHROME))
  // 23 Dec 2026 (main's decision): native -> English is the failure that matters and it is asserted in the coverage
  // test above. A web entry the mirror has not copied yet is a line in the log, not a red suite: the two files are
  // written by two repos and the mirror is a superset on purpose.
  const missingInNative = [...web.keys()].filter(k => !native.has(k))
  if (missingInNative.length) console.log(`  native mirror is behind the web dictionary on ${missingInNative.length} key(s) (not a failure): ${missingInNative.slice(0, 5).join(' | ')}`)
  // 25 Dec 2026 (main's decision): the web carries the English of the app's RELEASE branch
  // (build-482/transit-icons), and native main is still on the old line. Named per key, and this fails once
  // native main carries the same English, so the exception is deleted the day the branch merges.
  // 28 Dec 2026: the web carries the native English for this key now, so the exception is gone.
  const RELEASE_BRANCH_DRIFT = new Set([])
  for (const [ar, en] of web) {
    if (RELEASE_BRANCH_DRIFT.has(ar)) {
      assert.ok(native.has(ar) && native.get(ar) !== en,
        `remove the exception - the app carries the web's English now: ${ar}`)
      continue
    }
    if (native.has(ar)) assert.equal(native.get(ar), en, `native/web drift: ${ar}`)
  }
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
